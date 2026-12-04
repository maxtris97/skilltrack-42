import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Calendar, Menu, Sparkles, LogOut, BookOpen, Sun, Moon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { getIndiaTodayDate, formatDisplayDate } from '../../utils/dateUtils';

export default function Navbar({ onToggleSidebar, onOpenMobileNav }) {
  const { user, profile, signOut, updateProfile } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleToggleTheme = async () => {
    const nextMode = isDark ? 'light' : 'dark';
    toggleTheme();
    if (user) {
      await updateProfile({ theme_preference: nextMode });
    }
  };

  const todayIST = getIndiaTodayDate();
  const formattedDate = formatDisplayDate(todayIST, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const displayName =
    profile?.display_name ||
    user?.user_metadata?.display_name ||
    user?.email?.split('@')[0] ||
    'Learner';
  const initial = displayName.charAt(0).toUpperCase();

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-surface-border bg-canvas/85 px-4 backdrop-blur-md lg:px-8">
      {/* Left: Hamburger for mobile + Toggle for desktop sidebar */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileNav}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-surface-border bg-surface text-slate-300 transition-colors hover:bg-surface-elevated hover:text-white lg:hidden cursor-pointer"
          aria-label="Open Navigation Menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <button
          onClick={onToggleSidebar}
          className="hidden h-9 w-9 items-center justify-center rounded-lg border border-surface-border bg-surface text-slate-300 transition-colors hover:bg-surface-elevated hover:text-white lg:flex cursor-pointer"
          aria-label="Toggle Sidebar"
          title="Toggle Sidebar"
        >
          <Menu className="h-4 w-4" />
        </button>

        {/* Continuous Learning Pill */}
        <div className="flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
          <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
          <span className="hidden sm:inline">Continuous Growth</span>
          <span className="sm:hidden">SkillTrack</span>
        </div>

        <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-400">
          <Calendar className="h-3.5 w-3.5 text-slate-500" />
          <span>{formattedDate}</span>
        </div>
      </div>

      {/* Right: Quick Journal link, User Profile & Logout */}
      <div className="flex items-center gap-2.5">
        <Link
          to="/notes"
          className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-surface-border bg-surface px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-surface-elevated hover:text-white transition-colors"
          title="Open Code & Learning Journal"
        >
          <BookOpen className="h-3.5 w-3.5 text-indigo-400" />
          <span>Journal</span>
        </Link>

        {/* Light / Dark Theme Toggle */}
        <button
          type="button"
          onClick={handleToggleTheme}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-surface-border bg-surface text-slate-300 transition-colors hover:bg-surface-elevated hover:text-white cursor-pointer"
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-pressed={!isDark}
        >
          {isDark ? (
            <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
          ) : (
            <Moon className="h-4 w-4 text-indigo-600" aria-hidden="true" />
          )}
        </button>

        {/* User Chip */}
        <Link
          to="/settings"
          className="flex items-center gap-2 rounded-xl border border-surface-border bg-surface px-2.5 py-1.5 text-xs text-slate-200 hover:border-indigo-500/40 transition-colors"
        >
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white shadow-sm">
            {initial}
          </div>
          <span className="font-medium hidden sm:inline max-w-[120px] truncate" title={displayName}>
            {displayName}
          </span>
        </Link>

        {/* Sign Out Button */}
        {user && (
          <button
            onClick={handleSignOut}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-surface-border bg-surface text-slate-400 transition-colors hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-400 cursor-pointer"
            title="Sign Out"
            aria-label="Sign Out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        )}
      </div>
    </header>
  );
}
