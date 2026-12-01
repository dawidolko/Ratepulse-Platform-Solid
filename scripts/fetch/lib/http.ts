/**
 * HTTP helpers shared by the data jobs.
 *
 * Every request carries a descriptive User-Agent, waits between calls so the
 * sources are never hammered, and retries a short number of times on network
 * errors, 429 and 5xx answers. A 429 waits for the Retry-After the source
 * sends (capped at two minutes). A 404 can be accepted as "no data in this
 * range", which is how the NBP API answers a window without any fixing.
 */

export const USER_AGENT = 'Ratepulse/1.0 (+https://github.com/dawidolko/Ratepulse-Platform-Solid)';

export const REQUEST_GAP_MS = 350;

export function pause(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const RETRY_AFTER_CAP_S = 120;

class RetryableError extends Error {
  readonly waitMs: number;
  constructor(message: string, waitMs: number) {
    super(message);
    this.waitMs = waitMs;
  }
}

function retryAfterMs(response: Response, fallbackMs: number): number {
  const seconds = Number(response.headers.get('retry-after'));
  return Number.isFinite(seconds) && seconds > 0
    ? Math.min(seconds, RETRY_AFTER_CAP_S) * 1000 + 500
    : fallbackMs;
}

export interface GetJsonOptions {
  allowNotFound?: boolean;
  attempts?: number;
}

export async function getJson(url: string, options: GetJsonOptions = {}): Promise<unknown> {
  const attempts = options.attempts ?? 4;
  let lastError: unknown = null;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
      });
      if (response.status === 404 && options.allowNotFound) {
        return null;
      }
      if (response.status === 429 || response.status >= 500) {
        throw new RetryableError(
          `HTTP ${response.status} from ${url}`,
          retryAfterMs(response, REQUEST_GAP_MS * 4 * attempt),
        );
      }
      if (!response.ok) {
        throw new Error(
          `HTTP ${response.status} from ${url}: ${(await response.text()).slice(0, 160)}`,
        );
      }
      return await response.json();
    } catch (error) {
      lastError = error;
      if (attempt < attempts) {
        const wait = error instanceof RetryableError ? error.waitMs : REQUEST_GAP_MS * 4 * attempt;
        console.log(`  retrying in ${Math.round(wait / 1000)} s: ${String(error)}`);
        await pause(wait);
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}
