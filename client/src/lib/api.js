import axios from 'axios';

const baseURL = (import.meta.env.VITE_API_URL || '') + '/api';

const api = axios.create({ baseURL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sb_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('sb_token');
      if (!['/login', '/register', '/'].includes(window.location.pathname)) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export function apiError(error, fallback = 'Terjadi kesalahan. Coba lagi.') {
  return error?.response?.data?.message || error?.message || fallback;
}

export default api;
