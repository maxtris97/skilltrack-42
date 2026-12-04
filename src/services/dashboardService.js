import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';
import {
  getIndiaTodayDate,
  getIndiaFutureDate,
  getWeekRange,
  getMonthRange,
  shiftDateString,
  computeCurrentStreak,
} from '../utils/dateUtils.js';
import { calculateLearningMetrics } from './dailyLearningService.js';
import { computeHabitStats } from './habitService.js';
import { isMissingRelationError } from './skillService.js';

export { getIndiaTodayDate, getIndiaFutureDate };

/**
 * Safe Supabase query helper that detects missing migration tables cleanly.
 */
async function safeQuery(queryPromise) {
  try {
    const res = await queryPromise;
    if (res.error) {
      if (isMissingRelationError(res.error)) {
        return { data: [], missing: true };
      }
      throw res.error;
    }
    return { data: res.data || [], missing: false };
  } catch (err) {
    if (isMissingRelationError(err)) {
      return { data: [], missing: true };
    }
    console.warn('Dashboard query warning:', err.message || err);
    return { data: [], missing: false };
  }
}

/**
 * Fetches live permanent Dashboard data for the authenticated user.
 * Zero hardcoded demo numbers: 100% backed by real Supabase queries.
 */
export async function fetchDashboardData(userId) {
  const todayDate = getIndiaTodayDate();
  const emptyState = {
    todayDate,
    migrationRequired: false,
    hasAnyData: false,
    todayStudyHours: 0,
    todayStudyMinutes: 0,
    todayCompletedTasks: 0,
    todayTotalTasks: 0,
    totalLearningHours: 0,
    currentStreak: 0,
    activeSkillsCount: 0,
    totalTopicsCount: 0,
    completedTopicsCount: 0,
    dsaSolved: 0,
    dsaAttempted: 0,
    dsaTotal: 0,
    activeProjectsCount: 0,
    dailyHabitRate: 0,
    dailyHabitsCompleted: 0,
    dailyHabitsTotal: 0,
    weeklyStudyHours: 0,
    weeklyGoalHours: 14,
    weeklyProgressPercent: 0,
    monthlyStudyHours: 0,
    monthlyActiveDays: 0,
    monthlyProgressPercent: 0,
    studyActivitySeries: [],
    skillDistribution: [],
    weeklyProductivitySeries: [],
    recentActivity: [],
    todayTasks: [],
    upcomingRevisions: [],
    // Legacy compatibility fields
    studyHours: '0.0',
    overallProgress: 0,
    completedDays: 0,
    totalDays: 0,
    completedCurriculumTasks: 0,
    totalCurriculumTasks: 0,
    pendingTasks: 0,
    backlogCount: 0,
    totalTopicsTracked: 0,
    confidentTopicsCount: 0,
    needsPracticeCount: 0,
    dueRevisionCount: 0,
    overdueRevisionCount: 0,
    upcomingRevisionCount: 0,
    subjectBreakdown: [],
  };

  if (!isSupabaseConfigured || !supabase || !userId) {
    return emptyState;
  }

  const lookback90 = shiftDateString(todayDate, -90);
  const { start: monthStart, end: monthEnd } = getMonthRange(todayDate);

  const [
    profileRes,
    skillsRes,
    topicsRes,
    logsRes,
    tasksRes,
    dsaRes,
    projectsRes,
    habitsRes,
    habitLogsRes,
  ] = await Promise.all([
    safeQuery(supabase.from('user_profiles').select('*').eq('id', userId).maybeSingle()),
    safeQuery(supabase.from('skills').select('*').eq('user_id', userId).eq('is_archived', false)),
    safeQuery(supabase.from('skill_topics').select('*, skills(name, color)').eq('user_id', userId)),
    safeQuery(supabase.from('study_logs').select('*').eq('user_id', userId).order('study_date', { ascending: false })),
    safeQuery(supabase.from('learning_tasks').select('*').eq('user_id', userId).order('scheduled_date', { ascending: false })),
    safeQuery(supabase.from('dsa_problems').select('*').eq('user_id', userId).order('updated_at', { ascending: false })),
    safeQuery(supabase.from('projects').select('*').eq('user_id', userId)),
    safeQuery(supabase.from('habits').select('*').eq('user_id', userId).eq('is_archived', false)),
    safeQuery(supabase.from('habit_logs').select('*').eq('user_id', userId).gte('log_date', lookback90)),
  ]);

  const migrationRequired =
    skillsRes.missing || topicsRes.missing || projectsRes.missing || habitsRes.missing;

  const profile = profileRes.data && !Array.isArray(profileRes.data) ? profileRes.data : null;
  const skills = Array.isArray(skillsRes.data) ? skillsRes.data : [];
  const topics = Array.isArray(topicsRes.data) ? topicsRes.data : [];
  const logs = Array.isArray(logsRes.data) ? logsRes.data : [];
  const tasks = Array.isArray(tasksRes.data) ? tasksRes.data : [];
  const dsaProblems = Array.isArray(dsaRes.data) ? dsaRes.data : [];
  const projects = Array.isArray(projectsRes.data) ? projectsRes.data : [];
  const habits = Array.isArray(habitsRes.data) ? habitsRes.data : [];
  const habitLogs = Array.isArray(habitLogsRes.data) ? habitLogsRes.data : [];

  // 1. Learning logs metrics
  const learningMetrics = calculateLearningMetrics(logs, todayDate);

  // Combine study log dates, habit completion dates, and DSA solved dates for holistic learning streak
  const streakDatePool = [
    ...logs.map((l) => l.study_date),
    ...dsaProblems.filter((p) => p.status === 'Solved' && p.solved_date).map((p) => p.solved_date),
    ...habitLogs.filter((h) => h.is_completed).map((h) => h.log_date),
  ];
  const currentStreak = computeCurrentStreak(streakDatePool, todayDate);

  // 2. Tasks
  const todayTasks = tasks.filter((t) => t.scheduled_date === todayDate && !t.is_backlog);
  const todayCompletedTasks = todayTasks.filter((t) => t.is_completed).length;

  // 3. Skills & Topics
  const activeSkills = skills.filter((s) => s.status === 'Active');
  const completedTopicsCount = topics.filter(
    (t) => t.status === 'Completed' || t.status === 'Confident'
  ).length;
  const overallTopicProgress =
    topics.length > 0 ? Math.round((completedTopicsCount / topics.length) * 100) : 0;

  // 4. DSA strictly Solved
  const dsaSolved = dsaProblems.filter((p) => p.status === 'Solved').length;
  const dsaAttempted = dsaProblems.filter((p) => p.status === 'Attempted').length;

  // 5. Projects
  const activeProjectsCount = projects.filter(
    (p) => p.status === 'In Progress' || p.status === 'Planning'
  ).length;

  // 6. Habits Today
  const habitLogsByHabit = {};
  habitLogs.forEach((hl) => {
    if (!habitLogsByHabit[hl.habit_id]) habitLogsByHabit[hl.habit_id] = [];
    habitLogsByHabit[hl.habit_id].push(hl);
  });

  let dailyHabitsCompleted = 0;
  habits.forEach((h) => {
    const st = computeHabitStats(h, habitLogsByHabit[h.id] || [], todayDate);
    if (st.isCompletedToday) dailyHabitsCompleted += 1;
  });
  const dailyHabitsTotal = habits.length;
  const dailyHabitRate =
    dailyHabitsTotal > 0 ? Math.round((dailyHabitsCompleted / dailyHabitsTotal) * 100) : 0;

  // 7. Weekly & Monthly Progress
  const weeklyGoalHours = Number(profile?.weekly_goal_hours) || Math.round(((profile?.daily_goal_minutes || 120) * 7) / 60);
  const weeklyProgressPercent = Math.min(
    100,
    Math.round((learningMetrics.weekHours / Math.max(1, weeklyGoalHours)) * 100)
  );

  const monthActiveSet = new Set(
    logs.filter((l) => l.study_date >= monthStart && l.study_date <= monthEnd).map((l) => l.study_date)
  );
  const dayOfMonth = Math.max(1, Number(todayDate.split('-')[2]) || 1);
  const monthlyProgressPercent = Math.min(
    100,
    Math.round((monthActiveSet.size / dayOfMonth) * 100)
  );

  // 8. Upcoming & Due Revisions (Topics + DSA)
  const upcomingRevisions = [];
  topics.forEach((t) => {
    if (t.revision_date || t.status === 'Needs Practice') {
      upcomingRevisions.push({
        id: `topic-${t.id}`,
        type: 'Topic',
        title: t.title,
        subtitle: t.skills?.name || 'Skill Topic',
        date: t.revision_date,
        isOverdue: Boolean(t.revision_date && t.revision_date < todayDate),
        isDueToday: !t.revision_date || t.revision_date === todayDate,
      });
    }
  });
  dsaProblems.forEach((p) => {
    if (p.next_revision_date || p.status === 'Needs Revision') {
      upcomingRevisions.push({
        id: `dsa-${p.id}`,
        type: 'DSA',
        title: p.problem_name,
        subtitle: `${p.topic} • ${p.difficulty}`,
        date: p.next_revision_date,
        isOverdue: Boolean(p.next_revision_date && p.next_revision_date < todayDate),
        isDueToday: !p.next_revision_date || p.next_revision_date === todayDate,
      });
    }
  });
  upcomingRevisions.sort((a, b) => (a.date || '0000').localeCompare(b.date || '0000'));

  // 9. Recent Activity feed (Study logs + DSA solved + Projects updated)
  const recentActivity = [
    ...logs.slice(0, 6).map((l) => ({
      id: `log-${l.id}`,
      type: 'study',
      title: `${l.subject}${l.topic ? `: ${l.topic}` : ''}`,
      meta: `${l.duration_minutes} mins • Rating ${l.productivity_rating || 3}/5`,
      date: l.study_date,
      timestamp: l.created_at,
    })),
    ...dsaProblems
      .filter((p) => p.status === 'Solved')
      .slice(0, 4)
      .map((p) => ({
        id: `dsa-${p.id}`,
        type: 'dsa',
        title: `Solved ${p.problem_name}`,
        meta: `${p.difficulty} • ${p.language}`,
        date: p.solved_date || p.updated_at?.split('T')[0],
        timestamp: p.updated_at,
      })),
  ]
    .sort((a, b) => (b.timestamp || b.date || '').localeCompare(a.timestamp || a.date || ''))
    .slice(0, 8);

  const dueRevisionCount = upcomingRevisions.filter((r) => r.isDueToday || r.isOverdue).length;
  const overdueRevisionCount = upcomingRevisions.filter((r) => r.isOverdue).length;
  const upcomingRevisionCount = upcomingRevisions.filter((r) => !r.isOverdue && !r.isDueToday).length;

  const hasAnyData =
    skills.length > 0 ||
    topics.length > 0 ||
    logs.length > 0 ||
    dsaProblems.length > 0 ||
    projects.length > 0 ||
    habits.length > 0;

  return {
    todayDate,
    migrationRequired,
    hasAnyData,
    todayStudyHours: learningMetrics.todayHours,
    todayStudyMinutes: learningMetrics.todayMinutes,
    todayCompletedTasks,
    todayTotalTasks: todayTasks.length,
    totalLearningHours: learningMetrics.totalHours,
    currentStreak,
    activeSkillsCount: activeSkills.length,
    totalTopicsCount: topics.length,
    completedTopicsCount,
    dsaSolved,
    dsaAttempted,
    dsaTotal: dsaProblems.length,
    activeProjectsCount,
    dailyHabitRate,
    dailyHabitsCompleted,
    dailyHabitsTotal,
    weeklyStudyHours: learningMetrics.weekHours,
    weeklyGoalHours,
    weeklyProgressPercent,
    monthlyStudyHours: learningMetrics.monthHours,
    monthlyActiveDays: monthActiveSet.size,
    monthlyProgressPercent,
    studyActivitySeries: learningMetrics.last14Days,
    skillDistribution: learningMetrics.skillDistribution,
    weeklyProductivitySeries: learningMetrics.weeklySeries,
    recentActivity,
    todayTasks,
    upcomingRevisions: upcomingRevisions.slice(0, 6),
    // Legacy compatibility fields for existing components / ReportsPage
    studyHours: learningMetrics.totalHours.toFixed(1),
    overallProgress: overallTopicProgress,
    completedDays: learningMetrics.activeDaysCount,
    totalDays: Math.max(1, learningMetrics.activeDaysCount),
    completedCurriculumTasks: completedTopicsCount,
    totalCurriculumTasks: topics.length,
    pendingTasks: tasks.filter((t) => !t.is_completed && !t.is_backlog).length,
    backlogCount: tasks.filter((t) => t.is_backlog).length,
    totalTopicsTracked: topics.length,
    confidentTopicsCount: topics.filter((t) => t.status === 'Confident' || t.status === 'Completed').length,
    needsPracticeCount: topics.filter((t) => t.status === 'Needs Practice').length,
    dueRevisionCount,
    overdueRevisionCount,
    upcomingRevisionCount,
    subjectBreakdown: learningMetrics.skillDistribution.map((s) => ({
      subject: s.skill,
      total: s.minutes,
      completed: s.minutes,
      percentage: s.percentage,
    })),
  };
}
