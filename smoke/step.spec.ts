/**
 * The levels with a wheel that ticks (`?trial=step`, `plans/stepper.md`): it is taken from the tray, goes on a wheel and
 * nowhere else, and what it turns goes by jumps, as every level's toy does with it.
 */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { dragged, fingers, hinted, start, watch } from './game';
import { readLevel } from '../src/level';
import type { TrialFile } from '../src/trial/content';
import { wheelsOf } from '../src/train';

const { steps } = JSON.parse(readFileSync('src/trial/step.json', 'utf8')) as TrialFile;
const LEVELS = steps[0].levels;

const line = (page: Page) => page.locator('#line');
const state = (page: Page) => page.evaluate(() => window.game!.state());
const step = (page: Page, frames: number) => page.evaluate((n) => window.game!.step(n), frames);
const broken = (page: Page) => page.evaluate(() => window.game!.invariants());

test('is nowhere, and not fetched, but at its own address, with a save and a tally of its own', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (r) => asked.push(r.url()));
  await start(page, { paused: true });
  expect(asked.filter((url) => /step|trial/.test(url))).toEqual([]);
  expect((await state(page)).stepLeft).toBe(0);

  await start(page, { paused: true, trial: 'step' });
  expect((await page.evaluate(() => window.game!.levels())).map(({ id }) => id)).toEqual(LEVELS.map(({ id }) => id));
  expect((await state(page)).stepLeft).toBe(1);
  await page.evaluate(() => {
    const g = window.game!;
    for (const piece of g.answers()[0]) g.place(piece);
    g.save();
    g.step(1);
  });
  const kept = await page.evaluate(() => Object.keys(localStorage).sort());
  expect(kept).toEqual(expect.arrayContaining(['clockwork-trial-step-tally-v1', 'clockwork-trial-step-v1']));
  expect(kept.filter((key) => /^clockwork-trial-(v1|tally-v1|spring)/.test(key))).toEqual([]);

  // and it is there again, still ticking, when the page is
  await start(page, { paused: true, trial: 'step' });
  const { placed, stepLeft, solved } = await state(page);
  expect([placed.filter((p) => p.ticks).length, stepLeft, solved]).toEqual([1, 0, true]);
  expect(await broken(page)).toEqual([]);
});

test('every one of them is solved by its answer, and its toy goes by jumps, so many to a turn of the spring', async ({
  page,
}) => {
  const problems = watch(page);
  await start(page, { paused: true, trial: 'step' });
  for (const made of LEVELS) {
    const { dials } = readLevel({ ...made, name: 'A wheel that ticks' });
    const { jumps, stood, toy, solved, wrong } = await page.evaluate((id) => {
      const g = window.game!;
      g.open(id);
      for (const piece of g.answers()[0]) g.place(piece);
      // until the frame is on the hand and the light has run
      g.step(300);
      const began = g.state().spring;
      let jumps = 0,
        frames = 0,
        still = 0,
        goes = false,
        was = g.toy().turned[0];
      // for four turns of the spring from where it is, which each have so many jumps in them wherever they begin
      while (Math.abs(g.state().spring - began) < Math.PI * 8) {
        g.step(1);
        const now = g.toy().turned[0],
          moved = Math.abs(now - was) > 1e-9;
        if (moved && !goes) jumps++;
        if (!moved) still++;
        frames++;
        [goes, was] = [moved, now];
      }
      return { jumps, stood: still / frames, toy: g.toy(), solved: g.state().solved, wrong: g.invariants() };
    }, made.id);
    expect([solved, wrong, toy.kind, toy.lamps], made.id).toEqual([true, [], made.toy, 1]);
    expect(Math.abs(jumps - 4 * dials[0].beat!.n), made.id).toBeLessThanOrEqual(1);
    // it stands for as long as it goes
    expect(stood, made.id).toBeCloseTo(0.5, 1);
  }
  expect(problems).toEqual([]);
});

test.describe('on the narrowest phone', () => {
  test.use({ viewport: { width: 270, height: 600 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });

  test('it goes on a wheel and nowhere else, says so where it is tapped, and is solved by touch', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true, trial: 'step' });
    const touch = await fingers(page);
    await step(page, 1);
    await expect(line(page)).toHaveText('Dial: the other way, half as fast, in one jump');
    const [answer] = LEVELS[0].answers,
      [ticks] = wheelsOf(answer).filter((p) => p.ticks);

    // a hole with nothing on it will not have it
    expect((await dragged(page, touch, ticks)).filter(Boolean), 'it went back').toEqual([]);
    expect((await state(page)).stepLeft).toBe(1);

    // as many hints as there are pieces, each done by a finger
    for (let n = 0; n < answer.length; n++) {
      const shown = await hinted(page);
      expect(shown.do).toBe('add');
      if (shown.do === 'add')
        expect(await dragged(page, touch, shown.part), 'it went where the hint showed').toContainEqual(shown.part);
    }
    expect((await state(page)).solved).toBe(true);
    await step(page, 200);
    await expect(line(page)).toHaveText('Solved');

    const { x, y } = await page.evaluate((hole) => window.game!.where(hole)!, ticks.hole);
    await page.touchscreen.tap(x, y);
    await step(page, 1);
    expect((await state(page)).placed, 'a tap leaves it there').toContainEqual(ticks);
    expect(await broken(page)).toEqual([]);
    expect(problems).toEqual([]);
  });

  test('all that is in the tray can be pressed, and nothing is over anything', async ({ page }) => {
    await start(page, { paused: true, trial: 'step' });
    for (const { id, chains, tray } of LEVELS) {
      const at = await page.evaluate(
        ([id, kinds]) => {
          const g = window.game!;
          g.open(id);
          g.step(1);
          return kinds.map((kind) => g.inTray(kind)!.x);
        },
        [
          id,
          [
            ...new Set(tray.kind === 'parts' ? [...tray.sizes].sort() : []),
            'step' as const,
            ...(chains ? ['chain' as const] : []),
          ],
        ] as const,
      );
      const gaps = at.slice(1).map((x, i) => x - at[i]);
      expect(Math.min(...gaps), id).toBeGreaterThanOrEqual(44);
    }
  });
});
