/**
 * Series handling for the data jobs: merging new points into a history,
 * cutting the recent window the home page needs, and building the wide
 * table (one date column, one value array per currency) used by the
 * recent-window files.
 */

import { addDays } from './dates.ts';

export type Point = [string, number];

export interface SeriesFile {
  code: string;
  source: string;
  unit: string;
  first: string;
  last: string;
  points: Point[];
}

export function mergePoints(existing: Point[], incoming: Point[]): Point[] {
  const byDate = new Map<string, number>();
  for (const [date, value] of existing) {
    byDate.set(date, value);
  }
  for (const [date, value] of incoming) {
    byDate.set(date, value);
  }
  return [...byDate.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .map(([date, value]) => [date, value]);
}

export function toSeriesFile(
  code: string,
  source: string,
  unit: string,
  points: Point[],
): SeriesFile {
  return {
    code,
    source,
    unit,
    first: points[0]?.[0] ?? '',
    last: points.at(-1)?.[0] ?? '',
    points,
  };
}

export interface WideTable {
  dates: string[];
  rates: Record<string, (number | null)[]>;
}

export function buildWide(series: Record<string, Point[]>, sinceDate: string): WideTable {
  const dateSet = new Set<string>();
  for (const points of Object.values(series)) {
    for (const [date] of points) {
      if (date >= sinceDate) {
        dateSet.add(date);
      }
    }
  }
  const dates = [...dateSet].sort();
  const rates: Record<string, (number | null)[]> = {};
  for (const [code, points] of Object.entries(series)) {
    const lookup = new Map(points);
    rates[code] = dates.map((date) => lookup.get(date) ?? null);
  }
  return { dates, rates };
}

export function recentStart(lastDate: string, days: number): string {
  return addDays(lastDate, -days);
}
