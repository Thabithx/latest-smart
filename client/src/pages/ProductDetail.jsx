import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Meta from '../components/ui/Meta';
import { Plus, Minus, X, Ruler, Check, ShoppingBag } from 'lucide-react';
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
import { toOptimizedImageSrc, handleImageError, setBackClass } from '../utils/imageOptimizer';
import { SizeChartDiagram } from '../components/ui/SizeChartDiagram';
import { getSizeChartDiagramType } from '../utils/sizeChartHelper';
import { productOffer, validGtin } from '../utils/productSchema';
import { SaveButton } from '../components/ui/SaveButton';
import { RefundBanner } from '../components/ui/RefundBanner';
import { advisorLink } from '../utils/clientService';
import { productMatchesCategory } from '../utils/categories';
import { offSale, openLaunch, shopDate } from '../utils/saleState';
import { hasPrivateOffer } from '../utils/privateOffer';
import { storyOf } from '../utils/stories';
import { PieceStory } from '../components/story/PieceStory';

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
   const { cart, addToCart } = useCart();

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

   // Phones swipe sideways through the photos; larger screens scroll down through them
   const handleSwipe = () => {
      const strip = scrollContainerRef.current;
      if (strip && strip.scrollWidth > strip.clientWidth + 1) {
         setActiveImageIndex(Math.round(strip.scrollLeft / strip.clientWidth));
      }
   };

   const scrollToImage = (idx) => {
      const strip = scrollContainerRef.current;
      if (!strip) return;
      const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      if (strip.scrollWidth > strip.clientWidth + 1) {
         strip.scrollTo({ left: idx * strip.clientWidth, behavior });
      } else {
         strip.children[idx]?.scrollIntoView({ behavior, block: 'start' });
      }
   };

   useEffect(() => {
      const strip = scrollContainerRef.current;
      if (!strip || typeof IntersectionObserver === 'undefined') return undefined;
      // The photo crossing the middle of the screen is the current one
      const observer = new IntersectionObserver((entries) => {
         if (strip.scrollWidth > strip.clientWidth + 1) return;
         const current = entries.find((entry) => entry.isIntersecting);
         if (current) setActiveImageIndex([...strip.children].indexOf(current.target));
      }, { rootMargin: '-50% 0px -50% 0px' });
      [...strip.children].forEach((photo) => observer.observe(photo));
      return () => observer.disconnect();
   }, [product?._id, loading]);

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
            const rankedLocal = metaPixel.rankRecommendedProducts(allProds.filter((p) => !offSale(p)), {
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
         <div className="lx-page" aria-busy="true">
            <div className="lx-piece">
               <div className="lx-piece-photo animate-pulse" />
               <div className="lx-piece-panel">
                  <div className="lx-piece-info">
                     <div className="lx-blank h-7 w-3/4 animate-pulse" />
                     <div className="lx-blank h-4 w-1/3 animate-pulse" />
                     <div className="lx-blank h-28 w-full animate-pulse" />
                  </div>
               </div>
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
   const isTrousers = productMatchesCategory(product, 'trousers') || productMatchesCategory(product, 'denims');
   // What is on the shelf, less what the shopper already has in the bag
   const inBag = cart.filter((i) => i.product?._id === product._id && (i.size || '') === (selectedSize || '')).reduce((sum, i) => sum + i.quantity, 0);
   const maxSelectableQty = sellsPastZero ? 99 : Math.max(1, (Number(variantStock) || 1) - inBag);
   const hasSale = hasPrivateOffer(product);
   const effectivePrice = hasSale ? product.salePrice : product.price;
   const fallbackImg = getProductFallbackImage(product);
   const rawImages = product.images?.length > 0 ? product.images : [fallbackImg];
   const productImages = rawImages.map((src) => toOptimizedImageSrc(src));
   const off = offSale(product);
   const launch = openLaunch(product);
   const story = storyOf(product._id);
   const inStoreOnly = Boolean(product.inStoreOnly) && !off;
   const fallbackChart = getSizeChartDiagramType(product) === 'pants' ? DEFAULT_PANTS_CHART : DEFAULT_SIZE_CHART;
   const canPurchase = !off && !inStoreOnly && !isOutOfStock && (!product.sizes?.length || Boolean(selectedSize));
   const postcardButton = (
      <Link to={`/postcard/${product._id}`} className="lx-quiet ls-keep-dark ls-keep-white mt-3 sm:col-span-2 min-h-[52px] text-xs font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-2.5 transition-colors border hover:opacity-70">
         <svg width="22" height="16" viewBox="0 0 24 17" fill="none" stroke="currentColor" strokeWidth="1.3" className="shrink-0" aria-hidden="true">
            <path d="M.6.6h22.8v15.8H.6zM12 4v9M3.8 6.500h4.700M3.8 10.500h4.700M15.500 12.500h4.700" />
            <path d="M16.200 4h4v4.500h-4z" fill="currentColor" stroke="none" />
         </svg>
         Share as a Postcard
      </Link>
   );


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
         setQuantity(1);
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
      <div className="lx-page text-white pb-28 lg:pb-12">
         <Meta
            title={product.name}
            description={product.description || `Buy ${product.name} at Latest Smart. Make it yours.`}
            image={productImages[0] || '/og-logo.jpg?v=2'}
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
                  inStoreOnly,
                  offSale: Boolean(off),
                  saleEnds: launch?.endsAt
               })
            }}
         />

         {!inStoreOnly && !off && <RefundBanner />}
         <div className="lx-piece">
            {/* LEFT: PHOTOS */}
            <div className="lx-piece-gallery">
               <SaveButton product={product} />
               <div ref={scrollContainerRef} onScroll={handleSwipe} className="lx-piece-photos no-scrollbar">
                  {productImages.map((img, index) => (
                     <div key={`${index}-${img}`} className="lx-piece-photo">
                        <img
                           src={img}
                           alt={`${product.name}, view ${index + 1}`}
                           className={index < Math.max(2, productImages.length - 1) ? setBackClass(img, isTrousers) : ''} // the last photo is a close-up
                           loading={index === 0 ? 'eager' : 'lazy'}
                           fetchPriority={index === 0 ? 'high' : 'low'}
                           decoding="async"
                           onError={(e) => handleImageError(e, fallbackImg)}
                        />
                     </div>
                  ))}
               </div>

               {productImages.length > 1 && (
                  <div className="lx-marks">
                     <nav aria-label="Product photos" style={{ '--marks': `${productImages.length * 26}px` }}>
                        {productImages.map((img, index) => (
                           <button
                              key={`${index}-${img}`}
                              type="button"
                              aria-label={`Photo ${index + 1} of ${productImages.length}`}
                              aria-current={activeImageIndex === index ? 'true' : undefined}
                              onClick={() => scrollToImage(index)}
                           >
                              <span />
                           </button>
                        ))}
                     </nav>
                  </div>
               )}
            </div>

            {/* RIGHT: DETAILS */}
            <div className="lx-piece-panel">
               <div className="lx-piece-info">
                  <div>
                     <h1>{product.name}</h1>
                     {story && <p className="lx-serif lx-man">{story.identity}. {story.creed}</p>}
                     {launch && <p className="mt-1.5 text-[13px] text-white/75">{launch.name}, until {shopDate(launch.endsAt)}</p>}
                     {!off && (inStoreOnly || isOutOfStock) && (
                        <p className="mt-1.5 text-[13px] text-white/65">{inStoreOnly ? 'In shop only' : 'Sold out'}</p>
                     )}
                     {!inStoreOnly && !off?.hidePrice && (
                        <>
                           <p className="lx-piece-price">
                              <span>LKR {effectivePrice.toLocaleString()}</span>
                              {hasSale && <s>LKR {product.price.toLocaleString()}</s>}
                              {hasSale && <em className="lx-accent">The Private Offer</em>}
                           </p>
                           {!off && <KokoWidget price={effectivePrice} className="mt-2" />}
                        </>
                     )}
                  </div>

                  {product.colors?.length > 0 && (
                     <div>
                        <p className="lx-piece-label"><b>Color</b> <span className="capitalize">{selectedColor}</span></p>
                        <div className="lx-swatches">
                           {product.colors.map((color, colorIdx) => (
                              <button
                                 type="button"
                                 key={color}
                                 aria-label={color}
                                 title={color}
                                 aria-pressed={selectedColor === color}
                                 onClick={() => {
                                    setSelectedColor(color);
                                    const targetIdx = colorIdx * 3;
                                    if (product.colors.length > 1 && targetIdx < productImages.length) scrollToImage(targetIdx);
                                 }}
                              >
                                 <span style={{ backgroundColor: getColorHex(color) }} />
                              </button>
                           ))}
                        </div>
                     </div>
                  )}

                  {!off && <div>
                     <div className="flex justify-between items-center gap-3 mb-2">
                        <p className="lx-piece-label"><b>Size</b> <span>{selectedSize}</span></p>
                        <button
                           type="button"
                           onClick={() => setShowSizeGuide(true)}
                           className="lx-inline ls-keep-dark ls-keep-white py-1.5 text-[13px]"
                        >
                           Size guide
                        </button>
                     </div>

                     <div className="lx-sizes" role="radiogroup" aria-label="Size">
                        {(product.sizes?.length > 0 ? product.sizes : ['One Size']).map((size) => {
                           const variant = product.variants?.find((v) => v.size === size);
                           const sizeOOS = variant && variant.stock <= 0;
                           return (
                              <button
                                 type="button"
                                 key={size}
                                 role="radio"
                                 aria-checked={selectedSize === size}
                                 disabled={sizeOOS}
                                 onClick={() => {
                                    setSelectedSize(size);
                                    setQuantity(1);
                                 }}
                                 className="lx-size ls-keep-dark ls-keep-white"
                              >
                                 {size}
                                 {sizeOOS && <span className="visually-hidden">, sold out</span>}
                              </button>
                           );
                        })}
                     </div>
                  </div>}

                  {off ? (
                     <div className="lx-off-sale">
                        <p className="lx-serif">{off.title}</p>
                        <p>{off.text}</p>
                        <Link to="/products" className="lx-inline">See what is available</Link>
                     </div>
                  ) : inStoreOnly ? (
                     <div className="grid gap-3">
                        <InStoreOnlyPanel productName={product.name} size={selectedSize} color={selectedColor} />
                        {postcardButton}
                     </div>
                  ) : (
                  <div className="space-y-4">
                     {!isOutOfStock && (
                     <div className="flex items-center justify-between">
                        <span className="lx-piece-label"><b>Quantity</b></span>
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
                     )}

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
                              "lx-quiet ls-keep-dark ls-keep-white min-h-[52px] text-xs font-bold uppercase tracking-[0.16em] flex items-center justify-center transition-colors border",
                              !canPurchase
                                 ? "bg-white/5 text-white/30 border-white/10 cursor-not-allowed"
                                 : "hover:opacity-70"
                           )}
                        >
                           Buy Now
                        </button>
                        {postcardButton}
                     </div>

                     <p className="text-[13px] text-white/75">
                        Unsure of the fit?{' '}
                        <a href={advisorLink(`Hello Latest Smart, I would like advice on the ${product.name}.`)} target="_blank" rel="noopener noreferrer" className="lx-inline">
                           Ask your personal advisor
                        </a>
                     </p>

                     {globalSettings?.timerEnabled && (
                        <CountdownTimer
                           endTime={globalSettings.timerEndTime}
                           message={globalSettings.timerMessage}
                        />
                     )}
                  </div>
                  )}

                  <div className="lx-folds">
                     <details>
                        <summary>Product details</summary>
                        <div>
                           <p className="whitespace-pre-wrap">{product.description}</p>
                           {product.material && !/material\s*:/i.test(product.description || '') && <p>Material: {product.material}</p>}
                           {product.sku && <p>Ref. {product.sku}</p>}
                        </div>
                     </details>
                     <details>
                        <summary>Delivery and returns</summary>
                        <div>
                           <p>Free express fast shipping, in one to three business days. Need another size? Exchange it within seven days.</p>
                        </div>
                     </details>
                  </div>
               </div>
            </div>
         </div>

         {story && <PieceStory story={story} product={product} isTrousers={isTrousers} />}

         <div className="pt-20 space-y-20">
         {/* Reviews */}
         <section className="lx-edge py-10 border-t border-white/15">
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
            <section className="pt-10 border-t border-white/15">
               <div className="lx-edge pb-8">
                  <h2 className="lx-serif text-4xl sm:text-5xl text-white">Worn well with</h2>
               </div>
               <div className="lx-grid">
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
               <p className="text-sm font-extrabold text-white">{off ? off.note : inStoreOnly ? 'Available in our shop' : `LKR ${effectivePrice.toLocaleString()}`}</p>
            </div>
            {off ? (
               <Link to="/products" className="lx-inline shrink-0 py-3 text-[13px] text-white">See what is available</Link>
            ) : inStoreOnly ? (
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
