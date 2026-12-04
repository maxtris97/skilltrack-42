import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';
import {
  getIndiaTodayDate,
  getWeekRange,
  getMonthRange,
  computeCurrentStreak,
  shiftDateString,
} from '../utils/dateUtils.js';

/**
 * Fetches rich daily learning logs joined optionally with skill & topic names.
 */
export async function fetchLearningLogs(userId, options = {}) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { data: [], error: null };
  }

  try {
    let query = supabase
      .from('study_logs')
      .select('*')
      .eq('user_id', userId)
      .order('study_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (options.startDate) query = query.gte('study_date', options.startDate);
    if (options.endDate) query = query.lte('study_date', options.endDate);
    if (options.skillId) query = query.eq('skill_id', options.skillId);

    const { data, error } = await query;
    if (error) throw error;
    return { data: data || [], error: null };
  } catch (err) {
    console.error('Error fetching daily learning logs:', err);
    return { data: [], error: err.message || 'Failed to load learning logs.' };
  }
}

export async function createLearningLog(userId, logData) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { data: null, error: 'Database not configured or user unauthenticated.' };
  }

  try {
    const mins = parseInt(logData.duration_minutes, 10);
    if (isNaN(mins) || mins <= 0) {
      return { data: null, error: 'Time spent must be greater than 0 minutes.' };
    }

    const rating = parseInt(logData.productivity_rating, 10);
    const clampedRating = isNaN(rating) ? 3 : Math.max(1, Math.min(5, rating));

    const payload = {
      user_id: userId,
      study_date: (logData.study_date || getIndiaTodayDate()).trim(),
      subject: (logData.subject || logData.skillName || 'General').trim(),
      skill_id: logData.skill_id || null,
      topic_id: logData.topic_id || null,
      topic: (logData.topic || '').trim(),
      description: (logData.description || '').trim(),
      duration_minutes: mins,
      tasks_completed: (logData.tasks_completed || '').trim(),
      key_learning: (logData.key_learning || '').trim(),
      difficulties_faced: (logData.difficulties_faced || '').trim(),
      next_steps: (logData.next_steps || '').trim(),
      reflection: (logData.reflection || logData.key_learning || '').trim(),
      productivity_rating: clampedRating,
    };

    const { data, error } = await supabase.from('study_logs').insert(payload).select().single();
    if (error) throw error;
    return { data, error: null };
  } catch (err) {
    console.error('Error creating daily learning log:', err);
    return { data: null, error: err.message || 'Failed to create learning log.' };
  }
}

export async function updateLearningLog(logId, updates) {
  if (!isSupabaseConfigured || !supabase || !logId) {
    return { data: null, error: 'Missing log ID.' };
  }

  try {
    const payload = {};
    if (updates.study_date !== undefined) payload.study_date = updates.study_date.trim();
    if (updates.subject !== undefined) payload.subject = updates.subject.trim();
    if (updates.skillName !== undefined) payload.subject = updates.skillName.trim();
    if (updates.skill_id !== undefined) payload.skill_id = updates.skill_id || null;
    if (updates.topic_id !== undefined) payload.topic_id = updates.topic_id || null;
    if (updates.topic !== undefined) payload.topic = updates.topic.trim();
    if (updates.description !== undefined) payload.description = updates.description.trim();
    if (updates.tasks_completed !== undefined) payload.tasks_completed = updates.tasks_completed.trim();
    if (updates.key_learning !== undefined) payload.key_learning = updates.key_learning.trim();
    if (updates.difficulties_faced !== undefined) payload.difficulties_faced = updates.difficulties_faced.trim();
    if (updates.next_steps !== undefined) payload.next_steps = updates.next_steps.trim();
    if (updates.reflection !== undefined) payload.reflection = updates.reflection.trim();

    if (updates.duration_minutes !== undefined) {
      const mins = parseInt(updates.duration_minutes, 10);
      if (isNaN(mins) || mins <= 0) {
        return { data: null, error: 'Time spent must be greater than 0 minutes.' };
      }
      payload.duration_minutes = mins;
    }

    if (updates.productivity_rating !== undefined) {
      const rating = parseInt(updates.productivity_rating, 10);
      payload.productivity_rating = isNaN(rating) ? 3 : Math.max(1, Math.min(5, rating));
    }

    const { data, error } = await supabase
      .from('study_logs')
      .update(payload)
      .eq('id', logId)
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (err) {
    console.error('Error updating learning log:', err);
    return { data: null, error: err.message || 'Failed to update learning log.' };
  }
}

export async function deleteLearningLog(logId) {
  if (!isSupabaseConfigured || !supabase || !logId) {
    return { error: 'Missing log ID.' };
  }

  try {
    const { error } = await supabase.from('study_logs').delete().eq('id', logId);
    if (error) throw error;
    return { error: null };
  } catch (err) {
    console.error('Error deleting learning log:', err);
    return { error: err.message || 'Failed to delete learning log.' };
  }
}

/**
 * Standalone daily tasks CRUD (works permanently without requiring 42-day learning_days).
 */
export async function fetchFlexibleTasks(userId, dateFilter = null) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { data: [], error: null };
  }

  try {
    let query = supabase
      .from('learning_tasks')
      .select('*')
      .eq('user_id', userId)
      .order('is_completed', { ascending: true })
      .order('scheduled_date', { ascending: false });

    if (dateFilter) {
      query = query.eq('scheduled_date', dateFilter);
    }

    const { data, error } = await query;
    if (error) throw error;
    return { data: data || [], error: null };
  } catch (err) {
    console.error('Error fetching flexible tasks:', err);
    return { data: [], error: err.message };
  }
}

