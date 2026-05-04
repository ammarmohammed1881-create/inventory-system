/**
 * Reports Controller - Export to PDF and Excel
 */

const Sale = require('../models/Sale');
const Purchase = require('../models/Purchase');
const Product = require('../models/Product');
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');

/**
 * @desc    Get sales report data
 * @route   GET /api/reports/sales
 */
exports.getSalesReport = async (req, res) => {
  const { startDate, endDate, format } = req.query;

  const query = { status: { $ne: 'cancelled' } };
  if (startDate) query.createdAt = { $gte: new Date(startDate) };
  if (endDate) query.createdAt = { ...query.createdAt, $lte: new Date(new Date(endDate).setHours(23, 59, 59)) };

  const sales = await Sale.find(query)
    .populate('createdBy', 'name')
    .sort('-createdAt');

  const summary = await Sale.aggregate([
    { $match: query },
    {
      $group: {
        _id: null,
        totalRevenue: { $sum: '$totalAmount' },
        totalPaid: { $sum: '$amountPaid' },
        count: { $sum: 1 },
        avgOrder: { $avg: '$totalAmount' }
      }
    }
  ]);

  if (format === 'excel') {
    return exportSalesExcel(res, sales, summary[0]);
  }
  if (format === 'pdf') {
    return exportSalesPDF(res, sales, summary[0]);
  }

  res.json({ success: true, data: sales, summary: summary[0] });
};

/**
 * @desc    Get inventory report
 * @route   GET /api/reports/inventory
 */
exports.getInventoryReport = async (req, res) => {
  const { format } = req.query;

  const products = await Product.find({ isActive: true })
    .populate('category', 'name')
    .populate('supplier', 'name')
    .sort('name');

  const summary = {
    totalProducts: products.length,
    totalValue: products.reduce((sum, p) => sum + p.quantity * p.purchasePrice, 0),
    lowStock: products.filter(p => p.quantity > 0 && p.quantity <= p.reorderLevel).length,
    outOfStock: products.filter(p => p.quantity === 0).length
  };

  if (format === 'excel') {
    return exportInventoryExcel(res, products, summary);
  }
  if (format === 'pdf') {
    return exportInventoryPDF(res, products, summary);
  }

  res.json({ success: true, data: products, summary });
};

/**
 * @desc    Get profit/loss report
 * @route   GET /api/reports/profit-loss
 */
exports.getProfitLossReport = async (req, res) => {
  const { startDate, endDate } = req.query;

  const dateQuery = {};
  if (startDate) dateQuery.$gte = new Date(startDate);
  if (endDate) dateQuery.$lte = new Date(new Date(endDate).setHours(23, 59, 59));

  const salesQuery = { status: { $ne: 'cancelled' } };
  const purchaseQuery = { status: { $ne: 'cancelled' } };
  if (Object.keys(dateQuery).length) {
    salesQuery.createdAt = dateQuery;
    purchaseQuery.createdAt = dateQuery;
  }

  const [salesData, purchasesData] = await Promise.all([
    Sale.aggregate([
      { $match: salesQuery },
      { $group: { _id: null, revenue: { $sum: '$totalAmount' }, count: { $sum: 1 } } }
    ]),
    Purchase.aggregate([
      { $match: purchaseQuery },
      { $group: { _id: null, cost: { $sum: '$totalAmount' }, count: { $sum: 1 } } }
    ])
  ]);

  const revenue = salesData[0]?.revenue || 0;
  const cost = purchasesData[0]?.cost || 0;
  const profit = revenue - cost;
  const margin = revenue > 0 ? ((profit / revenue) * 100).toFixed(2) : 0;

  // Monthly breakdown
  const monthlyData = await Sale.aggregate([
    { $match: salesQuery },
    {
      $group: {
        _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
        revenue: { $sum: '$totalAmount' }
      }
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } }
  ]);

  res.json({
    success: true,
    data: {
      summary: { revenue, cost, profit, margin: Number(margin), salesCount: salesData[0]?.count || 0 },
      monthly: monthlyData
    }
  });
};

/**
 * @desc    Get expiry report
 * @route   GET /api/reports/expiry
 */
exports.getExpiryReport = async (req, res) => {
  const { days = 90 } = req.query;
  const today = new Date();
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + Number(days));

  const products = await Product.find({
    isActive: true,
    expiryDate: { $ne: null }
  }).populate('category', 'name').sort('expiryDate');

  const categorized = {
    expired: products.filter(p => new Date(p.expiryDate) < today),
    expiringWithin30: products.filter(p => {
      const d = new Date(p.expiryDate);
      const in30 = new Date(); in30.setDate(in30.getDate() + 30);
      return d >= today && d <= in30;
    }),
    expiringWithin90: products.filter(p => {
      const d = new Date(p.expiryDate);
      const in30 = new Date(); in30.setDate(in30.getDate() + 30);
      const in90 = new Date(); in90.setDate(in90.getDate() + 90);
      return d > in30 && d <= in90;
    }),
    safe: products.filter(p => new Date(p.expiryDate) > futureDate)
  };

  res.json({ success: true, data: categorized });
};

