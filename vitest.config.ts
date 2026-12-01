/**
 * Vitest configuration: the pure logic in src/lib, the shared route and
 * translation modules, and the data job parsers, all without a browser.
 */

import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
});
