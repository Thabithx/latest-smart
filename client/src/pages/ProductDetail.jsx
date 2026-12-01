import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import Meta from '../components/ui/Meta';
import { X, ArrowLeft, Ruler, Heart, MapPin, MessageCircle } from 'lucide-react';
import { ProductCard } from '../components/ui/ProductCard';
import api from '../services/api';
import { useFavorites } from '../context/FavoritesContext';
import { cn } from '../utils/cn';
import { Reviews } from '../components/Reviews';
import { getColorHex, getProductFallbackImage } from '../utils/colorSwatch';

const DEFAULT_SIZE_CHART = [
   { size: 'S', chest: '104 cm', shoulder: '47 cm', length: '69 cm' },
   { size: 'M', chest: '110 cm', shoulder: '49 cm', length: '71 cm' },
   { size: 'L', chest: '116 cm', shoulder: '51 cm', length: '73 cm' },
   { size: 'XL', chest: '122 cm', shoulder: '53 cm', length: '75 cm' }
];

export function ProductDetail() {
   const { id } = useParams();
   const { isFavorite, toggleFavorite } = useFavorites();

   const [product, setProduct] = useState(null);
   const [loading, setLoading] = useState(true);
   const [selectedSize, setSelectedSize] = useState('');
   const [selectedColor, setSelectedColor] = useState('');
   const [showSizeGuide, setShowSizeGuide] = useState(false);

   const [activeImageIndex, setActiveImageIndex] = useState(0);
   const scrollContainerRef = useRef(null);
   const sizeDialogRef = useRef(null);
   const [recommendedProducts, setRecommendedProducts] = useState([]);

   const handleScroll = () => {
      if (scrollContainerRef.current) {
         const { scrollLeft, offsetWidth } = scrollContainerRef.current;
         if (offsetWidth > 0) {
            setActiveImageIndex(Math.round(scrollLeft / offsetWidth));
         }
      }
   };

   const scrollToImage = (idx) => {
      setActiveImageIndex(idx);
      const container = scrollContainerRef.current;
      if (!container) return;
      if (window.innerWidth < 1024) {
         container.scrollTo({ left: idx * container.offsetWidth, behavior: 'smooth' });
      }
   };

   useEffect(() => {
      const dialog = sizeDialogRef.current;
      if (!dialog) return;
      if (showSizeGuide && !dialog.open) dialog.showModal();
      else if (!showSizeGuide && dialog.open) dialog.close();
   }, [showSizeGuide]);

   useEffect(() => {
      const fetchProduct = async () => {
         try {
            setLoading(true);
            const res = await api.get(`/products/${id}`);
            const prodData = res.data.data;
            setProduct(prodData);
            setActiveImageIndex(0);

            if (prodData.colors?.length > 0) {
               setSelectedColor(prodData.colors[0]);
            }

            if (prodData.sizes?.length > 0) {
               setSelectedSize(prodData.sizes[0]);
            } else {
               setSelectedSize('One Size');
            }

            const allRes = await api.get('/products?limit=100');
            const allProds = allRes.data.data || [];
            setRecommendedProducts(allProds.filter((p) => p._id !== id).slice(0, 4));
         } catch (err) {
            console.error('Error fetching product:', err);
         } finally {
            setLoading(false);
         }
      };
      fetchProduct();
      window.scrollTo(0, 0);
   }, [id]);

   if (loading) {
      return (
         <div className="min-h-screen bg-[#1C1C1C] text-white max-w-7xl mx-auto px-4 sm:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 aspect-[3/4] bg-[#161616] border border-white/10 animate-pulse" />
            <div className="lg:col-span-5 space-y-4">
               <div className="h-8 w-3/4 bg-[#161616] animate-pulse" />
               <div className="h-32 w-full bg-[#161616] animate-pulse" />
            </div>
         </div>
      );
   }

   if (!product) {
      return (
         <div className="min-h-screen bg-[#1C1C1C] text-white flex flex-col items-center justify-center px-6 text-center space-y-4">
            <h1 className="text-2xl font-bold">Piece not found</h1>
            <Link to="/products" className="btn-brand">Browse Collection</Link>
         </div>
      );
   }

   const fallbackImg = getProductFallbackImage(product);
   const productImages = product.images?.length > 0 ? product.images : [fallbackImg];
   const favorited = isFavorite(product._id);
   const whatsappText = encodeURIComponent(
      `Hi Latest Smart Showroom! I saved "${product.name}" (${selectedColor || 'Default'}, Size ${selectedSize || 'M'}) and would like to check availability in the physical showroom.`
   );

   return (
      <div className="min-h-screen bg-[#1C1C1C] text-white pb-24 lg:pb-12">
         <Meta
            title={product.name}
            description={product.description || `Explore ${product.name} at the Latest Smart showroom.`}
         />

         <div className="px-3 sm:px-5 pt-5 pb-4">
            <Link to="/products" className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-white/55 hover:text-white transition-colors">
               <ArrowLeft size={14} /> Back to Collection
            </Link>
         </div>

         <div className="max-w-7xl mx-auto px-3 sm:px-5 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
            {/* LEFT: GALLERY */}
            <div className="lg:col-span-7 space-y-3">
               <div className="relative bg-[#161616] border border-white/12 overflow-hidden">
                  <div
                     ref={scrollContainerRef}
                     onScroll={handleScroll}
                     className="flex lg:hidden overflow-x-auto snap-x snap-mandatory no-scrollbar"
                  >
                     {productImages.map((img, index) => (
                        <div key={index} className="min-w-full snap-center aspect-[3/4] shrink-0">
                           <img
                              src={img}
                              alt={`${product.name} view ${index + 1}`}
                              onError={(e) => { e.currentTarget.src = fallbackImg; }}
                              className="w-full h-full object-cover"
                           />
                        </div>
                     ))}
                  </div>

                  <div className="hidden lg:block aspect-[3/4]">
                     <img
                        src={productImages[activeImageIndex] || productImages[0]}
                        alt={product.name}
                        onError={(e) => { e.currentTarget.src = fallbackImg; }}
                        className="w-full h-full object-cover"
                     />
                  </div>
               </div>

               {productImages.length > 1 && (
                  <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar">
                     {productImages.map((img, idx) => (
                        <button
                           type="button"
                           key={idx}
                           onClick={() => scrollToImage(idx)}
                           aria-label={`View image ${idx + 1}`}
                           className={cn(
                              "w-16 aspect-[3/4] overflow-hidden border transition-all shrink-0",
                              activeImageIndex === idx ? "border-white" : "border-white/12 opacity-60 hover:opacity-100"
                           )}
                        >
                           <img
                              src={img}
                              alt=""
                              onError={(e) => { e.currentTarget.src = fallbackImg; }}
                              className="w-full h-full object-cover"
                           />
                        </button>
                     ))}
                  </div>
               )}
            </div>

            {/* RIGHT: SHOWROOM ACTIONS (ADD TO FAVOURITE + IN-STORE TRY-ON) */}
            <div className="lg:col-span-5">
               <div className="lg:sticky lg:top-24 space-y-6">
                  <div className="space-y-2.5">
                     <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D71920]">
                        {product.categories?.[0]?.name || product.category?.name || 'Latest Smart'}
                     </span>

                     <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight">
                        {product.name}
                     </h1>

                     <p className="text-xs text-white/50">
                        Available to view & try on at our Anuradhapura flagship showroom.
                     </p>
                  </div>

                  {product.colors?.length > 0 && (
                     <div className="space-y-3 pt-5 border-t border-white/12">
                        <div className="flex justify-between items-center text-xs">
                           <span className="font-semibold uppercase tracking-wider text-white">Colorway</span>
                           <span className="text-white/55">{selectedColor}</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                           {product.colors.map((color) => (
                              <button
                                 type="button"
                                 key={color}
                                 onClick={() => setSelectedColor(color)}
                                 aria-pressed={selectedColor === color}
                                 className={cn(
                                    "flex items-center gap-2 px-3.5 min-h-[40px] border text-xs font-medium transition-colors",
                                    selectedColor === color
                                       ? "border-white bg-[#181818] text-white"
                                       : "border-white/12 bg-[#161616] text-white/65 hover:border-white/35"
                                 )}
                              >
                                 <span
                                    className="w-3 h-3 border border-white/30"
                                    style={{ backgroundColor: getColorHex(color) }}
                                 />
                                 {color}
                              </button>
                           ))}
                        </div>
                     </div>
                  )}

                  <div className="space-y-3 pt-5 border-t border-white/12">
                     <div className="flex justify-between items-center">
                        <span className="text-xs font-semibold uppercase tracking-wider text-white">Preferred Size</span>
                        <button
                           type="button"
                           onClick={() => setShowSizeGuide(true)}
                           className="inline-flex items-center gap-1.5 text-xs font-medium text-white/60 hover:text-white underline underline-offset-4"
                        >
                           <Ruler size={13} /> Size Guide
                        </button>
                     </div>

                     <div className="grid grid-cols-4 gap-2">
                        {(product.sizes?.length > 0 ? product.sizes : ['One Size']).map((size) => (
                           <button
                              type="button"
                              key={size}
                              onClick={() => setSelectedSize(size)}
                              className={cn(
                                 "min-h-[44px] text-xs font-semibold uppercase tracking-wider border transition-colors",
                                 selectedSize === size
                                    ? "bg-white text-[#1C1C1C] border-white"
                                    : "bg-[#161616] text-white/75 border-white/12 hover:border-white/40"
                              )}
                           >
                              {size}
                           </button>
                        ))}
                     </div>
                  </div>

                  <div className="space-y-3 pt-5 border-t border-white/12">
                     <button
                        type="button"
                        onClick={() => toggleFavorite(product, selectedSize, selectedColor, { openOnAdd: false })}
                        aria-pressed={favorited}
                        className={cn(
                           "w-full min-h-[50px] text-xs font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-2 transition-colors border",
                           favorited
                              ? "bg-[#D71920] text-white border-[#D71920]"
                              : "bg-white text-[#1C1C1C] hover:bg-white/90 border-white"
                        )}
                     >
                        <Heart size={16} fill={favorited ? 'currentColor' : 'none'} />
                        {favorited ? 'Added to Favourites' : 'Add to Favourite'}
                     </button>

                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <Link to="/#showroom" className="btn-brand-outline w-full px-4">
                           <MapPin size={14} /> Try in Showroom
                        </Link>
                        <a
                           href={`https://wa.me/94781423168?text=${whatsappText}`}
                           target="_blank"
                           rel="noopener noreferrer"
                           className="btn-brand-outline w-full px-4"
                        >
                           <MessageCircle size={14} /> Inquire Piece
                        </a>
                     </div>
                  </div>

                  <div className="bg-[#181818] border border-white/12 p-5 space-y-3">
                     <h2 className="text-xs font-semibold uppercase tracking-wider text-white">Details & Fabric</h2>
                     <p className="text-sm text-white/75 leading-relaxed whitespace-pre-wrap">
                        {product.description}
                     </p>
                     {product.material && (
                        <p className="text-xs text-white/55 pt-3 border-t border-white/10">
                           <span className="font-semibold text-white">Material:</span> {product.material}
                        </p>
                     )}
                  </div>
               </div>
            </div>
         </div>

         {/* Reviews */}
         <section className="max-w-7xl mx-auto px-3 sm:px-5 py-16 mt-12 border-t border-white/12">
            <Reviews
               productId={product._id}
               reviews={product.reviews || []}
               onReviewAdded={(newReview) => {
                  setProduct((prev) => ({
                     ...prev,
                     reviews: [...(prev.reviews || []), newReview],
                     numReviews: (prev.numReviews || 0) + 1,
                     rating: (((prev.rating || 0) * (prev.numReviews || 0)) + newReview.rating) / ((prev.numReviews || 0) + 1)
                  }));
               }}
               onReviewDeleted={(deletedReviewId) => {
                  setProduct((prev) => {
                     const updatedReviews = (prev.reviews || []).filter((r) => r._id !== deletedReviewId);
                     const numReviews = updatedReviews.length;
                     const rating = numReviews > 0 ? updatedReviews.reduce((acc, r) => acc + r.rating, 0) / numReviews : 0;
                     return { ...prev, reviews: updatedReviews, numReviews, rating };
                  });
               }}
            />
         </section>

         {/* Related Showroom Pieces */}
         {recommendedProducts.length > 0 && (
            <section className="w-full border-t border-white/12">
               <div className="px-3 sm:px-5 py-3 border-b border-white/12">
                  <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-white/75">More From Showroom</h2>
               </div>
               <div className="w-full grid grid-cols-2 lg:grid-cols-4 gap-0 [&>*]:border-r [&>*]:border-b [&>*]:border-white/12 max-lg:[&>*:nth-child(2n)]:border-r-0 lg:[&>*:nth-child(4n)]:border-r-0">
                  {recommendedProducts.map((p) => (
                     <ProductCard key={p._id} product={p} />
                  ))}
               </div>
            </section>
         )}

         {/* Sticky Mobile Favourite Bar */}
         <div className="lg:hidden fixed bottom-0 inset-x-0 z-[85] bg-[#161616]/95 backdrop-blur-md border-t border-white/12 px-4 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
               <p className="text-xs font-semibold text-white truncate">{product.name}</p>
               <p className="text-[11px] text-white/50">{selectedColor || 'Showroom'} · {selectedSize}</p>
            </div>
            <button
               type="button"
               onClick={() => toggleFavorite(product, selectedSize, selectedColor)}
               className={cn(
                  "px-4 min-h-[42px] text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 shrink-0 border",
                  favorited
                     ? "bg-[#D71920] border-[#D71920] text-white"
                     : "bg-white border-white text-[#1C1C1C]"
               )}
            >
               <Heart size={14} fill={favorited ? 'currentColor' : 'none'} />
               {favorited ? 'Favourited' : 'Add to Fav'}
            </button>
         </div>

         {/* Native <dialog> Size Guide Modal */}
         <dialog
            ref={sizeDialogRef}
            closedby="any"
            aria-labelledby="size-guide-title"
            onClose={() => setShowSizeGuide(false)}
            onClick={(e) => { if (e.target === sizeDialogRef.current) setShowSizeGuide(false); }}
            className="bg-[#161616] text-white border border-white/20 max-w-2xl w-[calc(100%-2rem)] m-auto p-6 shadow-2xl"
         >
            <div className="flex items-center justify-between border-b border-white/15 pb-4 mb-5">
               <h1 id="size-guide-title" className="text-base font-bold uppercase tracking-wider">Size Guide</h1>
               <button
                  type="button"
                  autoFocus
                  onClick={() => setShowSizeGuide(false)}
                  aria-label="Close size guide"
                  className="w-10 h-10 border border-white/15 flex items-center justify-center text-white/60 hover:text-white hover:bg-[#1C1C1C]"
               >
                  <X size={20} />
               </button>
            </div>

            {product.sizeChart ? (
               <img src={product.sizeChart} alt="Product size chart" className="w-full h-auto" />
            ) : (
               <div className="space-y-4">
                  <p className="text-xs text-white/65">
                     Measurements are taken flat on the garment. Choose your normal size for a contemporary structured fit.
                  </p>
                  <div className="overflow-x-auto">
                     <table className="w-full text-left text-xs border border-white/15 border-collapse">
                        <thead>
                           <tr className="border-b border-white/15 bg-[#1C1C1C] text-white/60 uppercase">
                              <th scope="col" className="py-3 px-3 border-r border-white/10">Size</th>
                              <th scope="col" className="py-3 px-3 border-r border-white/10">Chest</th>
                              <th scope="col" className="py-3 px-3 border-r border-white/10">Shoulder</th>
                              <th scope="col" className="py-3 px-3">Length</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10">
                           {DEFAULT_SIZE_CHART.map((row) => (
                              <tr key={row.size}>
                                 <th scope="row" className="py-3 px-3 font-bold text-white border-r border-white/10">{row.size}</th>
                                 <td className="py-3 px-3 text-white/75 border-r border-white/10">{row.chest}</td>
                                 <td className="py-3 px-3 text-white/75 border-r border-white/10">{row.shoulder}</td>
                                 <td className="py-3 px-3 text-white/75">{row.length}</td>
                              </tr>
                           ))}
                        </tbody>
                     </table>
                  </div>
               </div>
            )}
         </dialog>
      </div>
   );
}
