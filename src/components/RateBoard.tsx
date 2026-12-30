/**
 * The rate board: one row per currency with today's rate, the change since
 * the previous fixing, its place in the chosen window and a trend line. It
 * opens with the main currencies; one button shows the rest. The code, change
 * and window columns can be sorted (buttons in the header cells, a select on
 * a phone, where the header is hidden), and the search looks through names,
 * codes and countries. Order and length are kept in the address.
 */

import { For, Show, createMemo, createSignal } from 'solid-js';
import { base, lang, t } from '../app-state.ts';
import { readParam, writeParam } from '../lib/address.ts';
import { NBP_BASE } from '../lib/board.ts';
import type { Board, BoardRow, WideSnapshot } from '../lib/board.ts';
import {
  SHORT_BOARD,
  nextSort,
  parseSort,
  shortBoard,
  sortBoard,
  sortKey,
} from '../lib/board-view.ts';
import type { SortColumn } from '../lib/board-view.ts';
import { currencyName, currencyOption } from '../lib/currencies.ts';
import type { Loaded } from '../lib/data.ts';
import { formatRate, unitFor } from '../lib/format.ts';
import { searchOptions } from '../lib/search.ts';
import { latestChange, shiftDate, sliceSince, windowContext } from '../lib/stats.ts';
import { PATHS, currencyPath } from '../routes.ts';
import { Change, direction } from './Change.tsx';
import { BellIcon, ChevronIcon, SearchIcon, SortIcon } from './Icons.tsx';
import { RangeBar } from './RangeBar.tsx';
import { Segmented } from './Segmented.tsx';
import { SourceNote } from './SourceNote.tsx';
import { Sparkline } from './Sparkline.tsx';
import { HelpTip } from './ui/HelpTip.tsx';
import { SelectField } from './ui/SelectField.tsx';

type WindowDays = 30 | 90 | 365;

const SORT_OPTIONS = [
  'main',
  'code-asc',
  'change-desc',
  'change-asc',
  'position-asc',
  'position-desc',
] as const;

function Row(props: { row: BoardRow; days: number; watched: boolean }) {
  const change = () => latestChange(props.row.series);
  const scale = () => unitFor(change()?.latest.value ?? 1);
  const context = () => windowContext(props.row.series, props.days);
  const recent = () => {
    const last = props.row.series.at(-1);
    return last ? sliceSince(props.row.series, shiftDate(last.date, -props.days)) : [];
  };
  const href = () =>
    base() === NBP_BASE
      ? currencyPath(lang, props.row.code)
      : `${PATHS.history[lang]}?base=${base()}&c=${props.row.code}`;
  return (
    <tr classList={{ 'is-watched': props.watched }}>
      <th scope="row">
        <a class="code-link" href={href()}>
          <span class="code">
            <Show when={scale() > 1}>
              {scale().toLocaleString(lang === 'pl' ? 'pl-PL' : 'en-GB')}{' '}
            </Show>
            {props.row.code}
          </span>
          <span class="code-name">{currencyName(lang, props.row.code, props.row.name)}</span>
        </a>
        <Show when={props.watched}>
          <span class="tag tag--signal">
            <BellIcon size={12} />
            {t('watch.crossedTag')}
          </span>
        </Show>
      </th>
      <td class="num rate">
        <Show when={change()} fallback={'–'}>
          {(value) => formatRate(lang, value().latest.value * scale())}
        </Show>
      </td>
      <td class="num">
        <Show when={change()} fallback={'–'}>
          {(value) => <Change percent={value().percent} />}
        </Show>
      </td>
      <td class="rates__context">
        <RangeBar context={context()} scale={scale()} compact />
      </td>
      <td class="rates__spark-col">
        <Sparkline series={recent()} trend={direction(context()?.changePercent ?? 0)} />
      </td>
    </tr>
  );
}

