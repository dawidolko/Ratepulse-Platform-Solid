/**
 * History: the full record of up to four currencies against a base, back to
 * the first published rate (2002 for NBP, 1999 for the ECB). Range buttons
 * and the chart's zoom narrow the view; with more than one currency the
 * chart can switch to the change in percent from the start of the range.
 * The selection is kept in the address, so a view can be shared.
 */

import { For, Show, createEffect, createMemo, createResource, createSignal } from 'solid-js';
import { lang, rememberBase, storedBase, t } from '../app-state.ts';
import { Chart } from '../components/Chart.tsx';
import { CurrencySelect } from '../components/CurrencySelect.tsx';
import { MonthlyTable } from '../components/MonthlyTable.tsx';
import { Segmented } from '../components/Segmented.tsx';
import { SourceNote } from '../components/SourceNote.tsx';
import { Change } from '../components/Change.tsx';
import { NBP_BASE, baseOptions, crossSeries, fileToSeries } from '../lib/board.ts';
import type { HistoryFile } from '../lib/board.ts';
import { currencyName } from '../lib/currencies.ts';
import { loadEcbRecent, loadHistory, loadNbpRecent } from '../lib/data.ts';
import { formatDate, formatNumber, formatPercent, formatRate, unitFor } from '../lib/format.ts';
import type { Observation } from '../lib/stats.ts';
import { rebase, shiftDate, sliceSince } from '../lib/stats.ts';

export type RangeKey = '1m' | '3m' | '1y' | '5y' | '10y' | 'max';

export const RANGE_DAYS: Record<RangeKey, number | null> = {
  '1m': 31,
  '3m': 92,
  '1y': 366,
  '5y': 1827,
  '10y': 3653,
  max: null,
};

const MAX_CODES = 4;

function initialCodes(base: string): string[] {
  const raw = new URLSearchParams(window.location.search).get('c') ?? '';
  const codes = raw
    .split(',')
    .map((code) => code.trim().toUpperCase())
    .filter((code) => /^[A-Z]{3}$/.test(code) && code !== base);
  return codes.length > 0
    ? [...new Set(codes)].slice(0, MAX_CODES)
    : [base === 'EUR' ? 'USD' : 'EUR'];
}

function initialRange(): RangeKey {
  const raw = new URLSearchParams(window.location.search).get('range');
  return raw && raw in RANGE_DAYS ? (raw as RangeKey) : '1y';
}

export async function loadSeries(
  base: string,
  codes: string[],
): Promise<Record<string, Observation[]>> {
  if (base === NBP_BASE) {
    const files = await Promise.all(codes.map((code) => loadHistory('nbp', code)));
    return Object.fromEntries(files.map((file) => [file.code, fileToSeries(file)]));
  }
  const needed = [...new Set([base, ...codes])].filter((code) => code !== 'EUR');
  const files = await Promise.all(needed.map((code) => loadHistory('ecb', code)));
  const byCode: Record<string, HistoryFile | undefined> = Object.fromEntries(
    files.map((file) => [file.code, file]),
  );
  return Object.fromEntries(codes.map((code) => [code, crossSeries(base, code, byCode)]));
}

