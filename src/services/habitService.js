import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';
import {
  getIndiaTodayDate,
  getWeekRange,
  getMonthRange,
  shiftDateString,
  computeCurrentStreak,
} from '../utils/dateUtils.js';
import { isMissingRelationError } from './skillService.js';

export const HABIT_CATEGORIES = [
  'Personal Development',
  'Health & Fitness',
  'Creative & Content',
  'Communication',
  'Technical Growth',
  'Mindfulness',
];

export const HABIT_FREQUENCIES = ['Daily', 'Weekly Target', 'Custom Days'];

/**
 * Computes detailed stats for a single habit using its completion logs.
 * Respects flexible frequency: Daily (7/wk), Weekly Target (N/wk), Custom Days (selected weekdays).
 */
export function computeHabitStats(habit, logs = [], todayDate = getIndiaTodayDate()) {
  const completedLogs = logs.filter((l) => l.is_completed);
  const completedDates = completedLogs.map((l) => l.log_date);
  const completedSet = new Set(completedDates);

  const isCompletedToday = completedSet.has(todayDate);

  // Weekly consistency
  const { start: weekStart, end: weekEnd } = getWeekRange(todayDate);
  const completedThisWeek = completedDates.filter((d) => d >= weekStart && d <= weekEnd).length;
  const weeklyTarget =
    habit.frequency_type === 'Daily'
      ? 7
      : habit.frequency_type === 'Custom Days'
      ? Math.max(1, (habit.target_days_of_week || []).length || 1)
      : Math.max(1, habit.target_days_per_week || 3);

  const weeklyConsistency = Math.min(100, Math.round((completedThisWeek / weeklyTarget) * 100));

  // Monthly consistency (days elapsed so far this month scaled by target rate)
  const { start: monthStart } = getMonthRange(todayDate);
  const completedThisMonth = completedDates.filter(
    (d) => d >= monthStart && d <= todayDate
  ).length;

  const dayOfMonth = Math.max(1, Number(todayDate.split('-')[2]) || 1);
  const expectedMonthlyByNow = Math.max(1, Math.round((dayOfMonth * weeklyTarget) / 7));
  const monthlyConsistency = Math.min(
    100,
    Math.round((completedThisMonth / expectedMonthlyByNow) * 100)
  );

  // Streak calculation:
  // For Daily habits: consecutive days ending today or yesterday.
  // For Weekly Target / Custom Days: consecutive scheduled days OR consecutive weeks meeting target,
  // plus active consecutive day run if logged consecutively. We compute daily run cleanly for Daily,
  // and for flexible frequencies compute consecutive active weeks + current completion run so rest days don't zero it prematurely.
  let streak = 0;
  if (habit.frequency_type === 'Daily') {
    streak = computeCurrentStreak(completedDates, todayDate);
  } else if (habit.frequency_type === 'Custom Days') {
    const allowedDays = new Set(
      Array.isArray(habit.target_days_of_week) ? habit.target_days_of_week : [1, 3, 5]
    );
    let cursor = todayDate;
    let guard = 0;
    while (guard < 365) {
      const [y, m, d] = cursor.split('-').map(Number);
      const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
      if (allowedDays.has(weekday)) {
        if (completedSet.has(cursor)) {
          streak += 1;
        } else if (cursor !== todayDate) {
          break;
        }
      } else if (completedSet.has(cursor)) {
        streak += 1;
      }
      cursor = shiftDateString(cursor, -1);
      guard += 1;
    }
  } else {
    // Weekly Target: count completed days within consecutive met weeks (including current week in progress)
    let cursorWeekStart = weekStart;
    let guard = 0;
    while (guard < 52) {
      const cursorWeekEnd = shiftDateString(cursorWeekStart, 6);
      const countInWeek = completedDates.filter(
        (d) => d >= cursorWeekStart && d <= cursorWeekEnd
      ).length;
      if (cursorWeekStart === weekStart) {
        streak += countInWeek;
      } else if (countInWeek >= weeklyTarget) {
        streak += countInWeek;
      } else {
        break;
      }
      cursorWeekStart = shiftDateString(cursorWeekStart, -7);
      guard += 1;
    }
  }

  const todayLog = logs.find((l) => l.log_date === todayDate) || null;

  return {
    isCompletedToday,
    todayLog,
    completedThisWeek,
    weeklyTarget,
    weeklyConsistency,
    completedThisMonth,
    monthlyConsistency,
    totalCompletions: completedDates.length,
    streak,
    logsByDate: Object.fromEntries(logs.map((l) => [l.log_date, l])),
  };
}

