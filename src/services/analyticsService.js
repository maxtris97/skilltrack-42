import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';
import {
  getIndiaTodayDate,
  getWeekRange,
  getMonthRange,
  shiftDateString,
  computeCurrentStreak,
  computeLongestStreak,
} from '../utils/dateUtils.js';
import { calculateLearningMetrics } from './dailyLearningService.js';
import { getDsaMetrics } from './dsaService.js';
import { computeProjectMetrics } from './projectService.js';
import { computeHabitStats } from './habitService.js';
import { isMissingRelationError } from './skillService.js';

/**
 * Computes comprehensive real-time Analytics across all user modules with custom date range filters.
 * Range options: '7d' | '30d' | '90d' | 'all' | 'custom'
 */
export async function fetchAnalyticsData(userId, { range = '30d', startDate = null, endDate = null } = {}) {
  const today = getIndiaTodayDate();

  let effectiveStart = null;
  const effectiveEnd = range === 'custom' && endDate ? endDate : today;
  if (range === '7d') effectiveStart = shiftDateString(today, -6);
  else if (range === '30d') effectiveStart = shiftDateString(today, -29);
  else if (range === '90d') effectiveStart = shiftDateString(today, -89);
  else if (range === 'custom' && startDate) effectiveStart = startDate;

  if (!isSupabaseConfigured || !supabase || !userId) {
    return null;
  }

  const [skillsRes, topicsRes, logsRes, dsaRes, projectsRes, projectItemsRes, habitsRes, habitLogsRes] =
    await Promise.all([
      supabase.from('skills').select('*').eq('user_id', userId),
      supabase.from('skill_topics').select('*').eq('user_id', userId),
      supabase.from('study_logs').select('*').eq('user_id', userId).order('study_date', { ascending: true }),
      supabase.from('dsa_problems').select('*').eq('user_id', userId),
      supabase.from('projects').select('*').eq('user_id', userId),
      supabase.from('project_items').select('*').eq('user_id', userId),
      supabase.from('habits').select('*').eq('user_id', userId).eq('is_archived', false),
      supabase.from('habit_logs').select('*').eq('user_id', userId),
    ]);

  const migrationRequired = [skillsRes, topicsRes, projectsRes, habitsRes].some(
    (r) => r.error && isMissingRelationError(r.error)
  );

  const skills = skillsRes.error ? [] : skillsRes.data || [];
  const topics = topicsRes.error ? [] : topicsRes.data || [];
  const allLogs = logsRes.error ? [] : logsRes.data || [];
  const allDsa = dsaRes.error ? [] : dsaRes.data || [];
  const projects = projectsRes.error ? [] : projectsRes.data || [];
  const projectItems = projectItemsRes.error ? [] : projectItemsRes.data || [];
  const habits = habitsRes.error ? [] : habitsRes.data || [];
  const allHabitLogs = habitLogsRes.error ? [] : habitLogsRes.data || [];

  // Filter logs by chosen date window
  const filteredLogs = allLogs.filter((l) => {
    if (effectiveStart && l.study_date < effectiveStart) return false;
    if (effectiveEnd && l.study_date > effectiveEnd) return false;
    return true;
  });

  const learningAll = calculateLearningMetrics(allLogs, today);
  const learningFiltered = calculateLearningMetrics(filteredLogs, today);

  // Weekly & Monthly summaries from ALL logs (exact calendar boundaries)
  const { start: thisWeekStart, end: thisWeekEnd } = getWeekRange(today);
  const { start: thisMonthStart, end: thisMonthEnd } = getMonthRange(today);

  const weeklyMinutes = allLogs
    .filter((l) => l.study_date >= thisWeekStart && l.study_date <= thisWeekEnd)
    .reduce((acc, l) => acc + (l.duration_minutes || 0), 0);

  const monthlyMinutes = allLogs
    .filter((l) => l.study_date >= thisMonthStart && l.study_date <= thisMonthEnd)
    .reduce((acc, l) => acc + (l.duration_minutes || 0), 0);

  // Daily consistency over last 30 days
  const consistencyDays = [];
  const logDateSet = new Set(allLogs.map((l) => l.study_date));
  for (let i = 29; i >= 0; i -= 1) {
    const d = shiftDateString(today, -i);
    const dayLogs = allLogs.filter((l) => l.study_date === d);
    const mins = dayLogs.reduce((acc, l) => acc + (l.duration_minutes || 0), 0);
    consistencyDays.push({
      date: d,
      minutes: mins,
      hours: Number((mins / 60).toFixed(1)),
      active: mins > 0,
    });
  }

  const allActiveDates = Array.from(logDateSet);
  const currentStreak = computeCurrentStreak(allActiveDates, today);
  const longestStreak = computeLongestStreak(allActiveDates);

  // DSA stats (strictly separating Solved vs Attempted vs Needs Revision vs Not Started)
  const filteredDsa = effectiveStart
    ? allDsa.filter((p) => {
        const refDate = p.solved_date || p.updated_at?.split('T')[0];
        if (!refDate) return true;
        return refDate >= effectiveStart && refDate <= effectiveEnd;
      })
    : allDsa;
  const dsaMetrics = getDsaMetrics(filteredDsa, today);

  // Project progress breakdown (no inflated completion)
  const projectSummaries = projects.map((p) => {
    const items = projectItems.filter((i) => i.project_id === p.id);
    const metrics = computeProjectMetrics(items);
    return {
      id: p.id,
      name: p.name,
      status: p.status,
      ...metrics,
    };
  });

  // Habit consistency across active habits
  const habitSummaries = habits.map((h) => {
    const logs = allHabitLogs.filter((hl) => hl.habit_id === h.id);
    const stats = computeHabitStats(h, logs, today);
    return {
      id: h.id,
      name: h.name,
      color: h.color,
      frequency_type: h.frequency_type,
      ...stats,
    };
  });

  const avgWeeklyHabitConsistency =
    habitSummaries.length > 0
      ? Math.round(
          habitSummaries.reduce((acc, h) => acc + h.weeklyConsistency, 0) / habitSummaries.length
        )
      : 0;

  return {
    today,
    migrationRequired,
    range,
    effectiveStart,
    effectiveEnd,
    study: {
      totalHours: learningAll.totalHours,
      rangeHours: learningFiltered.totalHours,
      rangeSessions: learningFiltered.totalSessions,
      weeklyHours: Number((weeklyMinutes / 60).toFixed(1)),
      monthlyHours: Number((monthlyMinutes / 60).toFixed(1)),
      averageRating: learningFiltered.averageRating,
      skillDistribution: learningFiltered.skillDistribution,
      activity14Days: learningAll.last14Days,
      consistency30Days: consistencyDays,
      activeDaysLast30: consistencyDays.filter((d) => d.active).length,
      currentStreak,
      longestStreak,
    },
    skills: {
      total: skills.length,
      active: skills.filter((s) => !s.is_archived && s.status === 'Active').length,
      topicsTotal: topics.length,
      topicsCompleted: topics.filter((t) => t.status === 'Completed' || t.status === 'Confident').length,
      topicsNeedsPractice: topics.filter((t) => t.status === 'Needs Practice').length,
      topicsLearning: topics.filter((t) => t.status === 'Learning').length,
      topicsNotStarted: topics.filter((t) => t.status === 'Not Started').length,
    },
    dsa: dsaMetrics,
    projects: {
      total: projects.length,
      completed: projects.filter((p) => p.status === 'Completed').length,
      inProgress: projects.filter((p) => p.status === 'In Progress').length,
      planning: projects.filter((p) => p.status === 'Planning').length,
      items: projectSummaries,
    },
    habits: {
      total: habits.length,
      avgWeeklyConsistency: avgWeeklyHabitConsistency,
      items: habitSummaries,
    },
  };
}
