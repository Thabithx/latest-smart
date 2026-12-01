import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

const FavoritesContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useFavorites = () => useContext(FavoritesContext);

const STORAGE_KEY = 'ls_showroom_favorites';

export const FavoritesProvider = ({ children }) => {
   const [favorites, setFavorites] = useState(() => {
      try {
         const raw = localStorage.getItem(STORAGE_KEY);
         const parsed = raw ? JSON.parse(raw) : [];
         return Array.isArray(parsed) ? parsed.filter((item) => item && item.product) : [];
      } catch {
         return [];
      }
   });

   const [isDrawerOpen, setIsDrawerOpen] = useState(false);
   const [lastFavorited, setLastFavorited] = useState(null);

   useEffect(() => {
      try {
         localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
      } catch {
         // Ignore storage quota errors
      }
   }, [favorites]);

   const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
   const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

   const isFavorite = useCallback(
      (productId) => favorites.some((item) => item.product?._id === productId),
      [favorites]
   );

   const addFavorite = useCallback((product, size = '', color = '', { open = false } = {}) => {
      if (!product?._id) return;
      setFavorites((prev) => {
         const existingIdx = prev.findIndex((item) => item.product?._id === product._id);
         if (existingIdx > -1) {
            const copy = [...prev];
            copy[existingIdx] = {
               ...copy[existingIdx],
               size: size || copy[existingIdx].size,
               color: color || copy[existingIdx].color
            };
            return copy;
         }
         return [{ product, size, color, savedAt: Date.now() }, ...prev];
      });
      setLastFavorited({ product, at: Date.now() });
      if (open) setIsDrawerOpen(true);
   }, []);

   const removeFavorite = useCallback((productId) => {
      setFavorites((prev) => prev.filter((item) => item.product?._id !== productId));
   }, []);

   const toggleFavorite = useCallback((product, size = '', color = '', { openOnAdd = false } = {}) => {
      if (!product?._id) return false;
      const exists = favorites.some((item) => item.product?._id === product._id);
      if (exists) {
         removeFavorite(product._id);
         return false;
      }
      addFavorite(product, size, color, { open: openOnAdd });
      return true;
   }, [favorites, addFavorite, removeFavorite]);

   const clearFavorites = useCallback(() => {
      setFavorites([]);
   }, []);

   return (
      <FavoritesContext.Provider
         value={{
            favorites,
            isFavorite,
            addFavorite,
            removeFavorite,
            toggleFavorite,
            clearFavorites,
            isDrawerOpen,
            openDrawer,
            closeDrawer,
            lastFavorited
         }}
      >
         {children}
      </FavoritesContext.Provider>
   );
};
