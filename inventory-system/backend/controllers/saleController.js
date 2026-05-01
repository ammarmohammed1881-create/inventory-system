/**
 * Sales Controller - Invoice Management & Stock Auto-Update
 */

const Sale = require('../models/Sale');
const Product = require('../models/Product');
const { InventoryLog, Notification } = require('../models/index');

/**
 * @desc    Get all sales
 * @route   GET /api/sales
 */
exports.getSales = async (req, res) => {
  const {
    search, status, paymentStatus,
    startDate, endDate,
    page = 1, limit = 20, sort = '-createdAt'
  } = req.query;

  const query = {};

  if (search) {
    query.$or = [
      { invoiceNumber: { $regex: search, $options: 'i' } },
      { 'customer.name': { $regex: search, $options: 'i' } },
      { 'customer.email': { $regex: search, $options: 'i' } }
    ];
  }

  if (status) query.status = status;
  if (paymentStatus) query.paymentStatus = paymentStatus;

  if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) query.createdAt.$gte = new Date(startDate);
    if (endDate) query.createdAt.$lte = new Date(new Date(endDate).setHours(23, 59, 59, 999));
  }

  const total = await Sale.countDocuments(query);
  const sales = await Sale.find(query)
    .populate('createdBy', 'name')
    .populate('warehouse', 'name')
    .sort(sort)
    .skip((page - 1) * limit)
    .limit(Number(limit));

  // Calculate summary
  const summary = await Sale.aggregate([
    { $match: query },
    {
      $group: {
        _id: null,
        totalRevenue: { $sum: '$totalAmount' },
        totalPaid: { $sum: '$amountPaid' },
        count: { $sum: 1 }
      }
    }
  ]);

  res.json({
    success: true,
    data: sales,
    summary: summary[0] || { totalRevenue: 0, totalPaid: 0, count: 0 },
    pagination: {
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
      limit: Number(limit)
    }
  });
};

/**
 * @desc    Get single sale
 * @route   GET /api/sales/:id
 */
exports.getSale = async (req, res) => {
  const sale = await Sale.findById(req.params.id)
    .populate('createdBy', 'name email')
    .populate('warehouse', 'name code address');

  if (!sale) {
    return res.status(404).json({ success: false, message: 'Sale not found.' });
  }

  res.json({ success: true, data: sale });
};

/**
 * @desc    Create sale - auto decrements stock
 * @route   POST /api/sales
 */
exports.createSale = async (req, res) => {
  const { customer, items, paymentMethod, amountPaid, shippingCost, notes, dueDate, warehouse } = req.body;

  if (!items || items.length === 0) {
    return res.status(400).json({ success: false, message: 'Sale must have at least one item.' });
  }

  // Validate stock and calculate totals
  const processedItems = [];
  let subtotal = 0;

  for (const item of items) {
    const product = await Product.findById(item.product);

    if (!product) {
      return res.status(404).json({ success: false, message: `Product ${item.product} not found.` });
    }

    if (product.quantity < item.quantity) {
      return res.status(400).json({
        success: false,
        message: `Insufficient stock for ${product.name}. Available: ${product.quantity}, Requested: ${item.quantity}`
      });
    }

    const itemSubtotal = item.quantity * item.unitPrice * (1 - (item.discount || 0) / 100);
    subtotal += itemSubtotal;

    processedItems.push({
      product: product._id,
      productName: product.name,
      sku: product.sku,
      quantity: item.quantity,
      unitPrice: item.unitPrice || product.sellingPrice,
      discount: item.discount || 0,
      taxRate: item.taxRate || product.taxRate || 0,
      subtotal: itemSubtotal
    });
  }

  const taxAmount = processedItems.reduce((sum, item) => sum + (item.subtotal * item.taxRate / 100), 0);
  const totalAmount = subtotal + taxAmount + (shippingCost || 0);

  // Determine payment status
  let paymentStatus = 'pending';
  if (amountPaid >= totalAmount) paymentStatus = 'paid';
  else if (amountPaid > 0) paymentStatus = 'partial';

  const sale = await Sale.create({
    customer,
    items: processedItems,
    subtotal,
    taxAmount,
    shippingCost: shippingCost || 0,
    totalAmount,
    amountPaid: amountPaid || 0,
    paymentMethod,
    paymentStatus,
    status: 'confirmed',
    warehouse,
    notes,
    dueDate,
    createdBy: req.user._id
  });

  // Decrement stock for each item
  for (const item of processedItems) {
    const product = await Product.findById(item.product);
    const previousQuantity = product.quantity;
    const newQuantity = previousQuantity - item.quantity;

    await Product.findByIdAndUpdate(item.product, { $inc: { quantity: -item.quantity } });

    await InventoryLog.create({
      product: item.product,
      type: 'sale',
      quantity: item.quantity,
      previousQuantity,
      newQuantity,
      reference: sale.invoiceNumber,
      referenceId: sale._id,
      warehouse,
      notes: `Sale: ${sale.invoiceNumber}`,
      createdBy: req.user._id
    });

    // Check and notify low stock
    if (newQuantity <= product.reorderLevel) {
      await Notification.create({
        type: newQuantity === 0 ? 'out_of_stock' : 'low_stock',
        title: newQuantity === 0 ? 'Out of Stock!' : 'Low Stock Alert!',
        message: `${product.name} stock is ${newQuantity === 0 ? 'depleted' : `low (${newQuantity} remaining)`} after sale ${sale.invoiceNumber}.`,
        product: item.product,
        priority: newQuantity === 0 ? 'critical' : 'high'
      });
    }
  }

  res.status(201).json({ success: true, message: 'Sale created successfully.', data: sale });
};

