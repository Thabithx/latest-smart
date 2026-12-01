import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import api from '../services/api';
import Meta from '../components/ui/Meta';
import { ChevronLeft, ShieldCheck } from 'lucide-react';

export default function ForgotPassword() {
   const [email, setEmail] = useState('');
   const [loading, setLoading] = useState(false);
   const [message, setMessage] = useState('');
   const [error, setError] = useState('');

   const handleSubmit = async (e) => {
      e.preventDefault();
      setLoading(true);
      setError('');
      setMessage('');

      try {
         const res = await api.post('/auth/forgotpassword', { email });
         if (res.data.success) {
            setMessage('A verification code has been generated for your account.');
         }
      } catch (err) {
         setError(err.response?.data?.message || 'Failed to initiate password reset.');
      } finally {
         setLoading(false);
      }
   };

   return (
      <div className="min-h-[calc(100vh-8rem)] bg-[#1C1C1C] text-white flex items-center justify-center px-4 py-16">
         <Meta title="Password Recovery | Latest Smart" />

         <div className="w-full max-w-md bg-[#161616] border border-white/15 p-6 sm:p-10 space-y-8">
            <Link to="/login" className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/60 hover:text-white">
               <ChevronLeft size={14} /> Back to Sign In
            </Link>

            <div className="space-y-2">
               <h1 className="text-3xl font-extrabold tracking-tight">Recover Password</h1>
               <p className="text-xs text-white/55">Enter your email to receive a reset verification code.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
               <Input
                  id="forgot-email"
                  label="Registered Email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
               />

               {error && <p className="text-xs font-semibold text-[#E53935]">{error}</p>}
               {message && (
                  <div className="p-4 border border-white/15 bg-[#1C1C1C] space-y-3">
                     <div className="flex items-center gap-2 text-emerald-400">
                        <ShieldCheck size={16} />
                        <p className="text-xs font-bold uppercase tracking-wider">Code Sent</p>
                     </div>
                     <p className="text-xs text-white/70">{message}</p>
                     <Link to="/reset-password" className="inline-block text-xs font-bold text-[#E53935] hover:underline">
                        Proceed to Reset Password →
                     </Link>
                  </div>
               )}

               <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Sending...' : 'Send Reset Code'}
               </Button>
            </form>
         </div>
      </div>
   );
}
