import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import AppLayout from '../components/layout/AppLayout';
import api, { getServerBaseUrl } from '../api/axios';
import toast from 'react-hot-toast';
import {
  HiOutlineUser, HiOutlineLockClosed,
  HiOutlineChartBar, HiOutlineClipboardList, HiOutlineTrendingUp,
  HiOutlineCheckCircle, HiOutlineEye, HiOutlineEyeOff,
  HiOutlineCamera, HiOutlineLocationMarker, HiOutlineAcademicCap,
  HiOutlineLink, HiOutlineGlobeAlt, HiOutlineDocumentText,
  HiOutlineExclamationCircle
} from 'react-icons/hi';
import { validatePassword } from '../utils/passwordValidator';
import {
  validateFullName,
  validatePhone,
  validateUrl,
  validateImageFile
} from '../utils/validators';
import PasswordRequirementsList from '../components/common/PasswordRequirementsList';

export default function ProfilePage() {
  const { user } = useAuth();
  const avatarInputRef = useRef(null);

  // Profile fields state
  const [profile, setProfile] = useState({
    fullName: '',
    phone: '',
    education: '',
    address: '',
    githubUrl: '',
    linkedinUrl: '',
    leetcodeUrl: '',
    avatarUrl: ''
  });
  const [profileErrors, setProfileErrors] = useState({});
  const [profileTouched, setProfileTouched] = useState({});

  // Password fields state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordTouched, setPasswordTouched] = useState({});
  const [changingPassword, setChangingPassword] = useState(false);
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);

  // Statistics state
  const [stats, setStats] = useState({ total: 0, avgScore: 0, bestScore: 0 });
  const [savingProfile, setSavingProfile] = useState(false);
  const [importingResume, setImportingResume] = useState(false);

  useEffect(() => {
    const fetchProfileData = async () => {
      try {
        const res = await api.get('/users/profile');
        setProfile(res.data);
      } catch (err) {
        toast.error('Failed to load profile details');
      }
    };

    const fetchStats = async () => {
      try {
        const res = await api.get('/interviews/history');
        const interviews = res.data || [];
        const total = interviews.length;
        const avgScore = total > 0
          ? (interviews.reduce((sum, i) => sum + (i.overallScore || 0), 0) / total).toFixed(1)
          : 0;
        const bestScore = total > 0
          ? Math.max(...interviews.map(i => i.overallScore || 0)).toFixed(1)
          : 0;
        setStats({ total, avgScore, bestScore });
      } catch {
        // Stats unavailable
      }
    };

    fetchProfileData();
    fetchStats();
  }, []);

  const validateProfileFields = () => {
    const errors = {};

    const nameVal = validateFullName(profile.fullName);
    if (!nameVal.isValid) errors.fullName = nameVal.error;

    const phoneVal = validatePhone(profile.phone);
    if (!phoneVal.isValid) errors.phone = phoneVal.error;

    const ghVal = validateUrl(profile.githubUrl, 'GitHub URL');
    if (!ghVal.isValid) errors.githubUrl = ghVal.error;

    const liVal = validateUrl(profile.linkedinUrl, 'LinkedIn URL');
    if (!liVal.isValid) errors.linkedinUrl = liVal.error;

    const lcVal = validateUrl(profile.leetcodeUrl, 'LeetCode URL');
    if (!lcVal.isValid) errors.leetcodeUrl = lcVal.error;

    setProfileErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleProfileBlur = (field) => {
    setProfileTouched(prev => ({ ...prev, [field]: true }));
    let errorMsg = '';
    if (field === 'fullName') errorMsg = validateFullName(profile.fullName).error;
    if (field === 'phone') errorMsg = validatePhone(profile.phone).error;
    if (field === 'githubUrl') errorMsg = validateUrl(profile.githubUrl, 'GitHub URL').error;
    if (field === 'linkedinUrl') errorMsg = validateUrl(profile.linkedinUrl, 'LinkedIn URL').error;
    if (field === 'leetcodeUrl') errorMsg = validateUrl(profile.leetcodeUrl, 'LeetCode URL').error;

    setProfileErrors(prev => ({ ...prev, [field]: errorMsg }));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileTouched({
      fullName: true,
      phone: true,
      githubUrl: true,
      linkedinUrl: true,
      leetcodeUrl: true
    });

    if (!validateProfileFields()) {
      toast.error('Please resolve the highlighted profile errors');
      return;
    }

    setSavingProfile(true);
    try {
      const res = await api.put('/users/profile', {
        fullName: profile.fullName.trim(),
        phone: (profile.phone || '').trim(),
        education: (profile.education || '').trim(),
        address: (profile.address || '').trim(),
        githubUrl: (profile.githubUrl || '').trim(),
        linkedinUrl: (profile.linkedinUrl || '').trim(),
        leetcodeUrl: (profile.leetcodeUrl || '').trim()
      });
      setProfile(res.data);

      const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
      storedUser.fullName = res.data.fullName;
      localStorage.setItem('user', JSON.stringify(storedUser));

      toast.success('Profile details saved');
    } catch (err) {
      toast.error('Failed to save profile details');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarClick = () => {
    avatarInputRef.current?.click();
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateImageFile(file, { maxSizeMB: 5 });
    if (!validation.isValid) {
      toast.error(validation.error);
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    const uploadToastId = toast.loading('Uploading profile avatar...');
    try {
      const res = await api.post('/users/profile/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setProfile(prev => ({ ...prev, avatarUrl: res.data.avatarUrl }));
      toast.success('Profile avatar updated', { id: uploadToastId });
    } catch (err) {
      toast.error('Failed to upload profile picture', { id: uploadToastId });
    }
  };

  const handleImportResume = async () => {
    setImportingResume(true);
    const importToastId = toast.loading('Extracting data from resume...');
    try {
      const res = await api.post('/users/profile/import-resume');
      setProfile(res.data);

      const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
      storedUser.fullName = res.data.fullName;
      localStorage.setItem('user', JSON.stringify(storedUser));

      toast.success('Profile populated from resume', { id: importToastId });
    } catch (err) {
      const msg = err.response?.data?.message || 'Upload a resume first to auto-fill details.';
      toast.error(msg, { id: importToastId });
    } finally {
      setImportingResume(false);
    }
  };

  const validatePasswordForm = () => {
    const errors = {};

    if (!currentPassword) {
      errors.currentPassword = 'Current password is required';
    }

    if (!newPassword) {
      errors.newPassword = 'New password is required';
    } else {
      const val = validatePassword(newPassword);
      if (!val.isValid) {
        errors.newPassword = val.message;
      } else if (newPassword === currentPassword) {
        errors.newPassword = 'New password must be different from current password';
      }
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Please repeat your new password';
    } else if (newPassword !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    setPasswordErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordTouched({ currentPassword: true, newPassword: true, confirmPassword: true });

    if (!validatePasswordForm()) {
      return;
    }

    setChangingPassword(true);
    try {
      await api.put('/auth/change-password', { currentPassword, newPassword });
      toast.success('Password updated successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordErrors({});
      setPasswordTouched({});
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to change password';
      toast.error(msg);
    } finally {
      setChangingPassword(false);
    }
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const getAvatarSrc = () => {
    if (!profile.avatarUrl) return null;
    if (profile.avatarUrl.startsWith('http')) return profile.avatarUrl;
    return `${getServerBaseUrl()}${profile.avatarUrl}`;
  };

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="pb-2 border-b border-slate-200/80">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-mono text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
              ACCOUNT SETTINGS
            </span>
          </div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Candidate Profile &amp; Credentials
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage contact coordinates, verified education credentials, and portfolio links.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          
          {/* Left Column: Avatar & Summary */}
          <div className="lg:col-span-4 space-y-4">
            
            {/* Identity Card */}
            <div className="bg-white border border-slate-200/90 rounded-md p-5 text-center shadow-xs space-y-3">
              <div
                onClick={handleAvatarClick}
                className="group relative w-16 h-16 rounded-full bg-slate-200 text-slate-700 font-mono text-base font-medium flex items-center justify-center mx-auto cursor-pointer overflow-hidden border border-slate-300 transition-colors"
                title="Change profile avatar"
              >
                {getAvatarSrc() ? (
                  <img
                    src={getAvatarSrc()}
                    alt={profile.fullName}
                    className="w-full h-full object-cover group-hover:opacity-75 transition-opacity"
                  />
                ) : (
                  <span>
                    {getInitials(profile.fullName || user?.fullName)}
                  </span>
                )}
                <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white transition-opacity">
                  <HiOutlineCamera className="w-4 h-4" />
                  <span className="text-[9px] font-mono mt-0.5">EDIT</span>
                </div>
              </div>

              <input
                type="file"
                ref={avatarInputRef}
                onChange={handleAvatarChange}
                accept=".jpg,.jpeg,.png,.webp"
                className="hidden"
              />

              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  {profile.fullName || user?.fullName || 'Candidate'}
                </h2>
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  {profile.email || user?.email}
                </p>
                <div className="mt-2">
                  <span className="badge-neutral text-[10px] font-mono">
                    {user?.roles?.[0]?.replace('ROLE_', '') || 'STUDENT'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleImportResume}
                disabled={importingResume}
                className="btn-secondary w-full text-xs py-1.5 flex items-center justify-center gap-1.5"
              >
                <HiOutlineDocumentText className="w-3.5 h-3.5 text-slate-500" />
                <span>{importingResume ? 'Importing...' : 'Auto-fill from CV'}</span>
              </button>
            </div>

            {/* Quick Metrics */}
            <div className="bg-white border border-slate-200/90 rounded-md p-4 shadow-xs space-y-2.5">
              <h3 className="text-xs font-semibold text-slate-900 border-b border-slate-100 pb-1.5">
                Assessment Track Record
              </h3>
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between p-2 rounded border border-slate-200 bg-slate-50">
                  <div className="flex items-center gap-2 text-slate-600">
                    <HiOutlineClipboardList className="w-3.5 h-3.5 text-slate-400" />
                    <span>Completed</span>
                  </div>
                  <span className="font-semibold text-slate-900 font-mono tabular-nums">{stats.total}</span>
                </div>

                <div className="flex items-center justify-between p-2 rounded border border-slate-200 bg-slate-50">
                  <div className="flex items-center gap-2 text-slate-600">
                    <HiOutlineTrendingUp className="w-3.5 h-3.5 text-slate-400" />
                    <span>Average score</span>
                  </div>
                  <span className="font-semibold text-slate-900 font-mono tabular-nums">{stats.avgScore} / 10</span>
                </div>

                <div className="flex items-center justify-between p-2 rounded border border-slate-200 bg-slate-50">
                  <div className="flex items-center gap-2 text-slate-600">
                    <HiOutlineChartBar className="w-3.5 h-3.5 text-slate-400" />
                    <span>Peak score</span>
                  </div>
                  <span className="font-semibold text-slate-900 font-mono tabular-nums">{stats.bestScore} / 10</span>
                </div>
              </div>
            </div>

          </div>

          {/* Right Column: Profile & Security Forms */}
          <div className="lg:col-span-8 space-y-5">
            
            {/* Profile Form */}
            <div className="bg-white border border-slate-200/90 rounded-md p-5 shadow-xs space-y-4">
              <div className="border-b border-slate-100 pb-2.5">
                <h3 className="text-sm font-semibold text-slate-900">Personal &amp; Contact Information</h3>
                <p className="text-xs text-slate-500">Update verified candidate information</p>
              </div>

              <form onSubmit={handleSaveProfile} noValidate className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Full name <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <HiOutlineUser className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5 pointer-events-none" />
                      <input
                        type="text"
                        value={profile.fullName || ''}
                        onChange={(e) => setProfile(prev => ({ ...prev, fullName: e.target.value }))}
                        onBlur={() => handleProfileBlur('fullName')}
                        aria-invalid={!!(profileTouched.fullName && profileErrors.fullName)}
                        className={`w-full pl-8 pr-3 py-1.5 rounded border text-xs text-slate-900 placeholder-slate-400 focus:outline-none transition-colors ${
                          profileTouched.fullName && profileErrors.fullName
                            ? 'border-red-500 bg-red-50/20'
                            : 'border-slate-200 bg-white focus:border-slate-400'
                        }`}
                        placeholder="John Doe"
                        required
                      />
                    </div>
                    {profileTouched.fullName && profileErrors.fullName && (
                      <p className="mt-1 text-[11px] text-red-600 flex items-center gap-1 font-mono">
                        <HiOutlineExclamationCircle className="w-3 h-3 flex-shrink-0" />
                        <span>{profileErrors.fullName}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Phone number
                    </label>
                    <div className="relative">
                      <HiOutlineGlobeAlt className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5 pointer-events-none" />
                      <input
                        type="tel"
                        value={profile.phone || ''}
                        onChange={(e) => setProfile(prev => ({ ...prev, phone: e.target.value }))}
                        onBlur={() => handleProfileBlur('phone')}
                        aria-invalid={!!(profileTouched.phone && profileErrors.phone)}
                        className={`w-full pl-8 pr-3 py-1.5 rounded border text-xs text-slate-900 placeholder-slate-400 focus:outline-none transition-colors ${
                          profileTouched.phone && profileErrors.phone
                            ? 'border-red-500 bg-red-50/20'
                            : 'border-slate-200 bg-white focus:border-slate-400'
                        }`}
                        placeholder="+91 9876543210"
                      />
                    </div>
                    {profileTouched.phone && profileErrors.phone && (
                      <p className="mt-1 text-[11px] text-red-600 flex items-center gap-1 font-mono">
                        <HiOutlineExclamationCircle className="w-3 h-3 flex-shrink-0" />
                        <span>{profileErrors.phone}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Location &amp; address
                  </label>
                  <div className="relative">
                    <HiOutlineLocationMarker className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5 pointer-events-none" />
                    <input
                      type="text"
                      value={profile.address || ''}
                      onChange={(e) => setProfile(prev => ({ ...prev, address: e.target.value }))}
                      className="w-full pl-8 pr-3 py-1.5 rounded border border-slate-200 bg-white text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-400"
                      placeholder="City, State, Country"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Academic background
                  </label>
                  <div className="relative">
                    <HiOutlineAcademicCap className="absolute left-3 top-2.5 text-slate-400 w-3.5 h-3.5 pointer-events-none" />
                    <textarea
                      value={profile.education || ''}
                      onChange={(e) => setProfile(prev => ({ ...prev, education: e.target.value }))}
                      className="w-full pl-8 pr-3 py-2 rounded border border-slate-200 bg-white text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-400 h-16 resize-none leading-relaxed"
                      placeholder="B.Tech Computer Science, IIIT Hyderabad (2022-2026)"
                    />
                  </div>
                </div>

                {/* Portfolios */}
                <div className="pt-2">
                  <h4 className="text-xs font-semibold text-slate-900 border-b border-slate-100 pb-1.5 mb-2.5 flex items-center gap-1.5">
                    <HiOutlineLink className="w-3.5 h-3.5 text-slate-500" />
                    <span>External Engineering Portfolios</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">GitHub URL</label>
                      <input
                        type="url"
                        value={profile.githubUrl || ''}
                        onChange={(e) => setProfile(prev => ({ ...prev, githubUrl: e.target.value }))}
                        onBlur={() => handleProfileBlur('githubUrl')}
                        className={`w-full px-2.5 py-1.5 rounded border text-xs text-slate-900 placeholder-slate-400 focus:outline-none ${
                          profileTouched.githubUrl && profileErrors.githubUrl
                            ? 'border-red-500 bg-red-50/20'
                            : 'border-slate-200 bg-white focus:border-slate-400'
                        }`}
                        placeholder="https://github.com/..."
                      />
                      {profileTouched.githubUrl && profileErrors.githubUrl && (
                        <p className="mt-0.5 text-[10px] text-red-600 font-mono truncate">{profileErrors.githubUrl}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">LinkedIn URL</label>
                      <input
                        type="url"
                        value={profile.linkedinUrl || ''}
                        onChange={(e) => setProfile(prev => ({ ...prev, linkedinUrl: e.target.value }))}
                        onBlur={() => handleProfileBlur('linkedinUrl')}
                        className={`w-full px-2.5 py-1.5 rounded border text-xs text-slate-900 placeholder-slate-400 focus:outline-none ${
                          profileTouched.linkedinUrl && profileErrors.linkedinUrl
                            ? 'border-red-500 bg-red-50/20'
                            : 'border-slate-200 bg-white focus:border-slate-400'
                        }`}
                        placeholder="https://linkedin.com/in/..."
                      />
                      {profileTouched.linkedinUrl && profileErrors.linkedinUrl && (
                        <p className="mt-0.5 text-[10px] text-red-600 font-mono truncate">{profileErrors.linkedinUrl}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">LeetCode URL</label>
                      <input
                        type="url"
                        value={profile.leetcodeUrl || ''}
                        onChange={(e) => setProfile(prev => ({ ...prev, leetcodeUrl: e.target.value }))}
                        onBlur={() => handleProfileBlur('leetcodeUrl')}
                        className={`w-full px-2.5 py-1.5 rounded border text-xs text-slate-900 placeholder-slate-400 focus:outline-none ${
                          profileTouched.leetcodeUrl && profileErrors.leetcodeUrl
                            ? 'border-red-500 bg-red-50/20'
                            : 'border-slate-200 bg-white focus:border-slate-400'
                        }`}
                        placeholder="https://leetcode.com/..."
                      />
                      {profileTouched.leetcodeUrl && profileErrors.leetcodeUrl && (
                        <p className="mt-0.5 text-[10px] text-red-600 font-mono truncate">{profileErrors.leetcodeUrl}</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="btn-primary text-xs py-1.5 px-4"
                  >
                    {savingProfile ? (
                      <>
                        <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <span>Save profile</span>
                    )}
                  </button>
                </div>
              </form>
            </div>

            {/* Change Password Card */}
            <div className="bg-white border border-slate-200/90 rounded-md p-5 shadow-xs space-y-3.5">
              <div className="border-b border-slate-100 pb-2.5">
                <h3 className="text-sm font-semibold text-slate-900">Security Credentials</h3>
                <p className="text-xs text-slate-500">Update account password</p>
              </div>

              <form onSubmit={handleChangePassword} noValidate className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Current password <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showCurrentPass ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full px-3 py-1.5 rounded border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-slate-400 font-mono pr-8"
                      placeholder="Enter current password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPass(!showCurrentPass)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showCurrentPass ? <HiOutlineEyeOff className="w-3.5 h-3.5" /> : <HiOutlineEye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  {passwordTouched.currentPassword && passwordErrors.currentPassword && (
                    <p className="mt-1 text-[11px] text-red-600 flex items-center gap-1 font-mono">
                      <HiOutlineExclamationCircle className="w-3 h-3 flex-shrink-0" />
                      <span>{passwordErrors.currentPassword}</span>
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      New password <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showNewPass ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full px-3 py-1.5 rounded border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-slate-400 font-mono pr-8"
                        placeholder="Min 8 characters"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPass(!showNewPass)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showNewPass ? <HiOutlineEyeOff className="w-3.5 h-3.5" /> : <HiOutlineEye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    {passwordTouched.newPassword && passwordErrors.newPassword && (
                      <p className="mt-1 text-[11px] text-red-600 flex items-center gap-1 font-mono">
                        <HiOutlineExclamationCircle className="w-3 h-3 flex-shrink-0" />
                        <span>{passwordErrors.newPassword}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Repeat new password <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-3 py-1.5 rounded border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-slate-400 font-mono"
                      placeholder="Repeat new password"
                      required
                    />
                    {passwordTouched.confirmPassword && passwordErrors.confirmPassword && (
                      <p className="mt-1 text-[11px] text-red-600 flex items-center gap-1 font-mono">
                        <HiOutlineExclamationCircle className="w-3 h-3 flex-shrink-0" />
                        <span>{passwordErrors.confirmPassword}</span>
                      </p>
                    )}
                  </div>
                </div>

                {newPassword && (
                  <PasswordRequirementsList password={newPassword} />
                )}

                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={changingPassword}
                    className="btn-secondary text-xs py-1.5 px-4"
                  >
                    {changingPassword ? (
                      <>
                        <div className="w-3 h-3 border-2 border-slate-600 border-t-transparent rounded-full animate-spin" />
                        <span>Updating...</span>
                      </>
                    ) : (
                      <span>Update password</span>
                    )}
                  </button>
                </div>
              </form>
            </div>

          </div>

        </div>

      </div>
    </AppLayout>
  );
}
