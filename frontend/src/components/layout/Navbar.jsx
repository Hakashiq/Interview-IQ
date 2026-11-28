import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import {
  HiOutlineBell, HiOutlineSearch, HiOutlineLogout,
  HiOutlineUser, HiOutlineCog, HiOutlineCheck
} from 'react-icons/hi';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [showProfile, setShowProfile] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifications, setNotifications] = useState([]);
  const profileRef = useRef(null);
  const notifRef = useRef(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setShowProfile(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifications(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch notifications
  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const res = await api.get('/notifications');
        setNotifications(res.data || []);
      } catch {
        setNotifications([
          { id: 1, title: 'Session setup complete', message: 'Upload technical CV or select role track to begin screening.', createdAt: new Date().toISOString(), read: false },
        ]);
      }
    };
    fetchNotifications();
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  const handleMarkRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    } catch {
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      toast.success('All notifications marked as read');
    } catch {
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    }
  };

  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diff = Math.floor((now - date) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <header className="sticky top-0 z-20 h-16 bg-white/80 backdrop-blur-md border-b border-slate-200/80 flex-shrink-0">
      <div className="flex items-center justify-between h-full px-4 lg:px-8">
        
        {/* Search Bar - Clean Pill */}
        <div className="hidden sm:flex items-center flex-1 max-w-md">
          <div className="relative w-full">
            <HiOutlineSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              id="navbar-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search interview questions, skills, sessions..."
              className="w-full pl-9 pr-14 py-2 rounded-full bg-slate-100/70 border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/5 transition-all duration-150"
            />
            <kbd className="absolute right-3 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded text-[10px] font-mono text-slate-400 bg-white border border-slate-200 shadow-xs pointer-events-none">
              Ctrl+K
            </kbd>
          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-2.5 ml-auto">
          
          {/* Quick Launch CTA Button */}
          <button
            onClick={() => navigate('/interviews')}
            className="hidden md:inline-flex btn-primary"
          >
            Start Interview
          </button>

          {/* Notifications Dropdown */}
          <div className="relative" ref={notifRef}>
            <button
              id="navbar-notifications-btn"
              onClick={() => {
                setShowNotifications(!showNotifications);
                setShowProfile(false);
              }}
              className="relative p-2 rounded-full border border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors shadow-xs"
              title="Notifications"
            >
              <HiOutlineBell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] flex items-center justify-center px-1 text-[9px] font-mono font-bold text-white bg-blue-600 rounded-full shadow-xs">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2.5 w-84 bg-white border border-slate-200/90 rounded-2xl shadow-preview py-2 z-50 animate-slide-up">
                <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-xs text-slate-900">Notifications</h3>
                    {unreadCount > 0 && (
                      <span className="badge-primary">{unreadCount} new</span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      className="text-[11px] font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1"
                    >
                      <HiOutlineCheck className="w-3 h-3" />
                      Mark all read
                    </button>
                  )}
                </div>
                {notifications.length === 0 ? (
                  <div className="px-4 py-8 text-center text-slate-400 text-xs">No notifications yet</div>
                ) : (
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {notifications.map((notif) => (
                      <div
                        key={notif.id}
                        onClick={() => handleMarkRead(notif.id)}
                        className={`px-4 py-3 hover:bg-slate-50/80 transition-colors cursor-pointer ${
                          !notif.read ? 'bg-blue-50/30' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-semibold text-slate-900 leading-tight">{notif.title}</p>
                          {!notif.read && <span className="w-1.5 h-1.5 rounded-full bg-blue-600 flex-shrink-0 mt-1" />}
                        </div>
                        <p className="text-xs text-slate-600 mt-1 leading-snug">{notif.message}</p>
                        <p className="text-[10px] text-slate-400 mt-1.5 font-mono">{formatTime(notif.createdAt || notif.time)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* User Profile Dropdown */}
          <div className="relative" ref={profileRef}>
            <button
              id="navbar-profile-btn"
              onClick={() => {
                setShowProfile(!showProfile);
                setShowNotifications(false);
              }}
              className="flex items-center gap-2.5 p-1 pl-1.5 pr-2.5 rounded-full border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-all shadow-xs"
            >
              <div className="w-7 h-7 rounded-full bg-slate-900 text-white font-mono text-xs font-semibold flex items-center justify-center flex-shrink-0">
                {user?.fullName?.charAt(0) || 'U'}
              </div>
              <div className="hidden md:block text-left">
                <p className="text-xs font-semibold text-slate-900 leading-tight">{user?.fullName || 'Candidate'}</p>
                <p className="text-[10px] text-slate-500 leading-tight capitalize">
                  {user?.roles?.[0]?.replace('ROLE_', '').toLowerCase() || 'Candidate'}
                </p>
              </div>
            </button>

            {showProfile && (
              <div className="absolute right-0 mt-2.5 w-52 bg-white border border-slate-200/90 rounded-2xl shadow-preview py-2 z-50 animate-slide-up">
                <div className="px-4 py-2.5 border-b border-slate-100">
                  <p className="text-xs font-semibold text-slate-900 leading-tight">{user?.fullName}</p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{user?.email}</p>
                </div>
                <div className="py-1.5">
                  <button
                    id="navbar-profile-link"
                    onClick={() => {
                      navigate('/profile');
                      setShowProfile(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                  >
                    <HiOutlineUser className="w-4 h-4 text-slate-400" />
                    Profile
                  </button>
                  <button
                    id="navbar-settings-link"
                    onClick={() => {
                      navigate('/settings');
                      setShowProfile(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                  >
                    <HiOutlineCog className="w-4 h-4 text-slate-400" />
                    Settings
                  </button>
                </div>
                <div className="border-t border-slate-100 pt-1.5">
                  <button
                    id="navbar-logout-btn"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <HiOutlineLogout className="w-4 h-4" />
                    Sign out
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>

      </div>
    </header>
  );
}
