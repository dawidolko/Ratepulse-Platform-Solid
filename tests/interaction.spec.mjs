/**
 * Interaction tests on the built site with the snapshot data: the rate
 * board with its short view, sorting, search and base switch, the searchable
 * currency picker with the keyboard, the tabs, the questions, the term
 * explanations, the history chart controls, the trip calculator, the rate
 * watch round trip, the mobile menu, the currency page, the support links, the
 * header support menu, the hidden install button and the floating buttons on a
 * phone.
 */

import { chromium } from 'playwright';
import { BASE, check, newContext, pick } from './helpers.mjs';

const failures = [];
const browser = await chromium.launch();
const context = await newContext(browser);
const page = await context.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));

await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
const rows = page.locator('table.rates tbody tr');
const base = page.locator('#header-base');
check((await rows.count()) === 12, 'the board starts with the twelve main currencies', failures);
await page.getByRole('button', { name: /^Pokaż wszystkie waluty/ }).click();
check((await rows.count()) >= 30, 'the board lists every table A currency', failures);
check(page.url().includes('board=all'), 'the full board is kept in the address', failures);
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

const changeHeader = page.locator('table.rates thead th').nth(2);
const hasFocus = (locator) =>
  locator
    .and(page.locator(':focus'))
    .waitFor({ timeout: 2000 })
    .then(
      () => true,
      () => false,
    );
const firstCode = () => rows.first().locator('.code').innerText();
await changeHeader.getByRole('button').first().click();
const changes = (await rows.locator('td:nth-child(3)').allInnerTexts()).map((text) =>
  Number.parseFloat(
    text
      .replace('−', '-')
      .replace(',', '.')
      .replace(/[^\d.-]/g, ''),
  ),
);
check(
  (await changeHeader.getAttribute('aria-sort')) === 'descending' &&
    changes.every((value, index) => index === 0 || value <= changes[index - 1]),
  'sorting by change puts the biggest rise first and says so',
  failures,
);
check(page.url().includes('sort=change-desc'), 'the order is kept in the address', failures);
await changeHeader.getByRole('button').first().click();
check(
  (await changeHeader.getAttribute('aria-sort')) === 'ascending',
  'a second press turns the order round',
  failures,
);
await changeHeader.getByRole('button').first().click();
check(
  (await firstCode()).includes('EUR') && !page.url().includes('sort='),
  'a third press returns to the main currencies',
  failures,
);

await base.focus();
await page.keyboard.press('Enter');
const search = page.locator('.picker__input');
check(
  await hasFocus(search),
  'opening the currency picker puts the cursor in its search',
  failures,
);
await page.keyboard.type('norweg');
check(
  (await page.locator('.picker__item').allInnerTexts()).join().includes('NOK'),
  'a country name finds its currency',
  failures,
);
await search.fill('zloty');
check(
  (await page.locator('.picker__item').first().innerText()).includes('PLN'),
  'a name typed without accents is found',
  failures,
);
await search.fill('qqq');
check(
  await page.locator('.picker__empty').isVisible(),
  'a search without a match explains what to type',
  failures,
);
await page.keyboard.press('Escape');
await page.locator('.picker-popup').waitFor({ state: 'detached' });
check(await hasFocus(base), 'Escape closes the picker and returns focus to its button', failures);

const allTab = page.getByRole('tab', { name: 'Wszystkie waluty' });
await page.getByRole('tab').first().focus();
await page.keyboard.press('ArrowRight');
check(
  (await allTab.getAttribute('aria-selected')) === 'true' &&
    (await page.getByRole('tabpanel').locator('a').count()) > 10,
  'the arrow keys switch the tabs of the movers',
  failures,
);

const question = page.locator('.questions__item button').first();
const answers = page.locator('.questions__item');
check(
  (await answers.first().locator('p').count()) === 1 &&
    !(await answers.first().locator('p').isVisible()),
  'a closed answer is in the page but not shown',
  failures,
);
await question.click();
check(
  (await question.getAttribute('aria-expanded')) === 'true' &&
    (await answers.first().locator('p').isVisible()),
  'a question opens its answer',
  failures,
);

const help = page.locator('#board .help').first();
await help.click();
check(
  await hasFocus(page.locator('.help-popup')),
  'a term is explained on request and the focus moves to the explanation',
  failures,
);
await page.keyboard.press('Escape');
check(await hasFocus(help), 'closing the explanation returns focus', failures);

await pick(page, base, 'EUR');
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
await pick(page, base, 'PLN');

await page.goto(`${BASE}/history/?base=PLN&c=EUR&range=1y`, { waitUntil: 'networkidle' });
await page.waitForSelector('.chart canvas', { timeout: 10000 });
check(true, 'the history chart draws', failures);
await pick(page, page.locator('#history-add'), 'dolar amer');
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

await page.goto(`${BASE}/trip/`, { waitUntil: 'networkidle' });
await pick(page, base, 'PLN');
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

await page.goto(`${BASE}/watch/`, { waitUntil: 'networkidle' });
await pick(page, page.getByRole('button', { name: /^Obserwowana waluta/ }), 'euro');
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
await page.goto(`${BASE}/watch/`, { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'Usuń obserwację EUR/PLN' }).click();
check(
  (await page.evaluate(() => localStorage.getItem('ratepulse-watches'))) === '[]',
  'removing a watch clears it from storage',
  failures,
);

