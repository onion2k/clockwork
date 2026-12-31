/**
 * The page round the plate, as someone who has never seen the game meets it:
 * the buttons, the list of levels, the line of words and the keys, on a
 * phone's screen with real touches and on a desktop's. The game is paused and
 * stepped, so that what waits on its time, Next and a line's going, is exact.
 */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { CHAPTERS, LEVELS, PARTS } from '../src/levels';
import type { Part } from '../src/train';
import { dragged, fingers, hinted, offer, ready, start, watch, type At } from './game';

// each has a page of its own, so they are gone through as many at a time as there are workers
test.describe.configure({ mode: 'parallel' });

const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true };

const state = (page: Page) => page.evaluate(() => window.game!.state());
const step = (page: Page, frames: number) => page.evaluate((n) => window.game!.step(n), frames);
const line = (page: Page) => page.locator('#line');
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const next = (page: Page) => page.locator('#next');
const list = (page: Page) => page.locator('#levels');
/** The levels in it, which the days over them are not among. */
const inChapters = (page: Page) => page.locator('#chapters');
/** By all of its name, for one level’s may be in another’s. */
const row = (page: Page, name: string) =>
  inChapters(page)
    .locator('li button')
    .filter({ has: page.getByText(name, { exact: true }) });
/** A chapter's heading in the list, and those of them that are open. */
const chapter = (page: Page, name: string) => list(page).locator('summary', { hasText: name });
const opened = (page: Page) => list(page).locator('details[open] summary .name:visible');
/** One of the two parts of the game, at the head of the list, and the part that is shown. */
const part = (page: Page, name: string) => list(page).locator('#parts button', { hasText: name });
const shown = (page: Page) => list(page).locator('#parts button[aria-pressed="true"] .name');
/** That part shown and that chapter of it open, whatever was. */
const turnTo = async (page: Page, of: string, name: string) => {
  await part(page, of).click();
  if (!(await opened(page).allTextContents()).includes(name)) await chapter(page, name).click();
  await expect(opened(page)).toHaveText([name]);
};
const sound = async (page: Page) => expect(await page.evaluate(() => window.game!.invariants())).toEqual([]);

/** A level opened with these wheels on and no others. */
const set = (page: Page, id: string, plate: Part[]) =>
  page.evaluate(
    ([level, parts]) => {
      const g = window.game!;
      g.open(level);
      g.restart();
      for (const part of parts) if (g.place(part)) throw new Error(`${level}: ${JSON.stringify(part)} will not go`);
      g.step(1);
    },
    [id, plate] as const,
  );
const answers = JSON.parse(readFileSync('src/answers.json', 'utf8')) as Record<string, object[][]>;
/** The fewest wheels a level has been solved with, which is what a save has of it. */
const best = (id: string) => Math.min(...answers[id].map((a) => a.filter((p) => 'size' in p).length));
const wheel = (hole: number, tier: 0 | 1, size: 1 | 2 | 3 | 4): Part => ({ hole, tier, size });

