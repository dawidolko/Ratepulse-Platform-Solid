/**
 * SEO checks on the built files in dist/, no browser needed: every indexable
 * page has a title and description that fit the search snippet, a
 * self-referencing absolute canonical, reciprocal hreflang with x-default,
 * Open Graph tags and JSON-LD that parses and follows the schema.org rules
 * checked here (breadcrumb positions and URLs, FAQ answers taken from the
 * visible questions, dataset downloads that exist). The sitemap lists every
 * indexable page once with a lastmod date, robots.txt points at it, and the
 * Search Console file is copied byte for byte. Every page links the web app
 * manifest of its own language.
 *
 *   npm run build && node tests/seo.spec.mjs
 */

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { check } from './helpers.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
const SITE = (process.env.SITE_URL ?? 'https://ratepulse.dawidolko.pl').replace(/\/$/, '');
const VERIFY = 'google3466ac2ab7db6d70.html';
const dict = {
  pl: JSON.parse(readFileSync(join(root, 'lang/pl.json'), 'utf8')),
  en: JSON.parse(readFileSync(join(root, 'lang/en.json'), 'utf8')),
};
const failures = [];

function htmlFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      return name === 'assets' ? [] : htmlFiles(path);
    }
    return name.endsWith('.html') ? [path] : [];
  });
}

const decode = (text) =>
  text
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
const meta = (html, attr, name) =>
  decode(html.match(new RegExp(`<meta ${attr}="${name}" content="([^"]*)"`))?.[1] ?? '');
const link = (html, rel, extra = '') =>
  html.match(new RegExp(`<link rel="${rel}"${extra} href="([^"]*)"`))?.[1] ?? '';

const pages = new Map();
for (const file of htmlFiles(dist)) {
  const rel = relative(dist, file);
  if (rel === VERIFY) {
    continue;
  }
  const html = readFileSync(file, 'utf8');
  if (/<meta name="robots" content="noindex/.test(html)) {
    continue;
  }
  pages.set(`/${rel.replace(/index\.html$/, '')}`, html);
}

check(pages.size >= 70, `${pages.size} indexable pages were found`, failures);
const STATIC = new Set([
  '/',
  '/history/',
  '/gold/',
  '/trip/',
  '/watch/',
  '/data/',
  '/support/',
  '/accessibility/',
]);
const titles = new Map();
const descriptions = new Map();
const problems = [];

function validateLd(path, lang, item) {
  const type = item['@type'];
  if (item['@context'] !== 'https://schema.org' || typeof type !== 'string') {
    problems.push(`${path}: JSON-LD without schema.org @context or @type`);
    return;
  }
  if (type === 'BreadcrumbList') {
    const list = item.itemListElement ?? [];
    list.forEach((entry, index) => {
      if (entry.position !== index + 1 || !entry.name || !entry.item?.startsWith(`${SITE}/`)) {
        problems.push(`${path}: breadcrumb item ${index + 1} is incomplete`);
      }
    });
    if (list.at(-1)?.item !== `${SITE}${path}`) {
      problems.push(`${path}: the last breadcrumb is not the page itself`);
    }
  }
  if (type === 'FAQPage') {
    const questions = item.mainEntity ?? [];
    const visible = Object.keys(dict[lang]).filter((key) => /^home\.faq\.\w+\.q$/.test(key));
    if (questions.length !== visible.length) {
      problems.push(
        `${path}: the FAQPage has ${questions.length} questions, the page ${visible.length}`,
      );
    }
    for (const question of questions) {
      const key = visible.find((name) => dict[lang][name] === question.name);
      if (!key || dict[lang][key.replace(/\.q$/, '.a')] !== question.acceptedAnswer?.text) {
        problems.push(`${path}: FAQ "${question.name}" does not match the visible text`);
      }
    }
  }
  if (type === 'Dataset') {
    const url = item.distribution?.contentUrl ?? '';
    if (!item.name || !item.description || !item.creator?.name || !item.temporalCoverage) {
      problems.push(`${path}: the Dataset misses name, description, creator or coverage`);
    }
    if (!url.startsWith(`${SITE}/`) || !existsSync(join(dist, url.slice(SITE.length)))) {
      problems.push(`${path}: the Dataset download ${url} is not in the build`);
    }
  }
  if (['WebSite', 'WebApplication'].includes(type) && !item.url?.startsWith(`${SITE}/`)) {
    problems.push(`${path}: the ${type} url is not absolute`);
  }
}

