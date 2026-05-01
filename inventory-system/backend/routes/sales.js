const express = require('express');
const router = express.Router();
const { getSales, getSale, createSale, updatePayment, cancelSale, getSalesStats } = require('../controllers/saleController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.get('/stats', getSalesStats);
router.route('/').get(getSales).post(createSale);
router.route('/:id').get(getSale);
router.patch('/:id/payment', authorize('admin', 'manager'), updatePayment);
router.patch('/:id/cancel', authorize('admin', 'manager'), cancelSale);

module.exports = router;
