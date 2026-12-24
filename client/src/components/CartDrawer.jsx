import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X, Plus, Minus } from 'lucide-react';
import { useCart, maxQtyFor } from '../context/CartContext';
import StockNote from './ui/StockNote';
import { productStage } from '../utils/productStage';
import { getProductFallbackImage } from '../utils/colorSwatch';
import { toThumbnailImageSrc, handleImageError } from '../utils/imageOptimizer';
import api from '../services/api';
import * as metaPixel from '../utils/metaPixel';
import { useShippingRules, computeShipping, SHIPPING_LABEL, SHIPPING_ETA } from '../utils/shipping';

export function CartDrawer() {
   const { cart, isCartOpen, closeCart, updateQuantity, removeFromCart } = useCart();
   const [catalog, setCatalog] = useState([]);
   const dialogRef = useRef(null);
   const navigate = useNavigate();

   useEffect(() => {
      if (!isCartOpen || catalog.length > 0) return;
      api.get('/products?limit=1000')
         .then((res) => setCatalog(res.data?.data || []))
         .catch(() => {});
   }, [isCartOpen, catalog.length]);

   const upsellItems = useMemo(
      () => metaPixel.rankRecommendedProducts(catalog.filter((p) => !p?.inStoreOnly), { cartItems: cart, limit: 2 }),
      [catalog, cart]
   );

   const validItems = cart.filter((item) => item && item.product);

   const subtotal = validItems.reduce((acc, item) => {
      const price = item.product?.salePrice > 0 ? item.product.salePrice : item.product?.price || 0;
      return acc + price * item.quantity;
   }, 0);

   const shippingRules = useShippingRules();
   const { fee: shippingPrice, freeFrom: freeShippingThreshold } = computeShipping(shippingRules, '', subtotal);
   const remainingForFree = Math.max(0, freeShippingThreshold - subtotal);

   useEffect(() => {
      const dialog = dialogRef.current;
      if (!dialog) return;

      try {
         if (isCartOpen && !dialog.open) {
            if (typeof dialog.showModal === 'function') dialog.showModal();
            else dialog.setAttribute('open', '');
         } else if (!isCartOpen && dialog.open) {
            if (typeof dialog.close === 'function') dialog.close();
            else dialog.removeAttribute('open');
         }
      } catch {
         if (isCartOpen) dialog.setAttribute('open', '');
         else dialog.removeAttribute('open');
      }
   }, [isCartOpen]);

   useEffect(() => {
      const dialog = dialogRef.current;
      if (!dialog) return;

      const handleClose = () => {
         if (isCartOpen) closeCart();
      };
      dialog.addEventListener('close', handleClose);

      let pressedOutside = false;
      const isOutside = (e) => {
         const rect = dialog.getBoundingClientRect();
         return e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom;
      };
      const onPointerDown = (e) => { pressedOutside = isOutside(e); };
      const onPointerUp = (e) => {
         if (pressedOutside && isOutside(e)) {
            closeCart();
         }
      };

      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);

      return () => {
         dialog.removeEventListener('close', handleClose);
         dialog.removeEventListener('pointerdown', onPointerDown);
         dialog.removeEventListener('pointerup', onPointerUp);
      };
   }, [isCartOpen, closeCart]);

   const goTo = (path) => {
      closeCart();
      navigate(path);
   };

   return (
      <dialog
         ref={dialogRef}
         aria-labelledby="cart-drawer-title"
         className="lx-bag fixed inset-y-0 right-0 left-auto m-0 h-[100dvh] max-h-none w-full max-w-[480px] p-0 open:flex flex-col"
      >
         <div className="lx-bag-top">
            <h1 id="cart-drawer-title" className="lx-serif">Your selection</h1>
            <button type="button" onClick={closeCart} aria-label="Close shopping bag"><X size={24} strokeWidth={1.2} /></button>
         </div>

         {/* Items */}
         <div className="flex-1 overflow-y-auto px-5 py-5">
            {validItems.length === 0 ? (
               <div className="lx-bag-empty">
                  <p className="lx-serif">Nothing chosen yet</p>
                  <button type="button" onClick={() => goTo('/products')} className="lx-link">View the collection</button>
               </div>
            ) : (
               <ul>
                  {validItems.map((item, idx) => {
                     const unitPrice = item.product?.salePrice > 0 ? item.product.salePrice : item.product?.price || 0;
                     const fallback = getProductFallbackImage(item.product);
                     const maxQty = maxQtyFor(item.product, item.size);
                     return (
                        <li key={`${item.product?._id}-${item.size}-${item.color}-${idx}`} className="lx-bag-item">
                           <Link to={`/products/${item.product?._id}`} onClick={closeCart} className="lx-lit lx-bag-photo" style={productStage(item.product)}>
                              <img src={toThumbnailImageSrc(item.product?.images?.[0] || fallback)} alt="" onError={(e) => handleImageError(e, fallback)} />
                           </Link>
                           <div className="lx-bag-copy">
                              <Link to={`/products/${item.product?._id}`} onClick={closeCart} className="lx-serif">{item.product?.name}</Link>
                              <p>Size {item.size}{item.color ? `, ${item.color}` : ''}</p>
                              <p>LKR {(unitPrice * item.quantity).toLocaleString()}</p>
                              <StockNote item={item} />
                              <div className="lx-bag-actions">
                                 {(maxQty > 1 || item.quantity > 1) && (
                                    <span className="lx-bag-qty">
                                       <button type="button" aria-label="Decrease quantity" disabled={item.quantity <= 1} onClick={() => updateQuantity(item.product?._id, item.size, item.color, Math.max(1, item.quantity - 1))}><Minus size={13} strokeWidth={1.4} /></button>
                                       <span>{item.quantity}</span>
                                       <button type="button" aria-label="Increase quantity" disabled={item.quantity >= maxQty} onClick={() => updateQuantity(item.product?._id, item.size, item.color, item.quantity + 1)}><Plus size={13} strokeWidth={1.4} /></button>
                                    </span>
                                 )}
                                 <button type="button" aria-label={`Remove ${item.product?.name}`} onClick={() => removeFromCart(item.product?._id, item.size, item.color)} className="lx-inline">Remove</button>
                              </div>
                           </div>
                        </li>
                     );
                  })}
               </ul>
            )}

            {validItems.length > 0 && upsellItems.length > 0 && (
               <div className="lx-bag-more">
                  <h2 className="lx-serif">Worn well with</h2>
                  <div>
                     {upsellItems.map((up) => {
                        const fallback = getProductFallbackImage(up);
                        return (
                           <Link key={up._id} to={`/products/${up._id}`} onClick={closeCart}>
                              <span className="lx-lit lx-bag-photo" style={productStage(up)}>
                                 <img src={toThumbnailImageSrc(up.images?.[0] || fallback)} alt="" loading="lazy" decoding="async" onError={(e) => handleImageError(e, fallback)} />
                              </span>
                              <span>{up.name}</span>
                              <span>LKR {(up.salePrice > 0 ? up.salePrice : up.price || 0).toLocaleString()}</span>
                           </Link>
                        );
                     })}
                  </div>
               </div>
            )}
         </div>

         {/* Footer */}
         {validItems.length > 0 && (
            <div className="lx-bag-end">
               <p><span>{SHIPPING_LABEL}, {SHIPPING_ETA}</span><span>{shippingPrice === 0 ? 'Complimentary' : `LKR ${shippingPrice.toLocaleString()}`}</span></p>
               {remainingForFree > 0 && <p><span>Complimentary delivery with LKR {remainingForFree.toLocaleString()} more</span></p>}
               <p className="lx-bag-total"><span>Total</span><span>LKR {(subtotal + shippingPrice).toLocaleString()}</span></p>
               <button
                  type="button"
                  onClick={() => {
                     metaPixel.initiateCheckout(validItems, subtotal);
                     goTo('/checkout');
                  }}
                  className="btn-brand w-full min-h-[54px]"
               >
                  Continue to checkout
               </button>
               <button type="button" onClick={() => goTo('/cart')} className="lx-inline">View bag</button>
            </div>
         )}
      </dialog>
   );
}
