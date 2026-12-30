/** What Hint says first: gold round each piece that is right, and the line that says so; and the next step after it. */
import { expect, test, type Page } from '@playwright/test';
import { STEADY } from '../src/gilding';
import { dragged, fingers, hinted, start, watch } from './game';

test.use({ viewport: { width: 270, height: 600 }, hasTouch: true, isMobile: true });

const line = (page: Page) => page.locator('#line');
/** Each that is gold, as its hole and tier or as the chain, with how bright it is. */
const gold = (page: Page) =>
  page.evaluate(() =>
    Object.fromEntries(
      window
        .game!.gold()
        .map(({ piece, bright }) => [
          'from' in piece ? 'chain' : `${piece.hole} ${piece.tier}`,
          Math.round(bright * 100) / 100,
        ]),
    ),
  );
const step = (page: Page, frames: number) => page.evaluate((n) => window.game!.step(n), frames);
const hint = (page: Page) => page.getByRole('button', { name: 'Hint', exact: true });
const clean = (page: Page, id: string) =>
  page.evaluate((level) => {
    window.game!.open(level);
    window.game!.restart();
    window.game!.step(2);
  }, id);

test('nothing is gold until Hint is pressed, and then what is right is; pressed again it shows the next step', async ({
  page,
}) => {
  const problems = watch(page);
  await start(page, { paused: true });
  await clean(page, 'two-for-one');
  const touch = await fingers(page);
  await dragged(page, touch, { hole: 3, tier: 0, size: 1 });
  // it goes where it meets the most, which is the upper tier here, and is wanted on the lower
  await page.evaluate(() => window.game!.move({ hole: 3, tier: 1 }, { hole: 3, tier: 0 }));
  await dragged(page, touch, { tier: 0, from: 0, to: 3 });
  // the last wheel there is, on the tier it should not be on: the plate can go no further, and nothing is said of it
  await dragged(page, touch, { hole: 4, tier: 0, size: 1 });
  await page.evaluate(() => {
    const g = window.game!;
    if (!g.state().placed.some((p) => p.hole === 4 && p.tier === 0)) g.move({ hole: 4, tier: 1 }, { hole: 4, tier: 0 });
    g.place({ hole: 4, tier: 1, size: 2 });
    g.step(300);
  });
  expect(await gold(page)).toEqual({});
  await expect(line(page)).not.toContainText('gold');

  await hint(page).tap();
  await step(page, 40);
  expect(await gold(page)).toEqual({ '3 0': 1, '4 1': 1, chain: 1 });
  await expect(line(page)).toHaveText('The gold ones are right. Hint again for more');
  const { scrollWidth, left, right } = await line(page).evaluate((e) => {
    const box = e.getBoundingClientRect();
    return { scrollWidth: e.scrollWidth, left: box.left, right: box.right };
  });
  expect(scrollWidth, 'the line fits the narrowest phone').toBeLessThanOrEqual(270);
  expect(left).toBeGreaterThanOrEqual(0);
  expect(right).toBeLessThanOrEqual(270);
  // steady, and the line back to what it says of the dials
  await step(page, 180);
  expect(await gold(page)).toEqual({ '3 0': STEADY, '4 1': STEADY, chain: STEADY });
  await expect(line(page)).toContainText('dial');
  // the next is to take off the one that is not
  expect(await hinted(page)).toEqual({ do: 'lift', part: { hole: 4, tier: 0, size: 1 } });
  await page.evaluate(() => {
    window.game!.lift(4, 0);
    window.game!.step(60);
  });
  expect(await gold(page)).toEqual({ '3 0': STEADY, '4 1': STEADY, chain: STEADY });
  expect(await page.evaluate(() => window.game!.invariants())).toEqual([]);
  // and with all of it right it is the light through the train that says so, and nothing of this
  await page.evaluate(() => {
    const g = window.game!;
    const on = g.gold().map(({ piece }) => JSON.stringify(piece));
    for (const piece of g.answers()[0]) if (!on.includes(JSON.stringify(piece))) g.place(piece);
    g.step(10);
  });
  await expect(line(page)).toHaveText('Solved');
  expect(await gold(page)).toEqual({});
  expect(problems).toEqual([]);
});

test('one that is opened again as it was left has nothing gold until it is asked', async ({ page }) => {
  await start(page, {
    paused: true,
    save: { at: 'odd-and-even', plates: { 'odd-and-even': [[2, 0, 1], [3, 0, 2]] } }, // prettier-ignore
  });
  await step(page, 120);
  expect(await gold(page)).toEqual({});
  await expect(line(page)).not.toContainText('gold');
  await hint(page).tap();
  await step(page, 40);
  expect(await gold(page)).toEqual({ '2 0': 1 });
});

test('a wheel put where the hint showed is gold with no more asked, and Hint goes on to the next', async ({ page }) => {
  await start(page, { paused: true });
  await clean(page, 'odd-and-even');
  const touch = await fingers(page);
  const { part } = await hinted(page);
  await dragged(page, touch, part);
  await step(page, 240);
  expect(Object.values(await gold(page))).toEqual([STEADY]);
  expect(await hinted(page)).toMatchObject({ do: 'add' });
});

test('a plate with nothing right says so, and one with less motion asked for is told at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await start(page, { paused: true });
  await clean(page, 'odd-and-even');
  await page.evaluate(() => {
    const g = window.game!;
    g.place({ hole: 3, tier: 0, size: 2 });
    g.ask();
    g.step(1);
  });
  expect(await gold(page)).toEqual({});
  await expect(line(page)).toHaveText('None is right yet. Hint again for more');
  await page.evaluate(() => {
    const g = window.game!;
    g.place({ hole: 2, tier: 0, size: 1 });
    g.ask();
    g.step(1);
  });
  expect(await gold(page)).toEqual({ '2 0': STEADY });
  await expect(line(page)).toHaveText('The gold one is right. Hint again for more');
});
