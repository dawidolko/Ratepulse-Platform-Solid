/**
 * Safe HTML injection for the prerender step. String.replace with a string
 * replacement expands $&, $', $` and $1 inside the inserted text, so data that
 * holds those sequences could splice other parts of the page into it. This
 * helper passes a function instead, which inserts the text exactly as given.
 */

export function replaceOnce(html: string, marker: string, content: string): string {
  return html.replace(marker, () => content);
}
