import React from 'react';
import { Link } from 'react-router-dom';
import {
  Edit2,
  Trash2,
  Archive,
  RotateCcw,
  Map,
  Clock,
  Layers,
  ArrowUpRight,
} from 'lucide-react';

export default function SkillCard({
  skill,
  onEdit,
  onArchiveToggle,
  onDelete,
}) {
  const priorityStyle = {
    Critical: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
    High: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    Medium: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
    Low: 'text-slate-400 bg-slate-500/10 border-slate-500/20',
  }[skill.priority] || 'text-slate-400 bg-slate-500/10 border-slate-500/20';

  const statusStyle = {
    Active: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    Paused: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    Completed: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
    Archived: 'text-slate-400 bg-slate-500/10 border-slate-500/20',
  }[skill.status] || 'text-slate-400 bg-slate-500/10 border-slate-500/20';

  const stats = skill.topicStats || { total: 0, completed: 0 };

  return (
    <div className="rounded-2xl border border-surface-border bg-surface p-5 shadow-sm hover:border-surface-elevated transition-colors flex flex-col justify-between space-y-4">
      <div className="space-y-3">
        {/* Top badges & actions */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full shrink-0"
              style={{ backgroundColor: skill.color || '#6366F1' }}
            />
            <span className="text-[11px] font-medium text-slate-400">{skill.category}</span>
            <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${priorityStyle}`}>
              {skill.priority}
            </span>
            <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${statusStyle}`}>
              {skill.status}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => onEdit(skill)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-surface-elevated hover:text-white transition-colors"
              title="Edit skill"
            >
              <Edit2 className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => onArchiveToggle(skill)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-surface-elevated hover:text-amber-400 transition-colors"
              title={skill.is_archived ? 'Restore skill' : 'Archive skill'}
            >
              {skill.is_archived ? (
                <RotateCcw className="h-3.5 w-3.5" />
              ) : (
                <Archive className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              onClick={() => onDelete(skill)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400 transition-colors"
              title="Delete skill"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Name & Description */}
        <div>
          <h3 className="text-base font-semibold text-white tracking-tight">{skill.name}</h3>
          {skill.description && (
            <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
              {skill.description}
            </p>
          )}
        </div>
      </div>

      {/* Progress & Meta Footer */}
      <div className="space-y-3 pt-2 border-t border-surface-border/60">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400 flex items-center gap-1">
              <Layers className="h-3 w-3" />
              {stats.completed} / {stats.total} topics mastered
            </span>
            <span className="font-mono font-semibold text-white">{skill.progressPercent}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${skill.progressPercent}%`,
                backgroundColor: skill.color || '#6366F1',
              }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-xs pt-1">
          <span className="flex items-center gap-1 text-[11px] font-mono text-slate-400">
            <Clock className="h-3 w-3 text-sky-400" />
            {skill.studyHours || 0} hrs logged
          </span>

          <Link
            to={`/roadmaps?skill=${skill.id}`}
            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300"
          >
            <Map className="h-3.5 w-3.5" />
            <span>Open Roadmap</span>
            <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
