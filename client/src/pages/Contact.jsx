import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import Meta from '../components/ui/Meta';
import { Input } from '../components/ui/Input';
import { Send, MessageSquare } from 'lucide-react';
import { SocialLinks } from '../components/ui/SocialLinks';
import api from '../services/api';

export function Contact() {
   const { token } = useAuth();
   const navigate = useNavigate();
   const [formData, setFormData] = useState({ subject: '', message: '' });
   const [loading, setLoading] = useState(false);
   const [status, setStatus] = useState({ type: '', message: '' });
   const [myMessages, setMyMessages] = useState([]);
   const [loadingMessages, setLoadingMessages] = useState(false);

   useEffect(() => {
      if (!token) {
         navigate('/login');
      } else {
         fetchMyMessages();
      }
   }, [token, navigate]);

   const fetchMyMessages = async () => {
      setLoadingMessages(true);
      try {
         const res = await api.get('/contact/my-messages');
         if (res.data.success) setMyMessages(res.data.data);
      } catch (error) {
         console.error('Error fetching messages:', error);
      } finally {
         setLoadingMessages(false);
      }
   };

   const handleSubmit = async (e) => {
      e.preventDefault();
      setLoading(true);
      setStatus({ type: '', message: '' });
      try {
         const res = await api.post('/contact', formData);
         if (res.data.success) {
            setStatus({ type: 'success', message: "Message sent! We'll reply shortly." });
            setFormData({ subject: '', message: '' });
            fetchMyMessages();
         }
      } catch (error) {
         setStatus({ type: 'error', message: error.response?.data?.message || 'Failed to send message.' });
      } finally {
         setLoading(false);
      }
   };

   return (
      <div className="min-h-screen bg-[#1C1C1C] text-white py-12 sm:py-16 px-4 sm:px-8">
         <Meta title="Contact Us" />

         <div className="max-w-6xl mx-auto space-y-10">
            <div className="border-b border-white/15 pb-6">
               <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D71920] mb-1">Customer Support</p>
               <h1 className="text-3xl sm:text-4xl font-black tracking-tight">Contact Us</h1>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
               <div className="bg-[#161616] border border-white/15 p-6 sm:p-8 space-y-6">
                  <h2 className="text-lg font-extrabold tracking-tight">Send a Message</h2>

                  <form onSubmit={handleSubmit} className="space-y-4">
                     <Input
                        id="contact-subject"
                        label="Subject"
                        name="subject"
                        placeholder="Order inquiry, sizing help..."
                        value={formData.subject}
                        onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                        required
                        maxLength={200}
                     />

                     <div className="space-y-2">
                        <label htmlFor="contact-message" className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-white/70">
                           Message
                        </label>
                        <textarea
                           id="contact-message"
                           name="message"
                           placeholder="How can we help?"
                           value={formData.message}
                           onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                           required
                           maxLength={2000}
                           rows={6}
                           className="w-full border border-white/20 bg-[#1C1C1C] px-4 py-3 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#D71920] resize-none"
                        />
                        <p className="text-[11px] text-white/45">{formData.message.length}/2000 characters</p>
                     </div>

                     {status.message && (
                        <div className={`p-3.5 border text-xs font-semibold ${
                           status.type === 'success'
                              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                              : 'border-[#D71920] bg-[#D71920]/15 text-white'
                        }`}>
                           {status.message}
                        </div>
                     )}

                     <button type="submit" disabled={loading} className="btn-brand w-full">
                        <Send size={15} />
                        {loading ? 'Sending...' : 'Send Message'}
                     </button>
                  </form>

                  <div className="pt-6 border-t border-white/15 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-white/65">
                     <div>
                        <p className="font-bold text-white uppercase tracking-wider mb-1">Our Store</p>
                        <p>New Bus Stand, Near BOC Bank, Anuradhapura</p>
                     </div>
                     <div>
                        <p className="font-bold text-white uppercase tracking-wider mb-1">Phone & WhatsApp</p>
                        <a href="tel:0720902629" className="hover:text-white underline block">072 090 2629</a>
                        <a href="https://wa.me/94720902629" target="_blank" rel="noopener noreferrer" className="hover:text-white underline block mt-1">Chat on WhatsApp</a>
                     </div>
                     <div className="sm:col-span-2">
                        <p className="font-bold text-white uppercase tracking-wider mb-2">Follow Us</p>
                        <SocialLinks showHandle />
                     </div>
                  </div>
               </div>

               <div className="space-y-4">
                  <h2 className="text-lg font-extrabold tracking-tight flex items-center gap-2">
                     <MessageSquare size={18} className="text-[#D71920]" />
                     My Messages
                  </h2>

                  {loadingMessages ? (
                     <p className="text-xs text-white/50 py-8">Loading messages...</p>
                  ) : myMessages.length === 0 ? (
                     <div className="bg-[#161616] border border-white/15 p-10 text-center">
                        <p className="text-xs text-white/55">No messages yet. Send us a note and we'll respond promptly.</p>
                     </div>
                  ) : (
                     <div className="space-y-4 max-h-[560px] overflow-y-auto pr-1">
                        {myMessages.map((msg) => (
                           <div key={msg._id} className="bg-[#161616] border border-white/15 p-5 space-y-3">
                              <div className="flex justify-between items-start gap-2">
                                 <h3 className="text-sm font-bold text-white">{msg.subject}</h3>
                                 <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-white/10 text-white/80">
                                    {msg.status}
                                 </span>
                              </div>
                              <p className="text-xs text-white/75 leading-relaxed">{msg.message}</p>
                              {msg.adminReply && (
                                 <div className="bg-[#1C1C1C] border-l-2 border-[#D71920] p-3.5">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#D71920] mb-1">Support Reply</p>
                                    <p className="text-xs text-white/85">{msg.adminReply}</p>
                                 </div>
                              )}
                              <p className="text-[10px] text-white/40">Sent {new Date(msg.createdAt).toLocaleDateString()}</p>
                           </div>
                        ))}
                     </div>
                  )}
               </div>
            </div>
         </div>
      </div>
   );
}
