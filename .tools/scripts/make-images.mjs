/**
 * Builds the site photos in public/img/ from the originals in
 * .tools/source-images/ (not committed; see public/credits.json for where each
 * one comes from). Every photo is written as AVIF, WebP and a fallback in
 * three or two widths, so the page can offer a srcset.
 *
 *   node .tools/scripts/make-images.mjs
 *
 * The gold bars are photographed on white: the white is turned into
 * transparency (the blue channel of gold is low, of white it is 255), which
 * keeps the soft shadow, so the bars sit on the page background.
 */

import { mkdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const source = join(root, '.tools', 'source-images');
const out = join(root, 'public', 'img');
await mkdir(out, { recursive: true });

async function variants(name, pipeline, widths, fallback) {
  const base = await pipeline.clone().toBuffer({ resolveWithObject: true });
  for (const width of widths) {
    const resized = sharp(base.data, { raw: undefined }).resize({
      width,
      withoutEnlargement: false,
    });
    await resized
      .clone()
      .avif({ quality: 46, effort: 6 })
      .toFile(join(out, `${name}-${width}.avif`));
    await resized
      .clone()
      .webp({ quality: 70, effort: 6 })
      .toFile(join(out, `${name}-${width}.webp`));
    if (fallback === 'jpg') {
      await resized
        .clone()
        .jpeg({ quality: 72, mozjpeg: true })
        .toFile(join(out, `${name}-${width}.jpg`));
    } else {
      await resized
        .clone()
        .png({ palette: true, quality: 80, compressionLevel: 9 })
        .toFile(join(out, `${name}-${width}.png`));
    }
  }
}

await variants(
  'hero',
  sharp(join(source, 'exchange-office.jpg')).extract({
    left: 640,
    top: 140,
    width: 1280,
    height: 720,
  }),
  [480, 960, 1280],
  'jpg',
);

await variants(
  'coin',
  sharp(join(source, 'coin-1834.jpg')).extract({ left: 120, top: 120, width: 3500, height: 3500 }),
  [320, 640],
  'jpg',
);

const bars = await sharp(join(source, 'gold-bars.jpg'))
  .extract({ left: 120, top: 80, width: 3200, height: 1920 })
  .resize({ width: 1000 })
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
const { data, info } = bars;
for (let index = 0; index < data.length; index += 4) {
  const blue = data[index + 2];
  const alpha = Math.max(0, Math.min(255, Math.round(((255 - blue) / 150) * 255)));
  data[index + 3] = alpha;
}
await variants(
  'bars',
  sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png(),
  [400, 800],
  'png',
);
console.log('images written to public/img');
