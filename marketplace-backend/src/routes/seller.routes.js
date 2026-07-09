const express = require('express');
const router = express.Router();
const { getSellerAnalytics, getSellerStats } = require('../controllers/sellerController');
const { getSellerOrders, updateOrderStatus } = require('../controllers/orderController');
const { createProduct, updateProduct, deleteProduct, getSellerProducts } = require('../controllers/productController');
const { protect, authorize } = require('../middlewares/auth');

// Protect all seller routes
router.use(protect);
router.use(authorize('seller', 'admin')); // Sellers and Admins

// Seller Analytics & Stats
router.get('/analytics', getSellerAnalytics);
router.get('/stats', getSellerStats);

// Seller Order Management
router.get('/orders', getSellerOrders);
router.put('/orders/:orderId/status', updateOrderStatus);

// Seller Product Management
router.post('/products', createProduct);
router.put('/products/:productId', updateProduct);
router.delete('/products/:productId', deleteProduct);
router.get('/products', getSellerProducts);

module.exports = router;
