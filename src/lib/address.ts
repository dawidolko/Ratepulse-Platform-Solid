/**
 * Small pieces of page state kept in the address (?key=value), so a view can
 * be linked and a reload keeps its place. An empty value removes the key.
 */

export function readParam(key: string): string | null {
  return new URLSearchParams(window.location.search).get(key);
}

export function writeParam(key: string, value: string | null): void {
  const params = new URLSearchParams(window.location.search);
  if (value) {
    params.set(key, value);
  } else {
    params.delete(key);
  }
  const query = params.toString();
  window.history.replaceState(
    null,
    '',
    `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`,
  );
}
