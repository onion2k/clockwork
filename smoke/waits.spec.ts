/**
 * The days whose spring waits, which are the Sundays' (`plans/waits.md`): everything stands until _Let go_ is pressed, a
 * wrong way stops by itself and a right one goes on, played by a finger on the narrowest phone.
 */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { ways } from '../scripts/ways';
import { readDays, type DaysFile } from '../src/days';
import { dragged, fingers, hinted, start, watch } from './game';

const STORE = readDays(JSON.parse(readFileSync('src/days/days.json', 'utf8')) as DaysFile);
/** The first four Sundays: all of them are among the days shown on the last. */
const SUNDAYS = STORE.filter(({ level }) => level.waits)
  .slice(0, 4)
  .map(({ level }) => level);
const [first] = SUNDAYS,
  LAST = 27;

/** The game on the last of the four Sundays, with one of them open. */
async function sunday(page: Page, id = first.id) {
  await start(page, { paused: true });
  await page.evaluate(
    ([day, level]) => {
      window.game!.day(day);
      window.game!.open(level);
    },
    [LAST, id] as const,
  );
}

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

test('is every Sunday’s', () => {
  expect(SUNDAYS.map(({ id }) => id)).toEqual(['day-7', 'day-14', 'day-21', 'day-28']);
});

test('is nothing of a level that does not wait, and a day that waits is kept in the game’s own save', async ({
  page,
}) => {
  await start(page, { paused: true });
  await step(page, 1);
  await expect(button(page)).toHaveCount(0);
  expect((await state(page)).waiting).toBe(false);

  await sunday(page);
  await page.evaluate(() => {
    const g = window.game!;
    for (const piece of g.answers(g.state().level)[0]) g.place(piece);
    g.run();
    g.save();
    g.step(1);
  });
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual(['clockwork-save-v1']);
  const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('clockwork-save-v1')!) as object);
  expect(kept).toMatchObject({ at: first.id, solved: { [first.id]: expect.any(Number) } });
});

test.describe('on the narrowest phone', () => {
  test.use({ viewport: { width: 270, height: 600 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });

  for (const level of SUNDAYS)
    test(`${level.id}: a wrong go is said and stops by itself, and a right one solves it, by touch`, async ({
      page,
    }) => {
      const problems = watch(page);
      await sunday(page, level.id);
      const touch = await fingers(page);
      await step(page, 1);
      await expect(line(page)).toHaveText('Turn the blue wheel the way its arrow points');
      await expect(button(page)).toBeDisabled();

      // a wheel dragged over a hole goes to the tier where it meets the most, so a way is tried until one lands as it is
      let put = false;
      for (const { on, right } of ways(level).sort((a, b) => a.on.length - b.on.length)) {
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
      const pieces = await page.evaluate(() => window.game!.answers(window.game!.state().level)[0].length);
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
      await expect(line(page)).toHaveText(level.id === 'day-28' ? 'Solved. Another tomorrow' : 'Solved');
      await expect(button(page)).toBeHidden();
      await expect(page.locator('#next')).toBeVisible();
      expect((await state(page)).solved).toBe(true);
      expect(await broken(page)).toEqual([]);
      expect(problems).toEqual([]);
    });

  test('is let go from the keyboard', async ({ page }) => {
    await sunday(page);
    await page.evaluate(() => {
      for (const piece of window.game!.answers(window.game!.state().level)[0]) window.game!.place(piece);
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
      await sunday(page);
      for (const placed of [false, true]) {
        if (placed)
          await page.evaluate(() => window.game!.place(window.game!.answers(window.game!.state().level)[0][0]));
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
