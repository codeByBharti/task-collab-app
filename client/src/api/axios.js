import axios from 'axios';
import { getStoredToken, clearAuthStorage } from '../utils/storage';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Callback wired by AuthContext so 401 responses log the user out cleanly.
let onUnauthorizedCallback = null;

export function setUnauthorizedHandler(handler) {
  onUnauthorizedCallback = handler;
}

function isAuthPublicEndpoint(url = '') {
  return url.includes('/auth/login') || url.includes('/auth/register');
}

// Attach JWT bearer token to protected requests (never on login/register).
api.interceptors.request.use(
  (config) => {
    if (!isAuthPublicEndpoint(config.url || '')) {
      const token = getStoredToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// On 401 from any protected endpoint, clear local session and notify AuthContext.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';

    if (status === 401 && !isAuthPublicEndpoint(requestUrl)) {
      clearAuthStorage();
      if (typeof onUnauthorizedCallback === 'function') {
        onUnauthorizedCallback();
      }
    }

    return Promise.reject(error);
  }
);

export default api;
