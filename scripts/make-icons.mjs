/**
 * The pictures the game has on a home screen, taken of the game itself: the
 * spring's wheel with its ruby, on a plate with nothing near it. Run by hand,
 * when the game's look has changed enough that they should: `node
 * scripts/make-icons.mjs`. They are kept in `public/icons` and never edited,
 * and `test/manifest.test.ts` holds their sizes.
 *
 * A phone cuts the maskable one to a shape of its own, and may leave only the
 * circle in the middle four fifths of it, so the wheel is smaller there.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { PNG } from 'pngjs';
import { createServer } from 'vite';

/** The level, whose spring stands by itself, and how far above its hole the middle of the wheel is seen, in wheel sizes. */
const LEVEL = 'piggyback',
  RISE = 0.17;
/** Each picture: its file, how many pixels it is across, and how far it reaches from the middle, in wheel sizes. */
const ICONS = [
  ['icon-192.png', 192, 1.15],
  ['icon-512.png', 512, 1.15],
  ['icon-512-maskable.png', 512, 1.35],
  ['apple-touch-icon.png', 180, 1.2],
];
/** A channel is one of this many levels, which halves the bytes of a picture and cannot be seen in it. */
const LEVELS = 64;
/** How wide the plate is, in wheel sizes. */
const PLATE = 8.2;

const server = await createServer({ server: { port: 5213 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-webgpu'] });
const page = await browser.newPage({ viewport: { width: 4000, height: 5400 } });
await page.goto(`${server.resolvedUrls.local[0]}?paused=1`);
await page.waitForFunction(() => window.game?.ready, null, { timeout: 60_000 });
await page.waitForTimeout(600);
const { x, y, size } = await page.evaluate(
  ([level, plate]) => {
    const g = window.game;
    // as a slower machine draws it, without the dust in the air, which on an icon is dirt
    for (let i = 0; i < 1000 && g.rung().air; i++) g.slow(40);
    g.open(level);
    g.restart();
    g.step(1);
    const { left, right } = g.extent().plate;
    return { ...g.where(0), size: (right - left) / plate };
  },
  [LEVEL, PLATE],
);
const seen = PNG.sync.read(await page.locator('#view').screenshot());
await browser.close();
await server.close();

/** A square of the picture made `across` pixels, each the mean of those it covers. */
function cut(across, reach) {
  const icon = new PNG({ width: across, height: across });
  const step = (2 * reach * size) / across,
    left = x - reach * size,
    top = y - RISE * size - reach * size;
  for (let v = 0; v < across; v++)
    for (let u = 0; u < across; u++) {
      const sum = [0, 0, 0];
      let count = 0;
      for (let j = Math.round(top + v * step); j < Math.round(top + (v + 1) * step); j++)
        for (let i = Math.round(left + u * step); i < Math.round(left + (u + 1) * step); i++, count++)
          for (let k = 0; k < 3; k++) sum[k] += seen.data[(j * seen.width + i) * 4 + k];
      const at = (v * across + u) * 4,
        grain = 256 / LEVELS;
      for (let k = 0; k < 3; k++) icon.data[at + k] = Math.min(255, Math.round(sum[k] / count / grain) * grain);
      icon.data[at + 3] = 255;
    }
  return PNG.sync.write(icon, { colorType: 2, deflateLevel: 9, deflateStrategy: 0, filterType: 0 });
}

mkdirSync('public/icons', { recursive: true });
for (const [file, across, reach] of ICONS) {
  const bytes = cut(across, reach);
  writeFileSync(`public/icons/${file}`, bytes);
  console.log(`${file}: ${(bytes.length / 1024).toFixed(1)} kB`);
}
