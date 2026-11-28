import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import BrandLogo from '../components/common/BrandLogo';
import {
  HiOutlineMail, HiOutlineLockClosed, HiOutlineEye, HiOutlineEyeOff,
  HiOutlineUser, HiOutlinePhone, HiOutlineIdentification, HiOutlineAcademicCap,
  HiOutlineCheckCircle, HiOutlineX, HiOutlineExclamationCircle
} from 'react-icons/hi';
import api from '../api/axios';
import { validatePassword, getPasswordStrength } from '../utils/passwordValidator';
import {
  validateEmail,
  validateFullName,
  validatePhone,
  validateDocumentFile
} from '../utils/validators';
import PasswordRequirementsList from '../components/common/PasswordRequirementsList';
import InstituteAutocomplete from '../components/common/InstituteAutocomplete';

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    role: 'STUDENT',
    education: ''
  });
  const [selectedInstitute, setSelectedInstitute] = useState(null);
  const [degreeSpecialization, setDegreeSpecialization] = useState('');
  const [idCardPath, setIdCardPath] = useState('');
  const [uploadingId, setUploadingId] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const { register } = useAuth();

  const validateField = (name, value) => {
    switch (name) {
      case 'fullName':
        return validateFullName(value).error;
      case 'email':
        return validateEmail(value).error;
      case 'phone':
        return validatePhone(value).error;
      case 'education':
        if (!selectedInstitute) return 'Please search and select your institution from the directory';
        return '';
      case 'password': {
        const res = validatePassword(value);
        return res.isValid ? '' : res.message;
      }
      case 'confirmPassword':
        if (!value) return 'Please confirm your password';
        if (value !== formData.password) return 'Passwords do not match';
        return '';
      default:
        return '';
    }
  };

  const validateAll = () => {
    const newErrors = {
      fullName: validateField('fullName', formData.fullName),
      email: validateField('email', formData.email),
      phone: validateField('phone', formData.phone),
      education: !selectedInstitute ? 'Please search and select your institution from the directory' : '',
      password: validateField('password', formData.password),
      confirmPassword: validateField('confirmPassword', formData.confirmPassword)
    };

    setErrors(newErrors);
    return !Object.values(newErrors).some(err => err);
  };

  const handleInstituteChange = (inst) => {
    setSelectedInstitute(inst);
    if (inst) {
      setFormData(prev => ({ ...prev, education: inst.name }));
      setErrors(prev => ({ ...prev, education: '' }));
    } else {
      setFormData(prev => ({ ...prev, education: '' }));
      if (touched.education) {
        setErrors(prev => ({ ...prev, education: 'Please search and select your institution from the directory' }));
      }
    }
  };

  const handleBlur = (field) => {
    setTouched(prev => ({ ...prev, [field]: true }));
    const errorMsg = validateField(field, formData[field]);
    setErrors(prev => ({ ...prev, [field]: errorMsg }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    if (touched[name]) {
      const errorMsg = validateField(name, value);
      setErrors(prev => ({ ...prev, [name]: errorMsg }));
    }

    // Dynamic cross-validation for confirmPassword when password changes
    if (name === 'password' && touched.confirmPassword) {
      if (formData.confirmPassword && formData.confirmPassword !== value) {
        setErrors(prev => ({ ...prev, confirmPassword: 'Passwords do not match' }));
      } else if (formData.confirmPassword) {
        setErrors(prev => ({ ...prev, confirmPassword: '' }));
      }
    }
  };

  const handleIdCardUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fileValidation = validateDocumentFile(file, {
      maxSizeMB: 10,
      allowedExtensions: ['.pdf', '.docx', '.doc', '.jpg', '.jpeg', '.png']
    });

    if (!fileValidation.isValid) {
      toast.error(fileValidation.error);
      return;
    }

    const fileData = new FormData();
    fileData.append('file', file);

    setUploadingId(true);
    try {
      const res = await api.post('/auth/register/id-card', fileData, {
        headers: { 'Content-Type': undefined },
      });
      setIdCardPath(res.data.idCardPath);
      toast.success('Credential document uploaded');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to upload document. You can still register without it.';
      toast.error(msg);
    } finally {
      setUploadingId(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({
      fullName: true,
      email: true,
      phone: true,
      education: true,
      password: true,
      confirmPassword: true
    });

    if (!validateAll()) {
      toast.error('Please resolve the highlighted errors before submitting');
      return;
    }

    setLoading(true);
    try {
      const educationDisplay = degreeSpecialization.trim()
        ? `${selectedInstitute.name} (${degreeSpecialization.trim()})`
        : selectedInstitute.name;

      await register(
        formData.fullName.trim(),
        formData.email.trim(),
        formData.password,
        formData.phone.trim(),
        formData.role,
        idCardPath || null,
        educationDisplay,
        selectedInstitute?.id || null
      );
      toast.success('Registration successful. Welcome to InterviewIQ.');
    } catch (err) {
      const message = err.response?.data?.message || 'Registration failed';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const strength = getPasswordStrength(formData.password);

  return (
    <div className="min-h-screen bg-[#FAFAFC] flex items-center justify-center py-12 px-4 selection:bg-blue-100 relative overflow-hidden">
      
      {/* Ambient Glow */}
      <div className="absolute inset-0 top-0 h-[520px] bg-[radial-gradient(ellipse_60%_50%_at_50%_-10%,rgba(59,130,246,0.1),rgba(255,255,255,0))] pointer-events-none" />

      <div className="w-full max-w-md animate-fade-in space-y-6 relative z-10">
        
        {/* Header */}
        <div className="text-center space-y-1">
          <Link to="/" className="inline-flex items-center gap-2 mb-2 group">
            <BrandLogo size="md" showWordmark={true} showTagline={false} />
          </Link>
          <h1 className="text-lg font-semibold text-slate-900">Create candidate account</h1>
          <p className="text-xs text-slate-500">Register for adaptive placement simulation and proctored testing</p>
        </div>

        {/* Card */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-6 sm:p-7 shadow-card space-y-5">
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            
            {/* Role Selection */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Account role
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, role: 'STUDENT' }))}
                  className={`py-2 px-3 rounded-lg border text-xs font-medium transition-all flex flex-col items-center gap-0.5 ${
                    formData.role === 'STUDENT'
                      ? 'border-blue-600 bg-blue-50/60 text-blue-900 ring-1 ring-blue-500/20 shadow-xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:bg-blue-50/20'
                  }`}
                >
                  <span className="font-semibold">Student candidate</span>
                  <span className="text-[10px] text-slate-500 font-normal">Placement prep</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, role: 'MENTOR' }))}
                  className={`py-2 px-3 rounded-lg border text-xs font-medium transition-all flex flex-col items-center gap-0.5 ${
                    formData.role === 'MENTOR'
                      ? 'border-indigo-600 bg-indigo-50/60 text-indigo-900 ring-1 ring-indigo-500/20 shadow-xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50/20'
                  }`}
                >
                  <span className="font-semibold">Mentor / Evaluator</span>
                  <span className="text-[10px] text-slate-500 font-normal">Cohort audit</span>
                </button>
              </div>
            </div>

            {/* Full Name */}
            <div>
              <label htmlFor="reg-name" className="block text-xs font-medium text-slate-700 mb-1">
                Full name <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <HiOutlineUser className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5 pointer-events-none" />
                <input
                  id="reg-name"
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  onBlur={() => handleBlur('fullName')}
                  placeholder="Alex Morgan"
                  autoComplete="name"
                  aria-invalid={!!(touched.fullName && errors.fullName)}
                  aria-describedby={errors.fullName ? 'reg-name-error' : undefined}
                  className={`w-full pl-8 pr-3 py-1.5 rounded border text-xs text-slate-900 placeholder-slate-400 focus:outline-none transition-colors ${
                    touched.fullName && errors.fullName
                      ? 'border-red-500 bg-red-50/20 focus:border-red-500'
                      : 'border-slate-200 bg-white focus:border-slate-400'
                  }`}
                  required
                />
              </div>
              {touched.fullName && errors.fullName && (
                <p id="reg-name-error" className="mt-1 text-[11px] text-red-600 flex items-center gap-1 font-mono">
                  <HiOutlineExclamationCircle className="w-3 h-3 flex-shrink-0" />
                  <span>{errors.fullName}</span>
                </p>
              )}
            </div>

            {/* Email & Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="reg-email" className="block text-xs font-medium text-slate-700 mb-1">
                  Email address <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <HiOutlineMail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5 pointer-events-none" />
                  <input
                    id="reg-email"
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    onBlur={() => handleBlur('email')}
                    placeholder="alex@domain.com"
                    autoComplete="email"
                    aria-invalid={!!(touched.email && errors.email)}
                    aria-describedby={errors.email ? 'reg-email-error' : undefined}
                    className={`w-full pl-8 pr-3 py-1.5 rounded border text-xs text-slate-900 placeholder-slate-400 focus:outline-none transition-colors ${
                      touched.email && errors.email
                        ? 'border-red-500 bg-red-50/20 focus:border-red-500'
                        : 'border-slate-200 bg-white focus:border-slate-400'
                    }`}
                    required
                  />
                </div>
                {touched.email && errors.email && (
                  <p id="reg-email-error" className="mt-1 text-[11px] text-red-600 flex items-center gap-1 font-mono">
                    <HiOutlineExclamationCircle className="w-3 h-3 flex-shrink-0" />
                    <span>{errors.email}</span>
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="reg-phone" className="block text-xs font-medium text-slate-700 mb-1">
                  Phone (Optional)
                </label>
                <div className="relative">
                  <HiOutlinePhone className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5 pointer-events-none" />
                  <input
                    id="reg-phone"
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    onBlur={() => handleBlur('phone')}
                    placeholder="+91 9876543210"
                    autoComplete="tel"
                    aria-invalid={!!(touched.phone && errors.phone)}
                    aria-describedby={errors.phone ? 'reg-phone-error' : undefined}
                    className={`w-full pl-8 pr-3 py-1.5 rounded border text-xs text-slate-900 placeholder-slate-400 focus:outline-none transition-colors ${
                      touched.phone && errors.phone
                        ? 'border-red-500 bg-red-50/20 focus:border-red-500'
                        : 'border-slate-200 bg-white focus:border-slate-400'
                    }`}
                  />
                </div>
                {touched.phone && errors.phone && (
                  <p id="reg-phone-error" className="mt-1 text-[11px] text-red-600 flex items-center gap-1 font-mono">
                    <HiOutlineExclamationCircle className="w-3 h-3 flex-shrink-0" />
                    <span>{errors.phone}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Education / Institution Autocomplete */}
            <div className="space-y-2">
              <div>
                <label htmlFor="institute-autocomplete" className="block text-xs font-medium text-slate-700 mb-1">
                  College / Institution <span className="text-red-500">*</span>
                </label>
                <InstituteAutocomplete
                  value={selectedInstitute}
                  onChange={handleInstituteChange}
                  onBlur={() => handleBlur('education')}
                  error={touched.education && errors.education}
                  userEmail={formData.email}
                  required={true}
                />
                {touched.education && errors.education && (
                  <p id="reg-education-error" className="mt-1 text-[11px] text-red-600 flex items-center gap-1 font-mono">
                    <HiOutlineExclamationCircle className="w-3 h-3 flex-shrink-0" />
                    <span>{errors.education}</span>
                  </p>
                )}
              </div>

              {/* Optional Degree / Specialization Input */}
              {selectedInstitute && (
                <div className="animate-fade-in pl-0.5">
                  <label htmlFor="reg-degree" className="block text-[11px] font-medium text-slate-600 mb-1">
                    Degree &amp; specialization <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    id="reg-degree"
                    type="text"
                    value={degreeSpecialization}
                    onChange={(e) => setDegreeSpecialization(e.target.value)}
                    placeholder="e.g. B.Tech Computer Science, 4th Year"
                    className="w-full px-3 py-1.5 rounded border border-slate-200 bg-white text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-400 transition-colors"
                  />
                </div>
              )}
            </div>

            {/* Password & Confirm */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="reg-password" className="block text-xs font-medium text-slate-700 mb-1">
                  Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <HiOutlineLockClosed className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5 pointer-events-none" />
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    onBlur={() => handleBlur('password')}
                    placeholder="Min 8 chars"
                    autoComplete="new-password"
                    aria-invalid={!!(touched.password && errors.password)}
                    aria-describedby={errors.password ? 'reg-password-error' : undefined}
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
                  <p id="reg-password-error" className="mt-1 text-[11px] text-red-600 flex items-center gap-1 font-mono">
                    <HiOutlineExclamationCircle className="w-3 h-3 flex-shrink-0" />
                    <span>{errors.password}</span>
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="reg-confirm" className="block text-xs font-medium text-slate-700 mb-1">
                  Confirm password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <HiOutlineLockClosed className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5 pointer-events-none" />
                  <input
                    id="reg-confirm"
                    type="password"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    onBlur={() => handleBlur('confirmPassword')}
                    placeholder="Repeat password"
                    autoComplete="new-password"
                    aria-invalid={!!(touched.confirmPassword && errors.confirmPassword)}
                    aria-describedby={errors.confirmPassword ? 'reg-confirm-error' : undefined}
                    className={`w-full pl-8 pr-3 py-1.5 rounded border text-xs text-slate-900 placeholder-slate-400 focus:outline-none transition-colors font-mono ${
                      touched.confirmPassword && errors.confirmPassword
                        ? 'border-red-500 bg-red-50/20 focus:border-red-500'
                        : 'border-slate-200 bg-white focus:border-slate-400'
                    }`}
                    required
                  />
                </div>
                {touched.confirmPassword && errors.confirmPassword && (
                  <p id="reg-confirm-error" className="mt-1 text-[11px] text-red-600 flex items-center gap-1 font-mono">
                    <HiOutlineExclamationCircle className="w-3 h-3 flex-shrink-0" />
                    <span>{errors.confirmPassword}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Password Requirements List */}
            {formData.password && (
              <div className="space-y-1 pt-0.5">
                <div className="flex items-center gap-2">
                  <div className="flex-1 flex gap-1">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className={`h-1 flex-1 rounded-sm transition-all duration-200 ${
                          i <= strength.score ? strength.color : 'bg-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] font-mono text-slate-500">{strength.text}</span>
                </div>
                <PasswordRequirementsList password={formData.password} />
              </div>
            )}

            {/* Institutional ID Upload (Optional) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-slate-700">
                  Institutional credential ({formData.role === 'MENTOR' ? 'Mentor badge' : 'Student ID'})
                </label>
                <span className="text-[10px] font-mono text-slate-400 bg-slate-100 px-1.5 py-0.2 rounded">Optional</span>
              </div>

              {!idCardPath ? (
                <label className="flex flex-col items-center justify-center w-full h-20 border border-dashed border-slate-300 hover:border-slate-400 rounded cursor-pointer bg-slate-50 hover:bg-slate-100/60 transition-colors p-2.5">
                  <div className="flex flex-col items-center justify-center text-center">
                    {uploadingId ? (
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
                        <span className="text-xs text-slate-600">Uploading credential...</span>
                      </div>
                    ) : (
                      <>
                        <HiOutlineIdentification className="w-4 h-4 text-slate-400 mb-0.5" />
                        <p className="text-xs text-slate-700">
                          <span className="font-medium text-slate-900 underline">Browse file</span> or drag here
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                          PDF, DOCX, JPG, PNG up to 10MB
                        </p>
                      </>
                    )}
                  </div>
                  <input
                    type="file"
                    className="hidden"
                    accept=".pdf,.docx,.doc,.jpg,.jpeg,.png"
                    onChange={handleIdCardUpload}
                    disabled={uploadingId}
                  />
                </label>
              ) : (
                <div className="flex items-center justify-between p-2.5 rounded border border-emerald-200 bg-emerald-50/50">
                  <div className="flex items-center gap-2 min-w-0">
                    <HiOutlineCheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span className="text-xs font-mono text-emerald-900 truncate">
                      Document attached
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIdCardPath('')}
                    className="p-1 text-slate-400 hover:text-slate-600 rounded"
                    title="Remove document"
                  >
                    <HiOutlineX className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading || uploadingId}
              className="btn-primary w-full py-2 text-xs font-medium disabled:opacity-50 mt-1"
            >
              {loading ? (
                <>
                  <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Registering...</span>
                </>
              ) : (
                <span>Create candidate account</span>
              )}
            </button>
          </form>

          {/* Login redirect */}
          <div className="pt-3 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-500">
              Already registered?{' '}
              <Link to="/login" className="text-slate-900 font-medium hover:underline">
                Sign in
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
