/**
 * The game played by hand: real touches on a phone's screen, and a real
 * mouse on a desktop's. Nothing is placed through the test API unless the
 * thing under test is what comes after; what is read back is.
 */
import { expect, test, type Page } from '@playwright/test';
import type { Kind } from '../src/game';
import { CHAPTERS } from '../src/levels';
import type { Chain, Part } from '../src/train';
import { planTray } from '../src/tray';
import { eyeFor, holeAt, seenAt, TRAY } from '../src/view';
import { fingers, start, watch, type At } from './game';

// each has a page of its own, so they are gone through as many at a time as there are workers
test.describe.configure({ mode: 'parallel' });

const where = async (page: Page, target: number | Chain) =>
  (await page.evaluate((t) => window.game!.where(t), target))!;
const onChain = async (page: Page) => (await page.evaluate(() => window.game!.onChain()))!;
const inTray = async (page: Page, size: Kind) => (await page.evaluate((s) => window.game!.inTray(s), size))!;
const state = (page: Page) => page.evaluate(() => window.game!.state());
const hand = (page: Page) => page.evaluate(() => window.game!.hand());
const step = (page: Page, frames: number) => page.evaluate((n) => window.game!.step(n), frames);

async function sound(page: Page) {
  expect(await page.evaluate(() => window.game!.invariants())).toEqual([]);
}

/** A level opened with its plate clear, and the wheels of its first answer, lower ones first. */
async function open(page: Page, id: string): Promise<Part[]> {
  const answer = await page.evaluate((level) => {
    const g = window.game!;
    g.open(level);
    g.restart();
    return g.answers()[0].filter((p) => 'size' in p);
  }, id);
  return answer.sort((a, b) => a.tier - b.tier || b.hole - a.hole);
}

const sorted = (parts: Part[]) => parts.map((p) => `${p.hole} ${p.tier} ${p.size}`).sort();

