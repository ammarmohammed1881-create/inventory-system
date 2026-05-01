/**
 * Purchase Controller - Auto stock increment on purchase
 */

const Purchase = require('../models/Purchase');
const Product = require('../models/Product');
const { InventoryLog } = require('../models/index');

exports.getPurchases = async (req, res) => {
  const { search, supplier, status, startDate, endDate, page = 1, limit = 20 } = req.query;
  const query = {};

  if (search) query.purchaseNumber = { $regex: search, $options: 'i' };
  if (supplier) query.supplier = supplier;
  if (status) query.status = status;

  if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) query.createdAt.$gte = new Date(startDate);
    if (endDate) query.createdAt.$lte = new Date(new Date(endDate).setHours(23, 59, 59, 999));
  }

  const total = await Purchase.countDocuments(query);
  const purchases = await Purchase.find(query)
    .populate('supplier', 'name code')
    .populate('createdBy', 'name')
    .sort('-createdAt')
    .skip((page - 1) * limit)
    .limit(Number(limit));

  res.json({
    success: true,
    data: purchases,
    pagination: { total, page: Number(page), pages: Math.ceil(total / limit) }
  });
};

exports.getPurchase = async (req, res) => {
  const purchase = await Purchase.findById(req.params.id)
    .populate('supplier', 'name code email phone address')
    .populate('createdBy', 'name');

  if (!purchase) {
    return res.status(404).json({ success: false, message: 'Purchase not found.' });
  }

  res.json({ success: true, data: purchase });
};

exports.createPurchase = async (req, res) => {
  const { supplier, items, paymentMethod, amountPaid, shippingCost, taxAmount, notes, expectedDelivery, referenceNumber, warehouse } = req.body;

  if (!items || items.length === 0) {
    return res.status(400).json({ success: false, message: 'Purchase must have at least one item.' });
  }

  const processedItems = [];
  let subtotal = 0;

  for (const item of items) {
    const product = await Product.findById(item.product);
    if (!product) {
      return res.status(404).json({ success: false, message: `Product not found: ${item.product}` });
    }

    const itemSubtotal = item.quantity * item.unitCost;
    subtotal += itemSubtotal;

    processedItems.push({
      product: product._id,
      productName: product.name,
      sku: product.sku,
      quantity: item.quantity,
      unitCost: item.unitCost,
      subtotal: itemSubtotal
    });
  }

  const totalAmount = subtotal + (taxAmount || 0) + (shippingCost || 0);

  let paymentStatus = 'pending';
  if (amountPaid >= totalAmount) paymentStatus = 'paid';
  else if (amountPaid > 0) paymentStatus = 'partial';

  const purchase = await Purchase.create({
    supplier,
    items: processedItems,
    subtotal,
    taxAmount: taxAmount || 0,
    shippingCost: shippingCost || 0,
    totalAmount,
    amountPaid: amountPaid || 0,
    paymentMethod,
    paymentStatus,
    status: 'ordered',
    warehouse,
    notes,
    expectedDelivery,
    referenceNumber,
    createdBy: req.user._id
  });

  res.status(201).json({ success: true, message: 'Purchase order created.', data: purchase });
};

/**
 * @desc    Receive purchase - increments stock
 * @route   PATCH /api/purchases/:id/receive
 */
exports.receivePurchase = async (req, res) => {
  const purchase = await Purchase.findById(req.params.id);

  if (!purchase) {
    return res.status(404).json({ success: false, message: 'Purchase not found.' });
  }

  if (purchase.status === 'received') {
    return res.status(400).json({ success: false, message: 'Purchase already received.' });
  }

  if (purchase.status === 'cancelled') {
    return res.status(400).json({ success: false, message: 'Cannot receive a cancelled purchase.' });
  }

  // Increment stock for each item
  for (const item of purchase.items) {
    const product = await Product.findById(item.product);
    if (product) {
      const previousQuantity = product.quantity;
      const newQuantity = previousQuantity + item.quantity;

      await Product.findByIdAndUpdate(item.product, { $inc: { quantity: item.quantity } });

      await InventoryLog.create({
        product: item.product,
        type: 'purchase',
        quantity: item.quantity,
        previousQuantity,
        newQuantity,
        reference: purchase.purchaseNumber,
        referenceId: purchase._id,
        warehouse: purchase.warehouse,
        notes: `Purchase received: ${purchase.purchaseNumber}`,
        createdBy: req.user._id
      });
    }
  }

  purchase.status = 'received';
  purchase.receivedDate = new Date();
  await purchase.save();

  res.json({ success: true, message: 'Purchase received. Stock has been updated.', data: purchase });
};

exports.cancelPurchase = async (req, res) => {
  const purchase = await Purchase.findById(req.params.id);

  if (!purchase) {
    return res.status(404).json({ success: false, message: 'Purchase not found.' });
  }

  if (['received', 'cancelled'].includes(purchase.status)) {
    return res.status(400).json({ success: false, message: `Cannot cancel a ${purchase.status} purchase.` });
  }

  purchase.status = 'cancelled';
  await purchase.save();

  res.json({ success: true, message: 'Purchase cancelled.', data: purchase });
};
