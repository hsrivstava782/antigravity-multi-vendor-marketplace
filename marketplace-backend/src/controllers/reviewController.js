const Review = require('../models/Review');
const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');
const { uploadImage } = require('../services/storageService');

// @desc    Submit a product review
// @route   POST /api/reviews
// @access  Private
const submitReview = async (req, res, next) => {
  const { productId, orderId, rating, title, description, images } = req.body;

  try {
    if (!productId || !rating) {
      return res.status(400).json({ success: false, message: 'Product ID and rating (1-5) are required' });
    }

    const rateNum = Number(rating);
    if (rateNum < 1 || rateNum > 5) {
      return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // 1. Verify if buyer purchased the item
    let verified = false;
    let orderVerified = false;

    if (orderId) {
      const order = await Order.findOne({
        _id: orderId,
        buyer: req.user._id,
        'items.product': productId,
        status: 'delivered'
      });

      if (order) {
        verified = true;
        orderVerified = true;
      }
    } else {
      // Find any delivered order containing this product by this buyer
      const priorOrder = await Order.findOne({
        buyer: req.user._id,
        'items.product': productId,
        status: 'delivered'
      });
      if (priorOrder) {
        verified = true;
      }
    }

    // Handle review images uploads
    const imageUrls = [];
    if (images && Array.isArray(images)) {
      for (const img of images.slice(0, 3)) { // max 3 images
        const url = await uploadImage(img, product.category);
        imageUrls.push(url);
      }
    }

    // 2. Create review
    const review = await Review.create({
      product: productId,
      buyer: req.user._id,
      seller: product.seller,
      order: orderId || null,
      rating: rateNum,
      title: title || '',
      description: description || '',
      images: imageUrls,
      verified,
      orderVerified,
      status: 'approved' // auto approve for simplicity
    });

    // Add review link to Product
    product.reviews.push(review._id);
    await product.save();

    // 3. Aggregate ratings for Product
    const productReviews = await Review.find({ product: productId, status: 'approved' });
    const totalRating = productReviews.reduce((sum, r) => sum + r.rating, 0);
    const avgRating = productReviews.length > 0 ? totalRating / productReviews.length : 0;

    product.rating = Math.round(avgRating * 10) / 10;
    product.reviewCount = productReviews.length;
    await product.save();

    // 4. Aggregate ratings for Seller Profile
    const sellerReviews = await Review.find({ seller: product.seller, status: 'approved' });
    const sellerTotalRating = sellerReviews.reduce((sum, r) => sum + r.rating, 0);
    const sellerAvgRating = sellerReviews.length > 0 ? sellerTotalRating / sellerReviews.length : 0;

    await User.findByIdAndUpdate(product.seller, {
      'sellerProfile.rating': Math.round(sellerAvgRating * 10) / 10,
      'sellerProfile.reviewCount': sellerReviews.length
    });

    return res.status(201).json({ success: true, review });
  } catch (error) {
    next(error);
  }
};

// @desc    Get reviews for a product
// @route   GET /api/reviews/product/:productId
// @access  Public
const getProductReviews = async (req, res, next) => {
  const { productId } = req.params;
  const { page = 1, limit = 10, sortBy = '-createdAt' } = req.query;

  try {
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const query = { product: productId, status: 'approved' };

    const reviews = await Review.find(query)
      .populate('buyer', 'firstName lastName profileImage')
      .sort(sortBy)
      .skip(skip)
      .limit(limitNum);

    const total = await Review.countDocuments(query);

    return res.status(200).json({
      success: true,
      reviews,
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

module.exports = {
  submitReview,
  getProductReviews
};
