import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { Mail, Lock, Eye, EyeOff, Loader2 } from 'lucide-react';
import { authStart, authSuccess, authFail } from '../../store/slices/authSlice';
import api from '../../services/api';
import type { RootState } from '../../store/store';

const LoginForm: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { loading } = useSelector((state: RootState) => state.auth);
  
  const [showPassword, setShowPassword] = useState(false);
  
  const { register, handleSubmit, formState: { errors } } = useForm();

  // Redirect after login
  const from = (location.state as any)?.from?.pathname || '/';

  const onSubmit = async (data: any) => {
    dispatch(authStart());
    try {
      const response = await api.post('/auth/login', {
        email: data.email,
        password: data.password
      });

      if (response.data.success) {
        dispatch(authSuccess({
          token: response.data.token,
          user: response.data.user
        }));
        toast.success(`Welcome back, ${response.data.user.firstName}!`);
        
        // Route dashboard depending on userType
        if (response.data.user.userType === 'seller') {
          navigate('/seller');
        } else if (response.data.user.userType === 'admin') {
          navigate('/admin');
        } else {
          navigate(from, { replace: true });
        }
      }
    } catch (error: any) {
      const msg = error.response?.data?.message || 'Login failed. Please check credentials.';
      dispatch(authFail(msg));
      toast.error(msg);
    }
  };

  return (
    <div className="w-full max-w-md p-8 rounded-2xl glass-panel shadow-glass text-slate-200">
      <div className="text-center mb-6">
        <h2 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-brand-400 to-indigo-300 bg-clip-text text-transparent">
          Welcome Back
        </h2>
        <p className="text-slate-400 text-xs mt-1.5">Access your Antigravity account</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Email */}
        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
            Email Address
          </label>
          <div className="relative">
            <span className="absolute left-3 top-3.5 text-slate-500">
              <Mail size={16} />
            </span>
            <input
              type="email"
              placeholder="you@example.com"
              {...register('email', { 
                required: 'Email address is required',
                pattern: {
                  value: /^\S+@\S+$/i,
                  message: 'Invalid email address'
                }
              })}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl glass-input text-sm"
            />
          </div>
          {errors.email && (
            <p className="text-red-400 text-xs mt-1">{errors.email.message as string}</p>
          )}
        </div>

        {/* Password */}
        <div>
          <div className="flex justify-between items-center mb-1">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Password
            </label>
            <Link to="/forgot-password" className="text-xs text-brand-400 hover:text-brand-300">
              Forgot?
            </Link>
          </div>
          <div className="relative">
            <span className="absolute left-3 top-3.5 text-slate-500">
              <Lock size={16} />
            </span>
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              {...register('password', { 
                required: 'Password is required',
                minLength: { value: 6, message: 'Password must be at least 6 characters' }
              })}
              className="w-full pl-10 pr-10 py-2.5 rounded-xl glass-input text-sm"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-200"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {errors.password && (
            <p className="text-red-400 text-xs mt-1">{errors.password.message as string}</p>
          )}
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 mt-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm tracking-wide transition shadow-lg shadow-brand-600/35 hover:shadow-brand-600/40 flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? (
            <>
              <Loader2 size={16} className="animate-spin" /> Logging in...
            </>
          ) : (
            'Sign In'
          )}
        </button>
      </form>

      <div className="text-center mt-6 pt-6 border-t border-slate-800/80 text-xs text-slate-400">
        New to Antigravity?{' '}
        <Link to="/register" className="text-brand-400 hover:text-brand-300 font-bold">
          Create account
        </Link>
      </div>
    </div>
  );
};

export default LoginForm;
