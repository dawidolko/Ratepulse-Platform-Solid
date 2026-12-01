/**
 * The rate board: what one unit of each currency costs in the chosen base.
 *
 * With the złoty as the base the board is NBP table A (PLN per unit). With
 * any other base it is built from the ECB reference rates, which are quoted
 * as units per euro: the price of X in base B is rate(B) / rate(X), with the
 * euro itself priced at rate(B). These are cross rates computed here, and the
 * interface says so.
 */

import type { Observation } from './stats.ts';
import { observations } from './stats.ts';

export interface WideSnapshot {
  source: string;
  last: string;
  no?: string;
  names?: Record<string, string>;
  dates: string[];
  rates: Record<string, (number | null)[]>;
}

export type BoardSource = 'nbp' | 'ecb';

export interface BoardRow {
  code: string;
  name: string;
  series: Observation[];
}

export interface Board {
  base: string;
  source: BoardSource;
  rows: BoardRow[];
}

export const NBP_BASE = 'PLN';

export function baseOptions(ecb: WideSnapshot | null): string[] {
  const codes = new Set<string>([NBP_BASE, 'EUR']);
  for (const code of Object.keys(ecb?.rates ?? {})) {
    codes.add(code);
  }
  return [NBP_BASE, ...[...codes].filter((code) => code !== NBP_BASE).sort()];
}

export function ecbPrices(ecb: WideSnapshot, base: string, code: string): (number | null)[] | null {
  const baseRates = base === 'EUR' ? null : ecb.rates[base];
  const codeRates = code === 'EUR' ? null : ecb.rates[code];
  if ((base !== 'EUR' && !baseRates) || (code !== 'EUR' && !codeRates)) {
    return null;
  }
  return ecb.dates.map((_, index) => {
    const perEuroBase = baseRates ? baseRates[index] : 1;
    const perEuroCode = codeRates ? codeRates[index] : 1;
    if (typeof perEuroBase !== 'number' || typeof perEuroCode !== 'number' || perEuroCode === 0) {
      return null;
    }
    return perEuroBase / perEuroCode;
  });
}

export function buildBoard(
  base: string,
  nbp: WideSnapshot | null,
  ecb: WideSnapshot | null,
): Board | null {
  if (base === NBP_BASE) {
    if (!nbp) {
      return null;
    }
    const rows = Object.entries(nbp.rates).map(([code, values]) => ({
      code,
      name: nbp.names?.[code] ?? code,
      series: observations(nbp.dates, values),
    }));
    return { base, source: 'nbp', rows };
  }
  if (!ecb) {
    return null;
  }
  const codes = ['EUR', ...Object.keys(ecb.rates)].filter((code) => code !== base);
  const rows: BoardRow[] = [];
  for (const code of codes) {
    const prices = ecbPrices(ecb, base, code);
    if (prices) {
      rows.push({ code, name: code, series: observations(ecb.dates, prices) });
    }
  }
  return { base, source: 'ecb', rows };
}

export const LEAD_ORDER = ['EUR', 'USD', 'GBP', 'CHF', 'PLN'];

export function leadCode(base: string): string {
  return LEAD_ORDER.find((code) => code !== base) ?? 'USD';
}

export function sortRows(rows: BoardRow[], pinned: string[]): BoardRow[] {
  const rank = (code: string): number => {
    const index = pinned.indexOf(code);
    return index === -1 ? pinned.length : index;
  };
  return [...rows].sort((a, b) => rank(a.code) - rank(b.code) || a.code.localeCompare(b.code));
}

export interface HistoryFile {
  code: string;
  source: string;
  unit: string;
  first: string;
  last: string;
  points: [string, number][];
}

export function fileToSeries(file: HistoryFile): Observation[] {
  return file.points.map(([date, value]) => ({ date, value }));
}

export function crossSeries(
  base: string,
  code: string,
  files: Record<string, HistoryFile | undefined>,
): Observation[] {
  const perEuroBase = base === 'EUR' ? null : files[base];
  const perEuroCode = code === 'EUR' ? null : files[code];
  if (!perEuroBase && !perEuroCode) {
    return [];
  }
  const baseMap = perEuroBase ? new Map(perEuroBase.points) : null;
  const dates = (perEuroCode ?? perEuroBase)?.points.map(([date]) => date) ?? [];
  const codeMap = perEuroCode ? new Map(perEuroCode.points) : null;
  const out: Observation[] = [];
  for (const date of dates) {
    const b = baseMap ? baseMap.get(date) : 1;
    const c = codeMap ? codeMap.get(date) : 1;
    if (typeof b === 'number' && typeof c === 'number' && c !== 0) {
      out.push({ date, value: b / c });
    }
  }
  return out;
}