test.describe('on a phone', () => {
  test.use(PHONE);

  // a chapter at a time, which can then be played side by side, each from where the one before it leaves off
  for (const { name, levels } of CHAPTERS)
    test(`every level of “${name}” is solved by pressing Hint and doing what it shows, going on by Next`, async ({
      page,
    }) => {
      test.setTimeout(180_000);
      const problems = watch(page);
      const before = LEVELS.slice(0, LEVELS.indexOf(levels[0]));
      await start(page, {
        paused: true,
        save: { at: levels[0].id, solved: Object.fromEntries(before.map(({ id }) => [id, best(id)])) },
      });
      const touch = await fingers(page);
      for (const level of levels) {
        expect((await state(page)).level).toBe(level.id);
        await expect(page.locator('h1')).toContainText(level.name);
        await expect(next(page)).toBeHidden();
        for (let n = 0; !(await state(page)).solved; n++) {
          expect(n, `${level.id}: still not solved`).toBeLessThan(12);
          const { do: what, part } = await hinted(page);
          // the last there is to do, where two take turns, may be to turn one of them
          if (what === 'turn') {
            expect(level.steps, level.id).toBe(2);
            await expect(line(page)).toHaveText('Both go at once: tap a ticking wheel to turn it');
            await touch.tap((await page.evaluate((hole) => window.game!.where(hole), (part as Part).hole))!);
            await sound(page);
            expect((await state(page)).solved, level.id).toBe(true);
            continue;
          }
          expect(what, level.id).toBe('add');

          const chain = 'from' in part;
          const loop = level.crossed ? 'belt' : 'chain';
          await expect(line(page)).toHaveText(chain ? `The ${loop} goes round these` : 'This one goes here');
          expect(await dragged(page, touch, part), `${level.id}: it went where the hint showed`).toContainEqual(
            expect.objectContaining({ ...part }),
          );
          await sound(page);
        }
        await expect(line(page)).toHaveText(level.tray.kind === 'budget' ? 'Solved, under par' : 'Solved');
        await expect(button(page, 'Hint')).toBeDisabled();
        await step(page, 60);
        await expect(next(page)).toBeHidden();
        await step(page, 15);
        await expect(next(page)).toBeVisible();
        await next(page).tap();
        if (level !== LEVELS.at(-1)) await expect(list(page)).toBeHidden();
      }
      if (levels !== CHAPTERS.at(-1)!.levels) {
        expect((await state(page)).level, 'Next goes on into the next chapter').toBe(
          LEVELS[before.length + levels.length].id,
        );
        return;
      }
      // from the last of all, Next is the list
      await expect(list(page)).toBeVisible();
      await expect(inChapters(page).locator('li button')).toHaveCount(LEVELS.length);
      await expect(inChapters(page).locator('li .mark.on:not(.par)')).toHaveCount(LEVELS.length);
      const budgets = LEVELS.filter((l) => l.tray.kind === 'budget').length;
      await expect(inChapters(page).locator('li .mark.par')).toHaveCount(budgets);
      await expect(inChapters(page).locator('li .mark.par.on')).toHaveCount(budgets);
      await expect(inChapters(page).locator('summary .of')).toHaveText(
        CHAPTERS.map(({ levels }) => `${levels.length} of ${levels.length}`),
      );
      await expect(opened(page)).toHaveText([CHAPTERS.at(-1)!.name]);
      expect(problems).toEqual([]);
    });

  test('the line says what is wrong with each dial, that it is locked, and why a wheel would not go', async ({
    page,
  }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    await set(page, 'double-time', []);
    // of one that stands still, how it should go
    await expect(line(page)).toHaveText('Dial: the same way, twice as fast');
    // where there is a rig, it is said of its blue wheel
    await set(page, 'left-out-in-the-rain', []);
    await expect(line(page)).toHaveText('Blue wheel: the other way, twice as fast');
    await set(page, 'piggyback', [wheel(2, 0, 2)]);
    await expect(line(page)).toHaveText('Blue wheel: the same way, a quarter as fast');
    await set(page, 'odd-and-even', [wheel(3, 0, 2)]);
    await expect(line(page)).toHaveText('Blue wheel: backwards');
    await set(page, 'which-on-which', [wheel(2, 0, 2), wheel(2, 1, 1)]);
    await expect(line(page)).toHaveText('Too slow');
    await set(page, 'half-and-whole', [wheel(4, 0, 2), wheel(5, 0, 1), wheel(5, 1, 2), wheel(7, 0, 1)]);
    await expect(line(page)).toHaveText('Upper dial: still, lower dial: too fast');
    await set(page, 'odd-and-even', [wheel(2, 0, 1), wheel(4, 0, 1), wheel(3, 0, 2)]);
    await expect(line(page)).toHaveText('Locked');

    await set(page, 'the-gap', []);
    const touch = await fingers(page);
    const cell = (await page.evaluate(() => window.game!.inTray(2)))!;
    await touch.tap(cell);
    await touch.tap((await page.evaluate(() => window.game!.where(0)))!);
    await step(page, 1);
    await expect(line(page)).toHaveText('Nothing goes on the spring');
    await step(page, 148);
    await expect(line(page)).toHaveText('Nothing goes on the spring');
    await step(page, 2);
    await expect(line(page)).toHaveText('Drag the wheel into the hole');
    // the size is armed still, and the next press ends it sooner
    await touch.tap((await page.evaluate(() => window.game!.where(0)))!);
    await expect(line(page)).toHaveText('Nothing goes on the spring');
    await touch.tap((await page.evaluate(() => window.game!.where(1)))!);
    await expect(line(page)).toHaveText('Nothing goes on the blue wheel');
    await touch.tap({ x: 5, y: 400 });
    await step(page, 1);
    await expect(line(page)).toHaveText('Drag the wheel into the hole');
    await touch.tap((await page.evaluate(() => window.game!.where(1)))!);
    await expect(line(page)).toHaveText('That wheel stays where it is');
    expect(problems).toEqual([]);
  });

  test('a level is chosen from the list, which the cross and Escape close, and a reload keeps it', async ({ page }) => {
    const problems = watch(page);
    await start(page);
    await button(page, 'Levels').tap();
    await expect(list(page)).toBeVisible();
    await expect(row(page, 'The gap')).toBeFocused();
    await expect(row(page, 'The gap')).toHaveAttribute('aria-current', 'true');
    await button(page, 'Close').tap();
    await expect(list(page)).toBeHidden();
    await button(page, 'Levels').tap();
    await page.keyboard.press('Escape');
    await expect(list(page)).toBeHidden();
    expect((await state(page)).level).toBe('the-gap');
    await button(page, 'Levels').tap();
    await row(page, 'Up and over').tap();
    await expect(list(page)).toBeHidden();
    expect((await state(page)).level).toBe('up-and-over');
    await expect(page.locator('h1')).toHaveText('IVUp and over');
    await page.reload();
    await ready(page);
    await expect(page.locator('h1')).toHaveText('IVUp and over');
    await button(page, 'Levels').tap();
    await expect(row(page, 'Up and over')).toBeFocused();
    expect(problems).toEqual([]);
  });

  test('the list is in three parts: the one being played is shown, each numbered from one, and all three can be pressed', async ({
    page,
  }) => {
    const problems = watch(page);
    const [toys, drawings, stopping] = PARTS.map(({ chapters }) => chapters.flatMap(({ levels }) => levels));
    const first = toys.slice(0, PARTS[0].chapters[0].levels.length);
    await start(page, { save: { at: 'the-gap', solved: Object.fromEntries(first.map(({ id }) => [id, best(id)])) } });
    await button(page, 'Levels').tap();
    await expect(shown(page)).toHaveText('Toys');
    await expect(list(page).locator('#parts .of')).toHaveText([
      `${first.length} of ${toys.length}`,
      `0 of ${drawings.length}`,
      `0 of ${stopping.length}`,
    ]);
    await expect(opened(page)).toHaveText(['Wheels']);
    // side by side, each large enough for a finger, with its name all in it
    const boxes = await list(page)
      .locator('#parts button')
      .evaluateAll((all) =>
        all.map((b) => {
          const { top, width, height } = b.getBoundingClientRect(),
            name = b.querySelector('.name')!.getBoundingClientRect().width;
          return { top, width, height, spare: width - name };
        }),
      );
    for (const { top, width, height, spare } of boxes) {
      expect(top).toBe(boxes[0].top);
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
      expect(height).toBeLessThan(80);
      expect(spare).toBeGreaterThanOrEqual(6);
    }
    // another is gone over to and come back from, and neither forgets which chapter was open
    await part(page, 'Drawings').tap();
    await expect(shown(page)).toHaveText('Drawings');
    await expect(opened(page)).toHaveText(['First drawings']);
    await expect(row(page, 'The gap')).toBeHidden();
    await expect(row(page, 'First flower')).toHaveText('IFirst flower');
    await part(page, 'Toys').tap();
    await expect(opened(page)).toHaveText(['Wheels']);
    await expect(row(page, 'The gap')).toBeVisible();
    await part(page, 'Drawings').tap();
    await row(page, 'Widdershins').tap();
    await expect(list(page)).toBeHidden();
    await expect(page.locator('h1')).toHaveText('IIWiddershins');
    // from there it is the drawings that are shown, and the toys are open where there is something left to do
    await button(page, 'Levels').tap();
    await expect(shown(page)).toHaveText('Drawings');
    await expect(row(page, 'Widdershins')).toBeFocused();
    await part(page, 'Toys').tap();
    await expect(opened(page)).toHaveText(['The chain']);
    await part(page, 'Stop and start').tap();
    await expect(opened(page)).toHaveText(['The early shift']);
    await expect(row(page, 'Curtain up')).toHaveText('ICurtain up');
    expect(problems).toEqual([]);
  });

  test('the list has a chapter open at a time, the one that is being played first, and any level in any of them', async ({
    page,
  }) => {
    const problems = watch(page);
    await start(page, { save: { at: 'linked', solved: { linked: 0, 'two-for-one': 3, 'the-gap': 1 } } });
    await button(page, 'Levels').tap();
    await expect(opened(page)).toHaveText(['The chain']);
    await expect(chapter(page, 'The chain').locator('.of')).toHaveText(`2 of ${CHAPTERS[1].levels.length}`);
    await expect(chapter(page, 'Wheels').locator('.of')).toHaveText(`1 of ${CHAPTERS[0].levels.length}`);
    await expect(row(page, 'The gap')).toBeHidden();
    for (const { name: of, chapters } of PARTS)
      for (const { name, levels } of chapters) {
        await turnTo(page, of, name);
        await expect(inChapters(page).locator('li button:visible')).toHaveCount(levels.length);
        await expect(inChapters(page).locator('li button:visible').first()).toContainText(levels[0].name);
      }
    await part(page, 'Toys').tap();
    // by the keyboard as well, and a second press shuts it
    await chapter(page, 'Wheels').focus();
    await page.keyboard.press('Enter');
    await expect(opened(page)).toHaveText(['Wheels']);
    await page.keyboard.press('Enter');
    await expect(opened(page)).toHaveCount(0);
    await page.keyboard.press('Enter');
    await row(page, 'Odd and even').tap();
    await expect(list(page)).toBeHidden();
    expect((await state(page)).level).toBe('odd-and-even');
    expect(problems).toEqual([]);
  });

  test('a level opened already solved offers Next at once, and takes it back when unsolved', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true, save: { at: 'the-gap', plates: { 'the-gap': [[2, 0, 2]] } } });
    await expect(next(page)).toBeVisible();
    await button(page, 'Undo').isDisabled();
    await button(page, 'Clear the plate').tap();
    await expect(next(page)).toBeHidden();
    expect(problems).toEqual([]);
  });

  test('undo and clear do what they say, and are dead when there is nothing to do', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    await expect(button(page, 'Undo')).toBeDisabled();
    await expect(button(page, 'Clear the plate')).toBeDisabled();
    await set(page, 'piggyback', [wheel(2, 0, 2)]);
    await expect(button(page, 'Clear the plate')).toBeEnabled();
    await button(page, 'Clear the plate').tap();
    expect((await state(page)).placed).toEqual([]);
    await expect(button(page, 'Clear the plate')).toBeDisabled();
    await button(page, 'Undo').tap();
    expect((await state(page)).placed).toEqual([wheel(2, 0, 2)]);
    await sound(page);
    expect(problems).toEqual([]);
  });

  test('a chain that is alone on the plate can be cleared', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    await page.evaluate(() => {
      const g = window.game!;
      g.open('linked');
      g.place(g.answers()[0].find((piece) => 'from' in piece)!);
      g.step(1);
    });
    expect((await state(page)).chain).not.toBe(null);
    expect((await state(page)).placed).toEqual([]);
    await button(page, 'Clear the plate').tap();
    expect((await state(page)).chain).toBe(null);
    await expect(button(page, 'Clear the plate')).toBeDisabled();
    await sound(page);
    expect(problems).toEqual([]);
  });

  test('a button pressed in the middle of a drag loses no wheel', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    await set(page, 'piggyback', [wheel(2, 0, 2)]);
    const touch = await fingers(page);
    const from = (await page.evaluate(() => window.game!.where(2)))!;
    const before = await state(page);
    for (const name of ['Undo', 'Clear the plate', 'Hint', 'Levels']) {
      await set(page, 'piggyback', [wheel(2, 0, 2)]);
      await touch.send('touchStart', from);
      await touch.send('touchMove', { x: from.x + 40, y: from.y + 40 });
      expect((await page.evaluate(() => window.game!.hand())).held, name).not.toBe(null);
      // a second finger on the button, and the click it makes, however the browser sends it
      const box = (await button(page, name).boundingBox())!;
      const on: At & { id: number } = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 2 };
      await touch.send('touchStart', { x: from.x + 40, y: from.y + 40 }, on);
      await touch.send('touchEnd');
      await button(page, name).dispatchEvent('click');
      expect((await page.evaluate(() => window.game!.hand())).held, name).toBe(null);
      await sound(page);
      const after = await state(page);
      // the wheel is where the button left it: on the plate, or in the tray after clear or undo
      expect(after.left[1] + after.placed.filter((p) => p.size === 2).length, name).toBe(before.left[1] + 1);
      if (name === 'Levels') await button(page, 'Close').tap();
    }
    expect(problems).toEqual([]);
  });

  test('the mute is kept over a reload', async ({ page }) => {
    const problems = watch(page);
    await start(page);
    await button(page, 'Levels').tap();
    await expect(button(page, 'Sound')).toHaveAttribute('aria-pressed', 'true');
    await button(page, 'Sound').tap();
    await expect(button(page, 'Sound')).toHaveAttribute('aria-pressed', 'false');
    await expect(button(page, 'Sound').locator('.struck')).toBeVisible();
    expect(await page.evaluate(() => window.game!.sound().muted)).toBe(true);
    await page.reload();
    await ready(page);
    await button(page, 'Levels').tap();
    await expect(button(page, 'Sound')).toHaveAttribute('aria-pressed', 'false');
    expect(problems).toEqual([]);
  });
});

