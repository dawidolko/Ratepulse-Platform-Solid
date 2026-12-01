/**
 * Data loading for the browser.
 *
 * The snapshot in /data/ (written by the scheduled jobs) is always loaded
 * first, so every page works without any third-party request. Then the
 * latest NBP and ECB rates are requested directly from the sources; when a
 * source has a newer fixing than the snapshot it is appended, and the page
 * says the rate is live. A failed or slow live request leaves the snapshot.
 */

import { LIVE_ECB, LIVE_NBP_A, LIVE_NBP_C, LIVE_NBP_GOLD, LIVE_TIMEOUT_MS } from '../config.ts';
import type { HistoryFile, WideSnapshot } from './board.ts';

export interface Meta {
  updatedAt: string;
  sources: Record<
    string,
    { first: string; last: string; fetchedAt: string; reference?: string; currencies?: number }
  >;
}

export interface Loaded<T> {
  data: T;
  live: boolean;
  checkedAt: Date | null;
}

export interface BidAskSnapshot {
  source: string;
  no: string;
  last: string;
  tradingDate: string;
  dates: string[];
  bid: Record<string, (number | null)[]>;
  ask: Record<string, (number | null)[]>;
}

const cache = new Map<string, Promise<unknown>>();

function dataUrl(path: string): string {
  return `${import.meta.env.BASE_URL}data/${path}`;
}

function once<T>(key: string, load: () => Promise<T>): Promise<T> {
  if (!cache.has(key)) {
    cache.set(
      key,
      load().catch((error: unknown) => {
        cache.delete(key);
        throw error;
      }),
    );
  }
  return cache.get(key) as Promise<T>;
}

async function getJson<T>(url: string, timeoutMs?: number): Promise<T> {
  const controller = new AbortController();
  const timer = timeoutMs ? window.setTimeout(() => controller.abort(), timeoutMs) : 0;
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} for ${url}`);
    }
    return (await response.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

async function tryLive<T>(url: string): Promise<T | null> {
  try {
    return await getJson<T>(url, LIVE_TIMEOUT_MS);
  } catch {
    return null;
  }
}

export function appendColumn(
  snapshot: WideSnapshot,
  date: string,
  values: Record<string, number>,
  no?: string,
): WideSnapshot {
  if (date <= snapshot.last) {
    return snapshot;
  }
  const rates: Record<string, (number | null)[]> = {};
  for (const [code, series] of Object.entries(snapshot.rates)) {
    rates[code] = [...series, values[code] ?? null];
  }
  return {
    ...snapshot,
    no: no ?? snapshot.no,
    last: date,
    dates: [...snapshot.dates, date],
    rates,
  };
}

interface LiveMidTable {
  no: string;
  effectiveDate: string;
  rates: { code: string; mid: number }[];
}

export function loadMeta(): Promise<Meta> {
  return once('meta', () => getJson<Meta>(dataUrl('meta.json')));
}

export function loadNbpRecent(): Promise<Loaded<WideSnapshot>> {
  return once('nbp-a', async () => {
    const snapshot = await getJson<WideSnapshot>(dataUrl('nbp/a-recent.json'));
    const live = await tryLive<LiveMidTable[]>(LIVE_NBP_A);
    const table = live?.[0];
    if (!table || typeof table.effectiveDate !== 'string' || !Array.isArray(table.rates)) {
      return { data: snapshot, live: false, checkedAt: null };
    }
    const values = Object.fromEntries(table.rates.map((rate) => [rate.code, rate.mid]));
    return {
      data: appendColumn(snapshot, table.effectiveDate, values, table.no),
      live: table.effectiveDate >= snapshot.last,
      checkedAt: new Date(),
    };
  });
}

export function loadNbpWeekly(): Promise<WideSnapshot> {
  return once('nbp-b', () => getJson<WideSnapshot>(dataUrl('nbp/b-recent.json')));
}

interface LiveEcbRow {
  date: string;
  quote: string;
  rate: number;
}

export function loadEcbRecent(): Promise<Loaded<WideSnapshot>> {
  return once('ecb', async () => {
    const snapshot = await getJson<WideSnapshot>(dataUrl('ecb/recent.json'));
    const live = await tryLive<LiveEcbRow[]>(LIVE_ECB);
    const date = Array.isArray(live) ? live[0]?.date : undefined;
    if (!live || typeof date !== 'string') {
      return { data: snapshot, live: false, checkedAt: null };
    }
    const values = Object.fromEntries(live.map((row) => [row.quote, row.rate]));
    return {
      data: appendColumn(snapshot, date, values),
      live: date >= snapshot.last,
      checkedAt: new Date(),
    };
  });
}

interface LiveBidAskTable {
  no: string;
  tradingDate: string;
  effectiveDate: string;
  rates: { code: string; bid: number; ask: number }[];
}

export function loadNbpBidAsk(): Promise<Loaded<BidAskSnapshot>> {
  return once('nbp-c', async () => {
    const snapshot = await getJson<BidAskSnapshot>(dataUrl('nbp/c-recent.json'));
    const table = (await tryLive<LiveBidAskTable[]>(LIVE_NBP_C))?.[0];
    if (!table || typeof table.effectiveDate !== 'string' || !Array.isArray(table.rates)) {
      return { data: snapshot, live: false, checkedAt: null };
    }
    if (table.effectiveDate <= snapshot.last) {
      return { data: snapshot, live: true, checkedAt: new Date() };
    }
    const bid: Record<string, (number | null)[]> = {};
    const ask: Record<string, (number | null)[]> = {};
    for (const code of Object.keys(snapshot.bid)) {
      const rate = table.rates.find((item) => item.code === code);
      bid[code] = [...(snapshot.bid[code] ?? []), rate?.bid ?? null];
      ask[code] = [...(snapshot.ask[code] ?? []), rate?.ask ?? null];
    }
    return {
      data: {
        ...snapshot,
        no: table.no,
        last: table.effectiveDate,
        tradingDate: table.tradingDate,
        dates: [...snapshot.dates, table.effectiveDate],
        bid,
        ask,
      },
      live: true,
      checkedAt: new Date(),
    };
  });
}

interface LiveGold {
  data: string;
  cena: number;
}

export function loadGold(): Promise<Loaded<HistoryFile>> {
  return once('gold', async () => {
    const file = await getJson<HistoryFile>(dataUrl('nbp/gold.json'));
    const live = (await tryLive<LiveGold[]>(LIVE_NBP_GOLD))?.[0];
    if (!live || typeof live.data !== 'string' || typeof live.cena !== 'number') {
      return { data: file, live: false, checkedAt: null };
    }
    if (live.data <= file.last) {
      return { data: file, live: true, checkedAt: new Date() };
    }
    return {
      data: { ...file, last: live.data, points: [...file.points, [live.data, live.cena]] },
      live: true,
      checkedAt: new Date(),
    };
  });
}

export function loadHistory(source: 'nbp' | 'ecb', code: string): Promise<HistoryFile> {
  const path = source === 'nbp' ? `nbp/a/${code}.json` : `ecb/${code}.json`;
  return once(`history-${path}`, () => getJson<HistoryFile>(dataUrl(path)));
}
