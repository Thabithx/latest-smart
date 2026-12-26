import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion as Motion, useReducedMotion } from 'framer-motion';
import Meta from '../components/ui/Meta';
import api from '../services/api';
import { Postcard } from '../components/postcard/Postcard';
import { SCENES, deal, encodeCard, messageIds, messageText, pick, sceneIds, today } from '../utils/postcard';

const TURN_MS = 750;

async function copyText(value) {
   try {
      await navigator.clipboard.writeText(value);
      return true;
   } catch {
      return false;
   }
}

/** Nothing to type: a postcard arrives already written, and the only choice is to shuffle it. */
export function PostcardSend() {
   const { id } = useParams();
   const [product, setProduct] = useState(null);
   const [status, setStatus] = useState('loading');
   const [side, setSide] = useState('picture');
   const [wait, setWait] = useState(TURN_MS);
   const [notice, setNotice] = useState('');
   const [heard, setHeard] = useState('');
   const [card, setCard] = useState(() => ({ scene: pick(sceneIds()), message: pick(messageIds()), date: today() }));
   const scenes = useRef([]);
   const messages = useRef([]);
   const still = useReducedMotion();

   useEffect(() => {
      api.get('/products?limit=1000')
         .then((res) => {
            const found = (res.data?.data || []).find((p) => p._id === id);
            setProduct(found || null);
            setStatus(found ? 'ready' : 'gone');
         })
         .catch(() => setStatus('error'));
   }, [id]);

   const turn = () => {
      setWait(TURN_MS);
      setSide(side === 'picture' ? 'message' : 'picture');
   };
   const shuffleMessage = () => {
      const message = deal(messages.current, messageIds(), card.message);
      setWait(side === 'message' ? 0 : TURN_MS);
      setSide('message');
      setCard({ ...card, message });
      setNotice('');
      setHeard(messageText(message));
   };
   const shufflePicture = () => {
      const scene = deal(scenes.current, sceneIds(), card.scene);
      setSide('picture');
      setCard({ ...card, scene });
      setNotice('');
      setHeard(`Picture: ${SCENES.find((s) => s.id === scene).place}`);
   };

   const url = `${window.location.origin}/postcard#${encodeCard({ ...card, piece: id })}`;
   const message = 'A postcard for you.';
   const copy = async () => setNotice(await copyText(url) ? 'Link copied. Paste it anywhere.' : 'Your browser blocked copying. Use WhatsApp instead.');
   const share = () => navigator.share({ text: message, url }).catch(() => { /* closed the share sheet */ });

   if (status !== 'ready') {
      return (
         <div className="lx-page">
            <Meta title="Send a postcard" noindex />
            <div className="lx-saved-empty" aria-busy={status === 'loading'}>
               {status !== 'loading' && <p>{status === 'gone' ? 'This piece is no longer in the collection.' : 'This page couldn’t load. Check your connection and try again.'}</p>}
               {status !== 'loading' && <Link to="/products" className="lx-inline">View the collection</Link>}
            </div>
         </div>
      );
   }

   return (
      <div className="lx-page pc-send">
         <Meta title={`Send ${product.name} on a postcard`} description="A vintage postcard, already written, with a piece from the collection on its stamp." noindex />

         <section className="pc-stage" data-scene={card.scene} aria-label="Your postcard">
            <div className="pc-deck">
               <AnimatePresence initial={false}>
                  <Motion.div
                     key={card.scene}
                     className="pc-dealt"
                     initial={still ? { opacity: 0 } : { x: '30%', y: '-18%', rotate: 13, scale: 1.08, opacity: 0 }}
                     animate={{ x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }}
                     exit={still ? { opacity: 0 } : { x: '-75%', y: '10%', rotate: -18, opacity: 0 }}
                     transition={{ duration: still ? 0 : 0.7, ease: [0.22, 1, 0.36, 1] }}
                  >
                     <Postcard card={card} product={product} side={side} wait={wait} onTurn={turn} />
                  </Motion.div>
               </AnimatePresence>
            </div>
            <button type="button" className="pc-flip" onClick={turn}>{side === 'picture' ? 'Turn it over' : 'See the picture'}</button>
         </section>

         <div className="pc-panel">
            <h1 className="lx-serif">Send a postcard</h1>
            <p>It is already written, with the <Link to={`/products/${product._id}`} className="lx-inline">{product.name}</Link> on its stamp. Shuffle until it sounds like you, then send it.</p>
            <div className="pc-shuffles">
               <button type="button" onClick={shuffleMessage}>Shuffle the message</button>
               <button type="button" onClick={shufflePicture}>Shuffle the picture</button>
            </div>
            <p className="visually-hidden" role="status">{heard}</p>
            <a href={`https://wa.me/?text=${encodeURIComponent(`${message}\n${url}`)}`} target="_blank" rel="noopener noreferrer" className="pc-main">Send on WhatsApp</a>
            <div className="pc-ways">
               <button type="button" onClick={copy}>Copy link</button>
               {typeof navigator.share === 'function' && <button type="button" onClick={share}>Other apps</button>}
               <a href={url} target="_blank" rel="noopener noreferrer">See what they will see</a>
            </div>
            <p role="status">{notice}</p>
         </div>
      </div>
   );
}
