/**
 * The game played through in a real browser: the first level solved, then the
 * one that locks, into its lock, out of it and solved. Played through the
 * test API with the game paused and stepped a frame at a time, so it is the
 * same every run and waits on no clock — but everything that follows, the
 * rules, the motion, the scene, is the game's own.
 *
 * A feature that a player can reach gets a stage here, and after every
 * stage the game's invariants are checked.
 */
import { expect, test, type Page } from '@playwright/test';
import type { FetchPlan } from '../src/level';
import { LEVELS } from '../src/levels';
import type { Save } from '../src/progress';
import type { Piece } from '../src/train';
import { fingers, start, watch } from './game';

/** Play `frames` frames, and check nothing that must hold has broken. */
async function play(page: Page, frames: number, stage: string) {
  const broken = await page.evaluate((n) => {
    window.game!.step(n);
    return window.game!.invariants();
  }, frames);
  expect(broken, `invariants after ${stage}`).toEqual([]);
}

// each has a page of its own, so they are gone through as many at a time as there are workers
test.describe.configure({ mode: 'parallel' });

const place = (page: Page, part: Piece) => page.evaluate((p) => window.game!.place(p), part);
const state = (page: Page) => page.evaluate(() => window.game!.state());
/** What the machine round the puzzle says of how the plate stands. */
const machine = (page: Page) => page.evaluate(() => window.game!.machine());
/** What the level's rig is doing, and whether it is lit. */
const rig = (page: Page) => page.evaluate(() => window.game!.rig());
const events = (page: Page) => page.evaluate(() => window.game!.events());

test('the first level solved, another locked, freed and solved, and one with a chain', async ({ page }, info) => {
  const problems = watch(page);
  await start(page, { paused: true });
  expect((await state(page)).level).toBe('the-gap');
  await play(page, 60, 'starting');
  const resting = await machine(page);
  expect([resting.lever, resting.light]).toEqual([0, 0]);
  // the spring has its half of the level's rig going already: the cakes come, and the hands stand between two of them
  const bare = await rig(page);
  expect([bare.kind, bare.lamps, bare.cakes!.hands, bare.cakes!.topped]).toEqual(['cakes', 0, 0.5, 0]);
  expect(bare.cakes!.gone).toBeGreaterThan(0);

  for (const part of (await page.evaluate(() => window.game!.answers()))[0]) expect(await place(page, part)).toBe(null);
  await play(page, 90, 'solving the first');
  expect((await state(page)).solved).toBe(true);
  expect((await state(page)).readings).toEqual(['right']);
  // the machine has woken: its lever over, its gems lit, more in its tank, and the steam let out as it came right
  const awake = await machine(page);
  expect(Math.min(awake.lever, awake.light)).toBeGreaterThan(0.9);
  expect(awake.liquid).toBeGreaterThan(resting.liquid + 0.3);
  expect(awake.needle).toBeGreaterThan(resting.needle + 0.3);
  expect(awake.vented).toBeLessThan(2);
  // and its last wheel has set the hands going, each to a cake; it is lit when the light has come to it, and then heard
  await play(page, 10, 'the light come to the rig');
  expect((await rig(page)).lamps).toBe(1);
  await play(page, 400, 'a cherry on each cake');
  const { cakes } = await rig(page);
  expect(cakes!.topped).toBeGreaterThan(1);
  expect(cakes!.hands).toBeGreaterThan(1.5);
  const said = await events(page);
  expect(said).toContain('solved the-gap 1 best');
  expect(said).toContain('sound rig');
  expect((await page.evaluate(() => window.game!.levels()))[0].best).toBe(1);

  await page.evaluate(() => window.game!.open('odd-and-even'));
  await play(page, 30, 'opening one that can lock');
  // two ways to the dial that do not agree
  for (const [hole, size] of [
    [2, 1],
    [4, 1],
    [3, 2],
  ] as const)
    expect(await place(page, { hole, tier: 0, size })).toBe(null);
  await play(page, 90, 'locking');
  const jammed = await state(page);
  expect(jammed.locked).toBe(true);
  expect(jammed.readings).toEqual(['locked']);
  expect((await machine(page)).needle).toBeGreaterThan(0.84);
  await play(page, 60, 'standing locked');
  expect((await state(page)).spring).toBe(jammed.spring);

  expect(await page.evaluate(() => window.game!.undo())).toBe(true);
  await play(page, 30, 'freeing');
  expect((await state(page)).locked).toBe(false);
  await page.evaluate(() => window.game!.restart());
  for (const part of (await page.evaluate(() => window.game!.answers()))[0]) expect(await place(page, part)).toBe(null);
  await play(page, 90, 'solving the locked one');
  expect((await state(page)).solved).toBe(true);
  const told = await events(page);
  for (const what of ['opened odd-and-even', 'locked', 'freed', 'solved odd-and-even 2 best', 'sound solve'])
    expect(told).toContain(what);

  // the chain: put on, turning, off with a wheel it is on, back by one undo, and in the save
  await page.evaluate(() => window.game!.open('set-in-its-ways'));
  await play(page, 30, 'opening a level with a chain');
  for (const part of (await page.evaluate(() => window.game!.answers()))[0]) expect(await place(page, part)).toBe(null);
  await play(page, 90, 'solving with a chain');
  expect((await state(page)).solved).toBe(true);
  expect(await events(page)).toContain('solved set-in-its-ways 2 best');
  await page.evaluate(() => window.game!.lift(2, 1));
  await play(page, 30, 'the chain off with its wheel');
  expect((await state(page)).chain).toBe(null);
  await page.evaluate(() => window.game!.undo());
  await play(page, 30, 'the chain back');
  expect((await state(page)).chain).toEqual({ tier: 1, from: 1, to: 2 });
  const saved = JSON.parse(await page.evaluate(() => window.game!.save())) as Save;
  expect(saved.plates['set-in-its-ways']).toContainEqual(['chain', 1, 1, 2]);
  await info.attach('solved', { body: await page.screenshot(), contentType: 'image/png' });
  expect(problems).toEqual([]);
});

