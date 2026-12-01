/**
 * Accessibility audit with axe (WCAG 2.0, 2.1 and 2.2, levels A and AA).
 *
 * Runs against a page of every kind in both themes, because a contrast
 * failure can exist in one theme only, plus a phone-width pass of the home
 * page and the chart pages with their data tables opened. Passing is a floor,
 * not a certificate: keyboard order and wording still need a person.
 *
 *   npm run build && npm run serve
 *   node tests/a11y.spec.mjs
 */

import { AxeBuilder } from '@axe-core/playwright';
import { chromium } from 'playwright';
import { BASE, newContext } from './helpers.mjs';

const PAGES = [
  '/',
  '/en/',
  '/historia/',
  '/en/history/?base=USD&c=EUR,PLN,GBP&range=5y',
  '/zloto/',
  '/en/gold/',
  '/podroz/',
  '/en/trip/',
  '/obserwowane/',
  '/waluta/eur/',
  '/waluta/huf/',
  '/en/currency/usd/',
  '/en/currency/clp/',
  '/o-danych/',
  '/en/data/',
  '/wsparcie/',
  '/dostepnosc/',
  '/en/accessibility/',
  '/404.html',
];

const browser = await chromium.launch();
let violations = 0;

async function audit(context, path, label) {
  const page = await context.newPage();
  await page.goto(BASE + path, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  for (const details of await page.locator('details').all()) {
    await details.evaluate((element) => element.setAttribute('open', ''));
  }
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .exclude('.a11y-panel')
    .analyze();
  if (result.violations.length > 0) {
    violations += result.violations.length;
    console.log(`\n[${label}] ${path}`);
    for (const violation of result.violations) {
      console.log(`  ${violation.impact?.toUpperCase()} ${violation.id}: ${violation.help}`);
      for (const node of violation.nodes.slice(0, 3)) {
        console.log(`     ${node.target.join(' ')}`);
      }
    }
  }
  await page.close();
}

for (const theme of ['light', 'dark']) {
  const context = await newContext(browser, { colorScheme: theme });
  for (const path of PAGES) {
    await audit(context, path, theme);
  }
  await context.close();
}

const phone = await newContext(browser, { viewport: { width: 360, height: 780 } });
for (const path of ['/', '/historia/', '/podroz/']) {
  await audit(phone, path, '360px');
}
await phone.close();
await browser.close();

console.log(
  violations === 0
    ? `\nNo WCAG A/AA violations across ${PAGES.length} pages in both themes and at 360 px.`
    : `\n${violations} violation group(s) found.`,
);
process.exit(violations > 0 ? 1 : 0);
