/**
 * Parsers for the NBP Web API (api.nbp.pl).
 *
 * Tables A and B carry a mid rate per currency, table C a bid and an ask, and
 * the gold endpoint a price in złoty per gram of 1000 fineness. Each parser
 * validates the response and returns plain records; anything unexpected
 * throws a SourceShapeError so the job stops before it writes.
 */

import { isIsoDate } from './dates.ts';
import { SourceShapeError, isCurrencyCode, isFiniteNumber, isRecord } from './shape.ts';

export interface MidTable {
  no: string;
  effectiveDate: string;
  rates: { code: string; name: string; mid: number }[];
}

export interface BidAskTable {
  no: string;
  tradingDate: string;
  effectiveDate: string;
  rates: { code: string; name: string; bid: number; ask: number }[];
}

export interface GoldPrice {
  date: string;
  price: number;
}

function tableHeader(source: string, entry: unknown): Record<string, unknown> {
  if (!isRecord(entry)) {
    throw new SourceShapeError(source, 'table is not an object');
  }
  if (
    typeof entry.no !== 'string' ||
    !isIsoDate(entry.effectiveDate) ||
    !Array.isArray(entry.rates)
  ) {
    throw new SourceShapeError(source, 'table no, effectiveDate or rates missing');
  }
  return entry;
}

function rateName(rate: Record<string, unknown>): string {
  if (typeof rate.currency === 'string') {
    return rate.currency;
  }
  return typeof rate.country === 'string' ? rate.country : '';
}

export function parseMidTables(source: string, body: unknown): MidTable[] {
  if (body === null) {
    return [];
  }
  if (!Array.isArray(body)) {
    throw new SourceShapeError(source, 'expected an array of tables');
  }
  return body.map((entry) => {
    const table = tableHeader(source, entry);
    const rates = (table.rates as unknown[]).map((rate) => {
      if (!isRecord(rate) || !isCurrencyCode(rate.code) || !isFiniteNumber(rate.mid)) {
        throw new SourceShapeError(source, 'rate without code or mid');
      }
      return { code: rate.code, name: rateName(rate), mid: rate.mid };
    });
    return { no: table.no as string, effectiveDate: table.effectiveDate as string, rates };
  });
}

export function parseBidAskTables(source: string, body: unknown): BidAskTable[] {
  if (body === null) {
    return [];
  }
  if (!Array.isArray(body)) {
    throw new SourceShapeError(source, 'expected an array of tables');
  }
  return body.map((entry) => {
    const table = tableHeader(source, entry);
    if (!isIsoDate(table.tradingDate)) {
      throw new SourceShapeError(source, 'tradingDate missing');
    }
    const rates = (table.rates as unknown[]).map((rate) => {
      if (
        !isRecord(rate) ||
        !isCurrencyCode(rate.code) ||
        !isFiniteNumber(rate.bid) ||
        !isFiniteNumber(rate.ask)
      ) {
        throw new SourceShapeError(source, 'rate without code, bid or ask');
      }
      return { code: rate.code, name: rateName(rate), bid: rate.bid, ask: rate.ask };
    });
    return {
      no: table.no as string,
      tradingDate: table.tradingDate as string,
      effectiveDate: table.effectiveDate as string,
      rates,
    };
  });
}

export function parseGold(source: string, body: unknown): GoldPrice[] {
  if (body === null) {
    return [];
  }
  if (!Array.isArray(body)) {
    throw new SourceShapeError(source, 'expected an array of prices');
  }
  return body.map((entry) => {
    if (!isRecord(entry) || !isIsoDate(entry.data) || !isFiniteNumber(entry.cena)) {
      throw new SourceShapeError(source, 'price without data or cena');
    }
    return { date: entry.data, price: entry.cena };
  });
}
