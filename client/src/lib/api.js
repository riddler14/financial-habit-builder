import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL, // Must be https://...onrender.com/api
  withCredentials: true, // ✅ MANDATORY FOR CROSS-ORIGIN COOKIES
});

export default api;