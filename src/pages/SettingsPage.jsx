import React, { useState, useEffect } from 'react';
import {
  Settings,
  User,
  Database,
  Sparkles,
  KeyRound,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Download,
  Palette,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { initializeStarterWorkspace } from '../services/skillService';
import { exportAllUserData, exportStudyLogsCsv } from '../services/exportService';
import ConfigWarningBanner from '../components/common/ConfigWarningBanner';

export default function SettingsPage() {
  const { user, profile, updateProfile, updatePassword, signOut, isConfigured } = useAuth();
  const { themeMode, setThemeMode } = useTheme();

  const [displayName, setDisplayName] = useState(profile?.display_name || '');
  const [dailyGoal, setDailyGoal] = useState(profile?.daily_goal_minutes || 120);
  const [weeklyGoalHours, setWeeklyGoalHours] = useState(profile?.weekly_goal_hours || 14);
  const [dsaTarget, setDsaTarget] = useState(profile?.target_dsa_count || 50);
  const [themePreference, setThemePreference] = useState(profile?.theme_preference || themeMode || 'dark');
  const [pomodoroMinutes, setPomodoroMinutes] = useState(
    profile?.preferences?.pomodoro_minutes || 45
  );

  useEffect(() => {
    if (profile) {
      if (profile.display_name !== undefined) setDisplayName(profile.display_name || '');
      if (profile.daily_goal_minutes !== undefined) setDailyGoal(profile.daily_goal_minutes || 120);
      if (profile.weekly_goal_hours !== undefined) setWeeklyGoalHours(profile.weekly_goal_hours || 14);
      if (profile.target_dsa_count !== undefined) setDsaTarget(profile.target_dsa_count || 50);
      if (profile.theme_preference !== undefined) setThemePreference(profile.theme_preference || 'dark');
      if (profile.preferences?.pomodoro_minutes !== undefined) {
        setPomodoroMinutes(profile.preferences.pomodoro_minutes || 45);
      }
    }
  }, [profile]);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [profileLoading, setProfileLoading] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState('');
  const [passwordErr, setPasswordErr] = useState('');

  const [starterLoading, setStarterLoading] = useState(false);
  const [starterResult, setStarterResult] = useState('');

  const [exportLoading, setExportLoading] = useState(false);
  const [exportMsg, setExportMsg] = useState('');

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileErr('');
    setProfileMsg('');
    setProfileLoading(true);

    try {
      const { error } = await updateProfile({
        display_name: displayName.trim(),
        daily_goal_minutes: Number(dailyGoal) || 120,
        weekly_goal_hours: Number(weeklyGoalHours) || 14,
        target_dsa_count: Number(dsaTarget) || 50,
        theme_preference: themePreference,
        preferences: {
          ...(profile?.preferences || {}),
          pomodoro_minutes: Number(pomodoroMinutes) || 45,
        },
      });

      if (error) {
        setProfileErr(error.message);
      } else {
        setProfileMsg('Profile and application preferences updated successfully.');
      }
    } catch (err) {
      setProfileErr(err.message);
    } finally {
      setProfileLoading(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setPasswordErr('');
    setPasswordMsg('');

    if (newPassword.length < 6) {
      setPasswordErr('Password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordErr('Passwords do not match.');
      return;
    }

    setPasswordLoading(true);
    try {
      const { error } = await updatePassword(newPassword);
      if (error) {
        setPasswordErr(error.message);
      } else {
        setPasswordMsg('Password changed successfully.');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (err) {
      setPasswordErr(err.message);
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleSyncStarterAndMigrate = async () => {
    if (!user) return;
    setStarterLoading(true);
    setStarterResult('');
    const res = await initializeStarterWorkspace(user.id);
    if (res.success) {
      setStarterResult(
        `Sync complete: ${res.skills_added} skills added, ${res.topics_added} Java topics added, ${res.habits_added} habits added, ${res.legacy_migrated} legacy topics migrated. All existing progress preserved.`
      );
    } else {
      setStarterResult(`Sync notice: ${res.error}`);
    }
    setStarterLoading(false);
  };

  const handleExportJson = async () => {
    if (!user) return;
    setExportLoading(true);
    setExportMsg('');
    const { error } = await exportAllUserData(user.id);
    setExportMsg(error ? `Export failed: ${error}` : 'Downloaded complete JSON workspace backup.');
    setExportLoading(false);
  };

  const handleExportCsv = async () => {
    if (!user) return;
    setExportLoading(true);
    setExportMsg('');
    const { error } = await exportStudyLogsCsv(user.id);
    setExportMsg(error ? `Export failed: ${error}` : 'Downloaded study logs CSV spreadsheet.');
    setExportLoading(false);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center gap-2">
          <Settings className="h-6 w-6 text-slate-400" />
          Settings &amp; Account Preferences
        </h1>
        <p className="text-xs sm:text-sm text-slate-400">
          Manage profile, study targets, theme preferences, data exports &amp; security
        </p>
      </div>

      {!isConfigured && <ConfigWarningBanner />}

      {/* Profile, Goals & Theme Preferences */}
      <div className="rounded-2xl border border-surface-border bg-surface p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-white flex items-center gap-2 pb-4 border-b border-surface-border">
          <User className="h-4 w-4 text-indigo-400" />
          Profile, Goals &amp; App Preferences
        </h2>

        {profileMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-400">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{profileMsg}</span>
          </div>
        )}

        {profileErr && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{profileErr}</span>
          </div>
        )}

        <form onSubmit={handleUpdateProfile} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-slate-400 block mb-1">Email Address</label>
              <input
                type="email"
                disabled
                value={user?.email || 'learner@example.com'}
                className="w-full rounded-xl border border-surface-border bg-surface-subtle/50 px-3 py-2 text-xs text-slate-400 cursor-not-allowed font-mono"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-400 block mb-1">Display Name</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="text-xs font-medium text-slate-400 block mb-1">
                Daily Study Target (mins)
              </label>
              <input
                type="number"
                min="15"
                max="720"
                value={dailyGoal}
                onChange={(e) => setDailyGoal(e.target.value)}
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-400 block mb-1">
                Weekly Study Goal (hrs)
              </label>
              <input
                type="number"
                min="1"
                max="100"
                value={weeklyGoalHours}
                onChange={(e) => setWeeklyGoalHours(e.target.value)}
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-400 block mb-1">
                DSA Milestone Target
              </label>
              <input
                type="number"
                min="10"
                max="1000"
                value={dsaTarget}
                onChange={(e) => setDsaTarget(e.target.value)}
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-slate-400 flex items-center gap-1.5 mb-1">
                <Palette className="h-3.5 w-3.5 text-violet-400" /> Theme Preference
              </label>
              <select
                value={themePreference}
                onChange={(e) => {
                  const next = e.target.value;
                  setThemePreference(next);
                  setThemeMode(next);
                }}
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="dark">OLED Dark</option>
                <option value="light">Clean Light Mode</option>
                <option value="system">System Default (Auto)</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-400 block mb-1">
                Default Focus Session (mins)
              </label>
              <input
                type="number"
                min="10"
                max="180"
                value={pomodoroMinutes}
                onChange={(e) => setPomodoroMinutes(e.target.value)}
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={profileLoading}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              {profileLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save Preferences'}
            </button>
          </div>
        </form>
      </div>

      {/* Data Export Card */}
      <div className="rounded-2xl border border-surface-border bg-surface p-6 shadow-sm space-y-4">
        <h2 className="text-sm font-semibold text-white flex items-center gap-2 pb-3 border-b border-surface-border">
          <Download className="h-4 w-4 text-sky-400" />
          Data Portability &amp; Backups
        </h2>

        {exportMsg && (
          <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3 text-xs text-sky-300">
            {exportMsg}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-xs font-semibold text-white">Export Your Learning Data</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Download your complete skills, roadmaps, DSA problems, projects, habits &amp; study logs at any time.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleExportJson}
              disabled={exportLoading || !user}
              className="inline-flex items-center gap-1.5 rounded-xl border border-surface-border bg-surface-subtle px-3.5 py-2 text-xs font-semibold text-white hover:bg-surface-elevated disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5 text-sky-400" />
              <span>Export Full JSON</span>
            </button>

            <button
              onClick={handleExportCsv}
              disabled={exportLoading || !user}
              className="inline-flex items-center gap-1.5 rounded-xl border border-surface-border bg-surface-subtle px-3.5 py-2 text-xs font-semibold text-white hover:bg-surface-elevated disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5 text-emerald-400" />
              <span>Study Logs CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Workspace Starter & Migration Sync */}
      <div className="rounded-2xl border border-surface-border bg-surface p-6 shadow-sm space-y-4">
        <h2 className="text-sm font-semibold text-white flex items-center gap-2 pb-3 border-b border-surface-border">
          <Sparkles className="h-4 w-4 text-amber-400" />
          Starter Templates &amp; Legacy Migration
        </h2>

        {starterResult && (
          <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-3 text-xs text-indigo-300">
            {starterResult}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-xs font-semibold text-white">
              Load Starter Skills, Java Roadmap, Habits &amp; Migrate Old Topics
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Safely adds any missing starter skills or habits and imports old 42-day topics without overwriting existing progress.
            </p>
          </div>
          <button
            onClick={handleSyncStarterAndMigrate}
            disabled={starterLoading || !user}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-400 hover:bg-amber-500/20 whitespace-nowrap disabled:opacity-50"
          >
            {starterLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>Sync Starter &amp; Migrate</span>
          </button>
        </div>
      </div>

      {/* Change Password Card */}
      <div className="rounded-2xl border border-surface-border bg-surface p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-white flex items-center gap-2 pb-4 border-b border-surface-border">
          <KeyRound className="h-4 w-4 text-violet-400" />
          Update Password
        </h2>

        {passwordMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-400">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{passwordMsg}</span>
          </div>
        )}

        {passwordErr && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{passwordErr}</span>
          </div>
        )}

        <form onSubmit={handleUpdatePassword} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-slate-400 block mb-1">New Password</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-400 block mb-1">Confirm New Password</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm password"
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={passwordLoading}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-50"
            >
              {passwordLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Update Password'}
            </button>
          </div>
        </form>
      </div>

      {/* Supabase Diagnostics */}
      <div className="rounded-2xl border border-surface-border bg-surface p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-white flex items-center gap-2 pb-4 border-b border-surface-border">
          <Database className="h-4 w-4 text-emerald-400" />
          Account &amp; Supabase Diagnostics
        </h2>

        <div className="mt-4 space-y-3 text-xs">
          <div className="flex items-center justify-between rounded-xl border border-surface-border/60 bg-surface-subtle p-3">
            <span className="text-slate-300">Connection Status</span>
            <span className={`font-mono font-semibold ${isConfigured ? 'text-emerald-400' : 'text-amber-400'}`}>
              {isConfigured ? 'Connected & Active' : 'Not Configured'}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-surface-border/60 bg-surface-subtle p-3">
            <span className="text-slate-300">Session Account</span>
            <span className="font-mono text-slate-300 font-semibold">
              {user ? user.email : 'Unauthenticated'}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-surface-border/60 bg-surface-subtle p-3">
            <span className="text-slate-300">Row-Level Security (RLS)</span>
            <span className="font-mono text-emerald-400 font-semibold">Enforced per user (auth.uid())</span>
          </div>
        </div>
      </div>

      {/* Sign Out Card */}
      <div className="rounded-2xl border border-surface-border bg-surface p-6 shadow-sm flex items-center justify-between">
        <div>
          <h3 className="text-xs font-semibold text-white">Sign Out of Session</h3>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Safely close your authenticated session on this browser.
          </p>
        </div>
        <button
          onClick={() => signOut()}
          className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/20"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );
}
