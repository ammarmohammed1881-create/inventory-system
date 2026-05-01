/**
 * Dashboard Page - Analytics Overview
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Package, ShoppingCart, ShoppingBag, AlertTriangle,
  TrendingUp, DollarSign, Warehouse, Clock, ArrowRight
} from 'lucide-react';
import { dashboardService, productService } from '../services/api';
import { StatCard } from '../components/common';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, BarElement, Title, Tooltip, Legend, ArcElement
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { format, subMonths } from 'date-fns';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, ArcElement);

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [lowStock, setLowStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expiring, setExpiring] = useState([]);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [statsRes, lowStockRes, expiringRes] = await Promise.all([
          dashboardService.getStats(),
          productService.getLowStock(),
          productService.getExpiring(14)
        ]);
        setStats(statsRes.data.data);
        setLowStock(lowStockRes.data.data?.slice(0, 5) || []);
        setExpiring(expiringRes.data.data?.slice(0, 5) || []);
      } catch {}
      finally { setLoading(false); }
    };
    fetchAll();
  }, []);

  // Build chart data from trend
  const buildMonthlyChart = () => {
    const last6 = Array.from({ length: 6 }, (_, i) => {
      const d = subMonths(new Date(), 5 - i);
      return { month: MONTHS[d.getMonth()], year: d.getFullYear(), mIdx: d.getMonth() + 1 };
    });

    const salesMap = {};
    const purchaseMap = {};
    stats?.charts?.salesTrend?.forEach(s => { salesMap[`${s._id.year}-${s._id.month}`] = s.totalSales; });
    stats?.charts?.purchaseTrend?.forEach(p => { purchaseMap[`${p._id.year}-${p._id.month}`] = p.totalPurchases; });

    return {
      labels: last6.map(m => m.month),
      salesData: last6.map(m => salesMap[`${m.year}-${m.mIdx}`] || 0),
      purchaseData: last6.map(m => purchaseMap[`${m.year}-${m.mIdx}`] || 0),
    };
  };

  const chartData = stats ? buildMonthlyChart() : null;

  const lineChartData = chartData ? {
    labels: chartData.labels,
    datasets: [
      {
        label: 'Sales',
        data: chartData.salesData,
        borderColor: '#6366f1',
        backgroundColor: 'rgba(99, 102, 241, 0.1)',
        tension: 0.4,
        fill: true,
        pointBackgroundColor: '#6366f1',
        pointRadius: 4,
      },
      {
        label: 'Purchases',
        data: chartData.purchaseData,
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        tension: 0.4,
        fill: true,
        pointBackgroundColor: '#10b981',
        pointRadius: 4,
      }
    ]
  } : null;

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'top', labels: { boxWidth: 12, padding: 16, font: { size: 12 } } } },
    scales: {
      y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.05)' }, ticks: { callback: v => `$${v.toLocaleString()}` } },
      x: { grid: { display: false } }
    }
  };

  const topProductsChart = stats?.charts?.topProducts?.length ? {
    labels: stats.charts.topProducts.map(p => p.name?.substring(0, 20)),
    datasets: [{
      label: 'Revenue',
      data: stats.charts.topProducts.map(p => p.totalRevenue),
      backgroundColor: ['#6366f1','#8b5cf6','#ec4899','#f59e0b','#10b981'],
      borderRadius: 8,
    }]
  } : null;

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-0.5">Welcome back! Here's what's happening today.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Products"
          value={stats?.products?.total || 0}
          icon={Package}
          iconBg="bg-primary-100 dark:bg-primary-900/30"
          iconColor="text-primary-600 dark:text-primary-400"
          loading={loading}
        />
        <StatCard
          title="Monthly Revenue"
          value={`$${(stats?.sales?.currentMonth || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
          icon={DollarSign}
          iconBg="bg-green-100 dark:bg-green-900/30"
          iconColor="text-green-600 dark:text-green-400"
          trend={stats?.sales?.growth}
          trendLabel="vs last month"
          loading={loading}
        />
        <StatCard
          title="Monthly Purchases"
          value={`$${(stats?.purchases?.currentMonth || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
          icon={ShoppingBag}
          iconBg="bg-blue-100 dark:bg-blue-900/30"
          iconColor="text-blue-600 dark:text-blue-400"
          loading={loading}
        />
        <StatCard
          title="Net Profit"
          value={`$${(stats?.profit?.currentMonth || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
          icon={TrendingUp}
          iconBg="bg-purple-100 dark:bg-purple-900/30"
          iconColor="text-purple-600 dark:text-purple-400"
          loading={loading}
        />
      </div>

      {/* Alert Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link to="/products?stockStatus=out_of_stock" className="stat-card border-red-100 dark:border-red-900/30 hover:border-red-300 cursor-pointer group">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-3xl font-bold text-red-600">{stats?.products?.outOfStock || 0}</p>
              <p className="text-sm text-gray-500 mt-0.5">Out of Stock</p>
            </div>
            <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
          </div>
        </Link>

        <Link to="/products?stockStatus=low_stock" className="stat-card border-amber-100 dark:border-amber-900/30 hover:border-amber-300 cursor-pointer group">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-3xl font-bold text-amber-600">{stats?.products?.lowStock || 0}</p>
              <p className="text-sm text-gray-500 mt-0.5">Low Stock Items</p>
            </div>
            <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/30 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
              <Package className="w-6 h-6 text-amber-600" />
            </div>
          </div>
        </Link>

        <Link to="/products/expiring" className="stat-card border-orange-100 dark:border-orange-900/30 hover:border-orange-300 cursor-pointer group">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-3xl font-bold text-orange-600">{stats?.products?.expiringSoon || 0}</p>
              <p className="text-sm text-gray-500 mt-0.5">Expiring (14 days)</p>
            </div>
            <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900/30 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
              <Clock className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </Link>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Line chart */}
        <div className="card p-6 lg:col-span-2">
          <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-4">Revenue Trend (6 months)</h3>
          <div className="h-64">
            {lineChartData ? (
              <Line data={lineChartData} options={chartOptions} />
            ) : (
              <div className="skeleton h-full rounded-xl" />
            )}
          </div>
        </div>

        {/* Top products */}
        <div className="card p-6">
          <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-4">Top Products (This Month)</h3>
          <div className="h-64">
            {topProductsChart ? (
              <Bar data={topProductsChart} options={{
                ...chartOptions,
                indexAxis: 'y',
                plugins: { legend: { display: false } },
                scales: {
                  x: { grid: { display: false }, ticks: { callback: v => `$${v}` } },
                  y: { grid: { display: false } }
                }
              }} />
            ) : (
              <div className="flex items-center justify-center h-full text-gray-400 text-sm">No sales data yet</div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low stock */}
        <div className="card">
          <div className="flex items-center justify-between p-5 border-b border-gray-100 dark:border-gray-800">
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">Low Stock Alerts</h3>
            <Link to="/products?stockStatus=low_stock" className="text-sm text-primary-600 hover:underline flex items-center gap-1">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="divide-y divide-gray-50 dark:divide-gray-800/50">
            {loading ? [...Array(4)].map((_, i) => (
              <div key={i} className="p-4"><div className="skeleton h-8 rounded-lg" /></div>
            )) : lowStock.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-400">All products are well-stocked ✓</div>
            ) : lowStock.map(p => (
              <div key={p._id} className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 dark:hover:bg-gray-800/30">
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{p.name}</p>
                  <p className="text-xs text-gray-500">{p.sku} · Reorder at {p.reorderLevel}</p>
                </div>
                <span className={`badge text-xs font-semibold ${p.quantity === 0 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                  {p.quantity} left
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Expiring products */}
        <div className="card">
          <div className="flex items-center justify-between p-5 border-b border-gray-100 dark:border-gray-800">
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">Expiring Soon</h3>
            <Link to="/reports?tab=expiry" className="text-sm text-primary-600 hover:underline flex items-center gap-1">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="divide-y divide-gray-50 dark:divide-gray-800/50">
            {loading ? [...Array(4)].map((_, i) => (
              <div key={i} className="p-4"><div className="skeleton h-8 rounded-lg" /></div>
            )) : expiring.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-400">No products expiring soon ✓</div>
            ) : expiring.map(p => {
              const days = p.daysUntilExpiry;
              return (
                <div key={p._id} className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 dark:hover:bg-gray-800/30">
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{p.name}</p>
                    <p className="text-xs text-gray-500">{p.sku}</p>
                  </div>
                  <span className={`badge text-xs font-semibold ${days <= 0 ? 'bg-red-100 text-red-700' : days <= 7 ? 'bg-orange-100 text-orange-700' : 'bg-yellow-100 text-yellow-700'}`}>
                    {days <= 0 ? 'Expired' : `${days}d left`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
