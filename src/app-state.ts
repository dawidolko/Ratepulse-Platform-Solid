/**
 * Per-page state resolved once at start-up: the route (language, page and
 * currency code) from the address, a t() bound to that language, and the
 * reader's preferred base currency, remembered on this device.
 */

import { translate } from './i18n.ts';
import { resolveRoute } from './routes.ts';
import type { Lang, Route } from './routes.ts';

export const route: Route = resolveRoute(window.location.pathname);

export const lang: Lang = route.lang;

export function t(key: string, params: Record<string, string | number> = {}): string {
  return translate(lang, key, params);
}

const BASE_KEY = 'ratepulse-base';

export function storedBase(): string {
  const fromUrl = new URLSearchParams(window.location.search).get('base');
  if (fromUrl && /^[A-Z]{3}$/.test(fromUrl)) {
    return fromUrl;
  }
  try {
    const value = window.localStorage.getItem(BASE_KEY);
    return value && /^[A-Z]{3}$/.test(value) ? value : 'PLN';
  } catch {
    return 'PLN';
  }
}

export function rememberBase(base: string): void {
  try {
    window.localStorage.setItem(BASE_KEY, base);
  } catch {
    document.documentElement.dataset.baseStored = 'false';
  }
}
