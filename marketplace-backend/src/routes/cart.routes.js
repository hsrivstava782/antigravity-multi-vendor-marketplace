const express = require('express');
const router = express.Router();
const {
  getCart,
  addToCart,
  removeFromCart,
  updateCartQuantity,
  clearCart
} = require('../controllers/cartController');
const { protect, authorize } = require('../middlewares/auth');

// Protect all routes
router.use(protect);
router.use(authorize('buyer', 'admin')); // Buyers and admins (for testing/support)

router.get('/', getCart);
router.post('/add', addToCart);
router.delete('/remove/:productId', removeFromCart);
router.put('/update/:productId', updateCartQuantity);
router.delete('/clear', clearCart);

module.exports = router;
