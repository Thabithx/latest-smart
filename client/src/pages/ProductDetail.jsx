import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Meta from '../components/ui/Meta';
import { Plus, Minus, X, ArrowLeft, Ruler, Check, ShoppingBag, ShieldCheck, Truck } from 'lucide-react';
import { ProductCard } from '../components/ui/ProductCard';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { cn } from '../utils/cn';
import { Reviews } from '../components/Reviews';
import * as metaPixel from '../utils/metaPixel';
import { KokoWidget } from '../components/ui/KokoWidget';
import CountdownTimer from '../components/ui/CountdownTimer';
import { getColorHex, getProductFallbackImage } from '../utils/colorSwatch';

export function ProductDetail() {
   const { id } = useParams();
   const navigate = useNavigate();
   const { addToCart, openCart } = useCart();

   const [product, setProduct] = useState(null);
   const [loading, setLoading] = useState(true);
   const [selectedSize, setSelectedSize] = useState('');
   const [selectedColor, setSelectedColor] = useState('');
   const [quantity, setQuantity] = useState(1);
   const [adding, setAdding] = useState(false);
   const [added, setAdded] = useState(false);
   const [showSizeGuide, setShowSizeGuide] = useState(false);
   const [globalSettings, setGlobalSettings] = useState(null);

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
            setQuantity(1);

            if (prodData.colors?.length > 0) {
               setSelectedColor(prodData.colors[0]);
            }

            if (prodData.sizes?.length > 0) {
               const firstInStock = prodData.sizes.find((size) => {
                  const variant = prodData.variants?.find((v) => v.size === size);
                  return variant ? variant.stock > 0 : true;
               });
               setSelectedSize(firstInStock || prodData.sizes[0]);
            } else {
               setSelectedSize('One Size');
            }

            metaPixel.viewContent(prodData);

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

      api.get('/settings')
         .then((res) => setGlobalSettings(res.data.data))
         .catch(() => {});

      window.scrollTo(0, 0);
   }, [id]);

   if (loading) {
      return (
         <div className="min-h-screen bg-[#1C1C1C] text-white max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 aspect-[3/4] bg-[#161616] animate-pulse border border-white/10" />
            <div className="lg:col-span-5 space-y-4">
               <div className="h-8 w-3/4 bg-[#161616] animate-pulse" />
               <div className="h-6 w-1/3 bg-[#161616] animate-pulse" />
               <div className="h-32 w-full bg-[#161616] animate-pulse" />
            </div>
         </div>
      );
   }

   if (!product) {
      return (
         <div className="min-h-screen bg-[#1C1C1C] text-white flex flex-col items-center justify-center px-6 text-center space-y-4">
            <h1 className="text-2xl font-bold">Product not found</h1>
            <Link to="/products" className="btn-brand">Browse Catalog</Link>
         </div>
      );
   }

   const fallbackImg = getProductFallbackImage(product);
   const productImages = product.images?.length > 0 ? product.images : [fallbackImg];
   const activeVariant = product.variants?.find((v) => v.size === selectedSize);
   const variantStock = activeVariant ? activeVariant.stock : (product.stock ?? 10);
   const isOutOfStock = variantStock <= 0;
   const hasSale = product.salePrice > 0 && product.salePrice < product.price;
   const effectivePrice = hasSale ? product.salePrice : product.price;
   const canPurchase = Boolean(selectedSize) && (product.colors?.length > 0 ? Boolean(selectedColor) : true) && !isOutOfStock && !adding;

   const handleAddToCart = async () => {
      if (!canPurchase) return;
      setAdding(true);
      await addToCart(product, quantity, selectedSize, selectedColor || 'Black', { openDrawer: true });
      setAdding(false);
      setAdded(true);
      setTimeout(() => setAdded(false), 1800);
   };

   const handleBuyNow = async () => {
      if (!canPurchase) return;
      setAdding(true);
      await addToCart(product, quantity, selectedSize, selectedColor || 'Black', { openDrawer: false });
      setAdding(false);
      navigate('/checkout');
   };

   return (
      <div className="min-h-screen bg-[#1C1C1C] text-white pb-24 lg:pb-12">
         <Meta
            title={`${product.name} | Latest Smart`}
            description={product.description || `Shop ${product.name} at Latest Smart.`}
         />

         {/* Breadcrumb */}
         <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-4 flex items-center justify-between">
            <Link to="/products" className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/60 hover:text-white transition-colors">
               <ArrowLeft size={14} /> Back to Catalog
            </Link>
         </div>

         <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* LEFT: GALLERY */}
            <div className="lg:col-span-7 space-y-3">
               <div className="relative bg-[#161616] border border-white/15 overflow-hidden">
                  {hasSale && (
                     <span className="absolute top-3 left-3 z-10 px-2.5 py-1 bg-[#E53935] text-white text-[11px] font-bold uppercase tracking-wider">
                        Sale
                     </span>
                  )}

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
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                     {productImages.map((img, idx) => (
                        <button
                           type="button"
                           key={idx}
                           onClick={() => scrollToImage(idx)}
                           aria-label={`View image ${idx + 1}`}
                           className={cn(
                              "w-16 aspect-[3/4] border transition-colors shrink-0",
                              activeImageIndex === idx ? "border-[#E53935]" : "border-white/15 opacity-60 hover:opacity-100"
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

            {/* RIGHT: STICKY BOXED INFO */}
            <div className="lg:col-span-5">
               <div className="lg:sticky lg:top-24 border border-white/15 bg-[#161616] p-5 sm:p-7 space-y-6">
                  <div className="space-y-3">
                     <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E53935]">
                           {product.categories?.[0]?.name || product.category?.name || 'Collection'}
                        </span>
                        <span className={cn(
                           "text-[11px] font-bold px-2.5 py-0.5 border",
                           isOutOfStock
                              ? "bg-[#1C1C1C] text-white/50 border-white/15"
                              : variantStock <= 5
                                 ? "bg-[#E53935]/15 text-[#E53935] border-[#E53935]/50"
                                 : "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                        )}>
                           {isOutOfStock ? 'Out of Stock' : variantStock <= 5 ? `Only ${variantStock} left` : 'In Stock'}
                        </span>
                     </div>

                     <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
                        {product.name}
                     </h1>

                     <div className="flex items-baseline gap-3">
                        <span className="text-2xl font-extrabold text-white tabular-nums">
                           LKR {effectivePrice.toLocaleString()}
                        </span>
                        {hasSale && (
                           <span className="text-sm text-white/40 line-through tabular-nums">
                              LKR {product.price.toLocaleString()}
                           </span>
                        )}
                     </div>

                     <KokoWidget price={effectivePrice} />
                  </div>

                  {/* Color Selector */}
                  {product.colors?.length > 0 && (
                     <div className="space-y-2.5 pt-5 border-t border-white/10">
                        <div className="flex justify-between items-center text-xs">
                           <span className="font-bold uppercase tracking-wider text-white">Color</span>
                           <span className="text-white/60 font-medium">{selectedColor}</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                           {product.colors.map((color) => (
                              <button
                                 type="button"
                                 key={color}
                                 onClick={() => setSelectedColor(color)}
                                 aria-pressed={selectedColor === color}
                                 className={cn(
                                    "flex items-center gap-2 px-3.5 min-h-[40px] border text-xs font-semibold transition-colors",
                                    selectedColor === color
                                       ? "border-[#E53935] bg-[#1C1C1C] text-white"
                                       : "border-white/15 bg-[#1C1C1C] text-white/70 hover:border-white/40"
                                 )}
                              >
                                 <span
                                    className="w-3.5 h-3.5 border border-white/25"
                                    style={{ backgroundColor: getColorHex(color) }}
                                 />
                                 {color}
                              </button>
                           ))}
                        </div>
                     </div>
                  )}

                  {/* Size Selector */}
                  <div className="space-y-2.5 pt-5 border-t border-white/10">
                     <div className="flex justify-between items-center">
                        <span className="text-xs font-bold uppercase tracking-wider text-white">Select Size</span>
                        {product.sizeChart && (
                           <button
                              type="button"
                              onClick={() => setShowSizeGuide(true)}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/65 hover:text-white underline underline-offset-4"
                           >
                              <Ruler size={13} /> Size Guide
                           </button>
                        )}
                     </div>

                     <div className="grid grid-cols-4 gap-2">
                        {(product.sizes?.length > 0 ? product.sizes : ['One Size']).map((size) => {
                           const variant = product.variants?.find((v) => v.size === size);
                           const sizeOOS = variant && variant.stock <= 0;
                           return (
                              <button
                                 type="button"
                                 key={size}
                                 disabled={sizeOOS}
                                 onClick={() => {
                                    setSelectedSize(size);
                                    setQuantity(1);
                                 }}
                                 className={cn(
                                    "min-h-[44px] text-xs font-bold uppercase tracking-wider border transition-colors",
                                    selectedSize === size
                                       ? "bg-[#E53935] text-white border-[#E53935]"
                                       : sizeOOS
                                          ? "bg-[#1C1C1C] text-white/25 border-white/10 line-through cursor-not-allowed"
                                          : "bg-[#1C1C1C] text-white border-white/15 hover:border-white/45"
                                 )}
                              >
                                 {size}
                              </button>
                           );
                        })}
                     </div>
                  </div>

                  {/* Quantity & Conversion CTAs */}
                  <div className="space-y-4 pt-5 border-t border-white/10">
                     <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-white">Quantity</span>
                        <div className="inline-flex items-center border border-white/15 bg-[#1C1C1C]">
                           <button
                              type="button"
                              aria-label="Decrease quantity"
                              disabled={isOutOfStock || quantity <= 1}
                              onClick={() => setQuantity(Math.max(1, quantity - 1))}
                              className="w-10 h-10 flex items-center justify-center text-white/75 hover:text-white disabled:opacity-30"
                           >
                              <Minus size={14} />
                           </button>
                           <span className="w-10 text-center text-sm font-bold tabular-nums">{quantity}</span>
                           <button
                              type="button"
                              aria-label="Increase quantity"
                              disabled={isOutOfStock || quantity >= variantStock}
                              onClick={() => setQuantity(Math.min(variantStock, quantity + 1))}
                              className="w-10 h-10 flex items-center justify-center text-white/75 hover:text-white disabled:opacity-30"
                           >
                              <Plus size={14} />
                           </button>
                        </div>
                     </div>

                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                           type="button"
                           disabled={!canPurchase}
                           onClick={handleAddToCart}
                           className={cn(
                              "min-h-[50px] text-xs font-bold uppercase tracking-[0.14em] flex items-center justify-center gap-2 transition-colors border",
                              !canPurchase
                                 ? "bg-white/5 text-white/30 border-white/10 cursor-not-allowed"
                                 : added
                                    ? "bg-emerald-700 text-white border-emerald-700"
                                    : "bg-[#E53935] hover:bg-[#C62828] text-white border-[#E53935]"
                           )}
                        >
                           {adding ? 'Adding...' : isOutOfStock ? 'Out of Stock' : added ? <><Check size={16} /> Added</> : <><ShoppingBag size={16} /> Add to Bag</>}
                        </button>

                        <button
                           type="button"
                           disabled={!canPurchase}
                           onClick={handleBuyNow}
                           className={cn(
                              "min-h-[50px] text-xs font-bold uppercase tracking-[0.14em] flex items-center justify-center transition-colors border",
                              !canPurchase
                                 ? "bg-white/5 text-white/30 border-white/10 cursor-not-allowed"
                                 : "bg-white text-[#1C1C1C] hover:bg-white/90 border-white"
                           )}
                        >
                           Buy Now
                        </button>
                     </div>

                     <button
                        type="button"
                        onClick={openCart}
                        className="w-full text-center text-xs font-semibold text-white/60 hover:text-white underline underline-offset-4"
                     >
                        View Shopping Bag
                     </button>

                     {globalSettings?.timerEnabled && (
                        <CountdownTimer
                           endTime={globalSettings.timerEndTime}
                           message={globalSettings.timerMessage}
                        />
                     )}
                  </div>

                  {/* Description */}
                  <div className="pt-5 border-t border-white/10 space-y-3">
                     <h2 className="text-xs font-bold uppercase tracking-wider text-white">Product Details</h2>
                     <p className="text-sm text-white/75 leading-relaxed whitespace-pre-wrap">
                        {product.description}
                     </p>
                     {product.material && (
                        <p className="text-xs text-white/60 pt-2 border-t border-white/10">
                           <span className="font-bold text-white">Material:</span> {product.material}
                        </p>
                     )}
                     <div className="pt-3 border-t border-white/10 grid grid-cols-2 gap-3 text-xs text-white/65">
                        <div className="flex items-center gap-2">
                           <Truck size={15} className="text-[#E53935] shrink-0" />
                           <span>1–3 day delivery</span>
                        </div>
                        <div className="flex items-center gap-2">
                           <ShieldCheck size={15} className="text-[#E53935] shrink-0" />
                           <span>7-day size exchange</span>
                        </div>
                     </div>
                  </div>
               </div>
            </div>
         </div>

         {/* Reviews */}
         <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 mt-12 border-t border-white/15">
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

         {/* Recommended Products */}
         {recommendedProducts.length > 0 && (
            <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 border-t border-white/15">
               <h2 className="text-xl font-extrabold tracking-tight text-white mb-6">You May Also Like</h2>
               <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {recommendedProducts.map((p) => (
                     <ProductCard key={p._id} product={p} />
                  ))}
               </div>
            </section>
         )}

         {/* Sticky Mobile Add Bar */}
         <div className="lg:hidden fixed bottom-0 inset-x-0 z-[85] bg-[#161616] border-t border-white/15 px-4 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
               <p className="text-xs font-bold text-white truncate">{product.name}</p>
               <p className="text-sm font-extrabold text-white">LKR {effectivePrice.toLocaleString()}</p>
            </div>
            <button
               type="button"
               disabled={!canPurchase}
               onClick={handleAddToCart}
               className="px-5 min-h-[44px] bg-[#E53935] hover:bg-[#C62828] text-white text-xs font-bold uppercase tracking-wider shrink-0 disabled:opacity-40"
            >
               {isOutOfStock ? 'Sold Out' : added ? 'Added ✓' : `Add · ${selectedSize}`}
            </button>
         </div>

         {/* Size Chart Dialog (only shown when product.sizeChart exists) */}
         {product.sizeChart && (
            <dialog
               ref={sizeDialogRef}
               closedby="any"
               aria-labelledby="size-guide-title"
               onClose={() => setShowSizeGuide(false)}
               onClick={(e) => { if (e.target === sizeDialogRef.current) setShowSizeGuide(false); }}
               className="bg-[#161616] text-white border border-white/20 max-w-2xl w-[calc(100%-2rem)] m-auto p-6 rounded-none"
            >
               <div className="flex items-center justify-between border-b border-white/15 pb-4 mb-5">
                  <h1 id="size-guide-title" className="text-sm font-extrabold uppercase tracking-wider">Size Guide</h1>
                  <button
                     type="button"
                     autoFocus
                     onClick={() => setShowSizeGuide(false)}
                     aria-label="Close size guide"
                     className="w-9 h-9 flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10"
                  >
                     <X size={18} />
                  </button>
               </div>
               <img src={product.sizeChart} alt="Product size chart" className="w-full h-auto" />
            </dialog>
         )}
      </div>
   );
}
