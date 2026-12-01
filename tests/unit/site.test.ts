import { LEGACY_PATHS } from '../../src/routes.ts';
import { visiblePages } from '../../src/lib/pages.ts';
/**
 * Tests for the shared site modules: the route table in both languages and
 * the translation files, which must carry the same keys and placeholders.
 */

import { describe, expect, it } from 'vitest';
import en from '../../lang/en.json' with { type: 'json' };
import pl from '../../lang/pl.json' with { type: 'json' };
import { translate } from '../../src/i18n.ts';
import { PATHS, currencyPath, pathFor, resolveRoute } from '../../src/routes.ts';

const placeholders = (text: string) =>
  [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();

describe('translations', () => {
  it('have the same keys in Polish and English', () => {
    expect(Object.keys(pl).sort()).toEqual(Object.keys(en).sort());
  });

  it('use the same placeholders in both languages', () => {
    const plDict = pl as Record<string, string>;
    for (const [key, text] of Object.entries(en as Record<string, string>)) {
      expect(placeholders(plDict[key] ?? ''), key).toEqual(placeholders(text));
    }
  });

  it('fill placeholders and fall back to the key', () => {
    expect(translate('en', 'source.tableA', { no: '1/A' })).toBe('table A no. 1/A');
    expect(translate('pl', 'missing.key')).toBe('missing.key');
  });
});

describe('routes', () => {
  it('resolves every static page in both languages', () => {
    for (const [page, paths] of Object.entries(PATHS)) {
      expect(resolveRoute(paths.pl)).toEqual({ lang: 'pl', page });
      expect(resolveRoute(paths.en)).toEqual({ lang: 'en', page });
    }
  });

  it('resolves currency pages and maps them across languages', () => {
    expect(resolveRoute('/currency/eur/')).toEqual({ lang: 'pl', page: 'currency', code: 'EUR' });
    expect(resolveRoute('/en/currency/usd')).toEqual({ lang: 'en', page: 'currency', code: 'USD' });
    expect(pathFor({ lang: 'pl', page: 'currency', code: 'EUR' }, 'en')).toBe(
      currencyPath('en', 'EUR'),
    );
    expect(pathFor({ lang: 'pl', page: 'gold' }, 'en')).toBe('/en/gold/');
  });

  it('sends unknown addresses to the not-found page', () => {
    expect(resolveRoute('/nope/').page).toBe('notFound');
    expect(resolveRoute('/en/nope/')).toEqual({ lang: 'en', page: 'notFound' });
  });
});

describe('legacy paths and pagination', () => {
  it('maps every old Polish path to an English page', () => {
    for (const target of Object.values(LEGACY_PATHS)) {
      expect(resolveRoute(target).page).not.toBe('notFound');
      expect(target).toMatch(/^\/[a-z-]+\/$/);
    }
  });

  it('shows the first, last and neighbouring pages with gaps', () => {
    expect(visiblePages(1, 3)).toEqual([1, 2, 3]);
    expect(visiblePages(10, 20)).toEqual([1, null, 9, 10, 11, null, 20]);
  });
});
