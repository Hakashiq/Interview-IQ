import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import BrandLogo from '../components/common/BrandLogo';
import {
  HiOutlineMail, HiOutlineLockClosed, HiOutlineEye,
  HiOutlineEyeOff, HiOutlineExclamationCircle, HiOutlineSparkles,
  HiOutlineArrowRight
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
    <div className="min-h-screen bg-[#FAFAFC] flex items-center justify-center py-12 px-4 selection:bg-slate-200 relative overflow-hidden">
      
      {/* Ambient Radial Mesh (MeetingIQ style) */}
      <div className="absolute inset-0 top-0 h-[500px] bg-[radial-gradient(ellipse_60%_50%_at_50%_-10%,rgba(59,130,246,0.08),rgba(255,255,255,0))] pointer-events-none" />

      <div className="w-full max-w-sm space-y-6 relative z-10">
        
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2 mb-1 group">
            <BrandLogo size="md" showWordmark={true} showTagline={false} />
          </Link>
          <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-mono font-medium border border-slate-200">
            <HiOutlineSparkles className="w-3 h-3 text-blue-600" />
            <span>SECURE CANDIDATE PORTAL</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Sign in to your account</h1>
          <p className="text-xs text-slate-500">Access your assessment dashboard and evaluation history</p>
        </div>

        {/* Card Container (MeetingIQ Bento Card) */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-7 shadow-card space-y-5">
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            
            {/* Email Field */}
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <HiOutlineMail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 pointer-events-none" />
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
                  className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-xs text-slate-900 placeholder-slate-400 focus:outline-none transition-all ${
                    touched.email && errors.email
                      ? 'border-red-400 bg-red-50/20 focus:border-red-500'
                      : 'border-slate-200 bg-slate-50/50 focus:bg-white focus:border-slate-400'
                  }`}
                  required
                />
              </div>
              {touched.email && errors.email && (
                <p id="login-email-error" className="mt-1.5 text-[11px] text-red-600 flex items-center gap-1 font-mono">
                  <HiOutlineExclamationCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>{errors.email}</span>
                </p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700">
                  Password
                </label>
                <button type="button" className="text-[11px] text-slate-500 hover:text-slate-900 transition-colors">
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <HiOutlineLockClosed className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 pointer-events-none" />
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
                  className={`w-full pl-10 pr-10 py-2.5 rounded-xl border text-xs text-slate-900 placeholder-slate-400 focus:outline-none transition-all font-mono ${
                    touched.password && errors.password
                      ? 'border-red-400 bg-red-50/20 focus:border-red-500'
                      : 'border-slate-200 bg-slate-50/50 focus:bg-white focus:border-slate-400'
                  }`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 transition-colors"
                >
                  {showPassword ? <HiOutlineEyeOff className="w-4 h-4" /> : <HiOutlineEye className="w-4 h-4" />}
                </button>
              </div>
              {touched.password && errors.password && (
                <p id="login-password-error" className="mt-1.5 text-[11px] text-red-600 flex items-center gap-1 font-mono">
                  <HiOutlineExclamationCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>{errors.password}</span>
                </p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-full text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 shadow-card hover:shadow-card-hover transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 mt-2"
            >
              {loading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <HiOutlineArrowRight className="w-3 h-3" />
                </>
              )}
            </button>
          </form>

          {/* Registration Link */}
          <div className="pt-4 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-500">
              Don&apos;t have an account?{' '}
              <Link to="/register" className="text-slate-900 font-semibold hover:underline">
                Create account
              </Link>
            </p>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-slate-400 text-[11px] font-mono">
          InterviewIQ Assessment Platform · v2.5
        </p>
      </div>
    </div>
  );
}
