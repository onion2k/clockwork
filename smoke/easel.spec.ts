/**
 * The easel beside the plate, and the page's button that goes over to it: on
 * a screen with room for one of the two, and on one that shows them both.
 */
import { expect, test, type Page } from '@playwright/test';
import { fingers, start, watch } from './game';
import { HALTED } from './halting';

test.describe.configure({ mode: 'parallel' });

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const GO = 'Look at the drawing',
  BACK = 'Back to the plate';
const gaze = (page: Page) => page.evaluate(() => window.game!.gaze());
const step = (page: Page, frames: number) => page.evaluate((n) => window.game!.step(n), frames);
const state = (page: Page) => page.evaluate(() => window.game!.state());
/** A level with an easel, its plate clear, and run for a moment. */
const open = (page: Page, id = 'first-flower') =>
  page.evaluate((level) => {
    const g = window.game!;
    g.open(level);
    g.restart();
    g.step(120);
  }, id);
const solve = (page: Page) =>
  page.evaluate(() => {
    const g = window.game!;
    for (const p of g.answers()[0]) g.place(p);
    g.step(1);
  });
/** How much of the button's little bed of sand is darker than that is: the furrows, and the stones. */
const raked = (page: Page) =>
  page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('#easel canvas')!,
      { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
    let n = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i] < 165) n++;
    return n / (data.length / 4);
  });

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });

  test('is gone over to by its button and come back from, and the plate is not to be taken hold of meanwhile', async ({
    page,
  }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    await open(page);
    const touch = await fingers(page);
    const plate = await page.evaluate(() => ({ from: window.game!.inTray(1)!, to: window.game!.where(3)! }));
    await button(page, GO).tap();
    await step(page, 60);
    expect(await gaze(page)).toEqual({ over: 1, away: true, both: false, there: false });
    // all of the easel is on the screen, and nothing of the page's is over it
    const { easel } = await page.evaluate(() => window.game!.extent());
    expect(easel!.left).toBeGreaterThanOrEqual(0);
    expect(easel!.right).toBeLessThanOrEqual(390);
    const under = (await button(page, BACK).boundingBox())!;
    expect(easel!.bottom).toBeLessThan(under.y);
    // where a wheel was in the tray there is nothing now
    await touch.drag(plate.from, plate.to);
    await step(page, 2);
    expect((await state(page)).placed).toEqual([]);
    // and what is to be done at the plate is not said here
    await expect(page.locator('#line')).toBeHidden();
    await button(page, BACK).tap();
    await step(page, 60);
    expect(await gaze(page)).toEqual({ over: 0, away: false, both: false, there: true });
    await expect(page.locator('#line')).toBeVisible();
    await touch.drag(plate.from, plate.to);
    await step(page, 2);
    expect((await state(page)).placed).toHaveLength(1);
    expect(problems).toEqual([]);
  });

  test('is gone over to by itself when the plate comes right, with Next beside its button; and an undo is seen done', async ({
    page,
  }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    await open(page);
    await solve(page);
    expect((await gaze(page)).away).toBe(false);
    await step(page, 120);
    expect((await gaze(page)).over).toBe(1);
    await expect(page.locator('#line')).toHaveText('Solved');
    await expect(page.locator('#line')).toBeVisible();
    await expect(button(page, 'Next')).toBeVisible();
    await button(page, 'Undo').tap();
    await step(page, 60);
    expect((await gaze(page)).over).toBe(0);
    expect((await state(page)).solved).toBe(false);
    expect(problems).toEqual([]);
  });

  test('is not gone over to with a wheel in the hand, and its button gives that up', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    // one with wheels to spare
    await open(page, 'full-bloom');
    await solve(page);
    const touch = await fingers(page),
      from = await page.evaluate(() => window.game!.inTray(1)!);
    await touch.send('touchStart', from);
    await touch.send('touchMove', { x: from.x, y: from.y - 60 });
    await step(page, 200);
    expect((await page.evaluate(() => window.game!.hand())).held).not.toBe(null);
    expect((await gaze(page)).over).toBe(0);
    await touch.send('touchEnd');
    await step(page, 60);
    expect((await gaze(page)).over).toBe(1);
    // and one that is held as the button is pressed goes back where it came from
    await open(page, 'full-bloom');
    await step(page, 200);
    const left = (await state(page)).left;
    await touch.send('touchStart', from);
    await touch.send('touchMove', { x: from.x, y: from.y - 60 });
    await button(page, GO).dispatchEvent('click');
    await step(page, 60);
    expect((await gaze(page)).over).toBe(1);
    expect((await page.evaluate(() => window.game!.hand())).held).toBe(null);
    await touch.send('touchEnd');
    expect((await state(page)).left).toEqual(left);
    expect(await page.evaluate(() => window.game!.invariants())).toEqual([]);
    expect(problems).toEqual([]);
  });

  test('has the last thing that a machine made on its button, whether that was spoilt or not, and nothing before there is one', async ({
    page,
  }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    /** What is on the button by now, from a frame of its own. */
    const little = () =>
      page.evaluate(async () => {
        window.game!.step(10);
        // it is painted by the page's own next frame
        for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
        return document.querySelector<HTMLCanvasElement>('#easel canvas')!.toDataURL();
      });
    for (const { kind, levels } of HALTED.slice(1)) {
      const { id, answer, whole } = levels[0];
      // before the spring has brought anything down: the first of each is done well, for the row is standing
      await page.evaluate((level) => {
        window.game!.open(level);
        window.game!.restart();
      }, id);
      await step(page, 1);
      await expect(button(page, 'Look at the machine')).toBeVisible();
      const none = await little();
      await page.evaluate((on) => {
        for (const p of on) window.game!.place(p);
        window.game!.step(1500);
      }, whole);
      const spoilt = await little();
      // it is seen again from the plate, once it is right
      await page.evaluate((on) => {
        const g = window.game!;
        g.restart();
        for (const p of on) g.place(p);
        g.step(1500);
      }, answer);
      await button(page, BACK).tap();
      await step(page, 200);
      const well = await little();
      // the first picture of a film may be the last one shown as well
      expect([none, well], kind).not.toContain(spoilt);
      if (kind !== 'show') expect(well, kind).not.toBe(none);
    }
    // and another level's is not the last one's
    await open(page, 'first-flower');
    await expect(button(page, GO)).toBeVisible();
    expect(problems).toEqual([]);
  });

  test('has its drawing on its button as it is made, and no button where a level has none', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    await open(page, 'widdershins');
    await expect.poll(() => raked(page)).toBeGreaterThan(0.005);
    const bare = await raked(page);
    await solve(page);
    // long enough for more to be drawn, and not for it to be gone over to
    await step(page, 60);
    await expect.poll(() => raked(page)).not.toBe(bare);
    await page.evaluate(() => window.game!.open('low-and-high'));
    await expect(page.locator('#easel')).toBeHidden();
    expect(await gaze(page)).toEqual({ over: 0, away: false, both: false, there: true });
    expect(problems).toEqual([]);
  });

  test('is there at once where less motion is asked for', async ({ page }) => {
    const problems = watch(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await start(page, { paused: true });
    await open(page);
    await button(page, GO).tap();
    await step(page, 1);
    expect((await gaze(page)).over).toBe(1);
    expect(problems).toEqual([]);
  });
});

