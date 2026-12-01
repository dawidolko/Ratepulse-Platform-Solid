/**
 * Data job: National Bank of Poland (api.nbp.pl), no key needed.
 *
 *   node scripts/fetch/nbp.ts
 *
 * Writes into data/nbp/:
 * - a/<CODE>.json   full table A history (mid rates, PLN per unit) since 2002
 * - a-recent.json   the last 400 days of table A for every currency
 * - b-recent.json   the last 400 days of table B (weekly, other currencies)
 * - c-recent.json   the last 400 days of table C (bank buy and sell rates)
 * - gold.json       the NBP gold price (PLN per gram) since 2013
 *
 * Table A and gold are extended from the last stored date, so a daily run
 * makes a handful of requests; the first run backfills the full history in
 * 93-day windows, the longest the API allows.
 */

import { addDays, splitRange, todayIn } from './lib/dates.ts';
import { REQUEST_GAP_MS, getJson, pause } from './lib/http.ts';
import { parseBidAskTables, parseGold, parseMidTables } from './lib/parse-nbp.ts';
import type { MidTable } from './lib/parse-nbp.ts';
import { buildWide, mergePoints, recentStart, toSeriesFile } from './lib/series.ts';
import type { Point, SeriesFile } from './lib/series.ts';
import {
  dataPath,
  readJsonFile,
  readSeriesDir,
  updateMeta,
  writeJsonFile,
  writeSeriesFile,
} from './lib/store.ts';

const API = 'https://api.nbp.pl/api';
const TABLE_A_START = '2002-01-02';
const GOLD_START = '2013-01-02';
const MAX_WINDOW_DAYS = 93;
const RECENT_DAYS = 400;

async function fetchWindows<T>(
  label: string,
  from: string,
  to: string,
  build: (from: string, to: string) => string,
  parse: (body: unknown) => T[],
): Promise<T[]> {
  const out: T[] = [];
  const windows = from <= to ? splitRange(from, to, MAX_WINDOW_DAYS) : [];
  for (const [index, window] of windows.entries()) {
    const body = await getJson(build(window.from, window.to), { allowNotFound: true });
    out.push(...parse(body));
    if (windows.length > 3) {
      console.log(`  ${label}: ${index + 1}/${windows.length} (${window.from}..${window.to})`);
    }
    await pause(REQUEST_GAP_MS);
  }
  return out;
}

async function updateTableA(today: string): Promise<{ last: string; no: string; count: number }> {
  const latest = parseMidTables(
    'NBP table A',
    await getJson(`${API}/exchangerates/tables/A/?format=json`),
  );
  const current = latest[0];
  if (!current) {
    throw new Error('NBP table A: the latest table is empty');
  }
  const codes = current.rates.map((rate) => rate.code);
  const names = Object.fromEntries(current.rates.map((rate) => [rate.code, rate.name]));
  const stored = await readSeriesDir('nbp/a');
  const missing = codes.some((code) => !stored[code]);
  const lastStored = missing
    ? null
    : codes.map((code) => stored[code]?.last ?? TABLE_A_START).sort()[0];
  const from = lastStored ? addDays(lastStored, 1) : TABLE_A_START;
  console.log(`NBP table A: ${codes.length} currencies, fetching ${from}..${today}`);

  const tables: MidTable[] = await fetchWindows(
    'table A',
    from,
    today,
    (start, end) => `${API}/exchangerates/tables/A/${start}/${end}/?format=json`,
    (body) => parseMidTables('NBP table A', body),
  );
  const incoming: Record<string, Point[]> = {};
  for (const table of tables) {
    for (const rate of table.rates) {
      if (codes.includes(rate.code)) {
        (incoming[rate.code] ??= []).push([table.effectiveDate, rate.mid]);
      }
    }
  }

  const merged: Record<string, Point[]> = {};
  for (const code of codes) {
    const points = mergePoints(stored[code]?.points ?? [], incoming[code] ?? []);
    merged[code] = points;
    await writeSeriesFile(
      dataPath('nbp', 'a', `${code}.json`),
      toSeriesFile(code, 'nbp-a', 'PLN', points),
    );
  }

  const last = Object.values(merged)
    .map((points) => points.at(-1)?.[0] ?? '')
    .sort()
    .at(-1) as string;
  const wide = buildWide(merged, recentStart(last, RECENT_DAYS));
  await writeJsonFile(dataPath('nbp', 'a-recent.json'), {
    source: 'nbp-a',
    no: current.no,
    last,
    names,
    ...wide,
  });
  return { last, no: current.no, count: codes.length };
}

