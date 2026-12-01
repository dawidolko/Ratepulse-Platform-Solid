/**
 * Runs the browser suites against the built site. Without TEST_BASE_URL it
 * starts the local static server on dist/, waits for it, runs every suite
 * in turn and stops the server again, also when a suite fails.
 *
 *   npm run build && node tests/run-browser.mjs
 */

import { spawn } from 'node:child_process';

const SUITES = [
  'tests/theme.spec.mjs',
  'tests/interaction.spec.mjs',
  'tests/layout.spec.mjs',
  'tests/a11y.spec.mjs',
];
const port = 4173;
let server = null;

async function waitFor(url, attempts = 50) {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        return;
      }
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }
  throw new Error(`The server at ${url} did not start`);
}

function run(file, env) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [file], { stdio: 'inherit', env });
    child.on('exit', (code) => resolve(code ?? 1));
  });
}

const env = { ...process.env };
if (!env.TEST_BASE_URL) {
  server = spawn(process.execPath, ['.tools/scripts/serve.mjs', 'dist', String(port)], {
    stdio: 'ignore',
  });
  env.TEST_BASE_URL = `http://localhost:${port}`;
  await waitFor(`${env.TEST_BASE_URL}/`);
}

let failed = 0;
for (const suite of SUITES) {
  console.log(`\n== ${suite}`);
  if ((await run(suite, env)) !== 0) {
    failed += 1;
  }
}
server?.kill();
process.exit(failed > 0 ? 1 : 0);
