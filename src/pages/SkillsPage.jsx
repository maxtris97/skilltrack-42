import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Compass,
  Plus,
  Search,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Archive,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchSkills,
  createSkill,
  updateSkill,
  deleteSkill,
  initializeStarterWorkspace,
} from '../services/skillService';
import SkillCard from '../components/skills/SkillCard';
import SkillModal from '../components/skills/SkillModal';
import ConfirmModal from '../components/common/ConfirmModal';
import EmptyState from '../components/common/EmptyState';
import MigrationNoticeBanner from '../components/common/MigrationNoticeBanner';

export default function SkillsPage() {
  const { user } = useAuth();
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [migrationRequired, setMigrationRequired] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All Categories');
  const [showArchived, setShowArchived] = useState(false);

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [selectedSkill, setSelectedSkill] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [skillToDelete, setSkillToDelete] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [starterLoading, setStarterLoading] = useState(false);

  const loadSkills = useCallback(
    async (showRefresh = false) => {
      if (!user) return;
      if (showRefresh) setRefreshing(true);
      else setLoading(true);

      const { data, error, migrationRequired: needsMig } = await fetchSkills(user.id, showArchived);
      setMigrationRequired(needsMig);
      if (error && !needsMig) {
        setFeedback({ text: error, type: 'error' });
      }
      setSkills(data || []);
      setLoading(false);
      setRefreshing(false);
    },
    [user, showArchived]
  );

  useEffect(() => {
    loadSkills();
  }, [loadSkills]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(skills.map((s) => s.category).filter(Boolean)));
    return ['All Categories', ...unique];
  }, [skills]);

  const filteredSkills = useMemo(() => {
    return skills.filter((s) => {
      if (!showArchived && s.is_archived) return false;
      if (categoryFilter !== 'All Categories' && s.category !== categoryFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const match =
          s.name.toLowerCase().includes(q) ||
          (s.category || '').toLowerCase().includes(q) ||
          (s.description || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [skills, categoryFilter, searchQuery, showArchived]);

  const handleLoadStarter = async () => {
    if (!user) return;
    setStarterLoading(true);
    setFeedback({ text: '', type: '' });

    const res = await initializeStarterWorkspace(user.id);
    if (res.success) {
      setFeedback({
        text: `Loaded ${res.skills_added} skills, ${res.topics_added} Java roadmap topics, ${res.habits_added} habits (${res.legacy_migrated} legacy topics migrated).`,
        type: 'success',
      });
      await loadSkills(true);
    } else {
      setFeedback({ text: res.error, type: 'error' });
    }
    setStarterLoading(false);
  };

  const handleSaveSkill = async (payload) => {
    setActionLoading(true);
    if (modalMode === 'create') {
      const { error } = await createSkill(user.id, payload);
      if (error) {
        setFeedback({ text: error, type: 'error' });
      } else {
        setFeedback({ text: `Created skill "${payload.name}"!`, type: 'success' });
        setModalOpen(false);
        await loadSkills(true);
      }
    } else {
      const { error } = await updateSkill(selectedSkill.id, payload);
      if (error) {
        setFeedback({ text: error, type: 'error' });
      } else {
        setFeedback({ text: `Updated "${payload.name}"!`, type: 'success' });
        setModalOpen(false);
        await loadSkills(true);
      }
    }
    setActionLoading(false);
  };

  const handleArchiveToggle = async (skill) => {
    const { error } = await updateSkill(skill.id, { is_archived: !skill.is_archived });
    if (error) {
      setFeedback({ text: error, type: 'error' });
    } else {
      setFeedback({
        text: skill.is_archived ? `Restored "${skill.name}".` : `Archived "${skill.name}".`,
        type: 'success',
      });
      await loadSkills(true);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!skillToDelete) return;
    setActionLoading(true);
    const { error } = await deleteSkill(skillToDelete.id);
    if (error) {
      setFeedback({ text: error, type: 'error' });
    } else {
      setFeedback({ text: `Deleted skill "${skillToDelete.name}".`, type: 'success' });
      setDeleteModalOpen(false);
      await loadSkills(true);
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
            <Compass className="h-6 w-6 text-indigo-400" />
            My Skills Library
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Organize technical & personal growth skills with custom categories, priorities, and roadmaps
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleLoadStarter}
            disabled={starterLoading || migrationRequired}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-xs font-medium text-indigo-300 hover:bg-indigo-500/20 disabled:opacity-50"
            title="Loads Programming, DSA, Web Dev, Technical & Personal Dev starter skills + Java roadmap"
          >
            {starterLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>Load Starter Set</span>
          </button>

          <button
            onClick={() => loadSkills(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-surface-border bg-surface px-3 py-2 text-xs font-medium text-slate-300 hover:bg-surface-elevated"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-indigo-400' : ''}`} />
          </button>

          <button
            onClick={() => {
              setSelectedSkill(null);
              setModalMode('create');
              setModalOpen(true);
            }}
            disabled={migrationRequired}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            <span>Add Skill</span>
          </button>
        </div>
      </div>

      {/* Category Filter Tabs & Search */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-xl px-3 py-1.5 font-medium whitespace-nowrap transition-colors ${
                categoryFilter === cat
                  ? 'bg-indigo-600 text-white'
                  : 'border border-surface-border bg-surface text-slate-400 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-surface-border bg-surface px-3 py-2 text-xs flex-1 md:w-60">
            <Search className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search skills..."
              className="w-full bg-transparent text-white placeholder-slate-500 focus:outline-none text-xs"
            />
          </div>

          <button
            onClick={() => setShowArchived((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium whitespace-nowrap ${
              showArchived
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                : 'border-surface-border bg-surface text-slate-400 hover:text-white'
            }`}
          >
            <Archive className="h-3.5 w-3.5" />
            <span>Archived</span>
          </button>
        </div>
      </div>

      {/* Content Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-44 rounded-2xl border border-surface-border bg-surface-subtle/50" />
          ))}
        </div>
      ) : filteredSkills.length === 0 ? (
        <EmptyState
          title={skills.length === 0 ? 'No skills created yet' : 'No skills match your filters'}
          description={
            skills.length === 0
              ? 'Create your own custom skills or click "Load Starter Set" to import Programming, DSA, Web Development, SQL, System Design & Personal Development skills.'
              : 'Try switching categories or clearing your search query.'
          }
          actionLabel={skills.length === 0 ? 'Add Your First Skill' : 'Reset Filters'}
          icon={Compass}
          onAction={
            skills.length === 0
              ? () => {
                  setSelectedSkill(null);
                  setModalMode('create');
                  setModalOpen(true);
                }
              : () => {
                  setCategoryFilter('All Categories');
                  setSearchQuery('');
                }
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSkills.map((skill) => (
            <SkillCard
              key={skill.id}
              skill={skill}
              onEdit={(s) => {
                setSelectedSkill(s);
                setModalMode('edit');
                setModalOpen(true);
              }}
              onArchiveToggle={handleArchiveToggle}
              onDelete={(s) => {
                setSkillToDelete(s);
                setDeleteModalOpen(true);
              }}
            />
          ))}
        </div>
      )}

      <SkillModal
        isOpen={modalOpen}
        mode={modalMode}
        initialData={selectedSkill}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveSkill}
        loading={actionLoading}
      />

      <ConfirmModal
        isOpen={deleteModalOpen}
        title="Delete Skill"
        message={`Deleting "${skillToDelete?.name}" will also remove all topics in its roadmap. Study logs will remain safe. Consider archiving instead if you want to keep its history.`}
        confirmText="Delete Skill"
        confirmVariant="danger"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteModalOpen(false)}
        loading={actionLoading}
      />
    </div>
  );
}
