import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, LayoutGrid, Heart, ShoppingBag, MapPin } from 'lucide-react';
import { useFavorites } from '../../context/FavoritesContext';
import { useCart } from '../../context/CartContext';
import { cn } from '../../utils/cn';

export function MobileBottomNav() {
   const location = useLocation();
   const { favorites, openDrawer } = useFavorites();
   const { cart, openCart } = useCart();

   const favCount = favorites.filter((item) => item && item.product).length;
   const cartCount = cart.filter((item) => item && item.product).reduce((acc, item) => acc + (item.quantity || 1), 0);

   if (location.pathname.startsWith('/products/')) {
      return null;
   }

   const isHome = location.pathname === '/' && location.hash !== '#showroom';
   const isCollection = location.pathname === '/products';
   const isShowroom = location.hash === '#showroom';

   return (
      <nav
         aria-label="Mobile quick navigation"
         className="md:hidden fixed bottom-0 inset-x-0 z-[85] bg-[#161616]/95 backdrop-blur-md border-t border-white/12 px-1 pb-[max(env(safe-area-inset-bottom),6px)] pt-1.5"
      >
         <div className="grid grid-cols-5 gap-1">
            <Link
               to="/"
               className={cn(
                  "flex flex-col items-center justify-center py-1.5 text-[10px] font-medium tracking-wider min-h-[48px]",
                  isHome ? "text-white" : "text-white/50 hover:text-white"
               )}
            >
               <Home size={17} className={isHome ? "text-[#D71920]" : ""} />
               <span className="mt-1">Home</span>
            </Link>

            <Link
               to="/products"
               className={cn(
                  "flex flex-col items-center justify-center py-1.5 text-[10px] font-medium tracking-wider min-h-[48px]",
                  isCollection ? "text-white" : "text-white/50 hover:text-white"
               )}
            >
               <LayoutGrid size={17} className={isCollection ? "text-[#D71920]" : ""} />
               <span className="mt-1">Shop</span>
            </Link>

            <button
               type="button"
               onClick={openCart}
               className="flex flex-col items-center justify-center py-1.5 text-[10px] font-medium tracking-wider min-h-[48px] text-white/50 hover:text-white relative"
            >
               <span className="relative inline-flex items-center justify-center">
                  <ShoppingBag size={17} className={cartCount > 0 ? "text-white" : ""} />
                  {cartCount > 0 && (
                     <span className="absolute -top-1.5 -right-2.5 min-w-[15px] h-[15px] px-1 bg-[#D71920] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                        {cartCount > 99 ? '99+' : cartCount}
                     </span>
                  )}
               </span>
               <span className="mt-1">Bag</span>
            </button>

            <button
               type="button"
               onClick={openDrawer}
               className="flex flex-col items-center justify-center py-1.5 text-[10px] font-medium tracking-wider min-h-[48px] text-white/50 hover:text-white relative"
            >
               <span className="relative inline-flex items-center justify-center w-6 h-5">
                  <Heart size={20} className={favCount > 0 ? "text-[#D71920]" : ""} fill={favCount > 0 ? "currentColor" : "none"} />
                  {favCount > 0 && (
                     <span className="absolute inset-0 flex items-center justify-center text-[9px] font-black leading-none text-white pb-[1px] pointer-events-none tabular-nums">
                        {favCount > 99 ? '99' : favCount}
                     </span>
                  )}
               </span>
               <span className="mt-1">Saved</span>
            </button>

            <Link
               to="/#showroom"
               className={cn(
                  "flex flex-col items-center justify-center py-1.5 text-[10px] font-medium tracking-wider min-h-[48px]",
                  isShowroom ? "text-white" : "text-white/50 hover:text-white"
               )}
            >
               <MapPin size={17} className={isShowroom ? "text-[#D71920]" : ""} />
               <span className="mt-1">Store</span>
            </Link>
         </div>
      </nav>
   );
}
