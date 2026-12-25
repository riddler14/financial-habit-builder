import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL;

if (!API_URL) {
  console.error('❌ CRITICAL: VITE_API_URL is not defined.');
}

let memoryToken = null; // ✅ Session-only token for privacy browsers

export const setMemoryToken = (token) => {
  memoryToken = token;
};

export const clearMemoryToken = () => {
  memoryToken = null;
};

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true, // ✅ Primary: Cookies
});

// ✅ INTERCEPTOR: Attach memory token when cookies are blocked
api.interceptors.request.use((config) => {
  if (memoryToken && !document.cookie.includes('token=')) {
    config.headers.Authorization = `Bearer ${memoryToken}`;
  }
  return config;
});

export default api;