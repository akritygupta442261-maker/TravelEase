import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { trackUserActivity } from '../services/activityService';

const AuthContext = createContext(null);

const TOKEN_KEY = 'travelease_token';
const USER_KEY = 'travelease_user';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  const persistSession = useCallback((nextToken, nextUser) => {
    setToken(nextToken);
    setUser(nextUser);
    if (nextToken && nextUser) {
      localStorage.setItem(TOKEN_KEY, nextToken);
      localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    } else {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const activeToken = localStorage.getItem(TOKEN_KEY);
    if (!activeToken || activeToken.startsWith('demo_token_')) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      if (data?.data) {
        setUser(data.data);
        localStorage.setItem(USER_KEY, JSON.stringify(data.data));
      }
    } catch (err) {
      // Only clear the stored session when the token is rejected by the server (401/403).
      // Preserve session state if the backend/network is temporarily unreachable on reload.
      if (err?.status === 401 || err?.status === 403) {
        persistSession(null, null);
      }
    } finally {
      setLoading(false);
    }
  }, [persistSession]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    persistSession(data.data.token, data.data.user);
    return data.data.user;
  };

  const login = async (payload) => {
    const { data } = await api.post('/auth/login', payload);
    persistSession(data.data.token, data.data.user);
    return data.data.user;
  };

  const adminRegister = async (payload) => {
    const { data } = await api.post('/auth/admin/register', payload);
    persistSession(data.data.token, data.data.user);
    return data.data.user;
  };

  const adminLogin = async (payload) => {
    const { data } = await api.post('/auth/admin/login', payload);
    persistSession(data.data.token, data.data.user);
    return data.data.user;
  };

  const enterDemoSession = (role = 'user', customProfile = {}) => {
    const demoUser =
      role === 'admin'
        ? {
            id: `demo-admin-${Date.now()}`,
            name: customProfile.name || 'Arjun Malhotra',
            email: customProfile.email || 'admin@travelease.demo',
            role: 'admin',
            phone: '+91 98111 77230',
            bio: 'TravelEase Head of Curation & Operations (Demo Mode).',
            preferredCurrency: 'INR',
            isDemoSession: true,
          }
        : {
            id: `demo-user-${Date.now()}`,
            name: customProfile.name || 'Elena Vance',
            email: customProfile.email || 'elena@travelease.demo',
            role: 'user',
            phone: '+91 98201 44510',
            bio: 'Architectural photographer exploring alpine rail journeys (Demo Mode).',
            preferredCurrency: 'INR',
            isDemoSession: true,
          };
    persistSession(`demo_token_${role}`, demoUser);
    if (role !== 'admin') {
      trackUserActivity({ type: 'login', targetType: 'auth', targetName: demoUser.name, metadata: { mode: 'demo' }, user: demoUser });
    }
    return demoUser;
  };

  const logout = async () => {
    try {
      if (token && !token.startsWith('demo_token_')) await api.post('/auth/logout');
    } catch {
      // Proceed with cleanup
    }
    persistSession(null, null);
  };

  const updateProfile = async (payload) => {
    if (user?.isDemoSession) {
      const updated = { ...user, ...payload };
      persistSession(token, updated);
      return updated;
    }
    const { data } = await api.patch('/auth/me', payload);
    persistSession(token, data.data);
    return data.data;
  };

  const changePassword = async (payload) => {
    const { data } = await api.patch('/auth/password', payload);
    if (data?.data?.token) persistSession(data.data.token, user);
    return data;
  };

  const requestPasswordReset = async (email) => {
    const { data } = await api.post('/auth/forgot-password', { email });
    return data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        isAdmin: user?.role === 'admin',
        register,
        login,
        adminRegister,
        adminLogin,
        enterDemoSession,
        logout,
        updateProfile,
        changePassword,
        requestPasswordReset,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
