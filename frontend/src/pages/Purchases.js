/**
 * Purchases Page
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Plus, ShoppingBag, CheckCircle, X } from 'lucide-react';
import { purchaseService, supplierService, productService } from '../services/api';
import { Badge, Pagination, SearchInput, EmptyState, Modal, ConfirmDialog } from '../components/common';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Purchases() {
  const [purchases, setPurchases] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({ supplier: '', items: [{ product: '', quantity: 1, unitCost: 0 }], notes: '', paymentMethod: 'bank_transfer', amountPaid: '' });
  const [saving, setSaving] = useState(false);
  const { isManager } = useAuth();

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await purchaseService.getAll({ search, page, limit: 15 });
      setPurchases(data.data); setPagination(data.pagination);
    } catch {} finally { setLoading(false); }
  }, [search, page]);

  useEffect(() => { fetch(); }, [fetch]);
  useEffect(() => { const t = setTimeout(() => setPage(1), 400); return () => clearTimeout(t); }, [search]);

  useEffect(() => {
    Promise.all([supplierService.getAll({ limit: 100 }), productService.getAll({ limit: 200 })])
      .then(([s, p]) => { setSuppliers(s.data.data || []); setProducts(p.data.data || []); });
  }, []);

  const addItem = () => setForm(f => ({ ...f, items: [...f.items, { product: '', quantity: 1, unitCost: 0 }] }));
  const removeItem = (i) => setForm(f => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }));
  const updateItem = (i, field, val) => setForm(f => ({ ...f, items: f.items.map((item, idx) => idx === i ? { ...item, [field]: val } : item) }));

  const subtotal = form.items.reduce((s, i) => s + (Number(i.quantity) * Number(i.unitCost)), 0);

  const handleCreate = async () => {
    if (!form.supplier || form.items.some(i => !i.product)) { toast.error('Fill all required fields'); return; }
    setSaving(true);
    try {
      await purchaseService.create({ ...form, subtotal });
      toast.success('Purchase order created!');
      setShowModal(false);
      fetch();
    } catch {} finally { setSaving(false); }
  };

  const handleReceive = async (id) => {
    if (!window.confirm('Mark as received? This will add stock to inventory.')) return;
    try { await purchaseService.receive(id); toast.success('Purchase received. Stock updated!'); fetch(); }
    catch {}
  };

  return (
    <div className="space-y-5 fade-in">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Purchases</h1>
          <p className="text-sm text-gray-500">Manage purchase orders from suppliers</p>
        </div>
        {isManager && <button onClick={() => setShowModal(true)} className="btn-primary"><Plus className="w-4 h-4" /> New Purchase</button>}
      </div>

      <div className="card p-4">
        <SearchInput value={search} onChange={setSearch} placeholder="Search purchase orders..." className="max-w-sm" />
      </div>

      <div className="table-container">
        {loading ? (
          <div className="p-6 space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="skeleton h-14 rounded-xl" />)}</div>
        ) : purchases.length === 0 ? (
          <EmptyState icon={ShoppingBag} title="No purchases yet" description="Create your first purchase order" />
        ) : (
          <>
            <table className="w-full">
              <thead><tr className="border-b border-gray-100 dark:border-gray-800">
                {['PO #', 'Supplier', 'Items', 'Total', 'Status', 'Payment', 'Date', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800/50">
                {purchases.map(p => (
                  <tr key={p._id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <td className="px-4 py-3 font-mono text-sm text-primary-600 font-medium">{p.purchaseNumber}</td>
                    <td className="px-4 py-3 text-sm">{p.supplier?.name || '—'}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{p.items?.length}</td>
                    <td className="px-4 py-3 text-sm font-semibold">${p.totalAmount?.toFixed(2)}</td>
                    <td className="px-4 py-3"><Badge status={p.status} /></td>
                    <td className="px-4 py-3"><Badge status={p.paymentStatus} /></td>
                    <td className="px-4 py-3 text-xs text-gray-400">{new Date(p.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      {isManager && p.status === 'ordered' && (
                        <button onClick={() => handleReceive(p._id)} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 text-xs font-medium hover:bg-green-100 transition-colors">
                          <CheckCircle className="w-3.5 h-3.5" /> Receive
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="New Purchase Order" size="xl"
        footer={<><button onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button><button onClick={handleCreate} disabled={saving} className="btn-primary">{saving ? 'Creating...' : 'Create PO'}</button></>}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="form-label">Supplier *</label>
              <select value={form.supplier} onChange={e => setForm({ ...form, supplier: e.target.value })} className="form-input">
                <option value="">Select Supplier</option>
                {suppliers.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Payment Method</label>
              <select value={form.paymentMethod} onChange={e => setForm({ ...form, paymentMethod: e.target.value })} className="form-input">
                {['cash','card','bank_transfer','check'].map(m => <option key={m} value={m}>{m.replace('_',' ')}</option>)}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="form-label mb-0">Items *</label>
              <button onClick={addItem} className="text-xs text-primary-600 hover:underline flex items-center gap-1"><Plus className="w-3 h-3" /> Add Item</button>
            </div>
            <div className="space-y-2">
              {form.items.map((item, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <select value={item.product} onChange={e => { const p = products.find(p => p._id === e.target.value); updateItem(i, 'product', e.target.value); if (p) updateItem(i, 'unitCost', p.purchasePrice); }} className="form-input flex-1">
                    <option value="">Select Product</option>
                    {products.map(p => <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>)}
                  </select>
                  <input type="number" min="1" value={item.quantity} onChange={e => updateItem(i, 'quantity', e.target.value)} className="form-input w-20" placeholder="Qty" />
                  <input type="number" min="0" step="0.01" value={item.unitCost} onChange={e => updateItem(i, 'unitCost', e.target.value)} className="form-input w-28" placeholder="Unit Cost" />
                  <span className="text-sm font-medium w-20 text-right">${(item.quantity * item.unitCost).toFixed(2)}</span>
                  {form.items.length > 1 && <button onClick={() => removeItem(i)} className="text-red-400 hover:text-red-600"><X className="w-4 h-4" /></button>}
                </div>
              ))}
            </div>
            <div className="flex justify-end mt-2 text-sm font-bold">Total: ${subtotal.toFixed(2)}</div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="form-label">Amount Paid</label>
              <input type="number" min="0" value={form.amountPaid} onChange={e => setForm({ ...form, amountPaid: e.target.value })} className="form-input" />
            </div>
            <div>
              <label className="form-label">Notes</label>
              <input type="text" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} className="form-input" />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
