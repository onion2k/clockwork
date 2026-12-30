/**
 * _Taking turns_ (`plans/chapters.md`): goats at a bridge, waiters at a swing door, robins at a nest and penguins at a hole in the
 * ice, two rows of each and room for one where they meet, by two wheels that tick and have to take turns. Played by a finger,
 * at the width of the narrowest phone and of most.
 */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { isTurner, TURNERS } from '../src/level';
import { LEVELS } from '../src/levels';
import { facesOf, isChain, wheelsOf, type Piece } from '../src/train';
import { dragged, fingers, hinted, start, watch } from './game';

test.describe.configure({ mode: 'parallel' });

const written = JSON.parse(readFileSync('src/answers.json', 'utf8')) as Record<string, Piece[][]>,
  TAKING = LEVELS.filter(({ rig }) => rig && isTurner(rig)),
  [first] = TAKING;
/** Whether the two that tick in its answer go in the one half of the beat as they are put on, so that one is to be turned. */
const together = (id: string) => {
  const [a, b] = wheelsOf(written[id][0]).filter((p) => p.ticks);
  return facesOf(a) === facesOf(b);
};

const line = (page: Page) => page.locator('#line');
const state = (page: Page) => page.evaluate(() => window.game!.state());
const step = (page: Page, frames: number) => page.evaluate((n) => window.game!.step(n), frames);
const broken = (page: Page) => page.evaluate(() => window.game!.invariants());
async function opened(page: Page, id: string) {
  await start(page, { paused: true });
  await page.evaluate((level) => {
    window.game!.open(level);
    window.game!.step(1);
  }, id);
}

test('is eight levels, with each of the four on two of them', () => {
  expect(TAKING.map(({ rig }) => rig!.kind)).toEqual([...TURNERS, ...TURNERS]);
});

for (const { id, rig } of TAKING.slice(0, TURNERS.length))
  test(`opens ${id} solved with its ${rig!.kind} taking turns from the first, and nothing heard for it`, async ({
    page,
  }) => {
    const problems = watch(page);
    await opened(page, id);
    await page.evaluate(() => {
      const g = window.game!;
      for (const piece of g.answers()[0]) g.place(piece);
      if (!g.state().solved) g.face(g.state().placed.find((p) => p.ticks)!.hole);
      g.step(60);
      g.save();
    });
    expect(await state(page)).toMatchObject({ solved: true });
    await page.reload();
    await expect.poll(() => page.evaluate(() => window.game?.ready ?? false)).toBe(true);
    await step(page, 1);
    expect(await state(page)).toMatchObject({ level: id, solved: true });
    expect(await page.evaluate(() => window.game!.rig().bridge!)).toMatchObject({ inStep: true, fell: null });
    await step(page, 600);
    expect(await page.evaluate(() => window.game!.rig().bridge!)).toMatchObject({ inStep: true, fell: null });
    expect((await page.evaluate(() => window.game!.events())).filter((e) => e === 'sound rig')).toEqual([]);
    expect(await broken(page)).toEqual([]);
    expect(problems).toEqual([]);
  });

for (const viewport of [
  { width: 270, height: 600 },
  { width: 390, height: 844 },
])
  test.describe(`by touch, ${viewport.width} across`, () => {
    test.use({ viewport, deviceScaleFactor: 2, hasTouch: true, isMobile: true });

    test('two that go at once are both in the water, and a tap turns one so that they take turns', async ({ page }) => {
      const problems = watch(page);
      await opened(page, first.id);
      const touch = await fingers(page);
      await expect(line(page)).toHaveText(first.tells);
      expect(await line(page).evaluate((e) => e.scrollWidth)).toBeLessThanOrEqual(viewport.width);
      const refused = await page.evaluate(() => {
        const g = window.game!;
        const refused = g.answers()[0].map((piece) => g.place(piece)); // prettier-ignore
        g.step(2);
        return refused.filter(Boolean);
      });
      expect(refused).toEqual([]);
      expect(await state(page)).toMatchObject({ solved: false, locked: false });
      await expect(line(page)).toHaveText('Both go at once: tap a ticking wheel to turn it');
      expect(await line(page).evaluate((e) => e.scrollWidth)).toBeLessThanOrEqual(viewport.width);
      const bridge = () => page.evaluate(() => window.game!.rig().bridge!);
      for (let i = 0; (await bridge()).fell === null; i++) {
        expect(i).toBeLessThan(200);
        await step(page, 6);
      }
      expect(await bridge()).toMatchObject({ inStep: false, well: false });

      // the machine is gone over to by the button, and come back from by it
      const look = page.locator('#easel');
      await look.tap();
      await step(page, 60);
      expect(await page.evaluate(() => window.game!.gaze())).toMatchObject({ over: 1, away: true, there: false });
      await look.tap();
      await step(page, 60);
      expect(await page.evaluate(() => window.game!.gaze())).toMatchObject({ over: 0, away: false, there: true });

      const ticking = (await state(page)).placed.filter((p) => p.ticks);
      expect(ticking).toHaveLength(2);
      await touch.tap((await page.evaluate((hole) => window.game!.where(hole), ticking[0].hole))!);
      await step(page, 2);
      const now = await state(page);
      expect(now).toMatchObject({ solved: true });
      expect(now.placed.filter((p) => p.ticks)).toHaveLength(2);
      // and nobody is in it from then on
      await step(page, 240);
      const gone = (await bridge()).rows.map((row) => row.gone);
      await step(page, 1200);
      const after = await bridge();
      expect(after).toMatchObject({ inStep: true, well: true });
      // the last to fall in were those before it was turned, all 1,442 frames ago and more
      expect(after.fell).toBeGreaterThan(24);
      after.rows.forEach((row, i) => {
        expect(row.gone).toBeGreaterThan(gone[i] + 2);
      });
      expect(await broken(page)).toEqual([]);
      expect(problems).toEqual([]);
    });

    for (const { id } of TAKING)
      test(`${id} is played from its hints, and they go over one at a time`, async ({ page }) => {
        const problems = watch(page);
        await opened(page, id);
        const touch = await fingers(page);
        let turned = 0;
        for (let i = 0; !(await state(page)).solved; i++) {
          expect(i).toBeLessThan(written[id][0].length + 1);
          const { do: what, part } = await hinted(page);
          if (what === 'turn' && !isChain(part)) {
            turned++;
            await touch.tap((await page.evaluate((hole) => window.game!.where(hole), part.hole))!);
            await step(page, 2);
          } else
            expect(await dragged(page, touch, part)).toContainEqual(
              expect.objectContaining(isChain(part) ? { from: part.from, to: part.to } : { hole: part.hole }),
            );
        }
        // some have one to be turned at the end, and the rest take turns as soon as they are on
        expect(turned).toBe(together(id) ? 1 : 0);
        let met = 0;
        const from = await page.evaluate(() => window.game!.rig().bridge!.rows.map((row) => row.gone));
        for (let i = 0; i < 200; i++) {
          await step(page, 6);
          const { rows, inStep } = await page.evaluate(() => window.game!.rig().bridge!);
          if (inStep && rows.every((row) => row.on)) met++;
        }
        expect(met).toBe(0);
        const { rows, ...rest } = await page.evaluate(() => window.game!.rig().bridge!);
        expect(rest).toMatchObject({ inStep: true, well: true });
        rows.forEach((row, i) => {
          expect(row.gone).toBeGreaterThan(from[i] + 1);
        });
        expect(await broken(page)).toEqual([]);
        expect(problems).toEqual([]);
      });
  });
