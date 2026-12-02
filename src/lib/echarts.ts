/**
 * The tree-shaken ECharts build: line charts with a grid, tooltip, legend,
 * zoom and the ARIA description module, drawn on canvas. Imported lazily, so
 * the home page never downloads it. The Polish locale gives the time axis and
 * the built-in labels Polish month and weekday names on the Polish pages.
 */

import { LineChart } from 'echarts/charts';
import {
  AriaComponent,
  DataZoomComponent,
  GridComponent,
  LegendComponent,
  TooltipComponent,
} from 'echarts/components';
import { init, registerLocale, use } from 'echarts/core';
import langPL from 'echarts/i18n/langPL-obj.js';
import { CanvasRenderer } from 'echarts/renderers';

use([
  LineChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
  AriaComponent,
  CanvasRenderer,
]);

registerLocale('PL', langPL);

export { init };
