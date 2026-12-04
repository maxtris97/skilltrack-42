import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Flame,
  Plus,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchHabitsWithLogs,
  createHabit,
  updateHabit,
  deleteHabit,
  upsertHabitLog,
} from '../services/habitService';
import { initializeStarterWorkspace } from '../services/skillService';
import { getIndiaTodayDate } from '../utils/dateUtils';
import HabitCard from '../components/habits/HabitCard';
import HabitModal from '../components/habits/HabitModal';
import ConfirmModal from '../components/common/ConfirmModal';
import EmptyState from '../components/common/EmptyState';
import MigrationNoticeBanner from '../components/common/MigrationNoticeBanner';

export default function HabitsPage() {
  const { user } = useAuth();
  const todayIST = getIndiaTodayDate();

  const [habits, setHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [migrationRequired, setMigrationRequired] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  const [categoryFilter, setCategoryFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [selectedHabit, setSelectedHabit] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [habitToDelete, setHabitToDelete] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [starterLoading, setStarterLoading] = useState(false);

  const loadHabits = useCallback(
    async (showRefresh = false) => {
      if (!user) return;
      if (showRefresh) setRefreshing(true);
      else setLoading(true);

      const { data, error, migrationRequired: needsMig } = await fetchHabitsWithLogs(user.id);
      setMigrationRequired(needsMig);
      if (error && !needsMig) setFeedback({ text: error, type: 'error' });
      setHabits(data || []);
      setLoading(false);
      setRefreshing(false);
    },
    [user]
  );

  useEffect(() => {
    loadHabits();
  }, [loadHabits]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(habits.map((h) => h.category).filter(Boolean)));
    return ['All', ...unique];
  }, [habits]);

  const filteredHabits = useMemo(() => {
    if (categoryFilter === 'All') return habits;
    return habits.filter((h) => h.category === categoryFilter);
  }, [habits, categoryFilter]);

  const summary = useMemo(() => {
    const total = habits.length;
    const doneToday = habits.filter((h) => h.stats?.isCompletedToday).length;
    const avgWeekly =
      total > 0
        ? Math.round(
            habits.reduce((acc, h) => acc + (h.stats?.weeklyConsistency || 0), 0) / total
          )
        : 0;
    const bestStreak = habits.reduce(
      (max, h) => Math.max(max, h.stats?.streak || 0),
      0
    );
    return {
      total,
      doneToday,
      todayPct: total > 0 ? Math.round((doneToday / total) * 100) : 0,
      avgWeekly,
      bestStreak,
    };
  }, [habits]);

  const handleLoadStarter = async () => {
    setStarterLoading(true);
    const res = await initializeStarterWorkspace(user.id);
    if (res.success) {
      setFeedback({
        text: `Starter workspace synced (${res.habits_added} habits added).`,
        type: 'success',
      });
      await loadHabits(true);
    } else {
      setFeedback({ text: res.error, type: 'error' });
    }
    setStarterLoading(false);
  };

  const handleSaveHabit = async (payload) => {
    setActionLoading(true);
    if (modalMode === 'create') {
      const { error } = await createHabit(user.id, payload);
      if (error) {
        setFeedback({ text: error, type: 'error' });
      } else {
        setModalOpen(false);
        setFeedback({ text: `Created habit "${payload.name}"!`, type: 'success' });
        await loadHabits(true);
      }
    } else {
      const { error } = await updateHabit(selectedHabit.id, payload);
      if (error) {
        setFeedback({ text: error, type: 'error' });
      } else {
        setModalOpen(false);
        setFeedback({ text: `Updated "${payload.name}"!`, type: 'success' });
        await loadHabits(true);
      }
    }
    setActionLoading(false);
  };

  const handleToggleDate = async (habit, dateStr, isCompleted, extra = {}) => {
    const { error } = await upsertHabitLog(user.id, habit.id, dateStr, {
      is_completed: isCompleted,
      ...extra,
    });
    if (error) {
      setFeedback({ text: error, type: 'error' });
    } else {
      await loadHabits(true);
    }
  };

  const handleSaveNote = async (habit, dateStr, details) => {
    const { error } = await upsertHabitLog(user.id, habit.id, dateStr, details);
    if (error) {
      setFeedback({ text: error, type: 'error' });
    } else {
      setFeedback({ text: `Saved note for "${habit.name}".`, type: 'success' });
      await loadHabits(true);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!habitToDelete) return;
    setActionLoading(true);
    const { error } = await deleteHabit(habitToDelete.id);
    if (!error) {
      setHabits((prev) => prev.filter((h) => h.id !== habitToDelete.id));
      setDeleteModalOpen(false);
      setFeedback({ text: `Deleted habit "${habitToDelete.name}".`, type: 'success' });
    }
    setActionLoading(false);
  };

  return (
    <div className="space-y-6">
      {migrationRequired && <MigrationNoticeBanner />}

      {feedback.text && (
        <div
          className={`flex items-center gap-2 rounded-xl p-3 text-xs font-medium border ${
            feedback.type === 'error'
              ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
          }`}
        >
          {feedback.type === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Flame className="h-6 w-6 text-emerald-400" />
            Personal Habit Tracker
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Build lifelong consistency across Fitness, Design, Content Creation & Communication
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleLoadStarter}
            disabled={starterLoading || migrationRequired}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-50"
          >
            {starterLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>Load Starter Habits</span>
          </button>

          <button
            onClick={() => loadHabits(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-surface-border bg-surface px-3 py-2 text-xs font-medium text-slate-300 hover:bg-surface-elevated"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-emerald-400' : ''}`} />
          </button>

          <button
            onClick={() => {
              setSelectedHabit(null);
              setModalMode('create');
              setModalOpen(true);
            }}
            disabled={migrationRequired}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            <span>New Habit</span>
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-surface-border bg-surface p-4">
          <span className="text-[11px] text-slate-400 uppercase tracking-wider block">Today</span>
          <span className="text-2xl font-bold font-mono text-emerald-400 mt-1 block">
            {summary.doneToday} / {summary.total}
          </span>
          <span className="text-[11px] text-slate-500">{summary.todayPct}% completed</span>
        </div>

        <div className="rounded-2xl border border-surface-border bg-surface p-4">
          <span className="text-[11px] text-slate-400 uppercase tracking-wider block">Weekly Consistency</span>
          <span className="text-2xl font-bold font-mono text-sky-400 mt-1 block">
            {summary.avgWeekly}%
          </span>
          <span className="text-[11px] text-slate-500">Across active habits</span>
        </div>

        <div className="rounded-2xl border border-surface-border bg-surface p-4">
          <span className="text-[11px] text-slate-400 uppercase tracking-wider block">Best Active Streak</span>
          <span className="text-2xl font-bold font-mono text-amber-400 mt-1 block">
            {summary.bestStreak}
          </span>
          <span className="text-[11px] text-slate-500">Scheduled cycles</span>
        </div>

        <div className="rounded-2xl border border-surface-border bg-surface p-4">
          <span className="text-[11px] text-slate-400 uppercase tracking-wider block">Active Habits</span>
          <span className="text-2xl font-bold font-mono text-white mt-1 block">
            {summary.total}
          </span>
          <span className="text-[11px] text-slate-500">Flexible schedules</span>
        </div>
      </div>

      {/* Category Filter */}
      {categories.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-xl px-3 py-1.5 font-medium whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-emerald-600 text-white'
                  : 'border border-surface-border bg-surface text-slate-400 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* Habit Cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-48 rounded-2xl border border-surface-border bg-surface-subtle/50" />
          ))}
        </div>
      ) : filteredHabits.length === 0 ? (
        <EmptyState
          title="No habits tracked yet"
          description="Create custom habits or load the starter habits (Fitness, Graphic Design, Instagram Content Creation, Communication Practice)."
          actionLabel="Create First Habit"
          icon={Flame}
          onAction={() => {
            setSelectedHabit(null);
            setModalMode('create');
            setModalOpen(true);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredHabits.map((habit) => (
            <HabitCard
              key={habit.id}
              habit={habit}
              todayDate={todayIST}
              onToggleDate={handleToggleDate}
              onSaveNote={handleSaveNote}
              onEdit={(h) => {
                setSelectedHabit(h);
                setModalMode('edit');
                setModalOpen(true);
              }}
              onDelete={(h) => {
                setHabitToDelete(h);
                setDeleteModalOpen(true);
              }}
            />
          ))}
        </div>
      )}

      <HabitModal
        isOpen={modalOpen}
        mode={modalMode}
        initialData={selectedHabit}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveHabit}
        loading={actionLoading}
      />

      <ConfirmModal
        isOpen={deleteModalOpen}
        title="Delete Habit"
        message={`Delete "${habitToDelete?.name}" and its completion history?`}
        confirmText="Delete Habit"
        confirmVariant="danger"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteModalOpen(false)}
        loading={actionLoading}
      />
    </div>
  );
}