// Helper: Export sales to Excel
async function exportSalesExcel(res, sales, summary) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Sales Report');

  sheet.addRow(['Sales Report']);
  sheet.addRow(['Generated:', new Date().toLocaleString()]);
  sheet.addRow([]);

  if (summary) {
    sheet.addRow(['SUMMARY']);
    sheet.addRow(['Total Revenue', summary.totalRevenue]);
    sheet.addRow(['Total Paid', summary.totalPaid]);
    sheet.addRow(['Total Orders', summary.count]);
    sheet.addRow([]);
  }

  sheet.addRow(['Invoice #', 'Customer', 'Date', 'Items', 'Subtotal', 'Tax', 'Total', 'Paid', 'Status', 'Payment']);

  sales.forEach(sale => {
    sheet.addRow([
      sale.invoiceNumber,
      sale.customer?.name,
      sale.createdAt.toLocaleDateString(),
      sale.items?.length,
      sale.subtotal,
      sale.taxAmount,
      sale.totalAmount,
      sale.amountPaid,
      sale.paymentStatus,
      sale.paymentMethod
    ]);
  });

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename=sales-report-${Date.now()}.xlsx`);
  await workbook.xlsx.write(res);
  res.end();
}

// Helper: Export inventory to Excel
async function exportInventoryExcel(res, products, summary) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Inventory Report');

  sheet.addRow(['Inventory Report']);
  sheet.addRow(['Generated:', new Date().toLocaleString()]);
  sheet.addRow([]);
  sheet.addRow(['Total Products', summary.totalProducts, 'Total Value', summary.totalValue]);
  sheet.addRow(['Low Stock', summary.lowStock, 'Out of Stock', summary.outOfStock]);
  sheet.addRow([]);
  sheet.addRow(['Product Name', 'SKU', 'Category', 'Supplier', 'Quantity', 'Reorder Level', 'Purchase Price', 'Selling Price', 'Status', 'Expiry Date']);

  products.forEach(p => {
    sheet.addRow([
      p.name, p.sku, p.category?.name, p.supplier?.name,
      p.quantity, p.reorderLevel, p.purchasePrice, p.sellingPrice,
      p.stockStatus, p.expiryDate ? p.expiryDate.toLocaleDateString() : 'N/A'
    ]);
  });

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename=inventory-report-${Date.now()}.xlsx`);
  await workbook.xlsx.write(res);
  res.end();
}

// Helper: Export sales to PDF
function exportSalesPDF(res, sales, summary) {
  const doc = new PDFDocument({ margin: 50 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=sales-report-${Date.now()}.pdf`);
  doc.pipe(res);

  doc.fontSize(20).text('Sales Report', { align: 'center' });
  doc.moveDown();
  doc.fontSize(12).text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
  doc.moveDown(2);

  if (summary) {
    doc.fontSize(14).text('Summary', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(11)
      .text(`Total Revenue: $${summary.totalRevenue?.toFixed(2)}`)
      .text(`Total Orders: ${summary.count}`)
      .text(`Average Order Value: $${summary.avgOrder?.toFixed(2)}`);
    doc.moveDown(2);
  }

  doc.fontSize(14).text('Sales Details', { underline: true });
  doc.moveDown(0.5);

  sales.slice(0, 50).forEach((sale, i) => {
    doc.fontSize(10)
      .text(`${i + 1}. ${sale.invoiceNumber} | ${sale.customer?.name} | $${sale.totalAmount?.toFixed(2)} | ${sale.paymentStatus}`, {
        continued: false
      });
  });

  doc.end();
}

// Helper: Export inventory to PDF
function exportInventoryPDF(res, products, summary) {
  const doc = new PDFDocument({ margin: 50 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=inventory-report-${Date.now()}.pdf`);
  doc.pipe(res);

  doc.fontSize(20).text('Inventory Report', { align: 'center' });
  doc.moveDown();
  doc.fontSize(12).text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
  doc.moveDown(2);

  doc.fontSize(14).text('Summary', { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(11)
    .text(`Total Products: ${summary.totalProducts}`)
    .text(`Total Inventory Value: $${summary.totalValue?.toFixed(2)}`)
    .text(`Low Stock Items: ${summary.lowStock}`)
    .text(`Out of Stock: ${summary.outOfStock}`);
  doc.moveDown(2);

  doc.fontSize(14).text('Product Details', { underline: true });
  doc.moveDown(0.5);

  products.slice(0, 50).forEach((p, i) => {
    doc.fontSize(10).text(
      `${i + 1}. ${p.name} | SKU: ${p.sku} | Qty: ${p.quantity} | $${p.sellingPrice} | ${p.stockStatus}`
    );
  });

  doc.end();
}

module.exports = exports;
