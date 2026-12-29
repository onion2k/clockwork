/**
 * The levels whose machine has to stop (`plans/stamp.md`, `plans/full.md`): whole wheels move its row and spoil what is on it,
 * the one that ticks stops it for each stroke, and that is seen of what is made and said in the line.
 */
import { expect, test, type Page } from '@playwright/test';
import type { HaltPlan } from '../src/level';
import { LEVELS } from '../src/levels';
import { wheelsOf, type Piece } from '../src/train';
import { dragged, fingers, hinted, ready, start, watch } from './game';
import { HALTED } from './halting';

test.describe.configure({ mode: 'parallel' });

const [{ levels: STAMPED }] = HALTED;

const line = (page: Page) => page.locator('#line');
const state = (page: Page) => page.evaluate(() => window.game!.state());
const broken = (page: Page) => page.evaluate(() => window.game!.invariants());
/** Goes on for so many frames, and then for so many turns of the spring, and gives each biscuit as it went by a place past the stamp, with how long the marks were on it. */
const passing = (page: Page, frames: number, turns: number) =>
  page.evaluate(
    ([frames, turns]) => {
      const g = window.game!;
      g.step(frames);
      const seen: { marks: number[]; hit: boolean }[] = [];
      const by = () => g.rig().halt!.things.find(({ past }) => past > 0.7 && past < 1.4);
      let was = by()?.past ?? 0;
      for (const from = g.state().spring; Math.abs(g.state().spring - from) < Math.PI * 2 * turns;) {
        g.step(6);
        const now = by();
        if (now && now.past < was - 0.3) seen.push(now);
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

for (const { kind, levels } of HALTED) {
  test(`${kind}: one that was left right is there again, in step from the first, with nothing heard for it`, async ({
    page,
  }) => {
    const STAMPED = levels;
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
    // what has gone by already has been done well
    expect(rig.halt).toMatchObject({ inStep: true });
    const by = rig.halt!.things.filter(({ past }) => past > 0.5);
    expect(by.length).toBeGreaterThan(0);
    for (const { marks } of by) expect(marks).toEqual([0]);
    await page.evaluate(() => window.game!.step(900));
    expect((await page.evaluate(() => window.game!.events())).filter((e) => e.startsWith('sound'))).toEqual([]);
    expect(await broken(page)).toEqual([]);
  });

  test(`${kind}: each is solved by its answer, with one clean stroke to every thing that goes by`, async ({ page }) => {
    const STAMPED = levels;
    const problems = watch(page);
    await start(page, { paused: true });
    for (const { id, level, answer } of STAMPED) {
      expect(await put(page, id, answer), id).toEqual([]);
      const seen = await passing(page, 900, 5);
      expect(Math.abs(seen.length - 5 * level.dials[0].beat!.n), id).toBeLessThanOrEqual(1);
      for (const { marks, hit } of seen) {
        expect(hit, id).toBe(false);
        expect(marks, id).toHaveLength(1);
        expect(marks[0], id).toBeLessThan(0.02);
      }
      expect((await state(page)).solved, id).toBe(true);
      expect(await page.evaluate(() => window.game!.rig().lamps), id).toBe(1);
      expect(await broken(page), id).toEqual([]);
    }
    expect(problems).toEqual([]);
  });

  test(`${kind}: each has a way for whole wheels to move its row, which leaves nothing on it that is as it should be`, async ({
    page,
  }) => {
    const STAMPED = levels;
    await start(page, { paused: true });
    for (const { id, level, whole, turns } of STAMPED) {
      expect(await put(page, id, whole), id).toEqual([]);
      const seen = await passing(page, 900, 6);
      const marked = seen.flatMap(({ marks }) => marks);
      expect(marked.length, id).toBeGreaterThan(1);
      if (kind === 'ducks') {
        // a cart leaves no mark that is longer or shorter: she was clear of it or she was not, and there is one to every cart who was not
        expect(seen.filter(({ hit }) => hit).length, id).toBeGreaterThanOrEqual(
          6 * (level.rig as HaltPlan).beats[0] - 1,
        );
      } else {
        // none is as short as a clean one; and a stroke that is short was part of it on the next thing along, so that most are not
        expect(Math.min(...marked), id).toBeGreaterThan(0.02);
        expect(marked.filter((long) => long > 0.1).length * 2, id).toBeGreaterThanOrEqual(marked.length);
      }
      expect((await state(page)).solved, id).toBe(false);
      const { want } = level.dials[0];
      if (turns.n === want.n && turns.d === want.d)
        await expect(line(page)).toHaveText(/^Blue wheel: should stop (for|at) (the|each) [a-z]+$/);
      expect(await page.evaluate(() => window.game!.rig().lamps), id).toBe(0);
      expect(await broken(page), id).toEqual([]);
    }
  });
}

for (const [name, width, height] of [
  ['the narrowest phone', 270, 600],
  ['a phone', 390, 844],
] as const)
  test.describe(`on ${name}`, () => {
    test.use({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });

    for (const { kind, levels } of HALTED)
      test(`${kind}: every one is solved by touch, and its machine is all in sight`, async ({ page }) => {
        const STAMPED = levels;
        const problems = watch(page);
        await start(page, { paused: true });
        const touch = await fingers(page);
        for (const { id, level, answer } of STAMPED) {
          expect(await put(page, id, []), id).toEqual([]);
          // the last one's board is looked at for as long as it takes to come back from there
          await page.evaluate(() => window.game!.step(130));
          const { want } = level.dials[0];
          await expect(line(page)).toHaveText(
            // the first of them says where the wheel that ticks goes, until something is on the plate
            level.tells || new RegExp(`^Blue wheel: the ${want.n > 0 ? 'same' : 'other'} way, [a-z ]+$`),
          );
          for (let n = 0; n < answer.length; n++) {
            const shown = await hinted(page);
            expect(shown.do, id).toBe('add');
            if (shown.do === 'add') expect(await dragged(page, touch, shown.part), id).toContainEqual(shown.part);
          }
          expect((await state(page)).solved, id).toBe(true);
          expect(await broken(page), id).toEqual([]);
          // it is on the plate, or on the board that is gone over to as that comes right
          const { box, sheet, over } = await page.evaluate(() => {
            const g = window.game!;
            g.step(150);
            const { plate, easel } = g.extent();
            return { box: g.toyBox()!, sheet: easel ?? plate, over: g.gaze().over };
          });
          expect(over, id).toBe(kind === 'stamp' ? 0 : 1);
          expect(box.left, id).toBeGreaterThan(sheet.left);
          expect(box.right, id).toBeLessThan(sheet.right);
          expect(box.top, id).toBeGreaterThan(sheet.top);
          expect(box.bottom, id).toBeLessThan(sheet.bottom);
          expect(Math.max(-sheet.left, sheet.right - width), id).toBeLessThanOrEqual(0);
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
      for (const { id, level } of HALTED.flatMap(({ levels }) => levels)) {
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
