/**
 * Activity Logger Middleware
 */

const { ActivityLog } = require('../models/index');

const logActivity = (action, module, getDescription) => {
  return async (req, res, next) => {
    const originalJson = res.json.bind(res);
    res.json = async (data) => {
      if (req.user && data.success !== false) {
        try {
          const description = typeof getDescription === 'function'
            ? getDescription(req, data)
            : getDescription;

          await ActivityLog.create({
            user: req.user._id,
            action,
            module,
            description,
            resourceId: data.data?._id || req.params?.id,
            resourceType: module,
            ipAddress: req.ip || req.connection.remoteAddress,
            userAgent: req.get('User-Agent'),
            metadata: { method: req.method, url: req.originalUrl }
          });
        } catch (err) {
          // Don't fail request if logging fails
          console.error('Activity log error:', err.message);
        }
      }
      return originalJson(data);
    };
    next();
  };
};

module.exports = logActivity;
