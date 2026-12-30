/**
 * Prerender step, run after `vite build`.
 *
 *   node scripts/build/prerender.ts
 *
 * Vite produces one index.html; this writes a copy for every page in both
 * languages (dist/<path>/index.html) with its own <html lang>, title,
 * description, canonical URL, hreflang links, Open Graph and Twitter tags,
 * JSON-LD and a <noscript> fallback with real rates from the snapshot. The home
 * page preloads the hero photo and inner pages preload the header photo.
 * Inner pages carry a BreadcrumbList built from the same trail as the visible
 * breadcrumb, and the home page an FAQPage built from its visible questions,
 * which are also written out in its fallback.
 * Currency titles and descriptions take the longest wording that fits the
 * search snippet (60 and 160 characters). It
 * also writes 404.html, sitemap.xml (lastmod is the data date for pages that
 * show rates, the last commit date for the rest) and robots.txt, preloads the main font
 * and copies the JSON snapshot from data/ into dist/data/. Old Polish slugs
 * (LEGACY_PATHS and /waluta/<code>/) become small redirect pages that point
 * at the English-slug address; they are noindex and not in the sitemap.
 * Every page links the web app manifest of its own language: the template's
 * Polish manifest, or manifest-en.webmanifest on the English pages.
 *
 * SITE_URL can be overridden for local test builds.
 */

import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AUTHOR_NAME,
  AUTHOR_URL,
  FAQ_KEYS,
  REPO_URL,
  SITE_NAME,
  SITE_URL as DEFAULT_SITE_URL,
} from '../../src/config.ts';
import { DICTIONARIES, translate } from '../../src/i18n.ts';
import { breadcrumbTrail } from '../../src/lib/breadcrumbs.ts';
import { jsonLdScript } from '../../src/lib/json-ld.ts';
import { replaceOnce } from './inject.ts';
import {
  LANGS,
  LEGACY_CURRENCY_PREFIX,
  LEGACY_PATHS,
  PATHS,
  currencyPath,
} from '../../src/routes.ts';
import type { Lang, PageId, StaticPage } from '../../src/routes.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const dist = join(root, 'dist');
const SITE_URL = (process.env.SITE_URL ?? DEFAULT_SITE_URL).replace(/\/$/, '');

interface Wide {
  no: string;
  last: string;
  names: Record<string, string>;
  dates: string[];
  rates: Record<string, (number | null)[]>;
}

interface SeriesHead {
  first: string;
  last: string;
}

interface PageSpec {
  page: PageId;
  code?: string;
  path: Record<Lang, string>;
  title: Record<Lang, string>;
  description: Record<Lang, string>;
  jsonLd: (lang: Lang) => object[];
  fallback: (lang: Lang) => string;
  changefreq: string;
  priority: string;
  lastmod: string;
}

