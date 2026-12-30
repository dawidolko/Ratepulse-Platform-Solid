/**
 * One currency against the złoty: today's NBP mid rate with its context in
 * the last 30, 90 and 365 days, the NBP buy and sell rates from table C with
 * a plain answer to "is today a good day to buy", the ECB reference rate for
 * comparison, and the last 30, 90 or 365 days as a chart.
 */

import { For, Show, createMemo, createResource, createSignal } from 'solid-js';
import { lang, route, t } from '../app-state.ts';
import { Change } from '../components/Change.tsx';
import { Chart } from '../components/Chart.tsx';
import { MonthlyTable } from '../components/MonthlyTable.tsx';
import { RangeBar } from '../components/RangeBar.tsx';
import { Segmented } from '../components/Segmented.tsx';
import { SourceNote } from '../components/SourceNote.tsx';
import { HelpTip } from '../components/ui/HelpTip.tsx';
import { ecbPrices } from '../lib/board.ts';
import { currencyName } from '../lib/currencies.ts';
import { loadEcbRecent, loadNbpBidAsk, loadNbpRecent } from '../lib/data.ts';
import { formatDate, formatNumber, formatPercent, formatRate, unitFor } from '../lib/format.ts';
import {
  latestChange,
  observations,
  shiftDate,
  sliceSince,
  valueOn,
  windowContext,
} from '../lib/stats.ts';
import { PATHS } from '../routes.ts';
import { NotFoundPage } from './Static.tsx';