/**
 * @desc    Update payment for a sale
 * @route   PATCH /api/sales/:id/payment
 */
exports.updatePayment = async (req, res) => {
  const { amountPaid, paymentMethod } = req.body;
  const sale = await Sale.findById(req.params.id);

  if (!sale) {
    return res.status(404).json({ success: false, message: 'Sale not found.' });
  }

  sale.amountPaid = amountPaid;
  sale.amountDue = sale.totalAmount - amountPaid;
  sale.paymentMethod = paymentMethod || sale.paymentMethod;

  if (amountPaid >= sale.totalAmount) sale.paymentStatus = 'paid';
  else if (amountPaid > 0) sale.paymentStatus = 'partial';
  else sale.paymentStatus = 'pending';

  await sale.save();

  res.json({ success: true, message: 'Payment updated.', data: sale });
};

/**
 * @desc    Cancel sale - restores stock
 * @route   PATCH /api/sales/:id/cancel
 */
exports.cancelSale = async (req, res) => {
  const sale = await Sale.findById(req.params.id);

  if (!sale) {
    return res.status(404).json({ success: false, message: 'Sale not found.' });
  }

  if (sale.status === 'cancelled') {
    return res.status(400).json({ success: false, message: 'Sale is already cancelled.' });
  }

  // Restore stock
  for (const item of sale.items) {
    const product = await Product.findById(item.product);
    if (product) {
      const previousQuantity = product.quantity;
      await Product.findByIdAndUpdate(item.product, { $inc: { quantity: item.quantity } });

      await InventoryLog.create({
        product: item.product,
        type: 'return',
        quantity: item.quantity,
        previousQuantity,
        newQuantity: previousQuantity + item.quantity,
        reference: `Cancelled: ${sale.invoiceNumber}`,
        referenceId: sale._id,
        notes: `Sale cancelled: ${sale.invoiceNumber}`,
        createdBy: req.user._id
      });
    }
  }

  sale.status = 'cancelled';
  await sale.save();

  res.json({ success: true, message: 'Sale cancelled. Stock has been restored.', data: sale });
};

/**
 * @desc    Get sales summary / stats
 * @route   GET /api/sales/stats
 */
exports.getSalesStats = async (req, res) => {
  const { period = 'month' } = req.query;

  const startDate = new Date();
  if (period === 'today') startDate.setHours(0, 0, 0, 0);
  else if (period === 'week') startDate.setDate(startDate.getDate() - 7);
  else if (period === 'month') startDate.setMonth(startDate.getMonth() - 1);
  else if (period === 'year') startDate.setFullYear(startDate.getFullYear() - 1);

  const stats = await Sale.aggregate([
    { $match: { createdAt: { $gte: startDate }, status: { $ne: 'cancelled' } } },
    {
      $group: {
        _id: null,
        totalSales: { $sum: 1 },
        totalRevenue: { $sum: '$totalAmount' },
        totalPaid: { $sum: '$amountPaid' },
        avgOrderValue: { $avg: '$totalAmount' }
      }
    }
  ]);

  res.json({ success: true, data: stats[0] || { totalSales: 0, totalRevenue: 0, totalPaid: 0, avgOrderValue: 0 } });
};
