import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  CalendarDays,
  Clock,
  Star,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { getIndiaTodayDate } from '../../utils/dateUtils';

const QUICK_MINS = [15, 25, 30, 45, 60, 90, 120];

export default function LearningLogModal({
  isOpen,
  mode = 'create',
  initialData = null,
  prefillData = null,
  skills = [],
  topics = [],
  onClose,
  onSubmit,
  loading = false,
}) {
  const [studyDate, setStudyDate] = useState(getIndiaTodayDate());
  const [skillId, setSkillId] = useState('');
  const [customSubject, setCustomSubject] = useState('');
  const [topicId, setTopicId] = useState('');
  const [topicText, setTopicText] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [productivityRating, setProductivityRating] = useState(4);
  const [description, setDescription] = useState('');
  const [tasksCompleted, setTasksCompleted] = useState('');
  const [keyLearning, setKeyLearning] = useState('');
  const [difficultiesFaced, setDifficultiesFaced] = useState('');
  const [nextSteps, setNextSteps] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    const src = mode === 'edit' ? initialData : prefillData;
    if (src) {
      setStudyDate(src.study_date || getIndiaTodayDate());
      setSkillId(src.skill_id || '');
      setCustomSubject(src.subject || skills[0]?.name || 'General');
      setTopicId(src.topic_id || '');
      setTopicText(src.topic || '');
      setDurationMinutes(src.duration_minutes || 45);
      setProductivityRating(src.productivity_rating || 4);
      setDescription(src.description || '');
      setTasksCompleted(src.tasks_completed || '');
      setKeyLearning(src.key_learning || src.reflection || '');
      setDifficultiesFaced(src.difficulties_faced || '');
      setNextSteps(src.next_steps || '');
    } else {
      setStudyDate(getIndiaTodayDate());
      const firstSkill = skills[0];
      setSkillId(firstSkill?.id || '');
      setCustomSubject(firstSkill?.name || 'Java');
      setTopicId('');
      setTopicText('');
      setDurationMinutes(45);
      setProductivityRating(4);
      setDescription('');
      setTasksCompleted('');
      setKeyLearning('');
      setDifficultiesFaced('');
      setNextSteps('');
    }
    setErrorMsg('');
  }, [isOpen, mode, initialData, prefillData, skills]);

  const skillTopics = useMemo(() => {
    if (!skillId) return [];
    return topics.filter((t) => t.skill_id === skillId);
  }, [topics, skillId]);

  if (!isOpen) return null;

  const handleSkillChange = (val) => {
    if (val === '__custom__') {
      setSkillId('');
      setTopicId('');
    } else {
      setSkillId(val);
      const found = skills.find((s) => s.id === val);
      if (found) setCustomSubject(found.name);
      setTopicId('');
    }
  };

  const handleTopicSelect = (val) => {
    setTopicId(val);
    const found = skillTopics.find((t) => t.id === val);
    if (found) setTopicText(found.title);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const mins = parseInt(durationMinutes, 10);
    if (isNaN(mins) || mins <= 0) {
      setErrorMsg('Time spent must be greater than 0 minutes.');
      return;
    }
    if (!studyDate) {
      setErrorMsg('Study date is required.');
      return;
    }

    const selectedSkill = skills.find((s) => s.id === skillId);
    const finalSubject = selectedSkill ? selectedSkill.name : customSubject.trim() || 'General';

    onSubmit({
      study_date: studyDate,
      skill_id: skillId || null,
      subject: finalSubject,
      topic_id: topicId || null,
      topic: topicText.trim(),
      duration_minutes: mins,
      productivity_rating: productivityRating,
      description: description.trim(),
      tasks_completed: tasksCompleted.trim(),
      key_learning: keyLearning.trim(),
      difficulties_faced: difficultiesFaced.trim(),
      next_steps: nextSteps.trim(),
      reflection: keyLearning.trim() || description.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-2xl my-8 rounded-2xl border border-surface-border bg-surface p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-surface-border">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-400">
              <CalendarDays className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                {mode === 'edit' ? 'Edit Learning Session' : 'Log Daily Learning Session'}
              </h2>
              <p className="text-xs text-slate-400">
                Record skill, topic, deep work minutes, key learnings, blockers & next steps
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-slate-300 font-medium block">
                Date <span className="text-rose-400">*</span>
              </label>
              <input
                type="date"
                required
                value={studyDate}
                onChange={(e) => setStudyDate(e.target.value)}
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-slate-300 font-medium block">Skill</label>
              <select
                value={skillId || '__custom__'}
                onChange={(e) => handleSkillChange(e.target.value)}
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
              >
                {skills.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.category})
                  </option>
                ))}
                <option value="__custom__">Other / Custom Skill</option>
              </select>
            </div>

            {!skillId ? (
              <div className="space-y-1">
                <label className="text-slate-300 font-medium block">Custom Skill Name</label>
                <input
                  type="text"
                  value={customSubject}
                  onChange={(e) => setCustomSubject(e.target.value)}
                  placeholder="e.g. Docker, Communication..."
                  className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>
            ) : (
              <div className="space-y-1">
                <label className="text-slate-300 font-medium block">Roadmap Topic (Optional)</label>
                <select
                  value={topicId}
                  onChange={(e) => handleTopicSelect(e.target.value)}
                  className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">Select or type below...</option>
                  {skillTopics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-slate-300 font-medium block">Topic / Focus Area</label>
              <input
                type="text"
                value={topicText}
                onChange={(e) => {
                  setTopicText(e.target.value);
                  if (topicId) setTopicId('');
                }}
                placeholder="e.g. Collections HashMap, React Context API..."
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between">
                <label className="text-slate-300 font-medium">
                  Time Spent (Minutes) <span className="text-rose-400">*</span>
                </label>
                <span className="font-mono text-sky-400">
                  {(durationMinutes / 60).toFixed(1)} hrs
                </span>
              </div>
              <input
                type="number"
                min="1"
                max="720"
                required
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs font-mono text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] text-slate-500 uppercase mr-1 flex items-center gap-1">
              <Clock className="h-3 w-3" /> Presets:
            </span>
            {QUICK_MINS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setDurationMinutes(m)}
                className={`rounded-lg px-2 py-1 text-[11px] font-mono ${
                  parseInt(durationMinutes, 10) === m
                    ? 'bg-indigo-600 text-white font-semibold'
                    : 'border border-surface-border bg-surface-subtle text-slate-300 hover:text-white'
                }`}
              >
                {m}m
              </button>
            ))}

            <div className="ml-auto flex items-center gap-1">
              <span className="text-[11px] text-slate-400 mr-1">Productivity:</span>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setProductivityRating(star)}
                  className="p-0.5"
                >
                  <Star
                    className={`h-4 w-4 ${
                      star <= productivityRating
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-600'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-slate-300 font-medium block">Session Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief summary of what you practiced or built"
              className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-slate-300 font-medium block">Tasks Completed</label>
              <textarea
                rows={2}
                value={tasksCompleted}
                onChange={(e) => setTasksCompleted(e.target.value)}
                placeholder="Completed problems, chapters, endpoints..."
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-slate-300 font-medium block">Key Learning</label>
              <textarea
                rows={2}
                value={keyLearning}
                onChange={(e) => setKeyLearning(e.target.value)}
                placeholder="Main insights or concepts that clicked today"
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-slate-300 font-medium block">Difficulties Faced</label>
              <textarea
                rows={2}
                value={difficultiesFaced}
                onChange={(e) => setDifficultiesFaced(e.target.value)}
                placeholder="Confusion, bugs, or slow areas to revisit"
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-slate-300 font-medium block">Next Steps</label>
              <textarea
                rows={2}
                value={nextSteps}
                onChange={(e) => setNextSteps(e.target.value)}
                placeholder="What to tackle in the next session"
                className="w-full rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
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
              <span>{mode === 'edit' ? 'Update Session' : 'Save Session'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