const TITLE_MAX = 60;
const DESCRIPTION_MAX = 160;
const TITLE_SUFFIX = ` | ${SITE_NAME}`;
const MANIFEST_LINK = '<link rel="manifest" href="/manifest.webmanifest" />';
const MANIFEST: Record<Lang, string> = {
  pl: '/manifest.webmanifest',
  en: '/manifest-en.webmanifest',
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function currencyNameFor(lang: Lang, code: string, fallback: string): string {
  try {
    const name = new Intl.DisplayNames([lang === 'pl' ? 'pl-PL' : 'en-GB'], {
      type: 'currency',
    }).of(code);
    return name && name !== code ? name : fallback;
  } catch {
    return fallback;
  }
}

function formatRate(lang: Lang, value: number): string {
  return new Intl.NumberFormat(lang === 'pl' ? 'pl-PL' : 'en-GB', {
    minimumFractionDigits: 4,
    maximumFractionDigits: 4,
  }).format(value);
}

function formatDate(lang: Lang, iso: string): string {
  return new Intl.DateTimeFormat(lang === 'pl' ? 'pl-PL' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${iso}T12:00:00Z`));
}

function latest(wide: Wide, code: string): number | null {
  const values = wide.rates[code] ?? [];
  for (let index = values.length - 1; index >= 0; index -= 1) {
    const value = values[index];
    if (typeof value === 'number') {
      return value;
    }
  }
  return null;
}

function ratesFallback(lang: Lang, wide: Wide, codes: string[]): string {
  const rows = codes
    .map((code) => {
      const value = latest(wide, code);
      return value === null
        ? ''
        : `<tr><th scope="row">${code}</th><td>${escapeHtml(currencyNameFor(lang, code, wide.names[code] ?? code))}</td><td>${formatRate(lang, value)} PLN</td></tr>`;
    })
    .join('');
  return `<table><caption>${escapeHtml(translate(lang, 'noscript.rates', { date: formatDate(lang, wide.last) }))}</caption><tbody>${rows}</tbody></table>`;
}

function questionsFallback(lang: Lang): string {
  const items = FAQ_KEYS.map(
    (key) =>
      `<dt>${escapeHtml(translate(lang, `home.faq.${key}.q`))}</dt><dd>${escapeHtml(translate(lang, `home.faq.${key}.a`))}</dd>`,
  ).join('');
  return `<h2>${escapeHtml(translate(lang, 'home.faqTitle'))}</h2><dl>${items}</dl>`;
}

function fitting(
  lang: Lang,
  key: string,
  params: Record<string, string>,
  max: number,
  reserved = 0,
): string {
  const options = [translate(lang, key, params)];
  for (let index = 2; DICTIONARIES[lang][`${key}${index}`]; index += 1) {
    options.push(translate(lang, `${key}${index}`, params));
  }
  return options.find((text) => text.length + reserved <= max) ?? options.at(-1) ?? key;
}

const AUTHOR = { '@type': 'Person', name: AUTHOR_NAME, url: AUTHOR_URL };

function faqLd(lang: Lang): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: lang === 'pl' ? 'pl-PL' : 'en-GB',
    mainEntity: FAQ_KEYS.map((key) => ({
      '@type': 'Question',
      name: translate(lang, `home.faq.${key}.q`),
      acceptedAnswer: { '@type': 'Answer', text: translate(lang, `home.faq.${key}.a`) },
    })),
  };
}

function breadcrumbLd(lang: Lang, page: PageId, code?: string): object[] {
  const trail = breadcrumbTrail(lang, page, code);
  if (trail.length < 2) {
    return [];
  }
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: trail.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: crumb.name,
        item: `${SITE_URL}${crumb.path}`,
      })),
    },
  ];
}

function toolLd(lang: Lang, page: 'trip' | 'watch'): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: translate(lang, `meta.${page}.title`),
    description: translate(lang, `meta.${page}.description`),
    url: `${SITE_URL}${PATHS[page][lang]}`,
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript',
    isAccessibleForFree: true,
    inLanguage: lang === 'pl' ? 'pl-PL' : 'en-GB',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'PLN' },
    author: AUTHOR,
  };
}

function websiteLd(lang: Lang): object[] {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_NAME,
      url: `${SITE_URL}${PATHS.today[lang]}`,
      inLanguage: lang === 'pl' ? 'pl-PL' : 'en-GB',
      description: translate(lang, 'meta.today.description'),
      publisher: AUTHOR,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: AUTHOR_NAME,
      url: AUTHOR_URL,
      jobTitle: 'Fullstack / AI Developer',
      sameAs: ['https://github.com/dawidolko'],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: SITE_NAME,
      url: `${SITE_URL}${PATHS.today[lang]}`,
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Any',
      isAccessibleForFree: true,
      inLanguage: lang === 'pl' ? 'pl-PL' : 'en-GB',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'PLN' },
      author: AUTHOR,
      codeRepository: REPO_URL,
    },
    faqLd(lang),
  ];
}

const RATE_PAGES: PageId[] = ['today', 'history'];

function lastCommitDate(): string {
  try {
    const date = execFileSync('git', ['log', '-1', '--format=%cs', '--', 'lang', 'src'], {
      cwd: root,
      encoding: 'utf8',
    }).trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : new Date().toISOString().slice(0, 10);
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

const NBP_ORG = { '@type': 'Organization', name: 'Narodowy Bank Polski', url: 'https://nbp.pl' };
const ECB_NAME: Record<Lang, string> = {
  pl: 'Europejski Bank Centralny',
  en: 'European Central Bank',
};

function ecbOrg(lang: Lang): object {
  return { '@type': 'Organization', name: ECB_NAME[lang], url: 'https://www.ecb.europa.eu' };
}

function datasetLd(
  name: string,
  description: string,
  url: string,
  contentUrl: string,
  head: SeriesHead,
  creator: object,
): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name,
    description,
    url,
    creator,
    isAccessibleForFree: true,
    temporalCoverage: `${head.first}/${head.last}`,
    distribution: {
      '@type': 'DataDownload',
      encodingFormat: 'application/json',
      contentUrl: `${SITE_URL}/${contentUrl}`,
    },
  };
}

function headHtml(spec: PageSpec, lang: Lang, noindex = false): string {
  const title = `${spec.title[lang]}${TITLE_SUFFIX}`;
  const url = `${SITE_URL}${spec.path[lang]}`;
  const image = `${SITE_URL}/og-default.png`;
  const tags = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(spec.description[lang])}" />`,
    noindex ? '<meta name="robots" content="noindex" />' : '',
    noindex ? '' : `<link rel="canonical" href="${url}" />`,
    ...(noindex
      ? []
      : [
          `<link rel="alternate" hreflang="pl" href="${SITE_URL}${spec.path.pl}" />`,
          `<link rel="alternate" hreflang="en" href="${SITE_URL}${spec.path.en}" />`,
          `<link rel="alternate" hreflang="x-default" href="${SITE_URL}${spec.path.pl}" />`,
        ]),
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:title" content="${escapeHtml(spec.title[lang])}" />`,
    `<meta property="og:description" content="${escapeHtml(spec.description[lang])}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${escapeHtml(translate(lang, 'app.ogAlt'))}" />`,
    `<meta property="og:locale" content="${lang === 'pl' ? 'pl_PL' : 'en_GB'}" />`,
    `<meta property="og:locale:alternate" content="${lang === 'pl' ? 'en_GB' : 'pl_PL'}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(spec.title[lang])}" />`,
    `<meta name="twitter:description" content="${escapeHtml(spec.description[lang])}" />`,
    `<meta name="twitter:image" content="${image}" />`,
    ...[...spec.jsonLd(lang), ...(noindex ? [] : breadcrumbLd(lang, spec.page, spec.code))].map(
      jsonLdScript,
    ),
  ];
  return tags.filter(Boolean).join('\n    ');
}

function pageHtml(
  template: string,
  spec: PageSpec,
  lang: Lang,
  preload: string,
  noindex = false,
): string {
  const fallback = `<noscript><div class="noscript"><h1>${escapeHtml(spec.title[lang])}</h1><p>${escapeHtml(spec.description[lang])}</p><p>${escapeHtml(translate(lang, 'noscript.text'))}</p>${spec.fallback(lang)}</div></noscript>`;
  const withLang = replaceOnce(
    replaceOnce(template, MANIFEST_LINK, `<link rel="manifest" href="${MANIFEST[lang]}" />`),
    '<html lang="pl"',
    `<html lang="${lang}"`,
  );
  const withHead = replaceOnce(
    withLang,
    '<!--app-head-->',
    `${headHtml(spec, lang, noindex)}\n    ${preload}`,
  );
  return replaceOnce(withHead, '<!--app-fallback-->', fallback);
}

async function writePage(path: string, html: string): Promise<void> {
  const target = path === '/' ? join(dist, 'index.html') : join(dist, path, 'index.html');
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, html, 'utf8');
}

