import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('travelease_token');
  if (token && !token.startsWith('demo_token_')) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function extractReadableError(error) {
  const response = error?.response;
  if (response) {
    const data = response.data || {};
    let message = data.message || `Request failed (${response.status}).`;

    if (message === 'Validation failed' && data.details && typeof data.details === 'object') {
      const firstFieldErrors = Object.values(data.details).find(
        (arr) => Array.isArray(arr) && arr.length > 0
      );
      if (firstFieldErrors) {
        message = firstFieldErrors[0];
      }
    }

    const err = new Error(message);
    err.status = response.status;
    err.details = data.details;
    err.isNetworkError = false;
    return err;
  }

  const isTimeout = error?.code === 'ECONNABORTED';
  const message = isTimeout
    ? 'Request timed out while contacting the TravelEase API server. Please ensure the backend server is running and try again.'
    : `Unable to reach the TravelEase API server (${API_BASE_URL}). Please verify the backend server is running on port 5000.`;

  const err = new Error(message);
  err.status = 0;
  err.code = error?.code || 'NETWORK_ERROR';
  err.isNetworkError = true;
  return err;
}

api.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(extractReadableError(error))
);

export default api;
