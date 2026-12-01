/**
 * Interaction tests on the built site with the snapshot data: the rate
 * board and its base switch, the search, the history chart controls, the
 * trip calculator, the rate watch round trip, the mobile menu, the currency
 * page and the support links.
 */

import { chromium } from 'playwright';
import { BASE, check, newContext } from './helpers.mjs';

const failures = [];
const browser = await chromium.launch();
const context = await newContext(browser);
const page = await context.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));

await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
const rows = page.locator('table.rates tbody tr');
check((await rows.count()) >= 30, 'the board lists every table A currency', failures);
check(
  (await rows.first().locator('th').innerText()).includes('EUR'),
  'the euro comes first for the złoty base',
  failures,
);
check(
  (await page.locator('.source-note').first().innerText()).includes('233/A/NBP/2026') ||
    (await page.locator('.source-note').first().innerText()).includes('/A/NBP/'),
  'the source note names the NBP table',
  failures,
);

await page.getByLabel('Znajdź walutę').fill('frank');
check((await rows.count()) === 1, 'searching by name narrows the board', failures);
await page.getByLabel('Znajdź walutę').fill('');

await page.getByLabel('Twoja waluta').selectOption('EUR');
await page.waitForTimeout(200);
check(
  (await page.locator('h2#board-title').innerText()).includes('EUR'),
  'switching the base to EUR rebuilds the board',
  failures,
);
check(
  (await page.locator('.source-note').first().innerText()).includes('Europejski Bank Centralny'),
  'an ECB base names the ECB as the source',
  failures,
);
await page.getByRole('radio', { name: '1 rok', exact: true }).check();
check(
  (await page.locator('table.rates thead').innerText()).includes('365'),
  'the window switch changes the context column',
  failures,
);
await page.getByLabel('Twoja waluta').selectOption('PLN');

await page.goto(`${BASE}/historia/?base=PLN&c=EUR&range=1y`, { waitUntil: 'networkidle' });
await page.waitForSelector('.chart canvas', { timeout: 10000 });
check(true, 'the history chart draws', failures);
await page.getByLabel('Dodaj walutę').selectOption('USD');
await page.getByRole('button', { name: 'Dodaj', exact: true }).click();
await page.waitForFunction(() => location.search.includes('USD'));
check(
  (await page.locator('ul.chips li').count()) === 2,
  'a second currency can be added and is kept in the address',
  failures,
);
await page.getByRole('button', { name: 'Usuń USD z wykresu' }).click();
check((await page.locator('ul.chips li').count()) === 1, 'a currency can be removed', failures);
await page.getByRole('radio', { name: 'Całość', exact: true }).check();
await page.waitForFunction(() => location.search.includes('range=max'));
const start = await page.locator('table.data-table tbody td').first().innerText();
check(start.includes('2002'), 'the full range starts at the first NBP fixing in 2002', failures);

await page.goto(`${BASE}/podroz/`, { waitUntil: 'networkidle' });
await page.getByLabel('Twoja waluta').selectOption('PLN');
await page.getByLabel('Budżet w PLN').fill('5000');
await page.waitForSelector('.trip__big');
const result = await page.locator('.trip__big').innerText();
check(result.includes('EUR'), 'the trip calculator converts a budget into euro', failures);
await page.getByLabel('Budżet w PLN').fill('abc');
check(
  (await page.getByLabel('Budżet w PLN').getAttribute('aria-invalid')) === 'true',
  'an invalid amount is flagged',
  failures,
);
check(
  (await page.locator('.field__hint .error').innerText()).length > 0,
  'an invalid amount explains how to fix it',
  failures,
);

await page.goto(`${BASE}/obserwowane/`, { waitUntil: 'networkidle' });
await page.getByLabel('Obserwowana waluta').selectOption('EUR');
await page.getByRole('radio', { name: 'na poziomie lub poniżej', exact: true }).check();
await page.getByLabel(/^Poziom/).fill('100');
await page.getByRole('button', { name: 'Dodaj obserwację' }).click();
check(
  (await page.locator('.status').innerText()).includes('EUR/PLN'),
  'adding a watch is confirmed in a status message',
  failures,
);
await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
check(
  (await page.locator('.alert[role="status"]').count()) === 1,
  'a crossed watch is announced on Today',
  failures,
);
check(
  (await page.locator('tr.is-watched').count()) === 1,
  'the crossed currency is highlighted',
  failures,
);
await page.goto(`${BASE}/obserwowane/`, { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'Usuń obserwację EUR/PLN' }).click();
check(
  (await page.evaluate(() => localStorage.getItem('ratepulse-watches'))) === '[]',
  'removing a watch clears it from storage',
  failures,
);

await page.goto(`${BASE}/waluta/eur/`, { waitUntil: 'networkidle' });
check(
  (await page.locator('#buy-title').count()) === 1,
  'the euro page shows the NBP buy and sell rates',
  failures,
);
check(
  (await page.locator('.verdict').innerText()).includes('%'),
  'the euro page answers whether today is a good day to buy',
  failures,
);
await page.goto(`${BASE}/waluta/xyz/`, { waitUntil: 'networkidle' });
check(
  (await page.locator('h1').innerText()).includes('nie istnieje'),
  'an unknown currency shows the not-found page',
  failures,
);

const sponsors = page.locator('footer a[href="https://github.com/sponsors/dawidolko"]');
check((await sponsors.count()) === 1, 'the footer links to GitHub Sponsors', failures);
check(
  (await page.locator('a[href*="patronite"]').count()) === 0,
  'Patronite is hidden while its address is not set',
  failures,
);

const mobile = await newContext(browser, { viewport: { width: 360, height: 760 } });
const phone = await mobile.newPage();
await phone.goto(`${BASE}/`, { waitUntil: 'networkidle' });
const menu = phone.getByRole('button', { name: 'Menu' });
check(
  (await phone.locator('#site-nav').isVisible()) === false,
  'the menu is closed on a phone',
  failures,
);
await menu.click();
check(
  (await menu.getAttribute('aria-expanded')) === 'true',
  'the menu button reports it is open',
  failures,
);
check(await phone.locator('#site-nav').isVisible(), 'the menu opens', failures);
await phone.keyboard.press('Escape');
check((await phone.locator('#site-nav').isVisible()) === false, 'Escape closes the menu', failures);
const overflow = await phone.evaluate(
  () => document.documentElement.scrollWidth - window.innerWidth,
);
check(overflow <= 0, 'no horizontal scrolling at 360 px', failures);
for (const path of ['/', '/historia/?base=PLN&c=EUR,USD&range=1y']) {
  await phone.setViewportSize({ width: 320, height: 640 });
  await phone.goto(BASE + path, { waitUntil: 'networkidle' });
  const spill = await phone.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  check(spill <= 0, `no horizontal scrolling at 320 px on ${path}`, failures);
}
await mobile.close();

check(errors.length === 0, `no script errors (${errors.join(' | ')})`, failures);

await context.close();
await browser.close();
console.log(
  failures.length === 0 ? '\nInteraction tests passed.' : `\n${failures.length} failure(s).`,
);
process.exit(failures.length > 0 ? 1 : 0);
