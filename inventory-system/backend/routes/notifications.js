// notifications.js
const express = require('express');
const router = express.Router();
const { Notification } = require('../models/index');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/', async (req, res) => {
  const { isRead, page = 1, limit = 20 } = req.query;
  const query = {};
  if (isRead !== undefined) query.isRead = isRead === 'true';
  const total = await Notification.countDocuments(query);
  const notifications = await Notification.find(query).populate('product', 'name sku').sort('-createdAt').skip((page - 1) * limit).limit(Number(limit));
  res.json({ success: true, data: notifications, pagination: { total, page: Number(page), pages: Math.ceil(total / limit) }, unread: await Notification.countDocuments({ isRead: false }) });
});

router.patch('/:id/read', async (req, res) => {
  const notification = await Notification.findByIdAndUpdate(req.params.id, { isRead: true, $addToSet: { readBy: req.user._id } }, { new: true });
  res.json({ success: true, data: notification });
});

router.patch('/read-all', async (req, res) => {
  await Notification.updateMany({ isRead: false }, { isRead: true });
  res.json({ success: true, message: 'All notifications marked as read.' });
});

module.exports = router;