test.describe('by touch', () => {
  test.use({ viewport: { width: 270, height: 600 }, hasTouch: true, isMobile: true });

  test('any wheels at all, solved the long way and then a clever one; and one with a wheel missing, solved without it', async ({
    page,
  }) => {
    const problems = watch(page),
      line = page.locator('#line');
    await start(page, { paused: true });
    await page.evaluate(() => window.game!.open('take-your-pick'));
    await play(page, 90, 'opening one that takes any wheels');
    const ways = await page.evaluate(() => window.game!.answers());
    expect(ways.length).toBeGreaterThanOrEqual(10);
    // the longest is solved, and is told that there is better; nobody is held there by it
    for (const [way, says] of [
      [ways.at(-1)!, 'Solved, but fewer would do it'],
      [ways[0], 'Solved, under par'],
    ] as const) {
      await page.evaluate(() => window.game!.restart());
      for (const part of way) expect(await place(page, part)).toBe(null);
      await play(page, 90, says);
      expect((await state(page)).solved).toBe(true);
      await expect(line).toHaveText(says);
      await expect(page.getByRole('button', { name: 'Next', exact: true })).toBeVisible();
    }

    await page.evaluate(() => window.game!.open('short-of-one'));
    await play(page, 90, 'opening one with a wheel missing');
    await expect(line).toHaveText('One wheel is missing. Find another way');
    const touch = await fingers(page);
    await touch.tap((await page.evaluate(() => window.game!.inTray('lost')))!);
    await play(page, 2, 'pressing the empty place');
    await expect(line).toHaveText('That wheel is missing');
    expect((await state(page)).placed).toEqual([]);
    for (const part of (await page.evaluate(() => window.game!.answers()))[0])
      expect(await place(page, part)).toBe(null);
    await play(page, 90, 'solving it without that wheel');
    await expect(line).toHaveText('Solved');
    expect(await events(page)).toContain('solved short-of-one 3 best');
    expect(problems).toEqual([]);
  });
});

