import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';
import { getIndiaTodayDate } from '../utils/dateUtils.js';
import { isMissingRelationError } from './skillService.js';

export const TOPIC_STATUSES = [
  'Not Started',
  'Learning',
  'Needs Practice',
  'Confident',
  'Completed',
];

export const TOPIC_PRIORITIES = ['Low', 'Medium', 'High'];
export const TOPIC_DIFFICULTIES = ['Beginner', 'Easy', 'Medium', 'Hard', 'Advanced'];

/**
 * Fetches flat topics for a user (optionally filtered by skillId).
 */
export async function fetchSkillTopics(userId, skillId = null) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { data: [], error: null, migrationRequired: false };
  }

  try {
    let query = supabase
      .from('skill_topics')
      .select('*, skills(id, name, category, color)')
      .eq('user_id', userId)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });

    if (skillId) {
      query = query.eq('skill_id', skillId);
    }

    const { data, error } = await query;
    if (error) throw error;
    return { data: data || [], error: null, migrationRequired: false };
  } catch (err) {
    console.error('Error fetching skill topics:', err);
    return {
      data: [],
      error: err.message || 'Failed to load roadmap topics.',
      migrationRequired: isMissingRelationError(err),
    };
  }
}

/**
 * Converts a flat array of topics into a recursive tree ordered by sort_order.
 */
export function buildTopicTree(flatTopics = []) {
  const byId = new Map();
  const roots = [];

  flatTopics.forEach((t) => {
    byId.set(t.id, { ...t, children: [] });
  });

  flatTopics.forEach((t) => {
    const node = byId.get(t.id);
    if (t.parent_topic_id && byId.has(t.parent_topic_id)) {
      byId.get(t.parent_topic_id).children.push(node);
    } else {
      roots.push(node);
    }
  });

  const sortRec = (nodes) => {
    nodes.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    nodes.forEach((n) => sortRec(n.children));
  };
  sortRec(roots);

  return roots;
}

/**
 * Computes completion stats across flat topics list.
 */
export function computeRoadmapProgress(flatTopics = []) {
  const total = flatTopics.length;
  const completed = flatTopics.filter(
    (t) => t.status === 'Completed' || t.status === 'Confident'
  ).length;
  const learning = flatTopics.filter((t) => t.status === 'Learning').length;
  const needsPractice = flatTopics.filter((t) => t.status === 'Needs Practice').length;
  const notStarted = flatTopics.filter((t) => t.status === 'Not Started').length;

  return {
    total,
    completed,
    learning,
    needsPractice,
    notStarted,
    percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
  };
}

export async function createSkillTopic(userId, topicData) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { data: null, error: 'Database not configured or user unauthenticated.' };
  }

  try {
    const title = (topicData.title || '').trim();
    if (!title) return { data: null, error: 'Topic title is required.' };
    if (!topicData.skill_id) return { data: null, error: 'Skill selection is required.' };

    const status = topicData.status || 'Not Started';
    const today = getIndiaTodayDate();

    const payload = {
      user_id: userId,
      skill_id: topicData.skill_id,
      parent_topic_id: topicData.parent_topic_id || null,
      title,
      description: (topicData.description || '').trim(),
      status,
      priority: topicData.priority || 'Medium',
      difficulty: topicData.difficulty || 'Medium',
      notes: (topicData.notes || '').trim(),
      resources: Array.isArray(topicData.resources) ? topicData.resources : [],
      start_date: topicData.start_date || (status !== 'Not Started' ? today : null),
      completion_date:
        topicData.completion_date || (status === 'Completed' ? today : null),
      revision_date: topicData.revision_date || null,
      last_revised_at: topicData.last_revised_at || null,
      sort_order: Number(topicData.sort_order) || 0,
    };

    const { data, error } = await supabase
      .from('skill_topics')
      .insert(payload)
      .select('*, skills(id, name, category, color)')
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (err) {
    console.error('Error creating skill topic:', err);
    return { data: null, error: err.message || 'Failed to create topic.' };
  }
}

export async function updateSkillTopic(topicId, updates) {
  if (!isSupabaseConfigured || !supabase || !topicId) {
    return { data: null, error: 'Missing topic ID.' };
  }

  try {
    const today = getIndiaTodayDate();
    const payload = {};

    if (updates.title !== undefined) payload.title = updates.title.trim();
    if (updates.skill_id !== undefined) payload.skill_id = updates.skill_id;
    if (updates.parent_topic_id !== undefined) {
      payload.parent_topic_id = updates.parent_topic_id === topicId ? null : updates.parent_topic_id || null;
    }
    if (updates.description !== undefined) payload.description = updates.description.trim();
    if (updates.priority !== undefined) payload.priority = updates.priority;
    if (updates.difficulty !== undefined) payload.difficulty = updates.difficulty;
    if (updates.notes !== undefined) payload.notes = updates.notes.trim();
    if (updates.resources !== undefined) payload.resources = updates.resources;
    if (updates.sort_order !== undefined) payload.sort_order = Number(updates.sort_order);
    if (updates.revision_date !== undefined) payload.revision_date = updates.revision_date || null;
    if (updates.last_revised_at !== undefined) payload.last_revised_at = updates.last_revised_at || null;
    if (updates.start_date !== undefined) payload.start_date = updates.start_date || null;

    if (updates.status !== undefined) {
      payload.status = updates.status;
      if (updates.completion_date !== undefined) {
        payload.completion_date = updates.completion_date || null;
      } else if (updates.status === 'Completed') {
        const { data: existing } = await supabase
          .from('skill_topics')
          .select('status, completion_date, start_date')
          .eq('id', topicId)
          .single();

        payload.completion_date =
          existing?.status === 'Completed' && existing?.completion_date
            ? existing.completion_date
            : today;
        if (!existing?.start_date && updates.start_date === undefined) {
          payload.start_date = today;
        }
      } else {
        payload.completion_date = null;
      }
    } else if (updates.completion_date !== undefined) {
      payload.completion_date = updates.completion_date || null;
    }

    const { data, error } = await supabase
      .from('skill_topics')
      .update(payload)
      .eq('id', topicId)
      .select('*, skills(id, name, category, color)')
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (err) {
    console.error('Error updating skill topic:', err);
    return { data: null, error: err.message || 'Failed to update topic.' };
  }
}

export async function deleteSkillTopic(topicId) {
  if (!isSupabaseConfigured || !supabase || !topicId) {
    return { error: 'Missing topic ID.' };
  }

  try {
    const { error } = await supabase.from('skill_topics').delete().eq('id', topicId);
    if (error) throw error;
    return { error: null };
  } catch (err) {
    console.error('Error deleting skill topic:', err);
    return { error: err.message || 'Failed to delete topic.' };
  }
}

/**
 * Persists new sort_order values for reordered sibling topics.
 */
export async function reorderSiblingTopics(orderedItems = []) {
  if (!isSupabaseConfigured || !supabase || orderedItems.length === 0) {
    return { error: null };
  }

  try {
    await Promise.all(
      orderedItems.map((item, idx) =>
        supabase
          .from('skill_topics')
          .update({ sort_order: idx + 1 })
          .eq('id', item.id)
      )
    );
    return { error: null };
  } catch (err) {
    console.error('Error reordering topics:', err);
    return { error: err.message || 'Failed to reorder topics.' };
  }
}
