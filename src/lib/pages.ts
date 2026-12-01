/**
 * Page numbers for the pager: the first, the last and the current page with
 * its neighbours, with a null where numbers are skipped.
 */

export function visiblePages(current: number, last: number): (number | null)[] {
  const wanted = new Set([1, last, current - 1, current, current + 1]);
  const pages = [...wanted].filter((page) => page >= 1 && page <= last).sort((a, b) => a - b);
  const out: (number | null)[] = [];
  pages.forEach((page, index) => {
    const before = pages[index - 1];
    if (before !== undefined && page - before > 1) {
      out.push(null);
    }
    out.push(page);
  });
  return out;
}
