import axios from 'axios';

const GATEWAY_URL = import.meta.env.VITE_GATEWAY_URL || 'http://localhost:8000';

const client = axios.create({
  baseURL: GATEWAY_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

client.interceptors.request.use((config) => {
  // Use the real JWT, not the legacy 'admin-session' literal.
  const token = localStorage.getItem('admin_access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    // Don't bounce on auth endpoints — login failure isn't a session expiry.
    const path = error.config?.url || '';
    const isAuthEndpoint = path.startsWith('/auth/');
    if (error.response?.status === 401 && !isAuthEndpoint) {
      localStorage.removeItem('admin_access_token');
      localStorage.removeItem('admin_user');
      // Trigger a re-render at the root rather than navigating to /login
      // (this SPA has no /login route).
      window.location.reload();
    }
    return Promise.reject(error);
  }
);

export default client;
