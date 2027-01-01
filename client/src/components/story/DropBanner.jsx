import { Link } from 'react-router-dom';
import { DROP } from '../../utils/stories';

/** The drop's title: its name and its one quote, on white, or on burgundy cloth with `cloth`. Photo: Pexels 26628058 (free licence, commercial use allowed). */
export function DropBanner({ as = 'h2', id, until, linked = false, cloth = false }) {
   const Title = as;
   return (
      <div className={cloth ? 'lx-banner' : 'lx-banner lx-banner-white'}>
         {cloth && (
            <picture>
               <source media="(max-width: 767px)" srcSet="/images/drop/burgundy-tall.webp" />
               <img src="/images/drop/burgundy-wide.webp" alt="" width="2880" height="640" loading="lazy" decoding="async" />
            </picture>
         )}
         <Title id={id} className="lx-serif">{DROP.name}</Title>
         <p className="lx-serif lx-banner-quote">“{DROP.quote}”</p>
         {until && <p className="lx-banner-until">Available until {until}</p>}
         {linked && <Link to={DROP.path} className="lx-link">Read the story</Link>}
      </div>
   );
}
