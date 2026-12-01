/**
 * Vite configuration: SolidJS, a modern build target, and a small dev-only
 * middleware that serves the data/ snapshot at /data/ (the production build
 * copies it into dist/ in the prerender step).
 */

import { createReadStream, existsSync, statSync } from 'node:fs';
import { join, normalize, resolve } from 'node:path';
import type { Plugin } from 'vite';
import { defineConfig } from 'vite';
import solid from 'vite-plugin-solid';

const dataDir = resolve(import.meta.dirname, 'data');

function serveData(): Plugin {
  return {
    name: 'ratepulse-serve-data',
    configureServer(server) {
      server.middlewares.use('/data', (request, response, next) => {
        const path = normalize(
          join(dataDir, decodeURIComponent((request.url ?? '').split('?')[0] ?? '')),
        );
        if (!path.startsWith(dataDir) || !existsSync(path) || !statSync(path).isFile()) {
          next();
          return;
        }
        response.setHeader('Content-Type', 'application/json; charset=utf-8');
        createReadStream(path).pipe(response);
      });
    },
  };
}

export default defineConfig({
  plugins: [solid(), serveData()],
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 600,
  },
});
