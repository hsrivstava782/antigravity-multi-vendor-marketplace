const Stripe = require('stripe');
const Razorpay = require('razorpay');
const crypto = require('crypto');

const isStripeMock = !process.env.STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY.includes('mock');
const isRazorpayMock = !process.env.RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID.includes('mock');

let stripe = null;
let razorpay = null;

if (!isStripeMock) {
  try {
    stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  } catch (err) {
    console.warn('Stripe initialization failed. Payments will run in MOCK mode.', err.message);
  }
}

if (!isRazorpayMock) {
  try {
    razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET
    });
  } catch (err) {
    console.warn('Razorpay initialization failed. Payments will run in MOCK mode.', err.message);
  }
}

/**
 * Creates Stripe Checkout Session
 */
const createStripeSession = async (order) => {
  if (isStripeMock || !stripe) {
    console.log(`[MOCK PAYMENT] Creating Stripe Session for Order ${order.orderNumber}`);
    return {
      success: true,
      sessionId: `mock_stripe_session_${order._id}_${Date.now()}`,
      amount: order.finalAmount,
      url: `http://localhost:3000/payment-success?gateway=stripe&orderId=${order._id}&session_id=mock_stripe_session_${order._id}`
    };
  }

  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: order.items.map(item => ({
        price_data: {
          currency: 'usd',
          product_data: {
            name: `Product Reference: ${item.product.toString()}`,
          },
          unit_amount: Math.round(item.price * 100) // in cents
        },
        quantity: item.quantity
      })),
      mode: 'payment',
      success_url: `http://localhost:3000/payment-success?gateway=stripe&orderId=${order._id}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `http://localhost:3000/payment-failed?gateway=stripe&orderId=${order._id}`,
      metadata: {
        orderId: order._id.toString()
      }
    });

    return {
      success: true,
      sessionId: session.id,
      amount: order.finalAmount,
      url: session.url
    };
  } catch (error) {
    console.error('Stripe session creation error:', error.message);
    throw error;
  }
};

/**
 * Creates Razorpay Order
 */
const createRazorpayOrder = async (order) => {
  if (isRazorpayMock || !razorpay) {
    console.log(`[MOCK PAYMENT] Creating Razorpay Order for Order ${order.orderNumber}`);
    return {
      success: true,
      razorpayOrderId: `mock_rzp_order_${order._id}_${Date.now()}`,
      razorpayKey: process.env.RAZORPAY_KEY_ID || 'mock_razorpay_key_id',
      amount: order.finalAmount
    };
  }

  try {
    const options = {
      amount: Math.round(order.finalAmount * 100), // in paise
      currency: 'INR',
      receipt: order.orderNumber,
      notes: {
        orderId: order._id.toString()
      }
    };

    const rzpOrder = await razorpay.orders.create(options);

    return {
      success: true,
      razorpayOrderId: rzpOrder.id,
      razorpayKey: process.env.RAZORPAY_KEY_ID,
      amount: order.finalAmount
    };
  } catch (error) {
    console.error('Razorpay order creation error:', error.message);
    throw error;
  }
};

/**
 * Verifies Razorpay signature
 */
const verifyRazorpayPayment = async (razorpayOrderId, razorpayPaymentId, razorpaySignature) => {
  if (isRazorpayMock || !razorpay) {
    console.log(`[MOCK PAYMENT] Verifying Razorpay Payment for Order ${razorpayOrderId}`);
    if (razorpayOrderId.startsWith('mock_')) {
      return true;
    }
    return false;
  }

  try {
    const text = razorpayOrderId + '|' + razorpayPaymentId;
    const generated_signature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(text)
      .digest('hex');

    return generated_signature === razorpaySignature;
  } catch (error) {
    console.error('Razorpay signature verification error:', error.message);
    return false;
  }
};

module.exports = {
  createStripeSession,
  createRazorpayOrder,
  verifyRazorpayPayment
};
