/**
 * Rate watch: levels the reader sets, kept only in this browser.
 *
 * A watch fires when the latest rate is above (or below) the chosen level.
 * Storage access is wrapped, so a private window or blocked storage just
 * means no saved watches instead of an error.
 */

export type WatchDirection = 'above' | 'below';

export interface Watch {
  id: string;
  base: string;
  code: string;
  direction: WatchDirection;
  level: number;
}

export const WATCH_KEY = 'ratepulse-watches';

function isWatch(value: unknown): value is Watch {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    typeof item.base === 'string' &&
    typeof item.code === 'string' &&
    (item.direction === 'above' || item.direction === 'below') &&
    typeof item.level === 'number' &&
    Number.isFinite(item.level)
  );
}

export function parseWatches(raw: string | null): Watch[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isWatch) : [];
  } catch {
    return [];
  }
}

export function loadWatches(): Watch[] {
  try {
    return parseWatches(window.localStorage.getItem(WATCH_KEY));
  } catch {
    return [];
  }
}

export function saveWatches(watches: Watch[]): boolean {
  try {
    window.localStorage.setItem(WATCH_KEY, JSON.stringify(watches));
    return true;
  } catch {
    return false;
  }
}

export function isTriggered(watch: Watch, price: number): boolean {
  return watch.direction === 'above' ? price >= watch.level : price <= watch.level;
}

export function newWatchId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
