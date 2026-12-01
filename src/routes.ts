/**
 * The route table, shared by the browser app and the prerender script.
 *
 * Polish lives at the root and English under /en/, both with the same English
 * slugs. LEGACY_PATHS lists the old Polish slugs, which the build turns into
 * small redirect pages.
 * Every page is a real HTML file (the site is a multi-page app), so links are
 * plain anchors and each page carries its own title, canonical and hreflang.
 */

export type Lang = 'pl' | 'en';

export const LANGS: Lang[] = ['pl', 'en'];

export type StaticPage =
  'today' | 'history' | 'gold' | 'trip' | 'watch' | 'data' | 'support' | 'accessibility';

export type PageId = StaticPage | 'currency' | 'notFound';

export const PATHS: Record<StaticPage, Record<Lang, string>> = {
  today: { pl: '/', en: '/en/' },
  history: { pl: '/history/', en: '/en/history/' },
  gold: { pl: '/gold/', en: '/en/gold/' },
  trip: { pl: '/trip/', en: '/en/trip/' },
  watch: { pl: '/watch/', en: '/en/watch/' },
  data: { pl: '/data/', en: '/en/data/' },
  support: { pl: '/support/', en: '/en/support/' },
  accessibility: { pl: '/accessibility/', en: '/en/accessibility/' },
};

export const LEGACY_PATHS: Record<string, string> = {
  '/historia/': '/history/',
  '/zloto/': '/gold/',
  '/podroz/': '/trip/',
  '/obserwowane/': '/watch/',
  '/o-danych/': '/data/',
  '/wsparcie/': '/support/',
  '/dostepnosc/': '/accessibility/',
};

export const LEGACY_CURRENCY_PREFIX = '/waluta/';

export const NAV_PAGES: StaticPage[] = ['today', 'history', 'gold', 'trip', 'watch'];

const CURRENCY_PREFIX: Record<Lang, string> = { pl: '/currency/', en: '/en/currency/' };

export function currencyPath(lang: Lang, code: string): string {
  return `${CURRENCY_PREFIX[lang]}${code.toLowerCase()}/`;
}

export interface Route {
  lang: Lang;
  page: PageId;
  code?: string;
}

export function normalizePath(pathname: string): string {
  const clean = pathname.replace(/index\.html$/, '');
  return clean.endsWith('/') ? clean : `${clean}/`;
}

export function resolveRoute(pathname: string): Route {
  const path = normalizePath(pathname);
  const lang: Lang = path === '/en/' || path.startsWith('/en/') ? 'en' : 'pl';
  for (const [page, paths] of Object.entries(PATHS) as [StaticPage, Record<Lang, string>][]) {
    if (paths[lang] === path) {
      return { lang, page };
    }
  }
  const match = path.match(
    lang === 'en' ? /^\/en\/currency\/([a-z]{3})\/$/ : /^\/currency\/([a-z]{3})\/$/,
  );
  if (match?.[1]) {
    return { lang, page: 'currency', code: match[1].toUpperCase() };
  }
  return { lang, page: 'notFound' };
}

export function pathFor(route: Route, lang: Lang = route.lang): string {
  if (route.page === 'currency') {
    return route.code ? currencyPath(lang, route.code) : PATHS.today[lang];
  }
  if (route.page === 'notFound') {
    return PATHS.today[lang];
  }
  return PATHS[route.page][lang];
}