test('every level’s toy set going by its dials, lit and heard, and dark again with a wheel off', async ({ page }) => {
  const problems = watch(page);
  await start(page, { paused: true });
  const levels = LEVELS.filter((l) => l.toy).map((l) => l.id);
  expect(levels.length).toBeGreaterThan(12);
  const kinds = new Set<string | null>();
  for (const id of levels) {
    const { dials, box, plate, ...was } = await page.evaluate((level) => {
      const g = window.game!;
      g.open(level);
      g.restart();
      g.step(2);
      const dark = g.toy();
      for (const part of g.answers()[0]) g.place(part);
      g.events();
      // the slowest dial there is takes a while to come round to a beat
      g.step(900);
      const lit = g.toy(),
        heard = g.events().filter((e) => e.startsWith('sound toy')),
        broken = g.invariants();
      g.restart();
      // read before there has been another frame, it is as dark as the next will show it
      broken.push(...g.invariants());
      g.step(1);
      const dials = g.state().dials.length;
      return { dark, lit, heard, broken, after: g.toy(), dials, box: g.toyBox()!, plate: g.extent().plate };
    }, id);
    kinds.add(was.lit.kind);
    expect(was.broken, id).toEqual([]);
    expect([was.dark.shafts, was.dark.lamps, was.after.shafts, was.after.lamps], id).toEqual([0, 0, 0, 0]);
    expect([was.lit.shafts, was.lit.lamps], id).toEqual([1, 1]);
    expect(was.lit.turned, id).toHaveLength(dials);
    for (const turned of was.lit.turned) expect(Math.abs(turned), id).toBeGreaterThan(0.5);
    expect([...new Set(was.heard)].sort(), id).toEqual(Array.from({ length: dials }, (_, i) => `sound toy ${i}`));
    // the whole of it on the plate
    expect(
      Math.min(box.left - plate.left, plate.right - box.right, box.top - plate.top, plate.bottom - box.bottom),
      id,
    ).toBeGreaterThan(0);
  }
  expect(kinds.size).toBe(12);
  expect(problems).toEqual([]);
});

/** The levels with a rig, which take longer to go through than a test may, now that there are so many: a sixth at a time. */
const RIGGED = LEVELS.filter((l) => l.rig),
  SHARES = [0, 1, 2, 3, 4, 5];

test('every kind of rig is on some level', () => {
  expect(RIGGED.length).toBeGreaterThan(50);
  expect([...new Set(RIGGED.map((l) => l.rig!.kind))].sort()).toEqual([
    'band',
    'bears',
    'boat',
    'bread',
    'bridge',
    'cakes',
    'cuckoo',
    'door',

    'draughtsman',
    'ducks',
    'fetch',
    'frog',
    'fry',
    'hen',
    'heron',
    'hoist',
    'horse',
    'icehole',
    'milk',
    'mouse',
    'nest',

    'roll',
    'seals',
    'serpent',
    'sew',
    'show',
    'slate',
    'smiths',
    'stamp',
    'station',
    'sweets',
    'swings',
    'theatre',
    'trains',
    'wheel',
  ]);
});

