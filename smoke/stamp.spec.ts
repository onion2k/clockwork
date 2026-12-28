/**
 * The levels with a stamp (`?trial=stamp`, `plans/stamp.md`): whole wheels move the belt and smear what is on it, the one that
 * ticks stops it for each stroke, and that is seen on the biscuits and said in the line.
 */
import { expect, test, type Page } from '@playwright/test';
import type { Piece } from '../src/train';
import { dragged, fingers, hinted, start, watch } from './game';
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

test('is nowhere, and not fetched, but at its own address, with a save and a tally of its own', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (r) => asked.push(r.url()));
  await start(page, { paused: true });
  expect(asked.filter((url) => /trial|stamp\.json/.test(url))).toEqual([]);

  await start(page, { paused: true, trial: 'stamp' });
  expect((await page.evaluate(() => window.game!.levels())).map(({ id }) => id)).toEqual(STAMPED.map(({ id }) => id));
  await page.evaluate(() => {
    const g = window.game!;
    for (const piece of g.answers()[0]) g.place(piece);
    g.save();
    g.step(1);
  });
  const kept = await page.evaluate(() => Object.keys(localStorage).sort());
  expect(kept).toEqual(expect.arrayContaining(['clockwork-trial-stamp-tally-v1', 'clockwork-trial-stamp-v1']));
  expect(kept.filter((key) => /^clockwork-trial-(v1|tally-v1|spring|step)/.test(key))).toEqual([]);

  // it is there again, in step from the first, with clean biscuits on the belt already and nothing heard for it
  await start(page, { paused: true, trial: 'stamp' });
  const rig = await page.evaluate(() => {
    const g = window.game!;
    g.wake();
    g.events();
    g.step(1);
    return g.rig();
  });
  expect(rig.stamp).toMatchObject({ inStep: true });
  expect(rig.stamp!.biscuits.filter(({ past }) => past > 0.5).map(({ marks }) => marks)).toEqual([[0]]);
  await page.evaluate(() => window.game!.step(900));
  expect((await page.evaluate(() => window.game!.events())).filter((e) => e.startsWith('sound'))).toEqual([]);
  expect(await broken(page)).toEqual([]);
});

test('each is solved by its answer, with one clean star to every biscuit', async ({ page }) => {
  const problems = watch(page);
  await start(page, { paused: true, trial: 'stamp' });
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
  await start(page, { paused: true, trial: 'stamp' });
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
      await start(page, { paused: true, trial: 'stamp' });
      const touch = await fingers(page);
      for (const { id, level, answer } of STAMPED) {
        expect(await put(page, id, []), id).toEqual([]);
        await page.evaluate(() => window.game!.step(1));
        const { want } = level.dials[0];
        await expect(line(page)).toHaveText(
          new RegExp(`^Blue wheel: the ${want.n > 0 ? 'same' : 'other'} way, [a-z ]+$`),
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

    test('all that is in the tray can be pressed, and nothing is over anything', async ({ page }) => {
      await start(page, { paused: true, trial: 'stamp' });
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
