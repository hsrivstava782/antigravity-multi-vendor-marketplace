const express = require('express');
const router = express.Router();
const { getAllProducts, getProductDetails } = require('../controllers/productController');

router.get('/', getAllProducts);
router.get('/:productId', getProductDetails);

module.exports = router;
