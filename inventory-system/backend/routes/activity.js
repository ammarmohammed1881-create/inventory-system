// activity.js
const express = require('express');
const router = express.Router();
const { ActivityLog } = require('../models/index');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.get('/', authorize('admin', 'manager'), async (req, res) => {
  const { module, user, page = 1, limit = 50 } = req.query;
  const query = {};
  if (module) query.module = module;
  if (user) query.user = user;
  const total = await ActivityLog.countDocuments(query);
  const logs = await ActivityLog.find(query).populate('user', 'name avatar role').sort('-createdAt').skip((page - 1) * limit).limit(Number(limit));
  res.json({ success: true, data: logs, pagination: { total, page: Number(page), pages: Math.ceil(total / limit) } });
});

module.exports = router;
