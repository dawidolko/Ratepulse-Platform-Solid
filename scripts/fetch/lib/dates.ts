/**
 * Calendar helpers for the data jobs.
 *
 * Dates are plain ISO strings (YYYY-MM-DD) everywhere, so they sort as text
 * and never drift with the time zone of the machine running the job. "Today"
 * is taken in Europe/Warsaw, the zone in which NBP publishes its tables.
 */

const DAY_MS = 86_400_000;

export function todayIn(timeZone = 'Europe/Warsaw', now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function addDays(date: string, days: number): string {
  const time = Date.parse(`${date}T00:00:00Z`) + days * DAY_MS;
  return new Date(time).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

export function isIsoDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export interface DateWindow {
  from: string;
  to: string;
}

export function splitRange(from: string, to: string, maxDays: number): DateWindow[] {
  const windows: DateWindow[] = [];
  let start = from;
  while (start <= to) {
    const candidate = addDays(start, maxDays - 1);
    const end = candidate < to ? candidate : to;
    windows.push({ from: start, to: end });
    start = addDays(end, 1);
  }
  return windows;
}
