import { Link } from 'react-router-dom';
import { DROP } from '../../utils/stories';

/** The home page's way into the story of the drop */
export function DropStory() {
   return (
      <section className="lx-drop" aria-labelledby="lx-drop-title">
         <h2 id="lx-drop-title" className="lx-serif">{DROP.name}</h2>
         <p className="lx-serif lx-drop-line">{DROP.line}</p>
         <p>{DROP.short}</p>
         <Link to={DROP.path} className="lx-link">Read the story</Link>
      </section>
   );
}