function redirectHtml(target: string): string {
  const url = `${SITE_URL}${target}`;
  return `<!doctype html>
<html lang="pl">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Przekierowanie | Redirect | ${SITE_NAME}</title>
    <meta name="robots" content="noindex" />
    <meta http-equiv="refresh" content="0; url=${target}" />
    <link rel="canonical" href="${url}" />
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'none'; base-uri 'none'" />
  </head>
  <body>
    <p><a href="${target}">${escapeHtml(url)}</a></p>
  </body>
</html>
`;
}

async function writeRedirects(codes: string[]): Promise<number> {
  const table: Record<string, string> = { ...LEGACY_PATHS };
  for (const code of codes) {
    table[`${LEGACY_CURRENCY_PREFIX}${code.toLowerCase()}/`] = currencyPath('pl', code);
  }
  for (const [from, to] of Object.entries(table)) {
    await writePage(from, redirectHtml(to));
  }
  return Object.keys(table).length;
}

async function copyData(): Promise<number> {
  let count = 0;
  const walk = async (dir: string): Promise<void> => {
    for (const entry of await readdir(join(root, dir), { withFileTypes: true })) {
      const relative = join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(relative);
      } else if (entry.name.endsWith('.json')) {
        await mkdir(join(dist, dir), { recursive: true });
        await copyFile(join(root, relative), join(dist, relative));
        count += 1;
      }
    }
  };
  await walk('data');
  return count;
}

