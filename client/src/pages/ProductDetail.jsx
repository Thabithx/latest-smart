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
import { InStoreOnlyPanel, SHOP_MAP_URL } from '../components/ui/InStoreOnlyPanel';
import CountdownTimer from '../components/ui/CountdownTimer';
import { getColorHex, getProductFallbackImage } from '../utils/colorSwatch';
import { toOptimizedImageSrc, toThumbnailImageSrc, handleImageError } from '../utils/imageOptimizer';
import { SizeChartDiagram } from '../components/ui/SizeChartDiagram';
import { getSizeChartDiagramType } from '../utils/sizeChartHelper';
import { productOffer, validGtin } from '../utils/productSchema';
import { RefundBanner } from '../components/ui/RefundBanner';
import { displayCategoryName } from '../utils/categories';

const DEFAULT_SIZE_CHART = {
   columns: ['Chest', 'Shoulder', 'Length'],
   rows: [
      { size: 'S', values: ['104 cm', '47 cm', '69 cm'] },
      { size: 'M', values: ['110 cm', '49 cm', '71 cm'] },
      { size: 'L', values: ['116 cm', '51 cm', '73 cm'] },
      { size: 'XL', values: ['122 cm', '53 cm', '75 cm'] }
   ]
};

const DEFAULT_PANTS_CHART = {
   columns: ['Waist', 'Length', 'Opening'],
   rows: [
      { size: 'S', values: ['76 cm', '100 cm', '36 cm'] },
      { size: 'M', values: ['81 cm', '102 cm', '38 cm'] },
      { size: 'L', values: ['86 cm', '104 cm', '40 cm'] },
      { size: 'XL', values: ['91 cm', '106 cm', '42 cm'] }
   ]
};

