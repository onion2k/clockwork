/**
 * The eye turned a little way round by a finger on nothing, or by two: on the
 * plate and on the easel, and gone back when it is let go. Nothing that is
 * played with is touched by it.
 */
import { expect, test, type Page } from '@playwright/test';
import { fingers, start, watch } from './game';

test.describe.configure({ mode: 'parallel' });

const turned = (page: Page) => page.evaluate(() => window.game!.turned());
/** So many frames of the game, once the browser has handed over what the fingers have done: it keeps their moves for its next frame. */
const step = (page: Page, frames: number) =>
  page.evaluate(async (n) => {
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    window.game!.step(n);
  }, frames);
const state = (page: Page) => page.evaluate(() => window.game!.state());
const STILL = { side: 0, up: 0 };
/** The furthest it goes, in radians. */
const SIDE = (25 * Math.PI) / 180,
  UP = (15 * Math.PI) / 180;
/** A level with room on its plate, clear, with the places that a test presses: the tray's first wheel, and a bare corner. */
const open = (page: Page, id = 'up-and-over') =>
  page.evaluate((level) => {
    const g = window.game!;
    g.open(level);
    g.restart();
    g.step(120);
    const { plate } = g.extent();
    return { from: g.inTray(1)!, to: g.where(3)!, bare: { x: plate.left + 30, y: plate.top + 30 } };
  }, id);

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });

  test('a finger on a bare place turns the eye as far as it may go, and it goes back when that is let go', async ({
    page,
  }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    const { bare } = await open(page),
      touch = await fingers(page);
    await touch.send('touchStart', bare);
    await touch.send('touchMove', { x: bare.x + 40, y: bare.y });
    await step(page, 30);
    const a = await turned(page);
    expect(Math.abs(a.side)).toBeGreaterThan(0.05);
    expect(Math.abs(a.side)).toBeLessThan(SIDE);
    await touch.send('touchMove', { x: bare.x + 330, y: bare.y + 600 });
    await step(page, 60);
    const b = await turned(page);
    // it is harder to turn the further it is gone
    expect(Math.abs(b.side)).toBeGreaterThan(0.8 * SIDE);
    expect(Math.abs(b.side)).toBeLessThan(SIDE);
    expect(Math.abs(b.up)).toBeCloseTo(UP, 2);
    await touch.send('touchEnd');
    await step(page, 120);
    expect(await turned(page)).toEqual(STILL);
    expect((await state(page)).placed).toEqual([]);
    expect(problems).toEqual([]);
  });

  test('two fingers turn it anywhere, and a wheel that was in the hand is where it came from', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    const { from, to } = await open(page),
      touch = await fingers(page);
    await touch.send('touchStart', from);
    await touch.send('touchMove', to);
    await step(page, 4);
    expect((await page.evaluate(() => window.game!.hand())).held).not.toBe(null);
    const other = { x: to.x + 60, y: to.y + 90, id: 2 };
    await touch.send('touchStart', to, other);
    await step(page, 2);
    expect((await page.evaluate(() => window.game!.hand())).held).toBe(null);
    await touch.send('touchMove', { x: to.x - 80, y: to.y }, { ...other, x: other.x - 80 });
    await step(page, 30);
    expect(Math.abs((await turned(page)).side)).toBeGreaterThan(0.1);
    await touch.send('touchEnd');
    await step(page, 120);
    expect(await turned(page)).toEqual(STILL);
    expect((await state(page)).placed).toEqual([]);
    // and it is played as it was
    await touch.drag(from, to);
    await step(page, 2);
    expect((await state(page)).placed).toHaveLength(1);
    expect(problems).toEqual([]);
  });

  test('a wheel in the hand never turns it, nor does one put in while it is on its way back', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    const { from, to, bare } = await open(page),
      touch = await fingers(page);
    await touch.send('touchStart', from);
    await touch.send('touchMove', { x: to.x, y: to.y + 60 });
    await step(page, 10);
    expect(await turned(page)).toEqual(STILL);
    await touch.send('touchMove', from);
    await touch.send('touchEnd');
    await step(page, 2);
    expect((await state(page)).placed).toEqual([]);
    await touch.send('touchStart', bare);
    await touch.send('touchMove', { x: bare.x + 200, y: bare.y });
    await step(page, 40);
    await touch.send('touchEnd');
    // the hole is where it is seen, wherever the eye has got to
    const seen = await page.evaluate(() => ({ from: window.game!.inTray(1)!, to: window.game!.where(3)! }));
    expect(Math.hypot(seen.to.x - to.x, seen.to.y - to.y)).toBeGreaterThan(4);
    await touch.drag(seen.from, seen.to);
    await step(page, 2);
    expect((await state(page)).placed.map((p) => ('hole' in p ? p.hole : null))).toEqual([3]);
    expect(problems).toEqual([]);
  });

  test('the easel is turned as the plate is', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    await open(page, 'first-flower');
    await page.getByRole('button', { name: 'Look at the drawing', exact: true }).tap();
    await step(page, 60);
    const touch = await fingers(page),
      { easel } = await page.evaluate(() => window.game!.extent()),
      at = { x: (easel!.left + easel!.right) / 2, y: (easel!.top + easel!.bottom) / 2 };
    await touch.send('touchStart', at);
    await touch.send('touchMove', { x: at.x - 150, y: at.y - 100 });
    await step(page, 40);
    const { side, up } = await turned(page);
    expect(Math.abs(side)).toBeGreaterThan(0.1);
    expect(Math.abs(up)).toBeGreaterThan(0.05);
    // and it has not gone back to the plate for that
    expect((await page.evaluate(() => window.game!.gaze())).over).toBe(1);
    await touch.send('touchEnd');
    await step(page, 120);
    expect(await turned(page)).toEqual(STILL);
    expect(problems).toEqual([]);
  });

  test('with less motion asked for it goes with the finger, and is back at once', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await start(page, { paused: true });
    const { bare } = await open(page),
      touch = await fingers(page);
    await touch.send('touchStart', bare);
    await touch.send('touchMove', { x: bare.x + 150, y: bare.y });
    await step(page, 1);
    expect(Math.abs((await turned(page)).side)).toBeGreaterThan(0.1);
    await touch.send('touchEnd');
    await step(page, 1);
    expect(await turned(page)).toEqual(STILL);
  });
});

test('a mouse turns it by a bare place, and back when the button comes up off the page', async ({ page }) => {
  const problems = watch(page);
  await start(page, { paused: true });
  const { bare } = await open(page);
  await page.mouse.move(bare.x, bare.y);
  await page.mouse.down();
  await page.mouse.move(bare.x + 200, bare.y + 40, { steps: 4 });
  await step(page, 40);
  expect(Math.abs((await turned(page)).side)).toBeGreaterThan(0.05);
  await page.mouse.up();
  await step(page, 120);
  expect(await turned(page)).toEqual(STILL);
  expect((await state(page)).placed).toEqual([]);
  expect(problems).toEqual([]);
});

test('a frame costs no more than it may while the eye is turned', async ({ page }) => {
  await start(page, { paused: true });
  await open(page);
  await page.evaluate(() => window.game!.turnTo(0.3, 0.2));
  expect(await page.evaluate(() => window.game!.measureFrame(24))).toBeLessThan(8);
});
