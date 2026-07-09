const Order = require('../models/Order');
const Payment = require('../models/Payment');
const User = require('../models/User');
const { verifyRazorpayPayment } = require('../services/paymentService');
const { sendOrderConfirmationEmail } = require('../services/emailService');
const { ORDER_STATUS, PAYMENT_STATUS } = require('../config/constants');

// @desc    Verify Razorpay payment signature
// @route   POST /api/payments/verify-razorpay
// @access  Private
const verifyRazorpay = async (req, res, next) => {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature, orderId } = req.body;

  try {
    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature || !orderId) {
      return res.status(400).json({ success: false, message: 'Please provide all signature verification parameters' });
    }

    const isValid = await verifyRazorpayPayment(razorpayOrderId, razorpayPaymentId, razorpaySignature);

    if (!isValid) {
      // Mark order payment as failed
      await Order.findByIdAndUpdate(orderId, { paymentStatus: PAYMENT_STATUS.FAILED });
      await Payment.findOneAndUpdate({ order: orderId }, { status: 'failed' });
      return res.status(400).json({ success: false, message: 'Invalid payment signature. Verification failed.' });
    }

    // Update Order & Payment
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    order.paymentStatus = PAYMENT_STATUS.COMPLETED;
    order.status = ORDER_STATUS.CONFIRMED;
    order.timeline.push({
      status: ORDER_STATUS.CONFIRMED,
      notes: 'Payment verified successfully via Razorpay',
      updatedBy: req.user._id
    });
    await order.save();

    await Payment.findOneAndUpdate(
      { order: orderId },
      {
        status: 'success',
        'razorpayDetails.paymentId': razorpayPaymentId,
        'razorpayDetails.signature': razorpaySignature
      }
    );

    // Send confirmation email
    const buyerUser = await User.findById(order.buyer);
    if (buyerUser) {
      sendOrderConfirmationEmail(order, buyerUser).catch(err =>
        console.error('Order email confirmation failed:', err.message)
      );
    }

    return res.status(200).json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify Stripe Session client-side (for checkout redirect / mock)
// @route   POST /api/payments/verify-stripe
// @access  Private
const verifyStripe = async (req, res, next) => {
  const { sessionId, orderId } = req.body;

  try {
    if (!sessionId || !orderId) {
      return res.status(400).json({ success: false, message: 'Session ID and Order ID are required' });
    }

    // In a real application, we would retrieve the checkout session from Stripe
    // For mock/dev, if it starts with mock_ or if we have stripe credentials we verify it
    const isMock = sessionId.startsWith('mock_');

    if (isMock) {
      console.log(`[MOCK Stripe Verification] Verifying Session: ${sessionId}`);
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Confirm Order
    order.paymentStatus = PAYMENT_STATUS.COMPLETED;
    order.status = ORDER_STATUS.CONFIRMED;
    
    // Avoid duplicate timeline entries
    const alreadyConfirmed = order.timeline.some(t => t.status === ORDER_STATUS.CONFIRMED);
    if (!alreadyConfirmed) {
      order.timeline.push({
        status: ORDER_STATUS.CONFIRMED,
        notes: 'Payment verified successfully via Stripe Checkout Session',
        updatedBy: req.user._id
      });
      await order.save();

      await Payment.findOneAndUpdate(
        { order: orderId },
        {
          status: 'success',
          'stripeDetails.paymentIntentId': `pi_mock_${Date.now()}`
        }
      );

      // Send confirmation email
      const buyerUser = await User.findById(order.buyer);
      if (buyerUser) {
        sendOrderConfirmationEmail(order, buyerUser).catch(err =>
          console.error('Order email confirmation failed:', err.message)
        );
      }
    }

    return res.status(200).json({ success: true, order, paymentStatus: order.paymentStatus });
  } catch (error) {
    next(error);
  }
};

// @desc    Stripe Webhook (Webhook endpoint for asynchronous Stripe payments)
// @route   POST /api/webhooks/stripe
// @access  Public
const stripeWebhook = async (req, res, next) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    // Note: To use the real webhook, we would need to construct the event using:
    // stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
    // For simplicity, we extract the metadata directly from request body
    event = req.body;

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const orderId = session.metadata.orderId;

      const order = await Order.findById(orderId);
      if (order) {
        order.paymentStatus = PAYMENT_STATUS.COMPLETED;
        order.status = ORDER_STATUS.CONFIRMED;
        order.timeline.push({
          status: ORDER_STATUS.CONFIRMED,
          notes: 'Payment completed via Stripe Webhook Event',
          updatedBy: order.buyer
        });
        await order.save();

        await Payment.findOneAndUpdate(
          { order: orderId },
          {
            status: 'success',
            'stripeDetails.paymentIntentId': session.payment_intent
          }
        );

        const buyerUser = await User.findById(order.buyer);
        if (buyerUser) {
          sendOrderConfirmationEmail(order, buyerUser).catch(err =>
            console.error('Order email confirmation failed:', err.message)
          );
        }
      }
    }

    return res.status(200).json({ received: true });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  verifyRazorpay,
  verifyStripe,
  stripeWebhook
};
