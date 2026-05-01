import React, { useState } from 'react';
import { User, Lock, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { userService } from '../services/api';
import api from '../services/api';
import { Badge } from '../components/common';
import toast from 'react-hot-toast';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [profileForm, setProfileForm] = useState({ name: user?.name || '' });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);

  const handleProfileSave = async () => {
    if (!profileForm.name.trim()) { toast.error('Name is required'); return; }
    setSavingProfile(true);
    try {
      const { data } = await userService.updateProfile(profileForm);
      updateUser(data.data);
      toast.success('Profile updated!');
    } catch {} finally { setSavingProfile(false); }
  };

  const handlePasswordChange = async () => {
    if (!passwordForm.currentPassword || !passwordForm.newPassword) { toast.error('Fill in all fields'); return; }
    if (passwordForm.newPassword.length < 6) { toast.error('New password must be at least 6 characters'); return; }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) { toast.error('Passwords do not match'); return; }
    setSavingPassword(true);
    try {
      await api.put('/auth/change-password', { currentPassword: passwordForm.currentPassword, newPassword: passwordForm.newPassword });
      toast.success('Password changed successfully!');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch {} finally { setSavingPassword(false); }
  };

  return (
    <div className="space-y-6 fade-in max-w-2xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Profile</h1>
        <p className="text-sm text-gray-500">Manage your account settings</p>
      </div>

      {/* Profile Info */}
      <div className="card p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-16 h-16 bg-primary-100 dark:bg-primary-900/30 rounded-2xl flex items-center justify-center">
            <span className="text-2xl font-bold text-primary-600 dark:text-primary-400">
              {user?.name?.[0]?.toUpperCase()}
            </span>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{user?.name}</h2>
            <p className="text-sm text-gray-500">{user?.email}</p>
            <div className="mt-1">
              <Badge status={user?.role} />
            </div>
          </div>
        </div>

        <div className="border-t border-gray-100 dark:border-gray-800 pt-5 space-y-4">
          <h3 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <User className="w-4 h-4" /> Personal Information
          </h3>

          <div>
            <label className="form-label">Full Name</label>
            <input
              type="text"
              value={profileForm.name}
              onChange={e => setProfileForm({ ...profileForm, name: e.target.value })}
              className="form-input"
            />
          </div>

          <div>
            <label className="form-label">Email Address</label>
            <input type="email" value={user?.email || ''} disabled className="form-input opacity-60 cursor-not-allowed" />
            <p className="text-xs text-gray-400 mt-1">Email cannot be changed. Contact an admin.</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="form-label">Role</label>
              <input type="text" value={user?.role || ''} disabled className="form-input opacity-60 cursor-not-allowed capitalize" />
            </div>
            <div>
              <label className="form-label">Last Login</label>
              <input type="text" value={user?.lastLogin ? new Date(user.lastLogin).toLocaleString() : 'N/A'} disabled className="form-input opacity-60 cursor-not-allowed" />
            </div>
          </div>

          <div className="flex justify-end">
            <button onClick={handleProfileSave} disabled={savingProfile} className="btn-primary">
              <Save className="w-4 h-4" />
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>

      {/* Password Change */}
      <div className="card p-6">
        <h3 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-5">
          <Lock className="w-4 h-4" /> Change Password
        </h3>

        <div className="space-y-4">
          {[
            { field: 'currentPassword', label: 'Current Password' },
            { field: 'newPassword', label: 'New Password' },
            { field: 'confirmPassword', label: 'Confirm New Password' },
          ].map(({ field, label }) => (
            <div key={field}>
              <label className="form-label">{label}</label>
              <input
                type={showPasswords ? 'text' : 'password'}
                value={passwordForm[field]}
                onChange={e => setPasswordForm({ ...passwordForm, [field]: e.target.value })}
                className="form-input"
                placeholder="••••••••"
              />
            </div>
          ))}

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="showPass"
              checked={showPasswords}
              onChange={e => setShowPasswords(e.target.checked)}
              className="w-4 h-4 accent-primary-600"
            />
            <label htmlFor="showPass" className="text-sm text-gray-600 dark:text-gray-400">Show passwords</label>
          </div>

          <div className="flex justify-end">
            <button onClick={handlePasswordChange} disabled={savingPassword} className="btn-primary">
              <Lock className="w-4 h-4" />
              {savingPassword ? 'Changing...' : 'Change Password'}
            </button>
          </div>
        </div>
      </div>

      {/* Account Info */}
      <div className="card p-6">
        <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Account Details</h3>
        <div className="space-y-3 text-sm">
          {[
            { label: 'Account ID', value: user?._id },
            { label: 'Member Since', value: user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—' },
            { label: 'Account Status', value: user?.isActive ? '✅ Active' : '❌ Inactive' },
            { label: 'Warehouse', value: user?.warehouse?.name || '—' },
          ].map(({ label, value }) => (
            <div key={label} className="flex justify-between py-2 border-b border-gray-50 dark:border-gray-800/50">
              <span className="text-gray-500">{label}</span>
              <span className="font-medium text-gray-900 dark:text-white font-mono text-xs">{value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
