import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Minus, Trash2, ShoppingCart, Search } from 'lucide-react';
import { productService, saleService } from '../services/api';
import toast from 'react-hot-toast';

export default function NewSale() {
  const [cart, setCart] = useState([]);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [customer, setCustomer] = useState({ name: '', email: '', phone: '', address: '' });
  const [payment, setPayment] = useState({ method: 'cash', amountPaid: '' });
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (!search.trim()) { setProducts([]); return; }
      setLoadingProducts(true);
      try {
        const { data } = await productService.getAll({ search, limit: 8, stockStatus: 'in_stock' });
        setProducts(data.data || []);
      } catch {} finally { setLoadingProducts(false); }
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const addToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(i => i.productId === product._id);
      if (existing) {
        if (existing.quantity >= product.quantity) {
          toast.error('Not enough stock');
          return prev;
        }
        return prev.map(i => i.productId === product._id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      if (product.quantity < 1) { toast.error('Out of stock'); return prev; }
      return [...prev, {
        productId: product._id,
        name: product.name,
        sku: product.sku,
        price: product.sellingPrice,
        maxQty: product.quantity,
        quantity: 1,
        discount: 0,
        taxRate: product.taxRate || 0
      }];
    });
    setSearch('');
    setProducts([]);
  };

  const updateQty = (productId, delta) => {
    setCart(prev => prev.map(item => {
      if (item.productId !== productId) return item;
      const newQty = item.quantity + delta;
      if (newQty < 1) return item;
      if (newQty > item.maxQty) { toast.error('Exceeds available stock'); return item; }
      return { ...item, quantity: newQty };
    }));
  };

  const removeFromCart = (productId) => setCart(prev => prev.filter(i => i.productId !== productId));

  const updateDiscount = (productId, discount) => {
    setCart(prev => prev.map(i => i.productId === productId ? { ...i, discount: Math.min(100, Math.max(0, Number(discount))) } : i));
  };

  const getItemSubtotal = (item) => item.price * item.quantity * (1 - item.discount / 100);
  const subtotal = cart.reduce((s, i) => s + getItemSubtotal(i), 0);
  const tax = cart.reduce((s, i) => s + getItemSubtotal(i) * i.taxRate / 100, 0);
  const total = subtotal + tax;
  const amountPaid = Number(payment.amountPaid) || 0;
  const change = amountPaid - total;

  const handleSubmit = async () => {
    if (!customer.name) { toast.error('Customer name is required'); return; }
    if (cart.length === 0) { toast.error('Add at least one product'); return; }

    setSaving(true);
    try {
      await saleService.create({
        customer,
        items: cart.map(i => ({
          product: i.productId,
          quantity: i.quantity,
          unitPrice: i.price,
          discount: i.discount,
          taxRate: i.taxRate
        })),
        paymentMethod: payment.method,
        amountPaid: amountPaid,
        notes
      });
      toast.success('Sale created successfully!');
      navigate('/sales');
    } catch {} finally { setSaving(false); }
  };

  return (
    <div className="fade-in">
      <div className="mb-5">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">New Sale</h1>
        <p className="text-sm text-gray-500">Create a new sales invoice</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Product Search + Cart */}
        <div className="lg:col-span-3 space-y-4">
          {/* Product Search */}
          <div className="card p-4">
            <label className="form-label">Search Products</label>
            <div className="relative">
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by name or SKU..."
                className="form-input pl-9"
              />
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />

              {(products.length > 0 || loadingProducts) && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 shadow-lg z-20 overflow-hidden">
                  {loadingProducts ? (
                    <div className="p-4 text-sm text-gray-400 text-center">Searching...</div>
                  ) : products.map(p => (
                    <button key={p._id} onClick={() => addToCart(p)}
                      className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-left">
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{p.name}</p>
                        <p className="text-xs text-gray-400">{p.sku} · Stock: {p.quantity}</p>
                      </div>
                      <span className="text-sm font-semibold text-primary-600">${p.sellingPrice}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Cart */}
          <div className="card">
            <div className="p-4 border-b border-gray-100 dark:border-gray-800 flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-primary-600" />
              <h3 className="font-semibold text-gray-900 dark:text-white">Cart ({cart.length} items)</h3>
            </div>

            {cart.length === 0 ? (
              <div className="py-12 text-center text-gray-400">
                <ShoppingCart className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p className="text-sm">Search and add products above</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-50 dark:divide-gray-800/50">
                {cart.map(item => (
                  <div key={item.productId} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <p className="font-medium text-gray-900 dark:text-white text-sm">{item.name}</p>
                        <p className="text-xs text-gray-400">{item.sku} · ${item.price}/unit</p>
                      </div>
                      <button onClick={() => removeFromCart(item.productId)} className="p-1 text-red-400 hover:text-red-600">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center gap-2">
                        <button onClick={() => updateQty(item.productId, -1)} className="w-7 h-7 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-800">
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-10 text-center font-semibold text-sm">{item.quantity}</span>
                        <button onClick={() => updateQty(item.productId, 1)} className="w-7 h-7 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-800">
                          <Plus className="w-3 h-3" />
                        </button>
                        <div className="flex items-center gap-1 ml-2">
                          <span className="text-xs text-gray-400">Disc:</span>
                          <input type="number" min="0" max="100" value={item.discount}
                            onChange={e => updateDiscount(item.productId, e.target.value)}
                            className="w-14 text-xs px-2 py-1 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-center" />
                          <span className="text-xs text-gray-400">%</span>
                        </div>
                      </div>
                      <span className="font-bold text-primary-600">${getItemSubtotal(item).toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Customer + Payment */}
        <div className="lg:col-span-2 space-y-4">
          <div className="card p-5 space-y-3">
            <h3 className="font-semibold text-gray-900 dark:text-white">Customer Details</h3>
            {[['name','Customer Name *','text'],['email','Email','email'],['phone','Phone','tel'],['address','Address','text']].map(([f,l,t]) => (
              <div key={f}>
                <label className="form-label">{l}</label>
                <input type={t} value={customer[f]} onChange={e => setCustomer({ ...customer, [f]: e.target.value })} className="form-input" />
              </div>
            ))}
          </div>

          <div className="card p-5 space-y-3">
            <h3 className="font-semibold text-gray-900 dark:text-white">Payment</h3>
            <div>
              <label className="form-label">Payment Method</label>
              <select value={payment.method} onChange={e => setPayment({ ...payment, method: e.target.value })} className="form-input">
                {['cash','card','bank_transfer','check','online','other'].map(m => <option key={m} value={m} className="capitalize">{m.replace('_',' ')}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Amount Paid</label>
              <input type="number" min="0" step="0.01" value={payment.amountPaid}
                onChange={e => setPayment({ ...payment, amountPaid: e.target.value })}
                className="form-input" placeholder={total.toFixed(2)} />
            </div>
            <div>
              <label className="form-label">Notes</label>
              <textarea value={notes} onChange={e => setNotes(e.target.value)} className="form-input" rows={2} />
            </div>
          </div>

          {/* Summary */}
          <div className="card p-5 space-y-2">
            <div className="flex justify-between text-sm text-gray-500"><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
            <div className="flex justify-between text-sm text-gray-500"><span>Tax</span><span>${tax.toFixed(2)}</span></div>
            <div className="flex justify-between font-bold text-lg border-t border-gray-100 dark:border-gray-800 pt-2 mt-2">
              <span>Total</span><span className="text-primary-600">${total.toFixed(2)}</span>
            </div>
            {amountPaid > 0 && (
              <>
                <div className="flex justify-between text-sm text-green-600"><span>Paid</span><span>${amountPaid.toFixed(2)}</span></div>
                <div className={`flex justify-between text-sm font-medium ${change >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                  <span>{change >= 0 ? 'Change' : 'Due'}</span><span>${Math.abs(change).toFixed(2)}</span>
                </div>
              </>
            )}
            <button onClick={handleSubmit} disabled={saving || cart.length === 0 || !customer.name}
              className="btn-primary w-full justify-center py-3 mt-3">
              {saving ? 'Processing...' : `Confirm Sale · $${total.toFixed(2)}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
