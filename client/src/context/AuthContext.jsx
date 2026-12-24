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
    const res = await api.post('/auth/login', credentials);
    setUser(res.data.user);
    return res.data;
  };

  const logout = async () => {
    await api.post('/auth/logout');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);