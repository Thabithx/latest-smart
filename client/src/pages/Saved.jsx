import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ProductCard } from '../components/ui/ProductCard';
import Meta from '../components/ui/Meta';
import api from '../services/api';
import { useSavedPieces } from '../utils/savedPieces';

export function Saved() {
   const savedIds = useSavedPieces();
   const [products, setProducts] = useState(null);
   const [error, setError] = useState(false);

   const load = useCallback(() => {
      api.get('/products?limit=1000')
         .then((res) => setProducts(res.data?.data || []))
         .catch(() => setError(true));
   }, []);

   useEffect(() => { load(); }, [load]);

   // Pieces no longer sold drop out of the list
   const pieces = products ? savedIds.map((id) => products.find((p) => p._id === id)).filter(Boolean) : [];
   const waiting = savedIds.length > 0 && !products;

   return (
      <div className="lx-page pb-24">
         <Meta title="Saved pieces" description="The pieces you have saved." noindex />
         <div className="lx-saved-top">
            <h1>Saved pieces</h1>
            {pieces.length > 0 && <p aria-live="polite">{pieces.length} {pieces.length === 1 ? 'piece' : 'pieces'}</p>}
         </div>

         {waiting && error ? (
            <div className="lx-saved-empty">
               <p>Your saved pieces couldn&apos;t load. They are still saved.</p>
               <button type="button" onClick={() => { setError(false); load(); }} className="lx-inline">Try again</button>
            </div>
         ) : waiting ? (
            <div className="lx-grid" aria-busy="true">{savedIds.slice(0, 4).map((id) => <div key={id} className="lx-card-frame" />)}</div>
         ) : pieces.length > 0 ? (
            <div className="lx-grid">{pieces.map((p, i) => <ProductCard key={p._id} product={p} priority={i < 4} />)}</div>
         ) : (
            <div className="lx-saved-empty">
               <p>Nothing saved yet. Tap the bookmark on any piece to keep it here.</p>
               <Link to="/products" className="lx-inline">View the collection</Link>
            </div>
         )}
      </div>
   );
}
