/**
 * Tests for the prerender's HTML injection: text that holds $&, $', $` or $1
 * is inserted literally and never splices other parts of the page into it.
 */

import { describe, expect, it } from 'vitest';
import { replaceOnce } from '../../scripts/build/inject.ts';

describe('replaceOnce', () => {
  it('inserts replacement patterns literally', () => {
    const page =
      '<html lang="pl"><head><!--app-head--></head><body><!--app-fallback--></body></html>';
    const data = "Złoty $' and $& and $` and $1";
    const html = replaceOnce(page, '<!--app-fallback-->', `<p>${data}</p>`);
    expect(html).toBe(
      `<html lang="pl"><head><!--app-head--></head><body><p>${data}</p></body></html>`,
    );
    expect(html.match(/<html/g)).toHaveLength(1);
  });
});
