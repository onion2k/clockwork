/**
 * The game as a player gets it: served by Vite, run in Chromium on the real
 * GPU, with a fresh save each test. What the unit tests cannot reach — the
 * renderer, the frame loop, the page — checked for the things that would make
 * it plainly broken: an error, a black screen, a train that does not turn, a
 * plate that does not come back.
 */
import { expect, test, type Page } from '@playwright/test';
import { PNG } from 'pngjs';
import { start, watch } from './game';

/** How many frames the page draws in a second. */
function framesInASecond(page: Page) {
  return page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let n = 0;
        const began = performance.now();
        const tick = () => {
          n++;
          if (performance.now() - began < 1000) requestAnimationFrame(tick);
          else resolve(n);
        };
        requestAnimationFrame(tick);
      }),
  );
}

/** How much a screenshot has in it: the spread of its brightness, and the share of it that is not near black. */
function content(png: Buffer) {
  const img = PNG.sync.read(png);
  let sum = 0,
    sq = 0,
    lit = 0;
  const n = img.width * img.height;
  for (let i = 0; i < img.data.length; i += 4) {
    const y = 0.2126 * img.data[i] + 0.7152 * img.data[i + 1] + 0.0722 * img.data[i + 2];
    sum += y;
    sq += y * y;
    if (y > 40) lit++;
  }
  const mean = sum / n;
  return { spread: Math.sqrt(sq / n - mean * mean), lit: lit / n };
}

test('boots with no errors, draws the plate, and its train turns', async ({ page }, info) => {
  const problems = watch(page);
  await start(page);
  expect(await framesInASecond(page)).toBeGreaterThan(20);
  const before = await page.evaluate(() => window.game!.state().spring);
  await expect.poll(() => page.evaluate(() => window.game!.state().spring), { timeout: 5000 }).toBeLessThan(before);
  const shot = await page.screenshot();
  await info.attach('plate', { body: shot, contentType: 'image/png' });
  const c = content(shot);
  expect(c.lit, 'share of the screen lit').toBeGreaterThan(0.05);
  expect(c.spread, 'variety in the picture').toBeGreaterThan(15);
  expect(await page.evaluate(() => window.game!.invariants())).toEqual([]);
  // the middle of every hole is somewhere on the screen
  for (let hole = 0; hole < 2; hole++) {
    const at = await page.evaluate((h) => window.game!.where(h), hole);
    expect(at!.x).toBeGreaterThan(0);
    expect(at!.x).toBeLessThan(1280);
    expect(at!.y).toBeGreaterThan(0);
    expect(at!.y).toBeLessThan(800);
  }
  expect(await page.evaluate(() => window.game!.where(99))).toBe(null);
  expect(problems).toEqual([]);
});

test('keeps the plate and the level across a reload', async ({ page }) => {
  const problems = watch(page);
  await start(page);
  const before = await page.evaluate(() => {
    const g = window.game!;
    g.pause();
    g.open('four-holes');
    g.place({ hole: 2, tier: 0, size: 2 });
    g.step(1);
    return g.state();
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.game?.ready ?? false), { timeout: 60_000 }).toBe(true);
  const after = await page.evaluate(() => window.game!.state());
  expect(after.level).toBe('four-holes');
  expect(after.placed).toEqual(before.placed);
  expect(problems).toEqual([]);
});

test('says so where there is no WebGPU', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined }));
  await page.goto('/');
  await expect(page.locator('#bootMsg')).toHaveText('This game needs WebGPU, which this browser does not have.');
  await expect(page.locator('#boot')).not.toHaveClass(/gone/);
  expect(await page.evaluate(() => window.game === undefined)).toBe(true);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('boots, and nothing is wider than the screen', async ({ page }, info) => {
    const problems = watch(page);
    await start(page);
    await info.attach('phone', { body: await page.screenshot(), contentType: 'image/png' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    expect(problems).toEqual([]);
  });
});
