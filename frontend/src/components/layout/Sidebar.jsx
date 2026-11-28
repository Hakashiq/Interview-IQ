import { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import BrandLogo from '../common/BrandLogo';
import {
  HiOutlineViewGrid, HiOutlineClipboardList, HiOutlineDocumentText,
  HiOutlineChartBar, HiOutlineCog, HiOutlineLogout, HiOutlineMenu, HiOutlineX,
  HiOutlineAcademicCap, HiOutlineUserGroup, HiOutlineUser, HiOutlineClock,
  HiOutlineChevronLeft, HiOutlineChevronRight
} from 'react-icons/hi';

const navItems = [
  { to: '/dashboard', icon: HiOutlineViewGrid, label: 'Dashboard' },
  { to: '/interviews', icon: HiOutlineClipboardList, label: 'Mock Interviews' },
  { to: '/resume', icon: HiOutlineDocumentText, label: 'Resume Analyzer' },
  { to: '/questions', icon: HiOutlineAcademicCap, label: 'Question Bank' },
  { to: '/analytics', icon: HiOutlineChartBar, label: 'Performance Analytics' },
  { to: '/history', icon: HiOutlineClock, label: 'Session History' },
];

const accountItems = [
  { to: '/profile', icon: HiOutlineUser, label: 'Profile' },
  { to: '/settings', icon: HiOutlineCog, label: 'Settings' },
];

const adminItems = [
  { to: '/admin', icon: HiOutlineUserGroup, label: 'Administration' },
];

const mentorItems = [
  { to: '/mentor', icon: HiOutlineUserGroup, label: 'Mentor Hub' },
];

export default function Sidebar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem('sidebar-collapsed') === 'true';
  });
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const isMentor = () => {
    return user?.roles?.includes('ROLE_MENTOR');
  };

  const toggleCollapse = () => {
    const nextState = !collapsed;
    setCollapsed(nextState);
    localStorage.setItem('sidebar-collapsed', String(nextState));
    window.dispatchEvent(new Event('sidebar-toggle'));
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white text-slate-800 border-r border-slate-200/90">
      {/* Brand & Collapse Header */}
      <div className="h-16 px-4 border-b border-slate-200/80 flex items-center justify-between gap-2 flex-shrink-0">
        <Link to="/" className="flex items-center min-w-0 hover:opacity-95 transition-opacity group">
          <BrandLogo size="md" showWordmark={!collapsed} showTagline={!collapsed} />
        </Link>
        <button
          onClick={toggleCollapse}
          className="p-1.5 rounded-lg border border-slate-200/90 hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors focus:outline-none flex-shrink-0"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <HiOutlineChevronRight className="w-3.5 h-3.5" /> : <HiOutlineChevronLeft className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <div className={`px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 ${collapsed ? 'text-center' : ''}`}>
          {collapsed ? '···' : 'Platform'}
        </div>
        
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl text-xs transition-all duration-150 ${
                collapsed ? 'justify-center p-2.5 w-10 h-10 mx-auto' : 'px-3 py-2.5'
              } ${
                isActive
                  ? 'bg-slate-900 text-white font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`
            }
            title={label}
          >
            {({ isActive }) => (
              <>
                <Icon className={`w-4 h-4 flex-shrink-0 transition-colors ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-800'}`} />
                {!collapsed && <span className="truncate">{label}</span>}
              </>
            )}
          </NavLink>
        ))}

        <div className={`px-2.5 pt-5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 ${collapsed ? 'text-center' : ''}`}>
          {collapsed ? '···' : 'Account'}
        </div>
        
        {accountItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl text-xs transition-all duration-150 ${
                collapsed ? 'justify-center p-2.5 w-10 h-10 mx-auto' : 'px-3 py-2.5'
              } ${
                isActive
                  ? 'bg-slate-900 text-white font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`
            }
            title={label}
          >
            {({ isActive }) => (
              <>
                <Icon className={`w-4 h-4 flex-shrink-0 transition-colors ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-800'}`} />
                {!collapsed && <span className="truncate">{label}</span>}
              </>
            )}
          </NavLink>
        ))}

        {isMentor() && (
          <>
            <div className={`px-2.5 pt-5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 ${collapsed ? 'text-center' : ''}`}>
              {collapsed ? '···' : 'Mentorship'}
            </div>
            {mentorItems.map(({ to, icon: Icon, label }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-xl text-xs transition-all duration-150 ${
                    collapsed ? 'justify-center p-2.5 w-10 h-10 mx-auto' : 'px-3 py-2.5'
                  } ${
                    isActive
                      ? 'bg-slate-900 text-white font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`
                }
                title={label}
              >
                {({ isActive }) => (
                  <>
                    <Icon className={`w-4 h-4 flex-shrink-0 transition-colors ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-800'}`} />
                    {!collapsed && <span className="truncate">{label}</span>}
                  </>
                )}
              </NavLink>
            ))}
          </>
        )}

        {isAdmin() && (
          <>
            <div className={`px-2.5 pt-5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 ${collapsed ? 'text-center' : ''}`}>
              {collapsed ? '···' : 'Administration'}
            </div>
            {adminItems.map(({ to, icon: Icon, label }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-xl text-xs transition-all duration-150 ${
                    collapsed ? 'justify-center p-2.5 w-10 h-10 mx-auto' : 'px-3 py-2.5'
                  } ${
                    isActive
                      ? 'bg-slate-900 text-white font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`
                }
                title={label}
              >
                {({ isActive }) => (
                  <>
                    <Icon className={`w-4 h-4 flex-shrink-0 transition-colors ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-800'}`} />
                    {!collapsed && <span className="truncate">{label}</span>}
                  </>
                )}
              </NavLink>
            ))}
          </>
        )}
      </nav>

      {/* Footer Profile & Logout */}
      <div className="p-3 border-t border-slate-200/80 bg-slate-50/50 flex-shrink-0">
        <div className={`flex items-center gap-2.5 ${collapsed ? 'justify-center' : 'justify-between'}`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-slate-900 text-white font-mono text-xs font-medium flex items-center justify-center flex-shrink-0 shadow-xs">
              {user?.fullName?.charAt(0) || 'U'}
            </div>
            {!collapsed && (
              <div className="truncate">
                <p className="text-xs font-semibold text-slate-900 truncate leading-tight">{user?.fullName || 'Candidate'}</p>
                <p className="text-[10px] text-slate-500 truncate mt-0.5">{user?.email || ''}</p>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
              title="Sign Out"
            >
              <HiOutlineLogout className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-white border-b border-slate-200/90 z-40 flex items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-slate-900 flex items-center justify-center text-white font-mono text-xs font-bold shadow-xs">
            IQ
          </div>
          <span className="font-bold text-sm text-slate-900 tracking-tight">InterviewIQ</span>
        </Link>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
        >
          {mobileOpen ? <HiOutlineX className="w-5 h-5" /> : <HiOutlineMenu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 max-w-[80vw] h-full shadow-2xl z-10">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Desktop Persistent Sidebar */}
      <aside
        className={`hidden lg:block fixed top-0 left-0 bottom-0 z-30 transition-[width] duration-200 ease-out ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <SidebarContent />
      </aside>
    </>
  );
}
