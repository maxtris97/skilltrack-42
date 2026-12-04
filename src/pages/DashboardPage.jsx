import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  CheckSquare,
  Flame,
  Compass,
  Code2,
  FolderKanban,
  RotateCw,
  TrendingUp,
  RefreshCw,
  Sparkles,
  ArrowRight,
  Check,
  Calendar,
  Activity,
  Plus,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchDashboardData } from '../services/dashboardService';
import { toggleFlexibleTask, createFlexibleTask } from '../services/dailyLearningService';
import { initializeStarterWorkspace } from '../services/skillService';
import { formatDisplayDate } from '../utils/dateUtils';
import StatCard from '../components/common/StatCard';
import ProgressBar from '../components/common/ProgressBar';
import MigrationNoticeBanner from '../components/common/MigrationNoticeBanner';
import StudyActivityChart from '../components/charts/StudyActivityChart';
import SkillDistributionChart from '../components/charts/SkillDistributionChart';
import WeeklyProductivityChart from '../components/charts/WeeklyProductivityChart';

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [initLoading, setInitLoading] = useState(false);
  const [quickTask, setQuickTask] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadDashboard = useCallback(
    async (showRefresh = false) => {
      if (!user) return;
      if (showRefresh) setRefreshing(true);
      else setLoading(true);

      const res = await fetchDashboardData(user.id);
      setData(res);
      setLoading(false);
      setRefreshing(false);
    },
    [user]
  );

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleLoadStarterWorkspace = async () => {
    if (!user) return;
    setInitLoading(true);
    const res = await initializeStarterWorkspace(user.id);
    if (res.success) {
      setFeedback(
        `Workspace initialized: ${res.skills_added} skills, ${res.topics_added} Java topics, ${res.habits_added} habits loaded.`
      );
      await loadDashboard(true);
    }
    setInitLoading(false);
  };

  const handleToggleTask = async (task) => {
    const next = !task.is_completed;
    setData((prev) => {
      if (!prev) return prev;
      const updated = prev.todayTasks.map((t) =>
        t.id === task.id ? { ...t, is_completed: next } : t
      );
      return {
        ...prev,
        todayTasks: updated,
        todayCompletedTasks: updated.filter((t) => t.is_completed).length,
      };
    });
    await toggleFlexibleTask(task.id, next);
  };

  const handleAddTodayTask = async (e) => {
    e.preventDefault();
    if (!quickTask.trim() || !user || !data) return;
    const { data: created, error } = await createFlexibleTask(user.id, {
      task_title: quickTask.trim(),
      subject: 'General',
      scheduled_date: data.todayDate,
    });
    if (!error && created) {
      setQuickTask('');
      setData((prev) => ({
        ...prev,
        todayTasks: [created, ...(prev.todayTasks || [])],
        todayTotalTasks: (prev.todayTotalTasks || 0) + 1,
      }));
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 w-64 rounded-xl bg-surface" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-28 rounded-2xl border border-surface-border bg-surface-subtle/50" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {data?.migrationRequired && <MigrationNoticeBanner />}

      {feedback && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
          {feedback}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Skill<span className="text-indigo-400">Track</span> Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 flex items-center gap-1.5 mt-0.5">
            <Calendar className="h-3.5 w-3.5 text-indigo-400" />
            <span>{formatDisplayDate(data?.todayDate, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => loadDashboard(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-surface-border bg-surface px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-surface-elevated hover:text-white"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-indigo-400' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>

          <Link
            to="/daily-learning"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Log Study</span>
          </Link>
        </div>
      </div>

      {/* New User Starter Onboarding Banner */}
      {!data?.hasAnyData && !data?.migrationRequired && (
        <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/10 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Sparkles className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-white">Welcome to Your Permanent Growth OS</h2>
              <p className="text-xs text-indigo-200/80 mt-0.5">
                Start from a blank canvas or load starter skills (Java, C#, Python, DSA, MERN, SQL, System Design, Fitness, Content Creation) &amp; habits in one click.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleLoadStarterWorkspace}
              disabled={initLoading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              {initLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              <span>Load Starter Skills &amp; Habits</span>
            </button>
            <Link
              to="/skills"
              className="rounded-xl border border-surface-border bg-surface px-3.5 py-2 text-xs font-medium text-slate-200 hover:text-white"
            >
              Add Custom Skill
            </Link>
          </div>
        </div>
      )}

      {/* Primary KPI Grid (8 core live metrics) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          title="Today's Study"
          value={`${data?.todayStudyHours || 0} hrs`}
          subtitle={`${data?.todayStudyMinutes || 0} mins logged today`}
          icon={Clock}
          accentColor="text-sky-400"
          bgColor="bg-sky-500/10"
          borderColor="border-sky-500/20"
        />
        <StatCard
          title="Today's Tasks"
          value={`${data?.todayCompletedTasks || 0} / ${data?.todayTotalTasks || 0}`}
          subtitle="Completed today"
          icon={CheckSquare}
          accentColor="text-emerald-400"
          bgColor="bg-emerald-500/10"
          borderColor="border-emerald-500/20"
        />
        <StatCard
          title="Total Learning"
          value={`${data?.totalLearningHours || 0} hrs`}
          subtitle="Lifetime logged hours"
          icon={TrendingUp}
          accentColor="text-indigo-400"
          bgColor="bg-indigo-500/10"
          borderColor="border-indigo-500/20"
        />
        <StatCard
          title="Learning Streak"
          value={`${data?.currentStreak || 0} days`}
          subtitle="Consecutive active days"
          icon={Flame}
          accentColor="text-amber-400"
          bgColor="bg-amber-500/10"
          borderColor="border-amber-500/20"
        />
        <StatCard
          title="Active Skills"
          value={`${data?.activeSkillsCount || 0}`}
          subtitle={`${data?.completedTopicsCount || 0}/${data?.totalTopicsCount || 0} topics mastered`}
          icon={Compass}
          accentColor="text-violet-400"
          bgColor="bg-violet-500/10"
          borderColor="border-violet-500/20"
        />
        <StatCard
          title="DSA Solved"
          value={`${data?.dsaSolved || 0}`}
          subtitle={`${data?.dsaAttempted || 0} attempted • ${data?.dsaTotal || 0} total`}
          icon={Code2}
          accentColor="text-emerald-400"
          bgColor="bg-emerald-500/10"
          borderColor="border-emerald-500/20"
        />
        <StatCard
          title="Active Projects"
          value={`${data?.activeProjectsCount || 0}`}
          subtitle="Planning & In Progress"
          icon={FolderKanban}
          accentColor="text-indigo-400"
          bgColor="bg-indigo-500/10"
          borderColor="border-indigo-500/20"
        />
        <StatCard
          title="Daily Habits"
          value={`${data?.dailyHabitRate || 0}%`}
          subtitle={`${data?.dailyHabitsCompleted || 0}/${data?.dailyHabitsTotal || 0} done today`}
          icon={Flame}
          accentColor="text-emerald-400"
          bgColor="bg-emerald-500/10"
          borderColor="border-emerald-500/20"
        />
      </div>

      {/* Weekly & Monthly Progress Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-surface-border bg-surface p-5 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-white">Weekly Study Progress</span>
            <span className="font-mono text-indigo-400">
              {data?.weeklyStudyHours || 0} / {data?.weeklyGoalHours || 14} hrs ({data?.weeklyProgressPercent || 0}%)
            </span>
          </div>
          <ProgressBar value={data?.weeklyProgressPercent || 0} max={100} color="bg-indigo-500" height="h-2" />
        </div>

        <div className="rounded-2xl border border-surface-border bg-surface p-5 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-white">Monthly Consistency</span>
            <span className="font-mono text-emerald-400">
              {data?.monthlyStudyHours || 0} hrs across {data?.monthlyActiveDays || 0} active days ({data?.monthlyProgressPercent || 0}%)
            </span>
          </div>
          <ProgressBar value={data?.monthlyProgressPercent || 0} max={100} color="bg-emerald-500" height="h-2" />
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-2xl border border-surface-border bg-surface p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Study Activity (14 Days)</h3>
            <Link to="/analytics" className="text-xs text-indigo-400 hover:underline">
              Full Analytics
            </Link>
          </div>
          <StudyActivityChart data={data?.studyActivitySeries || []} />
        </div>

        <div className="rounded-2xl border border-surface-border bg-surface p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Skill Distribution</h3>
            <Link to="/skills" className="text-xs text-indigo-400 hover:underline">
              Skills
            </Link>
          </div>
          <SkillDistributionChart data={data?.skillDistribution || []} />
        </div>

        <div className="rounded-2xl border border-surface-border bg-surface p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Weekly Productivity</h3>
            <Link to="/daily-learning" className="text-xs text-indigo-400 hover:underline">
              Logs
            </Link>
          </div>
          <WeeklyProductivityChart data={data?.weeklyProductivitySeries || []} />
        </div>
      </div>

      {/* Actionable Queues: Today's Tasks, Upcoming Revisions & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Tasks */}
        <div className="rounded-2xl border border-surface-border bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-surface-border/60">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <CheckSquare className="h-4 w-4 text-emerald-400" />
              Today's Tasks
            </h3>
            <Link to="/daily-learning" className="text-xs text-indigo-400 hover:underline">
              Manage
            </Link>
          </div>

          <form onSubmit={handleAddTodayTask} className="flex gap-2">
            <input
              type="text"
              value={quickTask}
              onChange={(e) => setQuickTask(e.target.value)}
              placeholder="Quick add task for today..."
              className="flex-1 rounded-xl border border-surface-border bg-surface-subtle px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              Add
            </button>
          </form>

          <div className="space-y-2 max-h-64 overflow-y-auto">
            {(data?.todayTasks || []).length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">
                No tasks scheduled for today yet. Add one above!
              </p>
            ) : (
              data.todayTasks.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center gap-2.5 rounded-xl border border-surface-border/60 bg-surface-subtle/40 p-2.5 text-xs"
                >
                  <button
                    onClick={() => handleToggleTask(t)}
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      t.is_completed
                        ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                        : 'border-surface-border bg-surface-subtle'
                    }`}
                    aria-label={t.is_completed ? `Mark "${t.task_title}" incomplete` : `Mark "${t.task_title}" complete`}
                  >
                    {t.is_completed && <Check className="h-3 w-3 stroke-[3]" />}
                  </button>
                  <span className={`truncate ${t.is_completed ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                    {t.task_title}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Upcoming Revisions */}
        <div className="rounded-2xl border border-surface-border bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-surface-border/60">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <RotateCw className="h-4 w-4 text-amber-400" />
              Upcoming Revisions
            </h3>
            <Link to="/revisions" className="text-xs text-amber-400 hover:underline inline-flex items-center gap-1">
              Open Queue <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto">
            {(data?.upcomingRevisions || []).length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-8">
                No pending revisions scheduled. Set revision dates on topics or DSA problems to see them here.
              </p>
            ) : (
              data.upcomingRevisions.map((rev) => (
                <Link
                  key={rev.id}
                  to="/revisions"
                  className="block rounded-xl border border-surface-border/60 bg-surface-subtle/40 p-3 hover:border-amber-500/40 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-white truncate">{rev.title}</span>
                    <span
                      className={`font-mono text-[10px] shrink-0 ${
                        rev.isOverdue
                          ? 'text-rose-400'
                          : rev.isDueToday
                          ? 'text-amber-400'
                          : 'text-sky-400'
                      }`}
                    >
                      {rev.date || 'Needs Review'}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 block mt-0.5">
                    {rev.type} • {rev.subtitle}
                  </span>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="rounded-2xl border border-surface-border bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-surface-border/60">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Activity className="h-4 w-4 text-indigo-400" />
              Recent Activity
            </h3>
            <Link to="/daily-learning" className="text-xs text-indigo-400 hover:underline">
              View All
            </Link>
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto">
            {(data?.recentActivity || []).length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-8">
                Recent study sessions and solved DSA problems will appear here automatically.
              </p>
            ) : (
              data.recentActivity.map((act) => (
                <div
                  key={act.id}
                  className="rounded-xl border border-surface-border/60 bg-surface-subtle/40 p-3 text-xs space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-white truncate">{act.title}</span>
                    <span className="font-mono text-[10px] text-slate-500 shrink-0">{act.date}</span>
                  </div>
                  <span className="text-[11px] text-slate-400 block">{act.meta}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
