import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { offSale } from '../utils/saleState';
import * as metaPixel from '../utils/metaPixel';

const CartContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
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

/** Most a shopper can hold of one product/size: the shelf stock, unless the product keeps selling when sold out. */
// eslint-disable-next-line react-refresh/only-export-components
export const maxQtyFor = (product, size) => {
   const CAP = 99;
   if (!product) return 0;
   if (product.continueSellingOutOfStock) return CAP;
   const variants = Array.isArray(product.variants) ? product.variants : [];
   if (variants.length) {
      const v = variants.find((x) => x.size === size);
      return v ? Math.max(0, Math.min(CAP, Number(v.stock) || 0)) : 0;
   }
   if (product.stock === undefined || product.stock === null) return CAP;
   return Math.max(0, Math.min(CAP, Number(product.stock) || 0));
};

/**
 * A guest bag keeps a copy of each product in the browser. Swap those copies for the live
 * products so prices, stock and availability match what the server will charge; lines whose
 * product was removed, has left sale or is now sold in the shop only drop out.
 */
async function refreshGuestLines(items) {
   if (!items.length) return items;
   try {
      // status=active makes the server read the database directly (no cached copy)
      const res = await api.get('/products?limit=1000&status=active', { skipCache: true });
      const live = new Map((res.data?.data || []).map((p) => [String(p._id), p]));
      if (live.size === 0) return items;
      return items
         .map((item) => {
            const product = live.get(String(item?.product?._id)) || null;
            // Never hold more than is left on the shelf; sold-out lines stay so the shopper sees why
            const left = product ? maxQtyFor(product, item.size) : 0;
            const quantity = left > 0 ? Math.min(item.quantity, left) : item.quantity;
            return { ...item, product, quantity };
         })
         .filter((item) => item.product && !item.product.inStoreOnly && !offSale(item.product));
   } catch {
      return items;
   }
}

// Pieces that have left sale since they were added drop out of the bag; the server would refuse them anyway
const serverLines = (res) => (res.data.data.items || []).filter((item) => item.product && !offSale(item.product));

const sameLine = (item, productId, size, color) =>
   item?.product?._id === productId && item.size === size && (item.color || '') === (color || '');

