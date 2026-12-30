/**
 * Search behind the currency pickers and the rate board: what the reader
 * types is compared with the code, the name and a few extra words (the
 * countries that use the currency), without case and without accents, and the
 * best match comes first. Options that match equally well keep their order.
 */

export interface PickerOption {
  value: string;
  label: string;
  note?: string;
  terms?: string[];
}

export function fold(text: string): string {
  return text
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function startsWord(text: string, query: string): boolean {
  return text.startsWith(query) || text.includes(` ${query}`);
}

export function matchRank(option: PickerOption, query: string): number | null {
  const wanted = fold(query);
  if (!wanted) {
    return 0;
  }
  const label = fold(option.label);
  const note = fold(option.note ?? '');
  const terms = (option.terms ?? []).map(fold);
  if (label === wanted) {
    return 0;
  }
  if (label.startsWith(wanted)) {
    return 1;
  }
  if (note.startsWith(wanted)) {
    return 2;
  }
  if (startsWord(label, wanted) || startsWord(note, wanted)) {
    return 3;
  }
  if (terms.some((term) => startsWord(term, wanted))) {
    return 4;
  }
  if (label.includes(wanted) || note.includes(wanted)) {
    return 5;
  }
  const all = [label, note, ...terms].join(' ');
  return wanted.split(' ').every((word) => startsWord(all, word)) ? 6 : null;
}

export function searchOptions<T extends PickerOption>(options: T[], query: string): T[] {
  return options
    .map((option, index) => ({ option, index, rank: matchRank(option, query) }))
    .filter((item): item is { option: T; index: number; rank: number } => item.rank !== null)
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map((item) => item.option);
}
