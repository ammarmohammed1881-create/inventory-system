const express = require('express');
const router = express.Router();
const { getDashboardStats, getInventoryTrend } = require('../controllers/dashboardController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/stats', getDashboardStats);
router.get('/inventory-trend', getInventoryTrend);

module.exports = router;
