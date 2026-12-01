/**
 * Translations. Every visible string lives in lang/pl.json and lang/en.json
 * with the same keys; t() looks a key up and fills {placeholders}. A missing
 * key falls back to the key itself, and a unit test keeps both files in step.
 */

import en from '../lang/en.json' with { type: 'json' };
import pl from '../lang/pl.json' with { type: 'json' };
import type { Lang } from './routes.ts';

export type Dictionary = Record<string, string>;

export const DICTIONARIES: Record<Lang, Dictionary> = { pl, en };

export function translate(
  lang: Lang,
  key: string,
  params: Record<string, string | number> = {},
): string {
  const template = DICTIONARIES[lang][key] ?? key;
  return template.replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in params ? String(params[name]) : whole,
  );
}

export function localeFor(lang: Lang): string {
  return lang === 'pl' ? 'pl-PL' : 'en-GB';
}
