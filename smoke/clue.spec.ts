/** The arrows that say how a wheel should go: bright as a level opens, then faint, and out once the wheel is right. */
import { expect, test, type Page } from '@playwright/test';
import { start, watch } from './game';

const clues = (page: Page) => page.evaluate(() => window.game!.clues());
/** A level opened with its plate clear, and so many frames of it gone by. */
const open = (page: Page, id: string, frames: number) =>
  page.evaluate(
    ([level, n]) => {
      const g = window.game!;
      g.open(level);
      g.restart();
      g.step(n);
    },
    [id, frames] as const,
  );
const solve = (page: Page) =>
  page.evaluate(() => {
    for (const piece of window.game!.answers()[0]) window.game!.place(piece);
    window.game!.step(60);
  });

test('the arrows are bright for a moment, then faint, and go out when the wheel is right', async ({ page }) => {
  const problems = watch(page);
  await start(page, { paused: true });
  await open(page, 'the-long-way', 120);
  expect(await clues(page)).toEqual({ each: [1], spring: 1, joined: {} });
  await page.evaluate(() => window.game!.step(120));
  expect((await clues(page)).each[0]).toBeCloseTo(0.25);
  await solve(page);
  expect(await clues(page)).toEqual({ each: [0], spring: 0, joined: {} });
  // the last of them off again, there is something to be told again, and it is told faintly
  await page.evaluate(() => {
    window.game!.undo();
    window.game!.step(60);
  });
  expect((await clues(page)).each[0]).toBeCloseTo(0.25);
  // and another level begins as this one did
  await open(page, 'stuck-fast', 120);
  const { each, spring, joined } = await clues(page);
  expect([each, spring]).toEqual([[1], 1]);
  // but that this one has a rusted wheel in the teeth of the blue one from the start, which is told with it
  expect(Object.values(joined).map(({ bright }) => bright)).toEqual([1]);
  expect(problems).toEqual([]);
});

test('each of two wheels has its own, and a level opened solved has none', async ({ page }) => {
  await start(page, { paused: true });
  await open(page, 'half-and-whole', 240);
  const { each, spring } = await clues(page);
  expect(each).toHaveLength(2);
  expect([...each, spring].map((v) => +v.toFixed(2))).toEqual([0.25, 0.25, 0.25]);
  await solve(page);
  await page.evaluate(() => {
    const g = window.game!;
    g.open('the-long-way');
    g.open('half-and-whole');
    g.step(30);
  });
  expect(await clues(page)).toEqual({ each: [0, 0], spring: 0, joined: {} });
});

test('a wheel joined to the blue one has an arrow of its own until the spring turns it', async ({ page }) => {
  const problems = watch(page);
  await start(page, { paused: true });
  await open(page, 'up-and-over', 240);
  const put = (piece: { hole: number; tier: 0 | 1; size: 1 | 2 }, frames: number) =>
    page.evaluate(
      ([part, n]) => {
        const g = window.game!;
        const why = g.place(part);
        g.step(n);
        return { why, bad: g.invariants() };
      },
      [piece, frames] as const,
    );
  const said = async () =>
    Object.entries((await clues(page)).joined).map(([hole, { bright, asked }]) => [+hole, asked, +bright.toFixed(2)]);
  // the wheel next to the blue one, and then the one beyond that, with nothing to turn them
  expect(await put({ hole: 4, tier: 1, size: 2 }, 40)).toEqual({ why: null, bad: [] });
  expect(await said()).toEqual([[4, 0.5, 1]]);
  expect(await put({ hole: 3, tier: 1, size: 1 }, 40)).toEqual({ why: null, bad: [] });
  expect(await said()).toEqual([
    [3, -1, 1],
    [4, 0.5, expect.any(Number)],
  ]);
  await page.evaluate(() => window.game!.step(120));
  expect((await said()).map(([, , bright]) => bright)).toEqual([0.25, 0.25]);
  expect((await clues(page)).each[0]).toBeCloseTo(0.25);
  // and the last brings the spring to them, and there is nothing left to ask
  expect(await put({ hole: 3, tier: 0, size: 1 }, 60)).toEqual({ why: null, bad: [] });
  expect((await clues(page)).joined).toEqual({});
  expect(problems).toEqual([]);
});

test('two dials joined so that they can never agree are said to be', async ({ page }) => {
  await start(page, { paused: true });
  await open(page, 'half-and-whole', 60);
  const line = await page.evaluate(() => {
    const g = window.game!;
    g.place({ hole: 4, tier: 1, size: 1 });
    g.place({ hole: 5, tier: 0, size: 1 });
    g.place({ hole: 4, tier: 0, size: 2 });
    g.place({ hole: 5, tier: 1, size: 2 });
    g.step(1);
    return document.querySelector('#line')!.textContent;
  });
  expect(line).toBe('Joined like this, it can never come right');
  expect((await clues(page)).joined).toEqual({});
});

test('the longest thing the line can say of a wheel fits a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 270, height: 600 });
  await start(page, { paused: true });
  const wide = await page.evaluate(() => {
    const line = document.querySelector<HTMLElement>('#line')!,
      range = document.createRange();
    line.textContent = 'Blue wheel: the other way, three times as fast';
    range.selectNodeContents(line);
    const { width, height } = range.getBoundingClientRect();
    return { width, lines: Math.round(height / parseFloat(getComputedStyle(line).lineHeight) || 1) };
  });
  expect(wide.width).toBeLessThan(262);
  expect(wide.lines).toBe(1);
});
