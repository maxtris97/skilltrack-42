import React, { useState, useEffect } from 'react';
import { X, Flame, AlertCircle, Loader2 } from 'lucide-react';
import { HABIT_CATEGORIES, HABIT_FREQUENCIES } from '../../services/habitService';
import { SKILL_COLORS } from '../../data/starterTemplates';

const WEEKDAYS = [
  { id: 1, label: 'Mon' },
  { id: 2, label: 'Tue' },
  { id: 3, label: 'Wed' },
  { id: 4, label: 'Thu' },
  { id: 5, label: 'Fri' },
  { id: 6, label: 'Sat' },
  { id: 0, label: 'Sun' },
];

export default function HabitModal({
  isOpen,
  mode = 'create',
  initialData = null,
  onClose,
  onSubmit,
  loading = false,
}) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Personal Development');
  const [description, setDescription] = useState('');
  const [frequencyType, setFrequencyType] = useState('Daily');
  const [targetDaysPerWeek, setTargetDaysPerWeek] = useState(5);
  const [targetDaysOfWeek, setTargetDaysOfWeek] = useState([1, 2, 3, 4, 5]);
  const [targetValue, setTargetValue] = useState('');
  const [targetUnit, setTargetUnit] = useState('');
  const [color, setColor] = useState('#22C55E');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'edit' && initialData) {
      setName(initialData.name || '');
      setCategory(initialData.category || 'Personal Development');
      setDescription(initialData.description || '');
      setFrequencyType(initialData.frequency_type || 'Daily');
      setTargetDaysPerWeek(initialData.target_days_per_week || 5);
      setTargetDaysOfWeek(
        Array.isArray(initialData.target_days_of_week)
          ? initialData.target_days_of_week
          : [1, 2, 3, 4, 5]
      );
      setTargetValue(initialData.target_value ?? '');
      setTargetUnit(initialData.target_unit || '');
      setColor(initialData.color || '#22C55E');
    } else {
      setName('');
      setCategory('Personal Development');
      setDescription('');
      setFrequencyType('Weekly Target');
      setTargetDaysPerWeek(5);
      setTargetDaysOfWeek([1, 2, 3, 4, 5]);
      setTargetValue('');
      setTargetUnit('');
      setColor('#22C55E');
    }
    setErrorMsg('');
  }, [isOpen, mode, initialData]);

  if (!isOpen) return null;

  const toggleWeekday = (dayId) => {
    setTargetDaysOfWeek((prev) =>
      prev.includes(dayId) ? prev.filter((d) => d !== dayId) : [...prev, dayId]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Habit name is required.');
      return;
    }
    if (frequencyType === 'Custom Days' && targetDaysOfWeek.length === 0) {
      setErrorMsg('Please select at least one day of the week.');
      return;
    }

    onSubmit({
      name: name.trim(),
      category,
      description: description.trim(),
      frequency_type: frequencyType,
      target_days_per_week:
        frequencyType === 'Daily'
          ? 7
          : frequencyType === 'Custom Days'
          ? targetDaysOfWeek.length
          : Number(targetDaysPerWeek) || 3,
      target_days_of_week: targetDaysOfWeek,
      target_value: targetValue === '' ? null : Number(targetValue),
      target_unit: targetUnit.trim(),
      color,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-lg my-8 rounded-2xl border border-surface-border bg-surface p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-surface-border">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
              <Flame className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                {mode === 'edit' ? 'Edit Habit' : 'Create Habit'}
              </h2>
              <p className="text-xs text-slate-400">
                Flexible scheduling, streaks & optional measurable targets
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-surface-elevated hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-slate-300 font-medium block">
                Habit Name <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Fitness, Graphic Design..."
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-slate-300 font-medium block">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
              >
                {HABIT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-slate-300 font-medium block">Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What counts as completing this habit?"
              className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {/* Flexible Frequency */}
          <div className="space-y-2 rounded-xl border border-surface-border bg-surface-subtle/50 p-3">
            <label className="text-slate-300 font-medium block">Frequency & Schedule</label>
            <div className="flex gap-1.5">
              {HABIT_FREQUENCIES.map((freq) => (
                <button
                  key={freq}
                  type="button"
                  onClick={() => setFrequencyType(freq)}
                  className={`flex-1 rounded-lg border py-1.5 text-xs font-medium ${
                    frequencyType === freq
                      ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300 font-semibold'
                      : 'border-surface-border bg-surface text-slate-400 hover:text-white'
                  }`}
                >
                  {freq}
                </button>
              ))}
            </div>

            {frequencyType === 'Weekly Target' && (
              <div className="flex items-center justify-between pt-2">
                <span className="text-slate-400">Target days per week:</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setTargetDaysPerWeek(n)}
                      className={`h-7 w-7 rounded-lg font-mono text-xs ${
                        Number(targetDaysPerWeek) === n
                          ? 'bg-emerald-600 text-white font-bold'
                          : 'border border-surface-border bg-surface text-slate-400 hover:text-white'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {frequencyType === 'Custom Days' && (
              <div className="flex flex-wrap gap-1.5 pt-2">
                {WEEKDAYS.map((wd) => {
                  const selected = targetDaysOfWeek.includes(wd.id);
                  return (
                    <button
                      key={wd.id}
                      type="button"
                      onClick={() => toggleWeekday(wd.id)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                        selected
                          ? 'bg-emerald-600 text-white'
                          : 'border border-surface-border bg-surface text-slate-400 hover:text-white'
                      }`}
                    >
                      {wd.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Optional Measurable Target & Color */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-slate-300 font-medium block">Target Value (Optional)</label>
              <input
                type="number"
                min="0"
                step="any"
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                placeholder="e.g. 45"
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs font-mono text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-slate-300 font-medium block">Unit (Optional)</label>
              <input
                type="text"
                value={targetUnit}
                onChange={(e) => setTargetUnit(e.target.value)}
                placeholder="mins, pages, posts..."
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-slate-300 font-medium block">Color</label>
              <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
                {SKILL_COLORS.slice(0, 6).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`h-5 w-5 rounded-full ${
                      color === c ? 'ring-2 ring-white scale-110' : 'opacity-70 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-surface-border">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-xl border border-surface-border px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-surface-subtle"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{mode === 'edit' ? 'Save Habit' : 'Create Habit'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
