const Cart = require('../models/Cart');
const Product = require('../models/Product');

// Helper to populate cart items product details
const getPopulatedCart = async (userId) => {
  return Cart.findOne({ buyer: userId })
    .populate({
      path: 'items.product',
      select: 'name images pricing inventory status'
    });
};

// @desc    Get user's cart
// @route   GET /api/cart
// @access  Private
const getCart = async (req, res, next) => {
  try {
    let cart = await getPopulatedCart(req.user._id);

    // If cart doesn't exist, create an empty one
    if (!cart) {
      cart = await Cart.create({ buyer: req.user._id, items: [] });
    }

    return res.status(200).json({ success: true, cart });
  } catch (error) {
    next(error);
  }
};

// @desc    Add product to cart
// @route   POST /api/cart/add
// @access  Private
const addToCart = async (req, res, next) => {
  const { productId, quantity = 1 } = req.body;

  try {
    if (!productId) {
      return res.status(400).json({ success: false, message: 'Product ID is required' });
    }

    // 1. Check if product exists and is active
    const product = await Product.findById(productId);
    if (!product || product.status !== 'active') {
      return res.status(404).json({ success: false, message: 'Product not found or unavailable' });
    }

    // 2. Check inventory stock
    if (product.inventory.quantity < quantity) {
      return res.status(400).json({ success: false, message: `Only ${product.inventory.quantity} items left in stock` });
    }

    // 3. Find user's cart
    let cart = await Cart.findOne({ buyer: req.user._id });

    if (!cart) {
      cart = new Cart({ buyer: req.user._id, items: [] });
    }

    // 4. Check if item is already in cart
    const itemIndex = cart.items.findIndex(item => item.product.toString() === productId.toString());

    if (itemIndex > -1) {
      // Check stock limits before updating
      const newQty = cart.items[itemIndex].quantity + Number(quantity);
      if (product.inventory.quantity < newQty) {
        return res.status(400).json({ success: false, message: `Cannot add more. Total cart quantity (${newQty}) exceeds stock availability.` });
      }
      cart.items[itemIndex].quantity = newQty;
      cart.items[itemIndex].price = product.pricing.finalPrice; // Update price to current final price
    } else {
      // Add new item
      cart.items.push({
        product: productId,
        quantity: Number(quantity),
        price: product.pricing.finalPrice,
        seller: product.seller
      });
    }

    await cart.save();
    
    // Get freshly populated cart
    const populatedCart = await getPopulatedCart(req.user._id);

    return res.status(200).json({ success: true, cart: populatedCart });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove product from cart
// @route   DELETE /api/cart/remove/:productId
// @access  Private
const removeFromCart = async (req, res, next) => {
  const { productId } = req.params;

  try {
    let cart = await Cart.findOne({ buyer: req.user._id });

    if (!cart) {
      return res.status(404).json({ success: false, message: 'Cart not found' });
    }

    // Remove item
    cart.items = cart.items.filter(item => item.product.toString() !== productId.toString());
    await cart.save();

    const populatedCart = await getPopulatedCart(req.user._id);
    return res.status(200).json({ success: true, cart: populatedCart });
  } catch (error) {
    next(error);
  }
};

// @desc    Update cart item quantity
// @route   PUT /api/cart/update/:productId
// @access  Private
const updateCartQuantity = async (req, res, next) => {
  const { productId } = req.params;
  const { quantity } = req.body;

  try {
    if (quantity === undefined || Number(quantity) < 1) {
      return res.status(400).json({ success: false, message: 'Valid quantity is required (min 1)' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Verify stock
    if (product.inventory.quantity < quantity) {
      return res.status(400).json({ success: false, message: `Only ${product.inventory.quantity} items left in stock` });
    }

    let cart = await Cart.findOne({ buyer: req.user._id });

    if (!cart) {
      return res.status(404).json({ success: false, message: 'Cart not found' });
    }

    const itemIndex = cart.items.findIndex(item => item.product.toString() === productId.toString());

    if (itemIndex === -1) {
      return res.status(404).json({ success: false, message: 'Item not found in cart' });
    }

    cart.items[itemIndex].quantity = Number(quantity);
    cart.items[itemIndex].price = product.pricing.finalPrice; // update price
    await cart.save();

    const populatedCart = await getPopulatedCart(req.user._id);
    return res.status(200).json({ success: true, cart: populatedCart });
  } catch (error) {
    next(error);
  }
};

// @desc    Clear entire cart
// @route   DELETE /api/cart/clear
// @access  Private
const clearCart = async (req, res, next) => {
  try {
    let cart = await Cart.findOne({ buyer: req.user._id });

    if (cart) {
      cart.items = [];
      await cart.save();
    }

    return res.status(200).json({ success: true, message: 'Cart successfully cleared' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCart,
  addToCart,
  removeFromCart,
  updateCartQuantity,
  clearCart
};