test.describe('by touch', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });

  test('a level with a stack is solved by dragging alone', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    const touch = await fingers(page);
    const answer = await open(page, 'which-on-which');
    for (const part of answer) {
      await touch.drag(await inTray(page, part.size), await where(page, part.hole));
      await step(page, 2);
      await sound(page);
    }
    expect(sorted((await state(page)).placed)).toEqual(sorted(answer));
    expect((await state(page)).solved).toBe(true);
    expect(problems).toEqual([]);
  });

  test('a budget is solved by tapping alone', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    const touch = await fingers(page);
    const answer = await open(page, 'anything-goes');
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

  test('a level with a chain is solved by hand', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    const touch = await fingers(page);
    for (const part of await open(page, 'set-in-its-ways'))
      await touch.drag(await inTray(page, part.size), await where(page, part.hole));
    expect((await state(page)).solved).toBe(false);
    // from the dial's own wheel to the upper of the two
    const chain = { tier: 1, from: 1, to: 2 } as const;
    await touch.drag(await inTray(page, 'chain'), await where(page, chain));
    await step(page, 2);
    await sound(page);
    const now = await state(page);
    expect([now.solved, now.chain, now.chainLeft]).toEqual([true, chain, 0]);
    expect(problems).toEqual([]);
  });

  test('a chain is put on by taps, dragged off by its run, undone, and comes off with a wheel', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    const touch = await fingers(page);
    const chain = { tier: 1, from: 1, to: 2 } as const;
    for (const part of await open(page, 'set-in-its-ways')) await page.evaluate((p) => window.game!.place(p), part);
    await touch.tap(await inTray(page, 'chain'));
    expect((await hand(page)).armed).toBe('chain');
    expect((await hand(page)).rings.sort()).toEqual([1, 2]);
    await touch.tap(await where(page, 2));
    expect((await state(page)).chain).toEqual(chain);
    // off by its run, and seen loose on the way
    const [run, tray] = [await onChain(page), await inTray(page, 'chain')];
    await touch.send('touchStart', run);
    await touch.send('touchMove', { x: (run.x + tray.x) / 2, y: (run.y + tray.y) / 2 });
    await touch.send('touchMove', tray);
    // the browser hands a move on with its next frame
    await expect.poll(async () => (await hand(page)).heldChain).toMatchObject({ on: null });
    await touch.send('touchEnd');
    expect((await state(page)).chain).toBe(null);
    expect((await state(page)).chainLeft).toBe(1);
    await page.evaluate(() => window.game!.undo());
    expect((await state(page)).chain).toEqual(chain);
    // a wheel it is on takes it along, and one undo brings both
    await touch.drag(await where(page, 2), await inTray(page, 1));
    expect((await state(page)).chain).toBe(null);
    expect((await state(page)).placed).toHaveLength(1);
    await page.evaluate(() => window.game!.undo());
    expect((await state(page)).chain).toEqual(chain);
    expect((await state(page)).solved).toBe(true);
    await sound(page);
    expect(problems).toEqual([]);
  });

  test('a wheel is dragged off to the tray and undone, and moved to the other tier by a tap', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    const touch = await fingers(page);
    await open(page, 'which-on-which');
    await touch.drag(await inTray(page, 2), await where(page, 4));
    await touch.drag(await where(page, 4), await inTray(page, 2));
    expect((await state(page)).placed).toEqual([]);
    await page.evaluate(() => window.game!.undo());
    expect((await state(page)).placed).toEqual([{ hole: 4, tier: 0, size: 2 }]);
    await touch.tap(await where(page, 4));
    expect((await state(page)).placed).toEqual([{ hole: 4, tier: 1, size: 2 }]);
    await sound(page);
    expect(problems).toEqual([]);
  });

  test('the wheel a dial has of its own stays, however it is pressed, and nothing goes on it', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    const touch = await fingers(page);
    await open(page, 'the-gap');
    const [dial, tray] = [await where(page, 1), await inTray(page, 2)];
    await touch.drag(dial, tray);
    expect((await hand(page)).said).toBe('stays');
    await touch.tap(dial);
    expect((await hand(page)).said).toBe('stays');
    await touch.drag(tray, dial);
    expect((await hand(page)).said).toBe('the dial');
    const now = await state(page);
    expect([now.placed, now.left[1]]).toEqual([[], 1]);
    expect(now.dials[0]).toMatchObject({ hole: 1, tier: 0, size: 2 });
    await sound(page);
    expect(problems).toEqual([]);
  });

  test('a second finger in the middle of a drag loses nothing', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    const touch = await fingers(page);
    await open(page, 'which-on-which');
    await page.evaluate(() => window.game!.place({ hole: 4, tier: 0, size: 2 }));
    const before = await state(page);
    const from = await where(page, 4),
      to = await where(page, 2),
      other = await inTray(page, 1);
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
    expect((await hand(page)).armed).toBe(1);
    expect(problems).toEqual([]);
  });

  test('a hold on a stack shows the lower wheel, and a drag from it brings that one', async ({ page }, info) => {
    const problems = watch(page);
    await start(page, { paused: true });
    const touch = await fingers(page);
    await open(page, 'which-on-which');
    await page.evaluate(() => {
      window.game!.place({ hole: 4, tier: 0, size: 2 });
      window.game!.place({ hole: 4, tier: 1, size: 1 });
    });
    const at = await where(page, 4);
    await touch.send('touchStart', at);
    await step(page, 40);
    expect((await hand(page)).peek).toEqual({ hole: 4, amount: 1 });
    await info.attach('peek', { body: await page.screenshot(), contentType: 'image/png' });
    await touch.send('touchMove', { x: at.x, y: at.y + 40 });
    expect((await hand(page)).held!.size).toBe(2);
    await step(page, 40);
    expect((await hand(page)).peek).toBe(null);
    await touch.send('touchEnd');
    await sound(page);
    expect(problems).toEqual([]);
  });

  test('every target of every level is where the unit tests tap it, for 22 pixels each way', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    // the eye that test/drag.test.ts has: what the page keeps clear for its buttons does not move it on this screen
    const eye = eyeFor(390, 844);
    const at = (x: number, y: number): At => {
      const [u, v] = seenAt(eye, x, y);
      return { x: u * 390, y: v * 844 };
    };
    const levels = CHAPTERS.flatMap((chapter) => chapter.levels);
    const seen = await page.evaluate(
      (ids) =>
        ids.map((id) => {
          const g = window.game!,
            holes: { x: number; y: number }[] = [];
          g.open(id);
          g.step(1);
          for (let n = 0; g.where(n); n++) holes.push(g.where(n)!);
          return { holes, cells: ([1, 2, 3, 4, 'step', 'chain'] as const).map((kind) => g.inTray(kind)) };
        }),
      levels.map(({ id }) => id),
    );
    for (const [i, level] of levels.entries()) {
      const { cells, step: ticking, chain } = planTray(level),
        lying = [...[1, 2, 3, 4].map((size) => cells.find((c) => c.size === size)), ticking, chain];
      expect(seen[i].holes, level.id).toHaveLength(level.holes.length);
      const pairs = [
        ...seen[i].holes.map((hole, n) => [hole, at(...holeAt(level, n))] as const),
        ...seen[i].cells.map((cell, n) => [cell, lying[n] ? at(lying[n].x, TRAY.y) : null] as const),
      ];
      for (const [has, should] of pairs) {
        expect(has === null, level.id).toBe(should === null);
        if (has && should) expect(Math.hypot(has.x - should.x, has.y - should.y), level.id).toBeLessThan(0.5);
      }
    }
    expect(problems).toEqual([]);
  });

  // The first and the last of each chapter: test/drag.test.ts taps every level so, through the same hands, and this is
  // that the page hands them the taps. A chapter at a time, which can then be gone through side by side.
  for (const { name, levels } of CHAPTERS)
    test(`every target is at least 44 pixels: each cell of the tray, and round every hole, in “${name}”`, async ({
      page,
    }) => {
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
      for (const { id } of [levels[0], levels.at(-1)!]) {
        await open(page, id);
        // asked for all at once: it is the going to and fro that takes the time, and there are thousands of taps
        const { cells, holes } = await page.evaluate(() => {
          const g = window.game!,
            { left, chainLeft } = g.state(),
            holes: { x: number; y: number }[] = [];
          const kinds = [
            ...([1, 2, 3, 4] as const).filter((s) => left[s - 1] > 0),
            ...(chainLeft ? ['chain' as const] : []),
          ];
          for (let n = 0; g.where(n); n++) holes.push(g.where(n)!);
          return { cells: kinds.map((kind) => ({ kind, at: g.inTray(kind)! })), holes };
        });
        for (const { kind, at } of cells)
          for (const near of round(at)) {
            await touch.tap(near);
            expect((await hand(page)).armed, `${id}: the cell of size ${kind}`).toBe(kind);
            // tapped again, to disarm
            await touch.tap(near);
          }
        // two levels have only a chain or a belt, and nothing to put in a hole
        if (cells[0].kind === 'chain') continue;
        for (const [hole, at] of holes.entries())
          for (const near of round(at)) {
            await touch.tap(cells[0].at);
            await touch.tap(near);
            // on the hole it goes on there, or says why not; only a tap on nothing does neither
            const { said, armed, placed } = await page.evaluate(() => {
              const g = window.game!,
                { said, armed } = g.hand(),
                { placed } = g.state();
              g.restart();
              g.step(1);
              return { said, armed, placed };
            });
            if (placed.length) expect(placed[0].hole, `${id}: hole ${hole}`).toBe(hole);
            else expect(said, `${id}: hole ${hole}`).not.toBe(null);
            if (armed !== null) await touch.tap(cells[0].at);
          }
      }
      await sound(page);
      expect(problems).toEqual([]);
    });
});

