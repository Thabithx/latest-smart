import React, { useState, useMemo, useRef, useEffect } from 'react';
import { BadgeCheck, Star, Upload, X, Loader2, ChevronDown, Trash2 } from 'lucide-react';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { cn } from '../utils/cn';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export function Reviews({ productId, reviews = [], onReviewAdded, onReviewDeleted }) {
   const { user } = useAuth();
   const isAdmin = user?.role === 'admin';

   const [isWritingReview, setIsWritingReview] = useState(false);
   const [sortBy, setSortBy] = useState('newest');
   const [isDeleting, setIsDeleting] = useState(null);
   const [expandedImage, setExpandedImage] = useState(null);
   const lightboxRef = useRef(null);

   useEffect(() => {
      const dialog = lightboxRef.current;
      if (!dialog) return;
      if (expandedImage && !dialog.open) dialog.showModal();
      else if (!expandedImage && dialog.open) dialog.close();
   }, [expandedImage]);

   const sortedReviews = useMemo(() => {
      const items = [...reviews];
      if (sortBy === 'newest') return items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      if (sortBy === 'highest') return items.sort((a, b) => b.rating - a.rating);
      if (sortBy === 'lowest') return items.sort((a, b) => a.rating - b.rating);
      return items;
   }, [reviews, sortBy]);

   const [formData, setFormData] = useState({
      rating: 5,
      comment: '',
      images: [],
      name: '',
      email: ''
   });
   const [uploading, setUploading] = useState(false);
   const [submitting, setSubmitting] = useState(false);
   const [success, setSuccess] = useState(false);
   const [hoverRating, setHoverRating] = useState(0);

   const handleUpload = async (e) => {
      const files = Array.from(e.target.files);
      if (files.length === 0) return;

      const totalImages = formData.images.length + files.length;
      if (totalImages > 8) {
         alert(`Maximum 8 images allowed. You can only add ${8 - formData.images.length} more.`);
         return;
      }

      const uploadData = new FormData();
      files.forEach((file) => uploadData.append('images', file));

      try {
         setUploading(true);
         const res = await api.post('/upload/public', uploadData, {
            headers: { 'Content-Type': 'multipart/form-data' }
         });
         if (res.data.success) {
            setFormData((prev) => ({
               ...prev,
               images: [...prev.images, ...res.data.files.map((f) => f.url)]
            }));
         }
      } catch (err) {
         alert(err.response?.data?.message || 'Failed to upload images.');
      } finally {
         setUploading(false);
         e.target.value = '';
      }
   };

   const handleSubmit = async (e) => {
      e.preventDefault();
      setSubmitting(true);
      try {
         const res = await api.post(`/products/${productId}/reviews`, formData);
         if (onReviewAdded) onReviewAdded(res.data.data);
         setSuccess(true);
         setFormData({ rating: 5, comment: '', images: [], name: '', email: '' });
         setTimeout(() => {
            setSuccess(false);
            setIsWritingReview(false);
         }, 1800);
      } catch (err) {
         alert(err.response?.data?.message || 'Failed to submit review');
      } finally {
         setSubmitting(false);
      }
   };

   const handleDeleteReview = async (reviewId) => {
      if (!window.confirm('Are you sure you want to delete this review?')) return;
      try {
         setIsDeleting(reviewId);
         await api.delete(`/products/${productId}/reviews/${reviewId}`);
         if (onReviewDeleted) onReviewDeleted(reviewId);
      } catch {
         alert('Failed to delete review');
      } finally {
         setIsDeleting(null);
      }
   };

   return (
      <div className="space-y-6 max-w-3xl mx-auto text-white">
         <div className="flex flex-wrap justify-between items-center gap-4 border-b border-white/15 pb-4">
            <div className="flex items-center gap-4">
               <h2 className="lx-serif text-3xl text-white">
                  From our clients{reviews.length > 0 ? ` (${reviews.length})` : ''}
               </h2>
               {reviews.length > 1 && <div className="relative inline-flex items-center">
                  <select
                     aria-label="Sort reviews"
                     value={sortBy}
                     onChange={(e) => setSortBy(e.target.value)}
                     className="bg-[#161616] border border-white/20 pl-3 pr-8 py-1.5 text-xs font-semibold text-white appearance-none cursor-pointer"
                  >
                     <option value="newest">Most Recent</option>
                     <option value="highest">Highest Rating</option>
                     <option value="lowest">Lowest Rating</option>
                  </select>
                  <ChevronDown size={13} className="absolute right-2.5 text-white/50 pointer-events-none" />
               </div>}
            </div>

            <button
               type="button"
               onClick={() => setIsWritingReview(!isWritingReview)}
               className="lx-link ls-keep-dark ls-keep-white"
            >
               {isWritingReview ? 'Cancel' : 'Write a review'}
            </button>
         </div>

         {isWritingReview && (
            <div className="bg-[#161616] p-5 sm:p-6 border border-white/15">
               <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="flex items-center gap-2">
                     <span className="text-xs font-semibold text-white/65 mr-2">Rating:</span>
                     {[1, 2, 3, 4, 5].map((star) => (
                        <button
                           key={star}
                           type="button"
                           aria-label={`Rate ${star} stars`}
                           onMouseEnter={() => setHoverRating(star)}
                           onMouseLeave={() => setHoverRating(0)}
                           onClick={() => setFormData({ ...formData, rating: star })}
                           className="p-1 transition-transform hover:scale-110"
                        >
                           <Star
                              size={20}
                              className={cn(
                                 "transition-colors",
                                 (hoverRating || formData.rating) >= star
                                    ? "fill-[#D71920] text-[#D71920]"
                                    : "text-white/20"
                              )}
                           />
                        </button>
                     ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                     <Input
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Your Name"
                        required
                     />
                     <Input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="Email Address"
                        required
                     />
                  </div>
                  <p className="text-[12px] text-white/60">Use the email from your order and your review is marked Verified buyer.</p>

                  <textarea
                     value={formData.comment}
                     onChange={(e) => setFormData({ ...formData, comment: e.target.value })}
                     placeholder="Share fit, fabric quality, or delivery feedback..."
                     className="w-full bg-[#1C1C1C] border border-white/20 p-3.5 text-sm text-white placeholder:text-white/35 min-h-[96px] focus:outline-none focus:border-[#D71920] resize-none"
                     required
                  />

                  <div className="flex gap-3 items-center">
                     <label className="w-11 h-11 border border-dashed border-white/25 flex items-center justify-center relative hover:border-white cursor-pointer bg-[#1C1C1C]">
                        {uploading ? <Loader2 className="animate-spin w-4 h-4 text-white" /> : <Upload size={16} className="text-white/60" />}
                        <input type="file" multiple accept="image/*" onChange={handleUpload} className="sr-only" disabled={uploading} />
                     </label>
                     <div className="flex gap-2 overflow-x-auto">
                        {formData.images.map((img, i) => (
                           <div key={i} className="w-11 h-11 relative border border-white/15 shrink-0">
                              <img src={img} alt="" className="w-full h-full object-cover" />
                              <button
                                 type="button"
                                 aria-label="Remove photo"
                                 onClick={() => setFormData((prev) => ({ ...prev, images: prev.images.filter((_, idx) => idx !== i) }))}
                                 className="absolute top-0.5 right-0.5 bg-black/80 text-white p-0.5"
                              >
                                 <X size={10} />
                              </button>
                           </div>
                        ))}
                     </div>
                  </div>

                  <Button type="submit" disabled={submitting || uploading} className="w-full">
                     {submitting ? 'Submitting...' : success ? 'Review Submitted' : 'Post Review'}
                  </Button>
               </form>
            </div>
         )}

         <div className="space-y-4">
            {sortedReviews.map((review, i) => (
               <div key={review._id || i} className="bg-[#161616] border border-white/15 p-5 space-y-3 relative">
                  {isAdmin && (
                     <button
                        type="button"
                        onClick={() => handleDeleteReview(review._id)}
                        disabled={isDeleting === review._id}
                        aria-label="Delete review"
                        className="absolute top-4 right-4 p-1.5 text-white/30 hover:text-[#D71920] transition-colors"
                     >
                        {isDeleting === review._id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                     </button>
                  )}

                  <div className="flex items-center justify-between gap-3 pr-8">
                     <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="text-sm font-bold text-white">{review.name || 'Client'}</span>
                        {review.isVerified && (
                           <span className="inline-flex items-center gap-1 text-[13px] text-[var(--lx-wine)]">
                              <BadgeCheck size={16} strokeWidth={1.6} aria-hidden="true" /> Verified buyer
                           </span>
                        )}
                     </div>
                     <div className="flex gap-0.5">
                        {[...Array(5)].map((_, idx) => (
                           <Star
                              key={idx}
                              size={14}
                              className={idx < review.rating ? 'fill-[#D71920] text-[#D71920]' : 'text-white/15'}
                              strokeWidth={0}
                           />
                        ))}
                     </div>
                  </div>

                  <p className="text-sm text-white/80 leading-relaxed">{review.comment}</p>

                  {review.images?.length > 0 && (
                     <div className="flex flex-wrap gap-2 pt-1">
                        {review.images.map((img, idx) => (
                           <button
                              type="button"
                              key={idx}
                              onClick={() => setExpandedImage(img)}
                              className="w-20 h-20 overflow-hidden border border-white/15 bg-[#1C1C1C]"
                           >
                              <img src={img} alt="Client review attachment" className="w-full h-full object-cover" />
                           </button>
                        ))}
                     </div>
                  )}
               </div>
            ))}

            {reviews.length === 0 && !isWritingReview && (
               <div className="text-center py-10 bg-[#161616] border border-white/15 space-y-3">
                  <p className="text-sm text-white/55">No reviews yet for this piece.</p>
                  <button
                     type="button"
                     onClick={() => setIsWritingReview(true)}
                     className="text-xs font-bold uppercase tracking-wider text-[#D71920] hover:underline"
                  >
                     Be the first to review
                  </button>
               </div>
            )}
         </div>

         <dialog
            ref={lightboxRef}
            closedby="any"
            aria-label="Review photo"
            onClose={() => setExpandedImage(null)}
            onClick={(e) => { if (e.target === lightboxRef.current) setExpandedImage(null); }}
            className="bg-transparent p-4 max-w-4xl w-full m-auto"
         >
            {expandedImage && (
               <div className="relative bg-[#161616] border border-white/20 overflow-hidden">
                  <button
                     type="button"
                     onClick={() => setExpandedImage(null)}
                     aria-label="Close image preview"
                     className="absolute top-3 right-3 w-10 h-10 bg-black/75 text-white flex items-center justify-center hover:bg-[#D71920]"
                  >
                     <X size={20} />
                  </button>
                  <img src={expandedImage} alt="Review detail" className="w-full max-h-[82dvh] object-contain" />
               </div>
            )}
         </dialog>
      </div>
   );
}
