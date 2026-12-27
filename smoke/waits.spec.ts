/**
 * The levels whose spring waits (`?trial=spring`, `plans/waits.md`): everything stands until _Let go_ is pressed, a wrong way
 * stops by itself and a right one goes on, played by a finger on the narrowest phone. Nothing here is of which levels there
 * are: they are still being chosen.
 */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { ways } from '../scripts/ways';
import { readLevel } from '../src/level';
import { dragged, fingers, hinted, start, watch } from './game';

const { steps } = JSON.parse(readFileSync('src/trial/spring.json', 'utf8')) as {
  steps: { name: string; levels: { id: string }[] }[];
};
const LEVELS = steps.flatMap(({ name, levels }) => levels.map((made) => readLevel({ ...made, name })));
const [first] = LEVELS;

const button = (page: Page) => page.getByRole('button', { name: 'Let go' });
const line = (page: Page) => page.locator('#line');
const state = (page: Page) => page.evaluate(() => window.game!.state());
const step = (page: Page, frames: number) => page.evaluate((n) => window.game!.step(n), frames);
const broken = (page: Page) => page.evaluate(() => window.game!.invariants());
/** Everything that goes round. */
const where = async (page: Page) => {
  const { spring, wheels, dials } = await state(page);
  return { spring, wheels, dials };
};

test('is nowhere, and not fetched, but at its own address, with a save and a tally of its own', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (r) => asked.push(r.url()));
  await start(page, { paused: true });
  await step(page, 1);
  await expect(button(page)).toHaveCount(0);
  expect(asked.filter((url) => /spring|trial/.test(url))).toEqual([]);
  expect((await state(page)).waiting).toBe(false);

  await start(page, { paused: true, trial: 'spring' });
  expect((await page.evaluate(() => window.game!.levels())).map(({ id }) => id)).toEqual(LEVELS.map(({ id }) => id));
  await page.evaluate(() => {
    const g = window.game!;
    for (const piece of g.answers()[0]) g.place(piece);
    g.run();
    g.save();
    g.step(1);
  });
  const kept = await page.evaluate(() => Object.keys(localStorage).sort());
  expect(kept).toEqual(expect.arrayContaining(['clockwork-trial-spring-tally-v1', 'clockwork-trial-spring-v1']));
  expect(kept).not.toContain('clockwork-trial-v1');
  expect(kept).not.toContain('clockwork-trial-tally-v1');
});

test.describe('on the narrowest phone', () => {
  test.use({ viewport: { width: 270, height: 600 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });

  test('a wrong go is said and stops by itself, and a right one solves it, by touch', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true, trial: 'spring' });
    const touch = await fingers(page);
    await step(page, 1);
    await expect(line(page)).toHaveText('Turn the blue wheel the way its arrow points');
    await expect(button(page)).toBeDisabled();

    // a wheel dragged over a hole goes to the tier where it meets the most, so a way is tried until one lands as it is
    let put = false;
    for (const { on, right } of ways(first).sort((a, b) => a.on.length - b.on.length)) {
      if (right || put) continue;
      await page.evaluate(() => window.game!.restart());
      put = true;
      // the lower of a hole first, so that the upper has something to go over, and the chain when its wheels are there
      for (const piece of [...on].sort((a, b) => ('from' in a ? 2 : a.tier) - ('from' in b ? 2 : b.tier))) {
        const now = await dragged(page, touch, piece);
        put &&= now.some((p) => JSON.stringify(p) === JSON.stringify(piece));
      }
    }
    expect(put, 'a wrong way was laid by a finger').toBe(true);
    const bare = await where(page);
    await step(page, 120);
    expect(await where(page), 'the spring stands until it is let go').toEqual(bare);

    await expect(button(page)).toBeEnabled();
    await button(page).tap();
    await step(page, 30);
    await expect(line(page)).toHaveText('The blue wheel turned the wrong way');
    await expect(button(page)).toBeDisabled();
    expect((await state(page)).spring).not.toBe(bare.spring);
    await step(page, 180);
    const after = await where(page);
    await step(page, 60);
    expect(await where(page), 'and stops by itself').toEqual(after);
    expect((await state(page)).waiting).toBe(true);
    await expect(line(page)).toHaveText('The blue wheel turned the wrong way');
    await expect(button(page)).toBeEnabled();
    expect(await broken(page)).toEqual([]);

    await page.getByRole('button', { name: 'Clear the plate' }).tap();
    // as many hints as there are pieces in the answer, each done by a finger
    const pieces = await page.evaluate(() => window.game!.answers()[0].length);
    for (let n = 0; n < pieces; n++) {
      const shown = await hinted(page);
      expect(shown.do).toBe('add');
      if (shown.do === 'add')
        expect(await dragged(page, touch, shown.part), 'it went where the hint showed').toContainEqual(shown.part);
    }
    await step(page, 1);
    expect((await state(page)).solved, 'nothing gives a right plate away').toBe(false);
    await button(page).tap();
    await step(page, 400);
    await expect(line(page)).toHaveText('Solved');
    await expect(button(page)).toBeHidden();
    await expect(page.locator('#next')).toBeVisible();
    expect((await state(page)).solved).toBe(true);
    expect(await broken(page)).toEqual([]);
    const tally = await page.evaluate(() => localStorage.getItem('clockwork-trial-spring-tally-v1'));
    expect(JSON.parse(tally!)).toMatchObject({ [first.id]: { goes: 2, solved: true } });
    expect(problems).toEqual([]);
  });

  test('is let go from the keyboard', async ({ page }) => {
    await start(page, { paused: true, trial: 'spring' });
    await page.evaluate(() => {
      for (const piece of window.game!.answers()[0]) window.game!.place(piece);
      window.game!.step(1);
    });
    await button(page).focus();
    await page.keyboard.press('Enter');
    await step(page, 1);
    expect((await state(page)).solved).toBe(true);
  });
});

for (const [width, height] of [
  [270, 600],
  [320, 568],
  [390, 844],
  [844, 390],
  [768, 1024],
  [1280, 800],
])
  test.describe(`at ${width} by ${height}`, () => {
    test.use({ viewport: { width, height }, hasTouch: true, isMobile: width < 1000 });

    test('Let go is large enough to press, on the screen, and over neither the plate nor the tray', async ({
      page,
    }) => {
      await start(page, { paused: true, trial: 'spring' });
      for (const placed of [false, true]) {
        if (placed) await page.evaluate(() => window.game!.place(window.game!.answers()[0][0]));
        await step(page, 1);
        const box = (await button(page).boundingBox())!;
        expect([box.width >= 44, box.height >= 44]).toEqual([true, true]);
        expect([box.x >= 0, box.y >= 0, box.x + box.width <= width, box.y + box.height <= height]).toEqual([
          true,
          true,
          true,
          true,
        ]);
        const { plate, tray } = await page.evaluate(() => window.game!.extent());
        // the words of the line as well, which are longer here than any that were there before
        const words = await line(page).evaluate((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          const { left, top, right, bottom } = range.getBoundingClientRect();
          return { left, top, right, bottom };
        });
        const others = { plate, tray, line: words };
        for (const [name, o] of Object.entries(others))
          expect(
            box.x + box.width <= o.left || o.right <= box.x || box.y + box.height <= o.top || o.bottom <= box.y,
            `over the ${name}`,
          ).toBe(true);
        expect(words.left >= 0 && words.right <= width, 'the line is all on the screen').toBe(true);
      }
    });
  });
