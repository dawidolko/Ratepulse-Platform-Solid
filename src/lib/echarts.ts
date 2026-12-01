/**
 * The tree-shaken ECharts build: line charts with a grid, tooltip, legend,
 * zoom and the ARIA description module, drawn on canvas. Imported lazily, so
 * the home page never downloads it.
 */

import { LineChart } from 'echarts/charts';
import {
  AriaComponent,
  DataZoomComponent,
  GridComponent,
  LegendComponent,
  TooltipComponent,
} from 'echarts/components';
import { init, use } from 'echarts/core';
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

export { init };
