import React, { useState, useEffect, useCallback } from 'react';
import { ClipboardList, TrendingUp, TrendingDown } from 'lucide-react';
import { inventoryService } from '../services/api';
import { Pagination, EmptyState, Badge } from '../components/common';

export default function Inventory() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ type: '' });
  const [page, setPage] = useState(1);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await inventoryService.getAll({ ...filter, page, limit: 25 });
      setLogs(data.data); setPagination(data.pagination);
    } catch {} finally { setLoading(false); }
  }, [filter, page]);

  useEffect(() => { fetch(); }, [fetch]);

  const inTypes = ['stock_in', 'purchase', 'return'];

  return (
    <div className="space-y-5 fade-in">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Inventory Logs</h1>
          <p className="text-sm text-gray-500">Complete stock movement history</p>
        </div>
      </div>

      <div className="card p-4">
        <select value={filter.type} onChange={e => { setFilter({ type: e.target.value }); setPage(1); }} className="form-input w-48">
          <option value="">All Types</option>
          {['stock_in','stock_out','adjustment','sale','purchase','return','transfer','damage','expired'].map(t => (
            <option key={t} value={t} className="capitalize">{t.replace(/_/g,' ')}</option>
          ))}
        </select>
      </div>

      <div className="table-container">
        {loading ? (
          <div className="p-6 space-y-3">{[...Array(8)].map((_, i) => <div key={i} className="skeleton h-12 rounded-xl" />)}</div>
        ) : logs.length === 0 ? (
          <EmptyState icon={ClipboardList} title="No inventory logs" description="Stock movements will appear here" />
        ) : (
          <>
            <table className="w-full">
              <thead><tr className="border-b border-gray-100 dark:border-gray-800">
                {['Type','Product','Quantity','Before → After','Reference','By','Date'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800/50">
                {logs.map((log, i) => {
                  const isIn = inTypes.includes(log.type);
                  return (
                    <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center ${isIn ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-500'}`}>
                            {isIn ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                          </div>
                          <span className="text-xs capitalize font-medium">{log.type.replace(/_/g, ' ')}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-sm font-medium">{log.product?.name || '—'}</p>
                        <p className="text-xs text-gray-400">{log.product?.sku}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-sm font-bold ${isIn ? 'text-green-600' : 'text-red-500'}`}>
                          {isIn ? '+' : '-'}{log.quantity}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500">
                        {log.previousQuantity} → <span className="font-medium text-gray-900 dark:text-white">{log.newQuantity}</span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400">{log.reference || log.notes || '—'}</td>
                      <td className="px-4 py-3 text-xs text-gray-400">{log.createdBy?.name || '—'}</td>
                      <td className="px-4 py-3 text-xs text-gray-400">{new Date(log.createdAt).toLocaleString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
}
