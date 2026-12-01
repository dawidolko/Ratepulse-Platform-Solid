/**
 * Theme tests: the system preference is followed on the first visit, a
 * chosen theme is applied before the first paint and survives navigation
 * and a language switch, and the toggle names the theme it switches to.
 */

import { chromium } from 'playwright';
import { BASE, check, newContext } from './helpers.mjs';

const failures = [];
const browser = await chromium.launch();

for (const scheme of ['light', 'dark']) {
  const context = await newContext(browser, { colorScheme: scheme });
  const page = await context.newPage();
  await page.goto(`${BASE}/`);
  const theme = await page.evaluate(() => document.documentElement.dataset.theme);
  check(theme === scheme, `follows the system ${scheme} preference`, failures);
  await context.close();
}

const context = await newContext(browser, { colorScheme: 'dark' });
const page = await context.newPage();
await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
const toggle = page.getByRole('button', { name: 'Włącz jasny motyw' });
check((await toggle.count()) === 1, 'the toggle names the theme it switches to', failures);
await toggle.click();
check(
  (await page.evaluate(() => document.documentElement.dataset.theme)) === 'light',
  'clicking the toggle switches to light',
  failures,
);

await page.goto(`${BASE}/zloto/`);
const early = await page.evaluate(() => document.documentElement.dataset.theme);
check(early === 'light', 'the choice is applied on the next page', failures);

await page.getByRole('link', { name: 'English version' }).click();
await page.waitForURL(/\/en\/gold\/$/);
check(
  (await page.evaluate(() => document.documentElement.dataset.theme)) === 'light',
  'the choice survives a language switch',
  failures,
);
check(
  (await page.evaluate(() => document.documentElement.lang)) === 'en',
  'the English page declares lang="en"',
  failures,
);

const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
check(background === 'rgb(238, 243, 239)', 'the light paper background is painted', failures);

await context.close();
await browser.close();

console.log(failures.length === 0 ? '\nTheme tests passed.' : `\n${failures.length} failure(s).`);
process.exit(failures.length > 0 ? 1 : 0);
