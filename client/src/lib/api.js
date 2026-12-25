import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL;

if (!API_URL) {
  console.error('❌ CRITICAL: VITE_API_URL is not defined. Auth will fail.');
}

const api = axios.create({
  baseURL: API_URL, // ✅ NO FALLBACK - Must be defined in Vercel env vars
  withCredentials: true,
});

export default api;