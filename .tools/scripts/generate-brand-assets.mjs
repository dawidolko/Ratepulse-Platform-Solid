/**
 * Draws the raster brand assets from public/favicon.svg and the site's own
 * font and colours: the icons, favicon.ico and the README banner. The traces
 * are decorative shapes, not market data, and no rate is printed, so the
 * banner never goes out of date.
 *
 * The picture of shared links (public/og-default.png) is not drawn here: standard/share in
 * github.com/dawidolko/dawidolko photographs the site and adds the band.
 *
 *   node .tools/scripts/generate-brand-assets.mjs
 */

import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import sharp from 'sharp';

const icon = await readFile('public/favicon.svg');

function png(size, input = icon) {
  return sharp(input, { density: (72 * size) / 32 })
    .resize(size, size)
    .png()
    .toBuffer();
}

for (const [name, size] of [
  ['favicon-96.png', 96],
  ['icon-192.png', 192],
  ['icon-512.png', 512],
]) {
  await writeFile(`public/${name}`, await png(size));
}

const square = Buffer.from(icon.toString('utf8').replace(' rx="8"', ''));
await writeFile('public/apple-touch-icon.png', await png(180, square));

const small = await png(32);
const header = Buffer.alloc(22);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(1, 4);
header.writeUInt8(32, 6);
header.writeUInt8(32, 7);
header.writeUInt16LE(1, 10);
header.writeUInt16LE(32, 12);
header.writeUInt32LE(small.length, 14);
header.writeUInt32LE(22, 18);
await writeFile('public/favicon.ico', Buffer.concat([header, small]));

async function fontFace(file) {
  const data = (await readFile(`src/fonts/${file}`)).toString('base64');
  return `url(data:font/woff2;base64,${data}) format('woff2')`;
}

const latin = await fontFace('recursive-latin.woff2');
const polish = await fontFace('recursive-pl.woff2');

function card(width, height) {
  const scale = width / 1200;
  return `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:R;src:${latin};font-weight:400 800}
@font-face{font-family:P;src:${polish};font-weight:400 800}
body{margin:0;width:${width}px;height:${height}px;overflow:hidden;background:#0d1719;color:#e6efe9;font-family:R,P;
background-image:linear-gradient(rgba(132,204,180,.09) 1px,transparent 1px),linear-gradient(90deg,rgba(132,204,180,.09) 1px,transparent 1px);background-size:${40 * scale}px ${40 * scale}px}
.top{display:flex;align-items:center;gap:${22 * scale}px;padding:${56 * scale}px ${72 * scale}px 0}
.top img{width:${72 * scale}px;height:${72 * scale}px;border:1px solid #2a4147;border-radius:${18 * scale}px}
.name{font-size:${44 * scale}px;font-weight:760;font-variation-settings:'CASL' 1}
h1{margin:${34 * scale}px ${72 * scale}px 0;max-width:${980 * scale}px;font-size:${64 * scale}px;line-height:1.1;font-weight:800;font-variation-settings:'CASL' 1}
p{margin:${20 * scale}px ${72 * scale}px 0;font-size:${28 * scale}px;color:#a3b6b0}
svg{position:absolute;left:0;bottom:${18 * scale}px;width:${width}px;height:${height * 0.27}px}
</style>
<div class="top"><img src="data:image/svg+xml;base64,${icon.toString('base64')}" alt=""><span class="name">Ratepulse</span></div>
<h1>Currencies and gold, with the story behind the numbers</h1>
<p>Kursy walut i złota z historią · NBP and ECB reference rates</p>
<svg viewBox="0 0 1200 160" preserveAspectRatio="none">
<path d="M0 118H150L185 96 220 128 262 52 308 146 350 86 386 104H520L556 90 600 112 648 70 690 98H820L858 60 904 132 948 40 990 90 1030 76H1150" fill="none" stroke="#4fd893" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>
<circle cx="1150" cy="76" r="20" fill="rgba(79,216,147,.22)"/><circle cx="1150" cy="76" r="9" fill="#4fd893"/>
</svg>`;
}

const browser = await chromium.launch();
async function shoot(width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(card(width, height), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const buffer = await page.screenshot({ type: 'png' });
  await page.close();
  return buffer;
}

await sharp(await shoot(1600, 760))
  .webp({ quality: 88 })
  .toFile('docs/readme/banner.webp');
await browser.close();
console.log('Brand assets written to public/ and docs/readme/banner.webp.');
