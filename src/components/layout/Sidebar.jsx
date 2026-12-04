import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Compass,
  Map,
  CalendarDays,
  Code2,
  FolderKanban,
  Flame,
  RotateCw,
  BarChart3,
  Settings,
  Sparkles,
  Infinity as InfinityIcon,
} from 'lucide-react';

export const NAV_ITEMS = [
  { name: 'Dashboard', path: '/', icon: LayoutDashboard },
  { name: 'My Skills', path: '/skills', icon: Compass },
  { name: 'Roadmaps', path: '/roadmaps', icon: Map },
  { name: 'Daily Learning', path: '/daily-learning', icon: CalendarDays },
  { name: 'DSA Tracker', path: '/dsa', icon: Code2 },
  { name: 'Projects', path: '/projects', icon: FolderKanban },
  { name: 'Habits', path: '/habits', icon: Flame },
  { name: 'Revisions', path: '/revisions', icon: RotateCw },
  { name: 'Analytics', path: '/analytics', icon: BarChart3 },
  { name: 'Settings', path: '/settings', icon: Settings },
];

export default function Sidebar({ isCollapsed }) {
  return (
    <aside
      className={`hidden lg:flex flex-col border-r border-surface-border bg-canvas/95 backdrop-blur-md transition-all duration-200 select-none ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="flex h-16 items-center px-4 border-b border-surface-border gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-glow-indigo">
          <Sparkles className="h-5 w-5" />
        </div>
        {!isCollapsed && (
          <div className="flex flex-col overflow-hidden">
            <span className="font-bold text-sm tracking-tight text-white whitespace-nowrap">
              Skill<span className="text-indigo-400">Track</span>
            </span>
            <span className="text-[11px] text-slate-400 whitespace-nowrap">
              Learning & Growth OS
            </span>
          </div>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors duration-150 ${
                  isActive
                    ? 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/30 font-semibold shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-surface/80 border border-transparent'
                } ${isCollapsed ? 'justify-center px-0' : ''}`
              }
              title={isCollapsed ? item.name : undefined}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!isCollapsed && <span className="truncate">{item.name}</span>}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Footer Info */}
      {!isCollapsed ? (
        <div className="p-3 border-t border-surface-border">
          <div className="rounded-xl border border-surface-border/80 bg-surface/50 p-3 text-xs">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span>Horizon</span>
              <span className="text-emerald-400 font-semibold flex items-center gap-1">
                <InfinityIcon className="h-3.5 w-3.5" /> Lifelong
              </span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Skills, Habits, DSA & Projects
            </p>
          </div>
        </div>
      ) : (
        <div className="p-3 border-t border-surface-border flex justify-center">
          <InfinityIcon className="h-4 w-4 text-indigo-400" />
        </div>
      )}
    </aside>
  );
}
