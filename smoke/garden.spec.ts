/**
 * The gardens that have nothing but their stones to go by, on the narrowest phone there is one of: each is solved by a finger,
 * says what it is to and never how fast, and says and shows it where a rake has run over a stone.
 */
import { expect, test, type Page } from '@playwright/test';
import type { Piece } from '../src/train';
import { dragged, fingers, start, watch } from './game';

test.use({ viewport: { width: 270, height: 600 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });

const RAKE = 'Rake a way round the stones',
  RUNS = 'The rake runs over a stone';
const line = (page: Page) => page.locator('#line');
const step = (page: Page, frames: number) => page.evaluate((n) => window.game!.step(n), frames);
const over = (page: Page) => page.evaluate(() => window.game!.rig().drawing!.over);
/**
 * How much of the button is the colour of a stone that has been run over: far more red than blue, which sand is not. It is
 * drawn a few times a second and not with every step, so it is waited for.
 */
const marked = (page: Page) =>
  page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('#easel canvas')!,
      { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
    let n = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i] - data[i + 2] > 110 && data[i + 3] > 200) n++;
    return n / (data.length / 4);
  });

for (const [id, wrong] of [
  [
    'stepping-stones',
    [
      { hole: 2, tier: 0, size: 1 },
      { hole: 2, tier: 1, size: 1 },
      { hole: 4, tier: 1, size: 1 },
      { tier: 1, from: 1, to: 2 },
    ],
  ],
  [
    'still-water',
    [
      { hole: 2, tier: 0, size: 2 },
      { hole: 2, tier: 1, size: 1 },
      { hole: 3, tier: 0, size: 2 },
      { tier: 1, from: 1, to: 2 },
    ],
  ],
  [
    'the-long-shore',
    [
      { hole: 4, tier: 1, size: 2 },
      { tier: 0, from: 0, to: 1 },
    ],
  ],
] as [string, Piece[]][])
  test(`${id} is solved by a finger, with only its stones to go by`, async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    const touch = await fingers(page);
    await page.evaluate((level) => {
      const g = window.game!;
      g.open(level);
      g.restart();
      g.step(120);
    }, id);
    const dark = () => page.evaluate(() => window.game!.clues());
    // the spring's half goes round by itself, and nobody has done anything wrong
    await step(page, 900);
    await expect(line(page)).toHaveText(RAKE);
    expect(await over(page)).toEqual([]);
    await expect.poll(() => marked(page)).toBe(0);
    expect(await dark()).toEqual({ each: [0], spring: 0, joined: {} });

    // a wheel that is wrong runs over a stone within a turn of the bed, and from the plate it is said and seen
    expect(await page.evaluate((put) => put.map((p) => window.game!.place(p)), wrong)).toEqual(wrong.map(() => null));
    await step(page, 1);
    await expect(line(page)).toHaveText(RAKE);
    expect((await page.evaluate(() => window.game!.state())).solved).toBe(false);
    await step(page, 520);
    await expect(line(page)).toHaveText(RUNS);
    expect((await over(page)).length).toBeGreaterThan(0);
    await expect.poll(() => marked(page)).toBeGreaterThan(0.004);
    expect(await dark()).toEqual({ each: [0], spring: 0, joined: {} });

    // taken off, there is nothing to answer for; and put right by hand, it is gone over to and raked round every stone
    await page.evaluate(() => window.game!.restart());
    await step(page, 30);
    await expect(line(page)).toHaveText(RAKE);
    expect(await over(page)).toEqual([]);
    await expect.poll(() => marked(page)).toBe(0);
    for (const piece of await page.evaluate(() => window.game!.answers()[0]))
      expect(await dragged(page, touch, piece)).toContainEqual(expect.objectContaining({ ...piece }));
    await expect(line(page)).toHaveText('Solved');
    await step(page, 900);
    const { gaze, drawing, broken } = await page.evaluate(() => {
      const g = window.game!;
      return { gaze: g.gaze(), drawing: g.rig().drawing!, broken: g.invariants() };
    });
    expect(gaze.over).toBe(1);
    expect([drawing.done, drawing.over, broken]).toEqual([1, [], []]);
    expect(problems).toEqual([]);
  });
