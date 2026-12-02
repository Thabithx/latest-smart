import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export default function ScrollToTop() {
   const { pathname, hash } = useLocation();

   useEffect(() => {
      if (hash) {
         const id = hash.replace('#', '');
         const scrollToTarget = () => {
            const el = document.getElementById(id);
            if (el) {
               el.scrollIntoView({ behavior: 'smooth', block: 'start' });
               return true;
            }
            return false;
         };

         if (!scrollToTarget()) {
            const timer = setTimeout(scrollToTarget, 220);
            return () => clearTimeout(timer);
         }
         return undefined;
      }

      window.scrollTo({ top: 0, behavior: 'auto' });
      return undefined;
   }, [pathname, hash]);

   return null;
}
