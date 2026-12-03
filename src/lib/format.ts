/**
 * Number, date and currency formatting for both languages.
 *
 * Rates are shown with four decimals. A currency worth less than a tenth of
 * the base is quoted per 100 or per 10 000 units (100 HUF, 10 000 IDR), the
 * way NBP and exchange offices print them, so no rate turns into a string of
 * zeros. Negative numbers use a real minus sign.
 */

import { localeFor } from '../i18n.ts';
import type { Lang } from '../routes.ts';

export function unitFor(value: number): number {
  if (value >= 0.1) {
    return 1;
  }
  return value >= 0.001 ? 100 : 10_000;
}

export function formatNumber(lang: Lang, value: number, digits = 2): string {
  return new Intl.NumberFormat(localeFor(lang), {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
    .format(value)
    .replace('-', '−');
}

export function formatRate(lang: Lang, value: number): string {
  return formatNumber(lang, value, value >= 1000 ? 2 : 4);
}

export function formatPercent(lang: Lang, value: number, digits = 2): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${formatNumber(lang, value, digits)}%`;
}

export function formatMoney(lang: Lang, value: number, code: string): string {
  try {
    return new Intl.NumberFormat(localeFor(lang), {
      style: 'currency',
      currency: code,
      currencyDisplay: 'code',
      maximumFractionDigits: 2,
      minimumFractionDigits: 2,
    })
      .format(value)
      .replace('-', '−');
  } catch {
    return `${formatNumber(lang, value)}\u00a0${code}`;
  }
}

export function formatDate(lang: Lang, isoDate: string, style: 'long' | 'short' = 'long'): string {
  if (!isoDate) {
    return '';
  }
  const date = new Date(`${isoDate}T12:00:00Z`);
  return new Intl.DateTimeFormat(localeFor(lang), {
    day: 'numeric',
    month: style === 'long' ? 'long' : 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatTime(lang: Lang, date: Date): string {
  return new Intl.DateTimeFormat(localeFor(lang), {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatMonth(lang: Lang, isoDate: string): string {
  return new Intl.DateTimeFormat(localeFor(lang), {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${isoDate.slice(0, 7)}-15T12:00:00Z`));
}
