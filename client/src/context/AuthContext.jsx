import { createContext, useContext, useState, useEffect, useCallback,useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../lib/api';
 
const AuthContext = createContext();
const userRef = useRef(null);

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
    const logoutTimestamp = sessionStorage.getItem('logout_ts');
    if (logoutTimestamp && Date.now() - parseInt(logoutTimestamp) < 5000) {
      console.log('🚫 Recent logout detected. Skipping auth check.');
      setLoading(false);
      return;
    }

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
  return () => { mounted = false; };
}, []);

  
const login = useCallback(async (credentials) => {
  setError(null);
  
  try {
    const { data } = await api.post('/auth/login', credentials);
    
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

  return (
    <AuthContext.Provider value={{ user, loading, error, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);