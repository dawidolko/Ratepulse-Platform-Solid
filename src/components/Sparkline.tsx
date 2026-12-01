/**
 * A small trend line drawn as SVG. It is decorative: the numbers it shows are
 * always also in the surrounding text, so it is hidden from assistive tech.
 */

import { createMemo } from 'solid-js';
import type { Observation } from '../lib/stats.ts';

export function sparkPath(series: Observation[], width: number, height: number): string {
  if (series.length < 2) {
    return '';
  }
  let min = Infinity;
  let max = -Infinity;
  for (const point of series) {
    min = Math.min(min, point.value);
    max = Math.max(max, point.value);
  }
  const span = max - min || 1;
  const step = width / (series.length - 1);
  return series
    .map((point, index) => {
      const x = (index * step).toFixed(1);
      const y = (height - 2 - ((point.value - min) / span) * (height - 4)).toFixed(1);
      return `${index === 0 ? 'M' : 'L'}${x} ${y}`;
    })
    .join('');
}

export function Sparkline(props: { series: Observation[]; trend: 'up' | 'down' | 'flat' }) {
  const path = createMemo(() => sparkPath(props.series, 120, 32));
  return (
    <svg
      class={`spark spark--${props.trend}`}
      viewBox="0 0 120 32"
      width="120"
      height="32"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path d={path()} fill="none" stroke="currentColor" stroke-width="1.6" />
    </svg>
  );
}
