/**
 * Light and dark theme.
 *
 * The theme follows the system until the reader picks one; the choice is
 * kept on this device. An inline script in index.html applies the stored
 * value before the first paint, so there is no flash; this module keeps a
 * signal that charts listen to, so they redraw in the new colours.
 */

import { createSignal } from 'solid-js';

export type Theme = 'light' | 'dark';

export const THEME_KEY = 'ratepulse-theme';

function systemTheme(): Theme {
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

function storedTheme(): Theme | null {
  try {
    const value = window.localStorage.getItem(THEME_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

const [theme, setThemeSignal] = createSignal<Theme>(
  typeof window === 'undefined' ? 'dark' : (storedTheme() ?? systemTheme()),
);

export { theme };

export function setTheme(next: Theme): void {
  document.documentElement.dataset.theme = next;
  try {
    window.localStorage.setItem(THEME_KEY, next);
  } catch {
    document.documentElement.dataset.themeStored = 'false';
  }
  setThemeSignal(next);
}

export function watchSystemTheme(): void {
  window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => {
    if (!storedTheme()) {
      const next = systemTheme();
      document.documentElement.dataset.theme = next;
      setThemeSignal(next);
    }
  });
}

export function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}
