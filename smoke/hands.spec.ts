/**
 * The game played by hand: real touches on a phone's screen, and a real
 * mouse on a desktop's. Nothing is placed through the test API unless the
 * thing under test is what comes after; what is read back is.
 */
import { expect, test, type Page } from '@playwright/test';
import type { Size } from '../src/level';
import type { Part } from '../src/train';
import { fingers, start, watch, type At } from './game';

const where = async (page: Page, hole: number) => (await page.evaluate((h) => window.game!.where(h), hole))!;
const inTray = async (page: Page, size: Size) => (await page.evaluate((s) => window.game!.inTray(s), size))!;
const state = (page: Page) => page.evaluate(() => window.game!.state());
const hand = (page: Page) => page.evaluate(() => window.game!.hand());
const step = (page: Page, frames: number) => page.evaluate((n) => window.game!.step(n), frames);

async function sound(page: Page) {
  expect(await page.evaluate(() => window.game!.invariants())).toEqual([]);
}

/** A level opened with its plate clear, and its first answer, lower wheels first. */
async function open(page: Page, id: string): Promise<Part[]> {
  const answer = await page.evaluate((level) => {
    const g = window.game!;
    g.open(level);
    g.restart();
    return g.answers()[0];
  }, id);
  return answer.sort((a, b) => a.tier - b.tier || b.hole - a.hole);
}

const sorted = (parts: Part[]) => parts.map((p) => `${p.hole} ${p.tier} ${p.size}`).sort();

test.describe('by touch', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });

  test('four holes is solved by dragging alone', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    const touch = await fingers(page);
    const answer = await open(page, 'four-holes');
    for (const part of answer) {
      await touch.drag(await inTray(page, part.size), await where(page, part.hole));
      await step(page, 2);
      await sound(page);
    }
    expect(sorted((await state(page)).placed)).toEqual(sorted(answer));
    expect((await state(page)).solved).toBe(true);
    expect(problems).toEqual([]);
  });

  test('your own way is solved by tapping alone', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    const touch = await fingers(page);
    const answer = await open(page, 'your-own-way');
    for (const part of answer) {
      if ((await hand(page)).armed !== part.size) await touch.tap(await inTray(page, part.size));
      await touch.tap(await where(page, part.hole));
      await step(page, 2);
      await sound(page);
    }
    expect(sorted((await state(page)).placed)).toEqual(sorted(answer));
    expect((await state(page)).solved).toBe(true);
    expect(problems).toEqual([]);
  });

  test('a wheel is dragged off to the tray and undone, and moved to the other tier by a tap', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    const touch = await fingers(page);
    await open(page, 'four-holes');
    await touch.drag(await inTray(page, 2), await where(page, 2));
    await touch.drag(await where(page, 2), await inTray(page, 2));
    expect((await state(page)).placed).toEqual([]);
    await page.evaluate(() => window.game!.undo());
    expect((await state(page)).placed).toEqual([{ hole: 2, tier: 0, size: 2 }]);
    await touch.tap(await where(page, 2));
    expect((await state(page)).placed).toEqual([{ hole: 2, tier: 1, size: 2 }]);
    await sound(page);
    expect(problems).toEqual([]);
  });

  test('a second finger in the middle of a drag loses nothing', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    const touch = await fingers(page);
    await open(page, 'four-holes');
    await page.evaluate(() => window.game!.place({ hole: 2, tier: 0, size: 2 }));
    const before = await state(page);
    const from = await where(page, 2),
      to = await where(page, 3),
      other = await inTray(page, 3);
    await touch.send('touchStart', from);
    await touch.send('touchMove', to);
    expect((await hand(page)).held).not.toBe(null);
    expect((await state(page)).placed).toEqual([]);
    await touch.send('touchStart', to, { ...other, id: 2 });
    expect((await hand(page)).held).toBe(null);
    await touch.send('touchMove', from, { ...other, id: 2 });
    await touch.send('touchEnd');
    const after = await state(page);
    expect(after.placed).toEqual(before.placed);
    expect(after.left).toEqual(before.left);
    await sound(page);
    // and the next finger is read as ever
    await touch.tap(other);
    expect((await hand(page)).armed).toBe(3);
    expect(problems).toEqual([]);
  });

  test('a hold on a stack shows the lower wheel, and a drag from it brings that one', async ({ page }, info) => {
    const problems = watch(page);
    await start(page, { paused: true });
    const touch = await fingers(page);
    await open(page, 'four-holes');
    await page.evaluate(() => {
      window.game!.place({ hole: 2, tier: 0, size: 2 });
      window.game!.place({ hole: 2, tier: 1, size: 1 });
    });
    const at = await where(page, 2);
    await touch.send('touchStart', at);
    await step(page, 40);
    expect((await hand(page)).peek).toEqual({ hole: 2, amount: 1 });
    await info.attach('peek', { body: await page.screenshot(), contentType: 'image/png' });
    await touch.send('touchMove', { x: at.x, y: at.y + 40 });
    expect((await hand(page)).held!.size).toBe(2);
    await step(page, 40);
    expect((await hand(page)).peek).toBe(null);
    await touch.send('touchEnd');
    await sound(page);
    expect(problems).toEqual([]);
  });

  test('every target is at least 44 pixels: each cell of the tray, and round every hole', async ({ page }) => {
    test.setTimeout(180_000);
    const problems = watch(page);
    await start(page, { paused: true });
    const touch = await fingers(page);
    // the middle of a target and 22 pixels each way from it
    const round = ({ x, y }: At): At[] => [
      { x: x - 22, y },
      { x: x + 22, y },
      { x, y: y - 22 },
      { x, y: y + 22 },
    ];
    const levels = await page.evaluate(() => window.game!.levels().map((l) => l.id));
    for (const id of levels) {
      await open(page, id);
      const sizes = await page.evaluate(() =>
        ([1, 2, 3, 4] as const).filter((s) => window.game!.state().left[s - 1] > 0),
      );
      for (const size of sizes)
        for (const at of round(await inTray(page, size))) {
          await touch.tap(at);
          expect((await hand(page)).armed, `${id}: the cell of size ${size}`).toBe(size);
          // tapped again, to disarm
          await touch.tap(at);
        }
      const holes = await page.evaluate(() => {
        let n = 0;
        while (window.game!.where(n)) n++;
        return n;
      });
      for (let hole = 0; hole < holes; hole++)
        for (const at of round(await where(page, hole))) {
          await page.evaluate(() => window.game!.restart());
          await step(page, 1);
          await touch.tap(await inTray(page, sizes[0]));
          await touch.tap(at);
          // on the hole it goes on there, or says why not; only a tap on nothing does neither
          const { said } = await hand(page);
          const placed = (await state(page)).placed;
          if (placed.length) expect(placed[0].hole, `${id}: hole ${hole}`).toBe(hole);
          else expect(said, `${id}: hole ${hole}`).not.toBe(null);
          if ((await hand(page)).armed !== null) await touch.tap(await inTray(page, sizes[0]));
        }
    }
    await sound(page);
    expect(problems).toEqual([]);
  });
});

