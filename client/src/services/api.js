import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('matrix_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('matrix_token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const auth = {
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
};

export const clients = {
  getAll: () => api.get('/clients'),
  get: (id) => api.get(`/clients/${id}`),
  create: (data) => api.post('/clients', data),
  update: (id, data) => api.put(`/clients/${id}`, data),
  delete: (id) => api.delete(`/clients/${id}`),
};

export const posts = {
  getAll: (params) => api.get('/posts', { params }),
  get: (id) => api.get(`/posts/${id}`),
  create: (data) => api.post('/posts', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id, data) => api.put(`/posts/${id}`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  delete: (id) => api.delete(`/posts/${id}`),
};

export const tags = {
  getAll: () => api.get('/tags'),
  create: (data) => api.post('/tags', data),
  delete: (id) => api.delete(`/tags/${id}`),
};

export const analytics = {
  getPerformance: (clientId) => api.get(`/analytics/performance/${clientId}`),
  addPerformance: (data) => api.post('/analytics/performance', data),
  updatePerformance: (id, data) => api.put(`/analytics/performance/${id}`, data),
  deletePerformance: (id) => api.delete(`/analytics/performance/${id}`),
  getPostAnalytics: (postId) => api.get(`/analytics/post/${postId}`),
  addPostAnalytics: (postId, data) => api.post(`/analytics/post/${postId}`, data),
  updatePostAnalytics: (id, data) => api.put(`/analytics/post-analytics/${id}`, data),
  getInsights: (clientId) => api.get(`/analytics/insights/${clientId}`),
  getDashboardStats: (clientId) => api.get('/analytics/dashboard-stats', { params: { client_id: clientId } }),
};

export const payments = {
  getAll: (params) => api.get('/payments', { params }),
  create: (data) => api.post('/payments', data),
  update: (id, data) => api.put(`/payments/${id}`, data),
  delete: (id) => api.delete(`/payments/${id}`),
};

export const contentLibrary = {
  getAll: (params) => api.get('/content-library', { params }),
  create: (data) => api.post('/content-library', data),
  update: (id, data) => api.put(`/content-library/${id}`, data),
  delete: (id) => api.delete(`/content-library/${id}`),
};

export const tasks = {
  getAll: (params) => api.get('/tasks', { params }),
  create: (data) => api.post('/tasks', data),
  update: (id, data) => api.put(`/tasks/${id}`, data),
  delete: (id) => api.delete(`/tasks/${id}`),
};

export const alerts = {
  getAll: () => api.get('/alerts'),
  markRead: (id) => api.put(`/alerts/${id}/read`),
  check: () => api.post('/alerts/check'),
  dismissAll: () => api.put('/alerts/dismiss-all'),
};

export default api;