function both(
  key: string,
  params: Record<Lang, Record<string, string>> = { pl: {}, en: {} },
): Record<Lang, string> {
  return { pl: translate('pl', key, params.pl), en: translate('en', key, params.en) };
}

async function main(): Promise<void> {
  const template = await readFile(join(dist, 'index.html'), 'utf8');
  if (!template.includes(MANIFEST_LINK)) {
    throw new Error(`dist/index.html has no ${MANIFEST_LINK}`);
  }
  const wide = JSON.parse(await readFile(join(root, 'data/nbp/a-recent.json'), 'utf8')) as Wide;
  const gold = JSON.parse(await readFile(join(root, 'data/nbp/gold.json'), 'utf8')) as SeriesHead;
  const ecbUsd = JSON.parse(await readFile(join(root, 'data/ecb/USD.json'), 'utf8')) as SeriesHead;
  const fonts = (await readdir(join(dist, 'assets'))).filter((name) =>
    /^recursive-(latin|pl)-.*\.woff2$/.test(name),
  );
  const preload = fonts
    .map(
      (name) =>
        `<link rel="preload" href="/assets/${name}" as="font" type="font/woff2" crossorigin />`,
    )
    .join('\n    ');
  const codes = Object.keys(wide.rates).sort();
  const contentDate = lastCommitDate();
  const majors = ['EUR', 'USD', 'CHF', 'GBP', 'CZK', 'NOK', 'SEK', 'DKK', 'HUF', 'JPY'];

  const pages: PageSpec[] = [];
  const staticPages: StaticPage[] = [
    'today',
    'history',
    'gold',
    'trip',
    'watch',
    'data',
    'support',
    'accessibility',
  ];
  for (const page of staticPages) {
    pages.push({
      page,
      path: PATHS[page],
      title: both(`meta.${page}.title`),
      description: both(`meta.${page}.description`),
      jsonLd: (lang) => {
        if (page === 'today') {
          return websiteLd(lang);
        }
        if (page === 'trip' || page === 'watch') {
          return [toolLd(lang, page)];
        }
        if (page === 'gold') {
          return [
            datasetLd(
              translate(lang, 'meta.gold.title'),
              translate(lang, 'meta.gold.description'),
              `${SITE_URL}${PATHS.gold[lang]}`,
              'data/nbp/gold.json',
              gold,
              NBP_ORG,
            ),
          ];
        }
        if (page === 'history') {
          return [
            datasetLd(
              translate(lang, 'meta.history.title'),
              translate(lang, 'meta.history.description'),
              `${SITE_URL}${PATHS.history[lang]}`,
              'data/ecb/USD.json',
              ecbUsd,
              ecbOrg(lang),
            ),
          ];
        }
        return [];
      },
      fallback: (lang) =>
        page === 'today'
          ? ratesFallback(lang, wide, majors) + questionsFallback(lang)
          : page === 'history'
            ? ratesFallback(lang, wide, majors)
            : '',
      changefreq: page === 'today' || page === 'gold' ? 'daily' : 'weekly',
      priority:
        page === 'today' ? '1.0' : ['history', 'gold', 'trip'].includes(page) ? '0.8' : '0.5',
      lastmod: page === 'gold' ? gold.last : RATE_PAGES.includes(page) ? wide.last : contentDate,
    });
  }

  for (const code of codes) {
    const value = latest(wide, code);
    const history = JSON.parse(
      await readFile(join(root, `data/nbp/a/${code}.json`), 'utf8'),
    ) as SeriesHead;
    const params = (lang: Lang) => ({
      name: currencyNameFor(lang, code, wide.names[code] ?? code),
      code,
      rate: value === null ? '' : formatRate(lang, value),
      date: formatDate(lang, wide.last),
      first: formatDate(lang, history.first),
    });
    pages.push({
      page: 'currency',
      code,
      path: { pl: currencyPath('pl', code), en: currencyPath('en', code) },
      title: {
        pl: fitting('pl', 'meta.currency.title', params('pl'), TITLE_MAX, TITLE_SUFFIX.length),
        en: fitting('en', 'meta.currency.title', params('en'), TITLE_MAX, TITLE_SUFFIX.length),
      },
      description: {
        pl: fitting('pl', 'meta.currency.description', params('pl'), DESCRIPTION_MAX),
        en: fitting('en', 'meta.currency.description', params('en'), DESCRIPTION_MAX),
      },
      jsonLd: (lang) => [
        datasetLd(
          translate(lang, 'meta.dataset.name', params(lang)),
          translate(lang, 'meta.dataset.description', params(lang)),
          `${SITE_URL}${currencyPath(lang, code)}`,
          `data/nbp/a/${code}.json`,
          history,
          NBP_ORG,
        ),
      ],
      fallback: (lang) => ratesFallback(lang, wide, [code]),
      changefreq: 'daily',
      priority: majors.includes(code) ? '0.7' : '0.6',
      lastmod: wide.last,
    });
  }

  const heroPreload = `<link rel="preload" as="image" type="image/avif" imagesrcset="/img/hero-480.avif 480w, /img/hero-960.avif 960w, /img/hero-1280.avif 1280w" imagesizes="100vw" fetchpriority="high" />`;
  const headPreload = [
    `<link rel="preload" as="image" type="image/avif" href="/img/hero-480.avif" media="(max-width: 719.98px)" fetchpriority="high" />`,
    `<link rel="preload" as="image" type="image/avif" href="/img/hero-960.avif" media="(min-width: 720px)" fetchpriority="high" />`,
  ].join('\n    ');
  for (const spec of pages) {
    const isToday = spec.page === 'today';
    for (const lang of LANGS) {
      await writePage(
        spec.path[lang],
        pageHtml(template, spec, lang, `${preload}\n    ${isToday ? heroPreload : headPreload}`),
      );
    }
  }

  const notFound: PageSpec = {
    page: 'notFound',
    path: { pl: '/404.html', en: '/404.html' },
    title: both('meta.notFound.title'),
    description: both('meta.notFound.description'),
    jsonLd: () => [],
    fallback: () => '',
    changefreq: 'never',
    priority: '0',
    lastmod: contentDate,
  };
  await writeFile(
    join(dist, '404.html'),
    pageHtml(template, notFound, 'pl', preload, true),
    'utf8',
  );

  const urls = pages
    .flatMap((spec) =>
      LANGS.map(
        (lang) => `  <url>
    <loc>${SITE_URL}${spec.path[lang]}</loc>
    <lastmod>${spec.lastmod}</lastmod>
    <changefreq>${spec.changefreq}</changefreq>
    <priority>${spec.priority}</priority>
    <xhtml:link rel="alternate" hreflang="pl" href="${SITE_URL}${spec.path.pl}" />
    <xhtml:link rel="alternate" hreflang="en" href="${SITE_URL}${spec.path.en}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE_URL}${spec.path.pl}" />
  </url>`,
      ),
    )
    .join('\n');
  await writeFile(
    join(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`,
    'utf8',
  );
  await writeFile(
    join(dist, 'robots.txt'),
    `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`,
    'utf8',
  );
  const redirects = await writeRedirects(codes);
  const dataFiles = await copyData();
  console.log(
    `Prerendered ${pages.length * LANGS.length} pages + 404, ${redirects} redirects, copied ${dataFiles} data files.`,
  );
}

await main();
