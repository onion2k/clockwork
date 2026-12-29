/**
 * The trial (`?trial`): levels that are not the game's, in the game's own page, with a save of their own, four buttons that say
 * how a level felt, and the tally of it all, which is sent only by a press.
 */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { dragged, fingers, hinted, ready, start, watch } from './game';

const { steps } = JSON.parse(readFileSync('src/trial/levels.json', 'utf8')) as {
  steps: { name: string; levels: { id: string }[] }[];
};
const IDS = steps.flatMap(({ levels }) => levels.map(({ id }) => id));
const asks = (page: Page) => page.getByRole('group', { name: 'How it felt' });
const ask = (page: Page, name: string) => asks(page).getByRole('button', { name });
const send = (page: Page) => page.locator('#send');

/** A level opened and solved by its own answer, or left with nothing on it. */
const play = (page: Page, id: string, solve = true) =>
  page.evaluate(
    ([level, all]) => {
      const g = window.game!;
      g.open(level);
      g.restart();
      if (all) for (const piece of g.answers()[0]) g.place(piece);
      g.step(90);
      return { solved: g.state().solved, broken: g.invariants() };
    },
    [id, solve] as const,
  );
const saved = (page: Page, key: string) => page.evaluate((k) => localStorage.getItem(k), key);

test('has levels of its own, by their steps, and leaves the game and its save as they were', async ({ page }) => {
  const problems = watch(page);
  await start(page, { paused: true, save: { at: 'odd-and-even', solved: { 'the-gap': 1 } } });
  await page.evaluate(() => {
    window.game!.place(window.game!.answers()[0][0]);
    window.game!.save();
  });
  const before = await saved(page, 'clockwork-save-v1');

  await page.goto('/?paused=1&trial');
  await ready(page);
  expect((await page.evaluate(() => window.game!.levels())).map(({ id }) => id)).toEqual(IDS);
  await expect(page.locator('h1')).toHaveText(`I${steps[0].name}`);
  expect(await play(page, IDS[0])).toEqual({ solved: true, broken: [] });
  await page.getByRole('button', { name: 'Levels' }).click();
  await expect(page.locator('summary .name')).toHaveText(steps.map(({ name }) => name));
  await expect(page.locator('li button')).toHaveCount(IDS.length);
  await expect(page.locator('#parts')).toBeHidden();
  expect(await saved(page, 'clockwork-save-v1'), 'the game’s own save').toBe(before);

  await page.goto('/?paused=1');
  await ready(page);
  expect(await page.evaluate(() => window.game!.state().level)).toBe('odd-and-even');
  expect(await page.evaluate(() => window.game!.state().placed.length)).toBe(1);
  expect(problems).toEqual([]);
});

test('begins at its own first level for one who played the levels tried before these, and counts none of those', async ({
  page,
}) => {
  const problems = watch(page);
  const [last] = (JSON.parse(readFileSync('scripts/trial-second.json', 'utf8')) as { steps: typeof steps }).steps;
  await start(page, { paused: true });
  await page.evaluate(
    ([one, two]) => {
      const went = { time: 20, on: 4, off: 1, clears: 0, undos: 0, hints: 0, solved: true, felt: 'good', again: false };
      localStorage.setItem('clockwork-trial-v1', JSON.stringify({ at: two, solved: { [one]: 3, [two]: 4 } }));
      localStorage.setItem('clockwork-trial-tally-v1', JSON.stringify({ [one]: went, [two]: went }));
    },
    last.levels.map(({ id }) => id),
  );
  await page.goto('/?paused=1&trial');
  await ready(page);
  expect(await page.evaluate(() => [window.game!.state().level, window.game!.state().solved])).toEqual([IDS[0], false]);
  expect((await page.evaluate(() => window.game!.levels())).filter(({ best }) => best !== null)).toEqual([]);
  await play(page, IDS[0]);
  await page.evaluate(() => window.game!.save());
  const kept = JSON.parse((await saved(page, 'clockwork-trial-tally-v1'))!) as object;
  expect(Object.keys(kept)).toEqual([IDS[0]]);
  expect(problems).toEqual([]);
});

test('is not fetched, and is nowhere on the page, but at its own address', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (r) => asked.push(r.url()));
  await start(page, { paused: true });
  await play(page, 'the-gap');
  await expect(page.locator('#felt, #send')).toHaveCount(0);
  expect(asked.filter((url) => /trial|tally/.test(url))).toEqual([]);
});

test('asks how a level felt once it is solved, and has it still when the page is loaded again', async ({ page }) => {
  const problems = watch(page);
  await start(page, { paused: true, trial: true });
  await play(page, IDS[1], false);
  await expect(asks(page)).toBeHidden();
  expect((await play(page, IDS[1])).solved).toBe(true);
  await expect(asks(page)).toBeVisible();
  await expect(asks(page).getByRole('button')).toHaveText(['Too easy', 'Good', 'Too hard', 'Seen it before']);
  const pressed = asks(page).locator('[aria-pressed="true"]');
  await expect(pressed).toHaveCount(0);
  await ask(page, 'Too easy').click();
  await ask(page, 'Too hard').click();
  await ask(page, 'Seen it before').click();
  // the page is stepped by hand, and is told at the next frame
  await page.evaluate(() => window.game!.step(1));
  await expect(pressed).toHaveText(['Too hard', 'Seen it before']);

  await page.reload();
  await ready(page);
  await page.evaluate(() => window.game!.step(1));
  await expect(pressed).toHaveText(['Too hard', 'Seen it before']);
  // and another level is asked about by itself
  await play(page, IDS[2]);
  await expect(asks(page)).toBeVisible();
  await expect(pressed).toHaveCount(0);
  expect(problems).toEqual([]);
});

