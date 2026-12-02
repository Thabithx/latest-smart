import React, { useState, useEffect } from 'react';
import { Send, Trash2, MessageSquare, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { cn } from '../../utils/cn';

export default function AdminContact() {
   const [messages, setMessages] = useState([]);
   const [loading, setLoading] = useState(true);
   const [selected, setSelected] = useState(null);
   const [replyText, setReplyText] = useState('');
   const [sending, setSending] = useState(false);
   const [filter, setFilter] = useState('all');

   const fetchMessages = async () => {
      setLoading(true);
      try {
         const res = await api.get('/contact');
         if (res.data?.success) setMessages(res.data.data || []);
      } catch (err) {
         console.error('Error fetching inbox:', err);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => {
      fetchMessages();
   }, []);

   const handleReply = async (e) => {
      e.preventDefault();
      if (!selected || !replyText.trim()) return;
      setSending(true);
      try {
         const res = await api.put(`/contact/${selected._id}/reply`, { adminReply: replyText });
         if (res.data?.success) {
            setMessages((prev) => prev.map((m) => (m._id === selected._id ? res.data.data : m)));
            setSelected(res.data.data);
            setReplyText('');
         }
      } catch (err) {
         alert('Failed to send reply: ' + (err.response?.data?.message || err.message));
      } finally {
         setSending(false);
      }
   };

   const filtered = messages.filter((m) => (filter === 'all' ? true : m.status === filter));

   return (
      <div className="space-y-5 pb-16">
         <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
               <h1 className="text-xl font-semibold text-[#1A1A1A]">Customer Inbox</h1>
               <p className="text-xs text-[#616161] mt-0.5">Respond to client questions and support tickets submitted from your storefront.</p>
            </div>
            <div className="flex items-center gap-1 bg-white border border-[#DCDCDC] rounded-lg p-0.5">
               {['all', 'pending', 'replied', 'closed'].map((f) => (
                  <button
                     key={f}
                     type="button"
                     onClick={() => setFilter(f)}
                     className={cn(
                        "px-2.5 py-1 rounded-md text-xs font-medium capitalize",
                        filter === f ? "bg-[#1A1A1A] text-white" : "text-[#616161]"
                     )}
                  >
                     {f}
                  </button>
               ))}
            </div>
         </div>

         <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Thread List */}
            <div className="bg-white border border-[#E3E3E3] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
               {loading ? (
                  <div className="p-10 text-center text-xs text-[#6D7175]">Loading messages...</div>
               ) : filtered.length === 0 ? (
                  <div className="p-10 text-center text-xs text-[#6D7175]">No customer inquiries in this view.</div>
               ) : (
                  <div className="divide-y divide-[#F1F1F1] max-h-[600px] overflow-y-auto">
                     {filtered.map((msg) => (
                        <button
                           key={msg._id}
                           type="button"
                           onClick={() => setSelected(msg)}
                           className={cn(
                              "w-full p-4 text-left hover:bg-[#FAFAFA] transition-colors space-y-1",
                              selected?._id === msg._id && "bg-[#F6F6F7]"
                           )}
                        >
                           <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#1A1A1A] truncate">
                                 {msg.user?.name || msg.name || 'Customer'}
                              </span>
                              <span className={cn(
                                 "px-2 py-0.5 rounded-full text-[10px] font-medium capitalize",
                                 msg.status === 'pending'
                                    ? 'bg-amber-50 text-amber-800'
                                    : msg.status === 'replied'
                                       ? 'bg-emerald-50 text-emerald-700'
                                       : 'bg-slate-100 text-slate-600'
                              )}>
                                 {msg.status || 'pending'}
                              </span>
                           </div>
                           <p className="text-xs font-medium text-[#303030] truncate">{msg.subject}</p>
                           <p className="text-[11px] text-[#6D7175] truncate">{msg.message}</p>
                        </button>
                     ))}
                  </div>
               )}
            </div>

            {/* Active Conversation */}
            <div className="lg:col-span-2 bg-white border border-[#E3E3E3] rounded-xl p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between min-h-[380px]">
               {!selected ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-[#8C9196] gap-2">
                     <MessageSquare size={28} strokeWidth={1.5} />
                     <p className="text-xs">Select a customer thread to view details and reply.</p>
                  </div>
               ) : (
                  <div className="space-y-5 flex-1 flex flex-col justify-between text-xs">
                     <div className="space-y-4">
                        <div className="flex items-start justify-between gap-3 border-b border-[#EFEFEF] pb-4">
                           <div>
                              <h2 className="text-base font-semibold text-[#1A1A1A]">{selected.subject}</h2>
                              <p className="text-[#616161] mt-0.5">
                                 From: {selected.user?.name || 'Client'} ({selected.user?.email || selected.email || ''})
                              </p>
                           </div>
                           <button
                              type="button"
                              onClick={async () => {
                                 if (!window.confirm('Delete message?')) return;
                                 await api.delete(`/contact/${selected._id}`);
                                 setMessages((prev) => prev.filter((m) => m._id !== selected._id));
                                 setSelected(null);
                              }}
                              className="p-1.5 rounded hover:bg-rose-50 text-rose-600"
                           >
                              <Trash2 size={15} />
                           </button>
                        </div>

                        <div className="p-4 rounded-xl bg-[#FAFAFA] border border-[#EFEFEF] text-[#303030] leading-relaxed">
                           {selected.message}
                        </div>

                        {selected.adminReply && (
                           <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1">
                              <p className="text-[11px] font-semibold text-emerald-800 flex items-center gap-1">
                                 <CheckCircle2 size={12} /> Admin Reply
                              </p>
                              <p className="text-[#1A1A1A]">{selected.adminReply}</p>
                           </div>
                        )}
                     </div>

                     <form onSubmit={handleReply} className="space-y-3 pt-4 border-t border-[#EFEFEF]">
                        <textarea
                           rows={3}
                           placeholder="Write your reply to the customer..."
                           value={replyText}
                           onChange={(e) => setReplyText(e.target.value)}
                           className="w-full p-3 rounded-xl border border-[#DCDCDC] focus:outline-none focus:border-[#008060]"
                        />
                        <div className="flex justify-end">
                           <button
                              type="submit"
                              disabled={sending || !replyText.trim()}
                              className="px-4 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
                           >
                              <Send size={13} /> {sending ? 'Sending...' : 'Send reply'}
                           </button>
                        </div>
                     </form>
                  </div>
               )}
            </div>
         </div>
      </div>
   );
}
