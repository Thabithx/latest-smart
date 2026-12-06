import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';
import * as metaPixel from '../utils/metaPixel';

const CartContext = createContext();

export const useCart = () => useContext(CartContext);

const readGuestCart = () => {
   try {
      const parsed = JSON.parse(localStorage.getItem('cart') || '[]');
      return Array.isArray(parsed) ? parsed : [];
   } catch {
      return [];
   }
};

const writeGuestCart = (items) => {
   try {
      if (items && items.length > 0) localStorage.setItem('cart', JSON.stringify(items));
      else localStorage.removeItem('cart');
   } catch {
      // Safari private storage guard
   }
};

export const CartProvider = ({ children }) => {
   const [cart, setCart] = useState([]);
   const [loading, setLoading] = useState(true);
   const [isCartOpen, setIsCartOpen] = useState(false);
   const [lastAddedItem, setLastAddedItem] = useState(null);
   const { token } = useAuth();
   const debounceTimer = React.useRef(null);

   const openCart = useCallback(() => setIsCartOpen(true), []);
   const closeCart = useCallback(() => setIsCartOpen(false), []);

   const fetchCart = async () => {
      if (token) {
         try {
            const localCart = readGuestCart();

            if (localCart.length > 0) {
               for (const item of localCart) {
                  await api.post('/cart', {
                     productId: item.product._id,
                     quantity: item.quantity,
                     size: item.size,
                     color: item.color
                  });
               }
               writeGuestCart([]);
            }

            const res = await api.get('/cart');
            const items = (res.data.data.items || []).filter(item => item.product !== null);
            setCart(items);
         } catch (err) {
            console.error('Error fetching/merging cart:', err.response?.data?.message || err.message);
         } finally {
            setLoading(false);
         }
      } else {
         const localCart = readGuestCart();
         setCart(localCart);
         setLoading(false);
      }
   };

   useEffect(() => {
      setLoading(true);
      fetchCart();
   }, [token]);

   const addToCart = async (product, quantity, size, color, options = {}) => {
      const { openDrawer = false } = options;
      if (token) {
         try {
            metaPixel.addToCart(product, quantity, size, color);

            const res = await api.post('/cart', {
               productId: product._id,
               quantity,
               size,
               color
            });
            const items = (res.data.data.items || []).filter(item => item.product !== null);
            setCart(items);
            setLastAddedItem({ product, quantity, size, color, at: Date.now() });
            if (openDrawer) setIsCartOpen(true);
         } catch (err) {
            console.error('Error adding to cart:', err);
         }
      } else {
         metaPixel.addToCart(product, quantity, size, color);

         const localCart = readGuestCart().filter(item => item && item.product !== null);
         const index = localCart.findIndex(item => item.product?._id === product._id && item.size === size && item.color === color);
         if (index > -1) {
            localCart[index].quantity += quantity;
         } else {
            localCart.push({ product, quantity, size, color });
         }
         setCart([...localCart]);
         writeGuestCart(localCart);
         setLastAddedItem({ product, quantity, size, color, at: Date.now() });
         if (openDrawer) setIsCartOpen(true);
      }
   };

   const removeFromCart = async (productId, size, color) => {
      if (token) {
         try {
            const res = await api.delete(`/cart/${productId}/${size}/${color}`);
            const items = (res.data.data.items || []).filter(item => item.product !== null);
            setCart(items);
         } catch (err) {
            console.error('Error removing from cart:', err);
         }
      } else {
         const localCart = readGuestCart().filter(item => item && item.product !== null);
         const updatedCart = localCart.filter(item => !(item.product?._id === productId && item.size === size && item.color === color));
         setCart(updatedCart);
         writeGuestCart(updatedCart);
      }
   };

   const updateQuantity = async (productId, size, color, quantity) => {
      const previousCart = [...cart];
      const updatedCart = cart.map(item =>
         item.product && (item.product._id === productId && item.size === size && item.color === color)
            ? { ...item, quantity }
            : item
      );

      setCart(updatedCart);

      if (!token) {
         writeGuestCart(updatedCart);
         return;
      }

      if (debounceTimer.current) clearTimeout(debounceTimer.current);

      debounceTimer.current = setTimeout(async () => {
         try {
            const res = await api.put('/cart', {
               productId,
               size,
               color,
               quantity
            });
            const items = (res.data.data.items || []).filter(item => item.product !== null);
            setCart(items);
         } catch (err) {
            console.error('Error syncing cart quantity:', err);
            setCart(previousCart);
         }
      }, 500);
   };

   const clearCart = async () => {
      if (token) {
         try {
            const res = await api.delete('/cart');
            setCart(res.data.data.items);
         } catch (err) {
            console.error('Error clearing database cart:', err);
         }
      }
      setCart([]);
      writeGuestCart([]);
   };

   return (
      <CartContext.Provider value={{
         cart,
         loading,
         addToCart,
         removeFromCart,
         updateQuantity,
         clearCart,
         isCartOpen,
         openCart,
         closeCart,
         lastAddedItem
      }}>
         {children}
      </CartContext.Provider>
   );
};