export function ProductDetail() {
   const { id } = useParams();
   const navigate = useNavigate();
   const { addToCart } = useCart();

   const [product, setProduct] = useState(null);
   const [loading, setLoading] = useState(true);
   const [selectedSize, setSelectedSize] = useState('');
   const [selectedColor, setSelectedColor] = useState('');
   const [quantity, setQuantity] = useState(1);
   const [cartNotice, setCartNotice] = useState('');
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
      try {
         if (showSizeGuide && !dialog.open) {
            if (typeof dialog.showModal === 'function') dialog.showModal();
            else dialog.setAttribute('open', '');
         } else if (!showSizeGuide && dialog.open) {
            if (typeof dialog.close === 'function') dialog.close();
            else dialog.removeAttribute('open');
         }
      } catch {
         if (showSizeGuide) dialog.setAttribute('open', '');
         else dialog.removeAttribute('open');
      }
   }, [showSizeGuide]);

   useEffect(() => {
      const fetchProduct = async () => {
         try {
            setLoading(true);
            const res = await api.get(`/products/${id}`);
            const prodData = res.data.data;
            // Older products may only list their sizes on the stock rows
            if (!prodData.sizes?.length && prodData.variants?.length) {
               prodData.sizes = [...new Set(prodData.variants.map((v) => v.size).filter(Boolean))];
            }
            setProduct(prodData);
            setActiveImageIndex(0);
            setQuantity(1);
            setCartNotice('');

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

            const allRes = await api.get('/products?limit=1000');
            const allProds = allRes.data.data || [];
            const catHint = prodData.category?.name || prodData.productType || '';
            const rankedLocal = metaPixel.rankRecommendedProducts(allProds, {
               excludeIds: [id],
               categoryHint: catHint,
               limit: 4
            });
            setRecommendedProducts(rankedLocal);

            api.get(`/analytics/recommendations?visitorId=${encodeURIComponent(metaPixel.getVisitorId())}&excludeId=${encodeURIComponent(id)}&categories=${encodeURIComponent(catHint)}&limit=4`)
               .then((recRes) => {
                  const serverRecs = recRes.data?.data;
                  if (Array.isArray(serverRecs) && serverRecs.length > 0) {
                     setRecommendedProducts(serverRecs);
                  }
               })
               .catch(() => {});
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
         <div className="min-h-screen bg-[#1C1C1C] text-white max-w-7xl mx-auto px-4 sm:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 aspect-[3/4] bg-[#161616] border border-white/10 animate-pulse" />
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

   const activeVariant = product.variants?.find((v) => v.size === selectedSize);
   const variantStock = activeVariant ? activeVariant.stock : (product.stock ?? 0);
   const hasAvailableSize = product.sizes?.length > 0
      ? product.sizes.some((size) => {
         const v = product.variants?.find((item) => item.size === size);
         return v ? v.stock > 0 : true;
      })
      : variantStock > 0;

   const sellsPastZero = Boolean(product.continueSellingOutOfStock);
   const isOutOfStock = !sellsPastZero && (!hasAvailableSize || variantStock <= 0);
   const maxSelectableQty = sellsPastZero ? 99 : Math.max(1, Number(variantStock) || 1);
   const hasSale = product.salePrice > 0 && product.salePrice < product.price;
   const effectivePrice = hasSale ? product.salePrice : product.price;
   const discountPct = hasSale ? Math.round(((product.price - product.salePrice) / product.price) * 100) : 0;
   const fallbackImg = getProductFallbackImage(product);
   const rawImages = product.images?.length > 0 ? product.images : [fallbackImg];
   const productImages = rawImages.map((src) => toOptimizedImageSrc(src));
   const inStoreOnly = Boolean(product.inStoreOnly);
   const fallbackChart = getSizeChartDiagramType(product) === 'pants' ? DEFAULT_PANTS_CHART : DEFAULT_SIZE_CHART;
   const canPurchase = !inStoreOnly && !isOutOfStock && (!product.sizes?.length || Boolean(selectedSize));

   const handleAddToCart = async () => {
      if (!canPurchase) return;
      setAdding(true);
      try {
         const result = await addToCart(product, quantity, selectedSize, selectedColor || '', { openDrawer: true });
         if (result && result.success === false) {
            setCartNotice(result.message);
            return;
         }
         setCartNotice('');
         setAdded(true);
         setTimeout(() => setAdded(false), 2400);
      } finally {
         setAdding(false);
      }
   };

   const handleBuyNow = async () => {
      if (!canPurchase) return;
      setAdding(true);
      try {
         const result = await addToCart(product, quantity, selectedSize, selectedColor || '', { openDrawer: false });
         // Already holding all the stock still goes to checkout, where those items are waiting
         if (result && result.success === false && !/already have/i.test(result.message || '')) {
            setCartNotice(result.message);
            return;
         }
         navigate('/checkout');
      } finally {
         setAdding(false);
      }
   };

   return (
      <div className="min-h-screen bg-[#1C1C1C] text-white pb-28 lg:pb-12">
         <Meta
            title={product.name}
            description={product.description || `Buy ${product.name} at Latest Smart. Make it yours.`}
            image={productImages[0] || '/og-logo.jpg'}
            type="product"
            jsonLd={{
               '@context': 'https://schema.org',
               '@type': 'Product',
               name: product.name,
               image: productImages,
               description: product.description,
               brand: { '@type': 'Brand', name: 'Latest Smart' },
               sku: product.sku || undefined,
               gtin: validGtin(product.barcode),
               url: `https://latestsmartclothing.com/products/${product._id}`,
               offers: productOffer({
                  url: `https://latestsmartclothing.com/products/${product._id}`,
                  price: effectivePrice,
                  inStock: !isOutOfStock,
                  inStoreOnly
               })
            }}
         />

         <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-10 pt-4 space-y-6">
            {!inStoreOnly && <RefundBanner />}
            <div>
               <Link to="/products" className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/60 hover:text-white transition-colors">
                  <ArrowLeft size={14} /> Back to Shop
               </Link>
            </div>

            <div className="ls-glass-section rounded-none p-3 sm:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10">
            {/* LEFT: GALLERY */}
            <div className="lg:col-span-7 space-y-3">
               <div className="relative bg-[#161616] border border-white/12 overflow-hidden rounded-none">
                  <div
                     ref={scrollContainerRef}
                     onScroll={handleScroll}
                     className="flex lg:hidden overflow-x-auto snap-x snap-mandatory no-scrollbar"
                  >
                     {productImages.map((img, index) => (
                        <div key={index} className="w-full min-w-full snap-center aspect-[4/5] shrink-0 overflow-hidden bg-[#161616]">
                           <img
                              src={img}
                              alt={`${product.name} view ${index + 1}`}
                              loading={index === 0 ? 'eager' : 'lazy'}
                              fetchPriority={index === 0 ? 'high' : 'low'}
                              decoding="async"
                              sizes="(max-width: 1024px) 100vw, 58vw"
                              onError={(e) => handleImageError(e, fallbackImg)}
                              className="block w-full h-full object-cover object-center"
                           />
                        </div>
                     ))}
                  </div>

                  {productImages.length > 1 && (
                     <div data-on-photo="true" className="lg:hidden ls-keep-dark ls-keep-white absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 px-3 py-1.5 bg-[#141414]/80 border border-white/15 backdrop-blur-sm">
                        <div className="flex items-center gap-1.5">
                           {productImages.map((_, dotIdx) => (
                              <button
                                 key={dotIdx}
                                 type="button"
                                 aria-label={`Show image ${dotIdx + 1}`}
                                 onClick={() => scrollToImage(dotIdx)}
                                 className={cn(
                                    "h-1.5 rounded-full transition-all",
                                    activeImageIndex === dotIdx ? "w-5 bg-[#E53935]" : "w-1.5 bg-white/45"
                                 )}
                              />
                           ))}
                        </div>
                        <span className="text-[10px] font-semibold text-white/85 tabular-nums pl-1 border-l border-white/15">
                           {activeImageIndex + 1}/{productImages.length}
                        </span>
                     </div>
                  )}

                  <div className="hidden lg:block aspect-[4/5]">
                     <img
                        src={productImages[activeImageIndex] || productImages[0]}
                        alt={product.name}
                        fetchPriority="high"
                        decoding="async"
                        onError={(e) => handleImageError(e, fallbackImg)}
                        className="w-full h-full object-cover object-center"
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
                              activeImageIndex === idx ? "border-[#D71920]" : "border-white/12 opacity-60 hover:opacity-100"
                           )}
                        >
                           <img
                              src={toThumbnailImageSrc(img)}
                              alt=""
                              loading="lazy"
                              decoding="async"
                              onError={(e) => handleImageError(e, fallbackImg)}
                              className="w-full h-full object-cover object-center"
                           />
                        </button>
                     ))}
                  </div>
               )}
            </div>

            {/* RIGHT: PURCHASE WORKBENCH */}
            <div className="lg:col-span-5">
               <div className="lg:sticky lg:top-24 space-y-6">
                  <div className="space-y-3">
                     <div className="flex items-center justify-between gap-3">
                        <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D71920]">
                           {displayCategoryName(product.categories?.[0]?.name || product.category?.name, 'Latest Smart')}
                        </span>
                        <div className="flex items-center gap-2">
                           <span
                              className={cn(
                                 "text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 border",
                                 isOutOfStock
                                    ? "bg-[#161616] text-white/45 border-white/15"
                                    : variantStock <= 4
                                       ? "bg-[#D71920]/15 text-[#D71920] border-[#D71920]"
                                       : "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                              )}
                           >
                              {inStoreOnly ? 'In Shop' : isOutOfStock ? 'Out of Stock' : variantStock <= 4 ? `Only ${variantStock} Left` : 'In Stock'}
                           </span>
                        </div>
                     </div>

                     <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight">
                        {product.name}
                     </h1>

                     {!inStoreOnly && (
                     <div className="space-y-2.5 pt-1">
                        <div className="flex items-baseline gap-3 flex-wrap">
                           <span className="text-2xl sm:text-3xl font-black text-white tabular-nums">
                              LKR {effectivePrice.toLocaleString()}
                           </span>
                           {hasSale && (
                              <>
                                 <span className="text-base text-white/40 line-through tabular-nums">
                                    LKR {product.price.toLocaleString()}
                                 </span>
                                 <span className="px-2 py-0.5 bg-[#D71920] text-white text-[10px] font-bold uppercase tracking-wider">
                                    Save {discountPct}%
                                 </span>
                              </>
                           )}
                        </div>
                        <KokoWidget price={effectivePrice} />
                     </div>
                     )}
                  </div>

                  {product.colors?.length > 0 && (
                     <div className="space-y-3 pt-5 border-t border-white/15">
                        <div className="flex justify-between items-center text-xs">
                           <span className="font-bold uppercase tracking-wider text-white">Color</span>
                           <span className="font-medium text-white/65">{selectedColor}</span>
                        </div>
                        <div className="flex flex-wrap gap-2.5">
                           {product.colors.map((color, colorIdx) => {
                              const active = selectedColor === color;
                              return (
                                 <button
                                    type="button"
                                    key={color}
                                    onClick={() => {
                                       setSelectedColor(color);
                                       const targetIdx = colorIdx * 3;
                                       if (targetIdx < productImages.length) {
                                          scrollToImage(targetIdx);
                                       }
                                    }}
                                    aria-pressed={active}
                                    className={cn(
                                       "flex items-center gap-2.5 px-4 min-h-[48px] border text-xs font-semibold transition-all rounded-none",
                                       active
                                          ? "border-[#E53935] bg-[#161616] text-white ring-1 ring-[#E53935]"
                                          : "border-white/15 bg-[#161616] text-white/75 hover:border-white/40"
                                    )}
                                 >
                                    <span
                                       className="w-4 h-4 rounded-none border border-black/25 shrink-0"
                                       style={{ backgroundColor: getColorHex(color) }}
                                    />
                                    <span>{color}</span>
                                 </button>
                              );
                           })}
                        </div>
                     </div>
                  )}

                  <div className="space-y-3 pt-5 border-t border-white/15">
                     <div className="flex justify-between items-center gap-3">
                        <span className="text-xs font-bold uppercase tracking-wider text-white">Select Size</span>
                        <button
                           type="button"
                           onClick={() => setShowSizeGuide(true)}
                           className="group inline-flex items-center gap-2 px-3.5 py-1.5 border border-[#D71920]/45 bg-[#D71920]/10 hover:bg-[#D71920] hover:border-[#D71920] text-white text-[11px] font-bold uppercase tracking-[0.14em] shadow-sm transition-all duration-200 cursor-pointer"
                        >
                           <Ruler size={13} className="text-[#D71920] group-hover:text-white transition-colors" />
                           <span>Size Guide</span>
                           <span className="text-[9px] font-semibold opacity-75 border-l border-current/25 pl-1.5">
                              {product.sizeChartData?.unit || 'Fit'}
                           </span>
                        </button>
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
                                    "min-h-[46px] text-xs font-bold uppercase tracking-wider border transition-colors",
                                    selectedSize === size
                                       ? "bg-[#D71920] text-white border-[#D71920]"
                                       : sizeOOS
                                          ? "bg-white/5 text-white/25 border-white/10 line-through cursor-not-allowed"
                                          : "bg-[#161616] text-white border-white/20 hover:border-white/50"
                                 )}
                              >
                                 {size}
                              </button>
                           );
                        })}
                     </div>
                  </div>

                  {inStoreOnly ? (
                     <div className="pt-5 border-t border-white/15">
                        <InStoreOnlyPanel productName={product.name} size={selectedSize} color={selectedColor} />
                     </div>
                  ) : (
                  <div className="space-y-4 pt-5 border-t border-white/15">
                     <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-white">Quantity</span>
                        <div className="inline-flex items-center border border-white/20 bg-[#161616]">
                           <button
                              type="button"
                              aria-label="Decrease quantity"
                              disabled={isOutOfStock || quantity <= 1}
                              onClick={() => setQuantity(Math.max(1, quantity - 1))}
                              className="w-11 h-11 flex items-center justify-center text-white/75 hover:text-white border-r border-white/15 disabled:opacity-30"
                           >
                              <Minus size={14} />
                           </button>
                           <span className="w-10 text-center text-sm font-bold tabular-nums">{quantity}</span>
                           <button
                              type="button"
                              aria-label="Increase quantity"
                              disabled={isOutOfStock || quantity >= maxSelectableQty}
                              onClick={() => setQuantity(Math.min(maxSelectableQty, quantity + 1))}
                              className="w-11 h-11 flex items-center justify-center text-white/75 hover:text-white border-l border-white/15 disabled:opacity-30"
                           >
                              <Plus size={14} />
                           </button>
                        </div>
                     </div>

                     {cartNotice && (
                        <p role="alert" className="text-xs font-medium text-[#FF6B6B]">{cartNotice}</p>
                     )}

                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                           type="button"
                           disabled={!canPurchase}
                           onClick={handleAddToCart}
                           className={cn(
                              "min-h-[52px] text-xs font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-2 transition-colors border",
                              !canPurchase
                                 ? "bg-white/5 text-white/30 border-white/10 cursor-not-allowed"
                                 : added
                                    ? "bg-emerald-600 text-white border-emerald-600"
                                    : "bg-[#D71920] hover:bg-[#B8141A] text-white border-[#D71920]"
                           )}
                        >
                           {adding ? 'Adding...' : isOutOfStock ? 'Out of Stock' : added ? <><Check size={16} /> Added to Bag</> : <><ShoppingBag size={16} /> Add to Bag</>}
                        </button>

                        <button
                           type="button"
                           disabled={!canPurchase}
                           onClick={handleBuyNow}
                           className={cn(
                              "min-h-[52px] text-xs font-bold uppercase tracking-[0.16em] flex items-center justify-center transition-colors border",
                              !canPurchase
                                 ? "bg-white/5 text-white/30 border-white/10 cursor-not-allowed"
                                 : "bg-white text-[#1C1C1C] hover:bg-white/90 border-white"
                           )}
                        >
                           Buy Now
                        </button>
                     </div>

                     {globalSettings?.timerEnabled && (
                        <CountdownTimer
                           endTime={globalSettings.timerEndTime}
                           message={globalSettings.timerMessage}
                        />
                     )}
                  </div>
                  )}

                  <div className="bg-[#161616] border border-white/15 p-5 space-y-4">
                     <h2 className="text-xs font-bold uppercase tracking-wider text-white">Details & Craft</h2>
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
                           <Truck size={15} className="text-[#D71920] shrink-0" />
                           <span>1-3 day delivery</span>
                        </div>
                        <div className="flex items-center gap-2">
                           <ShieldCheck size={15} className="text-[#D71920] shrink-0" />
                           <span>7-day size exchange</span>
                        </div>
                     </div>
                  </div>
               </div>
            </div>
         </div>

         {/* Reviews */}
         <section className="ls-glass-section rounded-none p-5 sm:p-8 lg:p-10">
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
            <section className="ls-glass-section rounded-none overflow-hidden">
               <div className="px-4 sm:px-6 py-3.5 border-b border-white/12">
                  <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-white/75">Complete the Look</h2>
               </div>
               <div className="w-full grid grid-cols-2 lg:grid-cols-4 gap-0 [&>*]:border-r [&>*]:border-b [&>*]:border-white/12 max-lg:[&>*:nth-child(2n)]:border-r-0 lg:[&>*:nth-child(4n)]:border-r-0">
                  {recommendedProducts.map((p) => (
                     <ProductCard key={p._id} product={p} />
                  ))}
               </div>
            </section>
         )}
         </div>

         {/* Sticky Mobile Buy CTA Bar */}
         <div className="lg:hidden fixed bottom-0 inset-x-0 z-[85] bg-[#161616]/95 backdrop-blur-md border-t border-white/15 px-4 py-3 flex items-center justify-between gap-2.5">
            <div className="min-w-0">
               <p className="text-xs font-bold text-white truncate">{product.name}</p>
               <p className="text-sm font-extrabold text-white">{inStoreOnly ? 'Available in our shop' : `LKR ${effectivePrice.toLocaleString()}`}</p>
            </div>
            {inStoreOnly ? (
               <a
                  href={SHOP_MAP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 px-4 min-h-[42px] bg-[#D71920] text-white text-[11px] font-bold uppercase tracking-wider flex items-center"
               >
                  Available in Shop
               </a>
            ) : (
            <div className="flex items-center gap-2 shrink-0">
               <button
                  type="button"
                  disabled={!canPurchase}
                  onClick={handleAddToCart}
                  className={cn(
                     "px-3.5 min-h-[42px] border text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5",
                     !canPurchase
                        ? "bg-white/5 text-white/30 border-white/10"
                        : added
                           ? "bg-emerald-600 border-emerald-600 text-white"
                           : "bg-[#1C1C1C] border-white/25 text-white"
                  )}
               >
                  <ShoppingBag size={13} />
                  {added ? 'Added' : 'Bag'}
               </button>
               <button
                  type="button"
                  disabled={!canPurchase}
                  onClick={handleBuyNow}
                  className="px-4 min-h-[42px] bg-[#D71920] text-white text-[11px] font-bold uppercase tracking-wider"
               >
                  {isOutOfStock ? 'Sold Out' : 'Buy Now'}
               </button>
            </div>
            )}
         </div>

         {/* Native <dialog> Size Guide Modal */}
         <dialog
            ref={sizeDialogRef}
            aria-labelledby="size-guide-title"
            onClose={() => setShowSizeGuide(false)}
            onClick={(e) => { if (e.target === sizeDialogRef.current) setShowSizeGuide(false); }}
            className="bg-[#161616] text-white border border-white/20 max-w-2xl w-[calc(100%-2rem)] m-auto p-6 shadow-2xl"
         >
            <div className="flex items-center justify-between border-b border-white/15 pb-4 mb-5">
               <div className="flex items-center gap-2.5">
                  <Ruler size={16} className="text-[#D71920]" />
                  <h1 id="size-guide-title" className="text-base font-bold uppercase tracking-wider">Size Guide</h1>
                  {product.sizeChartData?.unit && (
                     <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider border border-white/20 text-white/75">
                        {product.sizeChartData.unit}
                     </span>
                  )}
               </div>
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

            {product.sizeChartData?.rows?.length > 0 && product.sizeChartData?.columns?.length > 0 ? (
               <div className="space-y-4">
                  <p className="text-xs text-white/70 leading-relaxed">
                     {product.sizeChartData.fitNote || 'Measurements are taken flat on the garment. Choose your usual size for a comfortable fit.'}
                  </p>
                  <div className={cn(
                     'gap-5 items-start',
                     !product.sizeChart && getSizeChartDiagramType(product)
                        ? 'grid grid-cols-1 md:grid-cols-[220px_1fr]'
                        : 'block'
                  )}>
                     {!product.sizeChart && <SizeChartDiagram product={product} />}
                     <div className="overflow-x-auto w-full">
                        <table className="w-full text-left text-xs border border-white/15 border-collapse">
                           <thead>
                              <tr className="border-b border-white/15 bg-[#1C1C1C] text-white/65 uppercase">
                                 <th scope="col" className="py-3 px-3 border-r border-white/10">Size</th>
                                 {product.sizeChartData.columns.map((col, colIdx) => (
                                    <th
                                       key={`${col}-${colIdx}`}
                                       scope="col"
                                       className="py-3 px-3 border-r last:border-r-0 border-white/10"
                                    >
                                       {col} ({product.sizeChartData.unit || 'cm'})
                                    </th>
                                 ))}
                              </tr>
                           </thead>
                           <tbody className="divide-y divide-white/10">
                              {product.sizeChartData.rows.map((row, rIdx) => (
                                 <tr key={`${row.size || rIdx}-${rIdx}`}>
                                    <th scope="row" className="py-3 px-3 font-bold text-white border-r border-white/10">
                                       {row.size}
                                    </th>
                                    {product.sizeChartData.columns.map((col, colIdx) => (
                                       <td
                                          key={`${col}-${colIdx}`}
                                          className="py-3 px-3 text-white/80 border-r last:border-r-0 border-white/10 tabular-nums"
                                       >
                                          {row.values?.[colIdx] ?? row.measurements?.[col] ?? '-'}
                                       </td>
                                    ))}
                                 </tr>
                              ))}
                           </tbody>
                        </table>
                     </div>
                  </div>
                  {product.sizeChart && (
                     <img src={product.sizeChart} alt="Product size chart diagram" className="w-full h-auto border border-white/10" />
                  )}
               </div>
            ) : product.sizeChart ? (
               <img src={product.sizeChart} alt="Product size chart" className="w-full h-auto" />
            ) : (
               <div className="space-y-4">
                  <p className="text-xs text-white/65">
                     {product.sizeChartData?.fitNote || 'Measurements are taken flat on the garment. Choose your normal size for a contemporary structured fit.'}
                  </p>
                  <div className={cn(
                     'gap-5 items-start',
                     getSizeChartDiagramType(product)
                        ? 'grid grid-cols-1 md:grid-cols-[220px_1fr]'
                        : 'block'
                  )}>
                     <SizeChartDiagram product={product} />
                     <div className="overflow-x-auto w-full">
                        <table className="w-full text-left text-xs border border-white/15 border-collapse">
                           <thead>
                              <tr className="border-b border-white/15 bg-[#1C1C1C] text-white/60 uppercase">
                                 <th scope="col" className="py-3 px-3 border-r border-white/10">Size</th>
                                 {fallbackChart.columns.map((col, i) => (
                                    <th key={col} scope="col" className={cn('py-3 px-3', i < fallbackChart.columns.length - 1 && 'border-r border-white/10')}>{col}</th>
                                 ))}
                              </tr>
                           </thead>
                           <tbody className="divide-y divide-white/10">
                              {fallbackChart.rows.map((row) => (
                                 <tr key={row.size}>
                                    <th scope="row" className="py-3 px-3 font-bold text-white border-r border-white/10">{row.size}</th>
                                    {row.values.map((v, i) => (
                                       <td key={i} className={cn('py-3 px-3 text-white/75', i < row.values.length - 1 && 'border-r border-white/10')}>{v}</td>
                                    ))}
                                 </tr>
                              ))}
                           </tbody>
                        </table>
                     </div>
                  </div>
               </div>
            )}
         </dialog>
      </div>
   );
}
