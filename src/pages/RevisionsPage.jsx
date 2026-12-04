import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  RotateCw,
  Calendar,
  AlertTriangle,
  Clock,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchRevisionWorkspace, completeRevision } from '../services/revisionService';
import CompleteRevisionModal from '../components/revisions/CompleteRevisionModal';
import EmptyState from '../components/common/EmptyState';
import MigrationNoticeBanner from '../components/common/MigrationNoticeBanner';

export default function RevisionsPage() {
  const { user } = useAuth();
  const [workspace, setWorkspace] = useState({
    items: [],
    completedLogs: [],
    counts: { today: 0, overdue: 0, upcoming: 0, completed: 0 },
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [migrationRequired, setMigrationRequired] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  // 'today' | 'overdue' | 'upcoming' | 'completed'
  const [activeTab, setActiveTab] = useState('today');
  const [reviseModalOpen, setReviseModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadRevisions = useCallback(
    async (showRefresh = false) => {
      if (!user) return;
      if (showRefresh) setRefreshing(true);
      else setLoading(true);

      const res = await fetchRevisionWorkspace(user.id);
      setMigrationRequired(res.migrationRequired);
      if (res.error && !res.migrationRequired) {
        setFeedback({ text: res.error, type: 'error' });
      }
      setWorkspace(res);
      setLoading(false);
      setRefreshing(false);
    },
    [user]
  );

  useEffect(() => {
    loadRevisions();
  }, [loadRevisions]);

  const displayedItems = useMemo(() => {
    if (activeTab === 'completed') return [];
    return workspace.items.filter((i) => i.bucket === activeTab);
  }, [workspace.items, activeTab]);

  const handleConfirmRevision = async (item, nextDate, notes, markMastered) => {
    setActionLoading(true);
    const { error } = await completeRevision(user.id, item, nextDate, notes, markMastered);
    if (error) {
      setFeedback({ text: error, type: 'error' });
    } else {
      setReviseModalOpen(false);
      setFeedback({
        text: `Marked "${item.title}" revised!${nextDate ? ` Next revision: ${nextDate}.` : ''}`,
        type: 'success',
      });
      await loadRevisions(true);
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
            <RotateCw className="h-6 w-6 text-amber-400" />
            Revisions & Spaced Recall
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Review roadmap topics & DSA problems due today, clear overdue items & schedule recall
          </p>
        </div>

        <button
          onClick={() => loadRevisions(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 rounded-xl border border-surface-border bg-surface px-3 py-2 text-xs font-medium text-slate-300 hover:bg-surface-elevated self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-amber-400' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          onClick={() => setActiveTab('today')}
          className={`text-left rounded-2xl border p-4 transition-colors ${
            activeTab === 'today'
              ? 'border-amber-500/50 bg-amber-500/10'
              : 'border-surface-border bg-surface hover:border-surface-elevated'
          }`}
        >
          <span className="text-[11px] font-medium text-amber-400 uppercase tracking-wider flex items-center justify-between">
            Today's Revisions <Clock className="h-3.5 w-3.5" />
          </span>
          <span className="text-2xl font-bold font-mono text-white mt-2 block">
            {workspace.counts.today}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('overdue')}
          className={`text-left rounded-2xl border p-4 transition-colors ${
            activeTab === 'overdue'
              ? 'border-rose-500/50 bg-rose-500/10'
              : 'border-surface-border bg-surface hover:border-surface-elevated'
          }`}
        >
          <span className="text-[11px] font-medium text-rose-400 uppercase tracking-wider flex items-center justify-between">
            Overdue <AlertTriangle className="h-3.5 w-3.5" />
          </span>
          <span className="text-2xl font-bold font-mono text-rose-400 mt-2 block">
            {workspace.counts.overdue}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('upcoming')}
          className={`text-left rounded-2xl border p-4 transition-colors ${
            activeTab === 'upcoming'
              ? 'border-sky-500/50 bg-sky-500/10'
              : 'border-surface-border bg-surface hover:border-surface-elevated'
          }`}
        >
          <span className="text-[11px] font-medium text-sky-400 uppercase tracking-wider flex items-center justify-between">
            Upcoming <Calendar className="h-3.5 w-3.5" />
          </span>
          <span className="text-2xl font-bold font-mono text-sky-400 mt-2 block">
            {workspace.counts.upcoming}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('completed')}
          className={`text-left rounded-2xl border p-4 transition-colors ${
            activeTab === 'completed'
              ? 'border-emerald-500/50 bg-emerald-500/10'
              : 'border-surface-border bg-surface hover:border-surface-elevated'
          }`}
        >
          <span className="text-[11px] font-medium text-emerald-400 uppercase tracking-wider flex items-center justify-between">
            Completed <CheckCircle2 className="h-3.5 w-3.5" />
          </span>
          <span className="text-2xl font-bold font-mono text-emerald-400 mt-2 block">
            {workspace.counts.completed}
          </span>
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-20 rounded-xl border border-surface-border bg-surface-subtle/50" />
          ))}
        </div>
      ) : activeTab === 'completed' ? (
        workspace.completedLogs.length === 0 ? (
          <EmptyState
            title="No completed revisions recorded yet"
            description="When you mark a roadmap topic or DSA problem as revised, your revision history will appear here."
            icon={CheckCircle2}
          />
        ) : (
          <div className="space-y-2.5">
            {workspace.completedLogs.map((log) => (
              <div
                key={log.id}
                className="rounded-xl border border-surface-border bg-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                      {log.item_type === 'dsa_problem' ? 'DSA' : 'Topic'}
                    </span>
                    <span className="text-sm font-semibold text-white">{log.item_title}</span>
                    {log.subject_or_skill && (
                      <span className="text-slate-400">• {log.subject_or_skill}</span>
                    )}
                  </div>
                  {log.notes && <p className="text-slate-400">{log.notes}</p>}
                </div>

                <div className="font-mono text-slate-400 shrink-0 sm:text-right">
                  <div className="text-emerald-400">Revised: {log.revised_date}</div>
                  {log.next_revision_date && <div>Next: {log.next_revision_date}</div>}
                </div>
              </div>
            ))}
          </div>
        )
      ) : displayedItems.length === 0 ? (
        <EmptyState
          title={`No ${activeTab} revisions`}
          description="Set revision dates on topics in Roadmaps or problems in DSA Tracker (or mark them 'Needs Practice' / 'Needs Revision') to manage them here."
          icon={RotateCw}
        />
      ) : (
        <div className="space-y-2.5">
          {displayedItems.map((item) => (
            <div
              key={item.uid}
              className="rounded-xl border border-surface-border bg-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="rounded border px-2 py-0.5 text-[10px] font-semibold uppercase"
                    style={{
                      color: item.color,
                      borderColor: `${item.color}40`,
                      backgroundColor: `${item.color}15`,
                    }}
                  >
                    {item.item_type === 'dsa_problem' ? 'DSA' : 'Topic'}
                  </span>
                  <span className="text-sm font-semibold text-white">{item.title}</span>
                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-400 hover:text-emerald-400"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                  <span>{item.subtitle}</span>
                  <span className="rounded bg-surface-subtle px-2 py-0.5 text-[10px] text-slate-300">
                    {item.status}
                  </span>
                  {item.revision_date && (
                    <span
                      className={`font-mono text-[11px] ${
                        item.bucket === 'overdue'
                          ? 'text-rose-400'
                          : item.bucket === 'today'
                          ? 'text-amber-400'
                          : 'text-sky-400'
                      }`}
                    >
                      Scheduled: {item.revision_date}
                    </span>
                  )}
                  {item.last_revised_at && (
                    <span className="font-mono text-[11px] text-slate-500">
                      Last revised: {item.last_revised_at}
                    </span>
                  )}
                </div>

                {item.notes && (
                  <p className="text-xs text-slate-400 line-clamp-2 pt-0.5">{item.notes}</p>
                )}
              </div>

              <button
                onClick={() => {
                  setSelectedItem(item);
                  setReviseModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-500 shrink-0 self-start sm:self-center"
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span>Mark Revised</span>
              </button>
            </div>
          ))}
        </div>
      )}

      <CompleteRevisionModal
        isOpen={reviseModalOpen}
        item={selectedItem}
        onClose={() => setReviseModalOpen(false)}
        onConfirm={handleConfirmRevision}
        loading={actionLoading}
      />
    </div>
  );
}
