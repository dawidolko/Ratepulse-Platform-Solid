/**
 * The trip calculator: one amount converted at today's rate and at the rate
 * of an earlier day, with the difference between the two.
 *
 * "price" is always what one unit of the destination currency costs in the
 * traveller's home currency, as on the rate board.
 */

export type TripMode = 'budget' | 'cost';

export interface TripInput {
  mode: TripMode;
  amount: number;
  priceNow: number;
  priceThen: number;
}

export interface TripResult {
  now: number;
  then: number;
  difference: number;
  percent: number;
}

export function convert(mode: TripMode, amount: number, price: number): number {
  if (price <= 0) {
    return 0;
  }
  return mode === 'budget' ? amount / price : amount * price;
}

export function compareTrip(input: TripInput): TripResult | null {
  if (!(input.amount > 0) || !(input.priceNow > 0) || !(input.priceThen > 0)) {
    return null;
  }
  const now = convert(input.mode, input.amount, input.priceNow);
  const then = convert(input.mode, input.amount, input.priceThen);
  return {
    now,
    then,
    difference: now - then,
    percent: then === 0 ? 0 : ((now - then) / then) * 100,
  };
}

export function parseAmount(raw: string): number {
  const cleaned = raw.replace(/[\s\u00a0\u202f]/g, '').replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(cleaned)) {
    return Number.NaN;
  }
  return Number(cleaned);
}