await page.goto(`${BASE}/currency/eur/`, { waitUntil: 'networkidle' });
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
await page.goto(`${BASE}/currency/xyz/`, { waitUntil: 'networkidle' });
check(
  (await page.locator('h1').innerText()).includes('nie istnieje'),
  'an unknown currency shows the not-found page',
  failures,
);

const sponsors = page.locator('footer a[href="https://github.com/sponsors/dawidolko"]');
check((await sponsors.count()) === 1, 'the footer links to GitHub Sponsors', failures);
check(
  (await page
    .locator('footer a[data-support="coffee"][href="https://buycoffee.to/dawidolko"]')
    .count()) === 1,
  'the footer links to Buy Coffee',
  failures,
);
check(
  !(await page.locator('footer [data-pwa-install]').isVisible()),
  'the install button stays hidden until the browser offers installation',
  failures,
);
await page.setViewportSize({ width: 1280, height: 800 });
const pill = page.locator('[aria-controls="nav-support-panel"]');
await pill.click();
check(
  (await pill.getAttribute('aria-expanded')) === 'true' &&
    (await page.locator('#nav-support-panel a[href="https://buycoffee.to/dawidolko"]').isVisible()),
  'the header support menu opens with Buy Coffee',
  failures,
);
await page.keyboard.press('Escape');
check(
  (await pill.getAttribute('aria-expanded')) === 'false' &&
    (await page.evaluate(() => document.activeElement?.getAttribute('aria-controls'))) ===
      'nav-support-panel',
  'Escape closes the support menu and returns focus to it',
  failures,
);
check(
  (await page.locator('a[href*="patronite"]').count()) === 0,
  'Patronite is hidden while its address is not set',
  failures,
);

const mobile = await newContext(browser, { viewport: { width: 360, height: 760 } });
const phone = await mobile.newPage();
await phone.goto(`${BASE}/`, { waitUntil: 'networkidle' });
const menu = phone.locator('#menu-button');
check(
  (await phone.locator('#site-drawer').isVisible()) === false,
  'the menu is closed on a phone',
  failures,
);
await menu.click();
check(
  (await menu.getAttribute('aria-expanded')) === 'true',
  'the menu button reports it is open',
  failures,
);
check(await phone.locator('#site-drawer').isVisible(), 'the menu opens', failures);
await phone.keyboard.press('Escape');
check(
  (await phone.locator('#site-drawer').isVisible()) === false,
  'Escape closes the menu',
  failures,
);
const overflow = await phone.evaluate(
  () => document.documentElement.scrollWidth - window.innerWidth,
);
check(overflow <= 0, 'no horizontal scrolling at 360 px', failures);
for (const path of ['/', '/history/?base=PLN&c=EUR,USD&range=1y']) {
  await phone.setViewportSize({ width: 320, height: 640 });
  await phone.goto(BASE + path, { waitUntil: 'networkidle' });
  const spill = await phone.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  check(spill <= 0, `no horizontal scrolling at 320 px on ${path}`, failures);
}
await mobile.close();

for (const reducedMotion of ['no-preference', 'reduce']) {
  const size = { width: 390, height: 800 };
  const small = await newContext(browser, { viewport: size, reducedMotion });
  const reader = await small.newPage();
  await reader.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  const boxes = () =>
    reader.$$eval('.supb__toggle, .a11yp__toggle', (nodes) =>
      nodes.map((node) => {
        const { left, right, top, bottom } = node.getBoundingClientRect();
        return { left, right, top, bottom };
      }),
    );
  const scrollTo = async (top) => {
    await reader.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);
    await reader.waitForTimeout(400);
  };
  const shown = async () => (await boxes()).every((box) => box.top < size.height);
  const start = await boxes();
  check(
    start.length === 2 && start.every((box) => box.left > 300 && box.right <= size.width),
    `the floating buttons stand in the right corner of a phone (${reducedMotion})`,
    failures,
  );
  await scrollTo(1200);
  check(
    (await boxes()).every((box) => box.top >= size.height),
    'they leave the screen while the page is read',
    failures,
  );
  await scrollTo(1000);
  check(await shown(), 'they come back on the way up', failures);
  await scrollTo(1600);
  await reader.focus('.a11yp__toggle');
  await reader.waitForTimeout(400);
  check(await shown(), 'they come back for the keyboard', failures);
  await reader.evaluate(() => document.activeElement.blur());
  await scrollTo(1e6);
  const covered = await reader.$$eval(
    '.footer :is(p, a, button)',
    (nodes, buttons) =>
      nodes
        .filter((node) => {
          const box = node.getBoundingClientRect();
          return buttons.some(
            (button) =>
              box.width > 0 &&
              box.right > button.left &&
              box.left < button.right &&
              box.bottom > button.top &&
              box.top < button.bottom,
          );
        })
        .map((node) => node.textContent.trim().slice(0, 30)),
    await boxes(),
  );
  check(
    (await shown()) && covered.length === 0,
    `they are back at the end of the page and cover nothing there ${covered.join(', ')}`,
    failures,
  );
  await reader.setViewportSize({ width: 1280, height: 800 });
  await reader.waitForTimeout(400);
  check(
    (await boxes()).every((box) => box.left === 16),
    'on a computer they stand on the left',
    failures,
  );
  await small.close();
}

check(errors.length === 0, `no script errors (${errors.join(' | ')})`, failures);

await context.close();
await browser.close();
console.log(
  failures.length === 0 ? '\nInteraction tests passed.' : `\n${failures.length} failure(s).`,
);
process.exit(failures.length > 0 ? 1 : 0);
