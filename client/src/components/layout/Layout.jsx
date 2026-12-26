import { useEffect } from 'react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { CartDrawer } from '../CartDrawer';
import { MobileBottomNav } from './MobileBottomNav';
import { initSmoothScroll } from '../../utils/smoothScroll';
import { ScrollExtras } from '../ui/ScrollExtras';
import { StoreMusic } from '../ui/StoreMusic';

export function Layout({ children }) {
   // Inertial wheel scrolling on desktop storefront pages only (admin keeps native scrolling)
   useEffect(() => initSmoothScroll(), []);

   return (
      <div className="ls-storefront ls-wave-bg min-h-screen flex flex-col text-[var(--ls-ink)] transition-colors duration-300">
         <a href="#main-content" className="skip-link visually-hidden focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[200] focus:px-4 focus:py-2 focus:bg-[#E53935] focus:text-white focus:text-xs focus:font-bold">
            Skip to main content
         </a>
         <Navbar />
         <main id="main-content" className="flex-grow pb-4 md:pb-0">
            {children}
         </main>
         <Footer />
         <MobileBottomNav />
         <CartDrawer />
         <ScrollExtras />
         <StoreMusic />
      </div>
   );
}
