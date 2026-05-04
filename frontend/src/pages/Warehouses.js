import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Warehouse as WarehouseIcon } from 'lucide-react';
import { warehouseService } from '../services/api';
import { Modal, ConfirmDialog, EmptyState } from '../components/common';
import toast from 'react-hot-toast';

const emptyForm = { name: '', address: { street: '', city: '', state: '', country: '', zipCode: '' }, phone: '', email: '', capacity: 0, description: '' };

export default function Warehouses() {
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetch = async () => {
    setLoading(true);
    try { const { data } = await warehouseService.getAll(); setWarehouses(data.data || []); }
    catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  const openCreate = () => { setEditing(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (w) => {
    setEditing(w);
    setForm({ name: w.name, address: w.address || emptyForm.address, phone: w.phone || '', email: w.email || '', capacity: w.capacity || 0, description: w.description || '' });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name) { toast.error('Name is required'); return; }
    setSaving(true);
    try {
      if (editing) { await warehouseService.update(editing._id, form); toast.success('Warehouse updated!'); }
      else { await warehouseService.create(form); toast.success('Warehouse created!'); }
      setShowModal(false); fetch();
    } catch {} finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setSaving(true);
    try { await warehouseService.delete(selected._id); toast.success('Warehouse deleted.'); setShowDelete(false); fetch(); }
    catch {} finally { setSaving(false); }
  };

  const updateAddr = (field, val) => setForm(f => ({ ...f, address: { ...f.address, [field]: val } }));

  return (
    <div className="space-y-5 fade-in">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Warehouses</h1>
          <p className="text-sm text-gray-500">Manage warehouse locations</p>
        </div>
        <button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4" /> Add Warehouse</button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => <div key={i} className="skeleton h-40 rounded-2xl" />)}
        </div>
      ) : warehouses.length === 0 ? (
        <div className="card"><EmptyState icon={WarehouseIcon} title="No warehouses" description="Add your first warehouse location" action={<button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4" /> Add Warehouse</button>} /></div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {warehouses.map(w => (
            <div key={w._id} className="card p-5 hover:shadow-md transition-all group">
              <div className="flex items-start justify-between mb-3">
                <div className="w-12 h-12 bg-primary-100 dark:bg-primary-900/30 rounded-xl flex items-center justify-center">
                  <WarehouseIcon className="w-6 h-6 text-primary-600" />
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => openEdit(w)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500"><Edit2 className="w-3.5 h-3.5" /></button>
                  <button onClick={() => { setSelected(w); setShowDelete(true); }} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white">{w.name}</h3>
              <p className="text-xs text-primary-600 font-mono mt-0.5">{w.code}</p>
              {w.address?.city && <p className="text-xs text-gray-400 mt-1">{[w.address.city, w.address.state, w.address.country].filter(Boolean).join(', ')}</p>}
              {w.phone && <p className="text-xs text-gray-400">{w.phone}</p>}
              {w.capacity > 0 && <p className="text-xs text-gray-400">Capacity: {w.capacity.toLocaleString()} units</p>}
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editing ? 'Edit Warehouse' : 'Add Warehouse'} size="md"
        footer={<><button onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button><button onClick={handleSave} disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save'}</button></>}>
        <div className="space-y-4">
          <div>
            <label className="form-label">Warehouse Name *</label>
            <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="form-input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="form-label">Phone</label><input type="text" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="form-input" /></div>
            <div><label className="form-label">Email</label><input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="form-input" /></div>
            <div><label className="form-label">Capacity</label><input type="number" min="0" value={form.capacity} onChange={e => setForm({ ...form, capacity: e.target.value })} className="form-input" /></div>
          </div>
          <div><label className="form-label">Street Address</label><input type="text" value={form.address.street} onChange={e => updateAddr('street', e.target.value)} className="form-input" /></div>
          <div className="grid grid-cols-2 gap-3">
            {[['city','City'],['state','State'],['country','Country'],['zipCode','Zip Code']].map(([f,l]) => (
              <div key={f}><label className="form-label">{l}</label><input type="text" value={form.address[f]} onChange={e => updateAddr(f, e.target.value)} className="form-input" /></div>
            ))}
          </div>
          <div><label className="form-label">Description</label><textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="form-input" rows={2} /></div>
        </div>
      </Modal>

      <ConfirmDialog isOpen={showDelete} onClose={() => setShowDelete(false)} onConfirm={handleDelete}
        title="Delete Warehouse" message={`Delete "${selected?.name}"?`} loading={saving} />
    </div>
  );
}
