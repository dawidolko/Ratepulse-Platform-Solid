/**
 * Pagination for long tables. The page and the page size live in the address
 * (?<prefix>p= and ?<prefix>n=), so a page of a table can be linked and the
 * back button keeps its place. The control is a labelled nav with previous
 * and next buttons, numbered pages, a size choice (10, 25 or 50) and a
 * "showing x to y of n" line.
 */

import { For, Show, createMemo, createSignal } from 'solid-js';
import { t } from '../app-state.ts';
import { visiblePages } from '../lib/pages.ts';

export const PAGE_SIZES = [10, 25, 50];

function readNumber(key: string, fallback: number): number {
  const raw = Number(new URLSearchParams(window.location.search).get(key));
  return Number.isInteger(raw) && raw > 0 ? raw : fallback;
}

function writeNumber(key: string, value: number, fallback: number): void {
  const params = new URLSearchParams(window.location.search);
  if (value === fallback) {
    params.delete(key);
  } else {
    params.set(key, String(value));
  }
  const query = params.toString();
  window.history.replaceState(
    null,
    '',
    `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`,
  );
}

export function createPager(prefix: string, total: () => number, defaultSize = 10) {
  const [page, setPageSignal] = createSignal(readNumber(`${prefix}p`, 1));
  const initialSize = readNumber(`${prefix}n`, defaultSize);
  const [size, setSizeSignal] = createSignal(
    PAGE_SIZES.includes(initialSize) ? initialSize : defaultSize,
  );
  const last = createMemo(() => Math.max(1, Math.ceil(total() / size())));
  const current = createMemo(() => Math.min(page(), last()));
  const from = createMemo(() => (total() === 0 ? 0 : (current() - 1) * size() + 1));
  const to = createMemo(() => Math.min(total(), current() * size()));
  const setPage = (next: number) => {
    const clamped = Math.min(Math.max(1, next), last());
    setPageSignal(clamped);
    writeNumber(`${prefix}p`, clamped, 1);
  };
  const setSize = (next: number) => {
    setSizeSignal(next);
    setPageSignal(1);
    writeNumber(`${prefix}n`, next, defaultSize);
    writeNumber(`${prefix}p`, 1, 1);
  };
  return { page: current, size, last, from, to, setPage, setSize, total };
}

export type Pager = ReturnType<typeof createPager>;

export function Pager(props: { pager: Pager; id: string; label: string }) {
  const pager = () => props.pager;
  return (
    <Show when={pager().total() > PAGE_SIZES[0]!}>
      <nav class="pager" aria-label={props.label}>
        <p class="pager__status" aria-live="polite">
          {t('pager.showing', { from: pager().from(), to: pager().to(), total: pager().total() })}
        </p>
        <div class="pager__size field">
          <label for={`${props.id}-size`}>{t('pager.size')}</label>
          <select
            id={`${props.id}-size`}
            onChange={(event) => pager().setSize(Number(event.currentTarget.value))}
          >
            <For each={PAGE_SIZES}>
              {(option) => (
                <option value={option} selected={option === pager().size()}>
                  {option}
                </option>
              )}
            </For>
          </select>
        </div>
        <ul class="pager__pages">
          <li>
            <button
              type="button"
              class="pager__button"
              disabled={pager().page() <= 1}
              onClick={() => pager().setPage(pager().page() - 1)}
            >
              {t('pager.prev')}
            </button>
          </li>
          <For each={visiblePages(pager().page(), pager().last())}>
            {(number) => (
              <li>
                <Show when={number !== null} fallback={<span class="pager__gap">…</span>}>
                  <button
                    type="button"
                    class="pager__button pager__button--number"
                    aria-current={number === pager().page() ? 'page' : undefined}
                    aria-label={t('pager.page', { number: number ?? 0 })}
                    onClick={() => pager().setPage(number ?? 1)}
                  >
                    {number}
                  </button>
                </Show>
              </li>
            )}
          </For>
          <li>
            <button
              type="button"
              class="pager__button"
              disabled={pager().page() >= pager().last()}
              onClick={() => pager().setPage(pager().page() + 1)}
            >
              {t('pager.next')}
            </button>
          </li>
        </ul>
      </nav>
    </Show>
  );
}
