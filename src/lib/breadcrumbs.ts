/**
 * The breadcrumb trail of a page: the home page, then the page itself. The
 * visible breadcrumb in the layout and the BreadcrumbList JSON-LD written by
 * the prerender step both read this list, so the two always say the same.
 * The home page and the not-found page have no trail.
 */

import { translate } from '../i18n.ts';
import { PATHS, currencyPath } from '../routes.ts';
import type { Lang, PageId } from '../routes.ts';

export interface Crumb {
  name: string;
  path: string;
}

export function breadcrumbTrail(lang: Lang, page: PageId, code?: string): Crumb[] {
  if (page === 'today' || page === 'notFound') {
    return [];
  }
  const home: Crumb = { name: translate(lang, 'breadcrumb.home'), path: PATHS.today[lang] };
  if (page === 'currency') {
    return code
      ? [
          home,
          {
            name: translate(lang, 'breadcrumb.currency', { code }),
            path: currencyPath(lang, code),
          },
        ]
      : [];
  }
  return [home, { name: translate(lang, `nav.${page}`), path: PATHS[page][lang] }];
}
