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

export function MonthlyTable(props: {
  caption: string;
  columns: string[];
  series: Observation[][];
  format: (value: number) => string;
}) {
  const rows = createMemo(() => monthlyTable(props.series));
  return (
    <details class="table-disclosure">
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
            <For each={rows()}>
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
    </details>
  );
}
