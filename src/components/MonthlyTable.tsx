/**
 * The chart's data as a table: the last value of every month, newest first,
 * one column per series. It sits in a closed disclosure under each chart so
 * keyboard and screen reader users get the same numbers as the picture.
 */

import { For, Show, createMemo } from 'solid-js';
import { lang, t } from '../app-state.ts';
import { formatMonth } from '../lib/format.ts';
import type { Observation } from '../lib/stats.ts';
import { monthlyTable } from '../lib/stats.ts';
import { Pager, createPager } from './Pager.tsx';

export function MonthlyTable(props: {
  caption: string;
  columns: string[];
  series: Observation[][];
  format: (value: number) => string;
  id?: string;
}) {
  const rows = createMemo(() => monthlyTable(props.series));
  const id = () => props.id ?? 'months';
  const pager = createPager(id(), () => rows().length, 10);
  const pageRows = createMemo(() => rows().slice(pager.from() - 1, pager.to()));
  return (
    <details class="table-disclosure" open={pager.page() > 1 || undefined}>
      <summary>{t('chart.table')}</summary>
      <div class="table-scroll" tabindex="0" role="region" aria-label={props.caption}>
        <table class="data-table">
          <caption>{props.caption}</caption>
          <thead>
            <tr>
              <th scope="col">{t('chart.month')}</th>
              <For each={props.columns}>{(column) => <th scope="col">{column}</th>}</For>
            </tr>
          </thead>
          <tbody>
            <For each={pageRows()}>
              {(row) => (
                <tr>
                  <th scope="row">{formatMonth(lang, row.month)}</th>
                  <For each={row.values}>
                    {(value) => (
                      <td class="num">
                        <Show when={value !== null} fallback={'–'}>
                          {props.format(value as number)}
                        </Show>
                      </td>
                    )}
                  </For>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </div>
      <Pager pager={pager} id={id()} label={t('pager.label', { name: props.caption })} />
    </details>
  );
}
