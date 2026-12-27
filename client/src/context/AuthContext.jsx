import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { clearMemoryToken } from '../lib/api';
 
const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  
useEffect(() => {
  const API_URL = import.meta.env.VITE_API_URL;
  
  if (!API_URL || !API_URL.includes('onrender.com')) {
    console.error('🚨 CRITICAL: Invalid API URL detected:', API_URL);
    setError('Configuration error. Please contact support.');
    setLoading(false);
    return;
  }

  
}, []);
 
useEffect(() => {
  let mounted = true;

  const checkAuth = async () => {
    try {
      const { data } = await api.get('/auth/me');
      if (mounted) setUser(data.user);
    } catch (err) {
      // ✅ HANDLE SERVER-SIDE SESSION INVALIDATION
      if (err.response?.data?.requiresRelogin) {
        console.warn('🔄 Server invalidated stale session. Forcing relogin...');
        localStorage.clear();
        document.cookie = 'token=; Max-Age=0; path=/; Secure';
      }
      
      if (mounted) setUser(null);
    } finally {
      if (mounted) setLoading(false);
    }
  };

  checkAuth();
  return () => { mounted = false; };
}, []);

  
const login = useCallback(async (credentials) => {
  setError(null);
  
  try {
    const { data } = await api.post('/auth/login', credentials);
    
    // ✅ CRITICAL: Set user state FIRST
    setUser(data.user);
    
    // ✅ THEN navigate with replace to prevent back-button loops
    navigate('/dashboard', { replace: true });
    
  } catch (err) {
    const msg = err.response?.data?.error || 'Login failed';
    setError(msg);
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