async function updateTableB(today: string): Promise<{ last: string; no: string; count: number }> {
  const from = recentStart(today, RECENT_DAYS);
  console.log(`NBP table B: fetching ${from}..${today}`);
  const tables = await fetchWindows(
    'table B',
    from,
    today,
    (start, end) => `${API}/exchangerates/tables/B/${start}/${end}/?format=json`,
    (body) => parseMidTables('NBP table B', body),
  );
  const latest = tables.at(-1);
  if (!latest) {
    throw new Error('NBP table B: no tables in the last 400 days');
  }
  const codes = latest.rates.map((rate) => rate.code);
  const series: Record<string, Point[]> = {};
  for (const table of tables) {
    for (const rate of table.rates) {
      if (codes.includes(rate.code)) {
        (series[rate.code] ??= []).push([table.effectiveDate, rate.mid]);
      }
    }
  }
  const names = Object.fromEntries(latest.rates.map((rate) => [rate.code, rate.name]));
  await writeJsonFile(dataPath('nbp', 'b-recent.json'), {
    source: 'nbp-b',
    no: latest.no,
    last: latest.effectiveDate,
    names,
    ...buildWide(series, from),
  });
  return { last: latest.effectiveDate, no: latest.no, count: codes.length };
}

async function updateTableC(today: string): Promise<{ last: string; no: string; count: number }> {
  const from = recentStart(today, RECENT_DAYS);
  console.log(`NBP table C: fetching ${from}..${today}`);
  const tables = await fetchWindows(
    'table C',
    from,
    today,
    (start, end) => `${API}/exchangerates/tables/C/${start}/${end}/?format=json`,
    (body) => parseBidAskTables('NBP table C', body),
  );
  const latest = tables.at(-1);
  if (!latest) {
    throw new Error('NBP table C: no tables in the last 400 days');
  }
  const codes = latest.rates.map((rate) => rate.code);
  const bid: Record<string, Point[]> = {};
  const ask: Record<string, Point[]> = {};
  for (const table of tables) {
    for (const rate of table.rates) {
      if (codes.includes(rate.code)) {
        (bid[rate.code] ??= []).push([table.effectiveDate, rate.bid]);
        (ask[rate.code] ??= []).push([table.effectiveDate, rate.ask]);
      }
    }
  }
  const bidWide = buildWide(bid, from);
  const askWide = buildWide(ask, from);
  await writeJsonFile(dataPath('nbp', 'c-recent.json'), {
    source: 'nbp-c',
    no: latest.no,
    last: latest.effectiveDate,
    tradingDate: latest.tradingDate,
    dates: bidWide.dates,
    bid: bidWide.rates,
    ask: askWide.rates,
  });
  return { last: latest.effectiveDate, no: latest.no, count: codes.length };
}

async function updateGold(today: string): Promise<{ first: string; last: string }> {
  const path = dataPath('nbp', 'gold.json');
  const stored = await readJsonFile<SeriesFile>(path);
  const from = stored?.last ? addDays(stored.last, 1) : GOLD_START;
  console.log(`NBP gold: fetching ${from}..${today}`);
  const prices = await fetchWindows(
    'gold',
    from,
    today,
    (start, end) => `${API}/cenyzlota/${start}/${end}/?format=json`,
    (body) => parseGold('NBP gold', body),
  );
  const points = mergePoints(
    stored?.points ?? [],
    prices.map((price): Point => [price.date, price.price]),
  );
  const file = toSeriesFile('XAU', 'nbp-gold', 'PLN/g', points);
  await writeSeriesFile(path, file);
  return { first: file.first, last: file.last };
}

async function main(): Promise<void> {
  const today = todayIn();
  const fetchedAt = new Date().toISOString();
  const a = await updateTableA(today);
  const b = await updateTableB(today);
  const c = await updateTableC(today);
  const gold = await updateGold(today);
  await updateMeta({
    nbpA: { first: TABLE_A_START, last: a.last, fetchedAt, reference: a.no, currencies: a.count },
    nbpB: {
      first: recentStart(today, RECENT_DAYS),
      last: b.last,
      fetchedAt,
      reference: b.no,
      currencies: b.count,
    },
    nbpC: {
      first: recentStart(today, RECENT_DAYS),
      last: c.last,
      fetchedAt,
      reference: c.no,
      currencies: c.count,
    },
    nbpGold: { first: gold.first, last: gold.last, fetchedAt },
  });
  console.log(`NBP done: table A ${a.no} (${a.last}), B ${b.no}, C ${c.no}, gold to ${gold.last}`);
}

await main();
