import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Meta from '../components/ui/Meta';
import { ChevronDown, Search } from 'lucide-react';
import api from '../services/api';

export function FAQ() {
   const [faqs, setFaqs] = useState([]);
   const [loading, setLoading] = useState(true);
   const [selectedCategory, setSelectedCategory] = useState('All');
   const [searchQuery, setSearchQuery] = useState('');
   const [openFaqId, setOpenFaqId] = useState(null);

   const categories = ['All', 'Shipping', 'Returns', 'Payment', 'Products', 'Account', 'General'];

   useEffect(() => {
      const fetchFAQs = async () => {
         setLoading(true);
         try {
            const res = await api.get('/faq');
            if (res.data.success) setFaqs(res.data.data || []);
         } catch (error) {
            console.error('Error fetching FAQs:', error);
         } finally {
            setLoading(false);
         }
      };
      fetchFAQs();
   }, []);

   const filteredFaqs = faqs.filter((faq) => {
      const matchesCategory = selectedCategory === 'All' || faq.category === selectedCategory;
      const matchesSearch = faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
         faq.answer.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
   });

   return (
      <div className="min-h-screen bg-[#1C1C1C] text-white py-12 sm:py-16 px-4 sm:px-8">
         <Meta title="Frequently Asked Questions" />

         <div className="max-w-4xl mx-auto space-y-8">
            <div className="border-b border-white/15 pb-6">
               <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D71920] mb-1">Client Help</p>
               <h1 className="text-3xl sm:text-4xl font-black tracking-tight">Frequently Asked Questions</h1>
            </div>

            <div className="relative">
               <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
               <input
                  type="search"
                  aria-label="Search FAQs"
                  placeholder="Search questions..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full min-h-[48px] bg-[#161616] border border-white/20 pl-11 pr-4 text-base md:text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#D71920]"
               />
            </div>

            <div className="flex flex-wrap gap-1.5">
               {categories.map((category) => (
                  <button
                     type="button"
                     key={category}
                     onClick={() => setSelectedCategory(category)}
                     className={`px-4 py-2 text-xs font-bold uppercase tracking-wider border transition-colors ${
                        selectedCategory === category
                           ? 'bg-[#D71920] text-white border-[#D71920]'
                           : 'bg-[#161616] text-white/70 border-white/15 hover:text-white'
                     }`}
                  >
                     {category}
                  </button>
               ))}
            </div>

            {loading ? (
               <p className="text-center py-12 text-xs text-white/45">Loading FAQs...</p>
            ) : filteredFaqs.length === 0 ? (
               <div className="bg-[#161616] border border-white/15 p-10 text-center">
                  <p className="text-sm text-white/55">No FAQs found matching your search.</p>
               </div>
            ) : (
               <div className="space-y-3">
                  {filteredFaqs.map((faq) => {
                     const isOpen = openFaqId === faq._id;
                     return (
                        <div key={faq._id} className="bg-[#161616] border border-white/15 overflow-hidden">
                           <button
                              type="button"
                              aria-expanded={isOpen}
                              onClick={() => setOpenFaqId(isOpen ? null : faq._id)}
                              className="w-full flex justify-between items-center p-5 text-left hover:bg-white/5 transition-colors gap-4"
                           >
                              <div>
                                 <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-[#1C1C1C] border border-white/15 text-[#D71920] mb-1.5">
                                    {faq.category}
                                 </span>
                                 <h2 className="text-sm font-bold text-white">{faq.question}</h2>
                              </div>
                              <ChevronDown size={17} className={`shrink-0 text-white/55 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                           </button>

                           {isOpen && (
                              <div className="px-5 pb-5 pt-3 border-t border-white/15 text-sm text-white/75 leading-relaxed whitespace-pre-line">
                                 {faq.answer}
                              </div>
                           )}
                        </div>
                     );
                  })}
               </div>
            )}

            <div className="bg-[#161616] border border-white/15 p-8 text-center space-y-4">
               <h2 className="text-lg font-extrabold">Still have questions?</h2>
               <p className="text-xs text-white/60">Our support team is ready to help with sizing, orders, or returns.</p>
               <Link to="/contact" className="btn-brand inline-flex">Contact Us</Link>
            </div>
         </div>
      </div>
   );
}
