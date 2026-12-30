import { Link } from 'react-router-dom';
import { DROP, nextStory } from '../../utils/stories';
import { advisorLink } from '../../utils/clientService';
import { handleImageError, setBackClass, toOptimizedImageSrc } from '../../utils/imageOptimizer';

/** The story behind a piece, told below the buying panel: who it is for, where its design comes from, and what each detail does */
export function PieceStory({ story, product, isTrousers }) {
   const next = nextStory(story);
   const photo = product.images?.[2] || product.images?.[0];
   return (
      <section className="lx-story" aria-labelledby="lx-story-title">
         {photo && (
            <div className="lx-story-photo">
               <img src={toOptimizedImageSrc(photo)} alt="" loading="lazy" decoding="async" className={setBackClass(photo, isTrousers)} onError={(e) => handleImageError(e)} />
            </div>
         )}
         <div className="lx-story-text">
            <p className="lx-story-tag">{story.identity}, from <Link to={DROP.path} className="lx-inline">{DROP.name}</Link></p>
            <h2 id="lx-story-title" className="lx-serif">{story.creed}</h2>
            {story.story.map((text) => <p key={text}>{text}</p>)}
            <h3 className="lx-serif">Why it is made this way</h3>
            <dl>
               {story.craft.map(([detail, reason]) => (
                  <div key={detail}>
                     <dt>{detail}</dt>
                     <dd>{reason}</dd>
                  </div>
               ))}
            </dl>
            <p className="lx-story-ways">
               <a href={advisorLink(`Hello Latest Smart, I would like to arrange a private viewing of the ${product.name}.`)} target="_blank" rel="noopener noreferrer" className="lx-link">Arrange a private viewing</a>
               <Link to={`/products/${next.id}`} className="lx-link">Next, {next.identity}</Link>
            </p>
         </div>
      </section>
   );
}
