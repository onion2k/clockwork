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
    g.open('piggyback');
    g.place({ hole: 2, tier: 0, size: 2 });
    g.step(1);
    return g.state();
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.game?.ready ?? false), { timeout: 60_000 }).toBe(true);
  const after = await page.evaluate(() => window.game!.state());
  expect(after.level).toBe('piggyback');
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
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });

  test('a slow one gives up a little at a time, every rung still draws the plate, and what made nothing quicker is taken back', async ({
    page,
  }, info) => {
    const problems = watch(page);
    await start(page, { paused: true });
    const wide = () => page.locator('#view').evaluate((c: HTMLCanvasElement) => c.width);
    const seen: [number, boolean, boolean, number][] = [];
    for (let rung = 0; rung < 4; rung++) {
      const { scale, occlusion, air } = await page.evaluate(() => {
        window.game!.step(1);
        return window.game!.rung();
      });
      seen.push([scale, occlusion, air, await wide()]);
      const shot = await page.screenshot();
      await info.attach(`rung ${rung}`, { body: shot, contentType: 'image/png' });
      expect(content(shot).spread, `variety in the picture at rung ${rung}`).toBeGreaterThan(15);
      // a slow machine's frames, no quicker for anything it gives up, until it has had enough of them
      await page.evaluate(() => {
        const was = JSON.stringify(window.game!.rung());
        for (let i = 0; i < 300 && JSON.stringify(window.game!.rung()) === was; i++) window.game!.slow(40);
      });
    }
    expect(seen).toEqual([
      [2, true, true, 780],
      [2, false, false, 780],
      [1.5, false, false, 585],
      [2, true, true, 780],
    ]);
    // what a finger will be read by is in the screen's own points, and does not move with the pixels
    expect((await page.evaluate(() => window.game!.where(0)))!.x).toBeLessThan(390);
    expect(problems).toEqual([]);
  });

  test('boots, and nothing is wider than the screen', async ({ page }, info) => {
    const problems = watch(page);
    await start(page);
    await info.attach('phone', { body: await page.screenshot(), contentType: 'image/png' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    expect(problems).toEqual([]);
  });
});
