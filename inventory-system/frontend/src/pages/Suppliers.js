import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Edit2, Trash2, Truck, Mail, Phone, Star } from 'lucide-react';
import { supplierService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Modal, ConfirmDialog, Pagination, SearchInput, EmptyState } from '../components/common';
import toast from 'react-hot-toast';

const emptyForm = { name:'', email:'', phone:'', contactPerson:'', website:'', taxId:'', paymentTerms:'net30', rating:3, notes:'', address:{ street:'', city:'', state:'', country:'', zipCode:'' } };

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const { isManager } = useAuth();

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await supplierService.getAll({ search, page, limit: 15 });
      setSuppliers(data.data); setPagination(data.pagination);
    } catch {} finally { setLoading(false); }
  }, [search, page]);

  useEffect(() => { fetch(); }, [fetch]);
  useEffect(() => { const t = setTimeout(() => setPage(1), 400); return () => clearTimeout(t); }, [search]);

  const openCreate = () => { setEditing(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (s) => {
    setEditing(s);
    setForm({ name: s.name, email: s.email||'', phone: s.phone||'', contactPerson: s.contactPerson||'', website: s.website||'', taxId: s.taxId||'', paymentTerms: s.paymentTerms||'net30', rating: s.rating||3, notes: s.notes||'', address: s.address || { street:'', city:'', state:'', country:'', zipCode:'' } });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name) { toast.error('Name is required'); return; }
    setSaving(true);
    try {
      if (editing) { await supplierService.update(editing._id, form); toast.success('Supplier updated!'); }
      else { await supplierService.create(form); toast.success('Supplier created!'); }
      setShowModal(false); fetch();
    } catch {} finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setSaving(true);
    try { await supplierService.delete(selected._id); toast.success('Supplier deleted.'); setShowDelete(false); fetch(); }
    catch {} finally { setSaving(false); }
  };

  const updateAddr = (field, val) => setForm(f => ({ ...f, address: { ...f.address, [field]: val } }));

  return (
    <div className="space-y-5 fade-in">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Suppliers</h1>
          <p className="text-sm text-gray-500">Manage your supplier relationships</p>
        </div>
        {isManager && <button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4" /> Add Supplier</button>}
      </div>

      <div className="card p-4">
        <SearchInput value={search} onChange={setSearch} placeholder="Search suppliers..." className="max-w-sm" />
      </div>

      <div className="table-container">
        {loading ? (
          <div className="p-6 space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="skeleton h-14 rounded-xl" />)}</div>
        ) : suppliers.length === 0 ? (
          <EmptyState icon={Truck} title="No suppliers found" description="Add your first supplier to get started" action={isManager && <button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4" /> Add Supplier</button>} />
        ) : (
          <>
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  {['Supplier', 'Contact', 'Payment Terms', 'Rating', 'Actions'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800/50">
                {suppliers.map(s => (
                  <tr key={s._id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">{s.name}</p>
                        <p className="text-xs text-gray-400">{s.code}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="space-y-0.5">
                        {s.email && <p className="text-xs flex items-center gap-1 text-gray-500"><Mail className="w-3 h-3" />{s.email}</p>}
                        {s.phone && <p className="text-xs flex items-center gap-1 text-gray-500"><Phone className="w-3 h-3" />{s.phone}</p>}
                        {s.contactPerson && <p className="text-xs text-gray-500">{s.contactPerson}</p>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="badge bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 capitalize">{s.paymentTerms}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-0.5">
                        {[1,2,3,4,5].map(n => (
                          <Star key={n} className={`w-3.5 h-3.5 ${n <= s.rating ? 'text-amber-400 fill-amber-400' : 'text-gray-200 dark:text-gray-700'}`} />
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {isManager && (
                        <div className="flex gap-1">
                          <button onClick={() => openEdit(s)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500"><Edit2 className="w-4 h-4" /></button>
                          <button onClick={() => { setSelected(s); setShowDelete(true); }} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500"><Trash2 className="w-4 h-4" /></button>
                        </div>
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

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editing ? 'Edit Supplier' : 'Add Supplier'} size="lg"
        footer={<><button onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button><button onClick={handleSave} disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save'}</button></>}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[['name','Supplier Name *','text'],['email','Email','email'],['phone','Phone','text'],['contactPerson','Contact Person','text'],['website','Website','url'],['taxId','Tax ID','text']].map(([f,l,t]) => (
            <div key={f}>
              <label className="form-label">{l}</label>
              <input type={t} value={form[f]} onChange={e => setForm({ ...form, [f]: e.target.value })} className="form-input" />
            </div>
          ))}
          <div>
            <label className="form-label">Payment Terms</label>
            <select value={form.paymentTerms} onChange={e => setForm({ ...form, paymentTerms: e.target.value })} className="form-input">
              {['immediate','net15','net30','net60','net90'].map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="form-label">Rating (1-5)</label>
            <input type="number" min="1" max="5" value={form.rating} onChange={e => setForm({ ...form, rating: e.target.value })} className="form-input" />
          </div>
          <div className="sm:col-span-2">
            <label className="form-label">Street Address</label>
            <input type="text" value={form.address.street} onChange={e => updateAddr('street', e.target.value)} className="form-input" />
          </div>
          {[['city','City'],['state','State'],['country','Country'],['zipCode','Zip Code']].map(([f,l]) => (
            <div key={f}>
              <label className="form-label">{l}</label>
              <input type="text" value={form.address[f]} onChange={e => updateAddr(f, e.target.value)} className="form-input" />
            </div>
          ))}
          <div className="sm:col-span-2">
            <label className="form-label">Notes</label>
            <textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} className="form-input" rows={2} />
          </div>
        </div>
      </Modal>

      <ConfirmDialog isOpen={showDelete} onClose={() => setShowDelete(false)} onConfirm={handleDelete}
        title="Delete Supplier" message={`Delete "${selected?.name}"?`} loading={saving} />
    </div>
  );
}
