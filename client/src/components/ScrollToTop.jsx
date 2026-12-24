import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export default function ScrollToTop() {
   const { pathname, hash } = useLocation();

   useEffect(() => {
      if (hash) {
         const id = hash.replace('#', '');
         const align = () => document.getElementById(id)?.scrollIntoView({ behavior: 'auto', block: 'start' });
         align();

         // Products load after the page opens and push sections down, so stay on the target
         // for a few seconds, or until the visitor moves the page themselves
         const observer = new ResizeObserver(align);
         observer.observe(document.body);
         const release = () => observer.disconnect();
         const timer = setTimeout(release, 4000);
         const inputs = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
         inputs.forEach((name) => window.addEventListener(name, release, { passive: true }));
         return () => {
            clearTimeout(timer);
            release();
            inputs.forEach((name) => window.removeEventListener(name, release));
         };
      }

      window.scrollTo({ top: 0, behavior: 'auto' });
      return undefined;
   }, [pathname, hash]);

   return null;
}
