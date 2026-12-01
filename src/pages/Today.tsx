/**
 * Today: every rate against the chosen base with its context. The pulse line
 * shows the lead currency; the board lists each currency with today's rate,
 * the change since the previous fixing, where the rate sits in the last 30,
 * 90 or 365 days, and a trend line. Watched currencies that crossed their
 * level are highlighted and announced.
 */

import { For, Show, createMemo, createResource, createSignal } from 'solid-js';
import { lang, rememberBase, storedBase, t } from '../app-state.ts';
import { Change, direction } from '../components/Change.tsx';
import { CurrencySelect } from '../components/CurrencySelect.tsx';
import { BellIcon } from '../components/Icons.tsx';
import { PulseLine } from '../components/PulseLine.tsx';
import { RangeBar } from '../components/RangeBar.tsx';
import { Segmented } from '../components/Segmented.tsx';
import { SourceNote } from '../components/SourceNote.tsx';
import { Sparkline } from '../components/Sparkline.tsx';
import { NBP_BASE, baseOptions, buildBoard, leadCode, sortRows } from '../lib/board.ts';
import type { BoardRow } from '../lib/board.ts';
import { currencyName } from '../lib/currencies.ts';
import { loadEcbRecent, loadNbpRecent, loadNbpWeekly } from '../lib/data.ts';
import { formatDate, formatRate, unitFor } from '../lib/format.ts';
import { latestChange, shiftDate, sliceSince, windowContext } from '../lib/stats.ts';
import { isTriggered, loadWatches } from '../lib/watch.ts';
import type { Watch } from '../lib/watch.ts';
import { PATHS, currencyPath } from '../routes.ts';

const PINNED = ['EUR', 'USD', 'CHF', 'GBP', 'PLN', 'CZK', 'NOK', 'SEK', 'DKK', 'HUF', 'JPY'];

type WindowDays = 30 | 90 | 365;

