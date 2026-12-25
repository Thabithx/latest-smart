import React, { useEffect, useRef, useState } from 'react';

const TALL = '(max-aspect-ratio: 4/5)';

/** The AV1 file is smaller, but only worth it where the device has a chip that plays it without dropping frames. */
async function playsAv1(tall) {
   try {
      const video = { contentType: 'video/mp4; codecs="av01.0.09M.08"', width: tall ? 864 : 1920, height: tall ? 1440 : 1080, bitrate: 1500000, framerate: 50 };
      const info = await navigator.mediaCapabilities.decodingInfo({ type: 'file', video });
      return info.supported && info.smooth && info.powerEfficient;
   } catch {
      return false;
   }
}

/**
 * A silent film behind a section. `tall` means it also has an upright cut for phones. The still shows first;
 * the film loads once the page has settled and the section is near, and is skipped for visitors who prefer
 * less motion or are saving data. `first` is for the film at the top of the page: it starts loading at once
 * and comes in a lighter AV1 version too. `grain` lays fine film grain over it.
 *
 * `still` is for a film that begins and ends on a standstill: its last frame is held on top and melted into
 * the restart, so neither the browser's pause nor the change of compression at the join can be seen.
 *
 * The file is fetched whole and played from memory because Safari refuses to stream a video from a host
 * that does not answer byte-range requests, and ours does not.
 */
export function SilkFilm({ film = 'silk-fine', tall = false, first = false, still = false, grain = false, className = '' }) {
   const boxRef = useRef(null);
   const videoRef = useRef(null);
   const holdRef = useRef(null);
   const [src, setSrc] = useState('');
   const [playing, setPlaying] = useState(false);

   useEffect(() => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return undefined;
      const abort = new AbortController();
      let timer;
      let objectUrl;
      const load = async () => {
         const upright = tall && window.matchMedia(TALL).matches;
         const cut = upright ? `${film}-tall` : film;
         const light = first && (await playsAv1(upright)) ? '-av1' : '';
         if (abort.signal.aborted) return;
         fetch(`/videos/${cut}${light}.mp4`, { signal: abort.signal })
            .then((res) => (res.ok ? res.blob() : Promise.reject(new Error('film unavailable'))))
            .then((blob) => {
               if (abort.signal.aborted) return;
               objectUrl = URL.createObjectURL(new Blob([blob], { type: 'video/mp4' }));
               setSrc(objectUrl);
            })
            .catch(() => {}); // the still stays
      };
      const near = new IntersectionObserver(([entry]) => {
         if (!entry.isIntersecting) return;
         near.disconnect();
         load();
      }, { rootMargin: '400px 0px' });
      const start = () => { timer = setTimeout(() => boxRef.current && near.observe(boxRef.current), 600); };
      if (first) load();
      else if (document.readyState === 'complete') start();
      else window.addEventListener('load', start, { once: true });
      return () => {
         abort.abort();
         clearTimeout(timer);
         near.disconnect();
         window.removeEventListener('load', start);
         if (objectUrl) URL.revokeObjectURL(objectUrl);
      };
   }, [film, tall, first]);

   // Cover the restart with the last frame
   useEffect(() => {
      const video = videoRef.current;
      const hold = holdRef.current;
      if (!still || !src || !video || !hold) return undefined;
      const cover = () => {
         if (hold.classList.contains('is-held') || !(video.duration - video.currentTime < 0.6)) return;
         hold.width = video.videoWidth;
         hold.height = video.videoHeight;
         hold.getContext('2d').drawImage(video, 0, 0);
         hold.classList.add('is-held');
      };
      const uncover = () => {
         if (video.currentTime < video.duration / 2) hold.classList.remove('is-held');
      };
      const tick = () => { cover(); uncover(); };
      video.addEventListener('timeupdate', tick);
      video.addEventListener('seeked', uncover);
      return () => {
         video.removeEventListener('timeupdate', tick);
         video.removeEventListener('seeked', uncover);
      };
   }, [src, still]);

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
         {src && still && <canvas ref={holdRef} className="lx-silk-hold" />}
         {grain && <span className="lx-grain" />}
      </div>
   );
}
