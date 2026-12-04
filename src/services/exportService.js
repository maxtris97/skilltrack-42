import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';
import { downloadFile, getIndiaTodayDate } from '../utils/dateUtils.js';

/**
 * Exports all user learning, skills, DSA, projects, habits, and notes as structured JSON.
 */
export async function exportAllUserData(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { error: 'Database not configured or user unauthenticated.' };
  }

  try {
    const tables = [
      'user_profiles',
      'skills',
      'skill_topics',
      'study_logs',
      'dsa_problems',
      'projects',
      'project_items',
      'habits',
      'habit_logs',
      'revision_logs',
      'learning_notes',
      'learning_tasks',
    ];

    const results = await Promise.all(
      tables.map(async (tbl) => {
        const col = tbl === 'user_profiles' ? 'id' : 'user_id';
        const { data, error } = await supabase.from(tbl).select('*').eq(col, userId);
        return [tbl, error ? [] : data || []];
      })
    );

    const payload = {
      exported_at: new Date().toISOString(),
      app: 'SkillTrack',
      data: Object.fromEntries(results),
    };

    const dateStr = getIndiaTodayDate();
    downloadFile(
      `skilltrack-backup-${dateStr}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );

    return { error: null };
  } catch (err) {
    console.error('Export error:', err);
    return { error: err.message || 'Failed to export workspace data.' };
  }
}

/**
 * Exports daily study logs as CSV spreadsheet.
 */
export async function exportStudyLogsCsv(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { error: 'Database not configured.' };
  }

  try {
    const { data, error } = await supabase
      .from('study_logs')
      .select('study_date, subject, topic, duration_minutes, productivity_rating, key_learning, difficulties_faced, next_steps')
      .eq('user_id', userId)
      .order('study_date', { ascending: false });

    if (error) throw error;

    const headers = [
      'Date',
      'Skill/Subject',
      'Topic',
      'Duration (mins)',
      'Rating (1-5)',
      'Key Learning',
      'Difficulties',
      'Next Steps',
    ];

    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

    const rows = (data || []).map((r) =>
      [
        r.study_date,
        r.subject,
        r.topic,
        r.duration_minutes,
        r.productivity_rating,
        r.key_learning,
        r.difficulties_faced,
        r.next_steps,
      ]
        .map(escapeCsv)
        .join(',')
    );

    const csvContent = [headers.join(','), ...rows].join('\n');
    downloadFile(`skilltrack-study-logs-${getIndiaTodayDate()}.csv`, csvContent, 'text/csv;charset=utf-8;');
    return { error: null };
  } catch (err) {
    return { error: err.message || 'Failed to export study logs CSV.' };
  }
}
