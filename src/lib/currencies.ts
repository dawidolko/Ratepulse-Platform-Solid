/**
 * Currency names and travel destinations.
 *
 * Names come from the browser's own Intl.DisplayNames in the page language,
 * so no list of names has to be maintained; the source's own name is the
 * fallback. Destinations map a country to the currency a traveller needs, and
 * give the pickers their extra search words: "Norwegia" finds the krone.
 */

import { localeFor } from '../i18n.ts';
import type { Lang } from '../routes.ts';
import type { PickerOption } from './search.ts';

export const MAIN_CODES = [
  'EUR',
  'USD',
  'CHF',
  'GBP',
  'PLN',
  'CZK',
  'NOK',
  'SEK',
  'DKK',
  'HUF',
  'JPY',
];

const displayNames = new Map<Lang, Intl.DisplayNames | null>();

function namesFor(lang: Lang): Intl.DisplayNames | null {
  if (!displayNames.has(lang)) {
    try {
      displayNames.set(lang, new Intl.DisplayNames([localeFor(lang)], { type: 'currency' }));
    } catch {
      displayNames.set(lang, null);
    }
  }
  return displayNames.get(lang) ?? null;
}

export function currencyName(lang: Lang, code: string, fallback = ''): string {
  const name = namesFor(lang)?.of(code);
  return name && name !== code ? name : fallback || code;
}

export interface Destination {
  key: string;
  currency: string;
}

export const DESTINATIONS: Destination[] = [
  { key: 'HR', currency: 'EUR' },
  { key: 'IT', currency: 'EUR' },
  { key: 'ES', currency: 'EUR' },
  { key: 'CZ', currency: 'CZK' },
  { key: 'HU', currency: 'HUF' },
  { key: 'GB', currency: 'GBP' },
  { key: 'US', currency: 'USD' },
  { key: 'CH', currency: 'CHF' },
  { key: 'NO', currency: 'NOK' },
  { key: 'SE', currency: 'SEK' },
  { key: 'DK', currency: 'DKK' },
  { key: 'RO', currency: 'RON' },
  { key: 'TR', currency: 'TRY' },
  { key: 'IS', currency: 'ISK' },
  { key: 'TH', currency: 'THB' },
  { key: 'JP', currency: 'JPY' },
  { key: 'CA', currency: 'CAD' },
  { key: 'AU', currency: 'AUD' },
  { key: 'MX', currency: 'MXN' },
  { key: 'ZA', currency: 'ZAR' },
];

const regionNames = new Map<Lang, Intl.DisplayNames | null>();

export function countryName(lang: Lang, region: string): string {
  if (!regionNames.has(lang)) {
    try {
      regionNames.set(lang, new Intl.DisplayNames([localeFor(lang)], { type: 'region' }));
    } catch {
      regionNames.set(lang, null);
    }
  }
  return regionNames.get(lang)?.of(region) ?? region;
}

export interface OptionGroup {
  label: string;
  options: PickerOption[];
}

export function currencyOption(lang: Lang, code: string, fallback = ''): PickerOption {
  return {
    value: code,
    label: code,
    note: currencyName(lang, code, fallback),
    terms: DESTINATIONS.filter((item) => item.currency === code).map((item) =>
      countryName(lang, item.key),
    ),
  };
}

export function mainFirst(codes: string[]): { main: string[]; other: string[] } {
  return {
    main: MAIN_CODES.filter((code) => codes.includes(code)),
    other: codes.filter((code) => !MAIN_CODES.includes(code)).sort(),
  };
}