/** What the page counts of a level played by its own buttons, in the words it is sent in. */
const PLAYED = [
  `Clockwork trial: 1 of ${IDS.length} levels opened, 1 solved`,
  expect.stringMatching(
    new RegExp(`^1 ${IDS[0]} solved \\d+s on \\d+ off 0 clears 1 undos 1 hints 1 stuck 0 gold 0 good$`),
  ),
];
const played = async (page: Page) => {
  await page.evaluate(() => window.game!.place(window.game!.answers()[0][0]));
  await page.getByRole('button', { name: 'Undo' }).click();
  await page.evaluate(() => {
    window.game!.place(window.game!.answers()[0][0]);
    window.game!.step(1);
  });
  await page.getByRole('button', { name: 'Clear the plate' }).click();
  await page.getByRole('button', { name: 'Hint' }).click();
  await page.evaluate(() => {
    const g = window.game!;
    for (const piece of g.answers()[0]) g.place(piece);
    g.step(90);
  });
  await ask(page, 'Good').click();
  await page.getByRole('button', { name: 'Levels' }).click();
};

test('sends the tally by copying it, where there is no sheet to share it by', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await start(page, { paused: true, trial: true });
  await played(page);
  await send(page).click();
  await expect(send(page)).toHaveText('Copied: paste it to Claude');
  expect((await page.evaluate(() => navigator.clipboard.readText())).split('\n')).toEqual(PLAYED);
});

test('shows the tally to be copied by hand, where the browser will not copy it', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined });
  });
  await start(page, { paused: true, trial: true });
  await played(page);
  await send(page).click();
  expect((await page.locator('#sent').inputValue()).split('\n')).toEqual(PLAYED);
  await send(page).click();
  await expect(page.locator('#sent')).toHaveCount(1);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });

  test('sends the tally by the phone’s own sheet, and does nothing more where that is closed', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as Window & { shared?: string[] };
      w.shared = [];
      navigator.share = ({ text }: ShareData = {}) => {
        w.shared!.push(text!);
        return w.shared!.length > 1 ? Promise.reject(new DOMException('closed', 'AbortError')) : Promise.resolve();
      };
    });
    const shared = () => page.evaluate(() => (window as Window & { shared?: string[] }).shared!);
    await start(page, { paused: true, trial: true });
    await played(page);
    await send(page).tap();
    expect((await shared())[0].split('\n')).toEqual(PLAYED);
    await send(page).tap();
    expect(await shared()).toHaveLength(2);
    await expect(send(page)).toHaveText('Send how it went');
    await expect(page.locator('#sent')).toHaveCount(0);
  });
});

test.describe('on the narrowest phone', () => {
  test.use({ viewport: { width: 270, height: 600 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });

  // in halves of a step, which can be played side by side
  for (const { name, levels } of steps)
    for (const half of [0, 1])
      test(`every level of ${name} is solved by a finger that does what the hints show, ${half ? 'the last' : 'the first'} half`, async ({
        page,
      }) => {
        test.setTimeout(180_000);
        const problems = watch(page);
        await start(page, { paused: true, trial: true });
        const touch = await fingers(page);
        const middle = Math.ceil(levels.length / 2);
        for (const { id } of half ? levels.slice(middle) : levels.slice(0, middle)) {
          expect(await play(page, id, false), id).toEqual({ solved: false, broken: [] });
          for (let n = 0; !(await page.evaluate(() => window.game!.state().solved)); n++) {
            expect(n, `${id}: still not solved`).toBeLessThan(12);
            const { do: what, part } = await hinted(page);
            expect(what, id).toBe('add');
            expect(await dragged(page, touch, part), `${id}: it went where the hint showed`).toContainEqual(part);
            expect(await page.evaluate(() => window.game!.invariants()), id).toEqual([]);
          }
          await page.evaluate(() => window.game!.step(90));
          await ask(page, 'Good').tap();
        }
        expect(problems).toEqual([]);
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

    test('what it asks with is large enough to press, on the screen, and over nothing', async ({ page }) => {
      await start(page, { paused: true, trial: true });
      await play(page, IDS[1]);
      const boxes = await page.locator('#ui button:visible').evaluateAll((all) =>
        all.map((b) => {
          const { left, top, right, bottom } = b.getBoundingClientRect();
          return {
            says: b.textContent.trim() || b.getAttribute('aria-label')!,
            left,
            top,
            right,
            bottom,
            wide: b.scrollWidth - b.clientWidth,
          };
        }),
      );
      expect(boxes.length).toBeGreaterThanOrEqual(8);
      // on a tall screen they lie on the tray, which is done with, and never on the plate
      const { plate } = await page.evaluate(() => window.game!.extent());
      for (const [i, a] of boxes.entries()) {
        expect([a.right - a.left >= 44, a.bottom - a.top >= 44], a.says).toEqual([true, true]);
        expect([a.left >= 0, a.top >= 0, a.right <= width, a.bottom <= height], a.says).toEqual([
          true,
          true,
          true,
          true,
        ]);
        expect(a.wide, `${a.says}: its words fit`).toBeLessThanOrEqual(0);
        for (const b of [...boxes.slice(i + 1), { ...plate, says: 'the plate' }])
          expect(
            a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top,
            `${a.says} over ${b.says}`,
          ).toBe(true);
      }
    });
  });
