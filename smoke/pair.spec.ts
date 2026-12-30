/**
 * The levels with two wheels to bring right (`plans/pair.md`): each of the two brings its own part of the machine into time by
 * itself, one that is wrong is seen to be from the board, the button and the line, and all three are heard once.
 */
import { expect, test, type Page } from '@playwright/test';
import type { Piece } from '../src/train';
import { dragged, fingers, hinted, start, watch } from './game';
import { PAIRED } from './pairing';

test.describe.configure({ mode: 'parallel' });

const line = (page: Page) => page.locator('#line');
const state = (page: Page) => page.evaluate(() => window.game!.state());
const broken = (page: Page) => page.evaluate(() => window.game!.invariants());
const trio = (page: Page) => page.evaluate(() => window.game!.rig().trio!);
/** The level opened bare, with these on it, and gone on for so many frames; and what it would not take. */
const put = (page: Page, id: string, on: readonly Piece[], frames = 0) =>
  page.evaluate(
    ([id, on, frames]) => {
      const g = window.game!;
      g.open(id);
      g.restart();
      const refused = on.map((piece) => g.place(piece)).filter(Boolean);
      g.step(frames);
      return refused;
    },
    [id, on as Piece[], frames] as const,
  );

for (const { kind, levels } of PAIRED) {
  test(`${kind}: each is solved by its answer, with both in time, and is heard once`, async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    await page.evaluate(() => {
      window.game!.wake();
    });
    for (const { id, answer } of levels) {
      expect(await put(page, id, [])).toEqual([]);
      await page.evaluate(() => window.game!.events());
      expect(await put(page, id, answer, 1200), id).toEqual([]);
      expect(await trio(page), id).toMatchObject({ inStep: [true, true], made: [1, 1] });
      expect((await state(page)).solved, id).toBe(true);
      expect(await page.evaluate(() => window.game!.rig().lamps), id).toBe(1);
      const heard = (await page.evaluate(() => window.game!.events())).filter((e) => e === 'sound rig');
      expect(heard, id).toHaveLength(1);
      expect(await broken(page), id).toEqual([]);
    }
    expect(problems).toEqual([]);
  });

  test(`${kind}: either wheel is in time by itself while the other is not, and the line says which that is`, async ({
    page,
  }) => {
    await start(page, { paused: true });
    for (const { id, answer, blue, yellow } of levels)
      for (const [on, inStep, made, says] of [
        [blue, [true, false], [1, -1], /^Yellow wheel: /],
        [yellow, [false, true], [-1, 1], /^Blue wheel: /],
      ] as const) {
        expect(await put(page, id, on, 1200), id).toEqual([]);
        expect(await trio(page), id).toMatchObject({ inStep, made });
        expect((await state(page)).solved, id).toBe(false);
        expect(await page.evaluate(() => window.game!.rig().lamps), id).toBe(0);
        await expect(line(page)).toHaveText(says);
        expect(await broken(page), id).toEqual([]);
        // from there to where both are right, one piece at a time
        await page.evaluate((all) => {
          const g = window.game!;
          g.restart();
          for (const piece of all) {
            g.place(piece);
            g.step(40);
          }
          g.step(900);
        }, answer);
        expect(await trio(page), id).toMatchObject({ inStep: [true, true], made: [1, 1] });
        expect(await broken(page), id).toEqual([]);
      }
  });

  test(`${kind}: one that was left right is there again, in time from the first, with nothing heard for it`, async ({
    page,
  }) => {
    const [{ id, answer }] = levels;
    await start(page, { paused: true });
    expect(await put(page, id, answer)).toEqual([]);
    await page.evaluate(() => {
      window.game!.save();
      window.game!.step(1);
    });
    await start(page, { paused: true });
    expect(await state(page)).toMatchObject({ level: id, solved: true });
    await page.evaluate(() => {
      const g = window.game!;
      g.wake();
      g.events();
      g.step(1);
    });
    expect(await trio(page)).toMatchObject({ inStep: [true, true], made: [1, 1] });
    await page.evaluate(() => window.game!.step(900));
    expect((await page.evaluate(() => window.game!.events())).filter((e) => e.startsWith('sound'))).toEqual([]);
    expect(await broken(page)).toEqual([]);
  });
}

for (const [name, width, height] of [
  ['the narrowest phone', 270, 600],
  ['a phone', 390, 844],
] as const)
  test.describe(`on ${name}`, () => {
    test.use({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });

    for (const { kind, levels } of PAIRED)
      test(`${kind}: every one is solved by touch, and its machine is all in sight`, async ({ page }) => {
        const problems = watch(page);
        await start(page, { paused: true });
        const touch = await fingers(page);
        for (const { id, level, answer } of levels) {
          expect(await put(page, id, []), id).toEqual([]);
          // the last one's board is looked at for as long as it takes to come back from there
          await page.evaluate(() => window.game!.step(130));
          await expect(line(page)).toHaveText(level.tells || 'Blue wheel: still, yellow wheel: still');
          for (let n = 0; n < answer.length; n++) {
            const shown = await hinted(page);
            expect(shown.do, id).toBe('add');
            if (shown.do === 'add') expect(await dragged(page, touch, shown.part), id).toContainEqual(shown.part);
          }
          expect((await state(page)).solved, id).toBe(true);
          expect(await broken(page), id).toEqual([]);
          const { box, easel, over } = await page.evaluate(() => {
            const g = window.game!;
            g.step(150);
            return { box: g.toyBox()!, easel: g.extent().easel!, over: g.gaze().over };
          });
          expect(over, id).toBe(1);
          expect(box.left, id).toBeGreaterThan(easel.left);
          expect(box.right, id).toBeLessThan(easel.right);
          expect(box.top, id).toBeGreaterThan(easel.top);
          expect(box.bottom, id).toBeLessThan(easel.bottom);
        }
        expect(problems).toEqual([]);
      });

    test('the line fits with something wrong of both wheels', async ({ page }) => {
      await start(page, { paused: true });
      const said = new Set<string>();
      for (const { levels } of PAIRED)
        for (const { id, wrong } of levels)
          for (const on of [[], ...wrong]) {
            expect(await put(page, id, on, 200)).toEqual([]);
            const room = await line(page).evaluate((el) => ({ wide: el.scrollWidth, has: el.clientWidth }));
            expect(room.wide, id).toBeLessThanOrEqual(room.has);
            said.add((await line(page).textContent())!);
          }
      // both going, and neither as it should
      expect(
        [...said].filter((s) => /^Blue wheel: (?!still).*, yellow wheel: (?!still)/.test(s)).length,
      ).toBeGreaterThan(2);
    });
  });
