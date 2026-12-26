import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Meta from '../components/ui/Meta';
import api from '../services/api';
import { StoreMusic } from '../components/ui/StoreMusic';
import { PiecePhoto, Postcard } from '../components/postcard/Postcard';
import { SCENES, decodeCard, messageText } from '../utils/postcard';

const ROUTE = 'M-60 400 C60 250 170 440 300 300 S520 170 680 210';

/** What a friend sees: a mail plane crosses the room and leaves a postcard, which they turn over. */
export function PostcardOpen() {
   const { hash } = useLocation();
   return <Delivered key={hash} card={decodeCard(hash)} />;
}

function Delivered({ card }) {
   const [side, setSide] = useState('picture');
   const [read, setRead] = useState(false);
   const [product, setProduct] = useState(null);
   const piece = card?.piece;

   useEffect(() => {
      if (!piece) return;
      api.get('/products?limit=1000')
         .then((res) => setProduct((res.data?.data || []).find((p) => p._id === piece) || null))
         .catch(() => { /* the postcard still arrives, without the piece */ });
   }, [piece]);

   if (!card) {
      return (
         <main className="ls-storefront pc-room" data-scene="como">
            <Meta title="A postcard" noindex />
            <div className="pc-lost">
               <h1 className="lx-serif">This postcard got lost in the post</h1>
               <p>Part of the link is missing. Ask your friend to send it again.</p>
               <Link to="/products" className="lx-link">View the collection</Link>
            </div>
         </main>
      );
   }

   const turn = () => {
      setSide(side === 'picture' ? 'message' : 'picture');
      setRead(true);
   };

   return (
      <main className="ls-storefront pc-room" data-scene={card.scene} data-read={read || undefined}>
         <Meta title="A postcard for you" noindex />
         <h1 className="visually-hidden">A postcard for you from {SCENES.find((s) => s.id === card.scene).place}</h1>
         <svg className="pc-route" viewBox="0 0 600 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <g fill="none" stroke="currentColor" opacity=".13">{[90, 170, 250, 330].map((r) => <ellipse key={r} cx="300" cy="300" rx={r * 1.5} ry={r} />)}<path d="M-100 300 H700 M300 -100 V700" /></g>
            <mask id="pc-flown"><path className="pc-flown" d={ROUTE} pathLength="1" fill="none" stroke="#fff" strokeWidth="12" /></mask>
            <path d={ROUTE} fill="none" stroke="currentColor" strokeWidth="1.600" strokeDasharray="5 6" mask="url(#pc-flown)" opacity=".7" />
            <g className="pc-plane" fill="currentColor">
               <path d="M20 0 Q18 -3.500 10 -3.500 L-14 -1.800 Q-18 0 -14 1.800 L10 3.500 Q18 3.500 20 0Z M8 -3 L4 -24 Q0 -26 -2 -23 L0 -3Z M8 3 L4 24 Q0 26 -2 23 L0 3Z M-12 -1 L-15 -9 H-18 L-17 0 L-18 9 H-15 L-12 1Z" />
               <path d="M20.500 -7 V7" stroke="currentColor" strokeWidth="1.200" />
               <animateMotion dur="2.6s" fill="freeze" rotate="auto" calcMode="linear" path={ROUTE} />
            </g>
         </svg>

         <div className="pc-desk">
            <div className="pc-arrive"><Postcard card={card} product={product} side={side} wait={900} onTurn={turn} /></div>
            <button type="button" className="pc-flip" onClick={turn}>{side === 'picture' ? 'Turn it over' : 'See the picture'}</button>
            {read && (
               <div className="pc-after">
                  <p className="visually-hidden" role="status">{messageText(card.message)}</p>
                  {product && (
                     <Link to={`/products/${product._id}`} className="pc-piece">
                        <span className="lx-card-frame"><PiecePhoto product={product} alt="" /></span>
                        <span><b>{product.name}</b><u>View the piece</u></span>
                     </Link>
                  )}
                  <Link to={product ? `/postcard/${product._id}` : '/products'} className="lx-link">{product ? 'Send one back' : 'View the collection'}</Link>
                  <Link to="/" className="pc-home">Latest Smart</Link>
               </div>
            )}
         </div>
         <StoreMusic note />
      </main>
   );
}
