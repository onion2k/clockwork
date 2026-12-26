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
  await open(page, 'tight-line', 120);
  expect(await clues(page)).toEqual({ each: [1], spring: 1 });
  await page.evaluate(() => window.game!.step(120));
  expect((await clues(page)).each[0]).toBeCloseTo(0.25);
  await solve(page);
  expect(await clues(page)).toEqual({ each: [0], spring: 0 });
  // the last of them off again, there is something to be told again, and it is told faintly
  await page.evaluate(() => {
    window.game!.undo();
    window.game!.step(60);
  });
  expect((await clues(page)).each[0]).toBeCloseTo(0.25);
  // and another level begins as this one did
  await open(page, 'stuck-fast', 120);
  expect(await clues(page)).toEqual({ each: [1], spring: 1 });
  expect(problems).toEqual([]);
});

test('each of two wheels has its own, and a level opened solved has none', async ({ page }) => {
  await start(page, { paused: true });
  await open(page, 'two-at-once', 240);
  const { each, spring } = await clues(page);
  expect(each).toHaveLength(2);
  expect([...each, spring].map((v) => +v.toFixed(2))).toEqual([0.25, 0.25, 0.25]);
  await solve(page);
  await page.evaluate(() => {
    const g = window.game!;
    g.open('tight-line');
    g.open('two-at-once');
    g.step(30);
  });
  expect(await clues(page)).toEqual({ each: [0, 0], spring: 0 });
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
