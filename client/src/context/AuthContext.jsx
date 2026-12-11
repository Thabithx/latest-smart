import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);

const safeGet = (key) => {
   try { return localStorage.getItem(key); } catch { return null; }
};
const safeSet = (key, val) => {
   try { localStorage.setItem(key, val); } catch { /* Safari private storage */ }
};
const safeRemove = (key) => {
   try { localStorage.removeItem(key); } catch { /* Safari private storage */ }
};

export const AuthProvider = ({ children }) => {
   const [user, setUser] = useState(() => {
      try {
         const savedUser = safeGet('user');
         const savedToken = safeGet('token');
         return savedUser && savedToken ? JSON.parse(savedUser) : null;
      } catch {
         safeRemove('user');
         safeRemove('token');
         return null;
      }
   });
   const [token, setToken] = useState(() => safeGet('token'));
   const [guestEmail, setGuestEmail] = useState(() => safeGet('guestEmail'));
   // Orders this browser placed as a guest: proof of ownership when looking them up or linking them later
   const [guestOrderIds, setGuestOrderIds] = useState(() => {
      try {
         const parsed = JSON.parse(safeGet('guestOrderIds') || '[]');
         return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
      } catch {
         return [];
      }
   });
   const loading = false;

   useEffect(() => {
      if (user?.role && user.role !== 'user' && token) {
         api.get('/enterprise/me/permissions')
            .then((res) => {
               const payload = res.data?.data || res.data;
               if (res.data?.success && payload?.permissions) {
                  setUser((prev) => {
                     if (!prev) return prev;
                     const updated = { ...prev, permissions: payload.permissions, role: payload.role || prev.role };
                     safeSet('user', JSON.stringify(updated));
                     return updated;
                  });
               }
            })
            .catch(() => {});
      }
   }, [token, user?.role]);

   const login = async (email, password) => {
      try {
         const res = await api.post('/auth/login', {
            email,
            password,
            guestEmail, // Send local guest identification for merging
            guestOrderIds
         });
         if (res.data.success) {
            const userData = {
               name: res.data.name,
               role: res.data.role,
               email: res.data.email,
               id: res.data._id,
               permissions: res.data.permissions || {}
            };
            safeSet('token', res.data.token);
            safeSet('user', JSON.stringify(userData));
            setToken(res.data.token);
            setUser(userData);
            return { success: true, user: userData };
         }
         return { success: false, message: res.data?.message || 'Login failed. Please check your credentials.' };
      } catch (err) {
         return {
            success: false,
            message: err.response?.data?.message || 'Login failed. Please check your credentials.'
         };
      }
   };

   const register = async (name, email, password) => {
      try {
         const res = await api.post('/auth/register', {
            name,
            email,
            password,
            guestEmail, // Send local guest identification for merging
            guestOrderIds
         });
         if (res.data.success) {
            const userData = {
               name: res.data.name,
               role: res.data.role,
               email: res.data.email,
               id: res.data._id,
               permissions: res.data.permissions || {}
            };
            safeSet('token', res.data.token);
            safeSet('user', JSON.stringify(userData));
            setToken(res.data.token);
            setUser(userData);
            return { success: true, user: userData };
         }
         return { success: false, message: res.data?.message || 'Registration failed. Please try again.' };
      } catch (err) {
         return {
            success: false,
            message: err.response?.data?.message || 'Registration failed. Please try again.'
         };
      }
   };

   const logout = () => {
      safeRemove('token');
      safeRemove('user');
      setToken(null);
      setUser(null);
      // We keep guestEmail to allow them to see the Guest Profile after logout
   };

   const setGuestProfile = (email, orderIdOrIds) => {
      const newIds = (Array.isArray(orderIdOrIds) ? orderIdOrIds : [orderIdOrIds]).filter(Boolean).map(String);
      const clean = String(email || '').trim().toLowerCase();
      if (clean !== String(guestEmail || '').toLowerCase()) {
         // A different email starts a fresh list so one person's orders never show under another email
         safeRemove('guestOrderIds');
         setGuestOrderIds([]);
      }
      safeSet('guestEmail', clean);
      setGuestEmail(clean);
      if (newIds.length) {
         setGuestOrderIds((prev) => {
            const base = clean !== String(guestEmail || '').toLowerCase() ? [] : prev;
            const next = [...new Set([...base, ...newIds])].slice(-50);
            safeSet('guestOrderIds', JSON.stringify(next));
            return next;
         });
      }
   };

   const clearGuestProfile = () => {
      safeRemove('guestEmail');
      safeRemove('guestOrderIds');
      setGuestEmail(null);
      setGuestOrderIds([]);
   };

   const updateUser = (userData) => {
      safeSet('user', JSON.stringify(userData));
      setUser(userData);
   };

   const isStaff = Boolean(user && user.role && user.role !== 'user');

   const hasPermission = (moduleKey, action = 'view') => {
      if (!user || !isStaff) return false;
      if (user.role === 'owner') return true;
      const perms = user.permissions || {};
      const modules = perms.modules || perms;
      if (!modules || Object.keys(modules).length === 0) {
         return user.role === 'admin';
      }
      const mod = modules[moduleKey];
      if (!mod) return false;
      if (Array.isArray(mod)) return mod.includes(action);
      return Boolean(mod[action]);
   };

   const hasSensitivePermission = (sensitiveKey) => {
      if (!user || !isStaff) return false;
      if (user.role === 'owner') return true;
      const perms = user.permissions || {};
      if (!perms.sensitive || Object.keys(perms.sensitive).length === 0) {
         return user.role === 'admin';
      }
      return Boolean(perms.sensitive?.[sensitiveKey]);
   };

   return (
      <AuthContext.Provider value={{ user, token, isStaff, hasPermission, hasSensitivePermission, guestEmail, guestOrderIds, setGuestProfile, clearGuestProfile, loading, login, register, logout, updateUser }}>
         {children}
      </AuthContext.Provider>
   );
};
