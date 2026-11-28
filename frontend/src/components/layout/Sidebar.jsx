import { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  HiOutlineViewGrid, HiOutlineClipboardList, HiOutlineDocumentText,
  HiOutlineChartBar, HiOutlineCog, HiOutlineLogout, HiOutlineMenu, HiOutlineX,
  HiOutlineAcademicCap, HiOutlineUserGroup, HiOutlineUser, HiOutlineClock,
  HiOutlineChevronLeft, HiOutlineChevronRight
} from 'react-icons/hi';

const navItems = [
  { to: '/dashboard', icon: HiOutlineViewGrid, label: 'Dashboard' },
  { to: '/interviews', icon: HiOutlineClipboardList, label: 'Interviews' },
  { to: '/resume', icon: HiOutlineDocumentText, label: 'Resume analyzer' },
  { to: '/questions', icon: HiOutlineAcademicCap, label: 'Question bank' },
  { to: '/analytics', icon: HiOutlineChartBar, label: 'Analytics' },
  { to: '/history', icon: HiOutlineClock, label: 'Session history' },
];

const accountItems = [
  { to: '/profile', icon: HiOutlineUser, label: 'Profile' },
  { to: '/settings', icon: HiOutlineCog, label: 'Settings' },
];

const adminItems = [
  { to: '/admin', icon: HiOutlineUserGroup, label: 'Administration' },
];

