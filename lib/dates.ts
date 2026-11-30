/**
 * Local-calendar date helpers. Everything here uses the device's timezone,
 * never UTC — "today" must mean the user's today, not the server's.
 */

export interface DayCell {
  /** "YYYY-MM-DD" in local time — the single matching key for ranges, counts and chart dots */
  key: string;
  date: Date;
  /** Day of month, for axis labels */
  day: number;
}

const pad = (n: number) => String(n).padStart(2, "0");

export function localDayKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "YYYY-MM-DD" → local midnight. (new Date("YYYY-MM-DD") parses as UTC, which shifts the day.) */
export function parseDayKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function startOfLocalDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}

export function endOfLocalDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
}

/** The last `n` days ending with (and including) `end`: n=7 → today-6 … today */
export function lastNDays(n: number, end: Date = new Date()): DayCell[] {
  return Array.from({ length: n }, (_, i) => {
    const date = new Date(end.getFullYear(), end.getMonth(), end.getDate() - (n - 1 - i));
    return { key: localDayKey(date), date, day: date.getDate() };
  });
}

/** Exact instant bounds of a day window, for the API query */
export function windowBounds(days: DayCell[]): { from: string; to: string } {
  return {
    from: startOfLocalDay(days[0].date).toISOString(),
    to: endOfLocalDay(days[days.length - 1].date).toISOString(),
  };
}
