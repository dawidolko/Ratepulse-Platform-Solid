/**
 * Site-wide constants.
 *
 * PATRONITE_URL stays empty until the owner has a Patronite profile; while it
 * is empty the Patronite link is not rendered anywhere. The live endpoints are
 * the two keyless sources the browser may call directly (both send
 * Access-Control-Allow-Origin: *); everything else comes from data/.
 * FAQ_KEYS lists the questions on the home page, read by the page and by the
 * FAQPage JSON-LD of the prerender step.
 */

export const SITE_URL = 'https://ratepulse.dawidolko.pl';
export const SITE_NAME = 'Ratepulse';
export const REPO_URL = 'https://github.com/dawidolko/Ratepulse-Platform-Solid';
export const SPONSORS_URL = 'https://github.com/sponsors/dawidolko';
export const BUYCOFFEE_URL = 'https://buycoffee.to/dawidolko';
export const PATRONITE_URL = '';
export const AUTHOR_NAME = 'Dawid Olko';
export const AUTHOR_URL = 'https://dawidolko.pl';
export const FAQ_KEYS = ['source', 'buy', 'privacy'];

export const LIVE_NBP_A = 'https://api.nbp.pl/api/exchangerates/tables/A/?format=json';
export const LIVE_NBP_C = 'https://api.nbp.pl/api/exchangerates/tables/C/?format=json';
export const LIVE_NBP_GOLD = 'https://api.nbp.pl/api/cenyzlota/?format=json';
export const LIVE_ECB = 'https://api.frankfurter.dev/v2/providers/ecb/rates?base=EUR';
export const LIVE_TIMEOUT_MS = 6000;