const mentorItems = [
  { to: '/mentor', icon: HiOutlineUserGroup, label: 'Mentor hub' },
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
    <div className="flex flex-col h-full bg-white text-slate-800">
      {/* Brand & Collapse Header */}
      <div className="h-16 px-4 border-b border-slate-200/80 flex items-center justify-between gap-2 flex-shrink-0">
        <Link to="/" className="flex items-center gap-3 min-w-0 hover:opacity-95 transition-opacity group">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-600 border border-blue-500/20 flex items-center justify-center text-white font-mono text-xs font-semibold flex-shrink-0 shadow-xs group-hover:scale-105 transition-transform">
            IQ
          </div>
          {!collapsed && (
            <div className="truncate">
              <h1 className="text-xs font-semibold text-slate-900 tracking-tight leading-none">InterviewIQ</h1>
              <p className="text-[11px] text-blue-600 font-medium mt-0.5 leading-none">Screening Studio</p>
            </div>
          )}
        </Link>
        <button
          onClick={toggleCollapse}
          className="p-1 rounded border border-slate-200 hover:bg-slate-50 text-slate-400 hover:text-slate-600 transition-colors focus:outline-none flex-shrink-0"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <HiOutlineChevronRight className="w-3.5 h-3.5" /> : <HiOutlineChevronLeft className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-0.5">
        <div className={`px-2.5 mb-1 text-[11px] font-medium text-slate-400 ${collapsed ? 'text-center' : ''}`}>
          {collapsed ? '·' : 'Platform'}
        </div>
        
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `group flex items-center gap-2.5 rounded-md text-xs transition-all duration-150 ${
                collapsed ? 'justify-center p-2 w-9 h-9 mx-auto' : 'px-2.5 py-2'
              } ${
                isActive
                  ? 'bg-blue-50/80 text-blue-700 font-semibold border border-blue-100/90 shadow-xs'
                  : 'text-slate-600 hover:text-blue-700 hover:bg-blue-50/40'
              }`
            }
            title={label}
          >
            {({ isActive }) => (
              <>
                <Icon className={`w-4 h-4 flex-shrink-0 transition-colors ${isActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-blue-600'}`} />
                {!collapsed && <span>{label}</span>}
              </>
            )}
          </NavLink>
        ))}

        <div className={`px-2.5 pt-4 mb-1 text-[11px] font-medium text-slate-400 ${collapsed ? 'text-center' : ''}`}>
          {collapsed ? '·' : 'Account'}
        </div>
        
        {accountItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `group flex items-center gap-2.5 rounded-md text-xs transition-all duration-150 ${
                collapsed ? 'justify-center p-2 w-9 h-9 mx-auto' : 'px-2.5 py-2'
              } ${
                isActive
                  ? 'bg-blue-50/80 text-blue-700 font-semibold border border-blue-100/90 shadow-xs'
                  : 'text-slate-600 hover:text-blue-700 hover:bg-blue-50/40'
              }`
            }
            title={label}
          >
            {({ isActive }) => (
              <>
                <Icon className={`w-4 h-4 flex-shrink-0 transition-colors ${isActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-blue-600'}`} />
                {!collapsed && <span>{label}</span>}
              </>
            )}
          </NavLink>
        ))}

        {isMentor() && (
          <>
            <div className={`px-2.5 pt-4 mb-1 text-[11px] font-medium text-slate-400 ${collapsed ? 'text-center' : ''}`}>
              {collapsed ? '·' : 'Mentorship'}
            </div>
            {mentorItems.map(({ to, icon: Icon, label }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `group flex items-center gap-2.5 rounded-md text-xs transition-all duration-150 ${
                    collapsed ? 'justify-center p-2 w-9 h-9 mx-auto' : 'px-2.5 py-2'
                  } ${
                    isActive
                      ? 'bg-blue-50/80 text-blue-700 font-semibold border border-blue-100/90 shadow-xs'
                      : 'text-slate-600 hover:text-blue-700 hover:bg-blue-50/40'
                  }`
                }
                title={label}
              >
                {({ isActive }) => (
                  <>
                    <Icon className={`w-4 h-4 flex-shrink-0 transition-colors ${isActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-blue-600'}`} />
                    {!collapsed && <span>{label}</span>}
                  </>
                )}
              </NavLink>
            ))}
          </>
        )}

        {isAdmin() && (
          <>
            <div className={`px-2.5 pt-4 mb-1 text-[11px] font-medium text-slate-400 ${collapsed ? 'text-center' : ''}`}>
              {collapsed ? '·' : 'Admin'}
            </div>
            {adminItems.map(({ to, icon: Icon, label }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `group flex items-center gap-2.5 rounded-md text-xs transition-all duration-150 ${
                    collapsed ? 'justify-center p-2 w-9 h-9 mx-auto' : 'px-2.5 py-2'
                  } ${
                    isActive
                      ? 'bg-blue-50/80 text-blue-700 font-semibold border border-blue-100/90 shadow-xs'
                      : 'text-slate-600 hover:text-blue-700 hover:bg-blue-50/40'
                  }`
                }
                title={label}
              >
                {({ isActive }) => (
                  <>
                    <Icon className={`w-4 h-4 flex-shrink-0 transition-colors ${isActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-blue-600'}`} />
                    {!collapsed && <span>{label}</span>}
                  </>
                )}
              </NavLink>
            ))}
          </>
        )}
      </nav>

      {/* User Status Bar */}
      <div className="p-3 border-t border-slate-200/80 flex-shrink-0">
        <div className={`p-2 rounded-lg border border-slate-200/90 bg-gradient-to-b from-white to-slate-50/60 flex items-center gap-2 shadow-xs ${collapsed ? 'flex-col justify-center' : ''}`}>
          <div className="w-7 h-7 rounded-md bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-mono text-xs font-semibold flex items-center justify-center flex-shrink-0 shadow-xs">
            {user?.fullName?.charAt(0) || 'U'}
          </div>
          {!collapsed ? (
            <>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-900 truncate leading-none">{user?.fullName}</p>
                <p className="text-[11px] text-slate-500 truncate leading-tight mt-1">{user?.email}</p>
              </div>
              <button
                onClick={handleLogout}
                className="p-1.5 rounded-md hover:bg-slate-200/60 text-slate-400 hover:text-red-600 transition-colors"
                title="Logout"
              >
                <HiOutlineLogout className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <button
              onClick={handleLogout}
              className="p-1 rounded hover:bg-slate-200/60 text-slate-400 hover:text-slate-700 transition-colors"
              title="Logout"
            >
              <HiOutlineLogout className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Toggle */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="lg:hidden fixed top-3 left-3 z-50 p-2 rounded-md bg-white border border-slate-200 shadow-xs text-slate-700"
      >
        {mobileOpen ? <HiOutlineX className="w-4 h-4" /> : <HiOutlineMenu className="w-4 h-4" />}
      </button>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 bg-slate-900/20 z-40" onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar Desktop & Mobile Drawer */}
      <aside
        className={`fixed top-0 left-0 h-full bg-white border-r border-slate-200/90 z-40
          transition-all duration-200 ease-out
          ${collapsed ? 'w-20' : 'w-64'}
          ${mobileOpen ? 'translate-x-0 w-64' : '-translate-x-full lg:translate-x-0'}`}
      >
        <SidebarContent />
      </aside>
    </>
  );
}
