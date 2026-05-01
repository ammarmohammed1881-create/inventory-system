import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, ShoppingCart, Eye, X } from 'lucide-react';
import { saleService } from '../services/api';
import { Badge, Pagination, SearchInput, EmptyState, Table } from '../components/common';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

export default function Sales() {
  const [sales, setSales] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ paymentStatus: '', status: '' });
  const [page, setPage] = useState(1);
  const [viewSale, setViewSale] = useState(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await saleService.getAll({ search, page, limit: 15, ...filters });
      setSales(data.data); setPagination(data.pagination); setSummary(data.summary);
    } catch {} finally { setLoading(false); }
  }, [search, page, filters]);

  useEffect(() => { fetch(); }, [fetch]);
  useEffect(() => { const t = setTimeout(() => setPage(1), 400); return () => clearTimeout(t); }, [search]);

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this sale? Stock will be restored.')) return;
    try { await saleService.cancel(id); toast.success('Sale cancelled.'); fetch(); }
    catch {}
  };

  const columns = [
    { key: 'invoiceNumber', label: 'Invoice', render: v => <span className="font-mono font-medium text-primary-600">{v}</span> },
    { key: 'customer', label: 'Customer', render: v => <div><p className="font-medium">{v?.name}</p><p className="text-xs text-gray-400">{v?.email || v?.phone || '—'}</p></div> },
    { key: 'items', label: 'Items', render: v => <span className="text-gray-500">{v?.length} item(s)</span> },
    { key: 'totalAmount', label: 'Total', render: v => <span className="font-semibold">${Number(v).toFixed(2)}</span> },
    { key: 'amountPaid', label: 'Paid', render: v => <span className="text-green-600">${Number(v).toFixed(2)}</span> },
    { key: 'paymentStatus', label: 'Payment', render: v => <Badge status={v} /> },
    { key: 'status', label: 'Status', render: v => <Badge status={v} /> },
    { key: 'createdAt', label: 'Date', render: v => <span className="text-gray-500 text-xs">{new Date(v).toLocaleDateString()}</span> },
    {
      key: 'actions', label: '', render: (_, row) => (
        <div className="flex gap-1">
          <button onClick={() => setViewSale(row)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500"><Eye className="w-4 h-4" /></button>
          {row.status !== 'cancelled' && (
            <button onClick={() => handleCancel(row._id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 text-xs font-medium"><X className="w-4 h-4" /></button>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-5 fade-in">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Sales</h1>
          <p className="text-sm text-gray-500">Track and manage all sales transactions</p>
        </div>
        <Link to="/sales/new" className="btn-primary"><Plus className="w-4 h-4" /> New Sale</Link>
      </div>

      {/* Summary */}
      {summary && (
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Total Revenue', value: `$${(summary.totalRevenue||0).toFixed(2)}`, color: 'text-green-600' },
            { label: 'Total Paid', value: `$${(summary.totalPaid||0).toFixed(2)}`, color: 'text-primary-600' },
            { label: 'Total Orders', value: summary.count || 0, color: 'text-gray-900 dark:text-white' },
          ].map(s => (
            <div key={s.label} className="stat-card text-center">
              <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <SearchInput value={search} onChange={setSearch} placeholder="Search invoice, customer..." className="flex-1" />
        <select value={filters.paymentStatus} onChange={e => { setFilters(f => ({ ...f, paymentStatus: e.target.value })); setPage(1); }} className="form-input w-full sm:w-40">
          <option value="">All Payments</option>
          {['paid','pending','partial','overdue','cancelled'].map(s => <option key={s} value={s} className="capitalize">{s}</option>)}
        </select>
        <select value={filters.status} onChange={e => { setFilters(f => ({ ...f, status: e.target.value })); setPage(1); }} className="form-input w-full sm:w-40">
          <option value="">All Status</option>
          {['draft','confirmed','shipped','delivered','cancelled','returned'].map(s => <option key={s} value={s} className="capitalize">{s}</option>)}
        </select>
      </div>

      <div className="table-container">
        <Table columns={columns} data={sales} loading={loading}
          emptyState={<EmptyState icon={ShoppingCart} title="No sales yet" description="Create your first sale" action={<Link to="/sales/new" className="btn-primary"><Plus className="w-4 h-4" /> New Sale</Link>} />}
        />
        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>

      {/* View Sale Modal */}
      {viewSale && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="fixed inset-0 bg-black/50" onClick={() => setViewSale(null)} />
          <div className="flex min-h-full items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-2xl border border-gray-100 dark:border-gray-800 fade-in">
              <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-gray-800">
                <div>
                  <h3 className="text-lg font-semibold">Invoice {viewSale.invoiceNumber}</h3>
                  <p className="text-sm text-gray-500">{new Date(viewSale.createdAt).toLocaleString()}</p>
                </div>
                <button onClick={() => setViewSale(null)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-500 mb-1">Customer</p>
                    <p className="font-medium">{viewSale.customer?.name}</p>
                    {viewSale.customer?.email && <p className="text-gray-400 text-xs">{viewSale.customer.email}</p>}
                    {viewSale.customer?.phone && <p className="text-gray-400 text-xs">{viewSale.customer.phone}</p>}
                  </div>
                  <div className="text-right">
                    <div className="flex justify-end gap-2 mb-1"><Badge status={viewSale.paymentStatus} /><Badge status={viewSale.status} /></div>
                    <p className="text-gray-500">Payment: <span className="font-medium capitalize">{viewSale.paymentMethod}</span></p>
                  </div>
                </div>
                <table className="w-full text-sm border-t border-gray-100 dark:border-gray-800 pt-4">
                  <thead><tr className="text-gray-400 text-xs uppercase"><th className="text-left py-2">Product</th><th className="text-right py-2">Qty</th><th className="text-right py-2">Price</th><th className="text-right py-2">Total</th></tr></thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                    {viewSale.items?.map((item, i) => (
                      <tr key={i}><td className="py-2">{item.productName}</td><td className="text-right">{item.quantity}</td><td className="text-right">${item.unitPrice?.toFixed(2)}</td><td className="text-right font-medium">${item.subtotal?.toFixed(2)}</td></tr>
                    ))}
                  </tbody>
                </table>
                <div className="border-t border-gray-100 dark:border-gray-800 pt-3 space-y-1 text-sm">
                  <div className="flex justify-between text-gray-500"><span>Subtotal</span><span>${viewSale.subtotal?.toFixed(2)}</span></div>
                  {viewSale.taxAmount > 0 && <div className="flex justify-between text-gray-500"><span>Tax</span><span>${viewSale.taxAmount?.toFixed(2)}</span></div>}
                  {viewSale.shippingCost > 0 && <div className="flex justify-between text-gray-500"><span>Shipping</span><span>${viewSale.shippingCost?.toFixed(2)}</span></div>}
                  <div className="flex justify-between font-bold text-base"><span>Total</span><span>${viewSale.totalAmount?.toFixed(2)}</span></div>
                  <div className="flex justify-between text-green-600"><span>Paid</span><span>${viewSale.amountPaid?.toFixed(2)}</span></div>
                  {viewSale.amountDue > 0 && <div className="flex justify-between text-red-500 font-medium"><span>Due</span><span>${viewSale.amountDue?.toFixed(2)}</span></div>}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
