const express = require('express');
const router = express.Router();
const Supplier = require('../models/Supplier');
const Purchase = require('../models/Purchase');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.route('/')
  .get(async (req, res) => {
    const { search, page = 1, limit = 20 } = req.query;
    const query = { isActive: true };
    if (search) query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { code: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } }
    ];
    const total = await Supplier.countDocuments(query);
    const suppliers = await Supplier.find(query).sort('name').skip((page - 1) * limit).limit(Number(limit));
    res.json({ success: true, data: suppliers, pagination: { total, page: Number(page), pages: Math.ceil(total / limit) } });
  })
  .post(authorize('admin', 'manager'), async (req, res) => {
    const supplier = await Supplier.create({ ...req.body, createdBy: req.user._id });
    res.status(201).json({ success: true, data: supplier });
  });

router.route('/:id')
  .get(async (req, res) => {
    const supplier = await Supplier.findById(req.params.id);
    if (!supplier) return res.status(404).json({ success: false, message: 'Supplier not found.' });
    res.json({ success: true, data: supplier });
  })
  .put(authorize('admin', 'manager'), async (req, res) => {
    const supplier = await Supplier.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!supplier) return res.status(404).json({ success: false, message: 'Supplier not found.' });
    res.json({ success: true, data: supplier });
  })
  .delete(authorize('admin'), async (req, res) => {
    await Supplier.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ success: true, message: 'Supplier deleted.' });
  });

// Purchase history for a supplier
router.get('/:id/purchases', async (req, res) => {
  const purchases = await Purchase.find({ supplier: req.params.id }).sort('-createdAt').limit(50);
  res.json({ success: true, data: purchases });
});

module.exports = router;
