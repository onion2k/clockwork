/**
 * The levels being tried at `?trial=shift` (`plans/shifting.md`): a dog who has to be run out and home again, by a spring's
 * wheel that changes tier at each end of his run. Played by a finger, at the width of the narrowest phone and of most.
 */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { readLevel, type Fraction, type Level } from '../src/level';
import { isChain, type Piece } from '../src/train';
import { dragged, fingers, hinted, start, watch } from './game';

const { steps } = JSON.parse(readFileSync('src/trial/shift.json', 'utf8')) as {
  steps: { levels: (Level & { answers: Piece[][] })[] }[];
};
const TRIED = steps.flatMap(({ levels }) => levels).map(({ answers, ...raw }) => ({ ...readLevel(raw), answers })),
  DOGS = TRIED.filter(({ over }) => over),
  [first] = DOGS;
const PHONES = [
  { width: 270, height: 600 },
  { width: 390, height: 844 },
];

const line = (page: Page) => page.locator('#line');
const state = (page: Page) => page.evaluate(() => window.game!.state());
const step = (page: Page, frames: number) => page.evaluate((n) => window.game!.step(n), frames);
const broken = (page: Page) => page.evaluate(() => window.game!.invariants());
async function dog(page: Page, id = first.id) {
  await start(page, { paused: true, trial: 'shift' });
  await page.evaluate((level) => {
    window.game!.open(level);
    window.game!.step(1);
  }, id);
}
/** On until it is so, or for as long as he could want for his longest run there and back. */
async function until(page: Page, what: (s: Awaited<ReturnType<typeof state>>) => boolean, frames = 2400) {
  for (let i = 0; i < frames; i += 6) {
    const now = await state(page);
    if (what(now)) return now;
    await step(page, 6);
  }
  throw new Error(`it never came to that: ${JSON.stringify(await state(page))}`);
}

test('has five dogs, a save of its own, no days, and nothing that asks anything of a player', async ({ page }) => {
  const problems = watch(page);
  await start(page, { paused: true, trial: 'shift', save: { at: 'odd-and-even', solved: { 'the-gap': 1 } } });
  expect((await page.evaluate(() => window.game!.levels())).map(({ id }) => id)).toEqual(TRIED.map(({ id }) => id));
  expect(DOGS).toHaveLength(5);
  await page.evaluate(() => {
    const g = window.game!;
    for (const piece of g.answers()[0]) g.place(piece);
    g.step(120);
    g.save();
  });
  await expect(page.locator('#felt, #send')).toHaveCount(0);
  const kept = await page.evaluate(() => ({
    keys: Object.keys(localStorage).sort(),
    own: JSON.parse(localStorage.getItem('clockwork-save-v1')!) as object,
    tried: JSON.parse(localStorage.getItem('clockwork-trial-shift-v1')!) as object,
  }));
  expect(kept.keys).toEqual(['clockwork-save-v1', 'clockwork-trial-shift-v1']);
  expect(kept.own).toEqual({ at: 'odd-and-even', solved: { 'the-gap': 1 } });
  expect(kept.tried).toMatchObject({ at: first.id, solved: { [first.id]: expect.any(Number) } });

  await page.getByRole('button', { name: 'Levels' }).click();
  await expect(page.locator('#today')).toHaveCount(0);
  await expect(page.getByRole('button', { name: DOGS[4].name })).toBeVisible();
  expect(problems).toEqual([]);
});

test('opens a dog’s level again with him at home and the red wheel down, whatever it was at', async ({ page }) => {
  await dog(page);
  await page.evaluate(() => {
    const g = window.game!;
    for (const piece of g.answers()[0]) g.place(piece);
    g.save();
  });
  await until(page, ({ dog: at, up }) => up && at! < 0.6);
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.game?.ready ?? false)).toBe(true);
  await step(page, 1);
  expect(await state(page)).toMatchObject({ solved: true, up: false, changing: false });
  expect((await state(page)).dog).toBeLessThan(0.05);
});

for (const viewport of PHONES)
  test.describe(`by touch, ${viewport.width} across`, () => {
    test.use({ viewport, deviceScaleFactor: 2, hasTouch: true, isMobile: true });

    test('the red wheel changes over at a tap, and the arrows and the line with it', async ({ page }) => {
      const problems = watch(page);
      await dog(page);
      const touch = await fingers(page),
        red = (await page.evaluate(() => window.game!.where(0)))!;
      await expect(line(page)).toHaveText(first.tells);
      // all of it is on the screen, in the one line there is for it
      expect(await line(page).evaluate((e) => e.scrollWidth)).toBeLessThanOrEqual(viewport.width);
      const read = () => page.evaluate(() => ({ each: window.game!.clues().each, goals: window.game!.goals() }));
      const before = await read();
      await touch.tap(red);
      await step(page, 6);
      expect(await state(page)).toMatchObject({ up: true, changing: true });
      await step(page, 60);
      expect(await state(page)).toMatchObject({ up: true, changing: false, dog: 0 });
      const after = await read();
      // the blue arrow says how he goes out, and then how he comes home, and is bright for it
      const said = ({ n, d }: Fraction) => n / d;
      expect(before).toMatchObject({ each: [expect.any(Number)], goals: [said(first.dials[0].want)] });
      expect(after).toMatchObject({ each: [1], goals: [said(first.dials[0].back!)] });
      expect(await broken(page)).toEqual([]);
      await touch.tap(red);
      await step(page, 60);
      expect(await state(page)).toMatchObject({ up: false, changing: false });
      expect(problems).toEqual([]);
    });

    for (const level of DOGS)
      test(`${level.id} is played from its hints, and he goes out, comes home and goes out again`, async ({ page }) => {
        const problems = watch(page);
        await dog(page, level.id);
        const touch = await fingers(page);
        const [answer] = level.answers;
        for (let i = 0; i < answer.length; i++) {
          const { part } = await hinted(page);
          expect(await dragged(page, touch, part)).toContainEqual(
            expect.objectContaining(isChain(part) ? { from: part.from, to: part.to } : { hole: part.hole }),
          );
        }
        expect(await state(page)).toMatchObject({ solved: true, locked: false });
        await until(page, ({ up }) => up);
        await until(page, ({ up, dog: at }) => !up && at! < 0.1);
        await until(page, ({ up }) => up);
        // nothing stops him, and a tap on the red wheel is his to refuse now
        await until(page, ({ changing }) => !changing);
        const red = (await page.evaluate(() => window.game!.where(0)))!;
        await touch.tap(red);
        await step(page, 2);
        expect(await state(page)).toMatchObject({ up: true, changing: false, solved: true });
        expect(await broken(page)).toEqual([]);
        expect(problems).toEqual([]);
      });
  });
