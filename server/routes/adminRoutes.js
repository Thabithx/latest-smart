const express = require('express');
const router = express.Router();
const { getDashboardStats } = require('../controllers/adminController');
const { getPixelInsights } = require('../controllers/analyticsController');
const { protect, admin } = require('../middleware/authMiddleware');

router.get('/stats', protect, admin, getDashboardStats);
router.get('/pixel-insights', protect, admin, getPixelInsights);

module.exports = router;
