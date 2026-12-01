/**
 * Tests for the browser-side logic: rate context, cross rates, the trip
 * calculator, gold conversions, the rate watch and number formatting.
 */

import { describe, expect, it } from 'vitest';
import { buildBoard, crossSeries, ecbPrices } from '../../src/lib/board.ts';
import type { HistoryFile, WideSnapshot } from '../../src/lib/board.ts';
import { formatPercent, formatRate, unitFor } from '../../src/lib/format.ts';
import { GRAMS_PER_TROY_OUNCE, goldInEuro, perUnit } from '../../src/lib/gold.ts';
import {
  latestChange,
  monthlyTable,
  observations,
  rebase,
  standing,
  valueOn,
  windowContext,
} from '../../src/lib/stats.ts';
import { compareTrip, convert, parseAmount } from '../../src/lib/trip.ts';
import { isTriggered, parseWatches } from '../../src/lib/watch.ts';

const series = [
  { date: '2026-09-01', value: 4.2 },
  { date: '2026-10-01', value: 4.3 },
  { date: '2026-11-01', value: 4.5 },
  { date: '2026-11-30', value: 4.4 },
  { date: '2026-12-01', value: 4.25 },
];

describe('stats', () => {
  it('turns aligned arrays into observations, skipping gaps', () => {
    expect(observations(['a', 'b', 'c'], [1, null, 3])).toEqual([
      { date: 'a', value: 1 },
      { date: 'c', value: 3 },
    ]);
  });

  it('computes the change since the previous fixing', () => {
    const change = latestChange(series);
    expect(change?.delta).toBeCloseTo(-0.15);
    expect(change?.percent).toBeCloseTo((-0.15 / 4.4) * 100);
  });

  it('places today in its window', () => {
    const context = windowContext(series, 120);
    expect(context?.min.value).toBe(4.2);
    expect(context?.max.value).toBe(4.5);
    expect(context?.position).toBeCloseTo(0.05 / 0.3);
    expect(context?.cheaperShare).toBeCloseTo(3 / 4);
    expect(standing(context!)).toBe('low');
  });

  it('only counts days inside the window', () => {
    expect(windowContext(series, 30)?.count).toBe(3);
    expect(windowContext([series[0]!], 30)).toBeNull();
  });

  it('finds the value on or before a date', () => {
    expect(valueOn(series, '2026-10-15')?.value).toBe(4.3);
    expect(valueOn(series, '2026-01-01')).toBeNull();
  });

  it('rebases to the change from the first point and builds a monthly table', () => {
    expect(rebase(series).at(-1)?.value).toBeCloseTo((0.05 / 4.2) * 100);
    const rows = monthlyTable([series]);
    expect(rows[0]).toEqual({ month: '2026-12', values: [4.25] });
    expect(rows.find((row) => row.month === '2026-11')?.values).toEqual([4.4]);
  });
});

const ecb: WideSnapshot = {
  source: 'ecb',
  last: '2026-12-01',
  dates: ['2026-11-30', '2026-12-01'],
  rates: { PLN: [4.44, 4.4425], USD: [1.09, 1.0907], HUF: [370, 368.55] },
};

