/**
 * Tests for the JSON-LD serializer: a value that tries to close the script
 * element stays inside it, and the escaped text parses back to the same data.
 */

import { describe, expect, it } from 'vitest';
import { jsonLdScript, serializeJsonLd } from '../../src/lib/json-ld.ts';

const separators = String.fromCharCode(0x2028, 0x2029);
const hostile = `</script><script>alert(1)</script> & ${separators}`;

describe('serializeJsonLd', () => {
  it('never lets a value close the script element', () => {
    const block = jsonLdScript({ '@type': 'Dataset', name: hostile });
    const inner = block.slice('<script type="application/ld+json">'.length, -'</script>'.length);
    expect(inner).not.toMatch(/<\/script/i);
    expect(inner).not.toMatch(/[<>&]/);
    expect([...separators].some((char) => inner.includes(char))).toBe(false);
  });

  it('parses back to the original value', () => {
    expect(JSON.parse(serializeJsonLd({ name: hostile }))).toEqual({ name: hostile });
  });
});
