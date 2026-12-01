/**
 * A change in percent with its direction. Colour is never the only signal:
 * the arrow and the sign of the number carry the same meaning.
 */

import { lang } from '../app-state.ts';
import { formatPercent } from '../lib/format.ts';
import { ArrowIcon } from './Icons.tsx';

export function direction(value: number): 'up' | 'down' | 'flat' {
  if (Math.abs(value) < 0.005) {
    return 'flat';
  }
  return value > 0 ? 'up' : 'down';
}

export function Change(props: { percent: number; class?: string }) {
  return (
    <span class={`change change--${direction(props.percent)} ${props.class ?? ''}`}>
      <ArrowIcon direction={direction(props.percent)} size={14} />
      <span>{formatPercent(lang, props.percent)}</span>
    </span>
  );
}
