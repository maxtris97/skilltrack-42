import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';
import {
  STARTER_SKILLS,
  JAVA_STARTER_ROADMAP,
  STARTER_HABITS,
  CATEGORY_COLORS,
} from '../data/starterTemplates.js';

export function isMissingRelationError(err) {
  const msg = String(err?.message || err || '').toLowerCase();
  const code = err?.code || '';
  return (
    code === 'PGRST205' ||
    code === '42P01' ||
    msg.includes('schema cache') ||
    msg.includes('does not exist')
  );
}

/**
 * Fetches all skills for the authenticated user, along with topic progress counts.
 */
export async function fetchSkills(userId, includeArchived = false) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { data: [], error: null, migrationRequired: false };
  }

  try {
    let query = supabase
      .from('skills')
      .select('*')
      .eq('user_id', userId)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });

    if (!includeArchived) {
      query = query.eq('is_archived', false);
    }

    const { data: skills, error: skillsErr } = await query;
    if (skillsErr) throw skillsErr;

    // Fetch topic summaries and study hours per skill
    const [{ data: topics }, { data: studyLogs }] = await Promise.all([
      supabase.from('skill_topics').select('id, skill_id, status').eq('user_id', userId),
      supabase.from('study_logs').select('skill_id, subject, duration_minutes').eq('user_id', userId),
    ]);

    const topicMap = {};
    (topics || []).forEach((t) => {
      if (!topicMap[t.skill_id]) {
        topicMap[t.skill_id] = { total: 0, completed: 0, confident: 0, learning: 0, needsPractice: 0 };
      }
      topicMap[t.skill_id].total += 1;
      if (t.status === 'Completed' || t.status === 'Confident') {
        topicMap[t.skill_id].completed += 1;
      }
      if (t.status === 'Confident') topicMap[t.skill_id].confident += 1;
      else if (t.status === 'Learning') topicMap[t.skill_id].learning += 1;
      else if (t.status === 'Needs Practice') topicMap[t.skill_id].needsPractice += 1;
    });

    const studyMinutesBySkillId = {};
    const studyMinutesByName = {};
    (studyLogs || []).forEach((log) => {
      const mins = log.duration_minutes || 0;
      if (log.skill_id) {
        studyMinutesBySkillId[log.skill_id] = (studyMinutesBySkillId[log.skill_id] || 0) + mins;
      } else if (log.subject) {
        const key = log.subject.trim().toLowerCase();
        studyMinutesByName[key] = (studyMinutesByName[key] || 0) + mins;
      }
    });

    const enriched = (skills || []).map((skill) => {
      const stats = topicMap[skill.id] || { total: 0, completed: 0, confident: 0, learning: 0, needsPractice: 0 };
      const progress = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;
      const mins =
        (studyMinutesBySkillId[skill.id] || 0) +
        (studyMinutesByName[skill.name.trim().toLowerCase()] || 0);

      return {
        ...skill,
        topicStats: stats,
        progressPercent: skill.status === 'Completed' ? 100 : progress,
        studyMinutes: mins,
        studyHours: Number((mins / 60).toFixed(1)),
      };
    });

    return { data: enriched, error: null, migrationRequired: false };
  } catch (err) {
    console.error('Error fetching skills:', err);
    return {
      data: [],
      error: err.message || 'Failed to load skills.',
      migrationRequired: isMissingRelationError(err),
    };
  }
}

export async function createSkill(userId, skillData) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { data: null, error: 'Database not configured or user unauthenticated.' };
  }

  try {
    const trimmedName = (skillData.name || '').trim();
    if (!trimmedName) {
      return { data: null, error: 'Skill name is required.' };
    }

    const category = (skillData.category || 'Programming').trim();
    const payload = {
      user_id: userId,
      name: trimmedName,
      category,
      description: (skillData.description || '').trim(),
      priority: skillData.priority || 'Medium',
      status: skillData.status || 'Active',
      color: skillData.color || CATEGORY_COLORS[category] || '#6366F1',
      is_archived: false,
      sort_order: Number(skillData.sort_order) || 0,
    };

    const { data, error } = await supabase.from('skills').insert(payload).select().single();
    if (error) {
      if (error.code === '23505') {
        throw new Error(`A skill named "${trimmedName}" already exists.`);
      }
      throw error;
    }

    return { data, error: null };
  } catch (err) {
    console.error('Error creating skill:', err);
    return { data: null, error: err.message || 'Failed to create skill.' };
  }
}

export async function updateSkill(skillId, updates) {
  if (!isSupabaseConfigured || !supabase || !skillId) {
    return { data: null, error: 'Missing skill ID.' };
  }

  try {
    const payload = {};
    if (updates.name !== undefined) payload.name = updates.name.trim();
    if (updates.category !== undefined) payload.category = updates.category.trim();
    if (updates.description !== undefined) payload.description = updates.description.trim();
    if (updates.priority !== undefined) payload.priority = updates.priority;
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.color !== undefined) payload.color = updates.color;
    if (updates.is_archived !== undefined) {
      payload.is_archived = Boolean(updates.is_archived);
      if (updates.is_archived && updates.status === undefined) {
        payload.status = 'Archived';
      } else if (!updates.is_archived && updates.status === undefined) {
        payload.status = 'Active';
      }
    }
    if (updates.sort_order !== undefined) payload.sort_order = Number(updates.sort_order);

    const { data, error } = await supabase
      .from('skills')
      .update(payload)
      .eq('id', skillId)
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error(`A skill named "${updates.name}" already exists.`);
      }
      throw error;
    }
    return { data, error: null };
  } catch (err) {
    console.error('Error updating skill:', err);
    return { data: null, error: err.message || 'Failed to update skill.' };
  }
}

export async function deleteSkill(skillId) {
  if (!isSupabaseConfigured || !supabase || !skillId) {
    return { error: 'Missing skill ID.' };
  }

  try {
    const { error } = await supabase.from('skills').delete().eq('id', skillId);
    if (error) throw error;
    return { error: null };
  } catch (err) {
    console.error('Error deleting skill:', err);
    return { error: err.message || 'Failed to delete skill.' };
  }
}

/**
 * Loads starter categories, skills, Java roadmap, habits, and migrates any old 42-day topic_understanding data.
 * Uses PostgreSQL RPC `initialize_permanent_workspace` transactionally.
 */
export async function initializeStarterWorkspace(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { success: false, error: 'Database not configured or user unauthenticated.' };
  }

  try {
    const { data, error } = await supabase.rpc('initialize_permanent_workspace', {
      p_skills: STARTER_SKILLS,
      p_java_topics: JAVA_STARTER_ROADMAP,
      p_habits: STARTER_HABITS,
    });

    if (error) throw error;
    return { success: true, ...data };
  } catch (err) {
    console.error('Starter workspace initialization failed:', err);
    return {
      success: false,
      error: err.message || 'Failed to initialize starter workspace.',
      migrationRequired: isMissingRelationError(err),
    };
  }
}
