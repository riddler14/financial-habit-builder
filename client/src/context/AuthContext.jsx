import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { setMemoryToken, clearMemoryToken } from '../lib/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  // ✅ AUTH CHECK: Cookie-first, memory-token fallback
 // In AuthContext.jsx - Replace the existing useEffect
useEffect(() => {
  let mounted = true;

  const checkAuth = async () => {
    try {
      const { data } = await api.get('/auth/me');
      if (mounted) setUser(data.user);
    } catch (err) {
      // ✅ ONLY CLEAR USER IF NO MEMORY TOKEN EXISTS
      // This prevents active sessions from being killed by transient /me failures
      const hasMemoryToken = !!localStorage.getItem('_memory_token');
      const hasCookie = document.cookie.includes('token=');
      
      if (!hasMemoryToken && !hasCookie && mounted) {
        setUser(null);
      }
      // If memory token or cookie exists, KEEP user state intact
      // The interceptor will handle attaching it to future requests
    } finally {
      if (mounted) setLoading(false);
    }
  };

  checkAuth();
  return () => { mounted = false; };
}, []);

  // ✅ LOGIN: Store token in memory if cookie blocked
const login = useCallback(async (credentials) => {
  setError(null);
  try {
    const { data } = await api.post('/auth/login', credentials);

    const cookieSet = document.cookie.includes('token=');

    if (!cookieSet) {
      // ✅ DETECTED BRAVE/PRIVACY BROWSER BLOCKING
      console.warn('🛡️ Third-party cookies blocked. Using session-only auth.');
      
      // Store token in memory for THIS session only
      setMemoryToken(data.token);
      
      // Set user and navigate anyway - app works via Bearer token
      setUser(data.user);
      navigate('/dashboard', { replace: true });
      
      // ✅ SET WARNING STATE FOR UI TO DISPLAY
      setError('⚠️ Brave Shields detected. Your session will expire when you close this tab. For persistent login, please allow cookies for this site in Brave Shields settings.');
      return;
    }

    // Normal cookie-based flow
    setUser(data.user);
    navigate('/dashboard', { replace: true });
  } catch (err) {
    const msg = err.response?.data?.error || 'Login failed';
    setError(msg);
  }
}, [navigate]);

  // ✅ LOGOUT: Clear ALL auth state
  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch (err) {
      console.error('Logout API failed:', err);
    } finally {
      setUser(null);
      clearMemoryToken(); // ✅ Clear memory token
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