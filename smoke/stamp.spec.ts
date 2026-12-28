/**
 * The levels with a stamp (`plans/stamp.md`): whole wheels move the belt and smear what is on it, the one that
 * ticks stops it for each stroke, and that is seen on the biscuits and said in the line.
 */
import { expect, test, type Page } from '@playwright/test';
import { LEVELS } from '../src/levels';
import { wheelsOf, type Piece } from '../src/train';
import { dragged, fingers, hinted, ready, start, watch } from './game';
import { STAMPED } from './stamping';

const line = (page: Page) => page.locator('#line');
const state = (page: Page) => page.evaluate(() => window.game!.state());
const broken = (page: Page) => page.evaluate(() => window.game!.invariants());
/** Goes on for so many frames, and then for so many turns of the spring, and gives how long the marks were on each biscuit as it went by a place past the stamp. */
const passing = (page: Page, frames: number, turns: number) =>
  page.evaluate(
    ([frames, turns]) => {
      const g = window.game!;
      g.step(frames);
      const seen: number[][] = [];
      const by = () => g.rig().stamp!.biscuits.find(({ past }) => past > 0.7 && past < 1.4);
      let was = by()?.past ?? 0;
      for (const from = g.state().spring; Math.abs(g.state().spring - from) < Math.PI * 2 * turns;) {
        g.step(6);
        const now = by();
        if (now && now.past < was - 0.3) seen.push(now.marks);
        was = now?.past ?? 9;
      }
      return seen;
    },
    [frames, turns] as const,
  );
const put = (page: Page, id: string, on: readonly Piece[]) =>
  page.evaluate(
    ([id, on]) => {
      const g = window.game!;
      g.open(id);
      g.restart();
      return on.map((piece) => g.place(piece)).filter(Boolean);
    },
    [id, on as Piece[]] as const,
  );

test('are the game’s own, and the addresses where they were tried open the game', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (r) => asked.push(r.url()));
  for (const which of ['step', 'stamp']) {
    await page.goto(`/?paused=1&trial=${which}`);
    await ready(page);
    expect(
      asked.filter((url) => /\/trial\//.test(url)),
      which,
    ).toEqual([]);
    expect((await page.evaluate(() => window.game!.levels())).map(({ id }) => id)).toEqual(LEVELS.map(({ id }) => id));
  }
});

test('one that was left right is there again, in step from the first, with nothing heard for it', async ({ page }) => {
  await start(page, { paused: true });
  expect(await put(page, STAMPED[0].id, STAMPED[0].answer)).toEqual([]);
  await page.evaluate(() => {
    window.game!.save();
    window.game!.step(1);
  });
  await start(page, { paused: true });
  expect(await state(page)).toMatchObject({ level: STAMPED[0].id, solved: true, stepLeft: 0 });
  const rig = await page.evaluate(() => {
    const g = window.game!;
    g.wake();
    g.events();
    g.step(1);
    return g.rig();
  });
  // clean biscuits are on the belt already
  expect(rig.stamp).toMatchObject({ inStep: true });
  expect(rig.stamp!.biscuits.filter(({ past }) => past > 0.5).map(({ marks }) => marks)).toEqual([[0]]);
  await page.evaluate(() => window.game!.step(900));
  expect((await page.evaluate(() => window.game!.events())).filter((e) => e.startsWith('sound'))).toEqual([]);
  expect(await broken(page)).toEqual([]);
});

test('each is solved by its answer, with one clean star to every biscuit', async ({ page }) => {
  const problems = watch(page);
  await start(page, { paused: true });
  for (const { id, level, answer } of STAMPED) {
    expect(await put(page, id, answer), id).toEqual([]);
    const seen = await passing(page, 900, 5);
    expect(Math.abs(seen.length - 5 * level.dials[0].beat!.n), id).toBeLessThanOrEqual(1);
    for (const marks of seen) {
      expect(marks, id).toHaveLength(1);
      expect(marks[0], id).toBeLessThan(0.02);
    }
    expect((await state(page)).solved, id).toBe(true);
    expect(await page.evaluate(() => window.game!.rig().lamps), id).toBe(1);
    expect(await broken(page), id).toEqual([]);
  }
  expect(problems).toEqual([]);
});

