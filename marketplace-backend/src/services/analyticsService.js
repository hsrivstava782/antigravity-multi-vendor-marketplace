const Analytics = require('../models/Analytics');
const User = require('../models/User');
const Product = require('../models/Product');

/**
 * Increment product view count
 */
const recordProductView = async (productId, sellerId) => {
  try {
    // Increment viewCount on Product document
    await Product.findByIdAndUpdate(productId, { $inc: { viewCount: 1 } });

    // Update viewCount on today's Analytics document for the seller
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    await Analytics.findOneAndUpdate(
      { seller: sellerId, date: today },
      { $inc: { 'metrics.viewCount': 1 } },
      { upsert: true, new: true }
    );
  } catch (error) {
    console.error('Error recording product view:', error.message);
  }
};

/**
 * Record a sale: updates daily analytics and aggregated seller metrics
 */
const recordSale = async (sellerId, productId, quantity, revenue) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // 1. Update daily analytics metrics
    const analyticDoc = await Analytics.findOne({ seller: sellerId, date: today });
    
    if (!analyticDoc) {
      // Create new daily analytics doc
      await Analytics.create({
        seller: sellerId,
        date: today,
        metrics: {
          totalOrders: 1,
          totalRevenue: revenue,
          totalItems: quantity,
          topProducts: [{ product: productId, sales: quantity, revenue: revenue }]
        }
      });
    } else {
      // Find if product already in topProducts
      let productIndex = analyticDoc.metrics.topProducts.findIndex(
        p => p.product.toString() === productId.toString()
      );

      if (productIndex > -1) {
        analyticDoc.metrics.topProducts[productIndex].sales += quantity;
        analyticDoc.metrics.topProducts[productIndex].revenue += revenue;
      } else {
        analyticDoc.metrics.topProducts.push({
          product: productId,
          sales: quantity,
          revenue: revenue
        });
      }

      analyticDoc.metrics.totalOrders += 1;
      analyticDoc.metrics.totalRevenue += revenue;
      analyticDoc.metrics.totalItems += quantity;
      
      // Calculate average order value and conversion rate
      const views = analyticDoc.metrics.viewCount || 1;
      analyticDoc.metrics.conversionRate = Math.round((analyticDoc.metrics.totalOrders / views) * 100 * 100) / 100;
      analyticDoc.metrics.averageOrderValue = Math.round((analyticDoc.metrics.totalRevenue / analyticDoc.metrics.totalOrders) * 100) / 100;

      await analyticDoc.save();
    }

    // 2. Update user seller profile aggregates
    await User.findByIdAndUpdate(sellerId, {
      $inc: {
        'sellerProfile.totalSales': quantity,
        'sellerProfile.totalRevenue': revenue
      }
    });

  } catch (error) {
    console.error('Error recording sale analytics:', error.message);
  }
};

module.exports = {
  recordProductView,
  recordSale
};
