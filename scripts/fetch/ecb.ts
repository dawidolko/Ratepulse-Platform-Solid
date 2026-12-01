/**
 * Data job: ECB euro reference rates through Frankfurter
 * (api.frankfurter.dev, open source, no key needed).
 *
 *   node scripts/fetch/ecb.ts
 *
 * Writes into data/ecb/:
 * - <CODE>.json    full history since 1999 (units of CODE per 1 EUR)
 * - recent.json    the last 400 days for every currency
 *
 * Only currencies the ECB still quotes are kept. Histories are extended from
 * the last stored date; the first run backfills five years per request.
 */

import { addDays, splitRange, todayIn } from './lib/dates.ts';
import { REQUEST_GAP_MS, getJson, pause } from './lib/http.ts';
import { parseEcbRows } from './lib/parse-ecb.ts';
import { buildWide, mergePoints, recentStart, toSeriesFile } from './lib/series.ts';
import type { Point } from './lib/series.ts';
import {
  dataPath,
  readSeriesDir,
  updateMeta,
  writeJsonFile,
  writeSeriesFile,
} from './lib/store.ts';

const API = 'https://api.frankfurter.dev/v2/providers/ecb/rates';
const ECB_START = '1999-01-04';
const RECENT_DAYS = 400;
const SOURCE = 'ECB via Frankfurter';
const WINDOW_DAYS = 1827;

async function main(): Promise<void> {
  const today = todayIn();
  const latest = parseEcbRows(SOURCE, await getJson(`${API}?base=EUR`));
  const codes = Object.keys(latest).sort();
  if (codes.length < 10) {
    throw new Error(`${SOURCE}: only ${codes.length} currencies in the latest rates`);
  }
  const existing = await readSeriesDir('ecb');
  const missing = codes.some((code) => !existing[code]);
  const lastStored = missing
    ? null
    : codes.map((code) => existing[code]?.last ?? ECB_START).sort()[0];
  const from = lastStored ? addDays(lastStored, 1) : ECB_START;
  console.log(`ECB: ${codes.length} currencies, fetching ${from}..${today}`);

  const incoming: Record<string, Point[]> = {};
  const windows = from <= today ? splitRange(from, today, WINDOW_DAYS) : [];
  for (const [index, window] of windows.entries()) {
    const rows = parseEcbRows(
      SOURCE,
      await getJson(`${API}?base=EUR&from=${window.from}&to=${window.to}`),
    );
    for (const code of codes) {
      incoming[code] = [...(incoming[code] ?? []), ...(rows[code] ?? [])];
    }
    if (windows.length > 3) {
      console.log(`  ECB: ${index + 1}/${windows.length} (${window.from}..${window.to})`);
    }
    await pause(REQUEST_GAP_MS);
  }

  const merged: Record<string, Point[]> = {};
  for (const code of codes) {
    const points = mergePoints(existing[code]?.points ?? [], incoming[code] ?? []);
    merged[code] = points;
    await writeSeriesFile(
      dataPath('ecb', `${code}.json`),
      toSeriesFile(code, 'ecb', `${code}/EUR`, points),
    );
  }
  const last = Object.values(merged)
    .map((points) => points.at(-1)?.[0] ?? '')
    .sort()
    .at(-1) as string;
  await writeJsonFile(dataPath('ecb', 'recent.json'), {
    source: 'ecb',
    last,
    ...buildWide(merged, recentStart(last, RECENT_DAYS)),
  });
  await updateMeta({
    ecb: { first: ECB_START, last, fetchedAt: new Date().toISOString(), currencies: codes.length },
  });
  console.log(`ECB done: ${codes.length} currencies to ${last}`);
}

await main();
