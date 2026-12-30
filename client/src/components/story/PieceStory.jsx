import { Link } from 'react-router-dom';
import { DROP, nextChapter } from '../../utils/stories';
import { advisorLink } from '../../utils/clientService';
import { handleImageError, setBackClass, toOptimizedImageSrc } from '../../utils/imageOptimizer';

/** A piece's chapter of the drop, told below the buying panel */
export function PieceStory({ chapter, product, isTrousers }) {
   const next = nextChapter(chapter);
   const photo = product.images?.[2] || product.images?.[0];
   return (
      <section className="lx-story" aria-labelledby="lx-story-title">
         {photo && (
            <div className="lx-story-photo">
               <img src={toOptimizedImageSrc(photo)} alt="" loading="lazy" decoding="async" className={setBackClass(photo, isTrousers)} onError={(e) => handleImageError(e)} />
            </div>
         )}
         <div className="lx-story-text">
            <p className="lx-story-hour"><Link to={DROP.path} className="lx-inline">{DROP.name}</Link>, chapter {chapter.numeral}. {chapter.hour}.</p>
            <h2 id="lx-story-title" className="lx-serif">{chapter.title}</h2>
            {chapter.story.map((text) => <p key={text}>{text}</p>)}
            <h3 className="lx-serif">What you will notice</h3>
            <ul>
               {chapter.notice.map((text) => <li key={text}>{text}</li>)}
            </ul>
            <p className="lx-story-ways">
               <a href={advisorLink(`Hello Latest Smart, I would like to arrange a private viewing of the ${product.name}.`)} target="_blank" rel="noopener noreferrer" className="lx-link">Arrange a private viewing</a>
               <Link to={`/products/${next.id}`} className="lx-link">Next, {next.title}</Link>
            </p>
         </div>
      </section>
   );
}
