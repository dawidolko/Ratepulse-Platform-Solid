/**
 * Where today's rate sits between the lowest and highest value of a window.
 * The bar is drawn for sighted readers; the same facts are written out as
 * text next to it (the low, the high and a plain-language verdict).
 */

import { Show } from 'solid-js';
import { lang, t } from '../app-state.ts';
import { formatRate } from '../lib/format.ts';
import type { WindowContext } from '../lib/stats.ts';
import { standing } from '../lib/stats.ts';

export function RangeBar(props: {
  context: WindowContext | null;
  scale?: number;
  compact?: boolean;
}) {
  const scale = () => props.scale ?? 1;
  return (
    <Show when={props.context} fallback={<span class="muted">{t('context.none')}</span>}>
      {(context) => (
        <div class={`range ${props.compact ? 'range--compact' : ''}`}>
          <div class="range__track" aria-hidden="true">
            <span
              class={`range__marker range__marker--${standing(context())}`}
              style={{ left: `${(context().position * 100).toFixed(1)}%` }}
            />
          </div>
          <div class="range__ends">
            <span>
              <span class="visually-hidden">{t('context.low')} </span>
              {formatRate(lang, context().min.value * scale())}
            </span>
            <span>
              <span class="visually-hidden">{t('context.high')} </span>
              {formatRate(lang, context().max.value * scale())}
            </span>
          </div>
          <p class="range__verdict">
            {t(`context.standing.${standing(context())}`, { days: context().days })}
          </p>
        </div>
      )}
    </Show>
  );
}
