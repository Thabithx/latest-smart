import React, { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X, Heart, Trash2, ArrowRight, MapPin, ShoppingBag } from 'lucide-react';
import { useFavorites } from '../context/FavoritesContext';
import { useCart } from '../context/CartContext';
import { getProductFallbackImage } from '../utils/colorSwatch';

export function FavoritesDrawer() {
   const { favorites, isDrawerOpen, closeDrawer, removeFavorite, clearFavorites } = useFavorites();
   const { addToCart } = useCart();
   const dialogRef = useRef(null);
   const navigate = useNavigate();

   const validItems = favorites.filter((item) => item && item.product);

   useEffect(() => {
      const dialog = dialogRef.current;
      if (!dialog) return;

      if (isDrawerOpen && !dialog.open) {
         dialog.showModal();
      } else if (!isDrawerOpen && dialog.open) {
         dialog.close();
      }
   }, [isDrawerOpen]);

   useEffect(() => {
      const dialog = dialogRef.current;
      if (!dialog) return;

      const handleClose = () => {
         if (isDrawerOpen) closeDrawer();
      };
      dialog.addEventListener('close', handleClose);

      let pressedOutside = false;
      const isOutside = (e) => {
         const rect = dialog.getBoundingClientRect();
         return e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom;
      };
      const onPointerDown = (e) => { pressedOutside = isOutside(e); };
      const onPointerUp = (e) => {
         if (!('closedBy' in HTMLDialogElement.prototype) && pressedOutside && isOutside(e)) {
            closeDrawer();
         }
      };

      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);

      return () => {
         dialog.removeEventListener('close', handleClose);
         dialog.removeEventListener('pointerdown', onPointerDown);
         dialog.removeEventListener('pointerup', onPointerUp);
      };
   }, [isDrawerOpen, closeDrawer]);

   const goTo = (path) => {
      closeDrawer();
      navigate(path);
   };

   return (
      <dialog
         ref={dialogRef}
         closedby="any"
         aria-labelledby="favorites-drawer-title"
         className="fixed inset-y-0 right-0 left-auto m-0 h-[100dvh] w-full max-w-md bg-[#161616] text-white border-l border-white/15 p-0 shadow-2xl open:flex flex-col"
      >
         {/* Header */}
         <div className="px-5 py-4 border-b border-white/12 flex items-center justify-between bg-[#1C1C1C]">
            <div className="flex items-center gap-2.5">
               <Heart size={17} className="text-[#D71920]" fill="currentColor" />
               <h1 id="favorites-drawer-title" className="text-xs font-bold uppercase tracking-[0.16em] text-white">
                  Saved Favourites ({validItems.length})
               </h1>
            </div>
            <div className="flex items-center gap-2">
               {validItems.length > 0 && (
                  <button
                     type="button"
                     onClick={clearFavorites}
                     className="text-[10px] font-semibold uppercase tracking-wider text-white/45 hover:text-white px-2 py-1"
                  >
                     Clear
                  </button>
               )}
               <button
                  type="button"
                  onClick={closeDrawer}
                  aria-label="Close favourites"
                  className="w-9 h-9 border border-white/12 flex items-center justify-center text-white/70 hover:text-white hover:bg-[#161616] transition-colors"
               >
                  <X size={18} />
               </button>
            </div>
         </div>

         {/* Saved Showroom Pieces */}
         <div className="flex-1 overflow-y-auto divide-y divide-white/10">
            {validItems.length === 0 ? (
               <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-4">
                  <div className="w-12 h-12 border border-white/12 flex items-center justify-center text-white/35">
                     <Heart size={20} />
                  </div>
                  <div className="space-y-1.5">
                     <p className="text-sm font-semibold text-white">No saved favourites yet</p>
                     <p className="text-xs text-white/50 max-w-xs">
                        Tap the heart icon on any piece in our digital or physical showroom to save your looklist.
                     </p>
                  </div>
                  <button type="button" onClick={() => goTo('/products')} className="btn-brand">
                     Explore Collection
                  </button>
               </div>
            ) : (
               validItems.map((item) => {
                  const fallback = getProductFallbackImage(item.product);
                  const img = item.product.images?.[0] || fallback;
                  const metaParts = [
                     item.color || item.product.colors?.[0],
                     item.size || item.product.sizes?.[0]
                  ].filter(Boolean);

                  return (
                     <div
                        key={item.product._id}
                        className="p-4 flex gap-4 bg-[#161616] hover:bg-[#1A1A1A] transition-colors"
                     >
                        <Link
                           to={`/products/${item.product._id}`}
                           onClick={closeDrawer}
                           className="w-20 aspect-[3/4] bg-[#141414] border border-white/12 overflow-hidden shrink-0"
                        >
                           <img
                              src={img}
                              alt={item.product.name}
                              onError={(e) => { e.currentTarget.src = fallback; }}
                              className="w-full h-full object-cover"
                           />
                        </Link>

                        <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                           <div>
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-white/45">
                                 {item.product.category?.name || item.product.categories?.[0]?.name || 'Showroom Piece'}
                              </p>
                              <Link
                                 to={`/products/${item.product._id}`}
                                 onClick={closeDrawer}
                                 className="text-sm font-semibold text-white hover:text-white/75 line-clamp-2 mt-0.5 block"
                              >
                                 {item.product.name}
                              </Link>
                              {metaParts.length > 0 && (
                                 <p className="text-[11px] text-white/50 mt-1">
                                    {metaParts.join(' · ')}
                                 </p>
                              )}
                           </div>

                           <div className="flex items-center justify-between pt-3 gap-2">
                              <button
                                 type="button"
                                 onClick={async () => {
                                    await addToCart(
                                       item.product,
                                       1,
                                       item.size || item.product.sizes?.[0] || 'M',
                                       item.color || item.product.colors?.[0] || 'Charcoal',
                                       { openDrawer: true }
                                    );
                                    closeDrawer();
                                 }}
                                 className="px-2.5 py-1 border border-white/20 hover:bg-white hover:text-[#1C1C1C] text-[10px] font-semibold uppercase tracking-wider text-white inline-flex items-center gap-1 transition-colors"
                              >
                                 <ShoppingBag size={11} /> Add to Bag
                              </button>

                              <div className="flex items-center gap-2">
                                 <Link
                                    to={`/products/${item.product._id}`}
                                    onClick={closeDrawer}
                                    className="text-[11px] font-semibold uppercase tracking-wider text-white/75 hover:text-white inline-flex items-center gap-1"
                                 >
                                    View <ArrowRight size={11} />
                                 </Link>
                                 <button
                                    type="button"
                                    onClick={() => removeFavorite(item.product._id)}
                                    aria-label={`Remove ${item.product.name} from favourites`}
                                    className="p-1.5 text-white/40 hover:text-[#D71920] transition-colors"
                                 >
                                    <Trash2 size={14} />
                                 </button>
                              </div>
                           </div>
                        </div>
                     </div>
                  );
               })
            )}
         </div>

         {/* Showroom Visit CTA Footer */}
         {validItems.length > 0 && (
            <div className="p-4 border-t border-white/12 bg-[#1C1C1C] grid grid-cols-2 gap-2.5">
               <button
                  type="button"
                  onClick={() => goTo('/#showroom')}
                  className="btn-brand w-full px-3 text-[11px]"
               >
                  <MapPin size={14} /> Visit Showroom
               </button>
               <button
                  type="button"
                  onClick={() => goTo('/products')}
                  className="btn-brand-outline w-full px-3 text-[11px]"
               >
                  More Pieces
               </button>
            </div>
         )}
      </dialog>
   );
}
