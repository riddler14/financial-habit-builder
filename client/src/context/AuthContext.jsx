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
  useEffect(() => {
    let mounted = true;

    const checkAuth = async () => {
      try {
        const { data } = await api.get('/auth/me');
        if (mounted) setUser(data.user);
      } catch {
        if (mounted) setUser(null);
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
        console.warn('🛡️ Privacy browser detected. Using session-only memory token.');
        setMemoryToken(data.token); // ✅ NOT localStorage - expires on tab close
      }

      setUser(data.user);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg = err.response?.data?.error || 'Login failed';
      setError(msg);
      console.error('❌ LOGIN FAILED:', msg);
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