test.describe('by mouse', () => {
  test('a drag goes on when the window loses the focus, both ways, and is let go if the button came up unseen', async ({
    page,
  }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    await open(page, 'the-gap');
    const tray = await inTray(page, 2),
      hole = await where(page, 2);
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
    // a button let go where the page could not hear of it: the next it hears is a move with none down, somewhere else,
    // and the wheel goes where it was last seen to be
    await page.mouse.move(tray.x, tray.y);
    await page.mouse.down();
    await page.mouse.move(hole.x, hole.y, { steps: 4 });
    expect((await hand(page)).held).not.toBe(null);
    await page.evaluate(({ x, y }) => {
      const at = { clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', buttons: 0, bubbles: true };
      document.querySelector('#view')!.dispatchEvent(new PointerEvent('pointermove', at));
    }, tray);
    expect((await hand(page)).held).toBe(null);
    expect((await state(page)).placed).toEqual([{ hole: 2, tier: 0, size: 2 }]);
    await page.mouse.up();
    await sound(page);
    expect(problems).toEqual([]);
  });

  test('a button that comes up behind a move lets go of what is in the hand, as any does', async ({ page }) => {
    // some mice send a last move with no button down before they say that it is up, and the browser then takes the
    // capture away before the up: two in five of a player's drags ended so, and each put its wheel back where it was
    const problems = watch(page);
    await start(page, { paused: true });
    await open(page, 'the-gap');
    const cdp = await page.context().newCDPSession(page);
    const mouse = (type: 'mousePressed' | 'mouseMoved' | 'mouseReleased', at: At, held: boolean) =>
      cdp.send('Input.dispatchMouseEvent', {
        type,
        ...at,
        button: type === 'mouseMoved' && !held ? 'none' : 'left',
        buttons: held ? 1 : 0,
        clickCount: type === 'mouseMoved' ? 0 : 1,
      });
    const heard = await page.evaluateHandle(() => {
      const all: string[] = [];
      for (const type of ['lostpointercapture', 'pointerup'] as const) addEventListener(type, () => all.push(type));
      return all;
    });
    /** Pressed, moved where it is moved, and let go with a move before the up. */
    const drag = async (from: At, ...to: At[]) => {
      await mouse('mousePressed', from, true);
      for (const at of to) await mouse('mouseMoved', at, true);
      const last = to.at(-1) ?? from;
      await mouse('mouseMoved', last, false);
      await mouse('mouseReleased', last, false);
      await step(page, 1);
      await sound(page);
    };
    const [tray, hole] = [await inTray(page, 2), await where(page, 2)];
    const between = { x: (tray.x + hole.x) / 2, y: (tray.y + hole.y) / 2 };
    await drag(tray, between, hole);
    expect((await heard.jsonValue()).slice(0, 2), 'the order this is about').toEqual([
      'lostpointercapture',
      'pointerup',
    ]);
    expect((await state(page)).placed, 'from the tray to a hole').toEqual([{ hole: 2, tier: 0, size: 2 }]);
    await drag(hole, between, tray);
    expect((await state(page)).placed, 'from a hole to the tray').toEqual([]);
    // and a press that does not move is a tap
    await drag(tray);
    expect((await hand(page)).armed).toBe(2);
    await drag(hole);
    expect((await state(page)).placed).toHaveLength(1);
    expect(problems).toEqual([]);
  });

  test('a drag whose pointer is taken with the button still down is put back', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    await open(page, 'the-gap');
    const [tray, hole] = [await inTray(page, 2), await where(page, 2)];
    await page.mouse.move(tray.x, tray.y);
    await page.mouse.down();
    await page.mouse.move(hole.x, hole.y, { steps: 4 });
    expect((await hand(page)).held).not.toBe(null);
    await page.evaluate(() => {
      for (let id = 0; id < 20; id++) {
        const view = document.querySelector('#view')!;
        if (view.hasPointerCapture(id)) view.releasePointerCapture(id);
      }
    });
    await page.mouse.move(hole.x + 2, hole.y);
    expect((await hand(page)).held).toBe(null);
    expect((await state(page)).placed).toEqual([]);
    await page.mouse.up();
    expect((await state(page)).placed).toEqual([]);
    await sound(page);
    expect(problems).toEqual([]);
  });

  test('which tier a wheel goes to is said and lit while it is in the hand, and a tap to the other offered', async ({
    page,
  }) => {
    // two minutes were lost on this level to a 2 that went below, unseen to, with the answer above it
    const problems = watch(page);
    await start(page, { paused: true });
    await open(page, 'up-and-over');
    const line = page.locator('#line');
    const carry = async (size: Kind, to: At) => {
      const from = await inTray(page, size);
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(to.x, to.y, { steps: 4 });
      await step(page, 1);
    };
    const lit = async () => (await hand(page)).links.map((p) => [p.hole, p.tier]);
    const [low, high] = [await where(page, 3), await where(page, 4)];
    await carry(1, low);
    await expect(line).toHaveText('Goes underneath');
    expect(await lit(), 'the spring').toEqual([[0, 0]]);
    await page.mouse.up();
    await step(page, 1);
    await expect(line).toHaveText('Tap it to move it up');
    await step(page, 150);
    await expect(line).toHaveText('Blue wheel: the other way, half as fast');
    // the tap does what it says, and then there is room below for the other
    await page.mouse.click(low.x, low.y);
    expect((await state(page)).placed).toEqual([{ hole: 3, tier: 1, size: 1 }]);
    await carry(1, low);
    await expect(line).toHaveText('Goes underneath');
    await page.mouse.up();
    await step(page, 1);
    await expect(line, 'there is nowhere else for it').toHaveText('Blue wheel: the other way, half as fast');
    await carry(2, high);
    await expect(line).toHaveText('Goes on top');
    expect(await lit(), 'the blue wheel and the one on top').toEqual([
      [1, 1],
      [3, 1],
    ]);
    await page.mouse.up();
    await step(page, 1);
    expect((await state(page)).solved).toBe(true);
    await expect(line).toHaveText('Solved');
    expect(await lit()).toEqual([]);
    await sound(page);
    expect(problems).toEqual([]);
  });

  test('a level with a stack is solved by dragging', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    const answer = await open(page, 'which-on-which');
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
    const at = await where(page, 4);
    await page.mouse.move(at.x, at.y);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(at.x + 100, at.y, { steps: 4 });
    expect((await hand(page)).held).toBe(null);
    await page.mouse.up({ button: 'right' });
    expect(problems).toEqual([]);
  });

  test('a chain is dragged on, and to the tray by its run', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    // this one has no wheels to put on: the spring's and the dial's are all it needs
    expect(await open(page, 'linked')).toEqual([]);
    const drag = async (from: At, to: At) => {
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(to.x, to.y, { steps: 4 });
      await page.mouse.up();
      await step(page, 2);
      await sound(page);
    };
    await drag(await inTray(page, 'chain'), await where(page, { tier: 0, from: 0, to: 1 }));
    expect((await state(page)).solved).toBe(true);
    await drag(await onChain(page), await inTray(page, 'chain'));
    expect((await state(page)).chain).toBe(null);
    expect((await state(page)).chainLeft).toBe(1);
    expect(problems).toEqual([]);
  });
});
