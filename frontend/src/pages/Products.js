/**
 * Products Page - Full CRUD with search, filter, pagination
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Edit2, Trash2, Eye, Package, Filter, RefreshCw } from 'lucide-react';
import { productService, categoryService, supplierService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Modal, ConfirmDialog, Pagination, Badge, EmptyState, SearchInput, Table } from '../components/common';
import toast from 'react-hot-toast';

const UNITS = ['piece', 'kg', 'g', 'liter', 'ml', 'box', 'pack', 'dozen', 'meter', 'other'];

const emptyForm = {
  name: '', sku: '', description: '', category: '', supplier: '',
  purchasePrice: '', sellingPrice: '', quantity: '', reorderLevel: '10',
  expiryDate: '', unit: 'piece', taxRate: '0', discount: '0', barcode: '', tags: ''
};

export default function Products() {
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ category: '', stockStatus: '' });
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [imageFile, setImageFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [adjustForm, setAdjustForm] = useState({ quantity: '', type: 'stock_in', notes: '' });
  const [searchParams] = useSearchParams();
  const { isManager } = useAuth();

  // Apply URL params
  useEffect(() => {
    const stockStatus = searchParams.get('stockStatus');
    if (stockStatus) setFilters(f => ({ ...f, stockStatus }));
  }, [searchParams]);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await productService.getAll({
        search, page, limit: 15,
        category: filters.category,
        stockStatus: filters.stockStatus
      });
      setProducts(data.data);
      setPagination(data.pagination);
    } catch {} finally { setLoading(false); }
  }, [search, page, filters]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  useEffect(() => {
    Promise.all([categoryService.getAll(), supplierService.getAll()])
      .then(([cats, sups]) => {
        setCategories(cats.data.data || []);
        setSuppliers(sups.data.data || []);
      });
  }, []);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => setPage(1), 400);
    return () => clearTimeout(timer);
  }, [search]);

  const openCreate = () => { setEditingProduct(null); setForm(emptyForm); setImageFile(null); setShowModal(true); };
  const openEdit = (p) => {
    setEditingProduct(p);
    setForm({
      name: p.name, sku: p.sku, description: p.description || '',
      category: p.category?._id || '', supplier: p.supplier?._id || '',
      purchasePrice: p.purchasePrice, sellingPrice: p.sellingPrice,
      quantity: p.quantity, reorderLevel: p.reorderLevel,
      expiryDate: p.expiryDate ? p.expiryDate.split('T')[0] : '',
      unit: p.unit, taxRate: p.taxRate || 0, discount: p.discount || 0,
      barcode: p.barcode || '', tags: p.tags?.join(', ') || ''
    });
    setImageFile(null);
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name || !form.sku || !form.category || !form.purchasePrice || !form.sellingPrice) {
      toast.error('Please fill in all required fields');
      return;
    }
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (v !== '' && v !== undefined) fd.append(k, v);
      });
      if (imageFile) fd.append('image', imageFile);

      if (editingProduct) {
        await productService.update(editingProduct._id, fd);
        toast.success('Product updated!');
      } else {
        await productService.create(fd);
        toast.success('Product created!');
      }
      setShowModal(false);
      fetchProducts();
    } catch {} finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await productService.delete(selectedProduct._id);
      toast.success('Product deleted.');
      setShowDeleteDialog(false);
      fetchProducts();
    } catch {} finally { setSaving(false); }
  };

  const handleAdjust = async () => {
    if (!adjustForm.quantity) { toast.error('Enter a quantity'); return; }
    setSaving(true);
    try {
      await productService.adjustStock(selectedProduct._id, adjustForm);
      toast.success('Stock adjusted!');
      setShowAdjustModal(false);
      fetchProducts();
    } catch {} finally { setSaving(false); }
  };

  const columns = [
    {
      key: 'image',
      label: '',
      render: (_, row) => (
        <div className="w-10 h-10 rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800 flex-shrink-0">
          {row.image
            ? <img src={`${process.env.REACT_APP_API_URL?.replace('/api', '') || ''}${row.image}`} alt={row.name} className="w-full h-full object-cover" onError={e => e.target.style.display = 'none'} />
            : <div className="w-full h-full flex items-center justify-center"><Package className="w-5 h-5 text-gray-400" /></div>}
        </div>
      )
    },
    {
      key: 'name',
      label: 'Product',
      render: (v, row) => (
        <div>
          <p className="font-medium text-gray-900 dark:text-white">{v}</p>
          <p className="text-xs text-gray-400">{row.sku}</p>
        </div>
      )
    },
    {
      key: 'category',
      label: 'Category',
      render: (v) => v ? (
        <span className="badge bg-primary-50 text-primary-700 dark:bg-primary-900/20 dark:text-primary-400">{v.name}</span>
      ) : '—'
    },
    {
      key: 'sellingPrice',
      label: 'Price',
      render: (v) => <span className="font-medium">${Number(v).toFixed(2)}</span>
    },
    {
      key: 'quantity',
      label: 'Stock',
      render: (v, row) => (
        <div>
          <span className="font-semibold">{v}</span>
          <span className="text-gray-400 text-xs"> {row.unit}</span>
        </div>
      )
    },
    {
      key: 'stockStatus',
      label: 'Status',
      render: (v) => <Badge status={v} />
    },
    {
      key: 'expiryDate',
      label: 'Expiry',
      render: (v) => v ? (
        <span className={`text-xs ${new Date(v) < new Date() ? 'text-red-500 font-medium' : new Date(v) < new Date(Date.now() + 30 * 86400000) ? 'text-orange-500' : 'text-gray-500'}`}>
          {new Date(v).toLocaleDateString()}
        </span>
      ) : <span className="text-gray-300">—</span>
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (_, row) => (
        <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
          {isManager && (
            <>
              <button
                onClick={() => { setSelectedProduct(row); setAdjustForm({ quantity: '', type: 'stock_in', notes: '' }); setShowAdjustModal(true); }}
                className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 text-blue-600 transition-colors"
                title="Adjust Stock"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button onClick={() => openEdit(row)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 transition-colors">
                <Edit2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => { setSelectedProduct(row); setShowDeleteDialog(true); }}
                className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-5 fade-in">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Products</h1>
          <p className="text-sm text-gray-500">Manage your product catalog</p>
        </div>
        {isManager && (
          <button onClick={openCreate} className="btn-primary">
            <Plus className="w-4 h-4" /> Add Product
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <SearchInput value={search} onChange={setSearch} placeholder="Search by name, SKU, barcode..." className="flex-1" />
          <select
            value={filters.category}
            onChange={e => { setFilters(f => ({ ...f, category: e.target.value })); setPage(1); }}
            className="form-input w-full sm:w-48"
          >
            <option value="">All Categories</option>
            {categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
          <select
            value={filters.stockStatus}
            onChange={e => { setFilters(f => ({ ...f, stockStatus: e.target.value })); setPage(1); }}
            className="form-input w-full sm:w-40"
          >
            <option value="">All Stock</option>
            <option value="in_stock">In Stock</option>
            <option value="low_stock">Low Stock</option>
            <option value="out_of_stock">Out of Stock</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="table-container">
        <Table
          columns={columns}
          data={products}
          loading={loading}
          emptyState={<EmptyState icon={Package} title="No products found" description="Try adjusting your search or filters" />}
        />
        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>

      {/* Create/Edit Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingProduct ? 'Edit Product' : 'Add New Product'}
        size="xl"
        footer={<>
          <button onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary">
            {saving ? 'Saving...' : editingProduct ? 'Update Product' : 'Create Product'}
          </button>
        </>}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { label: 'Product Name *', field: 'name', type: 'text' },
            { label: 'SKU *', field: 'sku', type: 'text' },
            { label: 'Barcode', field: 'barcode', type: 'text' },
          ].map(({ label, field, type }) => (
            <div key={field}>
              <label className="form-label">{label}</label>
              <input type={type} value={form[field]} onChange={e => setForm({ ...form, [field]: e.target.value })}
                className="form-input" />
            </div>
          ))}

          <div>
            <label className="form-label">Category *</label>
            <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="form-input">
              <option value="">Select Category</option>
              {categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </div>

          <div>
            <label className="form-label">Supplier</label>
            <select value={form.supplier} onChange={e => setForm({ ...form, supplier: e.target.value })} className="form-input">
              <option value="">Select Supplier</option>
              {suppliers.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
            </select>
          </div>

          {[
            { label: 'Purchase Price *', field: 'purchasePrice', type: 'number' },
            { label: 'Selling Price *', field: 'sellingPrice', type: 'number' },
            { label: 'Quantity', field: 'quantity', type: 'number' },
            { label: 'Reorder Level', field: 'reorderLevel', type: 'number' },
            { label: 'Tax Rate (%)', field: 'taxRate', type: 'number' },
            { label: 'Discount (%)', field: 'discount', type: 'number' },
          ].map(({ label, field, type }) => (
            <div key={field}>
              <label className="form-label">{label}</label>
              <input type={type} value={form[field]} min="0" onChange={e => setForm({ ...form, [field]: e.target.value })}
                className="form-input" />
            </div>
          ))}

          <div>
            <label className="form-label">Unit</label>
            <select value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} className="form-input">
              {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>

          <div>
            <label className="form-label">Expiry Date</label>
            <input type="date" value={form.expiryDate} onChange={e => setForm({ ...form, expiryDate: e.target.value })}
              className="form-input" />
          </div>

          <div className="sm:col-span-2">
            <label className="form-label">Description</label>
            <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
              className="form-input" rows={2} />
          </div>

          <div>
            <label className="form-label">Tags (comma-separated)</label>
            <input type="text" value={form.tags} onChange={e => setForm({ ...form, tags: e.target.value })}
              className="form-input" placeholder="electronics, apple, premium" />
          </div>

          <div>
            <label className="form-label">Product Image</label>
            <input type="file" accept="image/*" onChange={e => setImageFile(e.target.files[0])}
              className="form-input py-1.5" />
          </div>
        </div>
      </Modal>

      {/* Stock Adjustment Modal */}
      <Modal isOpen={showAdjustModal} onClose={() => setShowAdjustModal(false)} title="Adjust Stock" size="sm"
        footer={<>
          <button onClick={() => setShowAdjustModal(false)} className="btn-secondary">Cancel</button>
          <button onClick={handleAdjust} disabled={saving} className="btn-primary">
            {saving ? 'Adjusting...' : 'Adjust Stock'}
          </button>
        </>}
      >
        <div className="space-y-4">
          <div>
            <p className="text-sm text-gray-500 mb-3">
              Product: <span className="font-medium text-gray-900 dark:text-white">{selectedProduct?.name}</span>
              {' '}· Current stock: <span className="font-bold text-primary-600">{selectedProduct?.quantity}</span>
            </p>
          </div>
          <div>
            <label className="form-label">Adjustment Type</label>
            <select value={adjustForm.type} onChange={e => setAdjustForm({ ...adjustForm, type: e.target.value })} className="form-input">
              <option value="stock_in">Stock In (Add)</option>
              <option value="stock_out">Stock Out (Remove)</option>
              <option value="adjustment">Set Absolute Quantity</option>
            </select>
          </div>
          <div>
            <label className="form-label">Quantity</label>
            <input type="number" min="0" value={adjustForm.quantity}
              onChange={e => setAdjustForm({ ...adjustForm, quantity: e.target.value })}
              className="form-input" />
          </div>
          <div>
            <label className="form-label">Notes</label>
            <textarea value={adjustForm.notes} onChange={e => setAdjustForm({ ...adjustForm, notes: e.target.value })}
              className="form-input" rows={2} placeholder="Reason for adjustment..." />
          </div>
        </div>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleDelete}
        title="Delete Product"
        message={`Are you sure you want to delete "${selectedProduct?.name}"? This action cannot be undone.`}
        loading={saving}
      />
    </div>
  );
}
