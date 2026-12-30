/**
 * Accessibility audit with axe (WCAG 2.0, 2.1 and 2.2, levels A and AA).
 *
 * Runs against a page of every kind in both themes, because a contrast
 * failure can exist in one theme only, plus a phone-width pass of the home
 * page and the chart pages with their data tables and questions opened, and a
 * pass over every kind of popup while it is open: picker, select, explanation
 * and menu. Passing is a floor, not a certificate: keyboard order and wording
 * still need a person.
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
  '/history/',
  '/en/history/?base=USD&c=EUR,PLN,GBP&range=5y',
  '/gold/',
  '/en/gold/',
  '/trip/',
  '/en/trip/',
  '/watch/',
  '/currency/eur/',
  '/currency/huf/',
  '/en/currency/usd/',
  '/en/currency/clp/',
  '/data/',
  '/en/data/',
  '/support/',
  '/accessibility/',
  '/en/accessibility/',
  '/404.html',
];

const browser = await chromium.launch();
let violations = 0;

const POPUPS = [
  { path: '/', open: '#header-base', shown: '.picker-popup' },
  { path: '/trip/', open: '.trip__form .picker', shown: '.picker-popup' },
  { path: '/', open: '.board__sort button', shown: '[role="listbox"]', phone: true },
  { path: '/', open: '#board .help', shown: '.help-popup' },
  { path: '/', open: '#menu-button', shown: '#site-drawer', phone: true },
];

async function audit(context, path, label, popup) {
  const page = await context.newPage();
  await page.goto(BASE + path, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  for (const details of await page.locator('details').all()) {
    await details.evaluate((element) => element.setAttribute('open', ''));
  }
  for (const question of await page.locator('.questions__item button').all()) {
    await question.click();
  }
  if (popup) {
    await page.locator(popup.open).first().click();
    await page.locator(popup.shown).first().waitFor();
    await page.waitForTimeout(200);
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
  for (const popup of POPUPS.filter((item) => !item.phone)) {
    await audit(context, popup.path, `${theme}, ${popup.shown} open`, popup);
  }
  await context.close();
}

const phone = await newContext(browser, { viewport: { width: 360, height: 780 } });
for (const path of ['/', '/history/', '/trip/']) {
  await audit(phone, path, '360px');
}
for (const popup of POPUPS) {
  await audit(phone, popup.path, `360px, ${popup.shown} open`, popup);
}
await phone.close();
await browser.close();

console.log(
  violations === 0
    ? `\nNo WCAG A/AA violations across ${PAGES.length} pages in both themes, at 360 px and with the popups open.`
    : `\n${violations} violation group(s) found.`,
);
process.exit(violations > 0 ? 1 : 0);
