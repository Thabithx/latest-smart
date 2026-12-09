import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';
import Meta from '../components/ui/Meta';
import { ArrowRight } from 'lucide-react';

export function Register() {
   const [formData, setFormData] = useState({
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      confirmPassword: ''
   });
   const [loading, setLoading] = useState(false);
   const [error, setError] = useState('');
   const navigate = useNavigate();
   const { register } = useAuth();

   const handleChange = (e) => {
      setFormData({ ...formData, [e.target.name]: e.target.value });
   };

   const handleSubmit = async (e) => {
      e.preventDefault();
      if (formData.password !== formData.confirmPassword) {
         return setError('Passwords do not match');
      }

      setLoading(true);
      setError('');

      const result = await register(
         `${formData.firstName} ${formData.lastName}`,
         formData.email,
         formData.password
      );

      if (result.success) {
         navigate('/profile');
      } else {
         setError(result.message);
         setLoading(false);
      }
   };

   return (
      <div className="min-h-[calc(100vh-8rem)] bg-[#1C1C1C] text-white flex items-center justify-center px-4 py-14 sm:py-20">
         <Meta title="Create Account" noindex />

         <div className="w-full max-w-md bg-[#161616] border border-white/15 p-6 sm:p-10 space-y-8">
            <div className="space-y-2">
               <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D71920]">
                  Join <span className="text-[#D71920]">L</span>atest Smart
               </p>
               <h1 className="text-3xl font-black tracking-tight text-white">Create Account</h1>
               <p className="text-xs text-white/55">Fast checkout, order tracking, and saved shipping addresses.</p>
            </div>

            {error && (
               <div role="alert" className="p-3.5 border border-[#D71920] bg-[#D71920]/15 text-xs font-semibold text-white">
                  {error}
               </div>
            )}

            <form className="space-y-4" onSubmit={handleSubmit}>
               <div className="grid grid-cols-2 gap-3">
                  <Input
                     id="reg-first"
                     label="First Name"
                     name="firstName"
                     placeholder="First Name"
                     value={formData.firstName}
                     onChange={handleChange}
                     required
                  />
                  <Input
                     id="reg-last"
                     label="Last Name"
                     name="lastName"
                     placeholder="Last Name"
                     value={formData.lastName}
                     onChange={handleChange}
                     required
                  />
               </div>
               <Input
                  id="reg-email"
                  label="Email Address"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
               />
               <Input
                  id="reg-password"
                  label="Password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Min 6 characters"
                  value={formData.password}
                  onChange={handleChange}
                  required
               />
               <Input
                  id="reg-confirm"
                  label="Confirm Password"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Re-enter password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
               />

               <p className="text-[11px] text-white/45 leading-relaxed">
                  By creating an account, you agree to our{' '}
                  <Link to="/terms-and-conditions" className="text-white underline">Terms</Link> and{' '}
                  <Link to="/privacy-policy" className="text-white underline">Privacy Policy</Link>.
               </p>

               <button className="btn-brand w-full min-h-[50px]" type="submit" disabled={loading}>
                  {loading ? 'Creating Account...' : <>Create Account <ArrowRight size={15} /></>}
               </button>
            </form>

            <div className="pt-6 border-t border-white/15 text-center space-y-3">
               <p className="text-xs text-white/55">Already have an account?</p>
               <Link to="/login" className="btn-brand-outline w-full">
                  Sign In
               </Link>
            </div>
         </div>
      </div>
   );
}