export async function createFlexibleTask(userId, taskData) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { data: null, error: 'Database not configured.' };
  }

  try {
    const today = getIndiaTodayDate();
    const scheduled = taskData.scheduled_date || today;
    const payload = {
      user_id: userId,
      learning_day_id: null,
      skill_id: taskData.skill_id || null,
      topic_id: taskData.topic_id || null,
      subject: (taskData.subject || 'General').trim(),
      topic: (taskData.topic || 'Daily Task').trim(),
      task_title: (taskData.task_title || '').trim(),
      description: (taskData.description || '').trim(),
      estimated_minutes: Math.max(5, Number(taskData.estimated_minutes) || 30),
      priority: taskData.priority || 'Medium',
      is_completed: false,
      task_status: 'Not Started',
      original_date: scheduled,
      scheduled_date: scheduled,
      is_carried_forward: false,
      is_backlog: false,
      curriculum_task_key: null,
    };

    const { data, error } = await supabase.from('learning_tasks').insert(payload).select().single();
    if (error) throw error;
    return { data, error: null };
  } catch (err) {
    console.error('Error creating flexible task:', err);
    return { data: null, error: err.message || 'Failed to create task.' };
  }
}

export async function toggleFlexibleTask(taskId, isCompleted) {
  if (!isSupabaseConfigured || !supabase || !taskId) {
    return { data: null, error: 'Missing task ID.' };
  }

  try {
    const { data, error } = await supabase
      .from('learning_tasks')
      .update({
        is_completed: Boolean(isCompleted),
        task_status: isCompleted ? 'Completed' : 'Not Started',
      })
      .eq('id', taskId)
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (err) {
    console.error('Error toggling task:', err);
    return { data: null, error: err.message };
  }
}

export async function deleteFlexibleTask(taskId) {
  if (!isSupabaseConfigured || !supabase || !taskId) {
    return { error: 'Missing task ID.' };
  }

  try {
    const { error } = await supabase.from('learning_tasks').delete().eq('id', taskId);
    if (error) throw error;
    return { error: null };
  } catch (err) {
    console.error('Error deleting task:', err);
    return { error: err.message };
  }
}

/**
 * Computes comprehensive learning metrics across daily/weekly/monthly scopes.
 */
export function calculateLearningMetrics(logs = [], todayDate = getIndiaTodayDate()) {
  const { start: weekStart, end: weekEnd } = getWeekRange(todayDate);
  const { start: monthStart, end: monthEnd } = getMonthRange(todayDate);

  let totalMinutes = 0;
  let todayMinutes = 0;
  let weekMinutes = 0;
  let monthMinutes = 0;
  let ratingSum = 0;

  const bySkill = {};
  const byDate = {};

  logs.forEach((log) => {
    const mins = log.duration_minutes || 0;
    const date = log.study_date;
    totalMinutes += mins;
    if (date === todayDate) todayMinutes += mins;
    if (date >= weekStart && date <= weekEnd) weekMinutes += mins;
    if (date >= monthStart && date <= monthEnd) monthMinutes += mins;

    ratingSum += log.productivity_rating || 3;

    const skillLabel = log.subject || 'General';
    if (!bySkill[skillLabel]) {
      bySkill[skillLabel] = { skill: skillLabel, minutes: 0, sessions: 0 };
    }
    bySkill[skillLabel].minutes += mins;
    bySkill[skillLabel].sessions += 1;

    if (date) {
      if (!byDate[date]) {
        byDate[date] = { date, minutes: 0, sessions: 0, ratingSum: 0 };
      }
      byDate[date].minutes += mins;
      byDate[date].sessions += 1;
      byDate[date].ratingSum += log.productivity_rating || 3;
    }
  });

  const activeDates = Object.keys(byDate);
  const currentStreak = computeCurrentStreak(activeDates, todayDate);

  // Last 14 days trend series
  const last14Days = [];
  for (let i = 13; i >= 0; i -= 1) {
    const d = shiftDateString(todayDate, -i);
    const info = byDate[d];
    last14Days.push({
      date: d,
      label: d.slice(5), // MM-DD
      minutes: info?.minutes || 0,
      hours: Number(((info?.minutes || 0) / 60).toFixed(2)),
      sessions: info?.sessions || 0,
      avgRating: info ? Number((info.ratingSum / info.sessions).toFixed(1)) : 0,
    });
  }

  // Last 7 days weekly productivity series
  const weeklySeries = last14Days.slice(-7);

  const skillDistribution = Object.values(bySkill)
    .map((item) => ({
      ...item,
      hours: Number((item.minutes / 60).toFixed(1)),
      percentage: totalMinutes > 0 ? Math.round((item.minutes / totalMinutes) * 100) : 0,
    }))
    .sort((a, b) => b.minutes - a.minutes);

  return {
    totalSessions: logs.length,
    totalMinutes,
    totalHours: Number((totalMinutes / 60).toFixed(1)),
    todayMinutes,
    todayHours: Number((todayMinutes / 60).toFixed(1)),
    weekMinutes,
    weekHours: Number((weekMinutes / 60).toFixed(1)),
    monthMinutes,
    monthHours: Number((monthMinutes / 60).toFixed(1)),
    averageRating: logs.length > 0 ? Number((ratingSum / logs.length).toFixed(1)) : 0,
    currentStreak,
    activeDaysCount: activeDates.length,
    byDate,
    skillDistribution,
    last14Days,
    weeklySeries,
  };
}
