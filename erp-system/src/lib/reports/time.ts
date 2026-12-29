/**
 * Calendar helpers in a given IANA time zone, so "today" and "this month"
 * follow the business's clock rather than the server's.
 * Keys are plain strings: "2026-12-29" (day) and "2026-12" (month).
 */

/** The business time zone from APP_TIMEZONE, falling back to UTC if unset or invalid. */
export function businessTimeZone(value = process.env.APP_TIMEZONE) {
  if (!value) return "UTC";
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return value;
  } catch {
    return "UTC";
  }
}

export function dayKey(date: Date, timeZone: string) {
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

export const monthKey = (date: Date, timeZone: string) => dayKey(date, timeZone).slice(0, 7);

const pad = (n: number) => String(n).padStart(2, "0");

/** The last `n` day keys ending today (oldest first). Pure calendar arithmetic. */
export function lastDays(now: Date, n: number, timeZone: string) {
  const [y, m, d] = dayKey(now, timeZone).split("-").map(Number);
  return Array.from({ length: n }, (_, i) => {
    const day = new Date(Date.UTC(y, m - 1, d - (n - 1 - i)));
    return `${day.getUTCFullYear()}-${pad(day.getUTCMonth() + 1)}-${pad(day.getUTCDate())}`;
  });
}

/** The last `n` month keys ending this month (oldest first). */
export function lastMonths(now: Date, n: number, timeZone: string) {
  const [y, m] = monthKey(now, timeZone).split("-").map(Number);
  return Array.from({ length: n }, (_, i) => {
    const month = new Date(Date.UTC(y, m - 1 - (n - 1 - i), 1));
    return `${month.getUTCFullYear()}-${pad(month.getUTCMonth() + 1)}`;
  });
}

/** Percentage change from `previous` to `current`; null when there is no base to compare. */
export function percentChange(current: number, previous: number) {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}
