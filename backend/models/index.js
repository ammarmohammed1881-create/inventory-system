/**
 * Inventory Log Model - Stock Movement History
 */

const mongoose = require('mongoose');

const inventoryLogSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  type: {
    type: String,
    enum: ['stock_in', 'stock_out', 'adjustment', 'sale', 'purchase', 'return', 'transfer', 'damage', 'expired'],
    required: true
  },
  quantity: { type: Number, required: true },
  previousQuantity: { type: Number, required: true },
  newQuantity: { type: Number, required: true },
  reference: { type: String },
  referenceId: { type: mongoose.Schema.Types.ObjectId },
  warehouse: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse' },
  notes: { type: String },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

inventoryLogSchema.index({ product: 1, createdAt: -1 });
inventoryLogSchema.index({ type: 1 });

const InventoryLog = mongoose.model('InventoryLog', inventoryLogSchema);

/**
 * Notification Model
 */
const notificationSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['low_stock', 'out_of_stock', 'expiry_alert', 'new_sale', 'new_purchase', 'system'],
    required: true
  },
  title: { type: String, required: true },
  message: { type: String, required: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  isRead: { type: Boolean, default: false },
  readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  priority: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' }
}, { timestamps: true });

const Notification = mongoose.model('Notification', notificationSchema);

/**
 * Activity Log Model
 */
const activitySchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  action: { type: String, required: true },
  module: {
    type: String,
    enum: ['auth', 'products', 'categories', 'suppliers', 'sales', 'purchases', 'inventory', 'users', 'settings', 'reports', 'warehouses'],
    required: true
  },
  description: { type: String },
  resourceId: { type: mongoose.Schema.Types.ObjectId },
  resourceType: { type: String },
  ipAddress: { type: String },
  userAgent: { type: String },
  metadata: { type: mongoose.Schema.Types.Mixed }
}, { timestamps: true });

activitySchema.index({ user: 1, createdAt: -1 });
activitySchema.index({ module: 1 });

const ActivityLog = mongoose.model('ActivityLog', activitySchema);

/**
 * Warehouse Model
 */
const warehouseSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  code: { type: String, unique: true, uppercase: true, trim: true },
  address: {
    street: String,
    city: String,
    state: String,
    country: String,
    zipCode: String
  },
  manager: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  phone: { type: String },
  email: { type: String },
  capacity: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  description: { type: String }
}, { timestamps: true });

warehouseSchema.pre('save', async function(next) {
  if (!this.code) {
    const count = await mongoose.model('Warehouse').countDocuments();
    this.code = `WH${String(count + 1).padStart(3, '0')}`;
  }
  next();
});

const Warehouse = mongoose.model('Warehouse', warehouseSchema);

module.exports = { InventoryLog, Notification, ActivityLog, Warehouse };