export function TodayPage() {
  const [base, setBase] = createSignal(storedBase());
  const [days, setDays] = createSignal<WindowDays>(90);
  const [filter, setFilter] = createSignal('');
  const [nbp] = createResource(loadNbpRecent);
  const [ecb] = createResource(loadEcbRecent);
  const [weekly] = createResource(loadNbpWeekly);
  const watches = loadWatches();

  const board = createMemo(() => buildBoard(base(), nbp()?.data ?? null, ecb()?.data ?? null));
  const loaded = () => (board()?.source === 'nbp' ? nbp() : ecb());
  const rows = createMemo(() => {
    const current = board();
    if (!current) {
      return [];
    }
    const query = filter().trim().toLowerCase();
    return sortRows(current.rows, PINNED).filter((row) => {
      if (!query) {
        return true;
      }
      const name = currencyName(lang, row.code, row.name).toLowerCase();
      return row.code.toLowerCase().includes(query) || name.includes(query);
    });
  });
  const lead = createMemo(() => board()?.rows.find((row) => row.code === leadCode(base())));
  const leadChange = createMemo(() => {
    const row = lead();
    return row ? latestChange(row.series) : null;
  });
  const leadSeries = createMemo(() => {
    const row = lead();
    const last = row?.series.at(-1);
    return row && last ? sliceSince(row.series, shiftDate(last.date, -90)) : [];
  });
  const triggered = createMemo(() => {
    const current = board();
    if (!current) {
      return [] as { watch: Watch; price: number }[];
    }
    return watches
      .filter((watch) => watch.base === current.base)
      .map((watch) => ({
        watch,
        price: current.rows.find((row) => row.code === watch.code)?.series.at(-1)?.value ?? NaN,
      }))
      .filter(({ watch, price }) => Number.isFinite(price) && isTriggered(watch, price));
  });
  const triggeredCodes = createMemo(() => new Set(triggered().map(({ watch }) => watch.code)));

  const chooseBase = (code: string) => {
    setBase(code);
    rememberBase(code);
  };

  const rowLink = (row: BoardRow) =>
    base() === NBP_BASE
      ? currencyPath(lang, row.code)
      : `${PATHS.history[lang]}?base=${base()}&c=${row.code}`;

  const lastDate = () =>
    board()
      ?.rows.find((row) => row.code === 'USD')
      ?.series.at(-1)?.date ?? '';

  return (
    <>
      <section class="hero" aria-labelledby="page-title">
        <div class="hero__head">
          <h1 id="page-title">{t('today.title')}</h1>
          <p class="lede">{t('today.lede')}</p>
        </div>
        <Show
          when={lead() && leadChange()}
          fallback={<div class="hero__pulse hero__pulse--loading">{t('state.loading')}</div>}
        >
          {(change) => (
            <div class="hero__pulse">
              <PulseLine series={leadSeries()} trend={direction(change().percent)} />
              <div class="hero__quote">
                <p class="hero__pair">
                  {leadCode(base())}/{base()}
                  <span class="visually-hidden">, {currencyName(lang, leadCode(base()))}</span>
                </p>
                <p class="hero__rate">{formatRate(lang, change().latest.value)}</p>
                <p class="hero__meta">
                  <Change percent={change().percent} />
                  <span>{t('today.sinceLast')}</span>
                </p>
                <p class="hero__date">
                  {t('today.fixing', { date: formatDate(lang, change().latest.date) })}
                </p>
              </div>
            </div>
          )}
        </Show>
      </section>

      <Show when={triggered().length > 0}>
        <div class="alert" role="status">
          <BellIcon size={18} />
          <div>
            <p class="alert__title">{t('watch.crossedTitle')}</p>
            <ul>
              <For each={triggered()}>
                {({ watch, price }) => (
                  <li>
                    {t(`watch.crossed.${watch.direction}`, {
                      code: watch.code,
                      base: watch.base,
                      level: formatRate(lang, watch.level),
                      price: formatRate(lang, price),
                    })}
                  </li>
                )}
              </For>
            </ul>
            <a href={PATHS.watch[lang]}>{t('watch.manage')}</a>
          </div>
        </div>
      </Show>

      <section class="board" aria-labelledby="board-title">
        <div class="board__bar">
          <h2 id="board-title">{t('today.boardTitle', { base: base() })}</h2>
          <div class="controls">
            <CurrencySelect
              id="base"
              label={t('today.base')}
              codes={baseOptions(ecb()?.data ?? null)}
              value={base()}
              onChange={chooseBase}
            />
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
            <div class="field">
              <label for="filter">{t('today.filter')}</label>
              <input
                id="filter"
                type="search"
                autocomplete="off"
                value={filter()}
                onInput={(event) => setFilter(event.currentTarget.value)}
              />
            </div>
          </div>
        </div>

        <Show when={board()} fallback={<p class="state">{t('state.loading')}</p>}>
          <div class="table-scroll" tabindex="0" role="region" aria-labelledby="board-title">
            <table class="rates">
              <caption class="visually-hidden">
                {t('today.caption', { base: base(), days: days() })}
              </caption>
              <thead>
                <tr>
                  <th scope="col">{t('today.col.currency')}</th>
                  <th scope="col" class="num">
                    {t('today.col.rate', { base: base() })}
                  </th>
                  <th scope="col" class="num">
                    {t('today.col.change')}
                  </th>
                  <th scope="col">{t('today.col.context', { days: days() })}</th>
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
                  {(row) => {
                    const change = () => latestChange(row.series);
                    const scale = () => unitFor(change()?.latest.value ?? 1);
                    const context = () => windowContext(row.series, days());
                    const recent = () => {
                      const last = row.series.at(-1);
                      return last ? sliceSince(row.series, shiftDate(last.date, -days())) : [];
                    };
                    return (
                      <tr classList={{ 'is-watched': triggeredCodes().has(row.code) }}>
                        <th scope="row">
                          <a class="code-link" href={rowLink(row)}>
                            <span class="code">
                              <Show when={scale() > 1}>
                                {scale().toLocaleString(lang === 'pl' ? 'pl-PL' : 'en-GB')}{' '}
                              </Show>
                              {row.code}
                            </span>
                            <span class="code-name">{currencyName(lang, row.code, row.name)}</span>
                          </a>
                          <Show when={triggeredCodes().has(row.code)}>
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
                          <Sparkline
                            series={recent()}
                            trend={direction(context()?.changePercent ?? 0)}
                          />
                        </td>
                      </tr>
                    );
                  }}
                </For>
              </tbody>
            </table>
          </div>
          <Show when={loaded()}>
            {(source) => (
              <SourceNote
                source={board()?.source === 'nbp' ? t('source.nbp') : t('source.ecb')}
                reference={
                  board()?.source === 'nbp'
                    ? t('source.tableA', { no: source().data.no ?? '' })
                    : undefined
                }
                date={lastDate()}
                live={source().live}
                checkedAt={source().checkedAt}
                derived={
                  board()?.source === 'ecb' ? t('source.crossNote', { base: base() }) : undefined
                }
              />
            )}
          </Show>
        </Show>
      </section>

      <Show when={base() === NBP_BASE && weekly()}>
        {(table) => (
          <section class="weekly" aria-labelledby="weekly-title">
            <details class="table-disclosure">
              <summary>
                <h2 id="weekly-title">
                  {t('today.weeklyTitle', { count: Object.keys(table().rates).length })}
                </h2>
              </summary>
              <p class="muted">{t('today.weeklyText')}</p>
              <div class="table-scroll" tabindex="0" role="region" aria-labelledby="weekly-title">
                <table class="data-table">
                  <caption class="visually-hidden">{t('today.weeklyCaption')}</caption>
                  <thead>
                    <tr>
                      <th scope="col">{t('today.col.currency')}</th>
                      <th scope="col" class="num">
                        {t('today.col.rate', { base: 'PLN' })}
                      </th>
                      <th scope="col" class="num">
                        {t('today.col.weekChange')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <For each={Object.keys(table().rates).sort()}>
                      {(code) => {
                        const values = table().rates[code] ?? [];
                        const series = () =>
                          table()
                            .dates.map((date, index) => ({ date, value: values[index] }))
                            .filter(
                              (point): point is { date: string; value: number } =>
                                typeof point.value === 'number',
                            );
                        const change = () => latestChange(series());
                        const scale = () => unitFor(change()?.latest.value ?? 1);
                        return (
                          <tr>
                            <th scope="row">
                              <span class="code">
                                <Show when={scale() > 1}>
                                  {scale().toLocaleString(lang === 'pl' ? 'pl-PL' : 'en-GB')}{' '}
                                </Show>
                                {code}
                              </span>{' '}
                              <span class="code-name">
                                {currencyName(lang, code, table().names?.[code])}
                              </span>
                            </th>
                            <td class="num">
                              {change()
                                ? formatRate(lang, (change()?.latest.value ?? 0) * scale())
                                : '–'}
                            </td>
                            <td class="num">
                              <Show when={change()} fallback={'–'}>
                                {(value) => <Change percent={value().percent} />}
                              </Show>
                            </td>
                          </tr>
                        );
                      }}
                    </For>
                  </tbody>
                </table>
              </div>
              <SourceNote
                source={t('source.nbp')}
                reference={t('source.tableB', { no: table().no ?? '' })}
                date={table().last}
                live={false}
                checkedAt={null}
              />
            </details>
          </section>
        )}
      </Show>
    </>
  );
}
