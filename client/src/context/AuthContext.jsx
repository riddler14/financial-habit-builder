import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { setMemoryToken, clearMemoryToken } from '../lib/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  // In AuthContext.jsx useEffect
useEffect(() => {
  const API_URL = import.meta.env.VITE_API_URL;
  
  if (!API_URL || !API_URL.includes('onrender.com')) {
    console.error('🚨 CRITICAL: Invalid API URL detected:', API_URL);
    setError('Configuration error. Please contact support.');
    setLoading(false);
    return;
  }

  // ... existing auth check logic
}, []);
  // ✅ AUTH CHECK WITH STALE SESSION PROTECTION
  useEffect(() => {
    let mounted = true;

    const checkAuth = async () => {
      try {
        const { data } = await api.get('/auth/me');
        if (mounted) setUser(data.user);
      } catch (err) {
        // ✅ ONLY CLEAR IF NO VALID CREDENTIALS EXIST
        const hasCookie = document.cookie.includes('token=');
        const hasMemoryToken = !!localStorage.getItem('_memory_token');
        
        if (!hasCookie && !hasMemoryToken && mounted) {
          setUser(null);
        }
        // If credentials exist but /me failed, KEEP user state
        // Interceptor will attach token to next request
      } finally {
        if (mounted) setLoading(false);
      }
    };

    checkAuth();
    return () => { mounted = false; };
  }, []);

  // ✅ LOGIN WITH FULL STATE RESET
  const login = useCallback(async (credentials) => {
    setError(null);
    
    // ✅ HARD RESET BEFORE NEW LOGIN
    clearMemoryToken();
    setUser(null);
    
    try {
      const { data } = await api.post('/auth/login', credentials);

      const cookieSet = document.cookie.includes('token=');

      if (!cookieSet) {
        console.warn('🛡️ Privacy browser detected. Using session-only memory token.');
        localStorage.setItem('_memory_token', 'active'); // Marker only
        setMemoryToken(data.token);
      }

      setUser(data.user);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg = err.response?.data?.error || 'Login failed';
      setError(msg);
      console.error('❌ LOGIN FAILED:', msg);
    }
  }, [navigate]);

  // ✅ LOGOUT WITH COMPLETE CLEANUP
  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch (err) {
      console.error('Logout API failed:', err);
    } finally {
      // ✅ NUCLEAR OPTION: CLEAR EVERYTHING
      setUser(null);
      clearMemoryToken();
      localStorage.removeItem('_memory_token');
      navigate('/login', { replace: true });
    }
  }, [navigate]);

  return (
    <AuthContext.Provider value={{ user, loading, error, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);