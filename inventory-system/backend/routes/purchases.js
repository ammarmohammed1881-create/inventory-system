const express = require('express');
const router = express.Router();
const { getPurchases, getPurchase, createPurchase, receivePurchase, cancelPurchase } = require('../controllers/purchaseController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.route('/').get(getPurchases).post(authorize('admin', 'manager'), createPurchase);
router.route('/:id').get(getPurchase);
router.patch('/:id/receive', authorize('admin', 'manager'), receivePurchase);
router.patch('/:id/cancel', authorize('admin', 'manager'), cancelPurchase);

module.exports = router;
