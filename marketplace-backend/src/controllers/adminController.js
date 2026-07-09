const User = require('../models/User');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { USER_TYPES, SELLER_VERIFICATION_STATUS } = require('../config/constants');

// @desc    Get Admin Dashboard KPI metrics
// @route   GET /api/admin/stats
// @access  Private (Admin only)
const getAdminStats = async (req, res, next) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalBuyers = await User.countDocuments({ userType: USER_TYPES.BUYER });
    const totalSellers = await User.countDocuments({ userType: USER_TYPES.SELLER });
    const totalProducts = await Product.countDocuments();
    const totalOrders = await Order.countDocuments();
    
    // Aggregation for total gross platform revenue (only delivered orders)
    const revenueAgg = await Order.aggregate([
      { $match: { status: 'delivered' } },
      { $group: { _id: null, total: { $sum: '$finalAmount' } } }
    ]);
    const totalRevenue = revenueAgg.length > 0 ? revenueAgg[0].total : 0;

    // Platform's 5% cut
    const platformEarnings = Math.round(totalRevenue * 0.05 * 100) / 100;

    const pendingVerifications = await User.countDocuments({
      userType: USER_TYPES.SELLER,
      'sellerProfile.verificationStatus': SELLER_VERIFICATION_STATUS.PENDING
    });

    return res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalBuyers,
        totalSellers,
        totalProducts,
        totalOrders,
        totalRevenue,
        platformEarnings,
        pendingVerifications
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify or reject a pending seller shop
// @route   POST /api/admin/sellers/:sellerId/verify
// @access  Private (Admin only)
const verifySeller = async (req, res, next) => {
  const { sellerId } = req.params;
  const { status, reason } = req.body;

  try {
    if (!status || !Object.values(SELLER_VERIFICATION_STATUS).includes(status)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid verification status (verified or rejected)' });
    }

    const seller = await User.findById(sellerId);
    if (!seller || seller.userType !== USER_TYPES.SELLER) {
      return res.status(404).json({ success: false, message: 'Seller profile not found' });
    }

    seller.sellerProfile.verificationStatus = status;
    if (status === SELLER_VERIFICATION_STATUS.VERIFIED) {
      seller.sellerProfile.verifiedAt = new Date();
      seller.sellerProfile.rejectionReason = undefined;
    } else if (status === SELLER_VERIFICATION_STATUS.REJECTED) {
      seller.sellerProfile.rejectionReason = reason || 'Documents did not meet criteria';
      seller.sellerProfile.verifiedAt = undefined;
    }

    await seller.save();

    return res.status(200).json({ success: true, seller });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all users list (with search, pagination, and suspension filter)
// @route   GET /api/admin/users
// @access  Private (Admin only)
const getAllUsers = async (req, res, next) => {
  const { page = 1, limit = 20, userType, search } = req.query;

  try {
    const query = {};

    if (userType) {
      query.userType = userType;
    }

    if (search) {
      query.$or = [
        { email: { $regex: search, $options: 'i' } },
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } }
      ];
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const users = await User.find(query)
      .select('-password')
      .sort('-createdAt')
      .skip(skip)
      .limit(limitNum);

    const total = await User.countDocuments(query);

    return res.status(200).json({
      success: true,
      users,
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

// @desc    Suspend or unsuspend a user account
// @route   PUT /api/admin/users/:userId/toggle-status
// @access  Private (Admin only)
const toggleUserStatus = async (req, res, next) => {
  const { userId } = req.params;

  try {
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Admins cannot suspend themselves
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot suspend your own administrator account' });
    }

    user.isActive = !user.isActive;
    await user.save();

    return res.status(200).json({
      success: true,
      message: `Account has been successfully ${user.isActive ? 'activated' : 'suspended'}.`,
      user: {
        id: user._id,
        email: user.email,
        isActive: user.isActive
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Platform Analytics charts (Revenue, Sellers, Categories)
// @route   GET /api/admin/analytics
// @access  Private (Admin only)
const getPlatformAnalytics = async (req, res, next) => {
  try {
    // 1. Monthly revenue breakdown (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyRevenueRaw = await Order.aggregate([
      { $match: { status: 'delivered', createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          revenue: { $sum: '$finalAmount' },
          orders: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyRevenue = monthlyRevenueRaw.map(item => {
      const monthLabel = `${monthNames[item._id.month - 1]} ${item._id.year}`;
      const commission = Math.round(item.revenue * 0.05 * 100) / 100;
      return {
        month: monthLabel,
        revenue: item.revenue,
        commission,
        orders: item.orders
      };
    });

    // 2. Top Sellers (by gross sales)
    const topSellersRaw = await Order.aggregate([
      { $match: { status: 'delivered' } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.seller',
          totalRevenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
          ordersCount: { $sum: 1 }
        }
      },
      { $sort: { totalRevenue: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'sellerInfo'
        }
      },
      { $unwind: '$sellerInfo' }
    ]);

    const topSellers = topSellersRaw.map(item => ({
      shopName: item.sellerInfo.sellerProfile.shopName || `${item.sellerInfo.firstName}'s Shop`,
      email: item.sellerInfo.email,
      totalRevenue: item.totalRevenue,
      platformCommission: Math.round(item.totalRevenue * 0.05 * 100) / 100,
      orders: item.ordersCount
    }));

    // 3. Category Breakdown (accumulated products and sales per category)
    const categoryBreakdownRaw = await Product.aggregate([
      {
        $group: {
          _id: '$category',
          productsCount: { $sum: 1 }
        }
      }
    ]);

    // We can also join category sales from orders
    const categorySales = await Order.aggregate([
      { $match: { status: 'delivered' } },
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'products',
          localField: 'items.product',
          foreignField: '_id',
          as: 'productInfo'
        }
      },
      { $unwind: '$productInfo' },
      {
        $group: {
          _id: '$productInfo.category',
          revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }
        }
      }
    ]);

    const categoryBreakdown = categoryBreakdownRaw.map(cat => {
      const sales = categorySales.find(s => s._id === cat._id);
      return {
        category: cat._id,
        products: cat.productsCount,
        revenue: sales ? sales.revenue : 0
      };
    });

    return res.status(200).json({
      success: true,
      monthlyRevenue,
      topSellers,
      categoryBreakdown
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminStats,
  verifySeller,
  getAllUsers,
  toggleUserStatus,
  getPlatformAnalytics
};
