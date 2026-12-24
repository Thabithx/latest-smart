import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';
import { AccountStage } from '../components/ui/AccountStage';
import Meta from '../components/ui/Meta';
import { ArrowRight } from 'lucide-react';

export function Login() {
   const [email, setEmail] = useState('');
   const [password, setPassword] = useState('');
   const [loading, setLoading] = useState(false);
   const [error, setError] = useState('');
   const navigate = useNavigate();
   const [searchParams] = useSearchParams();
   const { login } = useAuth();
   const sessionExpired = searchParams.get('expired') === 'true';
   const nextPath = (() => {
      const n = searchParams.get('next') || '';
      // Only allow internal paths
      return n.startsWith('/') && !n.startsWith('//') && !n.startsWith('/login') ? n : '';
   })();

   const handleSubmit = async (e) => {
      e.preventDefault();
      setLoading(true);
      setError('');

      const result = await login(email, password);

      if (result?.success) {
         const user = result.user;
         const isStaff = Boolean(user?.role && user.role !== 'user');
         if (nextPath && (isStaff || !nextPath.startsWith('/admin'))) {
            navigate(nextPath, { replace: true });
         } else {
            navigate(isStaff ? '/admin' : '/profile', { replace: true });
         }
      } else {
         setError(result?.message || 'Login failed. Please try again.');
         setLoading(false);
      }
   };

   return (
      <AccountStage>
         <Meta title="Sign In" noindex />

         <div className="w-full max-w-md space-y-8">
            <div className="space-y-2">
               <h1 className="text-3xl font-black tracking-tight text-white">Welcome back</h1>
               <p className="text-xs text-white/55">Sign in to view orders, saved details, and faster checkout.</p>
            </div>

            {sessionExpired && !error && (
               <div role="status" className="p-3.5 border border-white/20 bg-white/5 text-xs font-semibold text-white/85">
                  Your session expired. Please sign in again.
               </div>
            )}

            {error && (
               <div role="alert" className="p-3.5 border border-[#D71920] bg-[#D71920]/15 text-xs font-semibold text-white">
                  {error}
               </div>
            )}

            <form className="space-y-5" onSubmit={handleSubmit}>
               <Input
                  id="login-email"
                  label="Email Address"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
               />
               <Input
                  id="login-password"
                  label="Password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
               />

               <div className="flex justify-end">
                  <Link to="/forgot-password" className="text-xs font-semibold text-white/60 hover:text-white transition-colors">
                     Forgot password?
                  </Link>
               </div>

               <button className="btn-brand w-full min-h-[50px]" type="submit" disabled={loading}>
                  {loading ? 'Signing In...' : <>Sign In <ArrowRight size={15} /></>}
               </button>
            </form>

            <div className="pt-6 border-t border-white/15 text-center space-y-3">
               <p className="text-xs text-white/55">Not yet a private client?</p>
               <Link to="/register" className="btn-brand-outline w-full">
                  Claim your card
               </Link>
            </div>
         </div>
      </AccountStage>
   );
}
