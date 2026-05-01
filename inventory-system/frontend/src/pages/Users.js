import React, { useState, useEffect } from 'react';
import { Users as UsersIcon, Edit2, UserX, UserCheck } from 'lucide-react';
import { userService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Modal, ConfirmDialog, EmptyState, Badge } from '../components/common';
import toast from 'react-hot-toast';

export default function Users() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showToggle, setShowToggle] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ role: 'staff', isActive: true });
  const [saving, setSaving] = useState(false);
  const { user: currentUser } = useAuth();

  const fetch = async () => {
    setLoading(true);
    try { const { data } = await userService.getAll(); setUsers(data.data || []); }
    catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  const openEdit = (u) => { setEditing(u); setForm({ role: u.role, isActive: u.isActive }); setShowModal(true); };

  const handleSave = async () => {
    setSaving(true);
    try {
      await userService.update(editing._id, form);
      toast.success('User updated!');
      setShowModal(false);
      fetch();
    } catch {} finally { setSaving(false); }
  };

  const handleToggle = async () => {
    setSaving(true);
    try {
      if (selected.isActive) {
        await userService.delete(selected._id);
        toast.success('User deactivated.');
      } else {
        await userService.update(selected._id, { isActive: true });
        toast.success('User activated.');
      }
      setShowToggle(false);
      fetch();
    } catch {} finally { setSaving(false); }
  };

  return (
    <div className="space-y-5 fade-in">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Users</h1>
          <p className="text-sm text-gray-500">Manage system users and roles</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total Users', value: users.length, color: 'text-gray-900 dark:text-white' },
          { label: 'Active', value: users.filter(u => u.isActive).length, color: 'text-green-600' },
          { label: 'Inactive', value: users.filter(u => !u.isActive).length, color: 'text-red-500' },
        ].map(s => (
          <div key={s.label} className="stat-card text-center">
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="table-container">
        {loading ? (
          <div className="p-6 space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="skeleton h-14 rounded-xl" />)}</div>
        ) : users.length === 0 ? (
          <EmptyState icon={UsersIcon} title="No users found" description="Users will appear here" />
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 dark:border-gray-800">
                {['User', 'Role', 'Status', 'Last Login', 'Joined', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-800/50">
              {users.map(u => (
                <tr key={u._id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                        <span className="text-sm font-semibold text-primary-600 dark:text-primary-400">
                          {u.name?.[0]?.toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          {u.name}
                          {u._id === currentUser?._id && <span className="ml-1 text-xs text-gray-400">(You)</span>}
                        </p>
                        <p className="text-xs text-gray-400">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3"><Badge status={u.role} /></td>
                  <td className="px-4 py-3">
                    <span className={`badge ${u.isActive ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-400">
                    {u.lastLogin ? new Date(u.lastLogin).toLocaleDateString() : 'Never'}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-400">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    {u._id !== currentUser?._id && (
                      <div className="flex gap-1">
                        <button
                          onClick={() => openEdit(u)}
                          className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 transition-colors"
                          title="Edit Role"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => { setSelected(u); setShowToggle(true); }}
                          className={`p-1.5 rounded-lg transition-colors ${u.isActive ? 'hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500' : 'hover:bg-green-50 dark:hover:bg-green-900/20 text-green-600'}`}
                          title={u.isActive ? 'Deactivate' : 'Activate'}
                        >
                          {u.isActive ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Edit Role Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={`Edit User: ${editing?.name}`}
        size="sm"
        footer={
          <>
            <button onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
            <button onClick={handleSave} disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Update'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="form-label">Role</label>
            <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} className="form-input">
              <option value="staff">Staff</option>
              <option value="manager">Manager</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
            <input
              type="checkbox"
              id="isActive"
              checked={form.isActive}
              onChange={e => setForm({ ...form, isActive: e.target.checked })}
              className="w-4 h-4 accent-primary-600"
            />
            <label htmlFor="isActive" className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Account Active
            </label>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={showToggle}
        onClose={() => setShowToggle(false)}
        onConfirm={handleToggle}
        title={selected?.isActive ? 'Deactivate User' : 'Activate User'}
        message={`Are you sure you want to ${selected?.isActive ? 'deactivate' : 'activate'} "${selected?.name}"?`}
        confirmLabel={selected?.isActive ? 'Deactivate' : 'Activate'}
        variant={selected?.isActive ? 'danger' : 'primary'}
        loading={saving}
      />
    </div>
  );
}