for (const [path, html] of pages) {
  const lang = path.startsWith('/en/') ? 'en' : 'pl';
  const title = decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '');
  const description = meta(html, 'name', 'description');
  const strict = STATIC.has(path.replace(/^\/en\//, '/')) && path !== '/404.html';
  const [minTitle, minDescription] = strict ? [50, 140] : [45, 120];
  if (title.length < minTitle || title.length > 60) {
    problems.push(`${path}: title is ${title.length} characters`);
  }
  if (description.length < minDescription || description.length > 160) {
    problems.push(`${path}: description is ${description.length} characters`);
  }
  titles.set(title, [...(titles.get(title) ?? []), path]);
  descriptions.set(description, [...(descriptions.get(description) ?? []), path]);
  if (!html.includes(`<html lang="${lang}"`)) {
    problems.push(`${path}: <html lang> is not ${lang}`);
  }
  const manifest = link(html, 'manifest');
  if (manifest !== (lang === 'en' ? '/manifest-en.webmanifest' : '/manifest.webmanifest')) {
    problems.push(`${path}: links the manifest ${manifest || 'nothing'}`);
  }
  if ((html.match(/<link rel="canonical"/g) ?? []).length !== 1) {
    problems.push(`${path}: needs exactly one canonical`);
  }
  if (link(html, 'canonical') !== `${SITE}${path}`) {
    problems.push(`${path}: canonical is ${link(html, 'canonical')}`);
  }
  for (const code of ['pl', 'en', 'x-default']) {
    const href = link(html, 'alternate', ` hreflang="${code}"`);
    if (
      !href.startsWith(`${SITE}/`) ||
      (href !== `${SITE}${path}` && !pages.has(href.slice(SITE.length)))
    ) {
      problems.push(`${path}: hreflang ${code} points at ${href || 'nothing'}`);
    }
  }
  if (meta(html, 'property', 'og:url') !== `${SITE}${path}`) {
    problems.push(`${path}: og:url does not match the canonical`);
  }
  if (
    !meta(html, 'property', 'og:image').startsWith(`${SITE}/`) ||
    !meta(html, 'property', 'og:locale')
  ) {
    problems.push(`${path}: og:image is not absolute or og:locale is missing`);
  }
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  const types = [];
  for (const block of blocks) {
    try {
      const item = JSON.parse(block[1]);
      types.push(item['@type']);
      validateLd(path, lang, item);
    } catch {
      problems.push(`${path}: a JSON-LD block does not parse`);
    }
  }
  const isHome = path === '/' || path === '/en/';
  if (isHome && !['WebSite', 'WebApplication', 'FAQPage'].every((type) => types.includes(type))) {
    problems.push(`${path}: the home page lacks WebSite, WebApplication or FAQPage`);
  }
  if (!isHome && !types.includes('BreadcrumbList')) {
    problems.push(`${path}: no BreadcrumbList`);
  }
}
for (const [text, where] of [...titles, ...descriptions]) {
  if (where.length > 1) {
    problems.push(`duplicate title or description on ${where.join(', ')}: ${text}`);
  }
}
problems.slice(0, 20).forEach((problem) => console.log(`  - ${problem}`));
check(
  problems.length === 0,
  `every page passes the head and JSON-LD rules (${problems.length} problems)`,
  failures,
);

const sitemap = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
const lastmods = [...sitemap.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((match) => match[1]);
const expected = [...pages.keys()]
  .filter((path) => path !== '/404.html')
  .map((path) => `${SITE}${path}`);
check(
  listed.length === expected.length && expected.every((url) => listed.includes(url)),
  `the sitemap lists all ${expected.length} indexable pages once (${listed.length} entries)`,
  failures,
);
check(
  lastmods.length === listed.length && lastmods.every((date) => /^\d{4}-\d{2}-\d{2}$/.test(date)),
  'every sitemap entry has a lastmod date',
  failures,
);
const robots = readFileSync(join(dist, 'robots.txt'), 'utf8');
check(
  robots.includes(`Sitemap: ${SITE}/sitemap.xml`) && !/Disallow:\s*\S/.test(robots),
  'robots.txt names the full sitemap URL and blocks nothing',
  failures,
);
check(
  readFileSync(join(dist, VERIFY), 'utf8') === readFileSync(join(root, 'public', VERIFY), 'utf8'),
  'the Search Console file is copied unchanged',
  failures,
);

console.log(failures.length === 0 ? '\nSEO tests passed.' : `\n${failures.length} failure(s).`);
process.exit(failures.length > 0 ? 1 : 0);
