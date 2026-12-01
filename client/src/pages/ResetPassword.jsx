import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import api from '../services/api';
import Meta from '../components/ui/Meta';
import { ChevronLeft } from 'lucide-react';

export default function ResetPassword() {
   const [code, setCode] = useState('');
   const [password, setPassword] = useState('');
   const [confirmPassword, setConfirmPassword] = useState('');
   const [loading, setLoading] = useState(false);
   const [error, setError] = useState('');
   const navigate = useNavigate();

   const handleSubmit = async (e) => {
      e.preventDefault();
      if (password !== confirmPassword) {
         return setError('Passwords do not match.');
      }

      setLoading(true);
      setError('');

      try {
         const res = await api.put(`/auth/resetpassword/${code}`, { password });
         if (res.data.success) {
            navigate('/login', { state: { message: 'Password reset successful.' } });
         }
      } catch (err) {
         setError(err.response?.data?.message || 'Invalid or expired verification code.');
      } finally {
         setLoading(false);
      }
   };

   return (
      <div className="min-h-[calc(100vh-8rem)] bg-[#1C1C1C] text-white flex items-center justify-center px-4 py-16">
         <Meta title="Reset Password | Latest Smart" />

         <div className="w-full max-w-md bg-[#161616] border border-white/15 p-6 sm:p-10 space-y-8">
            <Link to="/forgot-password" className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/60 hover:text-white">
               <ChevronLeft size={14} /> Back
            </Link>

            <div className="space-y-2">
               <h1 className="text-3xl font-extrabold tracking-tight">Set New Password</h1>
               <p className="text-xs text-white/55">Enter your 6-digit verification code and choose a new password.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
               <Input
                  id="reset-code"
                  label="Verification Code"
                  placeholder="6-Digit Code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
               />
               <Input
                  id="reset-pass"
                  label="New Password"
                  type="password"
                  placeholder="Min 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
               />
               <Input
                  id="reset-confirm"
                  label="Confirm Password"
                  type="password"
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
               />

               {error && <p className="text-xs font-semibold text-[#E53935]">{error}</p>}

               <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Updating...' : 'Update Password'}
               </Button>
            </form>
         </div>
      </div>
   );
}
