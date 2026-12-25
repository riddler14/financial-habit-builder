import { createContext, useContext, useState, useEffect } from 'react';
import api from '../lib/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // client/src/context/AuthContext.jsx
useEffect(() => {
  let mounted = true; // ✅ ADD THIS LINE

  const fetchUser = async () => {
    try {
      const res = await api.get('/auth/me');
      if (mounted) setUser(res.data.user); // ✅ ONLY UPDATE IF STILL MOUNTED
    } catch {
      if (mounted) setUser(null);
    } finally {
      if (mounted) setLoading(false);
    }
  };

  fetchUser();

  return () => { mounted = false; }; // ✅ CLEANUP ON UNMOUNT
}, []);
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await api.get('/auth/me');
        setUser(res.data.user);
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, []);

 const login = async (credentials) => {
  try {
    const { data } = await api.post('/auth/login', credentials);
    
    // ✅ PRIMARY: Cookie should be set automatically by browser
    // ✅ FALLBACK: Store token if cookie wasn't accepted
    if (!document.cookie.includes('token=')) {
      console.warn('🍪 Cookie rejected by browser. Using localStorage fallback.');
      localStorage.setItem('auth_token', data.token);
    }
    
    setUser(data.user);
    navigate('/dashboard');
  } catch (error) {
    setError(error.response?.data?.error || 'Login failed');
  }
};

// ✅ UPDATE PROTECT MIDDLEWARE TO CHECK BOTH SOURCES
useEffect(() => {
  const checkAuth = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
    } catch (error) {
      // ✅ FALLBACK: Try localStorage token
      const localToken = localStorage.getItem('auth_token');
      if (localToken) {
        try {
          const { data } = await axios.get(`${import.meta.env.VITE_API_URL}/auth/me`, {
            headers: { Authorization: `Bearer ${localToken}` },
            withCredentials: true
          });
          setUser(data.user);
        } catch {
          localStorage.removeItem('auth_token');
        }
      }
    } finally {
      setLoading(false);
    }
  };
  
  checkAuth();
}, []);

 // In client/src/context/AuthContext.jsx
const logout = async () => {
  try {
    await api.post('/auth/logout'); // Clears server-side cookie
  } catch (error) {
    console.error('Logout API failed:', error);
  } finally {
    // ✅ CRITICAL: Clear ALL client-side auth state IMMEDIATELY
    setUser(null);
    localStorage.removeItem('auth_token');
    
    // ✅ Use replace to prevent back-button replay
    navigate('/login', { replace: true });
  }
};

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);