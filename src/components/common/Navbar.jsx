import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  GraduationCap, Bell, Menu, X,
  LayoutDashboard, Bot, MessageSquare, BellRing, User
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../hooks/useNotifications';
import { supabase } from '../../lib/supabaseClient';
import ThemeToggle from './ThemeToggle';

const NAV_LINKS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/ai-assistant', label: 'AI Assistant', icon: Bot },
  { to: '/query', label: 'Submit Query', icon: MessageSquare },
  { to: '/notifications', label: 'Notifications', icon: BellRing },
  { to: '/profile', label: 'Profile', icon: User },
];

export default function Navbar() {
  const { user, profile } = useAuth();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const avatarSrc = profile?.avatar_url
    ? supabase.storage.from('avatars').getPublicUrl(profile.avatar_url).data.publicUrl
    : null;

  return (
    <>
      <nav className="sticky top-0 z-40 bg-white/80 dark:bg-very-dark-blue/80 backdrop-blur-md border-b border-dark-gray/20 dark:border-muted-blue/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <NavLink to="/dashboard" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-dark-teal to-muted-blue rounded-lg flex items-center justify-center shadow-sm">
                <GraduationCap className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-bold text-dark-gray dark:text-white">ThinkMate</span>
            </NavLink>

            {/* Desktop Nav */}
            <div className="hidden md:flex items-center gap-1">
              {NAV_LINKS.map(({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? 'bg-dark-teal/10 text-dark-teal dark:bg-muted-blue/20 dark:text-muted-blue'
                        : 'text-muted-blue dark:text-muted-blue/70 hover:text-dark-gray dark:hover:text-white hover:bg-dark-gray/5 dark:hover:bg-white/5'
                    }`
                  }
                >
                  {label}
                </NavLink>
              ))}
            </div>

            {/* Right Side */}
            <div className="flex items-center gap-2">
              <ThemeToggle />
              {/* Bell */}
              <button
                onClick={() => navigate('/notifications')}
                className="relative p-2 rounded-lg text-muted-blue dark:text-muted-blue/70 hover:bg-dark-gray/5 dark:hover:bg-white/5 transition-colors"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-dark-teal text-white text-xs rounded-full flex items-center justify-center font-bold leading-none">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {/* Avatar */}
              <button
                onClick={() => navigate('/profile')}
                className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl hover:bg-dark-gray/5 dark:hover:bg-white/5 transition-colors"
              >
                {avatarSrc ? (
                  <img src={avatarSrc} alt="avatar" className="w-7 h-7 rounded-full object-cover" />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-muted-blue/20 dark:bg-muted-blue/30 flex items-center justify-center">
                    <span className="text-xs font-bold text-dark-teal dark:text-muted-blue">
                      {profile?.full_name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
                    </span>
                  </div>
                )}
                <span className="hidden lg:block text-sm font-medium text-muted-blue dark:text-muted-blue/80 max-w-[120px] truncate">
                  {profile?.full_name || 'User'}
                </span>
              </button>

              {/* Mobile Hamburger */}
              <button
                onClick={() => setDrawerOpen(true)}
                className="md:hidden p-2 rounded-lg text-muted-blue dark:text-muted-blue/70 hover:bg-dark-gray/5 dark:hover:bg-white/5 transition-colors"
              >
                <Menu className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setDrawerOpen(false)} />
          <div className="absolute right-0 top-0 h-full w-72 bg-white dark:bg-very-dark-blue shadow-2xl flex flex-col">
            <div className="flex items-center justify-between p-5 border-b border-dark-gray/20 dark:border-muted-blue/30">
              <span className="text-lg font-bold text-dark-gray dark:text-white">Menu</span>
              <button
                onClick={() => setDrawerOpen(false)}
                className="p-1 rounded-lg text-muted-blue hover:bg-dark-gray/5 dark:hover:bg-white/5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
              {NAV_LINKS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setDrawerOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-dark-teal/10 text-dark-teal dark:bg-muted-blue/20 dark:text-muted-blue'
                        : 'text-muted-blue dark:text-muted-blue/80 hover:bg-dark-gray/5 dark:hover:bg-white/5'
                    }`
                  }
                >
                  <Icon className="w-5 h-5" /> {label}
                  {to === '/notifications' && unreadCount > 0 && (
                    <span className="ml-auto w-5 h-5 bg-dark-teal text-white text-xs rounded-full flex items-center justify-center font-bold">
                      {unreadCount}
                    </span>
                  )}
                </NavLink>
              ))}
            </nav>
            <div className="px-4 py-3 border-t border-dark-gray/20 dark:border-muted-blue/30">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-blue/50 dark:text-muted-blue/40 mb-2 px-1">Theme</p>
              <ThemeToggle />
            </div>
            <div className="p-4 border-t border-dark-gray/20 dark:border-muted-blue/30">
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-dark-gray/5 dark:bg-white/5">
                {avatarSrc ? (
                  <img src={avatarSrc} alt="avatar" className="w-8 h-8 rounded-full object-cover" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-muted-blue/20 dark:bg-muted-blue/30 flex items-center justify-center">
                    <span className="text-sm font-bold text-dark-teal dark:text-muted-blue">
                      {profile?.full_name?.[0]?.toUpperCase() || 'U'}
                    </span>
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-dark-gray dark:text-white truncate">{profile?.full_name || 'User'}</p>
                  <p className="text-xs text-muted-blue dark:text-muted-blue/60 truncate">{user?.email}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
