/**
 * The pulse line: the real last three months of the lead currency, drawn as
 * a trace across the page, ending in a dot that beats in the colour of the
 * latest change. It draws itself once on load; with reduced motion it is
 * simply there. The figures it shows are printed beside it as text.
 */

import { createMemo } from 'solid-js';
import type { Observation } from '../lib/stats.ts';

const WIDTH = 1000;
const HEIGHT = 160;

export function pulsePoints(series: Observation[]): { path: string; end: [number, number] } {
  if (series.length < 2) {
    return { path: `M0 ${HEIGHT / 2}H${WIDTH}`, end: [WIDTH, HEIGHT / 2] };
  }
  let min = Infinity;
  let max = -Infinity;
  for (const point of series) {
    min = Math.min(min, point.value);
    max = Math.max(max, point.value);
  }
  const span = max - min || 1;
  const step = (WIDTH - 24) / (series.length - 1);
  const coords = series.map((point, index): [number, number] => [
    index * step,
    HEIGHT - 16 - ((point.value - min) / span) * (HEIGHT - 32),
  ]);
  const path = coords
    .map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join('');
  return { path, end: coords.at(-1) as [number, number] };
}

export function PulseLine(props: { series: Observation[]; trend: 'up' | 'down' | 'flat' }) {
  const shape = createMemo(() => pulsePoints(props.series));
  return (
    <svg
      class={`pulse pulse--${props.trend}`}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path class="pulse__trace" d={shape().path} pathLength="1" />
      <circle class="pulse__ring" cx={shape().end[0]} cy={shape().end[1]} r="9" />
      <circle class="pulse__dot" cx={shape().end[0]} cy={shape().end[1]} r="5" />
    </svg>
  );
}
