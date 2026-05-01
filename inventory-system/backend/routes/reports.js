// reports.js
const express = require('express');
const router = express.Router();
const { getSalesReport, getInventoryReport, getProfitLossReport, getExpiryReport } = require('../controllers/reportController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/sales', getSalesReport);
router.get('/inventory', getInventoryReport);
router.get('/profit-loss', getProfitLossReport);
router.get('/expiry', getExpiryReport);

module.exports = router;
