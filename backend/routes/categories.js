// categories.js
const express = require('express');
const router = express.Router();
const Category = require('../models/Category');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.route('/')
  .get(async (req, res) => {
    const categories = await Category.find({ isActive: true }).populate('productCount').sort('name');
    res.json({ success: true, data: categories });
  })
  .post(authorize('admin', 'manager'), async (req, res) => {
    const category = await Category.create({ ...req.body, createdBy: req.user._id });
    res.status(201).json({ success: true, data: category });
  });

router.route('/:id')
  .put(authorize('admin', 'manager'), async (req, res) => {
    const category = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!category) return res.status(404).json({ success: false, message: 'Category not found.' });
    res.json({ success: true, data: category });
  })
  .delete(authorize('admin'), async (req, res) => {
    await Category.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ success: true, message: 'Category deleted.' });
  });

module.exports = router;
