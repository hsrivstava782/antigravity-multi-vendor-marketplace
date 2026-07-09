const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Payment = require('../models/Payment');
const User = require('../models/User');
const { createStripeSession, createRazorpayOrder } = require('../services/paymentService');
const { recordSale } = require('../services/analyticsService');
const { sendOrderConfirmationEmail, sendOrderStatusUpdateEmail } = require('../services/emailService');
const { ORDER_STATUS, PAYMENT_STATUS, PAYMENT_METHODS, USER_TYPES } = require('../config/constants');

// @desc    Create a new order & initiate payment session
// @route   POST /api/orders/create
// @access  Private
const createOrder = async (req, res, next) => {
  const { deliveryAddress, paymentMethod } = req.body;

  try {
    if (!deliveryAddress || !paymentMethod) {
      return res.status(400).json({ success: false, message: 'Delivery address and payment method are required' });
    }

    if (!Object.values(PAYMENT_METHODS).includes(paymentMethod)) {
      return res.status(400).json({ success: false, message: 'Invalid payment method' });
    }

    // 1. Get user cart
    const cart = await Cart.findOne({ buyer: req.user._id });
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ success: false, message: 'Your shopping cart is empty' });
    }

    // 2. Validate stock & lock items
    const orderItems = [];
    let subtotal = 0;

    for (const item of cart.items) {
      const product = await Product.findById(item.product);
      if (!product || product.status !== 'active') {
        return res.status(400).json({ success: false, message: `Product '${item.product}' is no longer available` });
      }

      if (product.inventory.quantity < item.quantity) {
        return res.status(400).json({ success: false, message: `Insufficient stock for product '${product.name}'` });
      }

      // Deduct stock
      product.inventory.quantity -= item.quantity;
      await product.save();

      const itemPrice = product.pricing.finalPrice;
      subtotal += itemPrice * item.quantity;

      orderItems.push({
        product: product._id,
        seller: product.seller,
        quantity: item.quantity,
        price: itemPrice,
        discount: product.pricing.discount
      });
    }

    // 3. Perform Calculations
    const taxAmount = Math.round(subtotal * 0.18 * 100) / 100; // 18% GST
    const shippingCost = subtotal > 100 ? 0 : 15; // Free shipping over $100
    const finalAmount = Math.round((subtotal + taxAmount + shippingCost) * 100) / 100;

    // Generate unique order number
    const orderNumber = `ORD-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    // 4. Create Order
    const order = await Order.create({
      orderNumber,
      buyer: req.user._id,
      items: orderItems,
      totalAmount: subtotal,
      taxAmount,
      shippingCost,
      discountAmount: 0,
      finalAmount,
      deliveryAddress,
      status: ORDER_STATUS.PENDING,
      paymentStatus: PAYMENT_STATUS.PENDING,
      paymentMethod,
      timeline: [
        {
          status: ORDER_STATUS.PENDING,
          notes: 'Order created, awaiting payment authorization',
          updatedBy: req.user._id
        }
      ],
      estimatedDelivery: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000) // 5 days from now
    });

    // 5. Initialize payment details based on selected gateway
    let paymentResponse = {};
    const transactionId = `TXN-${Date.now()}-${Math.floor(10000 + Math.random() * 90000)}`;

    if (paymentMethod === PAYMENT_METHODS.STRIPE) {
      paymentResponse = await createStripeSession(order);
      order.paymentId = paymentResponse.sessionId;

      await Payment.create({
        order: order._id,
        buyer: req.user._id,
        amount: finalAmount,
        paymentGateway: 'stripe',
        transactionId,
        status: 'pending',
        stripeDetails: {
          sessionId: paymentResponse.sessionId
        }
      });
    } else if (paymentMethod === PAYMENT_METHODS.RAZORPAY) {
      paymentResponse = await createRazorpayOrder(order);
      order.paymentId = paymentResponse.razorpayOrderId;

      await Payment.create({
        order: order._id,
        buyer: req.user._id,
        amount: finalAmount,
        paymentGateway: 'razorpay',
        transactionId,
        status: 'pending',
        razorpayDetails: {
          orderId: paymentResponse.razorpayOrderId
        }
      });
    }

    await order.save();

    // 6. Clear buyer's cart
    cart.items = [];
    await cart.save();

    return res.status(201).json({
      success: true,
      orderId: order._id,
      paymentMethod,
      ...paymentResponse
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get buyer orders history
// @route   GET /api/orders
// @access  Private
const getBuyerOrders = async (req, res, next) => {
  const { page = 1, limit = 20, status } = req.query;

  try {
    const query = { buyer: req.user._id };
    if (status) {
      query.status = status;
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const orders = await Order.find(query)
      .populate('items.product', 'name images')
      .sort('-createdAt')
      .skip(skip)
      .limit(limitNum);

    const total = await Order.countDocuments(query);

    return res.status(200).json({
      success: true,
      orders,
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single order details
// @route   GET /api/orders/:orderId
// @access  Private
const getOrderDetails = async (req, res, next) => {
  const { orderId } = req.params;

  try {
    const order = await Order.findById(orderId)
      .populate('buyer', 'firstName lastName email phone')
      .populate('items.product')
      .populate('items.seller', 'sellerProfile.shopName');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Check if authorized
    const isBuyer = order.buyer._id.toString() === req.user._id.toString();
    const isSeller = order.items.some(item => item.seller._id.toString() === req.user._id.toString());
    const isAdmin = req.user.userType === USER_TYPES.ADMIN;

    if (!isBuyer && !isSeller && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Unauthorized access to this order' });
    }

    return res.status(200).json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

// @desc    Get seller orders list
// @route   GET /api/seller/orders
// @access  Private (Seller)
const getSellerOrders = async (req, res, next) => {
  const { page = 1, limit = 20, status } = req.query;

  try {
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Find orders that contain items belonging to this seller
    const query = { 'items.seller': req.user._id };
    if (status) {
      query.status = status;
    }

    // Get orders
    const orders = await Order.find(query)
      .populate('buyer', 'firstName lastName email phone')
      .populate('items.product', 'name images pricing')
      .sort('-createdAt')
      .skip(skip)
      .limit(limitNum);

    const total = await Order.countDocuments(query);

    // Format output to only show items belonging to this seller
    const formattedOrders = orders.map(order => {
      const orderObj = order.toObject();
      orderObj.items = orderObj.items.filter(item => item.seller.toString() === req.user._id.toString());
      return orderObj;
    });

    return res.status(200).json({
      success: true,
      orders: formattedOrders,
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update order shipment status (Seller only)
// @route   PUT /api/seller/orders/:orderId/status
// @access  Private (Seller)
const updateOrderStatus = async (req, res, next) => {
  const { orderId } = req.params;
  const { status, trackingNumber, notes } = req.body;

  try {
    if (!status) {
      return res.status(400).json({ success: false, message: 'Status is required' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Verify seller sells at least one product in this order
    const ownsItem = order.items.some(item => item.seller.toString() === req.user._id.toString());
    if (!ownsItem && req.user.userType !== USER_TYPES.ADMIN) {
      return res.status(403).json({ success: false, message: 'Unauthorized. You do not have products in this order.' });
    }

    // Update status and timeline
    order.status = status;
    if (trackingNumber) {
      order.trackingNumber = trackingNumber;
    }

    order.timeline.push({
      status,
      notes: notes || `Order status updated to ${status}`,
      updatedBy: req.user._id
    });

    // If order delivered, update paymentStatus to completed & log sales analytics
    if (status === ORDER_STATUS.DELIVERED) {
      order.paymentStatus = PAYMENT_STATUS.COMPLETED;
      
      // Update Payment Transaction document status
      await Payment.findOneAndUpdate({ order: order._id }, { status: 'success' });

      // Record sales in analytics for each item in the order
      for (const item of order.items) {
        const itemRevenue = item.price * item.quantity;
        // Call recordSale to register daily stats
        await recordSale(item.seller, item.product, item.quantity, itemRevenue);
      }
    }

    await order.save();

    // Fetch buyer details to notify them
    const buyerUser = await User.findById(order.buyer);
    if (buyerUser) {
      sendOrderStatusUpdateEmail(order, buyerUser).catch(err =>
        console.error('Order status email failed:', err.message)
      );
    }

    return res.status(200).json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getBuyerOrders,
  getOrderDetails,
  getSellerOrders,
  updateOrderStatus
};
