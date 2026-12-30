/**
 * Tests for the search behind the currency pickers and the rate board: case
 * and accents do not matter, the best match comes first and nothing is
 * invented when no option fits.
 */

import { describe, expect, it } from 'vitest';
import { currencyOption, mainFirst } from '../../src/lib/currencies.ts';
import { fold, matchRank, searchOptions } from '../../src/lib/search.ts';

const options = ['AUD', 'EUR', 'PLN', 'NOK', 'USD', 'QEU'].map((code) =>
  currencyOption('pl', code, code === 'QEU' ? 'Dawne euro' : ''),
);

const codes = (query: string) => searchOptions(options, query).map((option) => option.value);

describe('fold', () => {
  it('drops case, accents and doubled spaces', () => {
    expect(fold('  Złoty   POLSKI ')).toBe('zloty polski');
    expect(fold('Żółć')).toBe('zolc');
  });
});

describe('searchOptions', () => {
  it('returns every option in its own order for an empty query', () => {
    expect(codes('  ')).toEqual(options.map((option) => option.value));
  });

  it('finds a name typed without accents', () => {
    expect(codes('zloty')[0]).toBe('PLN');
  });

  it('puts the exact code before a longer match', () => {
    expect(codes('eur')[0]).toBe('EUR');
  });

  it('puts a name that starts with the query before a later word', () => {
    expect(codes('euro')).toEqual(['EUR', 'QEU']);
  });

  it('keeps the original order between equal matches', () => {
    expect(codes('dolar')).toEqual(['AUD', 'USD']);
  });

  it('finds a currency by the country that uses it', () => {
    expect(codes('norweg')).toEqual(['NOK']);
    expect(codes('stany')).toEqual(['USD']);
  });

  it('accepts words in any order', () => {
    expect(codes('polski zloty')).toEqual(['PLN']);
  });

  it('returns nothing when nothing fits', () => {
    expect(codes('qqq')).toEqual([]);
  });
});

describe('matchRank', () => {
  it('ranks code, name, country and inner matches in that order', () => {
    const option = { value: 'NOK', label: 'NOK', note: 'korona norweska', terms: ['Svalbard'] };
    const ranks = ['nok', 'no', 'korona', 'norweska', 'svalbard', 'rona'].map((query) =>
      matchRank(option, query),
    );
    expect(ranks).toEqual([0, 1, 2, 3, 4, 5]);
    expect(matchRank(option, 'nok svalbard')).toBe(6);
    expect(matchRank(option, 'nok peso')).toBeNull();
  });
});

describe('mainFirst', () => {
  it('splits codes into the main currencies in their order and the rest by code', () => {
    expect(mainFirst(['THB', 'USD', 'BRL', 'EUR'])).toEqual({
      main: ['EUR', 'USD'],
      other: ['BRL', 'THB'],
    });
  });
});