test.describe('by mouse', () => {
  test('a drag goes on when the window loses the focus, both ways, and ends if the button came up unseen', async ({
    page,
  }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    await open(page, 'first-turn');
    const tray = await inTray(page, 2),
      hole = await where(page, 1);
    const blurred = async (from: At, to: At) => {
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(to.x, to.y, { steps: 4 });
      await page.evaluate(() => dispatchEvent(new Event('blur')));
      await page.mouse.up();
      return (await state(page)).placed.length;
    };
    expect(await blurred(tray, hole), 'from the tray to the hole').toBe(1);
    expect(await blurred(hole, tray), 'from the hole to the tray').toBe(0);
    // a button let go where the page could not hear of it: the next it hears is a move with none down
    await page.mouse.move(tray.x, tray.y);
    await page.mouse.down();
    await page.mouse.move(hole.x, hole.y, { steps: 4 });
    expect((await hand(page)).held).not.toBe(null);
    await page.evaluate(({ x, y }) => {
      const at = { clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', buttons: 0, bubbles: true };
      document.querySelector('#view')!.dispatchEvent(new PointerEvent('pointermove', at));
    }, hole);
    expect((await hand(page)).held).toBe(null);
    expect((await state(page)).placed).toEqual([]);
    await page.mouse.up();
    await sound(page);
    expect(problems).toEqual([]);
  });

  test('four holes is solved by dragging', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    const answer = await open(page, 'four-holes');
    for (const part of answer) {
      const from = await inTray(page, part.size),
        to = await where(page, part.hole);
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(to.x, to.y, { steps: 4 });
      await page.mouse.up();
      await step(page, 2);
      await sound(page);
    }
    expect((await state(page)).solved).toBe(true);
    // the other buttons take nothing
    const at = await where(page, 2);
    await page.mouse.move(at.x, at.y);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(at.x + 100, at.y, { steps: 4 });
    expect((await hand(page)).held).toBe(null);
    await page.mouse.up({ button: 'right' });
    expect(problems).toEqual([]);
  });
});
