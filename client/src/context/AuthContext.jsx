import { createContext, useContext, useState, useEffect, useCallback,useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { clearMemoryToken, setMemoryToken } from '../lib/api';
 
const AuthContext = createContext();


export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const userRef = useRef(null);
  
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
    const logoutTimestamp = sessionStorage.getItem('logout_ts');
    const hasMemoryToken = !!sessionStorage.getItem('_auth_token');
    
    // ✅ SKIP AUTH CHECK IF RECENT LOGOUT
    if (logoutTimestamp && Date.now() - parseInt(logoutTimestamp) < 5000) {
      console.log('🚫 Recent logout detected. Skipping auth check.');
      setLoading(false);
      return;
    }

    // ✅ TRUST MEMORY TOKEN ON FRESH LOAD TO PREVENT REDIRECT LOOP
    // The /me call will eventually succeed once the browser attaches the cookie
    if (hasMemoryToken) {
      console.log('🔄 Memory token found. Deferring /me validation...');
      await new Promise(resolve => setTimeout(resolve, 200));
      
      try {
        const { data } = await api.get('/auth/me');
        if (mounted) setUser(data.user);
      } catch (err) {
        if (mounted && err.response?.status === 401) {
          clearMemoryToken();
          setUser(null);
        } else if (mounted) {
          console.warn('⚠️ /me failed but memory token persists. Relying on fallback.');
        }
      } finally {
        if (mounted) setLoading(false);
      }
      return; // ✅ EXIT EARLY - DO NOT SET USER TO NULL
    }

    // Standard auth check for users without memory tokens
    try {
      const { data } = await api.get('/auth/me');
      if (mounted) setUser(data.user);
    } catch (err) {
      if (mounted) setUser(null);
    } finally {
      if (mounted) setLoading(false);
    }
  };

  checkAuth();
  return () => {
    mounted = false;
  };
}, []);

  
const login = useCallback(async (credentials) => {
  setError(null);
  
  try {
    const { data } = await api.post('/auth/login', credentials);
    
    setMemoryToken(data.token);
    sessionStorage.removeItem('logout_ts');

    // ✅ UPDATE BOTH STATE AND REF SYNCHRONOUSLY
    setUser(data.user);
    userRef.current = data.user;
    
    // ✅ ProtectedRoute will check userRef.current instead of stale state
    navigate('/dashboard', { replace: true });
    
  } catch (err) {
    const msg = err.response?.data?.error || 'Login failed';
    setError(msg);
  }
}, [navigate]);

  
const logout = useCallback(async () => {
  try {
    await api.post('/auth/force-logout');
  } catch (err) {
    console.error('Force logout failed:', err);
  } finally {
    setUser(null);
    clearMemoryToken(); // ✅ CLEAR FALLBACK TOKEN
    sessionStorage.setItem('logout_ts', Date.now().toString());
    localStorage.clear();
    navigate('/login', { replace: true });
  }
}, [navigate]);

  const updateFinancialProfile = useCallback((financialProfile) => {
    setUser((currentUser) => currentUser
      ? { ...currentUser, financialProfile }
      : currentUser);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, error, setError, login, logout, updateFinancialProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);