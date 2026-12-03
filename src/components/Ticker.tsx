/**
 * The ticker under the header: the main currencies against the złoty from
 * the latest NBP table A, each with its change from the previous fixing.
 * It is a static row of links, not a moving tape, so nothing scrolls on its
 * own; narrow screens show fewer pairs. The row keeps its height while the
 * data loads, so the page below never jumps.
 */

import { For, Show, createResource } from 'solid-js';
import { lang, t } from '../app-state.ts';
import { loadNbpRecent } from '../lib/data.ts';
import type { WideSnapshot } from '../lib/board.ts';
import { formatDate, formatRate, unitFor } from '../lib/format.ts';
import { currencyPath } from '../routes.ts';
import { Change } from './Change.tsx';

const PAIRS = ['EUR', 'USD', 'CHF', 'GBP', 'CZK', 'NOK', 'SEK', 'JPY', 'HUF'];

interface Quote {
  code: string;
  unit: number;
  value: number;
  percent: number;
}

function quotesOf(snapshot: WideSnapshot): Quote[] {
  return PAIRS.flatMap((code) => {
    const values = (snapshot.rates[code] ?? []).filter(
      (value): value is number => typeof value === 'number',
    );
    const last = values.at(-1);
    const previous = values.at(-2);
    if (last === undefined) {
      return [];
    }
    const unit = unitFor(last);
    const percent = previous ? ((last - previous) / previous) * 100 : 0;
    return [{ code, unit, value: last * unit, percent }];
  });
}

export function Ticker() {
  const [nbp] = createResource(loadNbpRecent);
  return (
    <div class="ticker">
      <div class="ticker__inner">
        <Show when={nbp()} fallback={<p class="ticker__stamp">{t('ticker.loading')}</p>}>
          {(loaded) => (
            <>
              <p class="ticker__stamp">
                {t('ticker.stamp', {
                  date: formatDate(lang, loaded().data.last, 'short'),
                })}
              </p>
              <ul class="ticker__list" aria-label={t('ticker.label')}>
                <For each={quotesOf(loaded().data)}>
                  {(quote) => (
                    <li>
                      <a class="ticker__item" href={currencyPath(lang, quote.code)}>
                        <span class="ticker__code">
                          {quote.unit > 1 ? `${quote.unit} ` : ''}
                          {quote.code}
                        </span>
                        <span class="ticker__value">{formatRate(lang, quote.value)}</span>
                        <Change percent={quote.percent} />
                      </a>
                    </li>
                  )}
                </For>
              </ul>
            </>
          )}
        </Show>
      </div>
    </div>
  );
}
