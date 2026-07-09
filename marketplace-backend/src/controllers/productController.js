const Product = require('../models/Product');
const User = require('../models/User');
const { uploadImage } = require('../services/storageService');
const { recordProductView } = require('../services/analyticsService');
const { PRODUCT_STATUS, USER_TYPES } = require('../config/constants');

// @desc    Get all products (with pagination, filtering, search)
// @route   GET /api/products
// @access  Public
const getAllProducts = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, category, search, minPrice, maxPrice, sortBy = '-createdAt' } = req.query;

    const query = { status: PRODUCT_STATUS.ACTIVE };

    // Filtering by Category
    if (category && category !== 'all') {
      query.category = category.toLowerCase();
    }

    // Text Search
    if (search) {
      query.$text = { $search: search };
    }

    // Price Range Filter (against finalPrice after discount)
    if (minPrice || maxPrice) {
      query['pricing.finalPrice'] = {};
      if (minPrice) {
        query['pricing.finalPrice'].$gte = Number(minPrice);
      }
      if (maxPrice) {
        query['pricing.finalPrice'].$lte = Number(maxPrice);
      }
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Get products and populate seller shop details
    const products = await Product.find(query)
      .populate('seller', 'sellerProfile.shopName sellerProfile.rating')
      .sort(sortBy)
      .skip(skip)
      .limit(limitNum);

    const total = await Product.countDocuments(query);

    return res.status(200).json({
      success: true,
      products,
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

// @desc    Get single product details
// @route   GET /api/products/:productId
// @access  Public
const getProductDetails = async (req, res, next) => {
  const { productId } = req.params;

  try {
    const product = await Product.findById(productId)
      .populate('seller', 'firstName lastName email sellerProfile')
      .populate({
        path: 'reviews',
        populate: { path: 'buyer', select: 'firstName profileImage' }
      });

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Async record view metrics (does not block product fetch response)
    recordProductView(product._id, product.seller._id).catch(err =>
      console.error('Error recording view analytics:', err.message)
    );

    return res.status(200).json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a product (Seller only)
// @route   POST /api/seller/products
// @access  Private (Seller)
const createProduct = async (req, res, next) => {
  const { name, description, category, subcategory, brand, basePrice, discount, quantity, sku, specifications, images } = req.body;

  try {
    if (!name || !category || basePrice === undefined || quantity === undefined || !sku) {
      return res.status(400).json({ success: false, message: 'Please provide all required fields (name, category, basePrice, quantity, sku)' });
    }

    // Check if seller account is verified
    if (req.user.sellerProfile.verificationStatus !== 'verified') {
      return res.status(403).json({ success: false, message: 'Your shop is pending verification. You cannot create products yet.' });
    }

    // Check if SKU exists
    const skuExists = await Product.findOne({ 'inventory.sku': sku });
    if (skuExists) {
      return res.status(400).json({ success: false, message: `A product with SKU: '${sku}' already exists.` });
    }

    // Handle image upload fallbacks (uploads base64 or returns beautiful category-specific placeholder)
    const imageUrls = [];
    if (images && Array.isArray(images)) {
      for (const img of images.slice(0, 5)) { // Max 5 images
        const url = await uploadImage(img, category);
        imageUrls.push(url);
      }
    }

    // If no images uploaded, assign a default category image
    if (imageUrls.length === 0) {
      const defaultUrl = await uploadImage(null, category);
      imageUrls.push(defaultUrl);
    }

    const product = await Product.create({
      seller: req.user._id,
      name,
      description,
      category: category.toLowerCase(),
      subcategory,
      brand,
      pricing: {
        basePrice: Number(basePrice),
        discount: Number(discount || 0)
      },
      inventory: {
        quantity: Number(quantity),
        sku,
        reorderLevel: req.body.reorderLevel || 10
      },
      images: imageUrls,
      specifications: specifications || {},
      weight: req.body.weight || '',
      dimensions: req.body.dimensions || '',
      keywords: req.body.keywords || []
    });

    return res.status(201).json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a product (Seller only)
// @route   PUT /api/seller/products/:productId
// @access  Private (Seller)
const updateProduct = async (req, res, next) => {
  const { productId } = req.params;
  const { name, description, basePrice, discount, quantity, status, brand, subcategory, specifications } = req.body;

  try {
    let product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Check owner
    if (product.seller.toString() !== req.user._id.toString() && req.user.userType !== USER_TYPES.ADMIN) {
      return res.status(403).json({ success: false, message: 'Unauthorized. You do not own this product.' });
    }

    // Update basic product details
    if (name) product.name = name;
    if (description) product.description = description;
    if (brand) product.brand = brand;
    if (subcategory) product.subcategory = subcategory;
    if (status) product.status = status;
    if (specifications) product.specifications = specifications;

    // Update pricing
    if (basePrice !== undefined) product.pricing.basePrice = Number(basePrice);
    if (discount !== undefined) product.pricing.discount = Number(discount);

    // Update quantity
    if (quantity !== undefined) product.inventory.quantity = Number(quantity);

    // Revalidate and recalculate (triggering the schema validation and pre-save)
    const updatedProduct = await product.save();

    return res.status(200).json({ success: true, product: updatedProduct });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete product (Seller only)
// @route   DELETE /api/seller/products/:productId
// @access  Private (Seller)
const deleteProduct = async (req, res, next) => {
  const { productId } = req.params;

  try {
    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Check owner
    if (product.seller.toString() !== req.user._id.toString() && req.user.userType !== USER_TYPES.ADMIN) {
      return res.status(403).json({ success: false, message: 'Unauthorized. You do not own this product.' });
    }

    // Use deleteOne instead of remove
    await Product.deleteOne({ _id: productId });

    return res.status(200).json({ success: true, message: 'Product successfully deleted' });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Seller products list
// @route   GET /api/seller/products
// @access  Private (Seller)
const getSellerProducts = async (req, res, next) => {
  const { page = 1, limit = 20, status } = req.query;

  try {
    const query = { seller: req.user._id };
    if (status) {
      query.status = status;
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const products = await Product.find(query)
      .sort('-createdAt')
      .skip(skip)
      .limit(limitNum);

    const total = await Product.countDocuments(query);

    return res.status(200).json({
      success: true,
      products,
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
  getAllProducts,
  getProductDetails,
  createProduct,
  updateProduct,
  deleteProduct,
  getSellerProducts
};
