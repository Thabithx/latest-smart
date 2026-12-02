import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, X } from 'lucide-react';
import api from '../../services/api';
import { cn } from '../../utils/cn';

export default function AdminFAQ() {
   const [faqs, setFaqs] = useState([]);
   const [loading, setLoading] = useState(true);
   const [editingId, setEditingId] = useState(null);
   const [modalOpen, setModalOpen] = useState(false);
   const [formData, setFormData] = useState({
      question: '',
      answer: '',
      category: 'General',
      order: 0,
      isPublished: true
   });

   const categories = ['Shipping', 'Returns', 'Payment', 'Products', 'Account', 'General'];

   const fetchFAQs = async () => {
      setLoading(true);
      try {
         const res = await api.get('/faq/admin');
         if (res.data?.success) setFaqs(res.data.data || []);
      } catch (err) {
         console.error('Error fetching FAQs:', err);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => {
      fetchFAQs();
   }, []);

   const handleSubmit = async (e) => {
      e.preventDefault();
      try {
         if (editingId) {
            const res = await api.put(`/faq/${editingId}`, formData);
            if (res.data?.success) setFaqs(faqs.map((f) => (f._id === editingId ? res.data.data : f)));
         } else {
            const res = await api.post('/faq', formData);
            if (res.data?.success) setFaqs([...faqs, res.data.data]);
         }
         setModalOpen(false);
         setEditingId(null);
      } catch (err) {
         alert('Save failed: ' + (err.response?.data?.message || err.message));
      }
   };

   return (
      <div className="space-y-5 pb-16">
         <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
               <h1 className="text-xl font-semibold text-[#1A1A1A]">Storefront FAQ</h1>
               <p className="text-xs text-[#616161] mt-0.5">Manage help articles displayed on your online storefront FAQ page.</p>
            </div>
            <button
               type="button"
               onClick={() => {
                  setEditingId(null);
                  setFormData({ question: '', answer: '', category: 'General', order: faqs.length + 1, isPublished: true });
                  setModalOpen(true);
               }}
               className="px-3.5 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
               <Plus size={14} /> Add question
            </button>
         </div>

         <div className="bg-white border border-[#E3E3E3] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            {loading ? (
               <div className="p-12 text-center text-xs text-[#6D7175]">Loading FAQs...</div>
            ) : faqs.length === 0 ? (
               <div className="p-12 text-center text-xs text-[#6D7175]">No FAQs published yet.</div>
            ) : (
               <div className="divide-y divide-[#F1F1F1]">
                  {faqs.map((faq) => (
                     <div key={faq._id} className="p-4 sm:p-5 flex items-start justify-between gap-4 hover:bg-[#FAFAFA]">
                        <div className="space-y-1.5 min-w-0">
                           <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded-full bg-[#EBEBEB] text-[#303030] text-[11px] font-medium">
                                 {faq.category}
                              </span>
                              <span className={cn(
                                 "px-2 py-0.5 rounded-full text-[11px] font-medium",
                                 faq.isPublished ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                              )}>
                                 {faq.isPublished ? 'Published' : 'Hidden'}
                              </span>
                           </div>
                           <h3 className="text-sm font-semibold text-[#1A1A1A]">{faq.question}</h3>
                           <p className="text-xs text-[#616161] leading-relaxed">{faq.answer}</p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                           <button
                              type="button"
                              onClick={() => {
                                 setEditingId(faq._id);
                                 setFormData({
                                    question: faq.question,
                                    answer: faq.answer,
                                    category: faq.category,
                                    order: faq.order,
                                    isPublished: faq.isPublished
                                 });
                                 setModalOpen(true);
                              }}
                              className="p-1.5 rounded hover:bg-[#EBEBEB] text-[#616161]"
                           >
                              <Edit2 size={14} />
                           </button>
                           <button
                              type="button"
                              onClick={async () => {
                                 if (!window.confirm('Delete this FAQ?')) return;
                                 await api.delete(`/faq/${faq._id}`);
                                 setFaqs(faqs.filter((f) => f._id !== faq._id));
                              }}
                              className="p-1.5 rounded hover:bg-rose-50 text-rose-600"
                           >
                              <Trash2 size={14} />
                           </button>
                        </div>
                     </div>
                  ))}
               </div>
            )}
         </div>

         {modalOpen && (
            <div className="fixed inset-0 z-[105] bg-black/55 flex items-center justify-center p-4">
               <div className="bg-white w-full max-w-lg rounded-xl border border-[#DCDCDC] shadow-2xl overflow-hidden">
                  <div className="px-6 py-4 border-b border-[#EFEFEF] flex items-center justify-between">
                     <h2 className="text-base font-semibold text-[#1A1A1A]">
                        {editingId ? 'Edit FAQ' : 'Add FAQ'}
                     </h2>
                     <button type="button" onClick={() => setModalOpen(false)} className="p-1 rounded hover:bg-[#F6F6F7]">
                        <X size={18} />
                     </button>
                  </div>
                  <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
                     <div>
                        <label className="block font-medium text-[#1A1A1A] mb-1">Question</label>
                        <input
                           type="text"
                           required
                           value={formData.question}
                           onChange={(e) => setFormData({ ...formData, question: e.target.value })}
                           className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                        />
                     </div>
                     <div>
                        <label className="block font-medium text-[#1A1A1A] mb-1">Answer</label>
                        <textarea
                           rows={4}
                           required
                           value={formData.answer}
                           onChange={(e) => setFormData({ ...formData, answer: e.target.value })}
                           className="w-full p-3 rounded-lg border border-[#DCDCDC]"
                        />
                     </div>
                     <div className="grid grid-cols-2 gap-3 items-center">
                        <div>
                           <label className="block font-medium text-[#1A1A1A] mb-1">Category</label>
                           <select
                              value={formData.category}
                              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                              className="w-full h-9 px-2.5 rounded-lg border border-[#DCDCDC] bg-white"
                           >
                              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                           </select>
                        </div>
                        <label className="flex items-center gap-2 pt-5 cursor-pointer">
                           <input
                              type="checkbox"
                              checked={formData.isPublished}
                              onChange={(e) => setFormData({ ...formData, isPublished: e.target.checked })}
                              className="accent-[#008060]"
                           />
                           <span>Published on storefront</span>
                        </label>
                     </div>
                     <div className="flex justify-end gap-2 pt-3 border-t border-[#EFEFEF]">
                        <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-[#DCDCDC] font-medium">Cancel</button>
                        <button type="submit" className="px-4 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white font-semibold">Save FAQ</button>
                     </div>
                  </form>
               </div>
            </div>
         )}
      </div>
   );
}
