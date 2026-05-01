const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

// Update my profile
router.put('/profile', async (req, res) => {
  const allowedFields = ['name', 'avatar'];
  const updates = {};
  allowedFields.forEach(field => { if (req.body[field] !== undefined) updates[field] = req.body[field]; });
  const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
  res.json({ success: true, data: user });
});

// Admin: Get all users
router.get('/', authorize('admin'), async (req, res) => {
  const users = await User.find().populate('warehouse', 'name').sort('-createdAt');
  res.json({ success: true, data: users });
});

// Admin: Update user
router.put('/:id', authorize('admin'), async (req, res) => {
  const allowedFields = ['name', 'role', 'isActive', 'warehouse'];
  const updates = {};
  allowedFields.forEach(field => { if (req.body[field] !== undefined) updates[field] = req.body[field]; });
  const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true });
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
  res.json({ success: true, data: user });
});

// Admin: Delete user
router.delete('/:id', authorize('admin'), async (req, res) => {
  if (req.params.id === req.user._id.toString()) {
    return res.status(400).json({ success: false, message: 'Cannot delete your own account.' });
  }
  await User.findByIdAndUpdate(req.params.id, { isActive: false });
  res.json({ success: true, message: 'User deactivated.' });
});

module.exports = router;