for (const [width, height] of [
  [270, 600],
  [320, 568],
  [768, 1024],
])
  test(`its button and Next are apart, in reach and off the easel at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await start(page, { paused: true });
    await open(page);
    await solve(page);
    await step(page, 150);
    const boxes: { x: number; y: number; width: number; height: number }[] = [];
    for (const name of ['Undo', BACK, 'Next', 'Clear the plate']) boxes.push((await button(page, name).boundingBox())!);
    const { easel } = await page.evaluate(() => window.game!.extent());
    boxes.forEach((b, i) => {
      expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(44);
      expect(b.y).toBeGreaterThan(easel!.bottom);
      expect(b.x + b.width).toBeLessThanOrEqual(i < 3 ? boxes[i + 1].x : width);
    });
    const line = (await page.locator('#line').boundingBox())!;
    expect(line.y).toBeGreaterThan(easel!.bottom - 1);
    expect(line.y + line.height).toBeLessThan(boxes[1].y);
  });

for (const [width, height] of [
  [1280, 800],
  [844, 390],
])
  test(`is seen beside the plate, with no button for it, at ${width}x${height}`, async ({ page }) => {
    const problems = watch(page);
    await page.setViewportSize({ width, height });
    await start(page, { paused: true });
    await open(page);
    expect(await gaze(page)).toEqual({ over: 0, away: false, both: true, there: true });
    await expect(page.locator('#easel')).toBeHidden();
    const { plate, easel } = await page.evaluate(() => window.game!.extent());
    expect(plate.right).toBeLessThan(easel!.left);
    expect(easel!.right).toBeLessThan(width);
    // it comes right, and there is nowhere to go
    await solve(page);
    await step(page, 200);
    expect((await gaze(page)).over).toBe(0);
    // turned to a screen with room for one, it is the plate that is seen, and there is the button
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(button(page, GO)).toBeVisible();
    expect(await gaze(page)).toEqual({ over: 0, away: false, both: false, there: true });
    expect(problems).toEqual([]);
  });