for (const share of SHARES)
  test(`every level’s rig, ${share + 1} of ${SHARES.length}: the spring’s half of it going from the start, all of it in step once it is solved, and out again`, async ({
    page,
  }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    for (const { id, rig } of RIGGED.filter((_, i) => i % SHARES.length === share)) {
      const was = await page.evaluate((level) => {
        const g = window.game!;
        g.open(level);
        g.restart();
        g.step(120);
        const dark = g.rig();
        for (const part of g.answers()[0]) g.place(part);
        g.events();
        // two that go at once are right but for that, and one of them is turned
        const ticking = g.state().placed.filter((p) => p.ticks);
        if (ticking.length === 2 && !g.state().solved) g.face(ticking[0].hole);
        const solved = g.state().solved;
        // long enough for the slowest train to have come round, and for the blue one to have caught up with the red
        g.step(1500);
        const lit = g.rig(),
          heard = g.events().filter((e) => e === 'sound rig').length,
          broken = g.invariants();
        // stopped by nothing from there on, and in step
        let stops = 0;
        for (let i = 0; i < 600; i++) {
          g.step(1);
          if ((g.rig().trains?.stopped ?? -1) >= 0) stops++;
        }
        g.restart();
        broken.push(...g.invariants());
        g.step(1);
        return { dark, lit, heard, broken, stops, solved, after: g.rig(), box: g.toyBox()!, ...g.extent() };
      }, id);
      expect([was.lit.kind, was.solved], id).toEqual([rig!.kind, true]);
      expect(was.broken, id).toEqual([]);
      expect([was.dark.lamps, was.lit.lamps, was.after.lamps], id).toEqual([0, 1, 0]);
      // a cherry every other second, a train once in its round, or a beat of a stage
      expect(was.heard, id).toBeGreaterThan(0);
      expect(was.stops, id).toBe(0);
      if (was.dark.cakes) {
        expect([was.dark.cakes.gone > 0, was.dark.cakes.hands, was.dark.cakes.topped], id).toEqual([true, 0.5, 0]);
        expect(was.lit.cakes!.topped, id).toBeGreaterThan(0);
      } else if (was.dark.trains) {
        const { red, blue } = was.lit.trains!;
        expect(Math.abs(red - was.dark.trains.red), id).toBeGreaterThan(5);
        expect(Math.abs(blue - was.dark.trains.blue), id).toBeGreaterThan(5);
      } else if (was.dark.drawing) {
        // what is drawn on goes by from the start, with nothing of the painting drawn, and then all of it is
        const { dark, lit } = { dark: was.dark.drawing, lit: was.lit.drawing! };
        expect([dark.gone > 0.3, dark.done, lit.done, lit.lifted > 0.999], id).toEqual([
          true,
          0,
          1,
          // a cloth has no sponge to it: what is drawn goes away into its case
          was.lit.kind === 'slate',
        ]);
        expect(Math.max(...lit.off), id).toBeLessThan(1e-6);
        expect(Math.min(...lit.marks), id).toBeGreaterThan(80);
      } else if (was.dark.draughtsman) {
        // the red cam goes round from the start and draws a line across, and then all of the picture is there
        const { dark, lit } = { dark: was.dark.draughtsman, lit: was.lit.draughtsman! };
        expect([dark.gone > 0.1, dark.blue, dark.done, lit.done, lit.felt], id).toEqual([true, 0, 0, 1, 1]);
        expect(lit.off, id).toBeLessThan(1e-6);
        expect(lit.marks, id).toBeGreaterThan(200);
      } else if (was.dark.halt) {
        // the spring's half is at it from the start on a row that stands, and then the row goes by between, with one clean stroke to each
        const { dark, lit } = { dark: was.dark.halt, lit: was.lit.halt! };
        expect([dark.gone, dark.inStep, lit.gone > 2, lit.inStep], id).toEqual([0, false, true, true]);
        // the seats of a big wheel are longer in going round than this has run for
        const gone = lit.things.filter(({ past }) => past > 0.5 && past < 2.5);
        expect(gone.length, id).toBeGreaterThan(0);
        for (const { marks } of gone) {
          expect(marks, id).toHaveLength(1);
          expect(marks[0], id).toBeLessThan(0.02);
        }
      } else if (was.dark.fetch) {
        // whoever runs is at home until something takes them out, and is brought home by what is right and never stuck
        const { dark, lit } = { dark: was.dark.fetch, lit: was.lit.fetch! };
        expect([dark.sat, dark.stuck], id).toEqual([1, 0]);
        expect([lit.who, lit.stuck], id).toEqual([(rig as FetchPlan).who, 0]);
      } else if (was.dark.bridge) {
        // nobody has gone by before there is anything to take them, and then each row does while the other waits, and no two meet
        const { dark, lit } = { dark: was.dark.bridge, lit: was.lit.bridge! };
        expect([dark.rows.some((row) => row.on), dark.fell], id).toEqual([false, null]);
        expect([lit.inStep, lit.well, lit.fell], id).toEqual([true, true, null]);
        expect(
          Math.min(...lit.rows.map((row) => row.gone)) - Math.max(...dark.rows.map((row) => row.gone)),
          id,
        ).toBeGreaterThan(3);
      } else if (was.dark.trio) {
        // the spring's keeps time from the start by itself, and then both of the others do
        const { dark, lit } = { dark: was.dark.trio, lit: was.lit.trio! };
        expect([dark.a > 0.3, dark.made, dark.inStep], id).toEqual([true, [0, 0], [false, false]]);
        expect([lit.made, lit.inStep], id).toEqual([
          [1, 1],
          [true, true],
        ]);
        expect(Math.min(...lit.b) > 5, id).toBe(true);
      } else {
        // the spring's player is at it from the start and the other waits, and then both are
        const { a, b } = was.dark.stage!,
          lit = was.lit.stage!;
        expect([a > 0.3, b >= 0 && b < 1], id).toEqual([true, true]);
        expect(Math.min(Math.abs(lit.a), Math.abs(lit.b)), id).toBeGreaterThan(5);
      }
      // all of it is on the plate, or on the easel where that is what it is let into
      const { box } = was,
        plate = was.easel ?? was.plate;
      expect(
        Math.min(box.left - plate.left, plate.right - box.right, box.top - plate.top, plate.bottom - box.bottom),
        id,
      ).toBeGreaterThan(0);
    }
    expect(problems).toEqual([]);
  });

