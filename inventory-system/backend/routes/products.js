const express = require('express');
const router = express.Router();
const {
  getProducts, getProduct, createProduct, updateProduct, deleteProduct,
  adjustStock, getProductHistory, getLowStockProducts, getExpiringProducts
} = require('../controllers/productController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(protect);

router.get('/low-stock', getLowStockProducts);
router.get('/expiring', getExpiringProducts);
router.route('/').get(getProducts).post(authorize('admin', 'manager'), upload.single('image'), createProduct);
router.route('/:id')
  .get(getProduct)
  .put(authorize('admin', 'manager'), upload.single('image'), updateProduct)
  .delete(authorize('admin'), deleteProduct);
router.post('/:id/adjust-stock', authorize('admin', 'manager'), adjustStock);
router.get('/:id/history', getProductHistory);

module.exports = router;
