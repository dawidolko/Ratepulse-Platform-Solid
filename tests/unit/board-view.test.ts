/**
 * Tests for the order and the length of the rate board: the sort kept in the
 * address, the three steps of a column header, sorting with missing values
 * last and the short view that never hides a watched currency.
 */

import { describe, expect, it } from 'vitest';
import type { BoardRow } from '../../src/lib/board.ts';
import {
  SHORT_BOARD,
  nextSort,
  parseSort,
  shortBoard,
  sortBoard,
  sortKey,
} from '../../src/lib/board-view.ts';

function row(code: string, values: number[]): BoardRow {
  return {
    code,
    series: values.map((value, index) => ({ date: `2026-12-0${index + 1}`, value })),
  } as BoardRow;
}

const rows = [
  row('THB', [1, 3, 2]),
  row('USD', [4, 5, 6]),
  row('EUR', [4, 4.4, 4]),
  row('BRL', []),
];

const order = (raw: string | null) => sortBoard(rows, parseSort(raw), 90).map((item) => item.code);

describe('the sort in the address', () => {
  it('reads what it writes', () => {
    expect(sortKey(parseSort('change-desc'))).toBe('change-desc');
    expect(sortKey(null)).toBe('');
  });

  it('ignores an unknown column or direction', () => {
    expect(parseSort('price-asc')).toBeNull();
    expect(parseSort('change-up')).toBeNull();
    expect(parseSort(null)).toBeNull();
  });
});

describe('nextSort', () => {
  it('goes through both directions and back to the default order', () => {
    const first = nextSort(null, 'change');
    const second = nextSort(first, 'change');
    expect(sortKey(first)).toBe('change-desc');
    expect(sortKey(second)).toBe('change-asc');
    expect(nextSort(second, 'change')).toBeNull();
  });

  it('starts again on another column', () => {
    expect(sortKey(nextSort(parseSort('change-asc'), 'code'))).toBe('code-asc');
  });
});

describe('sortBoard', () => {
  it('starts with the main currencies by default', () => {
    expect(order(null).slice(0, 2)).toEqual(['EUR', 'USD']);
  });

  it('sorts by code both ways', () => {
    expect(order('code-asc')).toEqual(['BRL', 'EUR', 'THB', 'USD']);
    expect(order('code-desc')).toEqual(['USD', 'THB', 'EUR', 'BRL']);
  });

  it('sorts by change and keeps a row without fixings last in both directions', () => {
    expect(order('change-desc')).toEqual(['USD', 'EUR', 'THB', 'BRL']);
    expect(order('change-asc')).toEqual(['THB', 'EUR', 'USD', 'BRL']);
  });

  it('sorts by the place in the window', () => {
    const sorted = order('position-desc');
    expect(sorted.indexOf('USD')).toBeLessThan(sorted.indexOf('THB'));
    expect(sorted.indexOf('THB')).toBeLessThan(sorted.indexOf('EUR'));
  });

  it('does not change the rows it was given', () => {
    order('code-asc');
    expect(rows.map((item) => item.code)).toEqual(['THB', 'USD', 'EUR', 'BRL']);
  });
});

describe('shortBoard', () => {
  it('keeps the first rows and every row that must stay visible', () => {
    const many = Array.from({ length: 20 }, (_, index) => row(`C${index}`, [1, 2]));
    const short = shortBoard(many, new Set(['C18']));
    expect(short).toHaveLength(SHORT_BOARD + 1);
    expect(short.at(-1)?.code).toBe('C18');
  });
});
