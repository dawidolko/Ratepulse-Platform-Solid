/**
 * Type for the ECharts locale object files, which ship without their own
 * declarations: a plain object that registerLocale accepts.
 */

declare module 'echarts/i18n/langPL-obj.js' {
  import type { registerLocale } from 'echarts/core';
  const locale: Parameters<typeof registerLocale>[1];
  export default locale;
}
