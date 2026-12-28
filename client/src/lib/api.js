import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true, // ✅ Still try cookies first
});

// ✅ INTERCEPTOR: ATTACH TOKEN FROM MEMORY IF COOKIE FAILS
api.interceptors.request.use((config) => {
  const memoryToken = sessionStorage.getItem('_auth_token');
  if (memoryToken && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${memoryToken}`;
  }
  return config;
});

// ✅ STORE TOKEN IN SESSION STORAGE AS FALLBACK
export const setMemoryToken = (token) => {
  sessionStorage.setItem('_auth_token', token);
};

export const clearMemoryToken = () => {
  sessionStorage.removeItem('_auth_token');
};

export default api;