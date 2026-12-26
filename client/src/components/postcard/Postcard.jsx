import { useId, useRef } from 'react';
import { toThumbnailImageSrc, handleImageError, setBackClass } from '../../utils/imageOptimizer';
import { getProductFallbackImage } from '../../utils/colorSwatch';
import { productMatchesCategory } from '../../utils/categories';
import { SCENES, messageText } from '../../utils/postcard';
import { Scene } from './Scenes';
import '../../postcard.css';

export function PiecePhoto({ product, alt = '' }) {
   const fallback = getProductFallbackImage(product);
   const src = product.images?.[0] || fallback;
   const long = productMatchesCategory(product, 'trousers') || productMatchesCategory(product, 'denims');
   return <img src={toThumbnailImageSrc(src)} alt={alt} className={setBackClass(src, long)} onError={(e) => handleImageError(e, fallback)} />;
}

function Postmark({ date }) {
   const id = useId().replace(/:/g, '');
   const [year, month, day] = date.split('-');
   return (
      <svg className="pc-postmark" viewBox="0 0 230 100" fill="none" stroke="currentColor">
         <defs><path id={id} d="M50 50 m-35 0 a35 35 0 1 1 70 0 a35 35 0 1 1 -70 0" /></defs>
         <circle cx="50" cy="50" r="46" strokeWidth="2" /><circle cx="50" cy="50" r="28" strokeWidth="1.300" />
         <text fill="currentColor" stroke="none" fontSize="10.500" letterSpacing="1.700"><textPath href={`#${id}`}>LATEST SMART · ANURADHAPURA ·</textPath></text>
         <text fill="currentColor" stroke="none" textAnchor="middle" fontSize="13" fontWeight="600"><tspan x="50" y="48">{day}.{month}</tspan><tspan x="50" y="63">{year}</tspan></text>
         {[26, 38, 50, 62, 74].map((y) => <path key={y} strokeWidth="1.800" d={`M102 ${y} q8 -7 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0`} />)}
      </svg>
   );
}

/**
 * One postcard, picture on the front and message on the back. The message writes itself whenever the back comes
 * round; `wait` is how long the ink holds off (the turn itself takes a moment).
 */
export function Postcard({ card, product, side, wait = 0, onTurn }) {
   const ref = useRef(null);
   const scene = SCENES.find((s) => s.id === card.scene);

   // The card leans towards the mouse, as if held
   const lean = (e) => {
      if (e.pointerType !== 'mouse') return;
      const box = ref.current.getBoundingClientRect();
      ref.current.style.setProperty('--ry', `${((e.clientX - box.left) / box.width - 0.5) * 12}deg`);
      ref.current.style.setProperty('--rx', `${((e.clientY - box.top) / box.height - 0.5) * -10}deg`);
   };
   const rest = () => { ['--rx', '--ry'].forEach((name) => ref.current.style.removeProperty(name)); };

   return (
      <div ref={ref} className="pc-card" data-side={side} onPointerMove={lean} onPointerLeave={rest} onClick={onTurn}>
         <div className="pc-lean">
            <div className="pc-turn">
               <div className="pc-face pc-front" aria-hidden="true">
                  <Scene id={card.scene}>
                     <g className="pc-title" data-scene={card.scene}>
                        <text x="34" y="52" className="pc-greeting">Greetings from</text>
                        <text x="30" y="106" className="pc-place">{scene.place}</text>
                     </g>
                  </Scene>
               </div>
               <div className="pc-face pc-back" aria-hidden="true">
                  <div className="pc-left">
                     <p className="pc-caption">{scene.place}, <i>{scene.line}</i></p>
                     <p className="pc-message" key={card.message} style={{ '--wait': `${wait}ms` }}>
                        {messageText(card.message).split(' ').map((word, i) => <span key={i} style={{ '--i': i }}>{word} </span>)}
                     </p>
                  </div>
                  <span className="pc-spine">Latest Smart, Anuradhapura</span>
                  <div className="pc-right">
                     <span className="pc-stamp"><span>{product ? <PiecePhoto product={product} /> : <i className="pc-crest" />}</span><b>Latest Smart</b></span>
                     <Postmark date={card.date} />
                     <p className="pc-address"><span>For you,</span><span>wherever this</span><span>finds you</span></p>
                  </div>
               </div>
            </div>
         </div>
      </div>
   );
}
