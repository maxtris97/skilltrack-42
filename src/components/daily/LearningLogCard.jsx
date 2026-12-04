import React from 'react';
import {
  Clock,
  Calendar,
  Star,
  Edit2,
  Trash2,
  CheckSquare,
  Lightbulb,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import { formatDisplayDate } from '../../utils/dateUtils';

export default function LearningLogCard({ log, onEdit, onDelete }) {
  const hours = (log.duration_minutes / 60).toFixed(1);

  return (
    <div className="rounded-2xl border border-surface-border bg-surface p-4 shadow-sm hover:border-surface-elevated transition-colors space-y-3">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-surface-border/60">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
            {log.subject}
          </span>
          <span className="flex items-center gap-1 text-[11px] font-mono text-slate-400">
            <Calendar className="h-3 w-3 text-slate-500" />
            {formatDisplayDate(log.study_date)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-xl border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-sky-400">
            <Clock className="h-3 w-3" />
            {log.duration_minutes >= 60 ? `${hours} hrs` : `${log.duration_minutes} mins`}
          </span>

          <button
            onClick={() => onEdit(log)}
            className="rounded-lg p-1 text-slate-400 hover:bg-surface-elevated hover:text-white"
            title="Edit session"
          >
            <Edit2 className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onDelete(log)}
            className="rounded-lg p-1 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400"
            title="Delete session"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Topic, Description & Rating */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-0.5 min-w-0">
          <h4 className="text-sm font-semibold text-white">
            {log.topic || `${log.subject} Study Session`}
          </h4>
          {log.description && (
            <p className="text-xs text-slate-400">{log.description}</p>
          )}
        </div>

        <div className="flex items-center gap-0.5 shrink-0" title={`Productivity: ${log.productivity_rating}/5`}>
          {[1, 2, 3, 4, 5].map((star) => (
            <Star
              key={star}
              className={`h-3.5 w-3.5 ${
                star <= (log.productivity_rating || 3)
                  ? 'fill-amber-400 text-amber-400'
                  : 'text-slate-700'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Structured Sections */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
        {log.tasks_completed && (
          <div className="rounded-xl border border-surface-border/70 bg-surface-subtle/60 p-2.5">
            <span className="text-[10px] font-semibold uppercase text-emerald-400 flex items-center gap-1 mb-1">
              <CheckSquare className="h-3 w-3" /> Tasks Completed
            </span>
            <p className="text-slate-300 whitespace-pre-wrap leading-relaxed">{log.tasks_completed}</p>
          </div>
        )}

        {(log.key_learning || log.reflection) && (
          <div className="rounded-xl border border-surface-border/70 bg-surface-subtle/60 p-2.5">
            <span className="text-[10px] font-semibold uppercase text-indigo-400 flex items-center gap-1 mb-1">
              <Lightbulb className="h-3 w-3" /> Key Learning
            </span>
            <p className="text-slate-300 whitespace-pre-wrap leading-relaxed">
              {log.key_learning || log.reflection}
            </p>
          </div>
        )}

        {log.difficulties_faced && (
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-2.5">
            <span className="text-[10px] font-semibold uppercase text-amber-400 flex items-center gap-1 mb-1">
              <AlertTriangle className="h-3 w-3" /> Difficulties Faced
            </span>
            <p className="text-slate-300 whitespace-pre-wrap leading-relaxed">{log.difficulties_faced}</p>
          </div>
        )}

        {log.next_steps && (
          <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-2.5">
            <span className="text-[10px] font-semibold uppercase text-sky-400 flex items-center gap-1 mb-1">
              <ArrowRight className="h-3 w-3" /> Next Steps
            </span>
            <p className="text-slate-300 whitespace-pre-wrap leading-relaxed">{log.next_steps}</p>
          </div>
        )}
      </div>
    </div>
  );
}
