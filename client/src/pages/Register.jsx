import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';
import { AccountStage } from '../components/ui/AccountStage';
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
      <AccountStage name={`${formData.firstName} ${formData.lastName}`}>
         <Meta title="Create Account" noindex />

         <div className="w-full max-w-md space-y-8">
            <div className="space-y-2">
               <h1 className="text-3xl font-black tracking-tight text-white">Your card awaits</h1>
               <p className="text-xs text-white/55">Enter your name to have it engraved.</p>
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
                  {loading ? 'Creating Account...' : <>Create my account <ArrowRight size={15} /></>}
               </button>
            </form>

            <div className="pt-6 border-t border-white/15 text-center space-y-3">
               <p className="text-xs text-white/55">Already have an account?</p>
               <Link to="/login" className="btn-brand-outline w-full">
                  Sign In
               </Link>
            </div>
         </div>
      </AccountStage>
   );
}