export async function fetchHabitsWithLogs(userId, includeArchived = false) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { data: [], logs: [], error: null, migrationRequired: false };
  }

  try {
    let habitsQuery = supabase
      .from('habits')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });

    if (!includeArchived) {
      habitsQuery = habitsQuery.eq('is_archived', false);
    }

    const startLookback = shiftDateString(getIndiaTodayDate(), -90);
    const [{ data: habits, error: habitsErr }, { data: logs, error: logsErr }] = await Promise.all([
      habitsQuery,
      supabase
        .from('habit_logs')
        .select('*')
        .eq('user_id', userId)
        .gte('log_date', startLookback)
        .order('log_date', { ascending: false }),
    ]);

    if (habitsErr) throw habitsErr;
    if (logsErr) throw logsErr;

    const today = getIndiaTodayDate();
    const logsByHabit = {};
    (logs || []).forEach((l) => {
      if (!logsByHabit[l.habit_id]) logsByHabit[l.habit_id] = [];
      logsByHabit[l.habit_id].push(l);
    });

    const enriched = (habits || []).map((h) => ({
      ...h,
      stats: computeHabitStats(h, logsByHabit[h.id] || [], today),
    }));

    return { data: enriched, logs: logs || [], error: null, migrationRequired: false };
  } catch (err) {
    console.error('Error fetching habits:', err);
    return {
      data: [],
      logs: [],
      error: err.message || 'Failed to load habits.',
      migrationRequired: isMissingRelationError(err),
    };
  }
}

export async function createHabit(userId, habitData) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { data: null, error: 'Database not configured.' };
  }

  try {
    const name = (habitData.name || '').trim();
    if (!name) return { data: null, error: 'Habit name is required.' };

    const frequencyType = habitData.frequency_type || 'Daily';
    const targetDays =
      frequencyType === 'Daily'
        ? 7
        : Math.max(1, Math.min(7, Number(habitData.target_days_per_week) || 3));

    const payload = {
      user_id: userId,
      name,
      category: habitData.category || 'Personal Development',
      description: (habitData.description || '').trim(),
      frequency_type: frequencyType,
      target_days_per_week: targetDays,
      target_days_of_week: Array.isArray(habitData.target_days_of_week)
        ? habitData.target_days_of_week
        : [0, 1, 2, 3, 4, 5, 6],
      target_unit: (habitData.target_unit || '').trim(),
      target_value:
        habitData.target_value !== '' && habitData.target_value !== null && habitData.target_value !== undefined
          ? Number(habitData.target_value)
          : null,
      color: habitData.color || '#22C55E',
      is_archived: false,
    };

    const { data, error } = await supabase.from('habits').insert(payload).select().single();
    if (error) {
      if (error.code === '23505') {
        throw new Error(`A habit named "${name}" already exists.`);
      }
      throw error;
    }

    return {
      data: { ...data, stats: computeHabitStats(data, []) },
      error: null,
    };
  } catch (err) {
    console.error('Error creating habit:', err);
    return { data: null, error: err.message || 'Failed to create habit.' };
  }
}

export async function updateHabit(habitId, updates) {
  if (!isSupabaseConfigured || !supabase || !habitId) {
    return { data: null, error: 'Missing habit ID.' };
  }

  try {
    const payload = {};
    if (updates.name !== undefined) payload.name = updates.name.trim();
    if (updates.category !== undefined) payload.category = updates.category;
    if (updates.description !== undefined) payload.description = updates.description.trim();
    if (updates.frequency_type !== undefined) payload.frequency_type = updates.frequency_type;
    if (updates.target_days_per_week !== undefined) {
      payload.target_days_per_week = Math.max(1, Math.min(7, Number(updates.target_days_per_week) || 7));
    }
    if (updates.target_days_of_week !== undefined) {
      payload.target_days_of_week = updates.target_days_of_week;
    }
    if (updates.target_unit !== undefined) payload.target_unit = updates.target_unit.trim();
    if (updates.target_value !== undefined) {
      payload.target_value =
        updates.target_value !== '' && updates.target_value !== null
          ? Number(updates.target_value)
          : null;
    }
    if (updates.color !== undefined) payload.color = updates.color;
    if (updates.is_archived !== undefined) payload.is_archived = Boolean(updates.is_archived);

    const { data, error } = await supabase
      .from('habits')
      .update(payload)
      .eq('id', habitId)
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (err) {
    console.error('Error updating habit:', err);
    return { data: null, error: err.message || 'Failed to update habit.' };
  }
}

export async function deleteHabit(habitId) {
  if (!isSupabaseConfigured || !supabase || !habitId) {
    return { error: 'Missing habit ID.' };
  }

  try {
    const { error } = await supabase.from('habits').delete().eq('id', habitId);
    if (error) throw error;
    return { error: null };
  } catch (err) {
    console.error('Error deleting habit:', err);
    return { error: err.message || 'Failed to delete habit.' };
  }
}

export async function upsertHabitLog(userId, habitId, logDate, { is_completed = true, measured_value = null, notes = '' } = {}) {
  if (!isSupabaseConfigured || !supabase || !userId || !habitId || !logDate) {
    return { data: null, error: 'Missing habit log parameters.' };
  }

  try {
    const payload = {
      user_id: userId,
      habit_id: habitId,
      log_date: logDate,
      is_completed: Boolean(is_completed),
      measured_value: measured_value !== '' && measured_value !== null ? Number(measured_value) : null,
      notes: (notes || '').trim(),
    };

    const { data, error } = await supabase
      .from('habit_logs')
      .upsert(payload, { onConflict: 'user_id,habit_id,log_date' })
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (err) {
    console.error('Error saving habit log:', err);
    return { data: null, error: err.message || 'Failed to record habit completion.' };
  }
}
