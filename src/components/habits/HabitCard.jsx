import React, { useState, useMemo } from 'react';
import {
  Check,
  Flame,
  Edit2,
  Trash2,
  MessageSquare,
} from 'lucide-react';
import { shiftDateString } from '../../utils/dateUtils';

export default function HabitCard({
  habit,
  todayDate,
  onToggleDate,
  onSaveNote,
  onEdit,
  onDelete,
}) {
  const [showNoteInput, setShowNoteInput] = useState(false);
  const [noteText, setNoteText] = useState(habit.stats?.todayLog?.notes || '');
  const [measuredVal, setMeasuredVal] = useState(
    habit.stats?.todayLog?.measured_value ?? habit.target_value ?? ''
  );

  const stats = habit.stats || {};
  const isDoneToday = stats.isCompletedToday;

  // Build last 21 days mini completion calendar (3 weeks)
  const calendarDates = useMemo(() => {
    const arr = [];
    for (let i = 20; i >= 0; i -= 1) {
      const d = shiftDateString(todayDate, -i);
      const log = stats.logsByDate?.[d];
      arr.push({
        date: d,
        completed: Boolean(log?.is_completed),
        note: log?.notes || '',
      });
    }
    return arr;
  }, [todayDate, stats.logsByDate]);

  const handleSaveTodayDetails = (e) => {
    e.preventDefault();
    onSaveNote(habit, todayDate, {
      is_completed: true,
      measured_value: measuredVal === '' ? null : Number(measuredVal),
      notes: noteText,
    });
    setShowNoteInput(false);
  };

  return (
    <div className="rounded-2xl border border-surface-border bg-surface p-5 shadow-sm hover:border-surface-elevated transition-colors space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <button
            onClick={() =>
              onToggleDate(habit, todayDate, !isDoneToday, {
                measured_value: measuredVal === '' ? null : Number(measuredVal),
                notes: noteText,
              })
            }
            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition-all ${
              isDoneToday
                ? 'border-emerald-500 bg-emerald-500 text-slate-950 shadow-glow-emerald'
                : 'border-surface-border bg-surface-subtle text-slate-400 hover:border-emerald-500/60 hover:text-emerald-400'
            }`}
            title={isDoneToday ? 'Completed today (click to undo)' : 'Mark completed today'}
          >
            <Check className={`h-4 w-4 ${isDoneToday ? 'stroke-[3]' : ''}`} />
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-white">{habit.name}</h3>
              <span className="rounded border border-surface-border bg-surface-subtle px-1.5 py-0.5 text-[10px] text-slate-400">
                {habit.frequency_type === 'Daily'
                  ? 'Daily'
                  : `${stats.weeklyTarget}x / week`}
              </span>
              {habit.target_value && (
                <span className="rounded border border-indigo-500/20 bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-mono text-indigo-300">
                  Target: {habit.target_value} {habit.target_unit}
                </span>
              )}
            </div>
            {habit.description && (
              <p className="text-xs text-slate-400 mt-0.5">{habit.description}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => setShowNoteInput((prev) => !prev)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-surface-elevated hover:text-indigo-400"
            title="Add habit note or metric"
          >
            <MessageSquare className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onEdit(habit)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-surface-elevated hover:text-white"
            title="Edit habit"
          >
            <Edit2 className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onDelete(habit)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400"
            title="Delete habit"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Note & Value Drawer */}
      {showNoteInput && (
        <form
          onSubmit={handleSaveTodayDetails}
          className="rounded-xl border border-surface-border bg-surface-subtle p-3 space-y-2 text-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {habit.target_unit && (
              <input
                type="number"
                step="any"
                value={measuredVal}
                onChange={(e) => setMeasuredVal(e.target.value)}
                placeholder={`Value (${habit.target_unit})`}
                className="rounded-lg border border-surface-border bg-surface px-2.5 py-1.5 text-xs font-mono text-white"
              />
            )}
            <input
              type="text"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Today's habit note..."
              className={`${
                habit.target_unit ? 'sm:col-span-2' : 'sm:col-span-3'
              } rounded-lg border border-surface-border bg-surface px-2.5 py-1.5 text-xs text-white`}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNoteInput(false)}
              className="text-slate-400 hover:text-white px-2 py-1"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-emerald-600 px-3 py-1 font-semibold text-white hover:bg-emerald-500"
            >
              Save Today
            </button>
          </div>
        </form>
      )}

      {/* Interactive 21-day completion calendar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>21-Day Completion Calendar (click any box to toggle)</span>
          <span className="font-mono text-amber-400 flex items-center gap-1 font-semibold">
            <Flame className="h-3 w-3" /> {stats.streak || 0} streak
          </span>
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {calendarDates.map((d) => (
            <button
              key={d.date}
              type="button"
              onClick={() => onToggleDate(habit, d.date, !d.completed)}
              title={`${d.date}: ${d.completed ? 'Completed' : 'Not completed'}${
                d.note ? ` — ${d.note}` : ''
              }`}
              className={`h-6 rounded-md border text-[10px] font-mono flex items-center justify-center transition-colors ${
                d.completed
                  ? 'border-emerald-400/50 text-slate-950 font-bold'
                  : d.date === todayDate
                  ? 'border-indigo-500/60 bg-surface-subtle text-indigo-300'
                  : 'border-surface-border/60 bg-surface-subtle/50 text-slate-500 hover:border-slate-500'
              }`}
              style={
                d.completed ? { backgroundColor: habit.color || '#22C55E' } : undefined
              }
            >
              {d.date.slice(8)}
            </button>
          ))}
        </div>
      </div>

      {/* Weekly & Monthly consistency footer */}
      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-surface-border/60 text-center text-xs">
        <div className="rounded-lg bg-surface-subtle/50 py-1.5 px-2">
          <span className="text-[10px] text-slate-400 block">This Week</span>
          <span className="font-mono font-semibold text-white">
            {stats.completedThisWeek}/{stats.weeklyTarget} ({stats.weeklyConsistency}%)
          </span>
        </div>
        <div className="rounded-lg bg-surface-subtle/50 py-1.5 px-2">
          <span className="text-[10px] text-slate-400 block">Monthly</span>
          <span className="font-mono font-semibold text-emerald-400">
            {stats.monthlyConsistency}%
          </span>
        </div>
        <div className="rounded-lg bg-surface-subtle/50 py-1.5 px-2">
          <span className="text-[10px] text-slate-400 block">90d Logs</span>
          <span className="font-mono font-semibold text-sky-400">{stats.totalCompletions}</span>
        </div>
      </div>
    </div>
  );
}
