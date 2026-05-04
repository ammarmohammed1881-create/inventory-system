/**
 * ProductDetail Page
 */

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Package, TrendingUp, TrendingDown, RefreshCw } from 'lucide-react';
import { productService } from '../services/api';
import { Badge } from '../components/common';

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([productService.getOne(id), productService.getHistory(id)])
      .then(([p, h]) => { setProduct(p.data.data); setHistory(h.data.data); })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="skeleton h-96 rounded-2xl" />;
  if (!product) return <div className="text-center py-20 text-gray-400">Product not found</div>;

  return (
    <div className="space-y-6 fade-in">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 dark:hover:text-white">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-6 lg:col-span-1">
          {product.image ? (
            <img src={`${process.env.REACT_APP_API_URL?.replace('/api', '') || ''}${product.image}`} alt={product.name} className="w-full h-48 object-cover rounded-xl mb-4" />
          ) : (
            <div className="w-full h-48 bg-gray-100 dark:bg-gray-800 rounded-xl flex items-center justify-center mb-4">
              <Package className="w-16 h-16 text-gray-300" />
            </div>
          )}
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">{product.name}</h1>
          <p className="text-gray-500 text-sm mt-1">{product.sku}</p>
          <div className="mt-4 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Category</span>
              <span className="font-medium">{product.category?.name}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Supplier</span>
              <span className="font-medium">{product.supplier?.name || '—'}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Purchase Price</span>
              <span className="font-medium">${product.purchasePrice}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Selling Price</span>
              <span className="font-semibold text-primary-600">${product.sellingPrice}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Profit Margin</span>
              <span className="font-medium text-green-600">{product.profitMargin}%</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Quantity</span>
              <span className="font-bold text-lg">{product.quantity}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Status</span>
              <Badge status={product.stockStatus} />
            </div>
            {product.expiryDate && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Expiry</span>
                <span className={product.isExpired ? 'text-red-500 font-medium' : ''}>{new Date(product.expiryDate).toLocaleDateString()}</span>
              </div>
            )}
          </div>
        </div>

        <div className="card lg:col-span-2">
          <div className="p-5 border-b border-gray-100 dark:border-gray-800">
            <h3 className="font-semibold text-gray-900 dark:text-white">Stock Movement History</h3>
          </div>
          <div className="divide-y divide-gray-50 dark:divide-gray-800/50 max-h-96 overflow-y-auto">
            {history.length === 0 ? (
              <div className="py-12 text-center text-gray-400">No movement history yet</div>
            ) : history.map((log, i) => (
              <div key={i} className="flex items-center justify-between px-5 py-3">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${['stock_in','purchase'].includes(log.type) ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                    {['stock_in','purchase'].includes(log.type) ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                  </div>
                  <div>
                    <p className="text-sm font-medium capitalize">{log.type.replace(/_/g, ' ')}</p>
                    <p className="text-xs text-gray-400">{log.notes || log.reference || '—'}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-bold ${['stock_in','purchase'].includes(log.type) ? 'text-green-600' : 'text-red-500'}`}>
                    {['stock_in','purchase'].includes(log.type) ? '+' : '-'}{log.quantity}
                  </p>
                  <p className="text-xs text-gray-400">{log.previousQuantity} → {log.newQuantity}</p>
                  <p className="text-xs text-gray-400">{new Date(log.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
