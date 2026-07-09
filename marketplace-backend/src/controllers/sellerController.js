const Order = require('../models/Order');
const Product = require('../models/Product');
const Review = require('../models/Review');
const Analytics = require('../models/Analytics');
const User = require('../models/User');

// @desc    Get seller analytics
// @route   GET /api/seller/analytics
// @access  Private (Seller)
const getSellerAnalytics = async (req, res, next) => {
  try {
    // 1. Compile overall metrics
    const totalProducts = await Product.countDocuments({ seller: req.user._id });
    const activeProducts = await Product.countDocuments({ seller: req.user._id, status: 'active' });
    
    // Aggregation for overall sales statistics
    const salesStats = await Order.aggregate([
      { $match: { 'items.seller': req.user._id, status: 'delivered' } },
      { $unwind: '$items' },
      { $match: { 'items.seller': req.user._id } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
          totalOrders: { $addToSet: '$_id' }, // unique order count
          totalItemsSold: { $sum: '$items.quantity' }
        }
      }
    ]);

    const grossRevenue = salesStats.length > 0 ? salesStats[0].totalRevenue : 0;
    const totalOrdersCount = salesStats.length > 0 ? salesStats[0].totalOrders.length : 0;
    const averageOrderVal = totalOrdersCount > 0 ? Math.round((grossRevenue / totalOrdersCount) * 100) / 100 : 0;

    // Target 5% fee calculations
    const commissionPaid = Math.round(grossRevenue * 0.05 * 100) / 100;
    const netRevenue = Math.round((grossRevenue - commissionPaid) * 100) / 100;
    
    // Savings compared to a 30% standard commission platform
    const standardCommissionPaid = Math.round(grossRevenue * 0.30 * 100) / 100;
    const sellerSavings = Math.round((standardCommissionPaid - commissionPaid) * 100) / 100;

    // 2. Fetch daily sales (last 30 days) from Analytics
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const dailyAnalytics = await Analytics.find({
      seller: req.user._id,
      date: { $gte: thirtyDaysAgo }
    }).sort('date');

    const dailySales = dailyAnalytics.map(day => ({
      date: day.date.toISOString().split('T')[0],
      revenue: day.metrics.totalRevenue,
      netRevenue: Math.round(day.metrics.totalRevenue * 0.95 * 100) / 100,
      orders: day.metrics.totalOrders
    }));

    // 3. Compile top selling products
    const topProductsRaw = await Product.find({ seller: req.user._id })
      .sort('-totalSales') // or sort by viewCount
      .limit(5)
      .select('name viewCount clickCount inventory.quantity pricing.basePrice');

    // Compile from orders
    const topSellerItems = await Order.aggregate([
      { $match: { 'items.seller': req.user._id, status: 'delivered' } },
      { $unwind: '$items' },
      { $match: { 'items.seller': req.user._id } },
      {
        $group: {
          _id: '$items.product',
          sales: { $sum: '$items.quantity' },
          revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }
        }
      },
      { $sort: { sales: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'products',
          localField: '_id',
          foreignField: '_id',
          as: 'productDetails'
        }
      },
      { $unwind: '$productDetails' }
    ]);

    const topProducts = topSellerItems.map(item => ({
      name: item.productDetails.name,
      sales: item.sales,
      revenue: item.revenue,
      netRevenue: Math.round(item.revenue * 0.95 * 100) / 100
    }));

    return res.status(200).json({
      success: true,
      metrics: {
        totalRevenue: grossRevenue,
        netRevenue,
        commissionPaid,
        savingsVsStandard30: sellerSavings,
        totalOrders: totalOrdersCount,
        averageOrderValue: averageOrderVal,
        activeProducts,
        totalProducts,
        rating: req.user.sellerProfile.rating || 0
      },
      dailySales,
      topProducts
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get seller stats dashboard
// @route   GET /api/seller/stats
// @access  Private (Seller)
const getSellerStats = async (req, res, next) => {
  try {
    // 1. Order status counts
    const pendingOrders = await Order.countDocuments({ 'items.seller': req.user._id, status: 'pending' });
    const shippedOrders = await Order.countDocuments({ 'items.seller': req.user._id, status: 'shipped' });
    const deliveredOrders = await Order.countDocuments({ 'items.seller': req.user._id, status: 'delivered' });

    // 2. Reviews metrics
    const totalReviews = await Review.countDocuments({ seller: req.user._id, status: 'approved' });
    const averageRating = req.user.sellerProfile.rating || 0;

    // 3. This month vs last month revenue
    const startOfThisMonth = new Date();
    startOfThisMonth.setDate(1);
    startOfThisMonth.setHours(0, 0, 0, 0);

    const startOfLastMonth = new Date(startOfThisMonth);
    startOfLastMonth.setMonth(startOfLastMonth.getMonth() - 1);

    // This month revenue
    const thisMonthOrders = await Order.aggregate([
      {
        $match: {
          'items.seller': req.user._id,
          status: 'delivered',
          createdAt: { $gte: startOfThisMonth }
        }
      },
      { $unwind: '$items' },
      { $match: { 'items.seller': req.user._id } },
      { $group: { _id: null, revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } } } }
    ]);
    const thisMonthRevenue = thisMonthOrders.length > 0 ? thisMonthOrders[0].revenue : 0;

    // Last month revenue
    const lastMonthOrders = await Order.aggregate([
      {
        $match: {
          'items.seller': req.user._id,
          status: 'delivered',
          createdAt: { $gte: startOfLastMonth, $lt: startOfThisMonth }
        }
      },
      { $unwind: '$items' },
      { $match: { 'items.seller': req.user._id } },
      { $group: { _id: null, revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } } } }
    ]);
    const lastMonthRevenue = lastMonthOrders.length > 0 ? lastMonthOrders[0].revenue : 0;

    return res.status(200).json({
      success: true,
      stats: {
        pendingOrders,
        shippedOrders,
        deliveredOrders,
        totalReviews,
        averageRating,
        thisMonthRevenue,
        lastMonthRevenue
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSellerAnalytics,
  getSellerStats
};
