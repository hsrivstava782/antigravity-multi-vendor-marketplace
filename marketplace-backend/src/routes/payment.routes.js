const express = require('express');
const router = express.Router();
const { verifyRazorpay, verifyStripe } = require('../controllers/paymentController');
const { protect } = require('../middlewares/auth');

router.use(protect);

router.post('/verify-razorpay', verifyRazorpay);
router.post('/verify-stripe', verifyStripe);

module.exports = router;
