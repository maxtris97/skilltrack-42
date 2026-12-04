import React, { useState, useEffect, useCallback } from 'react';
import {
  BarChart3,
  Clock,
  Flame,
  Code2,
  FolderKanban,
  RefreshCw,
  Calendar,
  Compass,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchAnalyticsData } from '../services/analyticsService';
import StudyActivityChart from '../components/charts/StudyActivityChart';
import SkillDistributionChart from '../components/charts/SkillDistributionChart';
import ConsistencyHeatmap from '../components/charts/ConsistencyHeatmap';
import ProgressBar from '../components/common/ProgressBar';
import MigrationNoticeBanner from '../components/common/MigrationNoticeBanner';

export default function AnalyticsPage() {
  const { user } = useAuth();
  const [range, setRange] = useState('30d'); // '7d' | '30d' | '90d' | 'all' | 'custom'
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadAnalytics = useCallback(
    async (showRefresh = false) => {
      if (!user) return;
      if (showRefresh) setRefreshing(true);
      else setLoading(true);

      const res = await fetchAnalyticsData(user.id, {
        range,
        startDate: customStart || null,
        endDate: customEnd || null,
      });
      setData(res);
      setLoading(false);
      setRefreshing(false);
    },
    [user, range, customStart, customEnd]
  );

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  return (
    <div className="space-y-6">
      {data?.migrationRequired && <MigrationNoticeBanner />}

      {/* Header & Date Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-indigo-400" />
            Analytics & Progress Reports
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Verified weekly, monthly & lifelong metrics across study logs, DSA, projects & habits
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {[
            { id: '7d', label: '7 Days' },
            { id: '30d', label: '30 Days' },
            { id: '90d', label: '90 Days' },
            { id: 'all', label: 'All Time' },
            { id: 'custom', label: 'Custom' },
          ].map((opt) => (
            <button
              key={opt.id}
              onClick={() => setRange(opt.id)}
              className={`rounded-xl px-3 py-1.5 font-medium ${
                range === opt.id
                  ? 'bg-indigo-600 text-white'
                  : 'border border-surface-border bg-surface text-slate-400 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}

          <button
            onClick={() => loadAnalytics(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1 rounded-xl border border-surface-border bg-surface px-3 py-1.5 text-slate-300 hover:text-white"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-indigo-400' : ''}`} />
          </button>
        </div>
      </div>

      {range === 'custom' && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-surface-border bg-surface p-3 text-xs">
          <Calendar className="h-4 w-4 text-indigo-400" />
          <span className="text-slate-400">From:</span>
          <input
            type="date"
            value={customStart}
            onChange={(e) => setCustomStart(e.target.value)}
            className="rounded-lg border border-surface-border bg-surface-subtle px-2.5 py-1 text-white"
          />
          <span className="text-slate-400">To:</span>
          <input
            type="date"
            value={customEnd}
            onChange={(e) => setCustomEnd(e.target.value)}
            className="rounded-lg border border-surface-border bg-surface-subtle px-2.5 py-1 text-white"
          />
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 rounded-2xl border border-surface-border bg-surface-subtle/50" />
          ))}
        </div>
      ) : (
        <>
          {/* Summary KPI Row */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl border border-surface-border bg-surface p-4">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 flex items-center justify-between">
                Total Study Hours <Clock className="h-3.5 w-3.5 text-sky-400" />
              </span>
              <span className="text-2xl font-bold font-mono text-white mt-2 block">
                {data?.study.totalHours || 0} hrs
              </span>
              <span className="text-[11px] text-slate-500 font-mono">
                {data?.study.rangeHours || 0}h in selected range
              </span>
            </div>

            <div className="rounded-2xl border border-surface-border bg-surface p-4">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 flex items-center justify-between">
                Weekly / Monthly <Calendar className="h-3.5 w-3.5 text-indigo-400" />
              </span>
              <span className="text-2xl font-bold font-mono text-indigo-400 mt-2 block">
                {data?.study.weeklyHours || 0}h / {data?.study.monthlyHours || 0}h
              </span>
              <span className="text-[11px] text-slate-500">This week / this month</span>
            </div>

            <div className="rounded-2xl border border-surface-border bg-surface p-4">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 flex items-center justify-between">
                Learning Streak <Flame className="h-3.5 w-3.5 text-amber-400" />
              </span>
              <span className="text-2xl font-bold font-mono text-amber-400 mt-2 block">
                {data?.study.currentStreak || 0} days
              </span>
              <span className="text-[11px] text-slate-500 font-mono">
                Best: {data?.study.longestStreak || 0} days • {data?.study.activeDaysLast30 || 0}/30d active
              </span>
            </div>

            <div className="rounded-2xl border border-surface-border bg-surface p-4">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 flex items-center justify-between">
                DSA Solved vs Attempted <Code2 className="h-3.5 w-3.5 text-emerald-400" />
              </span>
              <span className="text-2xl font-bold font-mono text-emerald-400 mt-2 block">
                {data?.dsa.solved || 0} solved
              </span>
              <span className="text-[11px] text-slate-500 font-mono">
                {data?.dsa.attempted || 0} attempted • {data?.dsa.needsRevision || 0} revision
              </span>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-surface-border bg-surface p-5 space-y-4">
              <h3 className="text-sm font-semibold text-white">Daily Study Activity (Last 14 Days)</h3>
              <StudyActivityChart data={data?.study.activity14Days || []} />
            </div>

            <div className="rounded-2xl border border-surface-border bg-surface p-5 space-y-4">
              <h3 className="text-sm font-semibold text-white">Skill-Wise Study Distribution</h3>
              <SkillDistributionChart data={data?.study.skillDistribution || []} />
            </div>
          </div>

          {/* 30-Day Consistency Heatmap */}
          <div className="rounded-2xl border border-surface-border bg-surface p-5 space-y-3">
            <h3 className="text-sm font-semibold text-white">Daily Learning Consistency (30 Days)</h3>
            <ConsistencyHeatmap days={data?.study.consistency30Days || []} />
          </div>

          {/* DSA, Topics & Projects Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* DSA Difficulty & Languages */}
            <div className="rounded-2xl border border-surface-border bg-surface p-5 space-y-4">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Code2 className="h-4 w-4 text-emerald-400" /> DSA Breakdown
              </h3>

              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-2.5">
                  <span className="text-[10px] text-emerald-400 block">Easy</span>
                  <span className="font-mono font-bold text-white text-base">
                    {data?.dsa.solvedDifficulty.Easy || 0}/{data?.dsa.difficulty.Easy || 0}
                  </span>
                </div>
                <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-2.5">
                  <span className="text-[10px] text-amber-400 block">Medium</span>
                  <span className="font-mono font-bold text-white text-base">
                    {data?.dsa.solvedDifficulty.Medium || 0}/{data?.dsa.difficulty.Medium || 0}
                  </span>
                </div>
                <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-2.5">
                  <span className="text-[10px] text-rose-400 block">Hard</span>
                  <span className="font-mono font-bold text-white text-base">
                    {data?.dsa.solvedDifficulty.Hard || 0}/{data?.dsa.difficulty.Hard || 0}
                  </span>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-surface-border/60 text-xs">
                {(data?.dsa.languageBreakdown || []).map((l) => (
                  <div key={l.language} className="flex items-center justify-between">
                    <span className="text-slate-300">{l.language}</span>
                    <span className="font-mono text-slate-400">
                      {l.solved} solved / {l.total} total
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Roadmap Topic Status Breakdown */}
            <div className="rounded-2xl border border-surface-border bg-surface p-5 space-y-4">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Compass className="h-4 w-4 text-indigo-400" /> Skills & Topic Mastery
              </h3>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Active Skills</span>
                  <span className="font-mono font-semibold text-white">{data?.skills.active || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Mastered / Completed</span>
                  <span className="font-mono font-semibold text-emerald-400">
                    {data?.skills.topicsCompleted || 0} / {data?.skills.topicsTotal || 0}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Currently Learning</span>
                  <span className="font-mono font-semibold text-sky-400">{data?.skills.topicsLearning || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Needs Practice</span>
                  <span className="font-mono font-semibold text-amber-400">{data?.skills.topicsNeedsPractice || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Pending / Not Started</span>
                  <span className="font-mono font-semibold text-slate-300">{data?.skills.topicsNotStarted || 0}</span>
                </div>
              </div>
            </div>

            {/* Projects & Habits Consistency */}
            <div className="rounded-2xl border border-surface-border bg-surface p-5 space-y-4">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <FolderKanban className="h-4 w-4 text-violet-400" /> Projects & Habits
              </h3>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Projects (Completed / Total)</span>
                  <span className="font-mono font-semibold text-white">
                    {data?.projects.completed || 0} / {data?.projects.total || 0}
                  </span>
                </div>
                {(data?.projects.items || []).slice(0, 3).map((proj) => (
                  <div key={proj.id} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-300 truncate">{proj.name}</span>
                      <span className="font-mono text-indigo-400">{proj.progressPercent}%</span>
                    </div>
                    <ProgressBar value={proj.progressPercent} max={100} height="h-1.5" />
                  </div>
                ))}

                <div className="pt-2 border-t border-surface-border/60 flex justify-between">
                  <span className="text-slate-400">Avg Weekly Habit Consistency</span>
                  <span className="font-mono font-semibold text-emerald-400">
                    {data?.habits.avgWeeklyConsistency || 0}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
