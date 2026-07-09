const express = require('express');
const router = express.Router();
const {
  getAdminStats,
  verifySeller,
  getAllUsers,
  toggleUserStatus,
  getPlatformAnalytics
} = require('../controllers/adminController');
const { protect, authorize } = require('../middlewares/auth');

// Protect all admin routes
router.use(protect);
router.use(authorize('admin'));

router.get('/stats', getAdminStats);
router.post('/sellers/:sellerId/verify', verifySeller);
router.get('/users', getAllUsers);
router.put('/users/:userId/toggle-status', toggleUserStatus);
router.get('/analytics', getPlatformAnalytics);

module.exports = router;
