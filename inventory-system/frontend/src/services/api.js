/**
 * Axios API Service - Centralized HTTP client
 */

import axios from 'axios';
import toast from 'react-hot-toast';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' }
});

// Request interceptor - add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle errors globally
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Token expired - try to refresh
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (!refreshToken) throw new Error('No refresh token');

        const { data } = await axios.post(
          `${process.env.REACT_APP_API_URL || '/api'}/auth/refresh`,
          { refreshToken }
        );

        localStorage.setItem('token', data.token);
        localStorage.setItem('refreshToken', data.refreshToken);
        api.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
        originalRequest.headers['Authorization'] = `Bearer ${data.token}`;

        return api(originalRequest);
      } catch {
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login';
      }
    }

    // Show error toast for non-401 errors
    const message = error.response?.data?.message || error.message || 'Something went wrong';
    if (error.response?.status !== 401) {
      toast.error(message);
    }

    return Promise.reject(error);
  }
);

export default api;

// Helper functions
export const productService = {
  getAll: (params) => api.get('/products', { params }),
  getOne: (id) => api.get(`/products/${id}`),
  create: (data) => api.post('/products', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id, data) => api.put(`/products/${id}`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  delete: (id) => api.delete(`/products/${id}`),
  adjustStock: (id, data) => api.post(`/products/${id}/adjust-stock`, data),
  getHistory: (id, params) => api.get(`/products/${id}/history`, { params }),
  getLowStock: () => api.get('/products/low-stock'),
  getExpiring: (days) => api.get('/products/expiring', { params: { days } })
};

export const saleService = {
  getAll: (params) => api.get('/sales', { params }),
  getOne: (id) => api.get(`/sales/${id}`),
  create: (data) => api.post('/sales', data),
  updatePayment: (id, data) => api.patch(`/sales/${id}/payment`, data),
  cancel: (id) => api.patch(`/sales/${id}/cancel`),
  getStats: (period) => api.get('/sales/stats', { params: { period } })
};

export const purchaseService = {
  getAll: (params) => api.get('/purchases', { params }),
  getOne: (id) => api.get(`/purchases/${id}`),
  create: (data) => api.post('/purchases', data),
  receive: (id) => api.patch(`/purchases/${id}/receive`),
  cancel: (id) => api.patch(`/purchases/${id}/cancel`)
};

export const categoryService = {
  getAll: () => api.get('/categories'),
  create: (data) => api.post('/categories', data),
  update: (id, data) => api.put(`/categories/${id}`, data),
  delete: (id) => api.delete(`/categories/${id}`)
};

export const supplierService = {
  getAll: (params) => api.get('/suppliers', { params }),
  getOne: (id) => api.get(`/suppliers/${id}`),
  create: (data) => api.post('/suppliers', data),
  update: (id, data) => api.put(`/suppliers/${id}`, data),
  delete: (id) => api.delete(`/suppliers/${id}`),
  getPurchases: (id) => api.get(`/suppliers/${id}/purchases`)
};

export const reportService = {
  getSales: (params) => api.get('/reports/sales', { params }),
  getInventory: (params) => api.get('/reports/inventory', { params }),
  getProfitLoss: (params) => api.get('/reports/profit-loss', { params }),
  getExpiry: (params) => api.get('/reports/expiry', { params }),
  downloadSalesExcel: (params) => api.get('/reports/sales', { params: { ...params, format: 'excel' }, responseType: 'blob' }),
  downloadSalesPDF: (params) => api.get('/reports/sales', { params: { ...params, format: 'pdf' }, responseType: 'blob' }),
  downloadInventoryExcel: () => api.get('/reports/inventory', { params: { format: 'excel' }, responseType: 'blob' }),
  downloadInventoryPDF: () => api.get('/reports/inventory', { params: { format: 'pdf' }, responseType: 'blob' })
};

export const dashboardService = {
  getStats: () => api.get('/dashboard/stats'),
  getInventoryTrend: (days) => api.get('/dashboard/inventory-trend', { params: { days } })
};

export const notificationService = {
  getAll: (params) => api.get('/notifications', { params }),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all')
};

export const warehouseService = {
  getAll: () => api.get('/warehouses'),
  create: (data) => api.post('/warehouses', data),
  update: (id, data) => api.put(`/warehouses/${id}`, data),
  delete: (id) => api.delete(`/warehouses/${id}`)
};

export const inventoryService = {
  getAll: (params) => api.get('/inventory', { params })
};

export const activityService = {
  getAll: (params) => api.get('/activity', { params })
};

export const userService = {
  getAll: () => api.get('/users'),
  update: (id, data) => api.put(`/users/${id}`, data),
  delete: (id) => api.delete(`/users/${id}`),
  updateProfile: (data) => api.put('/users/profile', data)
};
