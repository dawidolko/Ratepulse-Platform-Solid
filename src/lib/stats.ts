/**
 * Rate context: where today's value sits among the last N calendar days.
 *
 * All functions are pure and take a date array plus an aligned value array
 * (nulls mark days a currency was not quoted), so they work the same for NBP,
 * for ECB cross rates and for gold.
 */

export interface Observation {
  date: string;
  value: number;
}

export function observations(dates: string[], values: (number | null)[]): Observation[] {
  const out: Observation[] = [];
  dates.forEach((date, index) => {
    const value = values[index];
    if (typeof value === 'number' && Number.isFinite(value)) {
      out.push({ date, value });
    }
  });
  return out;
}

export function shiftDate(isoDate: string, days: number): string {
  const time = Date.parse(`${isoDate}T00:00:00Z`) + days * 86_400_000;
  return new Date(time).toISOString().slice(0, 10);
}

export interface Change {
  latest: Observation;
  previous: Observation | null;
  delta: number;
  percent: number;
}

export function latestChange(series: Observation[]): Change | null {
  const latest = series.at(-1);
  if (!latest) {
    return null;
  }
  const previous = series.at(-2) ?? null;
  const delta = previous ? latest.value - previous.value : 0;
  const percent = previous && previous.value !== 0 ? (delta / previous.value) * 100 : 0;
  return { latest, previous, delta, percent };
}

export interface WindowContext {
  days: number;
  count: number;
  min: Observation;
  max: Observation;
  average: number;
  position: number;
  cheaperShare: number;
  changePercent: number;
}

export function windowContext(series: Observation[], days: number): WindowContext | null {
  const latest = series.at(-1);
  if (!latest) {
    return null;
  }
  const since = shiftDate(latest.date, -days);
  const window = series.filter((point) => point.date >= since);
  if (window.length < 2) {
    return null;
  }
  let min = window[0] as Observation;
  let max = window[0] as Observation;
  let sum = 0;
  let higher = 0;
  for (const point of window) {
    if (point.value < min.value) {
      min = point;
    }
    if (point.value > max.value) {
      max = point;
    }
    sum += point.value;
    if (point.value > latest.value) {
      higher += 1;
    }
  }
  const span = max.value - min.value;
  const first = window[0] as Observation;
  return {
    days,
    count: window.length,
    min,
    max,
    average: sum / window.length,
    position: span === 0 ? 0.5 : (latest.value - min.value) / span,
    cheaperShare: higher / (window.length - 1),
    changePercent: first.value === 0 ? 0 : ((latest.value - first.value) / first.value) * 100,
  };
}

export type Standing = 'low' | 'middle' | 'high';

export function standing(context: WindowContext): Standing {
  if (context.position <= 0.2) {
    return 'low';
  }
  return context.position >= 0.8 ? 'high' : 'middle';
}

export function valueOn(series: Observation[], isoDate: string): Observation | null {
  let found: Observation | null = null;
  for (const point of series) {
    if (point.date > isoDate) {
      break;
    }
    found = point;
  }
  return found;
}

export function sliceSince(series: Observation[], isoDate: string): Observation[] {
  return series.filter((point) => point.date >= isoDate);
}

export interface MonthRow {
  month: string;
  values: (number | null)[];
}

export function monthlyTable(seriesList: Observation[][]): MonthRow[] {
  const months = new Map<string, (number | null)[]>();
  seriesList.forEach((series, index) => {
    for (const point of series) {
      const key = point.date.slice(0, 7);
      const row = months.get(key) ?? seriesList.map(() => null);
      row[index] = point.value;
      months.set(key, row);
    }
  });
  return [...months.entries()]
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([month, values]) => ({ month, values }));
}

export function rebase(series: Observation[]): Observation[] {
  const first = series[0];
  if (!first || first.value === 0) {
    return [];
  }
  return series.map((point) => ({
    date: point.date,
    value: ((point.value - first.value) / first.value) * 100,
  }));
}
