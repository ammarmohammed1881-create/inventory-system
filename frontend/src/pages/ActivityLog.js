import React, { useState, useEffect, useCallback } from 'react';
import { Activity } from 'lucide-react';
import { activityService } from '../services/api';
import { Pagination, EmptyState, Badge } from '../components/common';

const moduleColors = {
  auth: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  products: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  sales: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  purchases: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  inventory: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400',
  users: 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400',
  categories: 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400',
  suppliers: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
};

export default function ActivityLog() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState({ module: '' });

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await activityService.getAll({ ...filter, page, limit: 30 });
      setLogs(data.data || []);
      setPagination(data.pagination);
    } catch {} finally { setLoading(false); }
  }, [filter, page]);

  useEffect(() => { fetch(); }, [fetch]);

  const modules = ['auth', 'products', 'categories', 'suppliers', 'sales', 'purchases', 'inventory', 'users', 'warehouses', 'reports'];

  return (
    <div className="space-y-5 fade-in">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Activity Log</h1>
          <p className="text-sm text-gray-500">Track all user actions across the system</p>
        </div>
      </div>

      <div className="card p-4">
        <select
          value={filter.module}
          onChange={e => { setFilter({ module: e.target.value }); setPage(1); }}
          className="form-input w-48"
        >
          <option value="">All Modules</option>
          {modules.map(m => (
            <option key={m} value={m} className="capitalize">{m.charAt(0).toUpperCase() + m.slice(1)}</option>
          ))}
        </select>
      </div>

      <div className="table-container">
        {loading ? (
          <div className="p-6 space-y-3">
            {[...Array(8)].map((_, i) => <div key={i} className="skeleton h-12 rounded-xl" />)}
          </div>
        ) : logs.length === 0 ? (
          <EmptyState icon={Activity} title="No activity logs" description="User actions will be recorded here" />
        ) : (
          <>
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  {['User', 'Action', 'Module', 'Description', 'IP Address', 'Time'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800/50">
                {logs.map((log, i) => (
                  <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center flex-shrink-0">
                          <span className="text-xs font-semibold text-primary-600">{log.user?.name?.[0]?.toUpperCase()}</span>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-gray-900 dark:text-white">{log.user?.name}</p>
                          <span className={`badge text-xs ${moduleColors[log.user?.role] || 'bg-gray-100 text-gray-600'}`}>{log.user?.role}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs font-mono bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded text-gray-600 dark:text-gray-400">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge text-xs capitalize ${moduleColors[log.module] || 'bg-gray-100 text-gray-600'}`}>
                        {log.module}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500 max-w-xs truncate">{log.description || '—'}</td>
                    <td className="px-4 py-3 text-xs text-gray-400 font-mono">{log.ipAddress || '—'}</td>
                    <td className="px-4 py-3 text-xs text-gray-400">{new Date(log.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
}
