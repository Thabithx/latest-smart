import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Meta from '../components/ui/Meta';
import api from '../services/api';
import { DropBanner } from '../components/story/DropBanner';
import { DROP, stories } from '../utils/stories';
import { handleImageError, setBackClass, toOptimizedImageSrc } from '../utils/imageOptimizer';
import { productMatchesCategory } from '../utils/categories';

/** The whole story of the drop, piece by piece */
export function DropPage() {
   const [products, setProducts] = useState(null);

   useEffect(() => {
      api.get('/products?limit=1000')
         .then((res) => setProducts(res.data?.data || []))
         .catch(() => setProducts([]));
   }, []);

   return (
      <div className="lx-page">
         <Meta title={DROP.name} description={`${DROP.short} The story behind the new pieces at Latest Smart.`} />
         <DropBanner as="h1" cloth />
         <div className="lx-tale-open">
            {DROP.chapters.map((chapter) => (
               <section key={chapter.title}>
                  <h2 className="lx-serif">{chapter.title}</h2>
                  {chapter.text.map((text) => <p key={text}>{text}</p>)}
               </section>
            ))}
         </div>
         <ol className="lx-tale">
            {stories.map((story) => {
               const product = products?.find((p) => p._id === story.id);
               // A piece since taken out of the shop leaves the story with it
               if (products?.length && !product) return null;
               const photo = product?.images?.[0];
               return (
                  <li key={story.id}>
                     <Link to={`/products/${story.id}`} className="lx-tale-photo" tabIndex={-1} aria-hidden="true">
                        {photo && (
                           <img src={toOptimizedImageSrc(photo)} alt="" loading="lazy" decoding="async" className={setBackClass(photo, productMatchesCategory(product, 'trousers'))} onError={(e) => handleImageError(e)} />
                        )}
                     </Link>
                     <div>
                        <h2 className="lx-serif">{story.creed}</h2>
                        <p>{story.story[0]}</p>
                        {story.man && <p>{story.man}</p>}
                        <Link to={`/products/${story.id}`} className="lx-link">{product?.name || 'See the piece'}</Link>
                     </div>
                  </li>
               );
            })}
         </ol>
         <section className="lx-drop">
            <h2 className="lx-serif">{DROP.closing.title}</h2>
            <p>{DROP.closing.text}</p>
            <Link to="/products" className="lx-link">Enter the collection</Link>
         </section>
      </div>
   );
}
