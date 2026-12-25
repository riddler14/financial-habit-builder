import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../lib/api';
import axios from 'axios';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  // ✅ SINGLE AUTH CHECK ON MOUNT
  useEffect(() => {
    let mounted = true;

    const checkAuth = async () => {
      try {
        const { data } = await api.get('/auth/me');
        if (mounted) setUser(data.user);
      } catch (err) {
        // Fallback to localStorage token
        const localToken = localStorage.getItem('auth_token');
        if (localToken && mounted) {
          try {
            const { data } = await axios.get(
              `${import.meta.env.VITE_API_URL}/auth/me`,
              {
                headers: { Authorization: `Bearer ${localToken}` },
                withCredentials: true,
              }
            );
            setUser(data.user);
          } catch {
            localStorage.removeItem('auth_token');
          }
        }
        if (mounted) setUser(null);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    checkAuth();
    return () => { mounted = false; };
  }, []);

  // ✅ LOGIN WITH FULL ERROR HANDLING
  const login = useCallback(async (credentials) => {
    setError(null);
    try {
      const { data } = await api.post('/auth/login', credentials);

      // Cookie fallback
      if (!document.cookie.includes('token=')) {
        console.warn('🍪 Cookie rejected. Using localStorage fallback.');
        localStorage.setItem('auth_token', data.token);
      }

      setUser(data.user);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg = err.response?.data?.error || 'Login failed';
      setError(msg);
      console.error('❌ LOGIN FAILED:', msg);
    }
  }, [navigate]);

  // ✅ LOGOUT WITH STATE CLEANUP
  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch (err) {
      console.error('Logout API failed:', err);
    } finally {
      setUser(null);
      localStorage.removeItem('auth_token');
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