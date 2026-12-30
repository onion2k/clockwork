/**
 * _There and back_ (`plans/chapters.md`): a dog, a mole or a bear who has to be run out and home again, by a spring's wheel
 * that changes tier at each end of the run. Played by a finger, at the width of the narrowest phone and of most.
 */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { RUNNERS } from '../src/level';
import { LEVELS } from '../src/levels';
import { isChain, type Piece } from '../src/train';
import { dragged, fingers, hinted, start, watch } from './game';
import { ONE_WAY } from './running';

test.describe.configure({ mode: 'parallel' });

const written = JSON.parse(readFileSync('src/answers.json', 'utf8')) as Record<string, Piece[][]>,
  ERRANDS = LEVELS.filter(({ over }) => over),
  [first] = ERRANDS;

const line = (page: Page) => page.locator('#line');
const state = (page: Page) => page.evaluate(() => window.game!.state());
const step = (page: Page, frames: number) => page.evaluate((n) => window.game!.step(n), frames);
const broken = (page: Page) => page.evaluate(() => window.game!.invariants());
const runner = (page: Page) => page.evaluate(() => window.game!.rig().fetch!);
async function opened(page: Page, id: string) {
  await start(page, { paused: true });
  await page.evaluate((level) => {
    window.game!.open(level);
    window.game!.step(1);
  }, id);
}
/** On until it is so, or for as long as the longest run there and back could want. */
async function until(page: Page, what: (s: Awaited<ReturnType<typeof state>>) => boolean, frames = 2400) {
  for (let i = 0; i < frames; i += 6) {
    const now = await state(page);
    if (what(now)) return now;
    await step(page, 6);
  }
  throw new Error(`it never came to that: ${JSON.stringify(await state(page))}`);
}

test('is six levels, with each of the three on two of them', () => {
  expect(ERRANDS.map(({ rig }) => rig?.kind === 'fetch' && rig.who)).toEqual([...RUNNERS, ...RUNNERS]);
});

for (const { id, rig } of ERRANDS.slice(0, RUNNERS.length))
  test(`opens ${id} solved with whoever runs at home and the red wheel down, and nothing heard for it`, async ({
    page,
  }) => {
    const problems = watch(page);
    await opened(page, id);
    await page.evaluate(() => {
      const g = window.game!;
      for (const piece of g.answers()[0]) g.place(piece);
    });
    await until(page, ({ dog: at, up }) => up && at! < 0.6);
    expect(await runner(page)).toMatchObject({ who: rig?.kind === 'fetch' && rig.who, stick: 'mouth', stuck: 0 });
    await page.evaluate(() => window.game!.save());
    await page.reload();
    await expect.poll(() => page.evaluate(() => window.game?.ready ?? false)).toBe(true);
    await step(page, 1);
    expect(await state(page)).toMatchObject({ solved: true, up: false, changing: false });
    expect((await state(page)).dog).toBeLessThan(0.05);
    // sat there, and up and off again
    expect(await runner(page)).toMatchObject({ stuck: 0, sat: 1 });
    await step(page, 60);
    expect(await runner(page)).toMatchObject({ stuck: 0, sat: 0 });
    expect((await page.evaluate(() => window.game!.events())).filter((e) => e === 'sound rig')).toEqual([]);
    expect(problems).toEqual([]);
  });

for (const [id, on] of Object.entries(ONE_WAY))
  for (const calm of [false, true])
    test(`${id} has one who gets out and never home where blue only goes the one way${calm ? ', with less motion asked for' : ''}`, async ({
      page,
    }) => {
      const problems = watch(page);
      if (calm) await page.emulateMedia({ reducedMotion: 'reduce' });
      await opened(page, id);
      const refused = await page.evaluate((pieces) => pieces.map((piece) => window.game!.place(piece)), on as readonly Piece[]); // prettier-ignore
      expect(refused.filter(Boolean)).toEqual([]);
      await until(page, ({ up, changing }) => up && !changing);
      await step(page, 90);
      expect(await runner(page)).toMatchObject({ stick: 'mouth', stuck: 1, sat: 0 });
      expect(await state(page)).toMatchObject({ dog: 1, solved: false });
      expect(await broken(page)).toEqual([]);
      // and the wheel lifted there has them sit down, and no more stuck than anybody who has stopped
      await page.evaluate(({ hole, tier }) => window.game!.lift(hole, tier), on[2]);
      await step(page, 90);
      expect(await runner(page)).toMatchObject({ stick: 'mouth', stuck: 0, sat: 1 });
      expect(await broken(page)).toEqual([]);
      expect(problems).toEqual([]);
    });

for (const viewport of [
  { width: 270, height: 600 },
  { width: 390, height: 844 },
])
  test.describe(`by touch, ${viewport.width} across`, () => {
    test.use({ viewport, deviceScaleFactor: 2, hasTouch: true, isMobile: true });

    test('says what is wanted of the red wheel in the one line there is for it, and it changes over at a tap', async ({
      page,
    }) => {
      const problems = watch(page);
      await opened(page, first.id);
      const touch = await fingers(page),
        red = (await page.evaluate(() => window.game!.where(0)))!;
      await expect(line(page)).toHaveText(first.tells);
      expect(await line(page).evaluate((e) => e.scrollWidth)).toBeLessThanOrEqual(viewport.width);
      await touch.tap(red);
      await step(page, 60);
      expect(await state(page)).toMatchObject({ up: true, changing: false });
      expect(await broken(page)).toEqual([]);
      expect(problems).toEqual([]);
    });

    for (const { id } of ERRANDS)
      test(`${id} is played from its hints, out and home and out again`, async ({ page }) => {
        const problems = watch(page);
        await opened(page, id);
        const touch = await fingers(page);
        const [answer] = written[id];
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
        // nothing stops them, and a tap on the red wheel is refused now
        await until(page, ({ changing }) => !changing);
        await touch.tap((await page.evaluate(() => window.game!.where(0)))!);
        await step(page, 2);
        expect(await state(page)).toMatchObject({ up: true, changing: false, solved: true });
        expect(await broken(page)).toEqual([]);
        expect(problems).toEqual([]);
      });
  });
