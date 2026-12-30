/**
 * Layout, navigation and link tests on the built site: no sideways scroll and
 * nothing positioned outside the viewport at six widths in both themes, the
 * mobile drawer (focus moves in, Tab stays inside, Escape closes and returns
 * focus), the section list with its current marker, pagination state in the
 * address, the redirect pages for the old Polish paths and a crawl of every
 * internal link with a check that hreflang pairs point back at each other.
 */

import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { BASE, check, newContext } from './helpers.mjs';

const failures = [];
const PAGES = [
  '/',
  '/history/',
  '/gold/',
  '/trip/',
  '/watch/',
  '/currency/eur/',
  '/data/',
  '/support/',
  '/accessibility/',
  '/en/',
  '/en/gold/',
  '/en/currency/usd/',
];
const WIDTHS = [320, 360, 390, 768, 1024, 1440];
const browser = await chromium.launch();

async function outside(page) {
  return page.evaluate(() => {
    const spill = document.documentElement.scrollWidth - window.innerWidth;
    const bad = [];
    for (const element of document.querySelectorAll('body *')) {
      const style = getComputedStyle(element);
      if (!['absolute', 'fixed'].includes(style.position) || style.visibility === 'hidden') {
        continue;
      }
      const box = element.getBoundingClientRect();
      if (box.width === 0 || box.height === 0 || style.clip !== 'auto') {
        continue;
      }
      if (
        element.closest('.visually-hidden, .skip-link, .a11y-panel, [class*="a11y"], .table-scroll')
      ) {
        continue;
      }
      if (box.right > window.innerWidth + 1 || box.left < -1) {
        bad.push(`${element.tagName.toLowerCase()}.${element.className}`);
      }
    }
    return { spill, bad };
  });
}

for (const theme of ['light', 'dark']) {
  const context = await newContext(browser, { colorScheme: theme });
  const page = await context.newPage();
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of PAGES) {
      await page.goto(BASE + path, { waitUntil: 'networkidle' });
      const { spill, bad } = await outside(page);
      check(
        spill <= 0 && bad.length === 0,
        `${theme} ${width}px ${path} fits the screen ${bad.join(',')}`,
        failures,
      );
    }
  }
  await context.close();
}

const phoneContext = await newContext(browser, { viewport: { width: 390, height: 800 } });
const phone = await phoneContext.newPage();
await phone.goto(`${BASE}/history/`, { waitUntil: 'networkidle' });
await phone.locator('#menu-button').click();
const settles = (page, test) =>
  page.waitForFunction(test, null, { timeout: 2000 }).then(
    () => true,
    () => false,
  );
check(
  await settles(phone, () =>
    document.getElementById('site-drawer')?.contains(document.activeElement),
  ),
  'focus moves into the drawer',
  failures,
);
for (let step = 0; step < 14; step += 1) {
  await phone.keyboard.press('Tab');
}
check(
  await phone.evaluate(() =>
    document.getElementById('site-drawer')?.contains(document.activeElement),
  ),
  'Tab stays inside the open drawer',
  failures,
);
await phone.keyboard.press('Escape');
check(
  await settles(phone, () => document.activeElement?.id === 'menu-button'),
  'Escape closes the drawer and returns focus to the menu button',
  failures,
);
await phoneContext.close();

