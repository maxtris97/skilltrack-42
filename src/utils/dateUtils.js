/**
 * Shared Date, Streak, Calendar, and Export utilities.
 * Uses Indian Standard Time (Asia/Kolkata) consistently across all modules.
 */

export function getIndiaTodayDate() {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  } catch {
    return new Date().toISOString().split('T')[0];
  }
}

export function getIndiaFutureDate(daysAhead = 0) {
  try {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(d);
  } catch {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    return d.toISOString().split('T')[0];
  }
}

/**
 * Formats a YYYY-MM-DD date string nicely, e.g. "Dec 4, 2026".
 */
export function formatDisplayDate(dateStr, options = { month: 'short', day: 'numeric', year: 'numeric' }) {
  if (!dateStr) return '—';
  try {
    const clean = dateStr.split('T')[0];
    return new Date(`${clean}T00:00:00`).toLocaleDateString('en-US', options);
  } catch {
    return dateStr;
  }
}

/**
 * Adds or subtracts N days from a YYYY-MM-DD string in UTC-safe date arithmetic.
 */
export function shiftDateString(dateStr, deltaDays) {
  const clean = (dateStr || getIndiaTodayDate()).split('T')[0];
  const [y, m, d] = clean.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().split('T')[0];
}

/**
 * Returns start and end YYYY-MM-DD for the current week (Mon..Sun) around referenceDate.
 */
export function getWeekRange(referenceDate = getIndiaTodayDate()) {
  const [y, m, d] = referenceDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const day = dt.getUTCDay(); // 0=Sun..6=Sat
  const diffToMon = day === 0 ? -6 : 1 - day;
  const start = shiftDateString(referenceDate, diffToMon);
  const end = shiftDateString(start, 6);
  return { start, end };
}

/**
 * Returns start and end YYYY-MM-DD for the month of referenceDate.
 */
export function getMonthRange(referenceDate = getIndiaTodayDate()) {
  const [y, m] = referenceDate.split('-').map(Number);
  const start = `${y}-${String(m).padStart(2, '0')}-01`;
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const end = `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  return { start, end, daysInMonth: lastDay, year: y, month: m };
}

/**
 * Computes consecutive active days streak ending today or yesterday.
 * @param {string[]} activeDates - array of YYYY-MM-DD date strings
 * @param {string} todayDate - YYYY-MM-DD
 */
export function computeCurrentStreak(activeDates = [], todayDate = getIndiaTodayDate()) {
  const dateSet = new Set(activeDates.filter(Boolean).map((d) => d.split('T')[0]));
  if (dateSet.size === 0) return 0;

  let cursor = todayDate;
  if (!dateSet.has(cursor)) {
    const yesterday = shiftDateString(todayDate, -1);
    if (!dateSet.has(yesterday)) {
      return 0;
    }
    cursor = yesterday;
  }

  let streak = 0;
  while (dateSet.has(cursor)) {
    streak += 1;
    cursor = shiftDateString(cursor, -1);
  }
  return streak;
}

/**
 * Computes longest historical streak from an array of YYYY-MM-DD dates.
 */
export function computeLongestStreak(activeDates = []) {
  const sorted = Array.from(new Set(activeDates.filter(Boolean).map((d) => d.split('T')[0]))).sort();
  if (sorted.length === 0) return 0;

  let longest = 1;
  let current = 1;
  for (let i = 1; i < sorted.length; i += 1) {
    if (shiftDateString(sorted[i - 1], 1) === sorted[i]) {
      current += 1;
      if (current > longest) longest = current;
    } else {
      current = 1;
    }
  }
  return longest;
}

/**
 * Triggers browser file download for JSON or CSV exports.
 */
export function downloadFile(filename, content, mimeType = 'application/json') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
