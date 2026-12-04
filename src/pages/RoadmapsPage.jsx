import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Map,
  Plus,
  Search,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Compass,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchSkills } from '../services/skillService';
import {
  fetchSkillTopics,
  createSkillTopic,
  updateSkillTopic,
  deleteSkillTopic,
  reorderSiblingTopics,
  buildTopicTree,
  computeRoadmapProgress,
  TOPIC_STATUSES,
} from '../services/roadmapService';
import { JAVA_STARTER_ROADMAP } from '../data/starterTemplates';
import TopicTreeItem from '../components/roadmaps/TopicTreeItem';
import RoadmapTopicModal from '../components/roadmaps/RoadmapTopicModal';
import ConfirmModal from '../components/common/ConfirmModal';
import EmptyState from '../components/common/EmptyState';
import MigrationNoticeBanner from '../components/common/MigrationNoticeBanner';

export default function RoadmapsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const skillIdParam = searchParams.get('skill');

  const [skills, setSkills] = useState([]);
  const [selectedSkillId, setSelectedSkillId] = useState(skillIdParam || '');
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [migrationRequired, setMigrationRequired] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [draggedNode, setDraggedNode] = useState(null);

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [parentTopic, setParentTopic] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [topicToDelete, setTopicToDelete] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadSkillsAndTopics = useCallback(
    async (showRefresh = false) => {
      if (!user) return;
      if (showRefresh) setRefreshing(true);
      else setLoading(true);

      const { data: skillsData, migrationRequired: needsMig } = await fetchSkills(user.id, false);
      setMigrationRequired(needsMig);
      setSkills(skillsData || []);

      let activeSkillId = skillIdParam || selectedSkillId;
      if (!activeSkillId || !(skillsData || []).some((s) => s.id === activeSkillId)) {
        const java = (skillsData || []).find((s) => s.name.toLowerCase() === 'java');
        activeSkillId = java?.id || skillsData?.[0]?.id || '';
      }
      setSelectedSkillId(activeSkillId);

      if (activeSkillId) {
        const { data: topicRows } = await fetchSkillTopics(user.id, activeSkillId);
        setTopics(topicRows || []);
      } else {
        setTopics([]);
      }

      setLoading(false);
      setRefreshing(false);
    },
    [user, skillIdParam, selectedSkillId]
  );

  useEffect(() => {
    loadSkillsAndTopics();
  }, [loadSkillsAndTopics]);

  const activeSkill = useMemo(
    () => skills.find((s) => s.id === selectedSkillId) || null,
    [skills, selectedSkillId]
  );

  const progress = useMemo(() => computeRoadmapProgress(topics), [topics]);

  const filteredTopics = useMemo(() => {
    if (statusFilter === 'all' && !searchQuery.trim()) {
      return topics;
    }
    const q = searchQuery.toLowerCase().trim();
    const matching = topics.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (q && !t.title.toLowerCase().includes(q) && !(t.description || '').toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    // Include ancestor chain so hierarchy remains visible
    const byId = new Map(topics.map((t) => [t.id, t]));
    const includeIds = new Set(matching.map((t) => t.id));
    matching.forEach((t) => {
      let parentId = t.parent_topic_id;
      while (parentId && byId.has(parentId)) {
        includeIds.add(parentId);
        parentId = byId.get(parentId).parent_topic_id;
      }
    });
    return topics.filter((t) => includeIds.has(t.id));
  }, [topics, statusFilter, searchQuery]);

  const topicTree = useMemo(() => buildTopicTree(filteredTopics), [filteredTopics]);

  const handleSelectSkill = (id) => {
    setSelectedSkillId(id);
    setSearchParams(id ? { skill: id } : {});
  };

  const handleStatusChange = async (node, newStatus) => {
    const { data, error } = await updateSkillTopic(node.id, { status: newStatus });
    if (error) {
      setFeedback({ text: error, type: 'error' });
    } else {
      setTopics((prev) => prev.map((t) => (t.id === node.id ? { ...t, ...data } : t)));
    }
  };

  const handleSaveTopic = async (payload) => {
    setActionLoading(true);
    if (modalMode === 'create') {
      const siblingCount = topics.filter(
        (t) => (t.parent_topic_id || null) === (payload.parent_topic_id || null)
      ).length;
      const { data, error } = await createSkillTopic(user.id, {
        ...payload,
        sort_order: siblingCount + 1,
      });
      if (error) {
        setFeedback({ text: error, type: 'error' });
      } else {
        setTopics((prev) => [...prev, data]);
        setModalOpen(false);
        setFeedback({ text: `Added "${payload.title}" to roadmap.`, type: 'success' });
      }
    } else {
      const { data, error } = await updateSkillTopic(selectedTopic.id, payload);
      if (error) {
        setFeedback({ text: error, type: 'error' });
      } else {
        setTopics((prev) => prev.map((t) => (t.id === selectedTopic.id ? { ...t, ...data } : t)));
        setModalOpen(false);
        setFeedback({ text: `Updated "${payload.title}".`, type: 'success' });
      }
    }
    setActionLoading(false);
  };

  const handleDeleteConfirm = async () => {
    if (!topicToDelete) return;
    setActionLoading(true);
    const { error } = await deleteSkillTopic(topicToDelete.id);
    if (error) {
      setFeedback({ text: error, type: 'error' });
    } else {
      const { data } = await fetchSkillTopics(user.id, selectedSkillId);
      setTopics(data || []);
      setDeleteModalOpen(false);
      setFeedback({ text: `Deleted "${topicToDelete.title}".`, type: 'success' });
    }
    setActionLoading(false);
  };

  const reorderSiblings = async (parentId, reordered) => {
    const updatedMap = new Map(reordered.map((item, i) => [item.id, i + 1]));
    setTopics((prev) =>
      prev.map((t) =>
        updatedMap.has(t.id) ? { ...t, sort_order: updatedMap.get(t.id) } : t
      )
    );
    await reorderSiblingTopics(reordered);
  };

  const handleMoveSibling = async (node, direction) => {
    const siblings = topics
      .filter((t) => (t.parent_topic_id || null) === (node.parent_topic_id || null))
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

    const idx = siblings.findIndex((s) => s.id === node.id);
    const targetIdx = idx + direction;
    if (idx === -1 || targetIdx < 0 || targetIdx >= siblings.length) return;

    const copy = [...siblings];
    const [moved] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, moved);
    await reorderSiblings(node.parent_topic_id || null, copy);
  };

  const handleDropOnSibling = async (targetNode) => {
    if (!draggedNode || draggedNode.id === targetNode.id) return;
    if ((draggedNode.parent_topic_id || null) !== (targetNode.parent_topic_id || null)) {
      setDraggedNode(null);
      return;
    }

    const siblings = topics
      .filter((t) => (t.parent_topic_id || null) === (targetNode.parent_topic_id || null))
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

    const fromIdx = siblings.findIndex((s) => s.id === draggedNode.id);
    const toIdx = siblings.findIndex((s) => s.id === targetNode.id);
    if (fromIdx === -1 || toIdx === -1) return;

    const copy = [...siblings];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    setDraggedNode(null);
    await reorderSiblings(targetNode.parent_topic_id || null, copy);
  };

  const handleSeedJavaStarter = async () => {
    if (!user || !activeSkill) return;
    setActionLoading(true);
    for (const item of JAVA_STARTER_ROADMAP) {
      await createSkillTopic(user.id, { ...item, skill_id: activeSkill.id });
    }
    const { data } = await fetchSkillTopics(user.id, activeSkill.id);
    setTopics(data || []);
    setFeedback({ text: `Loaded ${JAVA_STARTER_ROADMAP.length} starter topics for ${activeSkill.name}!`, type: 'success' });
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
            <Map className="h-6 w-6 text-indigo-400" />
            Skill Roadmaps & Topic Mastery
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Design custom hierarchical learning roadmaps with unlimited topics, subtopics & resources
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => loadSkillsAndTopics(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-surface-border bg-surface px-3 py-2 text-xs font-medium text-slate-300 hover:bg-surface-elevated"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-indigo-400' : ''}`} />
          </button>

          {activeSkill && (
            <button
              onClick={() => {
                setSelectedTopic(null);
                setParentTopic(null);
                setModalMode('create');
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              <Plus className="h-4 w-4" />
              <span>Add Topic</span>
            </button>
          )}
        </div>
      </div>

      {/* Skill Selector & Progress Card */}
      {skills.length > 0 && (
        <div className="rounded-2xl border border-surface-border bg-surface p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <label className="text-xs font-medium text-slate-400 shrink-0">Active Skill:</label>
              <select
                value={selectedSkillId}
                onChange={(e) => handleSelectSkill(e.target.value)}
                className="rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs font-semibold text-white focus:border-indigo-500 focus:outline-none min-w-[200px]"
              >
                {skills.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.category})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-3 text-xs font-mono">
              <span className="text-emerald-400 font-semibold">{progress.completed} Mastered</span>
              <span className="text-sky-400">{progress.learning} Learning</span>
              <span className="text-amber-400">{progress.needsPractice} Needs Practice</span>
              <span className="text-slate-400">{progress.total} Total</span>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-400">Roadmap Mastery Progress</span>
              <span className="font-mono font-semibold text-white">{progress.percentage}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${progress.percentage}%`,
                  backgroundColor: activeSkill?.color || '#6366F1',
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Search & Status Filters */}
      {activeSkill && topics.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-surface-border bg-surface px-3 py-2 text-xs flex-1">
            <Search className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topics or descriptions..."
              className="w-full bg-transparent text-white placeholder-slate-500 focus:outline-none text-xs"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-surface-border bg-surface px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            {TOPIC_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-16 rounded-xl border border-surface-border bg-surface-subtle/50" />
          ))}
        </div>
      ) : skills.length === 0 ? (
        <EmptyState
          title="Create a skill first to build its roadmap"
          description="Go to My Skills to add your first skill or load the starter skills library."
          actionLabel="Go to My Skills"
          icon={Compass}
          onAction={() => navigate('/skills')}
        />
      ) : topicTree.length === 0 ? (
        <div className="rounded-2xl border border-surface-border bg-surface p-8 text-center space-y-4">
          <Map className="h-8 w-8 text-indigo-400 mx-auto" />
          <div>
            <h3 className="text-base font-semibold text-white">
              {topics.length === 0
                ? `No topics yet for ${activeSkill?.name}`
                : 'No topics match your current filter'}
            </h3>
            <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
              Add topics and nested subtopics to map out your complete learning path.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => {
                setSelectedTopic(null);
                setParentTopic(null);
                setModalMode('create');
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              <Plus className="h-4 w-4" />
              <span>Add First Topic</span>
            </button>
            {activeSkill?.name?.toLowerCase() === 'java' && topics.length === 0 && (
              <button
                onClick={handleSeedJavaStarter}
                disabled={actionLoading}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-2 text-xs font-semibold text-indigo-300 hover:bg-indigo-500/20"
              >
                <Sparkles className="h-4 w-4" />
                <span>Load Example Java Roadmap</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {topicTree.map((node, idx) => (
            <TopicTreeItem
              key={node.id}
              node={node}
              depth={0}
              siblingIndex={idx}
              siblingCount={topicTree.length}
              onStatusChange={handleStatusChange}
              onAddSubtopic={(parent) => {
                setSelectedTopic(null);
                setParentTopic(parent);
                setModalMode('create');
                setModalOpen(true);
              }}
              onEdit={(item) => {
                setSelectedTopic(item);
                setParentTopic(null);
                setModalMode('edit');
                setModalOpen(true);
              }}
              onDelete={(item) => {
                setTopicToDelete(item);
                setDeleteModalOpen(true);
              }}
              onMoveSibling={handleMoveSibling}
              onDragStart={setDraggedNode}
              onDropOnSibling={handleDropOnSibling}
            />
          ))}
        </div>
      )}

      <RoadmapTopicModal
        isOpen={modalOpen}
        mode={modalMode}
        initialData={selectedTopic}
        parentTopic={parentTopic}
        skillId={selectedSkillId}
        flatTopics={topics}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveTopic}
        loading={actionLoading}
      />

      <ConfirmModal
        isOpen={deleteModalOpen}
        title="Delete Roadmap Topic"
        message={`Are you sure you want to delete "${topicToDelete?.title}"? Any nested subtopics inside it will also be deleted.`}
        confirmText="Delete Topic"
        confirmVariant="danger"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteModalOpen(false)}
        loading={actionLoading}
      />
    </div>
  );
}