const SCREENS = [
  // a phone whose owner has everything on it made larger, which is how the game is played on one of them
  { width: 270, height: 600 },
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 768, height: 1024 },
  { width: 1280, height: 800 },
];

for (const viewport of SCREENS)
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport, hasTouch: true });

    test('nothing is off the screen, under 44 pixels, or over the plate or the tray', async ({ page }, info) => {
      const problems = watch(page);
      await start(page, { paused: true });
      // the longest thing the line says, so that its room is judged by the worst
      const longest = 'Upper dial: backwards, lower dial: backwards';
      for (const level of LEVELS) {
        await page.evaluate((id) => {
          const g = window.game!;
          g.open(id);
          g.restart();
          for (const p of g.answers()[0]) g.place(p);
          const ticking = g.state().placed.filter((p) => p.ticks);
          if (ticking.length === 2 && !g.state().solved) g.face(ticking[0].hole);
          g.step(90);
          // one with an easel is on its way over to that by now, and is looked at with its plate
          if (g.gaze().away) document.querySelector<HTMLButtonElement>('#easel')!.click();
          g.step(60);
        }, level.id);
        await expect(next(page)).toBeVisible();
        await line(page).evaluate((el, text) => (el.textContent = text), longest);
        const found = await page.evaluate(() => {
          const box = (el: Element) => {
            const r = el.getBoundingClientRect();
            return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
          };
          // the words themselves, and not the box they stand in, which is as wide as the page's own part
          const words = (el: Element) => {
            const range = document.createRange();
            range.selectNodeContents(el);
            return box(range as unknown as Element);
          };
          return {
            ...window.game!.extent(),
            both: window.game!.gaze().both,
            buttons: Array.from(document.querySelectorAll('#ui button:not([hidden])'), box),
            title: words(document.querySelector('h1')!),
            // as wide as its words, and as tall as its one line: the font's own box is taller than what is inked
            line: (() => {
              const el = document.querySelector('#line')!;
              const { left, right } = words(el);
              const { top, bottom } = box(el);
              return { left, right, top, bottom };
            })(),
            width: document.documentElement.scrollWidth,
          };
        });
        const where = `${level.id} at ${viewport.width}x${viewport.height}`;
        type Box = typeof found.plate;
        const over = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        const inside = (a: Box) =>
          a.left >= 0 && a.top >= 0 && a.right <= viewport.width && a.bottom <= viewport.height;
        expect(found.width, where).toBeLessThanOrEqual(viewport.width);
        for (const piece of [found.plate, found.tray]) expect(inside(piece), where).toBe(true);
        // an easel is wholly on the screen with the plate, and as clear of the page's own, or it is over at the side of it
        const easel = found.both ? found.easel! : null;
        if (easel) {
          expect(inside(easel), where).toBe(true);
          for (const b of [...found.buttons, found.title])
            expect(over(b, easel), `${where}: a button or the name over the easel`).toBe(false);
        }
        for (const b of found.buttons) {
          expect(inside(b), where).toBe(true);
          expect(Math.min(b.right - b.left, b.bottom - b.top), where).toBeGreaterThanOrEqual(44);
          expect(over(b, found.plate), `${where}: a button over the plate`).toBe(false);
          expect(over(b, found.tray), `${where}: a button over the tray`).toBe(false);
          expect(over(b, found.title), `${where}: a button over the name`).toBe(false);
          expect(over(b, found.line), `${where}: a button over the words`).toBe(false);
        }
        for (const words of [found.title, found.line]) {
          expect(inside(words), where).toBe(true);
          expect(over(words, found.plate), `${where}: words over the plate`).toBe(false);
        }
        expect(found.line.bottom, `${where}: words over the tray`).toBeLessThanOrEqual(found.tray.top + 0.5);
      }
      await info.attach('screen', { body: await page.screenshot(), contentType: 'image/png' });
      // with Install there too, which is the most there is over the list
      await offer(page);
      await button(page, 'Levels').click();
      await expect(button(page, 'Install')).toBeVisible();
      // each chapter in its turn, whatever its levels are called
      for (const [of, name] of PARTS.flatMap((p) => p.chapters.map((c) => [p.name, c.name]))) {
        await turnTo(page, of, name);
        const wrong = await list(page)
          .locator('button:visible, summary:visible')
          .evaluateAll((all) =>
            all
              .filter((el) => {
                const { width, height } = el.getBoundingClientRect();
                return Math.min(width, height) < 44 || el.scrollWidth > el.clientWidth + 1;
              })
              .map((el) => el.textContent),
          );
        expect(wrong, name).toEqual([]);
        expect(await list(page).evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(viewport.width);
      }
      await info.attach('list', { body: await page.screenshot(), contentType: 'image/png' });
      expect(problems).toEqual([]);
    });
  });

