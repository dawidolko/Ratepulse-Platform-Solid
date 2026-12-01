/**
 * A line chart on Apache ECharts, loaded on demand.
 *
 * The chart itself is a picture for sighted readers: it carries a text
 * description, and every page that uses it also prints the key numbers and
 * offers the data as a table. Colours come from the CSS tokens, so the chart
 * redraws when the theme changes.
 */

import { createEffect, onCleanup, onMount } from 'solid-js';
import { lang } from '../app-state.ts';
import { formatDate } from '../lib/format.ts';
import type { Observation } from '../lib/stats.ts';
import { cssVar, theme } from '../lib/theme.ts';

export interface ChartSeries {
  name: string;
  data: Observation[];
}

export interface ChartProps {
  series: ChartSeries[];
  label: string;
  format: (value: number) => string;
  zoom?: boolean;
  height?: number;
}

type EChartsInstance = ReturnType<typeof import('../lib/echarts.ts').init>;

export function Chart(props: ChartProps) {
  let container: HTMLDivElement | undefined;
  let chart: EChartsInstance | null = null;
  let resizeObserver: ResizeObserver | null = null;

  const option = () => {
    theme();
    const colors = [1, 2, 3, 4].map((index) => cssVar(`--series-${index}`));
    const ink = cssVar('--ink-soft');
    const line = cssVar('--line');
    const panel = cssVar('--panel');
    const font = cssVar('--font-mono');
    return {
      animation: false,
      color: colors,
      aria: { enabled: true, label: { description: props.label } },
      textStyle: { fontFamily: font, color: ink },
      grid: {
        left: 8,
        right: 16,
        top: props.series.length > 1 ? 40 : 16,
        bottom: props.zoom ? 64 : 28,
        containLabel: true,
      },
      legend: {
        show: props.series.length > 1,
        top: 0,
        left: 0,
        textStyle: { color: ink },
        icon: 'roundRect',
      },
      tooltip: {
        trigger: 'axis',
        backgroundColor: panel,
        borderColor: line,
        textStyle: { color: cssVar('--ink'), fontFamily: font },
        valueFormatter: (value: unknown) => (typeof value === 'number' ? props.format(value) : ''),
      },
      xAxis: {
        type: 'time',
        axisLine: { lineStyle: { color: line } },
        axisLabel: { color: ink, hideOverlap: true },
        splitLine: { show: false },
      },
      yAxis: {
        type: 'value',
        scale: true,
        axisLabel: { color: ink, formatter: (value: number) => props.format(value) },
        splitLine: { lineStyle: { color: line, type: 'dashed' } },
      },
      dataZoom: props.zoom
        ? [
            { type: 'inside', filterMode: 'none' },
            {
              type: 'slider',
              height: 24,
              bottom: 8,
              borderColor: line,
              textStyle: { color: ink },
              labelFormatter: (value: number) =>
                formatDate(lang, new Date(value).toISOString().slice(0, 10), 'short'),
            },
          ]
        : [],
      series: props.series.map((series) => ({
        name: series.name,
        type: 'line',
        showSymbol: false,
        sampling: 'lttb',
        lineStyle: { width: 2 },
        data: series.data.map((point) => [point.date, point.value]),
      })),
    };
  };

  onMount(async () => {
    const { init } = await import('../lib/echarts.ts');
    if (!container) {
      return;
    }
    chart = init(container, undefined, { renderer: 'canvas' });
    chart.setOption(option(), true);
    resizeObserver = new ResizeObserver(() => chart?.resize());
    resizeObserver.observe(container);
  });

  createEffect(() => {
    const next = option();
    chart?.setOption(next, true);
  });

  onCleanup(() => {
    resizeObserver?.disconnect();
    chart?.dispose();
  });

  return (
    <div
      ref={container}
      class="chart"
      role="img"
      aria-label={props.label}
      style={{ height: `${props.height ?? 360}px` }}
    />
  );
}
