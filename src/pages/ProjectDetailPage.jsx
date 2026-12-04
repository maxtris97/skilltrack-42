import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  FolderKanban,
  Plus,
  GitBranch,
  ExternalLink,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Bug,
  Sparkles,
  CheckSquare,
  FileText,
  Calendar,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchProjectById,
  updateProject,
  createProjectItem,
  updateProjectItem,
  deleteProjectItem,
  computeProjectMetrics,
  PROJECT_STATUSES,
  PROJECT_ITEM_STATUSES,
} from '../services/projectService';
import ProjectModal from '../components/projects/ProjectModal';
import ProjectItemModal from '../components/projects/ProjectItemModal';
import ConfirmModal from '../components/common/ConfirmModal';
import ProgressBar from '../components/common/ProgressBar';
import EmptyState from '../components/common/EmptyState';

export default function ProjectDetailPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  // Tabs: 'all' | 'Feature' | 'Task' | 'Bug' | 'Note' | 'pending' | 'completed'
  const [activeTab, setActiveTab] = useState('all');

  const [editProjectOpen, setEditProjectOpen] = useState(false);
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [itemModalMode, setItemModalMode] = useState('create');
  const [defaultItemType, setDefaultItemType] = useState('Task');
  const [selectedItem, setSelectedItem] = useState(null);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadProject = useCallback(async () => {
    if (!user || !projectId) return;
    setLoading(true);
    const { data, error } = await fetchProjectById(user.id, projectId);
    if (error || !data) {
      setFeedback({ text: error || 'Project not found.', type: 'error' });
    } else {
      setProject(data);
    }
    setLoading(false);
  }, [user, projectId]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  const metrics = useMemo(() => computeProjectMetrics(project?.items || []), [project]);

  const filteredItems = useMemo(() => {
    const items = project?.items || [];
    if (activeTab === 'all') return items;
    if (activeTab === 'pending') return items.filter((i) => i.item_type !== 'Note' && i.status !== 'Completed');
    if (activeTab === 'completed') return items.filter((i) => i.item_type !== 'Note' && i.status === 'Completed');
    return items.filter((i) => i.item_type === activeTab);
  }, [project, activeTab]);

  const handleProjectStatusChange = async (newStatus) => {
    if (!project) return;
    const { data, error } = await updateProject(project.id, { status: newStatus });
    if (error) {
      setFeedback({ text: error, type: 'error' });
    } else {
      setProject((prev) => ({ ...prev, ...data }));
    }
  };

  const handleUpdateProject = async (payload) => {
    setActionLoading(true);
    const { data, error } = await updateProject(project.id, payload);
    if (error) {
      setFeedback({ text: error, type: 'error' });
    } else {
      setProject((prev) => ({
        ...prev,
        ...data,
        technologies: Array.isArray(data.technologies) ? data.technologies : [],
      }));
      setEditProjectOpen(false);
      setFeedback({ text: 'Project updated.', type: 'success' });
    }
    setActionLoading(false);
  };

  const handleSaveItem = async (payload) => {
    setActionLoading(true);
    if (itemModalMode === 'create') {
      const { data, error } = await createProjectItem(user.id, project.id, payload);
      if (error) {
        setFeedback({ text: error, type: 'error' });
      } else {
        setProject((prev) => ({ ...prev, items: [data, ...(prev.items || [])] }));
        setItemModalOpen(false);
        setFeedback({ text: `Added ${payload.item_type}: "${payload.title}".`, type: 'success' });
      }
    } else {
      const { data, error } = await updateProjectItem(selectedItem.id, payload);
      if (error) {
        setFeedback({ text: error, type: 'error' });
      } else {
        setProject((prev) => ({
          ...prev,
          items: (prev.items || []).map((i) => (i.id === selectedItem.id ? data : i)),
        }));
        setItemModalOpen(false);
        setFeedback({ text: 'Updated work item.', type: 'success' });
      }
    }
    setActionLoading(false);
  };

  const handleItemStatusChange = async (item, newStatus) => {
    const { data, error } = await updateProjectItem(item.id, { status: newStatus });
    if (!error && data) {
      setProject((prev) => ({
        ...prev,
        items: (prev.items || []).map((i) => (i.id === item.id ? data : i)),
      }));
    }
  };

  const handleDeleteItemConfirm = async () => {
    if (!itemToDelete) return;
    setActionLoading(true);
    const { error } = await deleteProjectItem(itemToDelete.id);
    if (!error) {
      setProject((prev) => ({
        ...prev,
        items: (prev.items || []).filter((i) => i.id !== itemToDelete.id),
      }));
      setDeleteModalOpen(false);
    }
    setActionLoading(false);
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-10 w-64 bg-surface rounded-xl" />
        <div className="h-44 bg-surface rounded-2xl" />
      </div>
    );
  }

  if (!project) {
    return (
      <EmptyState
        title="Project not found"
        description="This project may have been deleted or does not exist."
        actionLabel="Back to Projects"
        icon={FolderKanban}
        onAction={() => navigate('/projects')}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects
        </Link>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setEditProjectOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-surface-border bg-surface px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white"
          >
            <Edit2 className="h-3.5 w-3.5" /> Edit Project
          </button>
          <button
            onClick={() => {
              setSelectedItem(null);
              setDefaultItemType('Task');
              setItemModalMode('create');
              setItemModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" /> Add Work Item
          </button>
        </div>
      </div>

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

      {/* Project Header Card */}
      <div className="rounded-2xl border border-surface-border bg-surface p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl font-bold text-white">{project.name}</h1>
            {project.description && (
              <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">{project.description}</p>
            )}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {(project.technologies || []).map((t) => (
                <span
                  key={t}
                  className="rounded-md border border-surface-border bg-surface-subtle px-2 py-0.5 text-[11px] font-mono text-slate-300"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:items-end gap-2 shrink-0">
            <select
              value={project.status}
              onChange={(e) => handleProjectStatusChange(e.target.value)}
              className="rounded-xl border border-surface-border bg-surface-subtle px-3 py-1.5 text-xs font-semibold text-white focus:border-indigo-500 focus:outline-none"
            >
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  Status: {s}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2 text-xs">
              {project.github_url && (
                <a
                  href={project.github_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-surface-border bg-surface-subtle px-2.5 py-1 text-slate-300 hover:text-white"
                >
                  <GitBranch className="h-3.5 w-3.5" /> GitHub
                </a>
              )}
              {project.deployment_url && (
                <a
                  href={project.deployment_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-emerald-300 hover:bg-emerald-500/20"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Live App
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Dates & Notes */}
        {(project.start_date || project.target_date || project.notes) && (
          <div className="pt-3 border-t border-surface-border/60 space-y-2 text-xs">
            <div className="flex flex-wrap gap-4 text-slate-400 font-mono">
              {project.start_date && (
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" /> Start: {project.start_date}
                </span>
              )}
              {project.target_date && (
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-amber-400" /> Target: {project.target_date}
                </span>
              )}
            </div>
            {project.notes && (
              <div className="rounded-xl border border-surface-border bg-surface-subtle/60 p-3 text-slate-300 whitespace-pre-wrap">
                {project.notes}
              </div>
            )}
          </div>
        )}

        {/* Progress */}
        <div className="pt-3 border-t border-surface-border/60 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-300 font-medium">
              Work Completion: <strong className="font-mono text-white">{metrics.completedWork}</strong> /{' '}
              <strong className="font-mono text-white">{metrics.totalWork}</strong> actionable items
            </span>
            <span className="font-mono font-bold text-indigo-400">{metrics.progressPercent}%</span>
          </div>
          <ProgressBar
            value={metrics.progressPercent}
            max={100}
            color={project.status === 'Completed' ? 'bg-emerald-500' : 'bg-indigo-500'}
            height="h-2.5"
          />
        </div>
      </div>

      {/* Work Items Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs border-b border-surface-border">
        {[
          { id: 'all', label: `All Items (${project.items.length})` },
          { id: 'Feature', label: `Features (${metrics.features})` },
          { id: 'Task', label: `Tasks (${metrics.tasks})` },
          { id: 'Bug', label: `Bugs (${project.items.filter((i) => i.item_type === 'Bug').length})` },
          { id: 'pending', label: `Pending (${metrics.pendingWork + metrics.inProgressWork})` },
          { id: 'completed', label: `Completed (${metrics.completedWork})` },
          { id: 'Note', label: `Learning Notes (${metrics.notes})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-xl px-3.5 py-2 font-medium whitespace-nowrap transition-colors ${
              activeTab === tab.id
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:bg-surface-elevated hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Work Items List */}
      {filteredItems.length === 0 ? (
        <EmptyState
          title="No items in this section"
          description="Add features, tasks, bug reports, or technical notes to break down this project."
          actionLabel="Add Work Item"
          icon={CheckSquare}
          onAction={() => {
            setSelectedItem(null);
            setDefaultItemType(
              ['Feature', 'Task', 'Bug', 'Note'].includes(activeTab) ? activeTab : 'Task'
            );
            setItemModalMode('create');
            setItemModalOpen(true);
          }}
        />
      ) : (
        <div className="space-y-2.5">
          {filteredItems.map((item) => {
            const typeIcon =
              item.item_type === 'Bug' ? (
                <Bug className="h-4 w-4 text-rose-400" />
              ) : item.item_type === 'Feature' ? (
                <Sparkles className="h-4 w-4 text-indigo-400" />
              ) : item.item_type === 'Note' ? (
                <FileText className="h-4 w-4 text-sky-400" />
              ) : (
                <CheckSquare className="h-4 w-4 text-emerald-400" />
              );

            return (
              <div
                key={item.id}
                className="rounded-xl border border-surface-border bg-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="mt-0.5 shrink-0">{typeIcon}</div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-white">{item.title}</span>
                      <span className="rounded border border-surface-border bg-surface-subtle px-1.5 py-0.5 text-[10px] text-slate-400">
                        {item.item_type}
                      </span>
                      <span className="rounded border border-surface-border bg-surface-subtle px-1.5 py-0.5 text-[10px] text-slate-400">
                        {item.priority}
                      </span>
                    </div>
                    {item.description && (
                      <p className="text-xs text-slate-400 whitespace-pre-wrap leading-relaxed">
                        {item.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {item.item_type !== 'Note' && (
                    <select
                      value={item.status}
                      onChange={(e) => handleItemStatusChange(item, e.target.value)}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-semibold focus:outline-none ${
                        item.status === 'Completed'
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                          : item.status === 'In Progress'
                          ? 'border-indigo-500/30 bg-indigo-500/10 text-indigo-300'
                          : 'border-surface-border bg-surface-subtle text-slate-300'
                      }`}
                    >
                      {PROJECT_ITEM_STATUSES.map((s) => (
                        <option key={s} value={s} className="bg-surface text-white">
                          {s}
                        </option>
                      ))}
                    </select>
                  )}

                  <button
                    onClick={() => {
                      setSelectedItem(item);
                      setItemModalMode('edit');
                      setItemModalOpen(true);
                    }}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-surface-elevated hover:text-white"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      setItemToDelete(item);
                      setDeleteModalOpen(true);
                    }}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ProjectModal
        isOpen={editProjectOpen}
        mode="edit"
        initialData={project}
        onClose={() => setEditProjectOpen(false)}
        onSubmit={handleUpdateProject}
        loading={actionLoading}
      />

      <ProjectItemModal
        isOpen={itemModalOpen}
        mode={itemModalMode}
        defaultType={defaultItemType}
        initialData={selectedItem}
        onClose={() => setItemModalOpen(false)}
        onSubmit={handleSaveItem}
        loading={actionLoading}
      />

      <ConfirmModal
        isOpen={deleteModalOpen}
        title="Delete Work Item"
        message={`Remove "${itemToDelete?.title}" from this project?`}
        confirmText="Delete Item"
        confirmVariant="danger"
        onConfirm={handleDeleteItemConfirm}
        onCancel={() => setDeleteModalOpen(false)}
        loading={actionLoading}
      />
    </div>
  );
}
