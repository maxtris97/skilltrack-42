import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';
import { getIndiaTodayDate } from '../utils/dateUtils.js';
import { isMissingRelationError } from './skillService.js';

/**
 * Fetches unified revision queue across:
 * 1. Skill Roadmap Topics (skill_topics with revision_date)
 * 2. DSA Problems (dsa_problems with next_revision_date or status === 'Needs Revision')
 * 3. Completed Revision Logs (revision_logs)
 */
export async function fetchRevisionWorkspace(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return {
      items: [],
      completedLogs: [],
      counts: { today: 0, overdue: 0, upcoming: 0, completed: 0 },
      error: null,
      migrationRequired: false,
    };
  }

  try {
    const today = getIndiaTodayDate();

    const [
      { data: skillTopics, error: topicsErr },
      { data: dsaProblems, error: dsaErr },
      { data: revLogs, error: revErr },
    ] = await Promise.all([
      supabase
        .from('skill_topics')
        .select('id, title, status, revision_date, last_revised_at, notes, skill_id, skills(id, name, color)')
        .eq('user_id', userId),
      supabase
        .from('dsa_problems')
        .select('id, problem_name, topic, pattern, difficulty, language, status, next_revision_date, last_revised_at, revision_notes, problem_url')
        .eq('user_id', userId),
      supabase
        .from('revision_logs')
        .select('*')
        .eq('user_id', userId)
        .order('revised_date', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(100),
    ]);

    if (topicsErr) throw topicsErr;
    if (dsaErr) throw dsaErr;
    if (revErr) throw revErr;

    const unified = [];

    (skillTopics || []).forEach((t) => {
      if (!t.revision_date && t.status !== 'Needs Practice') return;
      const bucket = classifyRevisionBucket(t.revision_date, today, t.status === 'Needs Practice');
      unified.push({
        uid: `skill_topic:${t.id}`,
        item_type: 'skill_topic',
        item_id: t.id,
        title: t.title,
        subtitle: t.skills?.name || 'Skill Topic',
        color: t.skills?.color || '#6366F1',
        status: t.status,
        revision_date: t.revision_date,
        last_revised_at: t.last_revised_at,
        notes: t.notes,
        bucket,
      });
    });

    (dsaProblems || []).forEach((p) => {
      if (!p.next_revision_date && p.status !== 'Needs Revision') return;
      const bucket = classifyRevisionBucket(
        p.next_revision_date,
        today,
        p.status === 'Needs Revision'
      );
      unified.push({
        uid: `dsa_problem:${p.id}`,
        item_type: 'dsa_problem',
        item_id: p.id,
        title: p.problem_name,
        subtitle: `${p.topic} • ${p.difficulty} • ${p.language}`,
        color: p.difficulty === 'Hard' ? '#EF4444' : p.difficulty === 'Medium' ? '#F59E0B' : '#22C55E',
        status: p.status,
        revision_date: p.next_revision_date,
        last_revised_at: p.last_revised_at,
        notes: p.revision_notes,
        url: p.problem_url,
        bucket,
      });
    });

    // Sort: overdue first, then due today, then upcoming
    unified.sort((a, b) => {
      const order = { overdue: 0, today: 1, upcoming: 2 };
      if (order[a.bucket] !== order[b.bucket]) return order[a.bucket] - order[b.bucket];
      return (a.revision_date || '9999-12-31').localeCompare(b.revision_date || '9999-12-31');
    });

    const completedLogs = revLogs || [];
    const counts = {
      today: unified.filter((i) => i.bucket === 'today').length,
      overdue: unified.filter((i) => i.bucket === 'overdue').length,
      upcoming: unified.filter((i) => i.bucket === 'upcoming').length,
      completed: completedLogs.length,
    };

    return {
      items: unified,
      completedLogs,
      counts,
      error: null,
      migrationRequired: false,
    };
  } catch (err) {
    console.error('Error loading revisions:', err);
    return {
      items: [],
      completedLogs: [],
      counts: { today: 0, overdue: 0, upcoming: 0, completed: 0 },
      error: err.message || 'Failed to load revision workspace.',
      migrationRequired: isMissingRelationError(err),
    };
  }
}

export function classifyRevisionBucket(revisionDate, todayDate = getIndiaTodayDate(), fallbackNeedsAttention = false) {
  if (!revisionDate) {
    return fallbackNeedsAttention ? 'today' : 'upcoming';
  }
  if (revisionDate < todayDate) return 'overdue';
  if (revisionDate === todayDate) return 'today';
  return 'upcoming';
}

/**
 * Marks a topic or DSA problem as revised today, schedules next revision date,
 * and logs an entry in revision_logs.
 */
export async function completeRevision(userId, item, nextRevisionDate = null, notes = '', markConfidentOrSolved = false) {
  if (!isSupabaseConfigured || !supabase || !userId || !item) {
    return { error: 'Missing required parameters.' };
  }

  try {
    const today = getIndiaTodayDate();

    if (item.item_type === 'skill_topic') {
      const updates = {
        last_revised_at: today,
        revision_date: nextRevisionDate || null,
      };
      if (markConfidentOrSolved) {
        updates.status = 'Confident';
      }
      const { error: updErr } = await supabase
        .from('skill_topics')
        .update(updates)
        .eq('id', item.item_id)
        .eq('user_id', userId);
      if (updErr) throw updErr;
    } else if (item.item_type === 'dsa_problem') {
      const updates = {
        last_revised_at: today,
        next_revision_date: nextRevisionDate || null,
      };
      if (markConfidentOrSolved) {
        updates.status = 'Solved';
        updates.solved_date = today;
      }
      const { error: updErr } = await supabase
        .from('dsa_problems')
        .update(updates)
        .eq('id', item.item_id)
        .eq('user_id', userId);
      if (updErr) throw updErr;
    }

    const { data: logRow, error: logErr } = await supabase
      .from('revision_logs')
      .insert({
        user_id: userId,
        item_type: item.item_type,
        item_id: item.item_id,
        item_title: item.title,
        subject_or_skill: item.subtitle || '',
        revised_date: today,
        next_revision_date: nextRevisionDate || null,
        notes: (notes || '').trim(),
      })
      .select()
      .single();

    if (logErr) throw logErr;
    return { data: logRow, error: null };
  } catch (err) {
    console.error('Error completing revision:', err);
    return { error: err.message || 'Failed to record revision.' };
  }
}
