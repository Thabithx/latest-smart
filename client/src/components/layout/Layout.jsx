import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { FavoritesDrawer } from '../FavoritesDrawer';
import { CartDrawer } from '../CartDrawer';
import { MobileBottomNav } from './MobileBottomNav';

export function Layout({ children }) {
   return (
      <div className="min-h-screen flex flex-col bg-[#1C1C1C] text-white">
         <a href="#main-content" className="skip-link visually-hidden focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[200] focus:px-4 focus:py-2 focus:bg-[#D71920] focus:text-white focus:text-xs focus:font-bold">
            Skip to main content
         </a>
         <Navbar />
         <main id="main-content" className="flex-grow pb-16 md:pb-0">
            {children}
         </main>
         <Footer />
         <MobileBottomNav />
         <CartDrawer />
         <FavoritesDrawer />
      </div>
   );
}
