const express = require('express');
const router = express.Router();
const {
  createOrder,
  getBuyerOrders,
  getOrderDetails
} = require('../controllers/orderController');
const { protect } = require('../middlewares/auth');

router.use(protect);

router.post('/create', createOrder);
router.get('/', getBuyerOrders);
router.get('/:orderId', getOrderDetails);

module.exports = router;
