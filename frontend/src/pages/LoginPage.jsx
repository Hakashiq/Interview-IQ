import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import {
  HiOutlineMail, HiOutlineLockClosed, HiOutlineEye,
  HiOutlineEyeOff, HiOutlineExclamationCircle
} from 'react-icons/hi';
import { validateEmail } from '../utils/validators';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const { login } = useAuth();

  const validateLoginForm = () => {
    const newErrors = {};

    const emailValidation = validateEmail(email);
    if (!emailValidation.isValid) {
      newErrors.email = emailValidation.error;
    }

    if (!password) {
      newErrors.password = 'Password is required';
    } else if (password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleBlur = (field) => {
    setTouched(prev => ({ ...prev, [field]: true }));
    if (field === 'email') {
      const res = validateEmail(email);
      setErrors(prev => ({ ...prev, email: res.isValid ? '' : res.error }));
    } else if (field === 'password') {
      if (!password) {
        setErrors(prev => ({ ...prev, password: 'Password is required' }));
      } else if (password.length < 8) {
        setErrors(prev => ({ ...prev, password: 'Password must be at least 8 characters' }));
      } else {
        setErrors(prev => ({ ...prev, password: '' }));
      }
    }
  };

  const handleEmailChange = (e) => {
    const val = e.target.value;
    setEmail(val);
    if (touched.email) {
      const res = validateEmail(val);
      setErrors(prev => ({ ...prev, email: res.isValid ? '' : res.error }));
    }
  };

  const handlePasswordChange = (e) => {
    const val = e.target.value;
    setPassword(val);
    if (touched.password) {
      if (!val) {
        setErrors(prev => ({ ...prev, password: 'Password is required' }));
      } else if (val.length < 8) {
        setErrors(prev => ({ ...prev, password: 'Password must be at least 8 characters' }));
      } else {
        setErrors(prev => ({ ...prev, password: '' }));
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ email: true, password: true });

    if (!validateLoginForm()) {
      return;
    }

    setLoading(true);
    try {
      await login(email.trim(), password);
      toast.success('Authentication verified');
    } catch (err) {
      const message = err.response?.data?.message || 'Invalid email or password';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFC] flex items-center justify-center py-12 px-4 selection:bg-blue-100 relative overflow-hidden">
      
      {/* Ambient Glow */}
      <div className="absolute inset-0 top-0 h-[480px] bg-[radial-gradient(ellipse_60%_50%_at_50%_-10%,rgba(59,130,246,0.1),rgba(255,255,255,0))] pointer-events-none" />

      <div className="w-full max-w-sm animate-fade-in space-y-6 relative z-10">
        
        {/* Brand Header */}
        <div className="text-center space-y-1">
          <Link to="/" className="inline-flex items-center gap-2 mb-2 group">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-600 border border-blue-500/20 text-white font-mono text-xs font-semibold flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
              IQ
            </div>
            <span className="font-semibold text-base text-slate-900 tracking-tight">InterviewIQ</span>
          </Link>
          <h1 className="text-lg font-semibold text-slate-900">Sign in to your account</h1>
          <p className="text-xs text-slate-500">Access your assessment dashboard and evaluation history</p>
        </div>

        {/* Card Container */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-6 sm:p-7 shadow-card space-y-5">
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            
            {/* Email Field */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="login-email" className="block text-xs font-medium text-slate-700">
                  Email address
                </label>
              </div>
              <div className="relative">
                <HiOutlineMail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5 pointer-events-none" />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={handleEmailChange}
                  onBlur={() => handleBlur('email')}
                  placeholder="candidate@domain.com"
                  autoComplete="email"
                  aria-invalid={!!(touched.email && errors.email)}
                  aria-describedby={errors.email ? 'login-email-error' : undefined}
                  className={`w-full pl-8 pr-3 py-1.5 rounded border text-xs text-slate-900 placeholder-slate-400 focus:outline-none transition-colors ${
                    touched.email && errors.email
                      ? 'border-red-500 bg-red-50/20 focus:border-red-500'
                      : 'border-slate-200 bg-white focus:border-slate-400'
                  }`}
                  required
                />
              </div>
              {touched.email && errors.email && (
                <p id="login-email-error" className="mt-1 text-[11px] text-red-600 flex items-center gap-1 font-mono">
                  <HiOutlineExclamationCircle className="w-3 h-3 flex-shrink-0" />
                  <span>{errors.email}</span>
                </p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="login-password" className="block text-xs font-medium text-slate-700">
                  Password
                </label>
                <button type="button" className="text-[11px] text-slate-500 hover:text-slate-900">
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <HiOutlineLockClosed className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5 pointer-events-none" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={handlePasswordChange}
                  onBlur={() => handleBlur('password')}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  aria-invalid={!!(touched.password && errors.password)}
                  aria-describedby={errors.password ? 'login-password-error' : undefined}
                  className={`w-full pl-8 pr-8 py-1.5 rounded border text-xs text-slate-900 placeholder-slate-400 focus:outline-none transition-colors font-mono ${
                    touched.password && errors.password
                      ? 'border-red-500 bg-red-50/20 focus:border-red-500'
                      : 'border-slate-200 bg-white focus:border-slate-400'
                  }`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                >
                  {showPassword ? <HiOutlineEyeOff className="w-3.5 h-3.5" /> : <HiOutlineEye className="w-3.5 h-3.5" />}
                </button>
              </div>
              {touched.password && errors.password && (
                <p id="login-password-error" className="mt-1 text-[11px] text-red-600 flex items-center gap-1 font-mono">
                  <HiOutlineExclamationCircle className="w-3 h-3 flex-shrink-0" />
                  <span>{errors.password}</span>
                </p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-2 text-xs font-medium mt-1 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <span>Sign in</span>
              )}
            </button>
          </form>

          {/* Registration Link */}
          <div className="pt-3 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-500">
              Don&apos;t have an account?{' '}
              <Link to="/register" className="text-slate-900 font-medium hover:underline">
                Create account
              </Link>
            </p>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-slate-400 text-[11px] font-mono">
          InterviewIQ Assessment Platform
        </p>
      </div>
    </div>
  );
}