describe('cross rates', () => {
  it('prices a currency in another base through the euro', () => {
    expect(ecbPrices(ecb, 'PLN', 'USD')?.[1]).toBeCloseTo(4.4425 / 1.0907);
    expect(ecbPrices(ecb, 'PLN', 'EUR')?.[1]).toBeCloseTo(4.4425);
    expect(ecbPrices(ecb, 'EUR', 'USD')?.[1]).toBeCloseTo(1 / 1.0907);
    expect(ecbPrices(ecb, 'PLN', 'XXX')).toBeNull();
  });

  it('builds an ECB board for a non-złoty base with the euro included', () => {
    const board = buildBoard('USD', null, ecb);
    expect(board?.source).toBe('ecb');
    expect(board?.rows.map((row) => row.code).sort()).toEqual(['EUR', 'HUF', 'PLN']);
    expect(board?.rows.find((row) => row.code === 'EUR')?.series.at(-1)?.value).toBeCloseTo(1.0907);
  });

  it('builds an NBP board for the złoty', () => {
    const nbp: WideSnapshot = {
      source: 'nbp-a',
      last: '2026-12-01',
      dates: ['2026-12-01'],
      rates: { EUR: [4.4522] },
    };
    expect(buildBoard('PLN', nbp, ecb)?.rows[0]?.series[0]?.value).toBe(4.4522);
    expect(buildBoard('PLN', null, ecb)).toBeNull();
  });

  it('crosses two full histories on shared dates', () => {
    const file = (code: string, points: [string, number][]): HistoryFile => ({
      code,
      source: 'ecb',
      unit: '',
      first: points[0]![0],
      last: points.at(-1)![0],
      points,
    });
    const files = {
      PLN: file('PLN', [
        ['2026-11-30', 4.44],
        ['2026-12-01', 4.4425],
      ]),
      USD: file('USD', [['2026-12-01', 1.0907]]),
    };
    expect(crossSeries('PLN', 'USD', files)).toEqual([
      { date: '2026-12-01', value: 4.4425 / 1.0907 },
    ]);
    expect(crossSeries('PLN', 'EUR', files)).toHaveLength(2);
  });
});

describe('trip calculator', () => {
  it('converts a budget and a price', () => {
    expect(convert('budget', 4452.2, 4.4522)).toBeCloseTo(1000);
    expect(convert('cost', 1000, 4.4522)).toBeCloseTo(4452.2);
    expect(convert('budget', 100, 0)).toBe(0);
  });

  it('compares today with an earlier rate', () => {
    const result = compareTrip({ mode: 'budget', amount: 5000, priceNow: 4.25, priceThen: 4.5 });
    expect(result?.now).toBeCloseTo(5000 / 4.25);
    expect(result?.percent).toBeCloseTo((4.5 / 4.25 - 1) * 100);
    expect(compareTrip({ mode: 'budget', amount: 0, priceNow: 4, priceThen: 4 })).toBeNull();
  });

  it('reads amounts typed the Polish or the English way', () => {
    expect(parseAmount('2 500,50')).toBe(2500.5);
    expect(parseAmount('2500.5')).toBe(2500.5);
    expect(Number.isNaN(parseAmount('abc'))).toBe(true);
    expect(Number.isNaN(parseAmount('-5'))).toBe(true);
  });
});

describe('gold', () => {
  it('converts grams to troy ounces and to euro', () => {
    expect(perUnit(100, 'oz')).toBeCloseTo(100 * GRAMS_PER_TROY_OUNCE);
    expect(
      goldInEuro(
        [
          { date: '2026-12-01', value: 481.66 },
          { date: '2026-12-02', value: 480 },
        ],
        [{ date: '2026-12-01', value: 4.4522 }],
      ),
    ).toEqual([{ date: '2026-12-01', value: 481.66 / 4.4522 }]);
  });
});

describe('rate watch', () => {
  it('fires above or below the level', () => {
    const base = { id: '1', base: 'PLN', code: 'EUR', level: 4.3 };
    expect(isTriggered({ ...base, direction: 'below' }, 4.25)).toBe(true);
    expect(isTriggered({ ...base, direction: 'below' }, 4.35)).toBe(false);
    expect(isTriggered({ ...base, direction: 'above' }, 4.3)).toBe(true);
  });

  it('ignores broken storage', () => {
    expect(parseWatches('not json')).toEqual([]);
    expect(parseWatches('[{"id":"x"}]')).toEqual([]);
    expect(
      parseWatches('[{"id":"1","base":"PLN","code":"EUR","direction":"above","level":4.5}]'),
    ).toHaveLength(1);
  });
});

describe('formatting', () => {
  it('quotes small currencies per 100 or 10 000 units', () => {
    expect(unitFor(4.45)).toBe(1);
    expect(unitFor(0.012084)).toBe(100);
    expect(unitFor(0.000245)).toBe(10_000);
  });

  it('formats rates and changes for each language', () => {
    expect(formatRate('pl', 4.4522)).toBe('4,4522');
    expect(formatRate('en', 4.4522)).toBe('4.4522');
    expect(formatPercent('en', -0.5)).toBe('−0.50%');
    expect(formatPercent('pl', 1.234)).toBe('+1,23%');
  });
});
