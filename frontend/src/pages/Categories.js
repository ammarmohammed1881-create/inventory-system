import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Tags } from 'lucide-react';
import { categoryService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Modal, ConfirmDialog, EmptyState } from '../components/common';
import toast from 'react-hot-toast';

const COLORS = ['#6366f1','#ec4899','#f59e0b','#10b981','#14b8a6','#f97316','#3b82f6','#8b5cf6','#ef4444','#06b6d4'];
const ICONS = ['box','cpu','shirt','coffee','briefcase','heart','activity','star','home','globe'];

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', color: '#6366f1', icon: 'box' });
  const { isManager } = useAuth();

  const fetch = async () => {
    setLoading(true);
    try { const { data } = await categoryService.getAll(); setCategories(data.data || []); }
    catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  const openCreate = () => { setEditing(null); setForm({ name: '', description: '', color: '#6366f1', icon: 'box' }); setShowModal(true); };
  const openEdit = (c) => { setEditing(c); setForm({ name: c.name, description: c.description || '', color: c.color, icon: c.icon }); setShowModal(true); };

  const handleSave = async () => {
    if (!form.name) { toast.error('Name is required'); return; }
    setSaving(true);
    try {
      if (editing) { await categoryService.update(editing._id, form); toast.success('Category updated!'); }
      else { await categoryService.create(form); toast.success('Category created!'); }
      setShowModal(false); fetch();
    } catch {} finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setSaving(true);
    try { await categoryService.delete(selected._id); toast.success('Category deleted.'); setShowDelete(false); fetch(); }
    catch {} finally { setSaving(false); }
  };

  return (
    <div className="space-y-5 fade-in">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Categories</h1>
          <p className="text-sm text-gray-500">Organize your products by category</p>
        </div>
        {isManager && <button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4" /> Add Category</button>}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <div key={i} className="skeleton h-32 rounded-2xl" />)}
        </div>
      ) : categories.length === 0 ? (
        <div className="card"><EmptyState icon={Tags} title="No categories yet" description="Create your first category to organize products" action={isManager && <button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4" /> Add Category</button>} /></div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {categories.map(cat => (
            <div key={cat._id} className="card p-5 hover:shadow-md transition-all duration-200 group">
              <div className="flex items-start justify-between mb-3">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white text-xl font-bold" style={{ backgroundColor: cat.color }}>
                  {cat.name[0].toUpperCase()}
                </div>
                {isManager && (
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openEdit(cat)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500">
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => { setSelected(cat); setShowDelete(true); }} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white">{cat.name}</h3>
              {cat.description && <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{cat.description}</p>}
              <p className="text-xs text-gray-500 mt-2 font-medium">{cat.productCount ?? 0} products</p>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editing ? 'Edit Category' : 'Add Category'} size="sm"
        footer={<><button onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button><button onClick={handleSave} disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save'}</button></>}>
        <div className="space-y-4">
          <div>
            <label className="form-label">Name *</label>
            <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="form-input" />
          </div>
          <div>
            <label className="form-label">Description</label>
            <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="form-input" rows={2} />
          </div>
          <div>
            <label className="form-label">Color</label>
            <div className="flex gap-2 flex-wrap">
              {COLORS.map(c => (
                <button key={c} onClick={() => setForm({ ...form, color: c })}
                  className={`w-8 h-8 rounded-full border-4 transition-all ${form.color === c ? 'border-gray-900 dark:border-white scale-110' : 'border-transparent'}`}
                  style={{ backgroundColor: c }} />
              ))}
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog isOpen={showDelete} onClose={() => setShowDelete(false)} onConfirm={handleDelete}
        title="Delete Category" message={`Delete "${selected?.name}"? Products in this category won't be deleted.`} loading={saving} />
    </div>
  );
}
