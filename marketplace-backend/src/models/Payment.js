const mongoose = require('mongoose');

const PaymentSchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true
    },
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User' // Nullable for multi-seller checkouts, or specific for seller transfers
    },
    amount: {
      type: Number,
      required: true
    },
    paymentMethod: {
      type: String
    },
    paymentGateway: {
      type: String,
      enum: ['razorpay', 'stripe'],
      required: true
    },
    transactionId: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    status: {
      type: String,
      enum: ['pending', 'success', 'failed', 'refunded'],
      default: 'pending'
    },
    razorpayDetails: {
      paymentId: { type: String },
      orderId: { type: String },
      signature: { type: String }
    },
    stripeDetails: {
      paymentIntentId: { type: String },
      sessionId: { type: String }
    },
    refund: {
      refundId: { type: String },
      amount: { type: Number },
      reason: { type: String },
      requestedAt: { type: Date },
      processedAt: { type: Date },
      status: { type: String }
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Payment', PaymentSchema);
