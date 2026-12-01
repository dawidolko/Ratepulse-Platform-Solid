/**
 * Scans the tracked files for accidentally committed credentials.
 *
 *   node .tools/scripts/check-secrets.mjs
 *
 * Ratepulse needs no keys, and the repository is public, so any key-shaped
 * string in a tracked file is a mistake worth failing CI for. Only tracked
 * files are checked: gitignored files such as .env never get published.
 * Binary files and this script (which holds the patterns) are skipped, and a
 * finding prints only the first eight characters, so the scan itself never
 * copies a key into a CI log.
 */

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const patterns = [
  { name: 'Groq API key', regex: /\bgsk_[A-Za-z0-9]{20,}\b/ },
  { name: 'OpenAI API key', regex: /\bsk-[A-Za-z0-9]{20,}\b/ },
  { name: 'OpenRouter API key', regex: /\bsk-or-v1-[A-Za-z0-9]{20,}\b/ },
  { name: 'Anthropic API key', regex: /\bsk-ant-[A-Za-z0-9-]{20,}\b/ },
  { name: 'GitHub token', regex: /\bgh[pousr]_[A-Za-z0-9]{30,}\b/ },
  { name: 'AWS access key', regex: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'Google API key', regex: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { name: 'Slack token', regex: /\bxox[abpr]-[A-Za-z0-9-]{20,}\b/ },
  { name: 'Private key block', regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
];

const skipExtensions = /\.(png|jpe?g|gif|webp|avif|ico|woff2?|ttf|eot|pdf|zip|gz|mp4|webm|lock)$/i;
const selfPath = '.tools/scripts/check-secrets.mjs';

const files = execFileSync('git', ['ls-files'], { encoding: 'utf8' })
  .split('\n')
  .filter(Boolean)
  .filter((file) => file !== selfPath && !skipExtensions.test(file));

function readText(file) {
  try {
    return readFileSync(file, 'utf8');
  } catch {
    return '';
  }
}

const findings = files.flatMap((file) => {
  const contents = readText(file);
  return patterns
    .map((pattern) => ({ pattern, match: pattern.regex.exec(contents) }))
    .filter(({ match }) => match)
    .map(({ pattern, match }) => ({
      file,
      line: contents.slice(0, match.index).split('\n').length,
      name: pattern.name,
      sample: match[0].slice(0, 8),
    }));
});

if (findings.length === 0) {
  console.log(`No credentials found in ${files.length} tracked files.`);
  process.exit(0);
}

console.error('Possible credentials found in tracked files:\n');
for (const finding of findings) {
  console.error(`  ${finding.file}:${finding.line}  ${finding.name} (${finding.sample}…)`);
}
console.error('\nRemove the value from the file and rotate the key.');
process.exit(1);
