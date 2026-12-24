import React, { useEffect, useRef, useState } from 'react';

/**
 * A slow film of cloth behind a section: silk by default, or the shop's own fabrics. The still shows first; the film loads once the page has
 * settled, and is skipped for visitors who prefer less motion or are saving data.
 */
export function SilkFilm({ film = 'silk', className = '' }) {
   const ref = useRef(null);
   const [load, setLoad] = useState(false);
   const [playing, setPlaying] = useState(false);

   useEffect(() => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return undefined;
      let timer;
      const start = () => { timer = setTimeout(() => setLoad(true), 600); };
      if (document.readyState === 'complete') start();
      else window.addEventListener('load', start, { once: true });
      return () => {
         clearTimeout(timer);
         window.removeEventListener('load', start);
      };
   }, []);

   // Only play while it can be seen
   useEffect(() => {
      const video = ref.current;
      if (!load || !video) return undefined;
      const watcher = new IntersectionObserver(([entry]) => {
         if (entry.isIntersecting) video.play().catch(() => {});
         else video.pause();
      });
      watcher.observe(video);
      return () => watcher.disconnect();
   }, [load]);

   return (
      <div className={`lx-silk ${className}`} style={{ backgroundImage: `url(/images/hero/${film}-poster.webp)` }} aria-hidden="true">
         {load && (
            <video ref={ref} src={`/videos/${film}.mp4`} muted loop playsInline preload="auto" tabIndex={-1} onPlaying={() => setPlaying(true)} className={playing ? 'is-playing' : ''} />
         )}
      </div>
   );
}
