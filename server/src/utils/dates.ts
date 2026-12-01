/**
 * Formats a Date in a specific IANA timezone as YYYY-MM-DD.
 * Falls back to UTC if the timezone string is invalid.
 */
export function formatDayInTimezone(date: Date, timeZone = 'UTC'): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);

    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;
    if (year && month && day) {
      return `${year}-${month}-${day}`;
    }
  } catch {
    // invalid timezone fallback
  }
  return date.toISOString().slice(0, 10);
}

/** Shift a YYYY-MM-DD string by `deltaDays` (UTC calendar arithmetic). */
export function addDaysToDayString(dayStr: string, deltaDays: number): string {
  const [y, m, d] = dayStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

/** Monday of the current week in the given day's calendar. */
export function startOfWeekDayString(todayStr: string): string {
  const [y, m, d] = todayStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dow = dt.getUTCDay(); // 0=Sun..6=Sat
  const offset = (dow + 6) % 7; // days since Monday
  return addDaysToDayString(todayStr, -offset);
}

/** Compute current and longest daily streaks from sorted/unsorted active day strings (count > 0). */
export function computeStreaks(
  activeDayStrings: string[],
  todayStr: string
): { currentStreak: number; longestStreak: number } {
  const activeSet = new Set(activeDayStrings);
  if (activeSet.size === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  // Current streak: counts up to today or yesterday
  let currentStreak = 0;
  let cursor = todayStr;
  if (!activeSet.has(cursor)) {
    cursor = addDaysToDayString(todayStr, -1);
  }
  while (activeSet.has(cursor)) {
    currentStreak++;
    cursor = addDaysToDayString(cursor, -1);
  }

  // Longest streak across all recorded days
  const sorted = [...activeSet].sort();
  let longestStreak = 0;
  let run = 0;
  let prevDay: string | null = null;
  for (const day of sorted) {
    if (prevDay && addDaysToDayString(prevDay, 1) === day) {
      run++;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prevDay = day;
  }

  return { currentStreak, longestStreak };
}
