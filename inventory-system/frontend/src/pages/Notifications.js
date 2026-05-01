import React, { useState, useEffect, useCallback } from 'react';
import { Bell, CheckCheck, AlertTriangle, Package, Clock, ShoppingCart } from 'lucide-react';
import { notificationService } from '../services/api';
import { Pagination, EmptyState } from '../components/common';
import toast from 'react-hot-toast';

const typeIcons = {
  low_stock: Package,
  out_of_stock: AlertTriangle,
  expiry_alert: Clock,
  new_sale: ShoppingCart,
  new_purchase: ShoppingCart,
  system: Bell
};

const typeBg = {
  low_stock: 'bg-amber-100 text-amber-600 dark:bg-amber-900/30',
  out_of_stock: 'bg-red-100 text-red-600 dark:bg-red-900/30',
  expiry_alert: 'bg-orange-100 text-orange-600 dark:bg-orange-900/30',
  new_sale: 'bg-green-100 text-green-600 dark:bg-green-900/30',
  new_purchase: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30',
  system: 'bg-gray-100 text-gray-600 dark:bg-gray-800',
};

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState('');

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      if (filter === 'unread') params.isRead = false;
      const { data } = await notificationService.getAll(params);
      setNotifications(data.data || []);
      setPagination(data.pagination);
      setUnread(data.unread || 0);
    } catch {} finally { setLoading(false); }
  }, [page, filter]);

  useEffect(() => { fetch(); }, [fetch]);

  const markRead = async (id) => {
    try {
      await notificationService.markRead(id);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
      setUnread(prev => Math.max(0, prev - 1));
    } catch {}
  };

  const markAllRead = async () => {
    try {
      await notificationService.markAllRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnread(0);
      toast.success('All notifications marked as read.');
    } catch {}
  };

  const priorityBadge = (priority) => {
    const map = { critical: 'bg-red-100 text-red-700', high: 'bg-orange-100 text-orange-700', medium: 'bg-yellow-100 text-yellow-700', low: 'bg-blue-100 text-blue-700' };
    return map[priority] || map.medium;
  };

  return (
    <div className="space-y-5 fade-in">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Notifications</h1>
          <p className="text-sm text-gray-500">{unread} unread notification{unread !== 1 ? 's' : ''}</p>
        </div>
        {unread > 0 && (
          <button onClick={markAllRead} className="btn-secondary">
            <CheckCheck className="w-4 h-4" /> Mark All Read
          </button>
        )}
      </div>

      <div className="card p-3 flex gap-2">
        {[['', 'All'], ['unread', 'Unread']].map(([val, label]) => (
          <button key={val} onClick={() => { setFilter(val); setPage(1); }}
            className={`px-4 py-1.5 rounded-xl text-sm font-medium transition-colors ${filter === val ? 'bg-primary-600 text-white' : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800'}`}>
            {label}{val === 'unread' && unread > 0 ? ` (${unread})` : ''}
          </button>
        ))}
      </div>

      <div className="card">
        {loading ? (
          <div className="p-6 space-y-3">{[...Array(6)].map((_, i) => <div key={i} className="skeleton h-16 rounded-xl" />)}</div>
        ) : notifications.length === 0 ? (
          <EmptyState icon={Bell} title="No notifications" description="You're all caught up!" />
        ) : (
          <div className="divide-y divide-gray-50 dark:divide-gray-800/50">
            {notifications.map(n => {
              const Icon = typeIcons[n.type] || Bell;
              return (
                <div
                  key={n._id}
                  onClick={() => !n.isRead && markRead(n._id)}
                  className={`flex items-start gap-4 p-4 transition-colors cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50 ${!n.isRead ? 'bg-primary-50/50 dark:bg-primary-900/10' : ''}`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${typeBg[n.type] || typeBg.system}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className={`text-sm font-semibold ${!n.isRead ? 'text-gray-900 dark:text-white' : 'text-gray-700 dark:text-gray-300'}`}>{n.title}</p>
                        <p className="text-sm text-gray-500 mt-0.5">{n.message}</p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className={`badge text-xs ${priorityBadge(n.priority)}`}>{n.priority}</span>
                        {!n.isRead && <div className="w-2 h-2 bg-primary-600 rounded-full" />}
                      </div>
                    </div>
                    <p className="text-xs text-gray-400 mt-1">{new Date(n.createdAt).toLocaleString()}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>
    </div>
  );
}
