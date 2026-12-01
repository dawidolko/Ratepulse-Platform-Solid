/**
 * Takes the README screenshots from the built site: desktop views in both
 * themes and phone views, saved as WebP in docs/screenshots/. The pages run
 * as a visitor sees them, including the live check with NBP and the ECB.
 * Start the server first.
 *
 *   npm run build && npm run serve
 *   node .tools/scripts/screenshots.mjs
 */

import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import sharp from 'sharp';

const BASE = process.env.TEST_BASE_URL ?? 'http://localhost:4173';
const DESKTOP = { width: 1280, height: 860 };
const PHONE = { width: 390, height: 800 };

const SHOTS = [
  { name: 'today-dark', path: '/en/', theme: 'dark', viewport: DESKTOP },
  { name: 'today-light', path: '/en/', theme: 'light', viewport: DESKTOP },
  {
    name: 'history-dark',
    path: '/en/history/?base=PLN&c=EUR,USD,CHF&range=5y',
    theme: 'dark',
    viewport: DESKTOP,
  },
  { name: 'currency-light', path: '/en/currency/eur/', theme: 'light', viewport: DESKTOP },
  { name: 'gold-dark', path: '/en/gold/', theme: 'dark', viewport: DESKTOP },
  { name: 'trip-light', path: '/en/trip/', theme: 'light', viewport: DESKTOP },
  { name: 'data-light', path: '/en/data/', theme: 'light', viewport: DESKTOP },
  { name: 'watch-dark', path: '/en/watch/', theme: 'dark', viewport: DESKTOP },
  { name: 'mobile-dark', path: '/', theme: 'dark', viewport: PHONE },
  { name: 'mobile-light', path: '/trip/', theme: 'light', viewport: PHONE },
];

await mkdir('docs/screenshots', { recursive: true });
const browser = await chromium.launch();
for (const shot of SHOTS) {
  const context = await browser.newContext({
    viewport: shot.viewport,
    colorScheme: shot.theme,
    reducedMotion: 'reduce',
    deviceScaleFactor: shot.viewport === PHONE ? 2 : 1,
  });
  const page = await context.newPage();
  await page.goto(BASE + shot.path, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);
  await sharp(await page.screenshot({ type: 'png' }))
    .webp({ quality: 84 })
    .toFile(`docs/screenshots/${shot.name}.webp`);
  await context.close();
  console.log(`docs/screenshots/${shot.name}.webp`);
}
await browser.close();