test('each has a way for whole wheels to move its belt, which leaves no clean star on it', async ({ page }) => {
  await start(page, { paused: true });
  for (const { id, level, whole, turns } of STAMPED) {
    expect(await put(page, id, whole), id).toEqual([]);
    const seen = await passing(page, 900, 6);
    const marked = seen.flat();
    expect(marked.length, id).toBeGreaterThan(1);
    expect(Math.min(...marked), id).toBeGreaterThan(0.1);
    expect((await state(page)).solved, id).toBe(false);
    const { want } = level.dials[0];
    if (turns.n === want.n && turns.d === want.d)
      await expect(line(page)).toHaveText('Blue wheel: should stop for the stamp');
    expect(await page.evaluate(() => window.game!.rig().lamps), id).toBe(0);
    expect(await broken(page), id).toEqual([]);
  }
});

for (const [name, width, height] of [
  ['the narrowest phone', 270, 600],
  ['a phone', 390, 844],
] as const)
  test.describe(`on ${name}`, () => {
    test.use({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });

    test('every one is solved by touch, and its machine is all in sight', async ({ page }) => {
      const problems = watch(page);
      await start(page, { paused: true });
      const touch = await fingers(page);
      for (const { id, level, answer } of STAMPED) {
        expect(await put(page, id, []), id).toEqual([]);
        await page.evaluate(() => window.game!.step(1));
        const { want } = level.dials[0];
        await expect(line(page)).toHaveText(
          // the first of them says where the wheel that ticks goes, until something is on the plate
          level.tells || new RegExp(`^Blue wheel: the ${want.n > 0 ? 'same' : 'other'} way, [a-z ]+$`),
        );
        const { box, plate } = await page.evaluate(() => ({
          box: window.game!.toyBox()!,
          plate: window.game!.extent().plate,
        }));
        expect(box.left, id).toBeGreaterThan(plate.left);
        expect(box.right, id).toBeLessThan(plate.right);
        expect(box.top, id).toBeGreaterThan(plate.top);
        expect(box.bottom, id).toBeLessThan(plate.bottom);
        for (let n = 0; n < answer.length; n++) {
          const shown = await hinted(page);
          expect(shown.do, id).toBe('add');
          if (shown.do === 'add') expect(await dragged(page, touch, shown.part), id).toContainEqual(shown.part);
        }
        expect((await state(page)).solved, id).toBe(true);
        expect(await broken(page), id).toEqual([]);
      }
      expect(problems).toEqual([]);
    });

    test('the wheel that ticks goes on a wheel and nowhere else, and stays there when it is tapped', async ({
      page,
    }) => {
      const problems = watch(page);
      await start(page, { paused: true });
      const [{ id, answer }] = STAMPED,
        [ticks] = wheelsOf(answer).filter((p) => p.ticks);
      expect(await put(page, id, [])).toEqual([]);
      const touch = await fingers(page);
      await page.evaluate(() => window.game!.step(1));
      // a hole with nothing on it will not have it
      expect((await dragged(page, touch, ticks)).filter(Boolean), 'it went back').toEqual([]);
      expect((await state(page)).stepLeft).toBe(1);
      expect(await put(page, id, answer)).toEqual([]);
      const { x, y } = await page.evaluate((hole) => window.game!.where(hole)!, ticks.hole);
      await page.touchscreen.tap(x, y);
      await page.evaluate(() => window.game!.step(1));
      expect((await state(page)).placed, 'a tap leaves it there').toContainEqual(ticks);
      expect(problems).toEqual([]);
    });

    test('all that is in the tray can be pressed, and nothing is over anything', async ({ page }) => {
      await start(page, { paused: true });
      for (const { id, level } of STAMPED) {
        const kinds = [
          ...new Set(level.tray.kind === 'parts' ? [...level.tray.sizes].sort() : []),
          'step' as const,
          ...(level.chains ? ['chain' as const] : []),
        ];
        const at = await page.evaluate(
          ([id, kinds]) => {
            const g = window.game!;
            g.open(id);
            g.step(1);
            return kinds.map((kind) => g.inTray(kind)!.x);
          },
          [id, kinds] as const,
        );
        expect(Math.min(...at.slice(1).map((x, i) => x - at[i])), id).toBeGreaterThanOrEqual(44);
      }
    });
  });
