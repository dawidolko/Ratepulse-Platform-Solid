/**
 * Tests for the data jobs: the source parsers against response samples
 * shaped like the real NBP and Frankfurter answers (taken on 2026-12-01),
 * the shape guards that stop a job when a source changes its format, and
 * the series helpers (merging, date windows, one-point-per-line files).
 */

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { addDays, splitRange, todayIn } from '../../scripts/fetch/lib/dates.ts';
import { parseEcbRows } from '../../scripts/fetch/lib/parse-ecb.ts';
import { parseBidAskTables, parseGold, parseMidTables } from '../../scripts/fetch/lib/parse-nbp.ts';
import { buildWide, mergePoints, toSeriesFile } from '../../scripts/fetch/lib/series.ts';
import { SourceShapeError } from '../../scripts/fetch/lib/shape.ts';
import { formatSeries } from '../../scripts/fetch/lib/store.ts';

const fixture = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(`../fixtures/${name}`, import.meta.url), 'utf8'));

describe('NBP parsers', () => {
  it('reads table A mid rates', () => {
    const [table] = parseMidTables('A', fixture('nbp-table-a.json'));
    expect(table?.no).toBe('233/A/NBP/2026');
    expect(table?.rates.find((rate) => rate.code === 'EUR')?.mid).toBe(4.4522);
  });

  it('reads table C bid and ask', () => {
    const [table] = parseBidAskTables('C', fixture('nbp-table-c.json'));
    expect(table?.tradingDate).toBe('2026-11-30');
    expect(table?.rates[0]).toMatchObject({ code: 'USD', bid: 4.0643, ask: 4.1465 });
  });

  it('reads gold prices', () => {
    expect(parseGold('gold', fixture('nbp-gold.json')).at(-1)).toEqual({
      date: '2026-12-01',
      price: 481.66,
    });
  });

  it('treats a 404 (null body) as no data', () => {
    expect(parseMidTables('A', null)).toEqual([]);
    expect(parseGold('gold', null)).toEqual([]);
  });

  it('fails loudly when the shape changes', () => {
    expect(() => parseMidTables('A', { tables: [] })).toThrow(SourceShapeError);
    expect(() =>
      parseMidTables('A', [
        { no: '1', effectiveDate: '2026-12-01', rates: [{ code: 'EUR', rate: 4 }] },
      ]),
    ).toThrow(SourceShapeError);
    expect(() => parseGold('gold', [{ date: '2026-12-01', price: 4 }])).toThrow(SourceShapeError);
  });
});

describe('ECB parser', () => {
  it('groups rows by currency and drops the euro itself', () => {
    const grouped = parseEcbRows('ECB', fixture('frankfurter-ecb.json'));
    expect(Object.keys(grouped).sort()).toEqual(['PLN', 'USD']);
    expect(grouped.USD).toEqual([
      ['2026-12-01', 1.0907],
      ['2026-11-30', 1.0881],
    ]);
  });

  it('rejects rows with another base', () => {
    expect(() =>
      parseEcbRows('ECB', [{ date: '2026-12-01', base: 'USD', quote: 'PLN', rate: 4 }]),
    ).toThrow(SourceShapeError);
  });
});

describe('dates', () => {
  it('splits a range into windows of at most N days', () => {
    const windows = splitRange('2026-01-01', '2026-04-10', 93);
    expect(windows[0]).toEqual({ from: '2026-01-01', to: '2026-04-03' });
    expect(windows.at(-1)?.to).toBe('2026-04-10');
    expect(splitRange('2026-02-01', '2026-01-01', 93)).toEqual([]);
  });

  it('adds days across months and gives today in Warsaw', () => {
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
    expect(todayIn('Europe/Warsaw', new Date('2026-12-01T23:30:00Z'))).toBe('2026-12-02');
  });
});

describe('series', () => {
  it('merges new points over old ones, sorted, without duplicates', () => {
    const merged = mergePoints(
      [
        ['2026-11-28', 1],
        ['2026-11-30', 2],
      ],
      [
        ['2026-11-30', 3],
        ['2026-11-29', 4],
      ],
    );
    expect(merged).toEqual([
      ['2026-11-28', 1],
      ['2026-11-29', 4],
      ['2026-11-30', 3],
    ]);
  });

  it('builds a wide table with nulls for missing days', () => {
    const wide = buildWide(
      {
        A: [
          ['2026-11-30', 1],
          ['2026-12-01', 2],
        ],
        B: [['2026-12-01', 5]],
      },
      '2026-11-30',
    );
    expect(wide.dates).toEqual(['2026-11-30', '2026-12-01']);
    expect(wide.rates.B).toEqual([null, 5]);
  });

  it('writes one point per line and stays valid JSON', () => {
    const text = formatSeries(
      toSeriesFile('EUR', 'nbp-a', 'PLN', [
        ['2026-11-30', 4.45],
        ['2026-12-01', 4.4522],
      ]),
    );
    expect(text.split('\n')).toContain('["2026-12-01",4.4522]');
    expect(JSON.parse(text)).toMatchObject({
      code: 'EUR',
      first: '2026-11-30',
      last: '2026-12-01',
    });
  });
});
