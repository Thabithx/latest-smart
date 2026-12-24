import React, { useEffect, useRef, useState } from 'react';

const TALL = '(max-aspect-ratio: 4/5)';

/**
 * A silent film behind a section. `tall` means it also has an upright cut for phones. The still shows first;
 * the film loads once the page has settled and the section is near, and is skipped for visitors who prefer
 * less motion or are saving data.
 *
 * The file is fetched whole and played from memory because Safari refuses to stream a video from a host
 * that does not answer byte-range requests, and ours does not.
 */
export function SilkFilm({ film = 'silk', tall = false, className = '' }) {
   const boxRef = useRef(null);
   const videoRef = useRef(null);
   const [src, setSrc] = useState('');
   const [playing, setPlaying] = useState(false);

   useEffect(() => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return undefined;
      const abort = new AbortController();
      let timer;
      let objectUrl;
      const near = new IntersectionObserver(([entry]) => {
         if (!entry.isIntersecting) return;
         near.disconnect();
         const cut = tall && window.matchMedia(TALL).matches ? `${film}-tall` : film;
         fetch(`/videos/${cut}.mp4`, { signal: abort.signal })
            .then((res) => (res.ok ? res.blob() : Promise.reject(new Error('film unavailable'))))
            .then((blob) => {
               if (abort.signal.aborted) return;
               objectUrl = URL.createObjectURL(new Blob([blob], { type: 'video/mp4' }));
               setSrc(objectUrl);
            })
            .catch(() => {}); // the still stays
      }, { rootMargin: '400px 0px' });
      const start = () => { timer = setTimeout(() => boxRef.current && near.observe(boxRef.current), 600); };
      if (document.readyState === 'complete') start();
      else window.addEventListener('load', start, { once: true });
      return () => {
         abort.abort();
         clearTimeout(timer);
         near.disconnect();
         window.removeEventListener('load', start);
         if (objectUrl) URL.revokeObjectURL(objectUrl);
      };
   }, [film, tall]);

   // Only play while it can be seen
   useEffect(() => {
      const video = videoRef.current;
      if (!src || !video) return undefined;
      const watcher = new IntersectionObserver(([entry]) => {
         if (entry.isIntersecting) video.play().catch(() => {});
         else video.pause();
      });
      watcher.observe(video);
      return () => watcher.disconnect();
   }, [src]);

   return (
      <div ref={boxRef} className={`lx-silk ${className}`} aria-hidden="true">
         <picture>
            {tall && <source media={TALL} srcSet={`/images/hero/${film}-tall-poster.webp`} />}
            <img src={`/images/hero/${film}-poster.webp`} alt="" decoding="async" />
         </picture>
         {src && (
            <video ref={videoRef} src={src} muted loop playsInline preload="auto" tabIndex={-1} onPlaying={() => setPlaying(true)} className={playing ? 'is-playing' : ''} />
         )}
      </div>
   );
}
