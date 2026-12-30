/**
 * Today: the landing hero with live tiles, then the rate board in the chosen
 * base, the weekly table B rates and the rest of the home page. Watched
 * currencies that crossed their level are announced here and highlighted on
 * the board.
 */

import { For, Show, createMemo, createResource } from 'solid-js';
import { base, lang, t } from '../app-state.ts';
import { Change } from '../components/Change.tsx';
import {
  AudienceAndFaq,
  ClosingCta,
  GoldBand,
  Hero,
  HowItWorks,
  Movers,
  SourceStatus,
  SupportCard,
} from '../components/Landing.tsx';
import { BellIcon } from '../components/Icons.tsx';
import { RateBoard } from '../components/RateBoard.tsx';
import { SourceNote } from '../components/SourceNote.tsx';
import { NBP_BASE, buildBoard } from '../lib/board.ts';
import { currencyName } from '../lib/currencies.ts';
import { loadEcbRecent, loadGold, loadMeta, loadNbpRecent, loadNbpWeekly } from '../lib/data.ts';
import { formatRate, unitFor } from '../lib/format.ts';
import { latestChange } from '../lib/stats.ts';
import { isTriggered, loadWatches } from '../lib/watch.ts';
import type { Watch } from '../lib/watch.ts';
import { PATHS } from '../routes.ts';

export function TodayPage() {
  const [nbp] = createResource(loadNbpRecent);
  const [ecb] = createResource(loadEcbRecent);
  const [weekly] = createResource(loadNbpWeekly);
  const [gold] = createResource(loadGold);
  const [meta] = createResource(loadMeta);
  const watches = loadWatches();

  const board = createMemo(() => buildBoard(base(), nbp()?.data ?? null, ecb()?.data ?? null));
  const loaded = () => (board()?.source === 'nbp' ? nbp() : ecb());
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

  return (
    <>
      <Hero nbp={nbp()?.data} gold={gold()?.data} />
      <div class="container">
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

        <RateBoard board={board()} loaded={loaded()} watched={triggeredCodes()} />

        <Show
          when={base() === NBP_BASE && weekly()}
          fallback={
            base() === NBP_BASE ? <div class="weekly weekly--empty" aria-hidden="true" /> : null
          }
        >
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
      </div>
      <Movers nbp={nbp()?.data} />
      <GoldBand gold={gold()} />
      <HowItWorks />
      <SourceStatus meta={meta()} />
      <AudienceAndFaq />
      <SupportCard />
      <ClosingCta />
    </>
  );
}