export function RateBoard(props: {
  board: Board | null;
  loaded: Loaded<WideSnapshot> | undefined;
  watched: Set<string>;
}) {
  const [days, setDays] = createSignal<WindowDays>(90);
  const [filter, setFilter] = createSignal('');
  const [sort, setSortSignal] = createSignal(parseSort(readParam('sort')));
  const [all, setAllSignal] = createSignal(readParam('board') === 'all');

  const setSort = (next: ReturnType<typeof parseSort>) => {
    setSortSignal(next);
    writeParam('sort', sortKey(next));
  };
  const setAll = (next: boolean) => {
    setAllSignal(next);
    writeParam('board', next ? 'all' : null);
    if (!next) {
      document.getElementById('board')?.scrollIntoView();
    }
  };

  const sorted = createMemo(() => (props.board ? sortBoard(props.board.rows, sort(), days()) : []));
  const matching = createMemo(() => {
    if (!filter().trim()) {
      return sorted();
    }
    const options = sorted().map((row) => ({
      ...currencyOption(lang, row.code, row.name),
      row,
    }));
    return searchOptions(options, filter()).map((option) => option.row);
  });
  const rows = createMemo(() =>
    all() || filter().trim() ? matching() : shortBoard(matching(), props.watched),
  );
  const lastDate = () => props.board?.rows.find((row) => row.code === 'USD')?.series.at(-1)?.date;

  const header = (column: SortColumn, label: () => string, numeric = false, help = false) => (
    <th
      scope="col"
      classList={{ num: numeric }}
      aria-sort={
        sort()?.column === column
          ? sort()?.direction === 'asc'
            ? 'ascending'
            : 'descending'
          : 'none'
      }
    >
      <span class="sort-cell">
        <button type="button" class="sort" onClick={() => setSort(nextSort(sort(), column))}>
          <span>{label()}</span>
          <SortIcon
            size={16}
            direction={(sort()?.column === column && sort()?.direction) || 'none'}
          />
        </button>
        <Show when={help}>
          <HelpTip term="range" />
        </Show>
      </span>
    </th>
  );

  return (
    <section id="board" class="board" aria-labelledby="board-title">
      <div class="board__bar">
        <div class="with-help">
          <h2 id="board-title">{t('today.boardTitle', { base: base() })}</h2>
          <Show when={props.board?.source === 'nbp'}>
            <HelpTip term="mid" />
          </Show>
        </div>
        <div class="controls">
          <div class="field board__search">
            <label class="field__label" for="filter">
              {t('today.filter')}
            </label>
            <span class="input-icon">
              <SearchIcon size={16} />
              <input
                id="filter"
                type="search"
                autocomplete="off"
                placeholder={t('today.filterExample')}
                value={filter()}
                onInput={(event) => setFilter(event.currentTarget.value)}
              />
            </span>
          </div>
          <Segmented
            legend={t('today.window')}
            options={[
              { value: 30, label: t('window.30') },
              { value: 90, label: t('window.90') },
              { value: 365, label: t('window.365') },
            ]}
            value={days()}
            onChange={setDays}
          />
          <SelectField
            class="board__sort"
            label={t('today.sort')}
            value={sortKey(sort()) || 'main'}
            options={SORT_OPTIONS.map((value) => ({
              value,
              label: t(`today.sort.${value}`),
            }))}
            onChange={(value) => setSort(parseSort(value))}
          />
        </div>
      </div>

      <Show when={props.board} fallback={<p class="state">{t('state.loading')}</p>}>
        <div class="table-scroll" tabindex="0" role="region" aria-labelledby="board-title">
          <table class="rates">
            <caption class="visually-hidden">
              {t('today.caption', { base: base(), days: days() })}
            </caption>
            <thead>
              <tr>
                {header('code', () => t('today.col.currency'))}
                <th scope="col" class="num">
                  {t('today.col.rate', { base: base() })}
                </th>
                {header('change', () => t('today.col.change'), true)}
                {header('position', () => t('today.col.context', { days: days() }), false, true)}
                <th scope="col" class="rates__spark-col">
                  {t('today.col.trend')}
                </th>
              </tr>
            </thead>
            <tbody>
              <For
                each={rows()}
                fallback={
                  <tr>
                    <td colSpan={5}>{t('today.noMatch')}</td>
                  </tr>
                }
              >
                {(row) => <Row row={row} days={days()} watched={props.watched.has(row.code)} />}
              </For>
            </tbody>
          </table>
        </div>
        <Show when={!filter().trim() && matching().length > SHORT_BOARD}>
          <button
            type="button"
            class="button board__more"
            classList={{ 'is-open': all() }}
            aria-expanded={all()}
            onClick={() => setAll(!all())}
          >
            <span>
              {all() ? t('today.showLess') : t('today.showAll', { count: matching().length })}
            </span>
            <ChevronIcon direction="down" size={14} />
          </button>
        </Show>
        <Show when={props.loaded}>
          {(source) => (
            <SourceNote
              source={props.board?.source === 'nbp' ? t('source.nbp') : t('source.ecb')}
              reference={
                props.board?.source === 'nbp'
                  ? t('source.tableA', { no: source().data.no ?? '' })
                  : undefined
              }
              date={lastDate() ?? ''}
              live={source().live}
              checkedAt={source().checkedAt}
              derived={
                props.board?.source === 'ecb' ? t('source.crossNote', { base: base() }) : undefined
              }
            />
          )}
        </Show>
      </Show>
    </section>
  );
}
