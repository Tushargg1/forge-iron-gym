/**
 * Compute current streak, longest streak, and 30-day check-in count
 * from an array of YYYY-MM-DD date strings.
 */
function toDateStr(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(dateStr, delta) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return toDateStr(dt);
}

function computeStreaks(dates, todayStr = toDateStr(new Date())) {
  if (!dates || dates.length === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      totalCheckIns: 0,
      last30Days: 0,
      checkedInToday: false,
    };
  }

  const uniqueSorted = Array.from(new Set(dates)).sort();
  const dateSet = new Set(uniqueSorted);
  const checkedInToday = dateSet.has(todayStr);

  // Longest streak
  let longestStreak = 0;
  let run = 0;
  let prev = null;
  for (const d of uniqueSorted) {
    if (prev && addDays(prev, 1) === d) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prev = d;
  }

  // Current streak: counts backwards from today if checked in today,
  // or from yesterday if not yet checked in today.
  let currentStreak = 0;
  let cursor = checkedInToday ? todayStr : addDays(todayStr, -1);
  while (dateSet.has(cursor)) {
    currentStreak += 1;
    cursor = addDays(cursor, -1);
  }

  const thirtyDaysAgo = addDays(todayStr, -29);
  const last30Days = uniqueSorted.filter((d) => d >= thirtyDaysAgo && d <= todayStr).length;

  return {
    currentStreak,
    longestStreak,
    totalCheckIns: uniqueSorted.length,
    last30Days,
    checkedInToday,
  };
}

function getFeeStatus(feeDueDate, todayStr = toDateStr(new Date())) {
  if (!feeDueDate) return { status: 'paid', daysUntilDue: 30 };
  const [ty, tm, td] = todayStr.split('-').map(Number);
  const [dy, dm, dd] = feeDueDate.split('-').map(Number);
  const todayMs = new Date(ty, tm - 1, td).getTime();
  const dueMs = new Date(dy, dm - 1, dd).getTime();
  const daysUntilDue = Math.round((dueMs - todayMs) / (1000 * 60 * 60 * 24));

  if (daysUntilDue < 0) return { status: 'overdue', daysUntilDue };
  if (daysUntilDue <= 7) return { status: 'due_soon', daysUntilDue };
  return { status: 'paid', daysUntilDue };
}

module.exports = {
  toDateStr,
  addDays,
  computeStreaks,
  getFeeStatus,
};
