/**
 * Gold: the NBP price of one gram of gold (1000 fineness) in złoty, with the
 * troy-ounce and euro prices derived from it, where today's price sits in
 * the last 30, 90 and 365 days, and the full history since 2013.
 */

import { For, Show, createMemo, createResource, createSignal } from 'solid-js';
import { lang, t } from '../app-state.ts';
import { Change } from '../components/Change.tsx';
import { Chart } from '../components/Chart.tsx';
import { MonthlyTable } from '../components/MonthlyTable.tsx';
import { RangeBar } from '../components/RangeBar.tsx';
import { Segmented } from '../components/Segmented.tsx';
import { SourceNote } from '../components/SourceNote.tsx';
import { HelpTip } from '../components/ui/HelpTip.tsx';
import { fileToSeries } from '../lib/board.ts';
import { loadGold, loadHistory, loadNbpRecent } from '../lib/data.ts';
import { formatDate, formatMoney, formatNumber } from '../lib/format.ts';
import { goldInEuro, perUnit, scaleSeries } from '../lib/gold.ts';
import type { GoldUnit } from '../lib/gold.ts';
import type { Observation } from '../lib/stats.ts';
import { latestChange, observations, shiftDate, sliceSince, windowContext } from '../lib/stats.ts';
import { RANGE_DAYS } from './History.tsx';
import type { RangeKey } from './History.tsx';

function mergeSeries(a: Observation[], b: Observation[]): Observation[] {
  const byDate = new Map(a.map((point) => [point.date, point.value]));
  for (const point of b) {
    byDate.set(point.date, point.value);
  }
  return [...byDate.entries()]
    .sort((x, y) => (x[0] < y[0] ? -1 : 1))
    .map(([date, value]) => ({ date, value }));
}

export function GoldPage() {
  const [gold] = createResource(loadGold);
  const [eurFile] = createResource(() => loadHistory('nbp', 'EUR'));
  const [nbp] = createResource(loadNbpRecent);
  const [currency, setCurrency] = createSignal<'PLN' | 'EUR'>('PLN');
  const [unit, setUnit] = createSignal<GoldUnit>('g');
  const [range, setRange] = createSignal<RangeKey>('5y');

  const pln = createMemo(() => {
    const loaded = gold();
    return loaded ? fileToSeries(loaded.data) : [];
  });
  const eurRate = createMemo(() => {
    const file = eurFile();
    const recent = nbp()?.data;
    const fromFile = file ? fileToSeries(file) : [];
    const fromRecent = recent ? observations(recent.dates, recent.rates.EUR ?? []) : [];
    return mergeSeries(fromFile, fromRecent);
  });
  const eur = createMemo(() => goldInEuro(pln(), eurRate()));
  const change = createMemo(() => latestChange(pln()));
  const latestEur = createMemo(() => {
    const last = change()?.latest;
    const match = eur().at(-1);
    return last && match && match.date === last.date ? match.value : null;
  });

  const chartData = createMemo(() => {
    const base = currency() === 'PLN' ? pln() : eur();
    const days = RANGE_DAYS[range()];
    const last = base.at(-1);
    const sliced = days && last ? sliceSince(base, shiftDate(last.date, -days)) : base;
    return scaleSeries(sliced, unit());
  });
  const format = (value: number) => formatNumber(lang, value, 2);
  const unitLabel = () => t(`gold.unit.${unit()}`);

  return (
    <>
      <section class="page-head" aria-labelledby="page-title">
        <h1 id="page-title">{t('gold.title')}</h1>
        <p class="lede">{t('gold.lede')}</p>
      </section>

      <Show when={change()} fallback={<p class="state state--gold-today">{t('state.loading')}</p>}>
        {(today) => (
          <section class="panel" aria-labelledby="gold-today">
            <h2 id="gold-today">
              {t('gold.today', { date: formatDate(lang, today().latest.date) })}
            </h2>
            <div class="table-scroll" tabindex="0" role="region" aria-labelledby="gold-today">
              <table class="quote-matrix">
                <caption class="visually-hidden">{t('gold.matrixCaption')}</caption>
                <thead>
                  <tr>
                    <td />
                    <th scope="col" class="num">
                      PLN
                    </th>
                    <th scope="col" class="num">
                      EUR
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <For each={['g', 'oz'] as GoldUnit[]}>
                    {(row) => (
                      <tr>
                        <th scope="row">
                          <span class="with-help">
                            {t(`gold.unit.${row}`)}
                            <Show when={row === 'oz'}>
                              <HelpTip term="ounce" />
                            </Show>
                          </span>
                        </th>
                        <td class="num quote-matrix__value">
                          {formatMoney(lang, perUnit(today().latest.value, row), 'PLN')}
                        </td>
                        <td class="num quote-matrix__value">
                          <Show when={latestEur()} fallback={'–'}>
                            {(value) => formatMoney(lang, perUnit(value(), row), 'EUR')}
                          </Show>
                        </td>
                      </tr>
                    )}
                  </For>
                </tbody>
              </table>
            </div>
            <p class="hero__meta">
              <Change percent={today().percent} />
              <span>{t('today.sinceLast')}</span>
            </p>
            <div class="context-grid">
              <For each={[30, 90, 365]}>
                {(days) => (
                  <div class="context-grid__item">
                    <h3>{t('context.window', { days })}</h3>
                    <RangeBar context={windowContext(pln(), days)} digits={2} />
                  </div>
                )}
              </For>
            </div>
            <Show when={gold()}>
              {(loaded) => (
                <SourceNote
                  source={t('source.nbp')}
                  reference={t('source.gold')}
                  date={today().latest.date}
                  live={loaded().live}
                  checkedAt={loaded().checkedAt}
                  derived={t('gold.derived')}
                />
              )}
            </Show>
          </section>
        )}
      </Show>

      <section class="panel" aria-labelledby="gold-history">
        <h2 id="gold-history">{t('gold.historyTitle')}</h2>
        <div class="controls">
          <Segmented
            legend={t('gold.currency')}
            options={[
              { value: 'PLN', label: 'PLN' },
              { value: 'EUR', label: 'EUR' },
            ]}
            value={currency()}
            onChange={setCurrency}
          />
          <Segmented
            legend={t('gold.unit')}
            options={[
              { value: 'g', label: t('gold.unit.g') },
              { value: 'oz', label: t('gold.unit.oz') },
            ]}
            value={unit()}
            onChange={setUnit}
          />
          <Segmented
            class="segmented--range"
            legend={t('history.range')}
            options={(Object.keys(RANGE_DAYS) as RangeKey[])
              .filter((key) => key !== '10y')
              .map((key) => ({ value: key, label: t(`range.${key}`) }))}
            value={range()}
            onChange={setRange}
          />
        </div>
        <Show
          when={chartData().length > 1}
          fallback={<p class="state state--gold-chart">{t('state.loading')}</p>}
        >
          <Chart
            series={[{ name: `${currency()} / ${unitLabel()}`, data: chartData() }]}
            label={t('gold.chartLabel', {
              currency: currency(),
              unit: unitLabel(),
              from: formatDate(lang, chartData()[0]?.date ?? ''),
              to: formatDate(lang, chartData().at(-1)?.date ?? ''),
              start: format(chartData()[0]?.value ?? 0),
              end: format(chartData().at(-1)?.value ?? 0),
            })}
            format={format}
            zoom
            height={380}
          />
          <MonthlyTable
            caption={t('gold.tableCaption', { currency: currency(), unit: unitLabel() })}
            columns={[`${currency()} / ${unitLabel()}`]}
            series={[chartData()]}
            format={format}
          />
        </Show>
      </section>
    </>
  );
}