export const CartProvider = ({ children }) => {
   const [cart, setCart] = useState([]);
   const [loading, setLoading] = useState(true);
   const [isCartOpen, setIsCartOpen] = useState(false);
   const [lastAddedItem, setLastAddedItem] = useState(null);
   const { token } = useAuth();
   const debounceTimers = React.useRef(new Map());

   const openCart = useCallback(() => setIsCartOpen(true), []);
   const closeCart = useCallback(() => setIsCartOpen(false), []);

   const fetchCart = async () => {
      if (token) {
         try {
            const localCart = readGuestCart();

            if (localCart.length > 0) {
               // One bad line (e.g. a deleted product) must not block the rest from moving into the account
               for (const item of localCart) {
                  if (!item?.product?._id) continue;
                  try {
                     await api.post('/cart', {
                        productId: item.product._id,
                        quantity: item.quantity,
                        size: item.size,
                        color: item.color || ''
                     });
                  } catch {
                     // skip this line
                  }
               }
               writeGuestCart([]);
            }

            const res = await api.get('/cart');
            const items = serverLines(res);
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
         const fresh = await refreshGuestLines(localCart);
         if (fresh !== localCart) {
            // Keep anything added while the refresh was in flight
            setCart((current) => (current === localCart ? fresh : current));
            if (readGuestCart().length === localCart.length) writeGuestCart(fresh);
         }
      }
   };

   useEffect(() => {
      setLoading(true);
      fetchCart();
   }, [token]);

   const addToCart = async (product, quantity, size, color = '', options = {}) => {
      const { openDrawer = false } = options;
      const off = offSale(product);
      if (off) return { success: false, message: `${off.title}. ${off.text}` };
      if (product?.inStoreOnly) {
         return { success: false, message: 'This piece is available in our shop only.' };
      }
      const inBag = cart.find((item) => sameLine(item, product._id, size, color))?.quantity || 0;
      const room = maxQtyFor(product, size) - inBag;
      if (room <= 0) {
         if (openDrawer) setIsCartOpen(true);
         return { success: false, message: 'You already have all the available stock of this size in your bag.' };
      }
      quantity = Math.max(1, Math.min(Math.floor(Number(quantity) || 1), room));
      if (token) {
         try {
            metaPixel.addToCart(product, quantity, size, color);

            const res = await api.post('/cart', {
               productId: product._id,
               quantity,
               size,
               color
            });
            const items = serverLines(res);
            setCart(items);
            setLastAddedItem({ product, quantity, size, color, at: Date.now() });
            if (openDrawer) setIsCartOpen(true);
            return { success: true };
         } catch (err) {
            console.error('Error adding to cart:', err);
            return { success: false, message: err.response?.data?.message || 'Could not add to bag. Please try again.' };
         }
      } else {
         metaPixel.addToCart(product, quantity, size, color);

         const localCart = readGuestCart().filter(item => item && item.product !== null);
         const index = localCart.findIndex(item => sameLine(item, product._id, size, color));
         if (index > -1) {
            localCart[index].quantity += quantity;
         } else {
            localCart.push({ product, quantity, size, color });
         }
         setCart([...localCart]);
         writeGuestCart(localCart);
         setLastAddedItem({ product, quantity, size, color, at: Date.now() });
         if (openDrawer) setIsCartOpen(true);
         return { success: true };
      }
   };

   const removeFromCart = async (productId, size, color) => {
      if (token) {
         try {
            const res = await api.delete(
               `/cart/${encodeURIComponent(productId)}/${encodeURIComponent(size || '_')}/${encodeURIComponent(color || '_')}`
            );
            const items = serverLines(res);
            setCart(items);
         } catch (err) {
            console.error('Error removing from cart:', err);
         }
      } else {
         const localCart = readGuestCart().filter(item => item && item.product !== null);
         const updatedCart = localCart.filter(item => !sameLine(item, productId, size, color));
         setCart(updatedCart);
         writeGuestCart(updatedCart);
      }
   };

   const updateQuantity = async (productId, size, color, quantity) => {
      const line = cart.find((item) => sameLine(item, productId, size, color));
      if (!line) return;
      const limit = Math.max(1, maxQtyFor(line.product, size));
      const nextQty = Math.max(1, Math.min(Math.floor(Number(quantity) || 1), limit));
      if (nextQty === line.quantity) return;
      const previousCart = [...cart];
      const updatedCart = cart.map((item) => (sameLine(item, productId, size, color) ? { ...item, quantity: nextQty } : item));

      setCart(updatedCart);

      if (!token) {
         writeGuestCart(updatedCart);
         return;
      }

      // One timer per line, so changing two different items quickly saves both
      const key = `${productId}::${size}::${color || ''}`;
      const timers = debounceTimers.current;
      if (timers.has(key)) clearTimeout(timers.get(key));
      timers.set(key, setTimeout(async () => {
         timers.delete(key);
         try {
            const res = await api.put('/cart', {
               productId,
               size,
               color: color || '',
               quantity: nextQty
            });
            const items = serverLines(res);
            setCart(items);
         } catch (err) {
            console.error('Error syncing cart quantity:', err);
            setCart(previousCart);
         }
      }, 500));
   };

   const clearCart = useCallback(async () => {
      setCart([]);
      writeGuestCart([]);
      if (token) {
         try {
            await api.delete('/cart');
         } catch (err) {
            console.error('Error clearing database cart:', err);
         }
      }
   }, [token]);

   return (
      <CartContext.Provider value={{
         cart,
         loading,
         addToCart,
         removeFromCart,
         updateQuantity,
         clearCart,
         refreshCart: fetchCart,
         isCartOpen,
         openCart,
         closeCart,
         lastAddedItem
      }}>
         {children}
      </CartContext.Provider>
   );
};
