const express = require('express');
const router = express.Router();
const { submitReview, getProductReviews } = require('../controllers/reviewController');
const { protect } = require('../middlewares/auth');

router.post('/', protect, submitReview);
router.get('/product/:productId', getProductReviews);

module.exports = router;
