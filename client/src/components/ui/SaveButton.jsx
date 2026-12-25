import { Bookmark } from 'lucide-react';
import { toggleSaved, useSavedPieces } from '../../utils/savedPieces';

/** The bookmark in the corner of a photo */
export function SaveButton({ product }) {
   const isSaved = useSavedPieces().includes(product._id);
   return (
      <button type="button" className="lx-save" aria-pressed={isSaved} aria-label={`Save ${product.name}`} onClick={() => toggleSaved(product._id)}>
         <Bookmark size={22} strokeWidth={1.2} fill={isSaved ? 'currentColor' : 'none'} aria-hidden="true" />
      </button>
   );
}
