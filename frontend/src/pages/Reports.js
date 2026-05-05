import React, { useState, useEffect } from 'react';
import { BarChart3, FileText, Download, TrendingUp, Package, DollarSign } from 'lucide-react';
import { reportService } from '../services/api';
import { StatCard } from '../components/common';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar } from 'react-chartjs-2';
import toast from 'react-hot-toast';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const tabs = ['sales', 'inventory', 'profit-loss', 'expiry'];

export default function Reports() {
  const [activeTab, setActiveTab] = useState('sales');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });
  const [downloading, setDownloading] = useState('');

  const fetchReport = async () => {
    setLoading(true);
    try {
      let res;
      if (activeTab === 'sales') res = await reportService.getSales(dateRange);
      else if (activeTab === 'inventory') res = await reportService.getInventory();
      else if (activeTab === 'profit-loss') res = await reportService.getProfitLoss(dateRange);
      else if (activeTab === 'expiry') res = await reportService.getExpiry({ days: 90 });
      setData(res.data);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchReport(); }, [activeTab, dateRange]);

  const downloadFile = async (type, format) => {
    setDownloading(`${type}-${format}`);
    try {
      let res;
      if (type === 'sales' && format === 'excel') res = await reportService.downloadSalesExcel(dateRange);
      else if (type === 'sales' && format === 'pdf') res = await reportService.downloadSalesPDF(dateRange);
      else if (type === 'inventory' && format === 'excel') res = await reportService.downloadInventoryExcel();
      else if (type === 'inventory' && format === 'pdf') res = await reportService.downloadInventoryPDF();

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${type}-report-${Date.now()}.${format === 'excel' ? 'xlsx' : 'pdf'}`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('Report downloaded!');
    } catch { toast.error('Download failed'); } finally { setDownloading(''); }
  };

  const monthlyChartData = data?.data?.monthly ? {
    labels: data.data.monthly.map(m => `${m._id.year}-${String(m._id.month).padStart(2,'0')}`),
    datasets: [{ label: 'Revenue', data: data.data.monthly.map(m => m.revenue), backgroundColor: '#6366f1', borderRadius: 8 }]
  } : null;

  return (
    <div className="space-y-5 fade-in">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Reports</h1>
          <p className="text-sm text-gray-500">Analytics and exportable reports</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="card p-1 flex gap-1">
        {tabs.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`flex-1 px-3 py-2 rounded-xl text-sm font-medium transition-all capitalize ${activeTab === tab ? 'bg-primary-600 text-white shadow-sm' : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800'}`}>
            {tab.replace('-', ' / ')}
          </button>
        ))}
      </div>

      {/* Date Filter for sales/profit */}
      {['sales', 'profit-loss'].includes(activeTab) && (
        <div className="card p-4 flex flex-wrap gap-3 items-end">
          {[['startDate','Start Date'],['endDate','End Date']].map(([f,l]) => (
            <div key={f}>
              <label className="form-label">{l}</label>
              <input type="date" value={dateRange[f]} onChange={e => setDateRange(d => ({ ...d, [f]: e.target.value }))} className="form-input" />
            </div>
          ))}
          <button onClick={fetchReport} className="btn-primary">Apply</button>
          <div className="ml-auto flex gap-2">
            {activeTab === 'sales' && (
              <>
                <button onClick={() => downloadFile('sales', 'excel')} disabled={!!downloading} className="btn-secondary">
                  <Download className="w-4 h-4" /> {downloading === 'sales-excel' ? 'Downloading...' : 'Excel'}
                </button>
                <button onClick={() => downloadFile('sales', 'pdf')} disabled={!!downloading} className="btn-secondary">
                  <FileText className="w-4 h-4" /> {downloading === 'sales-pdf' ? 'Downloading...' : 'PDF'}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {activeTab === 'inventory' && (
        <div className="flex justify-end gap-2">
          <button onClick={() => downloadFile('inventory', 'excel')} disabled={!!downloading} className="btn-secondary">
            <Download className="w-4 h-4" /> Excel
          </button>
          <button onClick={() => downloadFile('inventory', 'pdf')} disabled={!!downloading} className="btn-secondary">
            <FileText className="w-4 h-4" /> PDF
          </button>
        </div>
      )}

      {/* Report Content */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="skeleton h-32 rounded-2xl" />)}
        </div>
      ) : (
        <>
          {/* Sales Report */}
          {activeTab === 'sales' && data?.summary && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="Total Revenue" value={`$${data.summary.totalRevenue?.toFixed(2)||0}`} icon={DollarSign} />
                <StatCard title="Total Paid" value={`$${data.summary.totalPaid?.toFixed(2)||0}`} icon={TrendingUp} />
                <StatCard title="Total Orders" value={data.summary.count||0} icon={BarChart3} />
                <StatCard title="Avg. Order Value" value={`$${data.summary.avgOrder?.toFixed(2)||0}`} icon={DollarSign} />
              </div>
              <div className="card p-6">
                <h3 className="font-semibold mb-4">Sales by Invoice</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b border-gray-100 dark:border-gray-800 text-xs text-gray-500 uppercase">
                      {['Invoice','Customer','Items','Total','Status','Date'].map(h => <th key={h} className="px-3 py-2 text-left">{h}</th>)}
                    </tr></thead>
                    <tbody className="divide-y divide-gray-50 dark:divide-gray-800/50">
                      {data.data?.slice(0, 20).map(s => (
                        <tr key={s._id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40">
                          <td className="px-3 py-2 font-mono text-primary-600 text-xs">{s.invoiceNumber}</td>
                          <td className="px-3 py-2">{s.customer?.name}</td>
                          <td className="px-3 py-2 text-gray-500">{s.items?.length}</td>
                          <td className="px-3 py-2 font-semibold">${s.totalAmount?.toFixed(2)}</td>
                          <td className="px-3 py-2 capitalize text-gray-500">{s.paymentStatus}</td>
                          <td className="px-3 py-2 text-gray-400">{new Date(s.createdAt).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Profit/Loss Report */}
          {activeTab === 'profit-loss' && data?.data?.summary && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="Revenue" value={`$${data.data.summary.revenue?.toFixed(2)||0}`} icon={TrendingUp} iconBg="bg-green-100 dark:bg-green-900/30" iconColor="text-green-600" />
                <StatCard title="Cost" value={`$${data.data.summary.cost?.toFixed(2)||0}`} icon={Package} iconBg="bg-red-100 dark:bg-red-900/30" iconColor="text-red-600" />
                <StatCard title="Net Profit" value={`$${data.data.summary.profit?.toFixed(2)||0}`} icon={DollarSign} />
                <StatCard title="Profit Margin" value={`${data.data.summary.margin}%`} icon={BarChart3} />
              </div>
              {monthlyChartData && (
                <div className="card p-6">
                  <h3 className="font-semibold mb-4">Monthly Revenue</h3>
                  <div className="h-64">
                    <Bar data={monthlyChartData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }} />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Inventory Report */}
          {activeTab === 'inventory' && data?.summary && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="Total Products" value={data.summary.totalProducts||0} icon={Package} />
                <StatCard title="Inventory Value" value={`$${(data.summary.totalValue||0).toFixed(2)}`} icon={DollarSign} />
                <StatCard title="Low Stock" value={data.summary.lowStock||0} icon={Package} iconBg="bg-amber-100 dark:bg-amber-900/30" iconColor="text-amber-600" />
                <StatCard title="Out of Stock" value={data.summary.outOfStock||0} icon={Package} iconBg="bg-red-100 dark:bg-red-900/30" iconColor="text-red-600" />
              </div>
              <div className="card overflow-hidden">
                <div className="p-4 border-b border-gray-100 dark:border-gray-800"><h3 className="font-semibold">Product Inventory</h3></div>
                <div className="overflow-x-auto max-h-96">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-white dark:bg-gray-900"><tr className="border-b border-gray-100 dark:border-gray-800 text-xs text-gray-500 uppercase">
                      {['Product','SKU','Category','Qty','Status','Purchase Price','Selling Price'].map(h => <th key={h} className="px-4 py-2 text-left">{h}</th>)}
                    </tr></thead>
                    <tbody className="divide-y divide-gray-50 dark:divide-gray-800/50">
                      {data.data?.map(p => (
                        <tr key={p._id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40">
                          <td className="px-4 py-2 font-medium">{p.name}</td>
                          <td className="px-4 py-2 font-mono text-xs text-gray-400">{p.sku}</td>
                          <td className="px-4 py-2 text-gray-500">{p.category?.name}</td>
                          <td className="px-4 py-2 font-bold">{p.quantity}</td>
                          <td className="px-4 py-2 capitalize text-xs">{p.stockStatus?.replace(/_/g,' ')}</td>
                          <td className="px-4 py-2">${p.purchasePrice}</td>
                          <td className="px-4 py-2">${p.sellingPrice}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Expiry Report */}
          {activeTab === 'expiry' && data?.data && (
            <div className="space-y-5">
              {[
                { key: 'expired', label: 'Expired Products', color: 'text-red-600', bg: 'bg-red-50 dark:bg-red-900/20 border-red-100' },
                { key: 'expiringWithin30', label: 'Expiring Within 30 Days', color: 'text-orange-600', bg: 'bg-orange-50 dark:bg-orange-900/20 border-orange-100' },
                { key: 'expiringWithin90', label: 'Expiring Within 90 Days', color: 'text-yellow-600', bg: 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-100' },
                { key: 'safe', label: 'Safe (Beyond 90 Days)', color: 'text-green-600', bg: 'bg-green-50 dark:bg-green-900/20 border-green-100' },
              ].map(({ key, label, color, bg }) => data.data[key]?.length > 0 && (
                <div key={key} className={`card border ${bg}`}>
                  <div className="p-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
                    <h3 className={`font-semibold ${color}`}>{label}</h3>
                    <span className={`badge ${bg} ${color}`}>{data.data[key].length} products</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead><tr className="text-xs text-gray-500 uppercase border-b border-gray-100 dark:border-gray-800">
                        {['Product','SKU','Category','Qty','Expiry Date','Days'].map(h => <th key={h} className="px-4 py-2 text-left">{h}</th>)}
                      </tr></thead>
                      <tbody className="divide-y divide-gray-50 dark:divide-gray-800/50">
                        {data.data[key].map(p => (
                          <tr key={p._id}>
                            <td className="px-4 py-2 font-medium">{p.name}</td>
                            <td className="px-4 py-2 text-xs text-gray-400 font-mono">{p.sku}</td>
                            <td className="px-4 py-2 text-gray-500">{p.category?.name}</td>
                            <td className="px-4 py-2">{p.quantity}</td>
                            <td className="px-4 py-2">{new Date(p.expiryDate).toLocaleDateString()}</td>
                            <td className={`px-4 py-2 font-bold ${color}`}>{p.daysUntilExpiry <= 0 ? 'Expired' : `${p.daysUntilExpiry}d`}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
