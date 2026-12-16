import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, Truck } from 'lucide-react';
import { useCart, maxQtyFor } from '../context/CartContext';
import StockNote from './ui/StockNote';
import { useTheme } from '../context/ThemeContext';
import { getProductFallbackImage } from '../utils/colorSwatch';
import { toThumbnailImageSrc, handleImageError } from '../utils/imageOptimizer';
import api from '../services/api';
import * as metaPixel from '../utils/metaPixel';
import { useShippingRules, computeShipping, SHIPPING_LABEL, SHIPPING_ETA } from '../utils/shipping';

export function CartDrawer() {
   const { cart, isCartOpen, closeCart, updateQuantity, removeFromCart, addToCart } = useCart();
   const { isWhiteMode } = useTheme();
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
   const itemCount = validItems.reduce((acc, item) => acc + item.quantity, 0);

   const subtotal = validItems.reduce((acc, item) => {
      const price = item.product?.salePrice > 0 ? item.product.salePrice : item.product?.price || 0;
      return acc + price * item.quantity;
   }, 0);

   const shippingRules = useShippingRules();
   const { fee: shippingPrice, freeFrom: freeShippingThreshold } = computeShipping(shippingRules, '', subtotal);
   const remainingForFree = Math.max(0, freeShippingThreshold - subtotal);
   const shippingProgress = Math.min(100, (subtotal / freeShippingThreshold) * 100);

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
         className="fixed inset-y-0 right-0 left-auto m-0 h-[100dvh] max-h-none w-full max-w-md bg-[#161616] text-white border-l border-white/20 p-0 shadow-2xl open:flex flex-col"
      >
         {/* Header */}
         <div className="px-5 py-4 border-b border-white/15 flex items-center justify-between bg-[#1C1C1C]">
            <div className="flex items-center gap-2.5">
               <ShoppingBag size={18} className="text-[#D71920]" />
               <h1 id="cart-drawer-title" className="text-sm font-bold uppercase tracking-[0.14em] text-white">
                  Your Bag ({itemCount})
               </h1>
            </div>
            <button
               type="button"
               onClick={closeCart}
               aria-label="Close shopping bag"
               className="w-10 h-10 border border-white/15 flex items-center justify-center text-white/70 hover:text-white hover:bg-[#161616] transition-colors"
            >
               <X size={20} />
            </button>
         </div>

         {/* Free Shipping Bar */}
         {validItems.length > 0 && (
            <div className="px-5 py-3 bg-[#1C1C1C] border-b border-white/15 space-y-2">
               <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-white/80 font-medium">
                     <Truck size={14} className="text-[#D71920]" />
                     {remainingForFree === 0
                        ? 'Complimentary islandwide delivery unlocked'
                        : `Add LKR ${remainingForFree.toLocaleString()} for free delivery`}
                  </span>
                  <span className="text-[11px] font-bold text-white/50">{Math.round(shippingProgress)}%</span>
               </div>
               <div className="h-1.5 w-full bg-white/10 overflow-hidden">
                  <div
                     className="h-full bg-[#D71920] transition-all duration-300"
                     style={{ width: `${shippingProgress}%` }}
                  />
               </div>
            </div>
         )}

         {/* Items */}
         <div className="flex-1 overflow-y-auto px-5 py-5">
            {validItems.length === 0 ? (
               <div className="h-full flex flex-col items-center justify-center text-center py-16 space-y-5">
                  <div className="w-16 h-16 bg-[#1C1C1C] border border-white/15 flex items-center justify-center text-white/30">
                     <ShoppingBag size={28} />
                  </div>
                  <div className="space-y-1.5">
                     <p className="text-base font-bold text-white">Your bag is empty</p>
                     <p className="text-xs text-white/55 max-w-xs">Explore our latest men's essentials and add pieces you love.</p>
                  </div>
                  <button
                     type="button"
                     onClick={() => goTo('/products')}
                     className="btn-brand"
                  >
                     Shop Collection
                  </button>
               </div>
            ) : (
               <div className="space-y-3">
                  <div className="flex items-center justify-between pb-1">
                     <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#D71920]">
                        In Your Bag ({itemCount})
                     </span>
                     <span className="text-[10px] uppercase tracking-[0.14em] text-white/50">
                        Ready for Checkout
                     </span>
                  </div>

                  {validItems.map((item, idx) => {
                     const unitPrice = item.product?.salePrice > 0 ? item.product.salePrice : item.product?.price || 0;
                     const imgSrc = toThumbnailImageSrc(item.product?.images?.[0] || getProductFallbackImage(item.product));
                     return (
                        <div
                           key={`${item.product?._id}-${item.size}-${item.color}-${idx}`}
                           className={`p-3.5 flex gap-4 border border-l-4 border-l-[#D71920] ${
                              isWhiteMode
                                 ? 'bg-white border-black/20 shadow-[0_8px_22px_-12px_rgba(0,0,0,0.22)]'
                                 : 'bg-[#222222] border-white/25 shadow-[0_10px_28px_-14px_rgba(0,0,0,0.65)]'
                           }`}
                        >
                           <Link
                              to={`/products/${item.product?._id}`}
                              onClick={closeCart}
                              className="w-20 aspect-[3/4] overflow-hidden bg-[#1C1C1C] border border-white/15 shrink-0"
                           >
                              <img
                                 src={imgSrc}
                                 alt={item.product?.name}
                                 onError={(e) => handleImageError(e, getProductFallbackImage(item.product))}
                                 className="w-full h-full object-contain object-center"
                              />
                           </Link>

                           <div className="flex-1 min-w-0 flex flex-col justify-between">
                              <div className="flex justify-between gap-2 items-start">
                                 <div className="min-w-0">
                                    <span className="ls-keep-white inline-block bg-[#D71920] text-white px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] mb-1">
                                       Added
                                    </span>
                                    <Link
                                       to={`/products/${item.product?._id}`}
                                       onClick={closeCart}
                                       className="text-sm font-bold text-white hover:underline line-clamp-1 block"
                                    >
                                       {item.product?.name}
                                    </Link>
                                    <p className="text-xs text-white/65 mt-0.5 font-medium">
                                       Size {item.size}{item.color ? ` · ${item.color}` : ''}
                                    </p>
                                 </div>
                                 <button
                                    type="button"
                                    aria-label={`Remove ${item.product?.name}`}
                                    onClick={() => removeFromCart(item.product?._id, item.size, item.color)}
                                    className="p-1.5 text-white/45 hover:text-[#D71920] transition-colors shrink-0"
                                 >
                                    <Trash2 size={15} />
                                 </button>
                              </div>

                              <div className="flex items-center justify-between mt-3">
                                 <div className="inline-flex items-center border border-white/20 bg-[#1C1C1C]">
                                    <button
                                       type="button"
                                       aria-label="Decrease quantity"
                                       onClick={() => updateQuantity(item.product?._id, item.size, item.color, Math.max(1, item.quantity - 1))}
                                       className="w-8 h-8 flex items-center justify-center text-white/75 hover:text-white border-r border-white/15"
                                    >
                                       <Minus size={12} />
                                    </button>
                                    <span className="px-3 text-xs font-bold tabular-nums">{item.quantity}</span>
                                    <button
                                       type="button"
                                       aria-label="Increase quantity"
                                       disabled={item.quantity >= maxQtyFor(item.product, item.size)}
                                       onClick={() => updateQuantity(item.product?._id, item.size, item.color, item.quantity + 1)}
                                       className="w-8 h-8 flex items-center justify-center text-white/75 hover:text-white border-l border-white/15 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:text-white/75"
                                    >
                                       <Plus size={12} />
                                    </button>
                                 </div>
                                 <StockNote item={item} />
                                 <p className="text-sm font-bold text-white tabular-nums">
                                    LKR {(unitPrice * item.quantity).toLocaleString()}
                                 </p>
                              </div>
                           </div>
                        </div>
                     );
                  })}
               </div>
            )}

            {validItems.length > 0 && upsellItems.length > 0 && (
               <div className="mt-10 pt-7 border-t border-white/15 space-y-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/50">
                     Complete Your Look
                  </p>
                  <div className="space-y-2.5">
                     {upsellItems.map((up) => {
                        const upPrice = up.salePrice > 0 ? up.salePrice : up.price || 0;
                        const upSize = up.sizes?.find((s) => {
                           const v = up.variants?.find((item) => item.size === s);
                           return v ? v.stock > 0 : true;
                        }) || up.sizes?.[0] || 'One Size';
                        return (
                           <div
                              key={`up-${up._id}`}
                              className={`flex items-center gap-3 p-2.5 border transition-colors ${
                                 isWhiteMode
                                    ? 'bg-[#F7F7F7] border-black/10'
                                    : 'bg-[#181818] border-white/10'
                              }`}
                           >
                              <Link to={`/products/${up._id}`} onClick={closeCart} className="w-11 aspect-[3/4] shrink-0 overflow-hidden bg-[#1C1C1C] border border-white/10">
                                 <img src={toThumbnailImageSrc(up.images?.[0] || getProductFallbackImage(up))} alt={up.name} loading="lazy" decoding="async" onError={(e) => handleImageError(e, getProductFallbackImage(up))} className="w-full h-full object-contain object-center" />
                              </Link>
                              <div className="flex-1 min-w-0">
                                 <Link to={`/products/${up._id}`} onClick={closeCart} className="text-xs font-semibold text-white/85 truncate block hover:text-[#D71920]">
                                    {up.name}
                                 </Link>
                                 <p className="text-[11px] text-white/55 tabular-nums">LKR {upPrice.toLocaleString()}</p>
                              </div>
                              <button
                                 type="button"
                                 onClick={() => addToCart(up, 1, upSize, up.colors?.[0] || '')}
                                 className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider border border-white/15 bg-white/5 hover:bg-[#D71920] hover:border-[#D71920] text-white transition-colors shrink-0"
                              >
                                 + Add
                              </button>
                           </div>
                        );
                     })}
                  </div>
               </div>
            )}
         </div>

         {/* Footer */}
         {validItems.length > 0 && (
            <div className="p-5 border-t border-white/15 bg-[#1C1C1C] space-y-4">
               <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-white/60">
                     <span>Subtotal</span>
                     <span className="text-white font-semibold">LKR {subtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-start text-white/60">
                     <span className="flex flex-col">
                        <span>{SHIPPING_LABEL}</span>
                        <span className="text-[10px] text-white/40">{SHIPPING_ETA}</span>
                     </span>
                     <span className={shippingPrice === 0 ? 'text-emerald-400 font-bold' : 'text-white font-semibold'}>
                        {shippingPrice === 0 ? 'FREE' : `LKR ${shippingPrice.toLocaleString()}`}
                     </span>
                  </div>
                  <div className="flex justify-between text-base font-extrabold text-white pt-2 border-t border-white/15">
                     <span>Total</span>
                     <span>LKR {(subtotal + shippingPrice).toLocaleString()}</span>
                  </div>
               </div>

               <div className="grid grid-cols-2 gap-3">
                  <button
                     type="button"
                     onClick={() => goTo('/cart')}
                     className="btn-brand-outline py-3 text-[11px]"
                  >
                     View Bag
                  </button>
                  <button
                     type="button"
                     onClick={() => {
                        metaPixel.initiateCheckout(validItems, subtotal);
                        goTo('/checkout');
                     }}
                     className="btn-brand py-3 text-[11px]"
                  >
                     Checkout <ArrowRight size={14} />
                  </button>
               </div>
            </div>
         )}
      </dialog>
   );
}
