import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('ss_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [authLoading, setAuthLoading] = useState(true);

  const persistUser = useCallback((nextUser, token) => {
    if (token) localStorage.setItem('ss_token', token);
    if (nextUser) {
      localStorage.setItem('ss_user', JSON.stringify(nextUser));
      setUser(nextUser);
    } else {
      localStorage.removeItem('ss_token');
      localStorage.removeItem('ss_user');
      setUser(null);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.get('/api/auth/me');
      persistUser(res.data.data.user);
      return res.data.data.user;
    } catch (err) {
      // Only clear session on explicit 401/403 so temporary network blips don't log out offline users abruptly.
      if (err?.response?.status === 401 || err?.response?.status === 403) {
        persistUser(null);
      }
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, [persistUser]);

  useEffect(() => {
    const hasSessionHint = localStorage.getItem('ss_token') || localStorage.getItem('ss_user');
    if (hasSessionHint) {
      refreshUser();
    } else {
      setAuthLoading(false);
    }
  }, [refreshUser]);

  const login = useCallback(
    async (credentials) => {
      const res = await api.post('/api/auth/login', credentials);
      persistUser(res.data.data.user, res.data.data.token);
      return res.data.data.user;
    },
    [persistUser]
  );

  const register = useCallback(
    async (payload) => {
      const res = await api.post('/api/auth/register', payload);
      persistUser(res.data.data.user, res.data.data.token);
      return res.data.data.user;
    },
    [persistUser]
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/api/auth/logout');
    } catch {
      // Ignore network error on logout; clear client state anyway.
    }
    persistUser(null);
  }, [persistUser]);

  const updateUser = useCallback(
    (nextUser) => {
      persistUser(nextUser);
    },
    [persistUser]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'ADMIN',
        login,
        register,
        logout,
        refreshUser,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
