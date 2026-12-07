import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../services/api';
import Meta from '../components/ui/Meta';

export function CmsPage({ mode = 'page' }) {
   const { slug } = useParams();
   const [data, setData] = useState({ pages: [], posts: [] });
   const [loading, setLoading] = useState(true);

   useEffect(() => {
      api.get('/enterprise/public/cms')
         .then((res) => setData(res.data?.data || { pages: [], posts: [] }))
         .catch(() => {})
         .finally(() => setLoading(false));
   }, [slug, mode]);

   if (loading) {
      return <div className="min-h-[60vh] flex items-center justify-center text-xs uppercase tracking-widest opacity-60">Loading...</div>;
   }

   if (mode === 'journal') {
      const selectedPost = slug ? (data.posts || []).find((p) => p.slug === slug) : null;
      return (
         <div className="max-w-5xl mx-auto px-3 sm:px-6 py-10 sm:py-14">
            <Meta title={selectedPost ? selectedPost.title : 'Editorial Journal'} />
            <div className="ls-glass-section rounded-none p-6 sm:p-10 space-y-10">
            <div className="space-y-2 border-b pb-6">
               <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D71920]">Latest Smart Journal</p>
               <h1 className="text-3xl sm:text-4xl font-black tracking-tight">{selectedPost ? selectedPost.title : 'Lookbooks & Style Guides'}</h1>
            </div>

            {selectedPost ? (
               <article className="space-y-6">
                  <p className="text-xs opacity-60">{selectedPost.author}</p>
                  <div className="prose max-w-none whitespace-pre-wrap text-sm leading-relaxed">{selectedPost.content}</div>
                  <Link to="/journal" className="btn-brand-outline inline-flex">Back to Journal</Link>
               </article>
            ) : (data.posts || []).length === 0 ? (
               <p className="text-sm opacity-60">No journal articles published yet.</p>
            ) : (
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {data.posts.map((post) => (
                     <Link key={post._id} to={`/journal/${post.slug}`} className="border p-6 space-y-3 hover:border-[#D71920] transition-colors">
                        <h2 className="text-xl font-bold">{post.title}</h2>
                        <p className="text-xs opacity-70 line-clamp-3">{post.content}</p>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#D71920]">Read Story →</span>
                     </Link>
                  ))}
               </div>
            )}
            </div>
         </div>
      );
   }

   const page = (data.pages || []).find((p) => p.slug === slug);
   if (!page) {
      return (
         <div className="max-w-3xl mx-auto px-4 py-20 text-center">
            <div className="ls-glass-section rounded-none p-8 sm:p-10 space-y-4">
               <h1 className="text-3xl font-black">Page Not Found</h1>
               <p className="text-sm opacity-65">The requested storefront page could not be located.</p>
               <Link to="/products" className="btn-brand inline-flex">Explore Catalogue</Link>
            </div>
         </div>
      );
   }

   return (
      <div className="max-w-4xl mx-auto px-3 sm:px-6 py-10 sm:py-14">
         <Meta title={page.seoTitle || page.title} />
         <div className="ls-glass-section rounded-none p-6 sm:p-10 space-y-6">
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight border-b pb-5">{page.title}</h1>
            <div className="whitespace-pre-wrap text-sm leading-relaxed opacity-90">{page.content}</div>
         </div>
      </div>
   );
}

export default CmsPage;
