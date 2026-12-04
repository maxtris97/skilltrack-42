import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';
import { getIndiaTodayDate } from './dashboardService.js';

export const DSA_TOPICS = [
  'Arrays',
  'Strings',
  'Two Pointers',
  'Sliding Window',
  'Binary Search',
  'Linked List',
  'Stack',
  'Queue',
  'Trees & BST',
  'Heap & Priority Queue',
  'Recursion & Backtracking',
  'Dynamic Programming',
  'Graphs',
  'Bit Manipulation',
  'Greedy',
  'Math & Geometry',
];

export const DSA_PATTERNS = [
  'Two Pointers',
  'Fast & Slow Pointers',
  'Sliding Window (Fixed)',
  'Sliding Window (Dynamic)',
  'Prefix Sum / Running Sum',
  'Binary Search on Array',
  'Binary Search on Answer Range',
  'Monotonic Stack',
  'In-place Reversal of LinkedList',
  'Top K Elements (Heap)',
  'K-way Merge',
  'Merge Intervals',
  'Tree Breadth-First Search (BFS)',
  'Tree Depth-First Search (DFS)',
  'Backtracking / Permutations / Subsets',
  '0/1 Knapsack / Subset DP',
  'Fibonacci Numbers / 1D DP',
  'Longest Common Subsequence (LCS)',
  'Longest Increasing Subsequence (LIS)',
  'Topological Sort',
  'Union Find / Disjoint Set',
  'Bitwise XOR manipulation',
  'Other / Custom Pattern',
];

export const DSA_LANGUAGES = ['Java', 'C#', 'Python', 'Both', 'Multiple'];

export const BIG_O_COMPLEXITIES = [
  'O(1)',
  'O(log N)',
  'O(N)',
  'O(N log N)',
  'O(N^2)',
  'O(2^N)',
  'O(N!)',
];

/**
 * Fetches all DSA problems for the authenticated user.
 */
export async function fetchDsaProblems(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { data: [], error: null };
  }

  try {
    const { data, error } = await supabase
      .from('dsa_problems')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });

    if (error) throw error;
    return { data: data || [], error: null };
  } catch (err) {
    console.error('Error fetching DSA problems:', err);
    return { data: [], error: err.message || err };
  }
}

/**
 * Creates a new DSA problem record.
 */
export async function createDsaProblem(userId, problemData) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { data: null, error: new Error('Database not configured or missing user.') };
  }

  try {
    const today = getIndiaTodayDate();
    const isSolved = problemData.status === 'Solved';
    const trimmedName = problemData.problem_name.trim();

    // Duplicate check: exact case-insensitive & trimmed (immune to SQL pattern wildcards % and _)
    const { data: userProblems } = await supabase
      .from('dsa_problems')
      .select('id, problem_name')
      .eq('user_id', userId);

    const duplicate = (userProblems || []).find(
      (p) => p.problem_name.trim().toLowerCase() === trimmedName.toLowerCase()
    );

    if (duplicate) {
      throw new Error(
        `A problem titled "${duplicate.problem_name}" has already been logged. You can edit the existing entry.`
      );
    }

    const payload = {
      user_id: userId,
      problem_name: trimmedName,
      problem_url: problemData.problem_url?.trim() || '',
      topic: problemData.topic || 'Arrays',
      pattern: problemData.pattern || '',
      difficulty: problemData.difficulty || 'Easy',
      language: problemData.language || 'Java',
      status: problemData.status || 'Not Started',
      approach: problemData.approach?.trim() || '',
      brute_force_approach: problemData.brute_force_approach?.trim() || '',
      optimized_approach: problemData.optimized_approach?.trim() || '',
      time_complexity: problemData.time_complexity?.trim() || '',
      space_complexity: problemData.space_complexity?.trim() || '',
      mistakes: problemData.mistakes?.trim() || '',
      revision_notes: problemData.revision_notes?.trim() || '',
      solved_date: isSolved ? problemData.solved_date || today : null,
      attempts_count: Math.max(1, Number(problemData.attempts_count) || 1),
      next_revision_date: problemData.next_revision_date || null,
      last_revised_at: problemData.last_revised_at || null,
    };

    const { data, error } = await supabase
      .from('dsa_problems')
      .insert(payload)
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error(
          `A problem titled "${problemData.problem_name}" has already been logged. You can edit the existing entry.`
        );
      }
      throw error;
    }

    return { data, error: null };
  } catch (err) {
    console.error('Error creating DSA problem:', err);
    return { data: null, error: err.message || err };
  }
}

