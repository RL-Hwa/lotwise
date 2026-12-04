// Shared Axios instance for all LotWise API requests.
//
// baseURL resolution:
//   1. If VITE_API_URL is set at Vite startup, use it.
//   2. Otherwise fall back to http://localhost:5000/api for local dev.
//
// Request interceptor:
//   If a token is stored in localStorage under "token", attach it as
//   Authorization: Bearer <token>. This is set by the login flow in a
//   later part; storing in localStorage is a common SPA pattern and is
//   acceptable for a classroom prototype. If you later harden this app,
//   consider httpOnly cookies instead.

import axios from 'axios';

const baseURL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({ baseURL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;