test('a new player is told what to do, and the words turn gold when it is done', async ({ page }) => {
  await start(page, { paused: true });
  await expect(line(page)).toHaveText('Drag the wheel into the hole');
  await expect(line(page)).not.toHaveClass(/won/);
  await page.evaluate(() => window.game!.place({ hole: 2, tier: 0, size: 2 }));
  await expect(line(page)).toHaveText('Solved');
  await expect(line(page)).toHaveClass(/won/);
  await button(page, 'Undo').click();
  await expect(line(page)).toHaveText('Drag the wheel into the hole');
  await expect(line(page)).not.toHaveClass(/won/);
});

test('the list opens with the level being played on the screen, however far down it is', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await start(page, { paused: true });
  for (const { id, name } of [LEVELS.at(-1)!, LEVELS[0]]) {
    await set(page, id, []);
    await button(page, 'Levels').click();
    await expect(row(page, name)).toBeInViewport({ ratio: 1 });
    await expect(row(page, name)).toBeFocused();
    // and what closes it and mutes the game with it, over the rows and not under them
    for (const what of ['Close', 'Sound']) {
      await expect(button(page, what)).toBeInViewport({ ratio: 1 });
      const box = (await button(page, what).boundingBox())!;
      const top = await page.evaluate(
        ([x, y]) => document.elementFromPoint(x, y)?.closest('button')?.getAttribute('aria-label'),
        [box.x + box.width / 2, box.y + box.height / 2],
      );
      expect(top, `${what}, with ${name} played`).toBe(what);
    }
    const under = (await button(page, 'Close').boundingBox())!;
    expect((await row(page, name).boundingBox())!.y, name).toBeGreaterThanOrEqual(under.y + under.height);
    await button(page, 'Close').click();
  }
});

