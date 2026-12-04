import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderKanban,
  Plus,
  Search,
  ExternalLink,
  GitBranch,
  Edit2,
  Trash2,
  ArrowRight,
  Bug,
  Sparkles,
  CheckSquare,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchProjects,
  createProject,
  updateProject,
  deleteProject,
  PROJECT_STATUSES,
} from '../services/projectService';
import ProjectModal from '../components/projects/ProjectModal';
import ConfirmModal from '../components/common/ConfirmModal';
import EmptyState from '../components/common/EmptyState';
import MigrationNoticeBanner from '../components/common/MigrationNoticeBanner';
import ProgressBar from '../components/common/ProgressBar';

export default function ProjectsPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [migrationRequired, setMigrationRequired] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [selectedProject, setSelectedProject] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadProjects = useCallback(
    async (showRefresh = false) => {
      if (!user) return;
      if (showRefresh) setRefreshing(true);
      else setLoading(true);

      const { data, error, migrationRequired: needsMig } = await fetchProjects(user.id);
      setMigrationRequired(needsMig);
      if (error && !needsMig) setFeedback({ text: error, type: 'error' });
      setProjects(data || []);
      setLoading(false);
      setRefreshing(false);
    },
    [user]
  );

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const techMatch = (p.technologies || []).some((t) => t.toLowerCase().includes(q));
        if (
          !p.name.toLowerCase().includes(q) &&
          !(p.description || '').toLowerCase().includes(q) &&
          !techMatch
        ) {
          return false;
        }
      }
      return true;
    });
  }, [projects, statusFilter, searchQuery]);

  const handleSaveProject = async (payload) => {
    setActionLoading(true);
    if (modalMode === 'create') {
      const { error } = await createProject(user.id, payload);
      if (error) {
        setFeedback({ text: error, type: 'error' });
      } else {
        setModalOpen(false);
        setFeedback({ text: `Created project "${payload.name}"!`, type: 'success' });
        await loadProjects(true);
      }
    } else {
      const { error } = await updateProject(selectedProject.id, payload);
      if (error) {
        setFeedback({ text: error, type: 'error' });
      } else {
        setModalOpen(false);
        setFeedback({ text: `Updated "${payload.name}"!`, type: 'success' });
        await loadProjects(true);
      }
    }
    setActionLoading(false);
  };

  const handleDeleteConfirm = async () => {
    if (!projectToDelete) return;
    setActionLoading(true);
    const { error } = await deleteProject(projectToDelete.id);
    if (error) {
      setFeedback({ text: error, type: 'error' });
    } else {
      setProjects((prev) => prev.filter((p) => p.id !== projectToDelete.id));
      setDeleteModalOpen(false);
      setFeedback({ text: `Deleted project "${projectToDelete.name}".`, type: 'success' });
    }
    setActionLoading(false);
  };

  const getStatusBadgeStyle = (status) => {
    switch (status) {
      case 'Completed':
        return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400';
      case 'In Progress':
        return 'border-indigo-500/30 bg-indigo-500/10 text-indigo-400';
      case 'On Hold':
        return 'border-amber-500/30 bg-amber-500/10 text-amber-400';
      case 'Archived':
        return 'border-slate-500/30 bg-slate-500/10 text-slate-400';
      default:
        return 'border-sky-500/30 bg-sky-500/10 text-sky-400';
    }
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
            <FolderKanban className="h-6 w-6 text-indigo-400" />
            Projects Tracker
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Manage builds, features, tasks, bug reports, deployments & engineering notes
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => loadProjects(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-surface-border bg-surface px-3 py-2 text-xs font-medium text-slate-300 hover:bg-surface-elevated"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-indigo-400' : ''}`} />
          </button>

          <button
            onClick={() => {
              setSelectedProject(null);
              setModalMode('create');
              setModalOpen(true);
            }}
            disabled={migrationRequired}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            <span>New Project</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs pb-1">
          {['all', ...PROJECT_STATUSES].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3 py-1.5 font-medium whitespace-nowrap transition-colors ${
                statusFilter === st
                  ? 'bg-indigo-600 text-white'
                  : 'border border-surface-border bg-surface text-slate-400 hover:text-white'
              }`}
            >
              {st === 'all' ? 'All Projects' : st}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-surface-border bg-surface px-3 py-2 text-xs sm:ml-auto sm:w-64">
          <Search className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search projects or tech..."
            className="w-full bg-transparent text-white placeholder-slate-500 focus:outline-none text-xs"
          />
        </div>
      </div>

      {/* Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-52 rounded-2xl border border-surface-border bg-surface-subtle/50" />
          ))}
        </div>
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          title={projects.length === 0 ? 'No projects added yet' : 'No projects match your filter'}
          description="Create a project to track features, engineering tasks, open bugs, and deployment links."
          actionLabel={projects.length === 0 ? 'Create First Project' : 'Reset Filters'}
          icon={FolderKanban}
          onAction={
            projects.length === 0
              ? () => {
                  setSelectedProject(null);
                  setModalMode('create');
                  setModalOpen(true);
                }
              : () => {
                  setStatusFilter('all');
                  setSearchQuery('');
                }
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredProjects.map((project) => (
            <div
              key={project.id}
              className="rounded-2xl border border-surface-border bg-surface p-5 shadow-sm hover:border-surface-elevated transition-colors flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${getStatusBadgeStyle(
                      project.status
                    )}`}
                  >
                    {project.status}
                  </span>

                  <div className="flex items-center gap-1">
                    {project.github_url && (
                      <a
                        href={project.github_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-surface-elevated hover:text-white"
                        title="GitHub Repository"
                      >
                        <GitBranch className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {project.deployment_url && (
                      <a
                        href={project.deployment_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-surface-elevated hover:text-emerald-400"
                        title="Live Deployment"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    <button
                      onClick={() => {
                        setSelectedProject(project);
                        setModalMode('edit');
                        setModalOpen(true);
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-surface-elevated hover:text-white"
                      title="Edit project"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        setProjectToDelete(project);
                        setDeleteModalOpen(true);
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400"
                      title="Delete project"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <Link
                    to={`/projects/${project.id}`}
                    className="text-base font-semibold text-white hover:text-indigo-400 transition-colors"
                  >
                    {project.name}
                  </Link>
                  {project.description && (
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2">{project.description}</p>
                  )}
                </div>

                {project.technologies.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {project.technologies.slice(0, 6).map((tech) => (
                      <span
                        key={tech}
                        className="rounded-md border border-surface-border bg-surface-subtle px-2 py-0.5 text-[10px] font-mono text-slate-300"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-3 pt-3 border-t border-surface-border/60">
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">
                      Work Items: {project.metrics.completedWork} / {project.metrics.totalWork} completed
                    </span>
                    <span className="font-mono font-semibold text-white">
                      {project.metrics.progressPercent}%
                    </span>
                  </div>
                  <ProgressBar
                    value={project.metrics.progressPercent}
                    max={100}
                    color={project.status === 'Completed' ? 'bg-emerald-500' : 'bg-indigo-500'}
                    height="h-1.5"
                  />
                </div>

                <div className="flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-3 text-slate-400">
                    <span className="flex items-center gap-1">
                      <Sparkles className="h-3 w-3 text-indigo-400" />
                      {project.metrics.features} features
                    </span>
                    <span className="flex items-center gap-1">
                      <CheckSquare className="h-3 w-3 text-emerald-400" />
                      {project.metrics.tasks} tasks
                    </span>
                    {project.metrics.bugsOpen > 0 && (
                      <span className="flex items-center gap-1 text-rose-400">
                        <Bug className="h-3 w-3" />
                        {project.metrics.bugsOpen} open bugs
                      </span>
                    )}
                  </div>

                  <Link
                    to={`/projects/${project.id}`}
                    className="inline-flex items-center gap-1 font-semibold text-indigo-400 hover:text-indigo-300"
                  >
                    Workspace <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ProjectModal
        isOpen={modalOpen}
        mode={modalMode}
        initialData={selectedProject}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveProject}
        loading={actionLoading}
      />

      <ConfirmModal
        isOpen={deleteModalOpen}
        title="Delete Project"
        message={`Are you sure you want to delete "${projectToDelete?.name}" and all its features, tasks, and bugs?`}
        confirmText="Delete Project"
        confirmVariant="danger"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteModalOpen(false)}
        loading={actionLoading}
      />
    </div>
  );
}
