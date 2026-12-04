import React, { useState } from 'react';
import {
  ChevronRight,
  ChevronDown,
  GripVertical,
  Plus,
  Edit2,
  Trash2,
  ExternalLink,
  Calendar,
  FileText,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { TOPIC_STATUSES } from '../../services/roadmapService';

const STATUS_STYLES = {
  'Not Started': 'text-slate-400 bg-slate-500/10 border-slate-500/20',
  Learning: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
  'Needs Practice': 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  Confident: 'text-violet-400 bg-violet-500/10 border-violet-500/20',
  Completed: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
};

export default function TopicTreeItem({
  node,
  depth = 0,
  siblingIndex = 0,
  siblingCount = 1,
  onStatusChange,
  onAddSubtopic,
  onEdit,
  onDelete,
  onMoveSibling,
  onDragStart,
  onDropOnSibling,
}) {
  const [expanded, setExpanded] = useState(true);
  const [showDetails, setShowDetails] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const hasChildren = node.children && node.children.length > 0;
  const resources = Array.isArray(node.resources) ? node.resources : [];

  return (
    <div className="space-y-1.5">
      <div
        draggable
        onDragStart={(e) => {
          e.stopPropagation();
          onDragStart?.(node);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragOver(false);
          onDropOnSibling?.(node);
        }}
        className={`rounded-xl border bg-surface p-3.5 transition-colors ${
          dragOver
            ? 'border-indigo-500 bg-indigo-500/10'
            : 'border-surface-border hover:border-surface-elevated'
        }`}
        style={{ marginLeft: `${Math.min(depth, 5) * 20}px` }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          {/* Left: Drag, Expand, Title & Meta */}
          <div className="flex items-start gap-2 min-w-0 flex-1">
            <span
              className="mt-1 text-slate-600 hover:text-slate-300 cursor-grab shrink-0"
              title="Drag to reorder among siblings"
            >
              <GripVertical className="h-4 w-4" />
            </span>

            {hasChildren ? (
              <button
                onClick={() => setExpanded((prev) => !prev)}
                className="mt-0.5 rounded p-0.5 text-slate-400 hover:bg-surface-elevated hover:text-white shrink-0"
                title={expanded ? 'Collapse subtopics' : 'Expand subtopics'}
              >
                {expanded ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </button>
            ) : (
              <span className="w-5 shrink-0" />
            )}

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-white">{node.title}</span>
                <span className="rounded border border-surface-border bg-surface-subtle px-1.5 py-0.5 text-[10px] text-slate-400">
                  {node.difficulty}
                </span>
                <span className="rounded border border-surface-border bg-surface-subtle px-1.5 py-0.5 text-[10px] text-slate-400">
                  {node.priority}
                </span>
                {hasChildren && (
                  <span className="text-[10px] font-mono text-indigo-400">
                    {node.children.length} subtopic{node.children.length > 1 ? 's' : ''}
                  </span>
                )}
              </div>

              {node.description && (
                <p className="text-xs text-slate-400 leading-relaxed">{node.description}</p>
              )}

              {/* Quick meta row */}
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 pt-0.5">
                {node.revision_date && (
                  <span className="flex items-center gap-1 text-amber-400 font-mono">
                    <Calendar className="h-3 w-3" />
                    Revise: {node.revision_date}
                  </span>
                )}
                {node.completion_date && (
                  <span className="flex items-center gap-1 text-emerald-400 font-mono">
                    Done: {node.completion_date}
                  </span>
                )}
                {(node.notes || resources.length > 0) && (
                  <button
                    onClick={() => setShowDetails((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-indigo-400 hover:underline"
                  >
                    <FileText className="h-3 w-3" />
                    <span>
                      {showDetails ? 'Hide notes & resources' : `Notes & Resources (${resources.length})`}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right: Status selector & Actions */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <select
              value={node.status}
              onChange={(e) => onStatusChange(node, e.target.value)}
              className={`rounded-lg border px-2 py-1 text-[11px] font-semibold focus:outline-none cursor-pointer ${
                STATUS_STYLES[node.status] || STATUS_STYLES['Not Started']
              }`}
            >
              {TOPIC_STATUSES.map((st) => (
                <option key={st} value={st} className="bg-surface text-white">
                  {st}
                </option>
              ))}
            </select>

            {siblingCount > 1 && (
              <>
                <button
                  onClick={() => onMoveSibling(node, -1)}
                  disabled={siblingIndex === 0}
                  className="rounded-lg p-1 text-slate-400 hover:bg-surface-elevated hover:text-white disabled:opacity-30"
                  title="Move up"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => onMoveSibling(node, 1)}
                  disabled={siblingIndex === siblingCount - 1}
                  className="rounded-lg p-1 text-slate-400 hover:bg-surface-elevated hover:text-white disabled:opacity-30"
                  title="Move down"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </>
            )}

            <button
              onClick={() => onAddSubtopic(node)}
              className="inline-flex items-center gap-1 rounded-lg border border-surface-border bg-surface-subtle px-2 py-1 text-[11px] font-medium text-slate-300 hover:bg-indigo-600/20 hover:text-indigo-300"
              title="Add subtopic"
            >
              <Plus className="h-3 w-3" /> Subtopic
            </button>

            <button
              onClick={() => onEdit(node)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-surface-elevated hover:text-white"
              title="Edit topic"
            >
              <Edit2 className="h-3.5 w-3.5" />
            </button>

            <button
              onClick={() => onDelete(node)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400"
              title="Delete topic"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Collapsible Notes & Resources */}
        {showDetails && (
          <div className="mt-3 pt-3 border-t border-surface-border/60 space-y-2 text-xs">
            {node.notes && (
              <div className="rounded-lg bg-surface-subtle p-2.5 text-slate-300 whitespace-pre-wrap leading-relaxed">
                {node.notes}
              </div>
            )}
            {resources.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {resources.map((res, idx) => (
                  <a
                    key={idx}
                    href={res.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-sky-500/20 bg-sky-500/10 px-2.5 py-1 text-[11px] text-sky-300 hover:bg-sky-500/20"
                  >
                    <span>{res.title || res.url}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Recursive Subtopics */}
      {hasChildren && expanded && (
        <div className="space-y-1.5">
          {node.children.map((child, idx) => (
            <TopicTreeItem
              key={child.id}
              node={child}
              depth={depth + 1}
              siblingIndex={idx}
              siblingCount={node.children.length}
              onStatusChange={onStatusChange}
              onAddSubtopic={onAddSubtopic}
              onEdit={onEdit}
              onDelete={onDelete}
              onMoveSibling={onMoveSibling}
              onDragStart={onDragStart}
              onDropOnSibling={onDropOnSibling}
            />
          ))}
        </div>
      )}
    </div>
  );
}
