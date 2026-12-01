/**
 * Gold conversions. NBP publishes the price of one gram of gold of 1000
 * fineness in złoty; the troy ounce and the euro prices are derived here, the
 * euro one with the NBP euro mid rate of the same day.
 */

import type { Observation } from './stats.ts';

export const GRAMS_PER_TROY_OUNCE = 31.1034768;

export type GoldUnit = 'g' | 'oz';

export function perUnit(pricePerGram: number, unit: GoldUnit): number {
  return unit === 'g' ? pricePerGram : pricePerGram * GRAMS_PER_TROY_OUNCE;
}

export function goldInEuro(goldPln: Observation[], eurPln: Observation[]): Observation[] {
  const euro = new Map(eurPln.map((point) => [point.date, point.value]));
  const out: Observation[] = [];
  for (const point of goldPln) {
    const rate = euro.get(point.date);
    if (rate) {
      out.push({ date: point.date, value: point.value / rate });
    }
  }
  return out;
}

export function scaleSeries(series: Observation[], unit: GoldUnit): Observation[] {
  return unit === 'g'
    ? series
    : series.map((point) => ({ date: point.date, value: perUnit(point.value, unit) }));
}