/**
 * Updates an existing DSA problem.
 */
export async function updateDsaProblem(problemId, updates) {
  if (!isSupabaseConfigured || !supabase || !problemId) {
    return { data: null, error: new Error('Database not configured or missing problem ID.') };
  }

  try {
    const today = getIndiaTodayDate();
    const payload = {
      updated_at: new Date().toISOString(),
    };

    if (updates.problem_name !== undefined) payload.problem_name = updates.problem_name.trim();
    if (updates.problem_url !== undefined) payload.problem_url = updates.problem_url.trim();
    if (updates.topic !== undefined) payload.topic = updates.topic;
    if (updates.pattern !== undefined) payload.pattern = updates.pattern;
    if (updates.difficulty !== undefined) payload.difficulty = updates.difficulty;
    if (updates.language !== undefined) payload.language = updates.language;
    if (updates.status !== undefined) {
      payload.status = updates.status;
      if (updates.status === 'Solved') {
        if (updates.solved_date !== undefined) {
          payload.solved_date = updates.solved_date;
        } else {
          // If solved_date was omitted during edit, inspect existing record to preserve original date
          const { data: existing } = await supabase
            .from('dsa_problems')
            .select('status, solved_date')
            .eq('id', problemId)
            .single();

          if (existing && existing.status === 'Solved' && existing.solved_date) {
            payload.solved_date = existing.solved_date; // Preserved
          } else {
            payload.solved_date = today; // Transitioning to Solved
          }
        }
      } else {
        // Solved -> Attempted, Solved -> Needs Revision, Solved -> Not Started strictly clears solved_date
        payload.solved_date = null;
      }
    } else if (updates.solved_date !== undefined) {
      payload.solved_date = updates.solved_date;
    }
    if (updates.approach !== undefined) payload.approach = updates.approach.trim();
    if (updates.brute_force_approach !== undefined) payload.brute_force_approach = updates.brute_force_approach.trim();
    if (updates.optimized_approach !== undefined) payload.optimized_approach = updates.optimized_approach.trim();
    if (updates.time_complexity !== undefined) payload.time_complexity = updates.time_complexity.trim();
    if (updates.space_complexity !== undefined) payload.space_complexity = updates.space_complexity.trim();
    if (updates.mistakes !== undefined) payload.mistakes = updates.mistakes.trim();
    if (updates.revision_notes !== undefined) payload.revision_notes = updates.revision_notes.trim();
    if (updates.attempts_count !== undefined) payload.attempts_count = Math.max(1, Number(updates.attempts_count) || 1);
    if (updates.next_revision_date !== undefined) payload.next_revision_date = updates.next_revision_date || null;
    if (updates.last_revised_at !== undefined) payload.last_revised_at = updates.last_revised_at || null;
    if (updates.revision_history !== undefined) payload.revision_history = updates.revision_history;

    const { data, error } = await supabase
      .from('dsa_problems')
      .update(payload)
      .eq('id', problemId)
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (err) {
    console.error('Error updating DSA problem:', err);
    return { data: null, error: err.message || err };
  }
}

/**
 * Deletes a DSA problem record.
 */
export async function deleteDsaProblem(problemId) {
  if (!isSupabaseConfigured || !supabase || !problemId) {
    return { error: new Error('Database not configured or missing problem ID.') };
  }

  try {
    const { error } = await supabase
      .from('dsa_problems')
      .delete()
      .eq('id', problemId);

    if (error) throw error;
    return { error: null };
  } catch (err) {
    console.error('Error deleting DSA problem:', err);
    return { error: err.message || err };
  }
}

/**
 * Quick status updater (e.g. single click toggle between Solved, Needs Revision, Attempted).
 */
export async function quickUpdateDsaStatus(problemId, newStatus) {
  const today = getIndiaTodayDate();
  return updateDsaProblem(problemId, {
    status: newStatus,
    solved_date: newStatus === 'Solved' ? today : null,
  });
}

/**
 * Records a repeated attempt on a problem, incrementing attempts_count and appending to revision_history.
 */
export async function logDsaAttempt(problem, newStatus = null, attemptNote = '') {
  if (!isSupabaseConfigured || !supabase || !problem?.id) {
    return { data: null, error: 'Missing problem ID.' };
  }

  try {
    const today = getIndiaTodayDate();
    const prevHistory = Array.isArray(problem.revision_history) ? problem.revision_history : [];
    const nextAttempts = (Number(problem.attempts_count) || 1) + 1;
    const statusToSet = newStatus || problem.status;

    const entry = {
      date: today,
      attempt: nextAttempts,
      status: statusToSet,
      note: (attemptNote || '').trim(),
    };

    const updates = {
      attempts_count: nextAttempts,
      revision_history: [entry, ...prevHistory].slice(0, 20),
      status: statusToSet,
    };
    if (statusToSet === 'Solved' && !problem.solved_date) {
      updates.solved_date = today;
    }

    return updateDsaProblem(problem.id, updates);
  } catch (err) {
    return { data: null, error: err.message || 'Failed to log attempt.' };
  }
}

/**
 * Computes all DSA metrics from a list of problems.
 * CRITICAL RULE: Only status === 'Solved' counts toward solved counts!
 */
export function getDsaMetrics(problems = [], todayDate = getIndiaTodayDate()) {
  const total = problems.length;
  let solved = 0;
  let needsRevision = 0;
  let attempted = 0;
  let notStarted = 0;
  let dueForRevision = 0;

  const difficulty = { Easy: 0, Medium: 0, Hard: 0 };
  const solvedDifficulty = { Easy: 0, Medium: 0, Hard: 0 };
  const patterns = {};
  const languages = { Java: 0, 'C#': 0, Python: 0, Both: 0, Multiple: 0 };
  const languageSolved = { Java: 0, 'C#': 0, Python: 0, Both: 0, Multiple: 0 };
  const topicMap = {};

  problems.forEach((p) => {
    const isSolved = p.status === 'Solved';
    if (isSolved) {
      solved += 1;
    } else if (p.status === 'Needs Revision') {
      needsRevision += 1;
    } else if (p.status === 'Attempted') {
      attempted += 1;
    } else {
      notStarted += 1;
    }

    if (p.status === 'Needs Revision' || (p.next_revision_date && p.next_revision_date <= todayDate)) {
      dueForRevision += 1;
    }

    if (p.difficulty && difficulty[p.difficulty] !== undefined) {
      difficulty[p.difficulty] += 1;
      if (isSolved) solvedDifficulty[p.difficulty] += 1;
    }

    if (p.pattern) {
      patterns[p.pattern] = (patterns[p.pattern] || 0) + 1;
    }

    if (p.language) {
      languages[p.language] = (languages[p.language] || 0) + 1;
      if (isSolved) {
        languageSolved[p.language] = (languageSolved[p.language] || 0) + 1;
      }
    }

    const topicName = p.topic || 'General';
    if (!topicMap[topicName]) {
      topicMap[topicName] = { topic: topicName, total: 0, solved: 0, attempted: 0, needsRevision: 0 };
    }
    topicMap[topicName].total += 1;
    if (isSolved) topicMap[topicName].solved += 1;
    else if (p.status === 'Attempted') topicMap[topicName].attempted += 1;
    else if (p.status === 'Needs Revision') topicMap[topicName].needsRevision += 1;
  });

  const target50Progress = Math.min(100, Math.round((solved / 50) * 100));
  const stretch70Progress = Math.min(100, Math.round((solved / 70) * 100));

  const topPatterns = Object.entries(patterns)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const topicBreakdown = Object.values(topicMap)
    .map((t) => ({
      ...t,
      percentage: t.total > 0 ? Math.round((t.solved / t.total) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);

  const languageBreakdown = ['Java', 'C#', 'Python', 'Both']
    .map((lang) => ({
      language: lang,
      total: languages[lang] || 0,
      solved: languageSolved[lang] || 0,
      percentage: (languages[lang] || 0) > 0 ? Math.round(((languageSolved[lang] || 0) / languages[lang]) * 100) : 0,
    }))
    .filter((l) => l.total > 0 || ['Java', 'C#', 'Python'].includes(l.language));

  return {
    total,
    solved,
    needsRevision,
    attempted,
    notStarted,
    dueForRevision,
    target50Progress,
    stretch70Progress,
    difficulty,
    solvedDifficulty,
    topPatterns,
    languages,
    languageBreakdown,
    topicBreakdown,
  };
}
