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
import type { Save } from '../src/progress';
import type { Piece } from '../src/train';
import { start, watch } from './game';

/** Play `frames` frames, and check nothing that must hold has broken. */
async function play(page: Page, frames: number, stage: string) {
  const broken = await page.evaluate((n) => {
    window.game!.step(n);
    return window.game!.invariants();
  }, frames);
  expect(broken, `invariants after ${stage}`).toEqual([]);
}

const place = (page: Page, part: Piece) => page.evaluate((p) => window.game!.place(p), part);
const state = (page: Page) => page.evaluate(() => window.game!.state());
/** What the machine round the puzzle says of how the plate stands. */
const machine = (page: Page) => page.evaluate(() => window.game!.machine());
const events = (page: Page) => page.evaluate(() => window.game!.events());

test('the first level solved, another locked, freed and solved, one with a chain, and a dial with two wheels', async ({
  page,
}, info) => {
  const problems = watch(page);
  await start(page, { paused: true });
  expect((await state(page)).level).toBe('the-gap');
  await play(page, 60, 'starting');
  const resting = await machine(page);
  expect([resting.lever, resting.light]).toEqual([0, 0]);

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
  expect(await events(page)).toContain('solved the-gap 1 best');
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
  await page.evaluate(() => window.game!.open('high-wire'));
  await play(page, 30, 'opening a level with a chain');
  for (const part of (await page.evaluate(() => window.game!.answers()))[0]) expect(await place(page, part)).toBe(null);
  await play(page, 90, 'solving with a chain');
  expect((await state(page)).solved).toBe(true);
  expect(await events(page)).toContain('solved high-wire 2 best');
  await page.evaluate(() => window.game!.lift(2, 1));
  await play(page, 30, 'the chain off with its wheel');
  expect((await state(page)).chain).toBe(null);
  await page.evaluate(() => window.game!.undo());
  await play(page, 30, 'the chain back');
  expect((await state(page)).chain).toEqual({ tier: 1, from: 1, to: 2 });
  const saved = JSON.parse(await page.evaluate(() => window.game!.save())) as Save;
  expect(saved.plates['high-wire']).toContainEqual(['chain', 1, 1, 2]);

  // a dial with two wheels: the spring turns the one from the first, the other is still, and the hand goes at half
  await page.evaluate(() => window.game!.open('in-between'));
  await play(page, 30, 'opening one whose dial has two wheels');
  const opened = await state(page);
  await play(page, 60, 'the one turning and the other still');
  const later = await state(page),
    [was] = opened.dials,
    [now] = later.dials,
    spring = later.spring - opened.spring;
  expect((now.angle - was.angle) / spring).toBeCloseTo(-1 / 3, 9);
  expect(now.over!.angle).toBe(was.over!.angle);
  expect((now.hand - was.hand) / spring).toBeCloseTo(-1 / 6, 9);
  expect((await state(page)).readings).toEqual(['slow']);
  const [lower, upper] = (await page.evaluate(() => window.game!.answers()))[0];
  expect(await place(page, lower)).toBe(null);
  await play(page, 60, 'a wheel turned by it, and the other still');
  expect((await state(page)).readings).toEqual(['slow']);
  expect(await place(page, upper)).toBe(null);
  await play(page, 90, 'both of them turning');
  expect((await state(page)).solved).toBe(true);
  await page.evaluate(() => window.game!.undo());
  await play(page, 30, 'one of them stopped');
  expect((await state(page)).readings).toEqual(['slow']);
  await page.evaluate(() => window.game!.place(window.game!.answers()[0][1]));
  await play(page, 90, 'and turning again');
  expect(await events(page)).toContain('solved in-between 2 best');
  await info.attach('solved', { body: await page.screenshot(), contentType: 'image/png' });
  expect(problems).toEqual([]);
});