export function CurrencyPage() {
  const code = route.code ?? '';
  const [nbp] = createResource(loadNbpRecent);
  const [ecb] = createResource(loadEcbRecent);
  const [bidAsk] = createResource(loadNbpBidAsk);

  const series = createMemo(() => {
    const data = nbp()?.data;
    const values = data?.rates[code];
    return data && values ? observations(data.dates, values) : null;
  });
  const change = createMemo(() => {
    const list = series();
    return list ? latestChange(list) : null;
  });
  const [days, setDays] = createSignal<30 | 90 | 365>(365);
  const shown = createMemo(() => {
    const list = series() ?? [];
    const last = list.at(-1);
    return last ? sliceSince(list, shiftDate(last.date, -days())) : [];
  });
  const scale = () => unitFor(change()?.latest.value ?? 1);
  const name = () => currencyName(lang, code, nbp()?.data.names?.[code]);

  const tableC = createMemo(() => {
    const data = bidAsk()?.data;
    const ask = data?.ask[code];
    const bid = data?.bid[code];
    if (!data || !ask || !bid) {
      return null;
    }
    const askSeries = observations(data.dates, ask);
    const lastAsk = askSeries.at(-1);
    const lastBid = observations(data.dates, bid).at(-1);
    if (!lastAsk || !lastBid) {
      return null;
    }
    return { ask: lastAsk, bid: lastBid, context: windowContext(askSeries, 90), no: data.no };
  });

  const ecbCompare = createMemo(() => {
    const data = ecb()?.data;
    const list = series();
    if (!data || !list) {
      return null;
    }
    const prices = ecbPrices(data, 'PLN', code);
    if (!prices) {
      return null;
    }
    const ecbLast = observations(data.dates, prices).at(-1);
    const nbpSame = ecbLast ? valueOn(list, ecbLast.date) : null;
    if (!ecbLast || !nbpSame || nbpSame.date !== ecbLast.date) {
      return null;
    }
    return {
      date: ecbLast.date,
      ecb: ecbLast.value,
      nbp: nbpSame.value,
      percent: ((ecbLast.value - nbpSame.value) / nbpSame.value) * 100,
    };
  });

  return (
    <Show when={!nbp.loading && !series() ? null : true} fallback={<NotFoundPage />}>
      <section class="page-head" aria-labelledby="page-title">
        <h1 id="page-title">{t('currency.title', { name: name(), code })}</h1>
        <p class="lede">{t('currency.lede', { name: name() })}</p>
      </section>

      <Show when={change()} fallback={<p class="state state--currency">{t('state.loading')}</p>}>
        {(today) => (
          <>
            <section class="panel quote" aria-labelledby="quote-title">
              <h2 id="quote-title" class="visually-hidden">
                {t('currency.quoteTitle')}
              </h2>
              <p class="hero__rate">
                <span class="hero__unit">
                  {formatNumber(lang, scale(), 0)} {code} ={' '}
                </span>
                {formatRate(lang, today().latest.value * scale())}
                <span class="hero__unit"> PLN</span>
              </p>
              <p class="hero__meta">
                <Change percent={today().percent} />
                <span>
                  {t('today.sinceLast')}.{' '}
                  {t('today.fixing', { date: formatDate(lang, today().latest.date) })}{' '}
                  <HelpTip term="mid" />
                </span>
              </p>
              <div class="context-grid">
                <For each={[30, 90, 365]}>
                  {(days) => (
                    <div class="context-grid__item">
                      <h3>{t('context.window', { days })}</h3>
                      <RangeBar context={windowContext(series() ?? [], days)} scale={scale()} />
                    </div>
                  )}
                </For>
              </div>
              <Show when={nbp()}>
                {(loaded) => (
                  <SourceNote
                    source={t('source.nbp')}
                    reference={t('source.tableA', { no: loaded().data.no ?? '' })}
                    date={today().latest.date}
                    live={loaded().live}
                    checkedAt={loaded().checkedAt}
                  />
                )}
              </Show>
            </section>

            <Show when={tableC()}>
              {(c) => (
                <section class="panel" aria-labelledby="buy-title">
                  <h2 id="buy-title">{t('currency.buyTitle', { code })}</h2>
                  <dl class="pair-figures">
                    <div>
                      <dt>{t('currency.ask')}</dt>
                      <dd>{formatRate(lang, c().ask.value * scale())}</dd>
                    </div>
                    <div>
                      <dt>{t('currency.bid')}</dt>
                      <dd>{formatRate(lang, c().bid.value * scale())}</dd>
                    </div>
                    <div>
                      <dt class="with-help">
                        {t('currency.spread')} <HelpTip term="spread" />
                      </dt>
                      <dd>
                        {formatPercent(
                          lang,
                          ((c().ask.value - c().bid.value) / c().bid.value) * 100,
                        ).replace('+', '')}
                      </dd>
                    </div>
                  </dl>
                  <Show when={c().context}>
                    {(context) => (
                      <p class="verdict">
                        {t('currency.buyVerdict', {
                          share: Math.round(context().cheaperShare * 100),
                          days: 90,
                        })}
                      </p>
                    )}
                  </Show>
                  <p class="muted">{t('currency.buyNote')}</p>
                  <SourceNote
                    source={t('source.nbp')}
                    reference={t('source.tableC', { no: c().no })}
                    date={c().ask.date}
                    live={bidAsk()?.live ?? false}
                    checkedAt={bidAsk()?.checkedAt ?? null}
                  />
                </section>
              )}
            </Show>

            <Show when={ecbCompare()}>
              {(compare) => (
                <section class="panel" aria-labelledby="ecb-title">
                  <h2 id="ecb-title">{t('currency.ecbTitle')}</h2>
                  <p>
                    {t('currency.ecbText', {
                      date: formatDate(lang, compare().date),
                      nbp: formatRate(lang, compare().nbp * scale()),
                      ecb: formatRate(lang, compare().ecb * scale()),
                      percent: formatPercent(lang, compare().percent, 2),
                    })}
                  </p>
                  <p class="muted">{t('currency.ecbNote')}</p>
                </section>
              )}
            </Show>

            <section class="panel" aria-labelledby="year-title">
              <h2 id="year-title">{t('currency.yearTitle', { code })}</h2>
              <div class="controls">
                <Segmented
                  class="segmented--range"
                  legend={t('history.range')}
                  options={[
                    { value: 30, label: t('window.30') },
                    { value: 90, label: t('window.90') },
                    { value: 365, label: t('window.365') },
                  ]}
                  value={days()}
                  onChange={setDays}
                />
              </div>
              <Chart
                series={[
                  {
                    name: `${code}/PLN`,
                    data: shown().map((point) => ({
                      date: point.date,
                      value: point.value * scale(),
                    })),
                  },
                ]}
                label={t('currency.chartLabel', {
                  code,
                  from: formatDate(lang, shown()[0]?.date ?? ''),
                  to: formatDate(lang, today().latest.date),
                  start: formatRate(lang, (shown()[0]?.value ?? 0) * scale()),
                  end: formatRate(lang, today().latest.value * scale()),
                })}
                format={(value) => formatRate(lang, value)}
                height={320}
              />
              <MonthlyTable
                caption={t('currency.tableCaption', { code })}
                columns={[`${code}/PLN`]}
                series={[
                  (series() ?? []).map((point) => ({
                    date: point.date,
                    value: point.value * scale(),
                  })),
                ]}
                format={(value) => formatRate(lang, value)}
              />
              <p class="links-row">
                <a href={`${PATHS.history[lang]}?base=PLN&c=${code}&range=max`}>
                  {t('currency.fullHistory')}
                </a>
                <a href={PATHS.trip[lang]}>{t('currency.tripLink')}</a>
              </p>
            </section>
          </>
        )}
      </Show>
    </Show>
  );
}
