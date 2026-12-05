/**
 * A small static file server for the built site, used by the browser tests
 * and for local previews; it behaves like GitHub Pages for this site:
 * /path/ serves /path/index.html and a missing file returns 404.html.
 *
 *   node .tools/scripts/serve.mjs [dir=dist] [port=4173]
 */

import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';

const root = resolve(process.argv[2] ?? 'dist');
const port = Number(process.argv[3] ?? 4173);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

function resolveFile(urlPath) {
  const clean = normalize(decodeURIComponent(urlPath.split('?')[0] ?? '/'));
  const candidate = join(root, clean);
  if (!candidate.startsWith(root)) {
    return null;
  }
  if (existsSync(candidate) && statSync(candidate).isFile()) {
    return candidate;
  }
  const index = join(candidate, 'index.html');
  return existsSync(index) ? index : null;
}

const server = createServer((request, response) => {
  const path = request.url ?? '/';
  if (
    !path.split('?')[0].endsWith('/') &&
    !extname(path.split('?')[0]) &&
    resolveFile(`${path}/`)
  ) {
    response.writeHead(301, { Location: `${path}/` });
    response.end();
    return;
  }
  const file = resolveFile(path);
  const status = file ? 200 : 404;
  const target = file ?? join(root, '404.html');
  response.writeHead(status, {
    'Content-Type': TYPES[extname(target)] ?? 'application/octet-stream',
  });
  createReadStream(target).pipe(response);
});

server.listen(port, () => {
  console.log(`Serving ${root} on http://localhost:${port}`);
});
