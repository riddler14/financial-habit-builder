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
 const APP_VERSION = 'v1.0.2';
useEffect(() => {
  let mounted = true;

  const forceClearAuth = () => {
    // ✅ SYNCHRONOUS NUCLEAR CLEAR - NO ASYNC OPERATIONS
    localStorage.clear();
    
    // Delete cookie for ALL possible domains/paths
    const domains = ['', '.onrender.com', '.vercel.app'];
    const paths = ['/', '/api'];
    
    domains.forEach(domain => {
      paths.forEach(path => {
        document.cookie = `token=; Max-Age=0; path=${path}${domain ? `; domain=${domain}` : ''}; Secure`;
        document.cookie = `token=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=${path}${domain ? `; domain=${domain}` : ''}; Secure`;
      });
    });
    
    localStorage.setItem('app_version', APP_VERSION);
    console.log('✅ AUTH STATE NUKE COMPLETE');
  };

  const checkAuth = async () => {
    const storedVersion = localStorage.getItem('app_version');
    
    if (storedVersion !== APP_VERSION) {
      console.warn('🔄 Version mismatch detected. Forcing auth reset...');
      forceClearAuth();
      
      
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    if (!mounted) return;

    try {
      const { data } = await api.get('/auth/me');
      if (mounted) setUser(data.user);
    } catch (err) {
      const hasCookie = document.cookie.includes('token=');
      const hasMemoryToken = !!localStorage.getItem('_memory_token');
      
      if (!hasCookie && !hasMemoryToken && mounted) {
        setUser(null);
      }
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