export function HistoryPage() {
  const [base, setBase] = createSignal(storedBase());
  const startCodes = initialCodes(storedBase());
  const [codes, setCodes] = createSignal<string[]>(startCodes);
  const [range, setRange] = createSignal<RangeKey>(initialRange());
  const [mode, setMode] = createSignal<'rate' | 'change'>(
    startCodes.length > 1 ? 'change' : 'rate',
  );
  const [nbp] = createResource(loadNbpRecent);
  const [ecb] = createResource(loadEcbRecent);
  const [candidate, setCandidate] = createSignal('');

  const available = createMemo(() => {
    const list =
      base() === NBP_BASE
        ? Object.keys(nbp()?.data.rates ?? {})
        : ['EUR', ...Object.keys(ecb()?.data.rates ?? {})];
    return [...new Set(list)].filter((code) => code !== base()).sort();
  });
  const addable = createMemo(() => available().filter((code) => !codes().includes(code)));

  const [series] = createResource(
    () => ({ base: base(), codes: codes().filter((code) => available().includes(code)) }),
    (key) => loadSeries(key.base, key.codes),
  );

  createEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set('base', base());
    params.set('c', codes().join(','));
    params.set('range', range());
    window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);
  });

  createEffect(() => {
    const first = addable()[0] ?? '';
    if (!addable().includes(candidate())) {
      setCandidate(first);
    }
  });

  const visible = createMemo(() => {
    const loaded = series();
    if (!loaded) {
      return [] as { code: string; data: Observation[] }[];
    }
    const days = RANGE_DAYS[range()];
    return codes()
      .filter((code) => loaded[code]?.length)
      .map((code) => {
        const full = loaded[code] ?? [];
        const last = full.at(-1);
        const data = days && last ? sliceSince(full, shiftDate(last.date, -days)) : full;
        return { code, data };
      });
  });

  const effectiveMode = () => (codes().length > 1 ? mode() : 'rate');
  const scaleOf = (data: Observation[]) => unitFor(data.at(-1)?.value ?? 1);
  const chartSeries = createMemo(() =>
    visible().map(({ code, data }) => {
      const scale = scaleOf(data);
      const shown =
        effectiveMode() === 'change'
          ? rebase(data)
          : data.map((point) => ({ date: point.date, value: point.value * scale }));
      return { name: `${scale > 1 ? `${scale} ` : ''}${code}/${base()}`, data: shown };
    }),
  );
  const format = (value: number) =>
    effectiveMode() === 'change' ? formatPercent(lang, value, 1) : formatRate(lang, value);

  const chooseBase = (code: string) => {
    setBase(code);
    rememberBase(code);
    setCodes((list) => {
      const kept = list.filter((item) => item !== code);
      return kept.length > 0 ? kept : [code === 'EUR' ? 'USD' : 'EUR'];
    });
  };
  const addCode = () => {
    const code = candidate();
    if (code && !codes().includes(code) && codes().length < MAX_CODES) {
      setCodes([...codes(), code]);
      setMode('change');
    }
  };
  const removeCode = (code: string) => {
    if (codes().length > 1) {
      setCodes(codes().filter((item) => item !== code));
    }
  };

  const chartLabel = () =>
    t('history.chartLabel', {
      list: visible()
        .map(({ code, data }) => {
          const first = data[0];
          const last = data.at(-1);
          return first && last
            ? t('history.chartPart', {
                code,
                from: formatDate(lang, first.date),
                to: formatDate(lang, last.date),
                start: formatRate(lang, first.value * scaleOf(data)),
                end: formatRate(lang, last.value * scaleOf(data)),
              })
            : code;
        })
        .join('; '),
    });

  const rangeLabel = (key: RangeKey) => t(`range.${key}`);

  return (
    <>
      <section class="page-head" aria-labelledby="page-title">
        <h1 id="page-title">{t('history.title')}</h1>
        <p class="lede">{t('history.lede')}</p>
      </section>

      <section class="panel" aria-label={t('history.controls')}>
        <div class="controls">
          <CurrencySelect
            id="history-base"
            label={t('today.base')}
            codes={baseOptions(ecb()?.data ?? null)}
            value={base()}
            onChange={chooseBase}
          />
          <div class="field field--inline">
            <label for="history-add">{t('history.add')}</label>
            <div class="field__row">
              <select
                id="history-add"
                value={candidate()}
                disabled={codes().length >= MAX_CODES}
                onChange={(event) => setCandidate(event.currentTarget.value)}
              >
                <For each={addable()}>
                  {(code) => (
                    <option value={code}>
                      {code} {currencyName(lang, code)}
                    </option>
                  )}
                </For>
              </select>
              <button
                type="button"
                class="button"
                disabled={codes().length >= MAX_CODES || !candidate()}
                onClick={addCode}
              >
                {t('history.addButton')}
              </button>
            </div>
            <p class="field__hint">{t('history.max', { count: MAX_CODES })}</p>
          </div>
        </div>
        <ul class="chips" aria-label={t('history.selected')}>
          <For each={codes()}>
            {(code) => (
              <li class="chip">
                <span>
                  {code} <span class="code-name">{currencyName(lang, code)}</span>
                </span>
                <Show when={codes().length > 1}>
                  <button
                    type="button"
                    class="chip__remove"
                    aria-label={t('history.remove', { code })}
                    onClick={() => removeCode(code)}
                  >
                    ×
                  </button>
                </Show>
              </li>
            )}
          </For>
        </ul>
        <div class="controls">
          <Segmented
            legend={t('history.range')}
            options={(Object.keys(RANGE_DAYS) as RangeKey[]).map((key) => ({
              value: key,
              label: rangeLabel(key),
            }))}
            value={range()}
            onChange={setRange}
          />
          <Show when={codes().length > 1}>
            <Segmented
              legend={t('history.mode')}
              options={[
                { value: 'change', label: t('history.mode.change') },
                { value: 'rate', label: t('history.mode.rate') },
              ]}
              value={mode()}
              onChange={setMode}
            />
          </Show>
        </div>
      </section>

      <section class="panel" aria-labelledby="chart-title">
        <h2 id="chart-title">
          {t('history.chartTitle', {
            list: codes().join(', '),
            base: base(),
            range: rangeLabel(range()),
          })}
        </h2>
        <Show
          when={!series.loading && visible().length > 0}
          fallback={<p class="state">{t('state.loading')}</p>}
        >
          <Chart series={chartSeries()} label={chartLabel()} format={format} zoom height={400} />
          <div class="table-scroll" tabindex="0" role="region" aria-labelledby="summary-title">
            <table class="data-table">
              <caption id="summary-title">{t('history.summary')}</caption>
              <thead>
                <tr>
                  <th scope="col">{t('today.col.currency')}</th>
                  <th scope="col" class="num">
                    {t('history.col.start')}
                  </th>
                  <th scope="col" class="num">
                    {t('history.col.end')}
                  </th>
                  <th scope="col" class="num">
                    {t('history.col.change')}
                  </th>
                  <th scope="col" class="num">
                    {t('history.col.low')}
                  </th>
                  <th scope="col" class="num">
                    {t('history.col.high')}
                  </th>
                </tr>
              </thead>
              <tbody>
                <For each={visible()}>
                  {({ code, data }) => {
                    const scale = scaleOf(data);
                    const first = data[0] as Observation;
                    const last = data.at(-1) as Observation;
                    const low = data.reduce(
                      (min, point) => (point.value < min.value ? point : min),
                      first,
                    );
                    const high = data.reduce(
                      (max, point) => (point.value > max.value ? point : max),
                      first,
                    );
                    return (
                      <tr>
                        <th scope="row">
                          {scale > 1 ? `${formatNumber(lang, scale, 0)} ` : ''}
                          {code}
                        </th>
                        <td class="num">
                          {formatRate(lang, first.value * scale)}
                          <span class="cell-date">{formatDate(lang, first.date, 'short')}</span>
                        </td>
                        <td class="num">
                          {formatRate(lang, last.value * scale)}
                          <span class="cell-date">{formatDate(lang, last.date, 'short')}</span>
                        </td>
                        <td class="num">
                          <Change percent={((last.value - first.value) / first.value) * 100} />
                        </td>
                        <td class="num">
                          {formatRate(lang, low.value * scale)}
                          <span class="cell-date">{formatDate(lang, low.date, 'short')}</span>
                        </td>
                        <td class="num">
                          {formatRate(lang, high.value * scale)}
                          <span class="cell-date">{formatDate(lang, high.date, 'short')}</span>
                        </td>
                      </tr>
                    );
                  }}
                </For>
              </tbody>
            </table>
          </div>
          <MonthlyTable
            caption={t('history.tableCaption', { base: base() })}
            columns={visible().map(
              ({ code, data }) => `${scaleOf(data) > 1 ? `${scaleOf(data)} ` : ''}${code}`,
            )}
            series={visible().map(({ data }) =>
              data.map((point) => ({ date: point.date, value: point.value * scaleOf(data) })),
            )}
            format={(value) => formatRate(lang, value)}
          />
        </Show>
        <SourceNote
          source={base() === NBP_BASE ? t('source.nbp') : t('source.ecb')}
          reference={base() === NBP_BASE ? t('source.tableAHistory') : undefined}
          date={visible()[0]?.data.at(-1)?.date ?? ''}
          live={false}
          checkedAt={null}
          archive
          derived={base() === NBP_BASE ? undefined : t('source.crossNote', { base: base() })}
        />
      </section>
    </>
  );
}