const context = await newContext(browser, { viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
await page.goto(`${BASE}/currency/eur/`, { waitUntil: 'networkidle' });
const toc = page.locator('.toc a');
check((await toc.count()) >= 3, 'a currency page lists its sections', failures);
await page.locator('#year-title').scrollIntoViewIfNeeded();
await page.mouse.wheel(0, 200);
await page.waitForTimeout(500);
check(
  (await page.locator('.toc a[aria-current="location"]').count()) === 1,
  'one section is marked as the current location',
  failures,
);
await page.goto(`${BASE}/history/?range=max`, { waitUntil: 'networkidle' });
await page.locator('.table-disclosure summary').click();
await page.getByRole('button', { name: 'Następna' }).click();
check(page.url().includes('monthsp=2'), 'the table page is kept in the address', failures);
await page.goto(`${BASE}/history/?range=max&monthsp=3&monthsn=25`, { waitUntil: 'networkidle' });
check(
  (await page.locator('.table-disclosure tbody tr').count()) === 25,
  'a linked table page opens with its size',
  failures,
);

const old = {
  '/historia/': '/history/',
  '/zloto/': '/gold/',
  '/podroz/': '/trip/',
  '/obserwowane/': '/watch/',
  '/o-danych/': '/data/',
  '/wsparcie/': '/support/',
  '/dostepnosc/': '/accessibility/',
  '/waluta/eur/': '/currency/eur/',
};
for (const [from, to] of Object.entries(old)) {
  const html = await (await fetch(BASE + from)).text();
  check(
    html.includes(`url=${to}`) && html.includes('noindex') && html.includes(`${to}"`),
    `${from} redirects to ${to}`,
    failures,
  );
}

const seen = new Set();
const queue = ['/', '/en/'];
const hreflang = new Map();
while (queue.length > 0) {
  const path = queue.pop();
  if (seen.has(path)) {
    continue;
  }
  seen.add(path);
  const response = await fetch(BASE + path);
  if (response.status !== 200) {
    check(false, `${path} answers ${response.status}`, failures);
    continue;
  }
  const html = await response.text();
  const pairs = [
    ...html.matchAll(/<link rel="alternate" hreflang="(pl|en)" href="[^"]*?(\/[^"]*)"/g),
  ];
  hreflang.set(path, Object.fromEntries(pairs.map((m) => [m[1], m[2]])));
  const live = await page.goto(BASE + path, { waitUntil: 'networkidle' });
  void live;
  const links = await page.$$eval('a[href^="/"]', (anchors) =>
    anchors.map((a) => a.getAttribute('href') ?? ''),
  );
  for (const link of links) {
    const clean = link.split('#')[0].split('?')[0];
    if (clean && !clean.includes('.') && !seen.has(clean)) {
      queue.push(clean);
    }
  }
}
check(seen.size >= 70, `the crawl reached ${seen.size} pages without a 404`, failures);
for (const [path, pair] of hreflang) {
  if (pair.pl && pair.en) {
    const back = hreflang.get(pair.pl === path ? pair.en : pair.pl);
    check(
      !back || (back.pl === pair.pl && back.en === pair.en),
      `hreflang is reciprocal for ${path}`,
      failures,
    );
  }
}
for (const path of ['/currency/eur/', '/en/gold/', '/trip/']) {
  await page.goto(BASE + path, { waitUntil: 'networkidle' });
  const { visible, ld } = await page.evaluate(() => {
    const blocks = [...document.querySelectorAll('script[type="application/ld+json"]')].map(
      (node) => JSON.parse(node.textContent ?? '{}'),
    );
    const list = blocks.find((item) => item['@type'] === 'BreadcrumbList');
    return {
      visible: [...document.querySelectorAll('.crumbs li')].map((item) => item.textContent?.trim()),
      ld: (list?.itemListElement ?? []).map((item) => item.name),
    };
  });
  check(
    visible.length > 1 && JSON.stringify(visible) === JSON.stringify(ld),
    `the visible breadcrumb on ${path} matches its BreadcrumbList`,
    failures,
  );
}
const sitemap = await readFile(new URL('../dist/sitemap.xml', import.meta.url), 'utf8');
check(
  !/historia|zloto|podroz|waluta|o-danych|wsparcie|dostepnosc/.test(sitemap),
  'the sitemap has only English slugs',
  failures,
);

await context.close();
await browser.close();
console.log(failures.length === 0 ? '\nLayout tests passed.' : `\n${failures.length} failure(s).`);
process.exit(failures.length > 0 ? 1 : 0);
