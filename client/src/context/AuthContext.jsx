import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
   const [user, setUser] = useState(() => {
      try {
         const savedUser = localStorage.getItem('user');
         const savedToken = localStorage.getItem('token');
         return savedUser && savedToken ? JSON.parse(savedUser) : null;
      } catch {
         localStorage.removeItem('user');
         localStorage.removeItem('token');
         return null;
      }
   });
   const [token, setToken] = useState(() => localStorage.getItem('token'));
   const [guestEmail, setGuestEmail] = useState(() => localStorage.getItem('guestEmail'));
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
                     localStorage.setItem('user', JSON.stringify(updated));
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
            guestEmail // Send local guest identification for merging
         });
         if (res.data.success) {
            const userData = {
               name: res.data.name,
               role: res.data.role,
               email: res.data.email,
               id: res.data._id,
               permissions: res.data.permissions || {}
            };
            localStorage.setItem('token', res.data.token);
            localStorage.setItem('user', JSON.stringify(userData));
            setToken(res.data.token);
            setUser(userData);
            return { success: true };
         }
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
            guestEmail // Send local guest identification for merging
         });
         if (res.data.success) {
            const userData = {
               name: res.data.name,
               role: res.data.role,
               email: res.data.email,
               id: res.data._id,
               permissions: res.data.permissions || {}
            };
            localStorage.setItem('token', res.data.token);
            localStorage.setItem('user', JSON.stringify(userData));
            setToken(res.data.token);
            setUser(userData);
            return { success: true };
         }
      } catch (err) {
         return {
            success: false,
            message: err.response?.data?.message || 'Registration failed. Please try again.'
         };
      }
   };

   const logout = () => {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setToken(null);
      setUser(null);
      // We keep guestEmail to allow them to see the Guest Profile after logout
   };

   const setGuestProfile = (email) => {
      localStorage.setItem('guestEmail', email);
      setGuestEmail(email);
   };

   const clearGuestProfile = () => {
      localStorage.removeItem('guestEmail');
      setGuestEmail(null);
   };

   const updateUser = (userData) => {
      localStorage.setItem('user', JSON.stringify(userData));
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
      <AuthContext.Provider value={{ user, token, isStaff, hasPermission, hasSensitivePermission, guestEmail, setGuestProfile, clearGuestProfile, loading, login, register, logout, updateUser }}>
         {children}
      </AuthContext.Provider>
   );
};
