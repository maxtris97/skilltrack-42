import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  CalendarDays,
  Plus,
  Search,
  Clock,
  Flame,
  Star,
  Timer,
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  CheckSquare,
  Check,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchSkills } from '../services/skillService';
import { fetchSkillTopics } from '../services/roadmapService';
import {
  fetchLearningLogs,
  createLearningLog,
  updateLearningLog,
  deleteLearningLog,
  fetchFlexibleTasks,
  createFlexibleTask,
  toggleFlexibleTask,
  deleteFlexibleTask,
  calculateLearningMetrics,
} from '../services/dailyLearningService';
import {
  getIndiaTodayDate,
  getWeekRange,
  getMonthRange,
  formatDisplayDate,
} from '../utils/dateUtils';
import PomodoroTimer from '../components/study/PomodoroTimer';
import LearningLogModal from '../components/daily/LearningLogModal';
import LearningLogCard from '../components/daily/LearningLogCard';
import ConfirmModal from '../components/common/ConfirmModal';
import EmptyState from '../components/common/EmptyState';

export default function DailyLearningPage() {
  const { user } = useAuth();
  const todayIST = getIndiaTodayDate();

  const [logs, setLogs] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [skills, setSkills] = useState([]);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  // Views & Filters: 'daily' | 'weekly' | 'monthly' | 'calendar'
  const [viewMode, setViewMode] = useState('daily');
  const [selectedDate, setSelectedDate] = useState(todayIST);
  const [calendarMonth, setCalendarMonth] = useState(todayIST.slice(0, 7)); // YYYY-MM
  const [skillFilter, setSkillFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showTimer, setShowTimer] = useState(false);

  // Quick Task input
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskSkill, setNewTaskSkill] = useState('General');

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [selectedLog, setSelectedLog] = useState(null);
  const [prefillData, setPrefillData] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [logToDelete, setLogToDelete] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadWorkspace = useCallback(
    async (showRefresh = false) => {
      if (!user) return;
      if (showRefresh) setRefreshing(true);
      else setLoading(true);

      const [logsRes, tasksRes, skillsRes, topicsRes] = await Promise.all([
        fetchLearningLogs(user.id),
        fetchFlexibleTasks(user.id),
        fetchSkills(user.id),
        fetchSkillTopics(user.id),
      ]);

      setLogs(logsRes.data || []);
      setTasks(tasksRes.data || []);
      setSkills(skillsRes.data || []);
      setTopics(topicsRes.data || []);
      if (skillsRes.data?.[0]?.name) setNewTaskSkill(skillsRes.data[0].name);

      setLoading(false);
      setRefreshing(false);
    },
    [user]
  );

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const metrics = useMemo(() => calculateLearningMetrics(logs, todayIST), [logs, todayIST]);

  const filteredLogs = useMemo(() => {
    const { start: weekStart, end: weekEnd } = getWeekRange(selectedDate);
    const { start: monthStart, end: monthEnd } = getMonthRange(`${calendarMonth}-01`);

    return logs.filter((log) => {
      if (viewMode === 'daily' || viewMode === 'calendar') {
        if (log.study_date !== selectedDate) return false;
      } else if (viewMode === 'weekly') {
        if (log.study_date < weekStart || log.study_date > weekEnd) return false;
      } else if (viewMode === 'monthly') {
        if (log.study_date < monthStart || log.study_date > monthEnd) return false;
      }

      if (skillFilter !== 'all' && log.subject !== skillFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const hay = [
          log.subject,
          log.topic,
          log.description,
          log.tasks_completed,
          log.key_learning,
          log.difficulties_faced,
          log.next_steps,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [logs, viewMode, selectedDate, calendarMonth, skillFilter, searchQuery]);

  const filteredDurationMins = useMemo(
    () => filteredLogs.reduce((acc, l) => acc + (l.duration_minutes || 0), 0),
    [filteredLogs]
  );

  // Tasks for selectedDate
  const dayTasks = useMemo(
    () => tasks.filter((t) => t.scheduled_date === selectedDate && !t.is_backlog),
    [tasks, selectedDate]
  );

  // Calendar Grid Builder for calendarMonth
  const calendarDays = useMemo(() => {
    const [y, m] = calendarMonth.split('-').map(Number);
    const firstWeekday = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
    const totalDays = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const cells = [];
    for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
    for (let d = 1; d <= totalDays; d += 1) {
      const dateStr = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        day: d,
        dateStr,
        info: metrics.byDate[dateStr] || null,
      });
    }
    return cells;
  }, [calendarMonth, metrics.byDate]);

  const shiftCalendarMonth = (delta) => {
    const [y, m] = calendarMonth.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
    setCalendarMonth(`${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`);
  };

  const handleSaveLog = async (payload) => {
    setActionLoading(true);
    if (modalMode === 'create') {
      const { data, error } = await createLearningLog(user.id, payload);
      if (error) {
        setFeedback({ text: error, type: 'error' });
      } else {
        setLogs((prev) => [data, ...prev]);
        setModalOpen(false);
        setFeedback({ text: `Logged ${payload.duration_minutes} mins on ${payload.study_date}.`, type: 'success' });
      }
    } else {
      const { data, error } = await updateLearningLog(selectedLog.id, payload);
      if (error) {
        setFeedback({ text: error, type: 'error' });
      } else {
        setLogs((prev) => prev.map((l) => (l.id === selectedLog.id ? data : l)));
        setModalOpen(false);
        setFeedback({ text: 'Updated learning log.', type: 'success' });
      }
    }
    setActionLoading(false);
  };

  const handleDeleteConfirm = async () => {
    if (!logToDelete) return;
    setActionLoading(true);
    const { error } = await deleteLearningLog(logToDelete.id);
    if (error) {
      setFeedback({ text: error, type: 'error' });
    } else {
      setLogs((prev) => prev.filter((l) => l.id !== logToDelete.id));
      setDeleteModalOpen(false);
      setFeedback({ text: 'Deleted learning log.', type: 'success' });
    }
    setActionLoading(false);
  };

  const handleAddQuickTask = async (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const { data, error } = await createFlexibleTask(user.id, {
      task_title: newTaskTitle.trim(),
      subject: newTaskSkill,
      scheduled_date: selectedDate,
    });
    if (!error && data) {
      setTasks((prev) => [data, ...prev]);
      setNewTaskTitle('');
    }
  };

  const handleToggleTask = async (task) => {
    const next = !task.is_completed;
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, is_completed: next } : t))
    );
    await toggleFlexibleTask(task.id, next);
  };

  const handleDeleteTask = async (taskId) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    await deleteFlexibleTask(taskId);
  };

  const skillOptions = useMemo(() => {
    const set = new Set([...skills.map((s) => s.name), ...logs.map((l) => l.subject).filter(Boolean)]);
    return Array.from(set).sort();
  }, [skills, logs]);

  return (
    <div className="space-y-6">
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
            <CalendarDays className="h-6 w-6 text-sky-400" />
            Daily Learning Tracker
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Log multiple study sessions per day, reflect on breakthroughs & plan next steps
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowTimer((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
              showTimer
                ? 'border-sky-500/40 bg-sky-500/15 text-sky-300'
                : 'border-surface-border bg-surface text-slate-300 hover:text-white'
            }`}
          >
            <Timer className="h-3.5 w-3.5" />
            <span>{showTimer ? 'Hide Focus Timer' : 'Focus Timer'}</span>
          </button>

          <button
            onClick={() => loadWorkspace(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-surface-border bg-surface px-3 py-2 text-xs font-medium text-slate-300 hover:bg-surface-elevated"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-sky-400' : ''}`} />
          </button>

          <button
            onClick={() => {
              setSelectedLog(null);
              setPrefillData({ study_date: selectedDate });
              setModalMode('create');
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" />
            <span>Log Session</span>
          </button>
        </div>
      </div>

      {/* Collapsible Pomodoro Deep Work Timer */}
      {showTimer && (
        <PomodoroTimer
          onLogCompletedSession={(timerData) => {
            setSelectedLog(null);
            setPrefillData({ ...timerData, study_date: todayIST });
            setModalMode('create');
            setModalOpen(true);
          }}
        />
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-surface-border bg-surface p-4">
          <span className="text-[11px] text-slate-400 uppercase tracking-wider block">Today</span>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold font-mono text-emerald-400">{metrics.todayHours}</span>
            <span className="text-xs text-slate-400">hrs ({metrics.todayMinutes}m)</span>
          </div>
        </div>

        <div className="rounded-2xl border border-surface-border bg-surface p-4">
          <span className="text-[11px] text-slate-400 uppercase tracking-wider block">This Week</span>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold font-mono text-sky-400">{metrics.weekHours}</span>
            <span className="text-xs text-slate-400">hrs</span>
          </div>
        </div>

        <div className="rounded-2xl border border-surface-border bg-surface p-4">
          <span className="text-[11px] text-slate-400 uppercase tracking-wider block">This Month</span>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold font-mono text-indigo-400">{metrics.monthHours}</span>
            <span className="text-xs text-slate-400">hrs</span>
          </div>
        </div>

        <div className="rounded-2xl border border-surface-border bg-surface p-4">
          <span className="text-[11px] text-slate-400 uppercase tracking-wider flex items-center justify-between">
            <span>Total & Streak</span>
            <Flame className="h-3.5 w-3.5 text-amber-400" />
          </span>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-white">{metrics.totalHours}h</span>
            <span className="text-xs font-mono text-amber-400">{metrics.currentStreak}d streak</span>
          </div>
        </div>
      </div>

      {/* View Mode Tabs & Date Controls */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b border-surface-border pb-3">
        <div className="flex items-center gap-1.5 text-xs overflow-x-auto">
          {[
            { id: 'daily', label: 'Daily View' },
            { id: 'weekly', label: 'Weekly View' },
            { id: 'monthly', label: 'Monthly View' },
            { id: 'calendar', label: 'Calendar View' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setViewMode(tab.id)}
              className={`rounded-xl px-3.5 py-2 font-medium whitespace-nowrap transition-colors ${
                viewMode === tab.id
                  ? 'bg-indigo-600 text-white'
                  : 'border border-surface-border bg-surface text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => {
              setSelectedDate(e.target.value);
              if (e.target.value) setCalendarMonth(e.target.value.slice(0, 7));
            }}
            className="rounded-xl border border-surface-border bg-surface px-3 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
          />

          <select
            value={skillFilter}
            onChange={(e) => setSkillFilter(e.target.value)}
            className="rounded-xl border border-surface-border bg-surface px-3 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All Skills</option>
            {skillOptions.map((sk) => (
              <option key={sk} value={sk}>
                {sk}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2 rounded-xl border border-surface-border bg-surface px-3 py-1.5 flex-1 sm:w-52">
            <Search className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search sessions..."
              className="w-full bg-transparent text-white placeholder-slate-500 focus:outline-none text-xs"
            />
          </div>
        </div>
      </div>

      {/* Calendar Widget when viewMode === 'calendar' */}
      {viewMode === 'calendar' && (
        <div className="rounded-2xl border border-surface-border bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white font-mono">{calendarMonth}</h3>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => shiftCalendarMonth(-1)}
                className="rounded-lg border border-surface-border p-1.5 text-slate-300 hover:bg-surface-elevated"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => {
                  setCalendarMonth(todayIST.slice(0, 7));
                  setSelectedDate(todayIST);
                }}
                className="rounded-lg border border-surface-border px-2.5 py-1 text-xs text-slate-300 hover:text-white"
              >
                Today
              </button>
              <button
                onClick={() => shiftCalendarMonth(1)}
                className="rounded-lg border border-surface-border p-1.5 text-slate-300 hover:bg-surface-elevated"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-slate-500">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarDays.map((cell, idx) =>
              !cell ? (
                <div key={`empty-${idx}`} className="h-14 rounded-xl bg-surface-subtle/20" />
              ) : (
                <button
                  key={cell.dateStr}
                  onClick={() => setSelectedDate(cell.dateStr)}
                  className={`h-14 rounded-xl border p-1.5 flex flex-col justify-between text-left transition-colors ${
                    selectedDate === cell.dateStr
                      ? 'border-indigo-500 bg-indigo-500/15'
                      : cell.info
                      ? 'border-emerald-500/25 bg-emerald-500/5 hover:border-emerald-500/50'
                      : 'border-surface-border/60 bg-surface-subtle/40 hover:border-surface-border'
                  }`}
                >
                  <span className="text-[11px] font-mono text-slate-300">{cell.day}</span>
                  {cell.info && (
                    <span className="text-[10px] font-mono font-semibold text-emerald-400">
                      {Math.round(cell.info.minutes)}m
                    </span>
                  )}
                </button>
              )
            )}
          </div>
        </div>
      )}

      {/* Main Split: Learning Logs + Daily Tasks Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 cols: Sessions List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>
              Showing <strong className="text-white">{filteredLogs.length}</strong> session(s)
              {viewMode === 'daily' || viewMode === 'calendar'
                ? ` on ${formatDisplayDate(selectedDate)}`
                : ''}
            </span>
            <span className="font-mono text-sky-400 font-semibold">
              Filtered total: {(filteredDurationMins / 60).toFixed(1)} hrs ({filteredDurationMins}m)
            </span>
          </div>

          {loading ? (
            <div className="space-y-3 animate-pulse">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-36 rounded-2xl border border-surface-border bg-surface-subtle/50" />
              ))}
            </div>
          ) : filteredLogs.length === 0 ? (
            <EmptyState
              title="No learning sessions in this view"
              description="Click Log Session to add a detailed study block for this day, or switch to Weekly/Monthly view."
              actionLabel="Log Study Session"
              icon={CalendarDays}
              onAction={() => {
                setSelectedLog(null);
                setPrefillData({ study_date: selectedDate });
                setModalMode('create');
                setModalOpen(true);
              }}
            />
          ) : (
            <div className="space-y-3">
              {filteredLogs.map((log) => (
                <LearningLogCard
                  key={log.id}
                  log={log}
                  onEdit={(item) => {
                    setSelectedLog(item);
                    setPrefillData(null);
                    setModalMode('edit');
                    setModalOpen(true);
                  }}
                  onDelete={(item) => {
                    setLogToDelete(item);
                    setDeleteModalOpen(true);
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Right 1 col: Flexible Daily Tasks for Selected Date */}
        <div className="rounded-2xl border border-surface-border bg-surface p-5 space-y-4 h-fit">
          <div className="flex items-center justify-between pb-3 border-b border-surface-border/60">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <CheckSquare className="h-4 w-4 text-emerald-400" />
              <span>Daily Tasks ({formatDisplayDate(selectedDate, { month: 'short', day: 'numeric' })})</span>
            </h3>
            <span className="text-xs font-mono text-slate-400">
              {dayTasks.filter((t) => t.is_completed).length}/{dayTasks.length}
            </span>
          </div>

          <form onSubmit={handleAddQuickTask} className="space-y-2 text-xs">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Add task for this day..."
              className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
            <div className="flex items-center gap-2">
              <select
                value={newTaskSkill}
                onChange={(e) => setNewTaskSkill(e.target.value)}
                className="flex-1 rounded-xl border border-surface-border bg-surface-subtle px-2.5 py-1.5 text-xs text-white focus:outline-none"
              >
                <option value="General">General</option>
                {skillOptions.map((sk) => (
                  <option key={sk} value={sk}>
                    {sk}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                Add
              </button>
            </div>
          </form>

          <div className="space-y-2 max-h-96 overflow-y-auto">
            {dayTasks.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">
                No tasks scheduled for {selectedDate}.
              </p>
            ) : (
              dayTasks.map((t) => (
                <div
                  key={t.id}
                  className={`flex items-start justify-between gap-2 rounded-xl border p-2.5 text-xs ${
                    t.is_completed
                      ? 'border-emerald-500/20 bg-emerald-500/5'
                      : 'border-surface-border/70 bg-surface-subtle/50'
                  }`}
                >
                  <div className="flex items-start gap-2 min-w-0">
                    <button
                      onClick={() => handleToggleTask(t)}
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        t.is_completed
                          ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                          : 'border-surface-border bg-surface-subtle'
                      }`}
                    >
                      {t.is_completed && <Check className="h-3 w-3 stroke-[3]" />}
                    </button>
                    <div className="min-w-0">
                      <span
                        className={`block font-medium ${
                          t.is_completed ? 'line-through text-slate-500' : 'text-slate-200'
                        }`}
                      >
                        {t.task_title}
                      </span>
                      <span className="text-[10px] text-slate-500">{t.subject}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteTask(t.id)}
                    className="text-slate-500 hover:text-rose-400 p-0.5 shrink-0"
                    title="Delete task"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <LearningLogModal
        isOpen={modalOpen}
        mode={modalMode}
        initialData={selectedLog}
        prefillData={prefillData}
        skills={skills}
        topics={topics}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveLog}
        loading={actionLoading}
      />

      <ConfirmModal
        isOpen={deleteModalOpen}
        title="Delete Learning Log"
        message="Are you sure you want to delete this study session? Total hours will update immediately."
        confirmText="Delete Session"
        confirmVariant="danger"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteModalOpen(false)}
        loading={actionLoading}
      />
    </div>
  );
}
