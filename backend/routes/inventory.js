// inventory.js
const express = require('express');
const router = express.Router();
const { InventoryLog } = require('../models/index');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/', async (req, res) => {
  const { product, type, page = 1, limit = 30 } = req.query;
  const query = {};
  if (product) query.product = product;
  if (type) query.type = type;
  const total = await InventoryLog.countDocuments(query);
  const logs = await InventoryLog.find(query)
    .populate('product', 'name sku')
    .populate('createdBy', 'name')
    .populate('warehouse', 'name')
    .sort('-createdAt')
    .skip((page - 1) * limit)
    .limit(Number(limit));
  res.json({ success: true, data: logs, pagination: { total, page: Number(page), pages: Math.ceil(total / limit) } });
});

module.exports = router;
