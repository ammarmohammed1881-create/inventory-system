/**
 * Product Controller - CRUD + Image Upload
 */

const Product = require('../models/Product');
const { InventoryLog, Notification } = require('../models/index');
const fs = require('fs');
const path = require('path');

/**
 * @desc    Get all products with search, filter, pagination
 * @route   GET /api/products
 */
exports.getProducts = async (req, res) => {
  const {
    search, category, supplier, warehouse,
    stockStatus, minPrice, maxPrice,
    page = 1, limit = 20, sort = '-createdAt'
  } = req.query;

  const query = { isActive: true };

  // Text search
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { sku: { $regex: search, $options: 'i' } },
      { barcode: { $regex: search, $options: 'i' } }
    ];
  }

  if (category) query.category = category;
  if (supplier) query.supplier = supplier;
  if (warehouse) query.warehouse = warehouse;

  // Price filter
  if (minPrice || maxPrice) {
    query.sellingPrice = {};
    if (minPrice) query.sellingPrice.$gte = Number(minPrice);
    if (maxPrice) query.sellingPrice.$lte = Number(maxPrice);
  }

  // Stock status filter
  if (stockStatus === 'out_of_stock') query.quantity = 0;
  else if (stockStatus === 'low_stock') query.$expr = { $lte: ['$quantity', '$reorderLevel'] };
  else if (stockStatus === 'in_stock') query.$expr = { $gt: ['$quantity', '$reorderLevel'] };

  const total = await Product.countDocuments(query);
  const products = await Product.find(query)
    .populate('category', 'name color')
    .populate('supplier', 'name code')
    .populate('warehouse', 'name code')
    .sort(sort)
    .skip((page - 1) * limit)
    .limit(Number(limit));

  res.json({
    success: true,
    data: products,
    pagination: {
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
      limit: Number(limit)
    }
  });
};

/**
 * @desc    Get single product
 * @route   GET /api/products/:id
 */
exports.getProduct = async (req, res) => {
  const product = await Product.findById(req.params.id)
    .populate('category', 'name color icon')
    .populate('supplier', 'name code email phone')
    .populate('warehouse', 'name code')
    .populate('createdBy', 'name');

  if (!product) {
    return res.status(404).json({ success: false, message: 'Product not found.' });
  }

  res.json({ success: true, data: product });
};

/**
 * @desc    Create product
 * @route   POST /api/products
 */
exports.createProduct = async (req, res) => {
  const productData = { ...req.body, createdBy: req.user._id };

  if (req.file) {
    productData.image = `/uploads/products/${req.file.filename}`;
  }

  const product = await Product.create(productData);

  // Create initial stock log if quantity > 0
  if (product.quantity > 0) {
    await InventoryLog.create({
      product: product._id,
      type: 'stock_in',
      quantity: product.quantity,
      previousQuantity: 0,
      newQuantity: product.quantity,
      reference: 'Initial Stock',
      warehouse: product.warehouse,
      notes: 'Initial stock on product creation',
      createdBy: req.user._id
    });
  }

  await product.populate(['category', 'supplier', 'warehouse']);

  res.status(201).json({ success: true, message: 'Product created successfully.', data: product });
};

/**
 * @desc    Update product
 * @route   PUT /api/products/:id
 */
exports.updateProduct = async (req, res) => {
  let product = await Product.findById(req.params.id);

  if (!product) {
    return res.status(404).json({ success: false, message: 'Product not found.' });
  }

  // Handle image update
  if (req.file) {
    // Delete old image
    if (product.image) {
      const oldImagePath = path.join(__dirname, '..', product.image);
      if (fs.existsSync(oldImagePath)) fs.unlinkSync(oldImagePath);
    }
    req.body.image = `/uploads/products/${req.file.filename}`;
  }

  product = await Product.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  }).populate(['category', 'supplier', 'warehouse']);

  res.json({ success: true, message: 'Product updated successfully.', data: product });
};

/**
 * @desc    Delete product (soft delete)
 * @route   DELETE /api/products/:id
 */
exports.deleteProduct = async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    return res.status(404).json({ success: false, message: 'Product not found.' });
  }

  await Product.findByIdAndUpdate(req.params.id, { isActive: false });

  res.json({ success: true, message: 'Product deleted successfully.' });
};

/**
 * @desc    Adjust stock manually
 * @route   POST /api/products/:id/adjust-stock
 */
exports.adjustStock = async (req, res) => {
  const { quantity, type, notes } = req.body;
  const product = await Product.findById(req.params.id);

  if (!product) {
    return res.status(404).json({ success: false, message: 'Product not found.' });
  }

  const previousQuantity = product.quantity;
  let newQuantity;

  if (type === 'stock_in') newQuantity = previousQuantity + Number(quantity);
  else if (type === 'stock_out') newQuantity = Math.max(0, previousQuantity - Number(quantity));
  else if (type === 'adjustment') newQuantity = Number(quantity);
  else return res.status(400).json({ success: false, message: 'Invalid adjustment type.' });

  product.quantity = newQuantity;
  await product.save();

  // Log the inventory change
  await InventoryLog.create({
    product: product._id,
    type: type === 'adjustment' ? 'adjustment' : type,
    quantity: Math.abs(newQuantity - previousQuantity),
    previousQuantity,
    newQuantity,
    reference: 'Manual Adjustment',
    warehouse: product.warehouse,
    notes,
    createdBy: req.user._id
  });

  // Create low stock notification
  if (newQuantity <= product.reorderLevel && previousQuantity > product.reorderLevel) {
    await Notification.create({
      type: newQuantity === 0 ? 'out_of_stock' : 'low_stock',
      title: newQuantity === 0 ? 'Out of Stock!' : 'Low Stock Alert!',
      message: `${product.name} is ${newQuantity === 0 ? 'out of stock' : `running low (${newQuantity} remaining)`}.`,
      product: product._id,
      priority: newQuantity === 0 ? 'critical' : 'high'
    });
  }

  res.json({ success: true, message: 'Stock adjusted successfully.', data: product });
};

/**
 * @desc    Get product inventory history
 * @route   GET /api/products/:id/history
 */
exports.getProductHistory = async (req, res) => {
  const { page = 1, limit = 20 } = req.query;

  const total = await InventoryLog.countDocuments({ product: req.params.id });
  const history = await InventoryLog.find({ product: req.params.id })
    .populate('createdBy', 'name avatar')
    .populate('warehouse', 'name')
    .sort('-createdAt')
    .skip((page - 1) * limit)
    .limit(Number(limit));

  res.json({
    success: true,
    data: history,
    pagination: { total, page: Number(page), pages: Math.ceil(total / limit) }
  });
};

/**
 * @desc    Get low stock products
 * @route   GET /api/products/low-stock
 */
exports.getLowStockProducts = async (req, res) => {
  const products = await Product.find({
    isActive: true,
    $expr: { $lte: ['$quantity', '$reorderLevel'] }
  }).populate('category', 'name').populate('supplier', 'name').sort('quantity');

  res.json({ success: true, data: products, count: products.length });
};

/**
 * @desc    Get expiring products
 * @route   GET /api/products/expiring
 */
exports.getExpiringProducts = async (req, res) => {
  const { days = 30 } = req.query;
  const expiryDate = new Date();
  expiryDate.setDate(expiryDate.getDate() + Number(days));

  const products = await Product.find({
    isActive: true,
    expiryDate: { $ne: null, $lte: expiryDate }
  }).populate('category', 'name').sort('expiryDate');

  res.json({ success: true, data: products, count: products.length });
};
