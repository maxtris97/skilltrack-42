import React, { useState, useEffect } from 'react';
import { X, RotateCw, Calendar, Loader2 } from 'lucide-react';
import { getIndiaFutureDate } from '../../utils/dateUtils';

export default function CompleteRevisionModal({
  isOpen,
  item,
  onClose,
  onConfirm,
  loading = false,
}) {
  const [nextDate, setNextDate] = useState(getIndiaFutureDate(7));
  const [notes, setNotes] = useState('');
  const [markMastered, setMarkMastered] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setNextDate(getIndiaFutureDate(7));
      setNotes('');
      setMarkMastered(false);
    }
  }, [isOpen, item]);

  if (!isOpen || !item) return null;

  const intervals = [
    { label: '+3 days', days: 3 },
    { label: '+7 days', days: 7 },
    { label: '+14 days', days: 14 },
    { label: '+30 days', days: 30 },
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm(item, nextDate || null, notes, markMastered);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-md my-8 rounded-2xl border border-surface-border bg-surface p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-surface-border">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
              <RotateCw className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Complete Revision</h2>
              <p className="text-xs text-slate-400 truncate max-w-[260px]">{item.title}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-surface-elevated hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="space-y-2">
            <label className="text-slate-300 font-medium flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-amber-400" />
              Schedule Next Revision Date
            </label>
            <div className="flex flex-wrap gap-1.5">
              {intervals.map((iv) => {
                const target = getIndiaFutureDate(iv.days);
                return (
                  <button
                    key={iv.days}
                    type="button"
                    onClick={() => setNextDate(target)}
                    className={`rounded-lg px-2.5 py-1 font-medium border ${
                      nextDate === target
                        ? 'border-indigo-500 bg-indigo-500/20 text-indigo-300'
                        : 'border-surface-border bg-surface-subtle text-slate-300 hover:text-white'
                    }`}
                  >
                    {iv.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setNextDate('')}
                className={`rounded-lg px-2.5 py-1 font-medium border ${
                  nextDate === ''
                    ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                    : 'border-surface-border bg-surface-subtle text-slate-400 hover:text-white'
                }`}
              >
                No Next Date
              </button>
            </div>
            <input
              type="date"
              value={nextDate}
              onChange={(e) => setNextDate(e.target.value)}
              className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs font-mono text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2 rounded-xl border border-surface-border bg-surface-subtle/60 p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={markMastered}
              onChange={(e) => setMarkMastered(e.target.checked)}
              className="rounded border-slate-600 bg-surface text-emerald-500"
            />
            <span className="text-slate-200">
              {item.item_type === 'dsa_problem'
                ? 'Also update DSA status to Solved'
                : 'Also update topic status to Confident'}
            </span>
          </label>

          <div className="space-y-1">
            <label className="text-slate-300 font-medium block">Revision Notes (Optional)</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="How smoothly did recall go? Anything still fuzzy?"
              className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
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
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-500 disabled:opacity-50"
            >
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Save Revision</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
