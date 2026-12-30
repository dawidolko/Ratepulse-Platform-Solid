/**
 * A line chart on Apache ECharts, loaded on demand.
 *
 * The chart itself is a picture for sighted readers: it carries a text
 * description, and every page that uses it also prints the key numbers and
 * offers the data as a table. Colours come from the CSS tokens, so the chart
 * redraws when the theme changes.
 */

import { createEffect, onCleanup, onMount } from 'solid-js';
import { lang, t } from '../app-state.ts';
import { ExpandIcon, MinusIcon, PlusIcon, ResetIcon } from './Icons.tsx';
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
  let frame: HTMLDivElement | undefined;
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
        axisPointer: {
          label: {
            formatter: (params: { value: unknown }) =>
              formatDate(lang, new Date(Number(params.value)).toISOString().slice(0, 10)),
          },
        },
        splitLine: { show: false },
      },
      yAxis: {
        type: 'value',
        scale: true,
        axisLabel: { color: ink, formatter: (value: number) => props.format(value) },
        splitLine: { lineStyle: { color: line, type: 'dashed' } },
      },
      dataZoom: [
        { type: 'inside', filterMode: 'none' },
        ...(props.zoom
          ? [
              {
                type: 'slider',
                height: 24,
                bottom: 8,
                borderColor: line,
                backgroundColor: 'transparent',
                fillerColor: cssVar('--accent-tint'),
                dataBackground: {
                  lineStyle: { color: ink, opacity: 0.6 },
                  areaStyle: { color: line, opacity: 0.6 },
                },
                selectedDataBackground: {
                  lineStyle: { color: cssVar('--accent') },
                  areaStyle: { color: cssVar('--accent-tint'), opacity: 1 },
                },
                handleStyle: { color: panel, borderColor: cssVar('--accent') },
                moveHandleStyle: { color: line },
                emphasis: {
                  handleStyle: { color: panel, borderColor: cssVar('--ink') },
                  moveHandleStyle: { color: ink },
                },
                brushStyle: { color: cssVar('--accent-tint') },
                textStyle: { color: ink },
                labelFormatter: (value: number) =>
                  formatDate(lang, new Date(value).toISOString().slice(0, 10), 'short'),
              },
            ]
          : []),
      ],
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
    chart = init(container, undefined, {
      renderer: 'canvas',
      locale: lang === 'pl' ? 'PL' : 'EN',
    });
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

  const zoomBy = (factor: number) => {
    const current = (chart?.getOption() as { dataZoom?: { start: number; end: number }[] })
      ?.dataZoom?.[0];
    if (!chart || !current) {
      return;
    }
    const middle = (current.start + current.end) / 2;
    const half = Math.min(50, Math.max(1, ((current.end - current.start) / 2) * factor));
    chart.dispatchAction({
      type: 'dataZoom',
      start: Math.max(0, middle - half),
      end: Math.min(100, middle + half),
    });
  };
  const reset = () => chart?.dispatchAction({ type: 'dataZoom', start: 0, end: 100 });
  const fullscreen = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void frame?.requestFullscreen();
    }
  };

  return (
    <div class="chart-frame" ref={frame}>
      <div class="chart-tools" role="group" aria-label={t('chart.controls')}>
        <button type="button" class="chart-tool" onClick={() => zoomBy(0.5)}>
          <PlusIcon size={16} />
          <span class="chart-tool__label">{t('chart.zoomIn')}</span>
        </button>
        <button type="button" class="chart-tool" onClick={() => zoomBy(2)}>
          <MinusIcon size={16} />
          <span class="chart-tool__label">{t('chart.zoomOut')}</span>
        </button>
        <button type="button" class="chart-tool" onClick={reset}>
          <ResetIcon size={16} />
          <span class="chart-tool__label">{t('chart.reset')}</span>
        </button>
        <button type="button" class="chart-tool" onClick={fullscreen}>
          <ExpandIcon size={16} />
          <span class="chart-tool__label">{t('chart.fullscreen')}</span>
        </button>
      </div>
      <div
        ref={container}
        class="chart"
        role="img"
        aria-label={props.label}
        style={{ height: `${props.height ?? 360}px` }}
      />
    </div>
  );
}
