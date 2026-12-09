/**
 * Lightweight inertial ("liquid") page scrolling for mouse-wheel / trackpad on desktop.
 *
 * - Only runs on fine pointers (desktop) and never when the user prefers reduced motion.
 * - Touch devices keep native momentum scrolling.
 * - Nested scroll areas, open <dialog>s, locked pages, pinch-zoom and horizontal scrolling
 *   are left to the browser.
 * - Keyboard, scrollbar, anchor and programmatic scrolls cancel the glide instantly.
 *
 * Returns a cleanup function.
 */
export function initSmoothScroll({ ease = 0.115 } = {}) {
   if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {};

   const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
   const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
   if (!finePointer.matches || reducedMotion.matches) return () => {};

   const root = document.documentElement;
   const previousBehavior = root.style.scrollBehavior;
   // CSS smooth-behaviour would fight the per-frame scrollTo calls
   root.style.scrollBehavior = 'auto';

   let target = window.scrollY;
   let current = target;
   let rafId = 0;
   let lastTime = 0;
   let animating = false;

   const maxScroll = () => Math.max(0, root.scrollHeight - window.innerHeight);

   const pageIsLocked = () => {
      if (document.querySelector('dialog[open]')) return true;
      const bodyStyle = window.getComputedStyle(document.body);
      const rootStyle = window.getComputedStyle(root);
      return bodyStyle.overflowY === 'hidden' || rootStyle.overflowY === 'hidden' || bodyStyle.position === 'fixed';
   };

   const insideScrollable = (node, deltaY) => {
      let el = node instanceof Element ? node : node?.parentElement;
      while (el && el !== document.body && el !== root) {
         if (el.dataset && el.dataset.nativeScroll !== undefined) return true;
         const style = window.getComputedStyle(el);
         const canScrollY = /(auto|scroll|overlay)/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 1;
         if (canScrollY) {
            const atTop = el.scrollTop <= 0;
            const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
            if ((deltaY < 0 && !atTop) || (deltaY > 0 && !atBottom)) return true;
         }
         el = el.parentElement;
      }
      return false;
   };

   const stop = () => {
      animating = false;
      lastTime = 0;
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = 0;
   };

   const tick = (now) => {
      const dt = lastTime ? Math.min(64, now - lastTime) : 16.667;
      lastTime = now;
      // Frame-rate independent exponential easing (same feel at 60Hz and 120Hz)
      const k = 1 - Math.pow(1 - ease, dt / 16.667);
      target = Math.min(Math.max(target, 0), maxScroll());
      current += (target - current) * k;

      if (Math.abs(target - current) < 0.4) {
         current = target;
         window.scrollTo(0, current);
         stop();
         return;
      }
      window.scrollTo(0, current);
      rafId = window.requestAnimationFrame(tick);
   };

   const onWheel = (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (pageIsLocked() || insideScrollable(e.target, e.deltaY)) return;

      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 40;
      else if (e.deltaMode === 2) dy *= window.innerHeight * 0.9;

      e.preventDefault();
      if (!animating) {
         current = window.scrollY;
         target = current;
      }
      target = Math.min(Math.max(target + dy, 0), maxScroll());
      if (!animating) {
         animating = true;
         rafId = window.requestAnimationFrame(tick);
      }
   };

   const onScroll = () => {
      // Anything that moved the page other than our own glide (keys, scrollbar, anchors) wins
      if (animating && Math.abs(window.scrollY - current) > 3) {
         stop();
      }
      if (!animating) {
         current = window.scrollY;
         target = current;
      }
   };

   const onInterrupt = () => {
      if (animating) {
         stop();
         current = window.scrollY;
         target = current;
      }
   };

   window.addEventListener('wheel', onWheel, { passive: false });
   window.addEventListener('scroll', onScroll, { passive: true });
   window.addEventListener('keydown', onInterrupt, { passive: true });
   window.addEventListener('pointerdown', onInterrupt, { passive: true });

   return () => {
      stop();
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onInterrupt);
      window.removeEventListener('pointerdown', onInterrupt);
      root.style.scrollBehavior = previousBehavior;
   };
}
