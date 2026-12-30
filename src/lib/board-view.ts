/**
 * How the rate board is ordered and how much of it is shown. The default
 * order starts with the currencies people look for most; the board can also be
 * sorted by code, by the change since the previous fixing or by where the rate
 * sits in the chosen window. The short view keeps the first rows and any row
 * that must not be missed (a watched currency that crossed its level).
 */

import { sortRows } from './board.ts';
import type { BoardRow } from './board.ts';
import { MAIN_CODES } from './currencies.ts';
import { latestChange, windowContext } from './stats.ts';

export type SortColumn = 'code' | 'change' | 'position';
export type SortDirection = 'asc' | 'desc';

export interface BoardSort {
  column: SortColumn;
  direction: SortDirection;
}

export const FIRST_DIRECTION: Record<SortColumn, SortDirection> = {
  code: 'asc',
  change: 'desc',
  position: 'desc',
};

export const SHORT_BOARD = 12;

export function parseSort(raw: string | null): BoardSort | null {
  const match = raw?.match(/^(code|change|position)-(asc|desc)$/);
  return match ? { column: match[1] as SortColumn, direction: match[2] as SortDirection } : null;
}

export function sortKey(sort: BoardSort | null): string {
  return sort ? `${sort.column}-${sort.direction}` : '';
}

export function nextSort(current: BoardSort | null, column: SortColumn): BoardSort | null {
  const first = FIRST_DIRECTION[column];
  if (current?.column !== column) {
    return { column, direction: first };
  }
  return current.direction === first
    ? { column, direction: first === 'asc' ? 'desc' : 'asc' }
    : null;
}

function valueOf(row: BoardRow, column: SortColumn, days: number): number | null {
  return column === 'change'
    ? (latestChange(row.series)?.percent ?? null)
    : (windowContext(row.series, days)?.position ?? null);
}

export function sortBoard(rows: BoardRow[], sort: BoardSort | null, days: number): BoardRow[] {
  const base = sortRows(rows, MAIN_CODES);
  if (!sort) {
    return base;
  }
  const sign = sort.direction === 'asc' ? 1 : -1;
  if (sort.column === 'code') {
    return base.sort((a, b) => sign * a.code.localeCompare(b.code));
  }
  const values = new Map(base.map((row) => [row.code, valueOf(row, sort.column, days)]));
  return base.sort((a, b) => {
    const left = values.get(a.code) ?? null;
    const right = values.get(b.code) ?? null;
    if (left === null || right === null) {
      return Number(left === null) - Number(right === null);
    }
    return sign * (left - right);
  });
}

export function shortBoard(rows: BoardRow[], keep: Set<string>): BoardRow[] {
  return rows.filter((row, index) => index < SHORT_BOARD || keep.has(row.code));
}
