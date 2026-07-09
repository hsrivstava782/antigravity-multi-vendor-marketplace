import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { Mail, Lock, User, Phone, ShoppingBag, Loader2, ArrowRight, ArrowLeft } from 'lucide-react';
import { authStart, authSuccess, authFail } from '../../store/slices/authSlice';
import api from '../../services/api';
import type { RootState } from '../../store/store';
import { CATEGORIES } from '../../utils/constants';

const RegisterForm: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { loading } = useSelector((state: RootState) => state.auth);

  const [step, setStep] = useState(1);
  const [userType, setUserType] = useState<'buyer' | 'seller'>('buyer');
  
  const { register, handleSubmit, watch, formState: { errors } } = useForm();
  const passwordVal = watch('password');

  const handleNextStep = (e: React.MouseEvent) => {
    e.preventDefault();
    if (userType === 'seller') {
      setStep(2);
    } else {
      handleSubmit(onSubmit)();
    }
  };

  const onSubmit = async (data: any) => {
    dispatch(authStart());
    try {
      const payload = {
        email: data.email,
        password: data.password,
        firstName: data.firstName,
        lastName: data.lastName,
        userType,
        // Seller details if seller
        ...(userType === 'seller' && {
          shopName: data.shopName,
          shopDescription: data.shopDescription,
          category: data.category,
          bankAccount: data.bankAccount,
          panNumber: data.panNumber,
          gstNumber: data.gstNumber
        })
      };

      const response = await api.post('/auth/register', payload);

      if (response.data.success) {
        dispatch(authSuccess({
          token: response.data.token,
          user: response.data.user
        }));
        toast.success(`Welcome to Antigravity, ${response.data.user.firstName}!`);
        
        if (userType === 'seller') {
          navigate('/seller');
        } else {
          navigate('/');
        }
      }
    } catch (error: any) {
      const msg = error.response?.data?.message || 'Registration failed. Please try again.';
      dispatch(authFail(msg));
      toast.error(msg);
    }
  };

  return (
    <div className="w-full max-w-lg p-8 rounded-2xl glass-panel shadow-glass text-slate-200">
      <div className="text-center mb-6">
        <h2 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-brand-400 to-indigo-300 bg-clip-text text-transparent">
          Create Account
        </h2>
        <p className="text-slate-400 text-xs mt-1.5">Join the 5% low-commission marketplace</p>
      </div>

      {/* Role Selection Tabs */}
      {step === 1 && (
        <div className="flex bg-slate-950 p-1 rounded-xl mb-6 border border-slate-800">
          <button
            type="button"
            onClick={() => setUserType('buyer')}
            className={`flex-1 py-2 rounded-lg text-xs font-semibold tracking-wider transition ${userType === 'buyer' ? 'bg-brand-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
          >
            BUYER ACCOUNT
          </button>
          <button
            type="button"
            onClick={() => setUserType('seller')}
            className={`flex-1 py-2 rounded-lg text-xs font-semibold tracking-wider transition ${userType === 'seller' ? 'bg-brand-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
          >
            SELLER ACCOUNT (5% FEE)
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {step === 1 ? (
          <>
            {/* Step 1: Basic Info */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  First Name
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-3.5 text-slate-500">
                    <User size={15} />
                  </span>
                  <input
                    type="text"
                    placeholder="John"
                    {...register('firstName', { required: 'Required' })}
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl glass-input text-sm"
                  />
                </div>
                {errors.firstName && <p className="text-red-400 text-xs mt-1">Required</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Last Name
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-3.5 text-slate-500">
                    <User size={15} />
                  </span>
                  <input
                    type="text"
                    placeholder="Doe"
                    {...register('lastName', { required: 'Required' })}
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl glass-input text-sm"
                  />
                </div>
                {errors.lastName && <p className="text-red-400 text-xs mt-1">Required</p>}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Email Address
              </label>
              <div className="relative">
                <span className="absolute left-3 top-3.5 text-slate-500">
                  <Mail size={15} />
                </span>
                <input
                  type="email"
                  placeholder="john@example.com"
                  {...register('email', { 
                    required: 'Email is required',
                    pattern: { value: /^\S+@\S+$/i, message: 'Invalid email' }
                  })}
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl glass-input text-sm"
                />
              </div>
              {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email.message as string}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Password
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-3.5 text-slate-500">
                    <Lock size={15} />
                  </span>
                  <input
                    type="password"
                    placeholder="••••••••"
                    {...register('password', { 
                      required: 'Required',
                      minLength: { value: 6, message: 'Min 6 chars' }
                    })}
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl glass-input text-sm"
                  />
                </div>
                {errors.password && <p className="text-red-400 text-xs mt-1">{errors.password.message as string}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Confirm Password
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-3.5 text-slate-500">
                    <Lock size={15} />
                  </span>
                  <input
                    type="password"
                    placeholder="••••••••"
                    {...register('confirmPassword', { 
                      required: 'Required',
                      validate: val => val === passwordVal || 'Passwords do not match'
                    })}
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl glass-input text-sm"
                  />
                </div>
                {errors.confirmPassword && <p className="text-red-400 text-xs mt-1">{errors.confirmPassword.message as string}</p>}
              </div>
            </div>

            <button
              onClick={handleNextStep}
              className="w-full py-3 mt-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm tracking-wide transition shadow-lg shadow-brand-600/35 flex items-center justify-center gap-1.5"
            >
              {userType === 'seller' ? (
                <>
                  Next Step <ArrowRight size={15} />
                </>
              ) : (
                'Create Account'
              )}
            </button>
          </>
        ) : (
          <>
            {/* Step 2: Seller Business Details */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Shop Name
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-3.5 text-slate-500">
                    <ShoppingBag size={15} />
                  </span>
                  <input
                    type="text"
                    placeholder="Gadget Depot"
                    {...register('shopName', { required: 'Shop name is required' })}
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl glass-input text-sm"
                  />
                </div>
                {errors.shopName && <p className="text-red-400 text-xs mt-1">Required</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Business Category
                </label>
                <select
                  {...register('category', { required: 'Category is required' })}
                  className="w-full px-3 py-2.5 rounded-xl glass-input text-sm"
                >
                  {CATEGORIES.filter(c => c.value !== 'all').map(cat => (
                    <option key={cat.value} value={cat.value} className="bg-slate-900 text-white">
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Shop Description
              </label>
              <textarea
                placeholder="Briefly describe what your shop sells..."
                rows={2}
                {...register('shopDescription')}
                className="w-full px-4 py-2.5 rounded-xl glass-input text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  PAN Number
                </label>
                <input
                  type="text"
                  placeholder="ABCDE1234F"
                  {...register('panNumber', { required: 'PAN is required' })}
                  className="w-full px-4 py-2.5 rounded-xl glass-input text-sm uppercase"
                />
                {errors.panNumber && <p className="text-red-400 text-xs mt-1">Required</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  GST Number
                </label>
                <input
                  type="text"
                  placeholder="22AAAAA1111A1Z1"
                  {...register('gstNumber', { required: 'GST is required' })}
                  className="w-full px-4 py-2.5 rounded-xl glass-input text-sm uppercase"
                />
                {errors.gstNumber && <p className="text-red-400 text-xs mt-1">Required</p>}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Bank Account Number (IFSC)
              </label>
              <input
                type="text"
                placeholder="1234567890 (HDFC0000123)"
                {...register('bankAccount', { required: 'Bank info is required' })}
                className="w-full px-4 py-2.5 rounded-xl glass-input text-sm"
              />
              {errors.bankAccount && <p className="text-red-400 text-xs mt-1">Required</p>}
            </div>

            <div className="flex gap-4 mt-4">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="flex-1 py-3 rounded-xl border border-slate-800 hover:bg-slate-800 text-slate-300 font-bold text-sm tracking-wide transition flex items-center justify-center gap-1.5"
              >
                <ArrowLeft size={15} /> Back
              </button>
              
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm tracking-wide transition shadow-lg shadow-brand-600/35 flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 size={15} className="animate-spin" /> Submitting...
                  </>
                ) : (
                  'Submit Application'
                )}
              </button>
            </div>
          </>
        )}
      </form>

      <div className="text-center mt-6 pt-6 border-t border-slate-800/80 text-xs text-slate-400">
        Already have an account?{' '}
        <Link to="/login" className="text-brand-400 hover:text-brand-300 font-bold">
          Sign In
        </Link>
      </div>
    </div>
  );
};

export default RegisterForm;
