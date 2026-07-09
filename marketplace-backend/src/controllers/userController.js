const User = require('../models/User');
const Address = require('../models/Address');
const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');

// ==========================================
// ADDRESS ACTIONS
// ==========================================

// @desc    Get all saved addresses
// @route   GET /api/users/addresses
// @access  Private
const getAddresses = async (req, res, next) => {
  try {
    const addresses = await Address.find({ user: req.user._id });
    return res.status(200).json({ success: true, addresses });
  } catch (error) {
    next(error);
  }
};

// @desc    Add a delivery address
// @route   POST /api/users/addresses
// @access  Private
const addAddress = async (req, res, next) => {
  const { recipientName, phone, street, city, state, postalCode, country, label, isDefault } = req.body;

  try {
    if (!recipientName || !phone || !street || !city || !state || !postalCode || !country) {
      return res.status(400).json({ success: false, message: 'Please fill in all address parameters' });
    }

    const address = await Address.create({
      user: req.user._id,
      recipientName,
      phone,
      street,
      city,
      state,
      postalCode,
      country,
      label: label || 'home',
      isDefault: isDefault || false
    });

    // Add to User references list
    await User.findByIdAndUpdate(req.user._id, { $push: { addresses: address._id } });

    // Fetch all addresses to return
    const addresses = await Address.find({ user: req.user._id });

    return res.status(201).json({ success: true, address, addresses });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a delivery address
// @route   PUT /api/users/addresses/:addressId
// @access  Private
const updateAddress = async (req, res, next) => {
  const { addressId } = req.params;

  try {
    const address = await Address.findById(addressId);
    if (!address) {
      return res.status(404).json({ success: false, message: 'Address not found' });
    }

    if (address.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized access to address record' });
    }

    // Update fields
    address.recipientName = req.body.recipientName || address.recipientName;
    address.phone = req.body.phone || address.phone;
    address.street = req.body.street || address.street;
    address.city = req.body.city || address.city;
    address.state = req.body.state || address.state;
    address.postalCode = req.body.postalCode || address.postalCode;
    address.country = req.body.country || address.country;
    address.label = req.body.label || address.label;
    
    if (req.body.isDefault !== undefined) {
      address.isDefault = req.body.isDefault;
    }

    await address.save();

    const addresses = await Address.find({ user: req.user._id });
    return res.status(200).json({ success: true, address, addresses });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a delivery address
// @route   DELETE /api/users/addresses/:addressId
// @access  Private
const deleteAddress = async (req, res, next) => {
  const { addressId } = req.params;

  try {
    const address = await Address.findById(addressId);
    if (!address) {
      return res.status(404).json({ success: false, message: 'Address not found' });
    }

    if (address.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    await Address.deleteOne({ _id: addressId });
    await User.findByIdAndUpdate(req.user._id, { $pull: { addresses: addressId } });

    const addresses = await Address.find({ user: req.user._id });
    return res.status(200).json({ success: true, addresses });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// WISHLIST ACTIONS
// ==========================================

// @desc    Get user's wishlist
// @route   GET /api/users/wishlist
// @access  Private
const getWishlist = async (req, res, next) => {
  try {
    let wishlist = await Wishlist.findOne({ buyer: req.user._id }).populate({
      path: 'items.product',
      select: 'name images pricing rating reviewCount status'
    });

    if (!wishlist) {
      wishlist = await Wishlist.create({ buyer: req.user._id, items: [] });
    }

    return res.status(200).json({ success: true, wishlist });
  } catch (error) {
    next(error);
  }
};

// @desc    Add product to wishlist
// @route   POST /api/users/wishlist/add
// @access  Private
const addToWishlist = async (req, res, next) => {
  const { productId } = req.body;

  try {
    if (!productId) {
      return res.status(400).json({ success: false, message: 'Product ID is required' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    let wishlist = await Wishlist.findOne({ buyer: req.user._id });

    if (!wishlist) {
      wishlist = new Wishlist({ buyer: req.user._id, items: [] });
    }

    // Check duplicate
    const exists = wishlist.items.some(item => item.product.toString() === productId.toString());

    if (!exists) {
      wishlist.items.push({ product: productId });
      await wishlist.save();
    }

    const populated = await Wishlist.findById(wishlist._id).populate({
      path: 'items.product',
      select: 'name images pricing rating reviewCount status'
    });

    return res.status(200).json({ success: true, wishlist: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove product from wishlist
// @route   DELETE /api/users/wishlist/remove/:productId
// @access  Private
const removeFromWishlist = async (req, res, next) => {
  const { productId } = req.params;

  try {
    const wishlist = await Wishlist.findOne({ buyer: req.user._id });

    if (!wishlist) {
      return res.status(404).json({ success: false, message: 'Wishlist not found' });
    }

    wishlist.items = wishlist.items.filter(item => item.product.toString() !== productId.toString());
    await wishlist.save();

    const populated = await Wishlist.findById(wishlist._id).populate({
      path: 'items.product',
      select: 'name images pricing rating reviewCount status'
    });

    return res.status(200).json({ success: true, wishlist: populated });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAddresses,
  addAddress,
  updateAddress,
  deleteAddress,
  getWishlist,
  addToWishlist,
  removeFromWishlist
};
