import React, { useState, useEffect } from 'react';
import {
  X,
  Map,
  Plus,
  Trash2,
  Link as LinkIcon,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import {
  TOPIC_STATUSES,
  TOPIC_PRIORITIES,
  TOPIC_DIFFICULTIES,
} from '../../services/roadmapService';
import { getIndiaTodayDate } from '../../utils/dateUtils';

export default function RoadmapTopicModal({
  isOpen,
  mode = 'create',
  initialData = null,
  parentTopic = null,
  skillId,
  flatTopics = [],
  onClose,
  onSubmit,
  loading = false,
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [parentTopicId, setParentTopicId] = useState('');
  const [status, setStatus] = useState('Not Started');
  const [priority, setPriority] = useState('Medium');
  const [difficulty, setDifficulty] = useState('Medium');
  const [notes, setNotes] = useState('');
  const [startDate, setStartDate] = useState('');
  const [completionDate, setCompletionDate] = useState('');
  const [revisionDate, setRevisionDate] = useState('');
  const [resources, setResources] = useState([]);
  const [resTitle, setResTitle] = useState('');
  const [resUrl, setResUrl] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'edit' && initialData) {
      setTitle(initialData.title || '');
      setDescription(initialData.description || '');
      setParentTopicId(initialData.parent_topic_id || '');
      setStatus(initialData.status || 'Not Started');
      setPriority(initialData.priority || 'Medium');
      setDifficulty(initialData.difficulty || 'Medium');
      setNotes(initialData.notes || '');
      setStartDate(initialData.start_date || '');
      setCompletionDate(initialData.completion_date || '');
      setRevisionDate(initialData.revision_date || '');
      setResources(Array.isArray(initialData.resources) ? initialData.resources : []);
    } else {
      setTitle('');
      setDescription('');
      setParentTopicId(parentTopic?.id || '');
      setStatus('Not Started');
      setPriority('Medium');
      setDifficulty('Medium');
      setNotes('');
      setStartDate('');
      setCompletionDate('');
      setRevisionDate('');
      setResources([]);
    }
    setResTitle('');
    setResUrl('');
    setErrorMsg('');
  }, [isOpen, mode, initialData, parentTopic]);

  if (!isOpen) return null;

  const handleAddResource = () => {
    if (!resUrl.trim()) return;
    const url = resUrl.trim().startsWith('http') ? resUrl.trim() : `https://${resUrl.trim()}`;
    setResources((prev) => [
      ...prev,
      { title: resTitle.trim() || url, url },
    ]);
    setResTitle('');
    setResUrl('');
  };

  const handleRemoveResource = (idx) => {
    setResources((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleStatusChange = (nextStatus) => {
    setStatus(nextStatus);
    const today = getIndiaTodayDate();
    if (nextStatus !== 'Not Started' && !startDate) {
      setStartDate(today);
    }
    if (nextStatus === 'Completed' && !completionDate) {
      setCompletionDate(today);
    }
    if (nextStatus !== 'Completed') {
      setCompletionDate('');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('Topic name is required.');
      return;
    }

    // Auto-include pending resource input if user forgot to click +
    const finalResources = [...resources];
    if (resUrl.trim()) {
      const url = resUrl.trim().startsWith('http') ? resUrl.trim() : `https://${resUrl.trim()}`;
      finalResources.push({ title: resTitle.trim() || url, url });
    }

    onSubmit({
      skill_id: initialData?.skill_id || skillId,
      parent_topic_id: parentTopicId || null,
      title: title.trim(),
      description: description.trim(),
      status,
      priority,
      difficulty,
      notes: notes.trim(),
      start_date: startDate || null,
      completion_date: completionDate || null,
      revision_date: revisionDate || null,
      resources: finalResources,
    });
  };

  // Prevent selecting self as parent when editing
  const parentCandidates = flatTopics.filter(
    (t) => mode !== 'edit' || t.id !== initialData?.id
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-2xl my-8 rounded-2xl border border-surface-border bg-surface p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-surface-border">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-400">
              <Map className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                {mode === 'edit'
                  ? 'Edit Roadmap Topic'
                  : parentTopic
                  ? `Add Subtopic under "${parentTopic.title}"`
                  : 'Add Roadmap Topic'}
              </h2>
              <p className="text-xs text-slate-400">
                Build unlimited nested topics, notes, schedules, and learning resources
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
                Topic Name <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Multithreading & Concurrency"
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-slate-300 font-medium block">Parent Topic (Optional)</label>
              <select
                value={parentTopicId}
                onChange={(e) => setParentTopicId(e.target.value)}
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
              >
                <option value="">None (Top-Level Topic)</option>
                {parentCandidates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-slate-300 font-medium block">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Core concepts to master in this topic..."
              className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-slate-300 font-medium block">Status</label>
              <select
                value={status}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
              >
                {TOPIC_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-slate-300 font-medium block">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
              >
                {TOPIC_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-slate-300 font-medium block">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
              >
                {TOPIC_DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-slate-300 font-medium block">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-slate-300 font-medium block">Completion Date</label>
              <input
                type="date"
                value={completionDate}
                onChange={(e) => setCompletionDate(e.target.value)}
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-slate-300 font-medium block">Next Revision Date</label>
              <input
                type="date"
                value={revisionDate}
                onChange={(e) => setRevisionDate(e.target.value)}
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1">
            <label className="text-slate-300 font-medium block">Learning Notes & Key Takeaways</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write concepts understood, edge cases, code notes, or common pitfalls..."
              className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {/* Learning Resources */}
          <div className="space-y-2 rounded-xl border border-surface-border bg-surface-subtle/50 p-3">
            <label className="text-slate-300 font-medium flex items-center gap-1.5">
              <LinkIcon className="h-3.5 w-3.5 text-sky-400" />
              Learning Resources (Docs, Videos, Articles)
            </label>

            {resources.length > 0 && (
              <div className="space-y-1.5">
                {resources.map((res, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 rounded-lg border border-surface-border bg-surface px-2.5 py-1.5"
                  >
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sky-400 hover:underline truncate"
                    >
                      {res.title || res.url}
                    </a>
                    <button
                      type="button"
                      onClick={() => handleRemoveResource(idx)}
                      className="text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              <input
                type="text"
                value={resTitle}
                onChange={(e) => setResTitle(e.target.value)}
                placeholder="Resource label"
                className="sm:col-span-2 rounded-xl border border-surface-border bg-surface px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <input
                type="text"
                value={resUrl}
                onChange={(e) => setResUrl(e.target.value)}
                placeholder="https://..."
                className="sm:col-span-2 rounded-xl border border-surface-border bg-surface px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none font-mono"
              />
              <button
                type="button"
                onClick={handleAddResource}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-surface-border bg-surface-elevated px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-600 transition-colors"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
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
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{mode === 'edit' ? 'Save Topic' : 'Add Topic'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
