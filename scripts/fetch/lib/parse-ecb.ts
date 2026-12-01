/**
 * Parser for the ECB reference rates served by Frankfurter
 * (api.frankfurter.dev/v2/providers/ecb/rates).
 *
 * The v2 API answers with one row per date and quote, each with the euro as
 * the base. Rows for the euro itself are dropped; everything else is grouped
 * by currency. An unexpected row throws a SourceShapeError.
 */

import { isIsoDate } from './dates.ts';
import type { Point } from './series.ts';
import { SourceShapeError, isCurrencyCode, isFiniteNumber, isRecord } from './shape.ts';

export function parseEcbRows(source: string, body: unknown): Record<string, Point[]> {
  if (!Array.isArray(body)) {
    throw new SourceShapeError(source, 'expected an array of rows');
  }
  const grouped: Record<string, Point[]> = {};
  for (const row of body) {
    if (
      !isRecord(row) ||
      !isIsoDate(row.date) ||
      row.base !== 'EUR' ||
      !isCurrencyCode(row.quote) ||
      !isFiniteNumber(row.rate)
    ) {
      throw new SourceShapeError(source, 'row without date, EUR base, quote or rate');
    }
    if (row.quote === 'EUR') {
      continue;
    }
    (grouped[row.quote] ??= []).push([row.date, row.rate]);
  }
  return grouped;
}
