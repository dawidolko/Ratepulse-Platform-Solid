/**
 * Shared helpers for the browser suites: the base URL of the built site and
 * a context factory that blocks the live NBP and Frankfurter calls, so the
 * suites run on the committed snapshot and give the same result every day.
 */

export const BASE = process.env.TEST_BASE_URL ?? 'http://localhost:4173';

export async function newContext(browser, options = {}) {
  const context = await browser.newContext({ reducedMotion: 'reduce', ...options });
  await context.route(/api\.(nbp\.pl|frankfurter\.dev)/, (route) => route.abort());
  return context;
}

export function check(condition, message, failures) {
  if (!condition) {
    failures.push(message);
    console.log(`  FAIL ${message}`);
  } else {
    console.log(`  ok   ${message}`);
  }
}