test('the keys undo, ask for a hint, mute and put back, and only m works with the list open', async ({ page }) => {
  const problems = watch(page);
  await start(page, { paused: true });
  await set(page, 'piggyback', [wheel(2, 0, 2)]);
  // what is right of the wheel that is on, and then the next step
  await page.keyboard.press('h');
  expect((await state(page)).shown).toBe(null);
  await sound(page);
  await expect(line(page)).toContainText('Hint again for more');
  await page.keyboard.press('h');
  expect((await state(page)).shown).not.toBe(null);
  await page.keyboard.press('Control+z');
  expect((await state(page)).placed).toEqual([]);
  await page.evaluate(() => window.game!.place({ hole: 2, tier: 0, size: 2 }));
  await page.keyboard.press('Meta+z');
  expect((await state(page)).placed).toEqual([]);
  await page.evaluate(() => window.game!.place({ hole: 2, tier: 0, size: 2 }));

  // Escape puts back what is being dragged
  const at = (await page.evaluate(() => window.game!.where(2)))!;
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.mouse.move(at.x + 80, at.y + 80, { steps: 4 });
  expect((await page.evaluate(() => window.game!.hand())).held).not.toBe(null);
  await page.keyboard.press('Escape');
  expect((await page.evaluate(() => window.game!.hand())).held).toBe(null);
  expect((await state(page)).placed).toEqual([wheel(2, 0, 2)]);
  await page.mouse.up();
  await sound(page);

  // every button from the keyboard, with the focus seen
  await button(page, 'Levels').focus();
  await page.keyboard.press('Enter');
  await expect(list(page)).toBeVisible();
  await page.keyboard.press('h');
  await page.keyboard.press('Control+z');
  expect((await state(page)).placed).toEqual([wheel(2, 0, 2)]);
  expect((await state(page)).shown).toBe(null);
  await page.keyboard.press('m');
  expect(await page.evaluate(() => window.game!.sound().muted)).toBe(true);
  await page.keyboard.press('Shift+Tab');
  expect(await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle)).toBe('solid');
  await row(page, 'Odd and even').focus();
  await page.keyboard.press('Enter');
  await expect(list(page)).toBeHidden();
  expect((await state(page)).level).toBe('odd-and-even');
  await button(page, 'Hint').focus();
  await page.keyboard.press('Space');
  expect((await state(page)).shown).not.toBe(null);
  expect(problems).toEqual([]);
});

test('there is no page at all where there is no WebGPU', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined }));
  await page.goto('/');
  await expect(page.locator('#bootMsg')).toHaveText('This game needs WebGPU, which this browser does not have.');
  await expect(page.locator('#ui')).toBeHidden();
  await expect(list(page)).toBeHidden();
  for (const b of await page.locator('button').all()) await expect(b).toBeHidden();
});
