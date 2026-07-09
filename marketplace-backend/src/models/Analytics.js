const mongoose = require('mongoose');

const AnalyticsSchema = new mongoose.Schema(
  {
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    date: {
      type: Date,
      required: true,
      default: () => {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        return d;
      }
    },
    metrics: {
      totalOrders: { type: Number, default: 0 },
      totalRevenue: { type: Number, default: 0 },
      totalItems: { type: Number, default: 0 },
      topProducts: [
        {
          product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
          sales: { type: Number, default: 0 },
          revenue: { type: Number, default: 0 }
        }
      ],
      viewCount: { type: Number, default: 0 },
      conversionRate: { type: Number, default: 0 }, // percentage
      averageOrderValue: { type: Number, default: 0 }
    }
  },
  {
    timestamps: true
  }
);

// Create compound index for querying specific days for specific sellers
AnalyticsSchema.index({ seller: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Analytics', AnalyticsSchema);