test('today’s puzzle solved from the list, and the next day another, with the first among the days before', async ({
  page,
}) => {
  const problems = watch(page);
  // Wednesday 13 January 2027, which is the seventeenth day
  await start(page, { paused: true });
  const list = page.locator('#levels'),
    today = page.locator('#today'),
    openList = () => page.getByRole('button', { name: 'Levels', exact: true }).click();
  expect(await page.evaluate(() => window.game!.day())).toBe(16);

  await openList();
  await expect(today).toContainText('XIII');
  await expect(today).toContainText('Today');
  await expect(list.locator('#days details')).not.toHaveAttribute('open');
  await expect(list.locator('#days summary .of')).toHaveText('0 of 16');
  await today.click();
  await expect(list).toBeHidden();

  const [first] = await page.evaluate(() => window.game!.days());
  expect([first.id, first.day, first.best]).toEqual(['day-17', 13, null]);
  expect((await state(page)).level).toBe(first.id);
  await expect(page.locator('h1')).toContainText(`XIII${first.name}`);
  for (const part of (await page.evaluate(() => window.game!.answers()))[0]) expect(await place(page, part)).toBe(null);
  // a Wednesday’s is no budget, so that the line is the day’s
  await play(page, 90, 'solving today’s');
  await expect(page.locator('#line')).toHaveText('Solved. Another tomorrow');
  await page.locator('#next').click();
  await expect(list).toBeVisible();
  await expect(today).toHaveAttribute('aria-current', 'true');
  await expect(today).toBeFocused();
  await expect(today.locator('.mark.on')).toHaveCount(1);
  await page.locator('#close').click();

  // midnight: what is open stays open, and is today’s no longer
  expect(await page.evaluate(() => window.game!.day(17))).toBe(17);
  await play(page, 1, 'midnight');
  expect((await state(page)).level).toBe('day-17');
  await expect(page.locator('#line')).toHaveText('Solved');
  await openList();
  await expect(today).toContainText('XIV');
  await expect(today).not.toHaveAttribute('aria-current');
  await expect(today.locator('.mark.on')).toHaveCount(0);
  // the one that is open is among the days before, which are open for it
  await expect(list.locator('#days details')).toHaveAttribute('open', '');
  await expect(list.locator('#days summary .of')).toHaveText('1 of 17');
  const before = list.locator('#days li button').first();
  await expect(before).toHaveAttribute('aria-current', 'true');
  await expect(before).toContainText(first.name);
  await expect(before.locator('.mark.on')).toHaveCount(1);
  await today.click();
  const [second] = await page.evaluate(() => window.game!.days());
  expect((await state(page)).level).toBe('day-18');
  expect(second.name).not.toBe(first.name);
  await play(page, 30, 'the next day’s');

  // the clock is read again as the list is opened, and as a page that was hidden is seen again
  const comes = (to: number) =>
    page.evaluate((at) => {
      const Real = window.Date;
      window.Date = class extends Real {
        constructor(...given: unknown[]) {
          if (given.length) super(...(given as [number]));
          else super(at);
        }
        static override now() {
          return at;
        }
      } as DateConstructor;
    }, to);
  await comes(new Date(2027, 0, 14, 12).getTime());
  await openList();
  await expect(today).toContainText('XV');
  // with a day open a part of the levels is shown all the same
  await expect(list.locator('#parts button[aria-pressed="true"]')).toHaveCount(1);
  await comes(new Date(2027, 0, 15, 12).getTime());
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(today).toContainText('XVI');
  expect(problems).toEqual([]);
});
