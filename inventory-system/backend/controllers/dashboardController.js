/**
 * Dashboard Controller - Analytics & Stats
 */

const Product = require('../models/Product');
const Sale = require('../models/Sale');
const Purchase = require('../models/Purchase');
const { Notification, InventoryLog } = require('../models/index');

exports.getDashboardStats = async (req, res) => {
  const today = new Date();
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const startOfLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const endOfLastMonth = new Date(today.getFullYear(), today.getMonth(), 0);
  const thirtyDaysFromNow = new Date();
  thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

  // Product stats
  const [totalProducts, outOfStockCount, lowStockCount, expiringCount] = await Promise.all([
    Product.countDocuments({ isActive: true }),
    Product.countDocuments({ isActive: true, quantity: 0 }),
    Product.countDocuments({ isActive: true, $expr: { $and: [{ $gt: ['$quantity', 0] }, { $lte: ['$quantity', '$reorderLevel'] }] } }),
    Product.countDocuments({ isActive: true, expiryDate: { $ne: null, $lte: thirtyDaysFromNow, $gte: today } })
  ]);

  // Sales stats - current month
  const currentMonthSales = await Sale.aggregate([
    { $match: { createdAt: { $gte: startOfMonth }, status: { $ne: 'cancelled' } } },
    { $group: { _id: null, total: { $sum: '$totalAmount' }, count: { $sum: 1 } } }
  ]);

  // Sales stats - last month
  const lastMonthSales = await Sale.aggregate([
    { $match: { createdAt: { $gte: startOfLastMonth, $lte: endOfLastMonth }, status: { $ne: 'cancelled' } } },
    { $group: { _id: null, total: { $sum: '$totalAmount' }, count: { $sum: 1 } } }
  ]);

  // Purchase stats - current month
  const currentMonthPurchases = await Purchase.aggregate([
    { $match: { createdAt: { $gte: startOfMonth }, status: { $ne: 'cancelled' } } },
    { $group: { _id: null, total: { $sum: '$totalAmount' }, count: { $sum: 1 } } }
  ]);

  // Monthly sales trend (last 6 months)
  const salesTrend = await Sale.aggregate([
    {
      $match: {
        createdAt: { $gte: new Date(today.getFullYear(), today.getMonth() - 5, 1) },
        status: { $ne: 'cancelled' }
      }
    },
    {
      $group: {
        _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
        totalSales: { $sum: '$totalAmount' },
        count: { $sum: 1 }
      }
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } }
  ]);

  // Monthly purchases trend (last 6 months)
  const purchaseTrend = await Purchase.aggregate([
    {
      $match: {
        createdAt: { $gte: new Date(today.getFullYear(), today.getMonth() - 5, 1) },
        status: { $ne: 'cancelled' }
      }
    },
    {
      $group: {
        _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
        totalPurchases: { $sum: '$totalAmount' },
        count: { $sum: 1 }
      }
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } }
  ]);

  // Top selling products
  const topProducts = await Sale.aggregate([
    { $match: { status: { $ne: 'cancelled' }, createdAt: { $gte: startOfMonth } } },
    { $unwind: '$items' },
    {
      $group: {
        _id: '$items.product',
        name: { $first: '$items.productName' },
        totalQuantity: { $sum: '$items.quantity' },
        totalRevenue: { $sum: '$items.subtotal' }
      }
    },
    { $sort: { totalRevenue: -1 } },
    { $limit: 5 }
  ]);

  // Inventory value
  const inventoryValue = await Product.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: null, totalValue: { $sum: { $multiply: ['$quantity', '$purchasePrice'] } } } }
  ]);

  // Unread notifications count
  const unreadNotifications = await Notification.countDocuments({ isRead: false });

  const currentMonthSalesData = currentMonthSales[0] || { total: 0, count: 0 };
  const lastMonthSalesData = lastMonthSales[0] || { total: 0, count: 0 };
  const currentMonthPurchasesData = currentMonthPurchases[0] || { total: 0, count: 0 };

  // Growth percentage
  const salesGrowth = lastMonthSalesData.total > 0
    ? (((currentMonthSalesData.total - lastMonthSalesData.total) / lastMonthSalesData.total) * 100).toFixed(1)
    : 0;

  res.json({
    success: true,
    data: {
      products: {
        total: totalProducts,
        outOfStock: outOfStockCount,
        lowStock: lowStockCount,
        expiringSoon: expiringCount,
        inventoryValue: inventoryValue[0]?.totalValue || 0
      },
      sales: {
        currentMonth: currentMonthSalesData.total,
        currentMonthCount: currentMonthSalesData.count,
        lastMonth: lastMonthSalesData.total,
        growth: Number(salesGrowth)
      },
      purchases: {
        currentMonth: currentMonthPurchasesData.total,
        currentMonthCount: currentMonthPurchasesData.count
      },
      profit: {
        currentMonth: currentMonthSalesData.total - currentMonthPurchasesData.total
      },
      charts: {
        salesTrend,
        purchaseTrend,
        topProducts
      },
      notifications: unreadNotifications
    }
  });
};

exports.getInventoryTrend = async (req, res) => {
  const { days = 30 } = req.query;
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - Number(days));

  const trend = await InventoryLog.aggregate([
    { $match: { createdAt: { $gte: startDate } } },
    {
      $group: {
        _id: {
          date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          type: '$type'
        },
        totalQuantity: { $sum: '$quantity' }
      }
    },
    { $sort: { '_id.date': 1 } }
  ]);

  res.json({ success: true, data: trend });
};
