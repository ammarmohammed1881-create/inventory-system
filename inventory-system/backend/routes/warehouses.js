const express = require('express');
const router = express.Router();
const { Warehouse } = require('../models/index');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.route('/')
  .get(async (req, res) => {
    const warehouses = await Warehouse.find({ isActive: true }).populate('manager', 'name email');
    res.json({ success: true, data: warehouses });
  })
  .post(authorize('admin'), async (req, res) => {
    const warehouse = await Warehouse.create(req.body);
    res.status(201).json({ success: true, data: warehouse });
  });

router.route('/:id')
  .put(authorize('admin'), async (req, res) => {
    const warehouse = await Warehouse.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ success: true, data: warehouse });
  })
  .delete(authorize('admin'), async (req, res) => {
    await Warehouse.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ success: true, message: 'Warehouse deleted.' });
  });

module.exports = router;
