/** The monkey itself: it gets about, and a clean seed is clean. `npm run fuzz` is the long form. */
import { describe, expect, it } from 'vitest';
import { fuzz } from '../scripts/fuzzer';
import { daysAt } from '../src/days';
import { contentOf, type TrialFile } from '../scripts/tried';
import file from '../scripts/trial-gold.json';
import { contentOf as platesOf, LACKING, PLATE_CONTENT, SHIFT_CONTENT, waitingOn } from './plates';
import { STORE } from './dated';

describe('the fuzzer', () => {
  it('plays a seed through without breaking a rule, and does everything a player can', () => {
    // a seed that comes to a jam, a lock and a toy that is heard, which not every one does in so short a time over so many levels
    const r = fuzz(115, 40_000);
    expect(r.failure, JSON.stringify(r.failure)).toBe(null);
    for (const action of [
      'open',
      'place',
      'answer',
      'jam',
      'lift',
      'move',
      'undo',
      'restart',
      'hint',
      'hint by hand',
      'chain',
      'move chain',
      'unchain',
      'chain hint by hand',
      'reload',
      'follow',
      'ask',
      'hint',
    ])
      expect(r.done[action], action).toBeGreaterThan(0);
    for (const event of ['opened', 'placed', 'lifted', 'refused', 'locked', 'freed', 'gilded', 'solved'])
      expect(r.happened[event], event).toBeGreaterThan(0);
    // the hand: everything a finger can do, and what came of it
    for (const action of [
      'press',
      'drag',
      'hold',
      'letgo',
      'unheard',
      'second',
      'offscreen',
      'cancel',
      'reload mid-drag',
    ])
      expect(r.done[action], action).toBeGreaterThan(0);
    for (const came of [
      'taken',
      'dropped',
      'armed',
      'peeked',
      'put back',
      'let go over a hole',
      'offered the other tier',
      'turned',
      // the level's toy, brought to a beat that is heard
      'toy',
      // and its rig, brought into step
      'rig',
      // a spring's wheel that changes over, by a tap or by whoever runs
      'changed over',
      // and one of two that tick, turned to take its turn
      'faced',
    ])
      expect(r.happened[came], came).toBeGreaterThan(0);
    for (const came of ['chain taken', 'chain dropped', 'chain armed', 'let go round two wheels'])
      expect(r.happened[came], came).toBeGreaterThan(0);
  });

  it('plays other levels than the game’s, where it is given some, and reloads into them', () => {
    const { content } = contentOf(file as unknown as TrialFile);
    const r = fuzz(3, 12_000, content);
    expect(r.failure, JSON.stringify(r.failure)).toBe(null);
    for (const action of ['open', 'answer', 'reload', 'follow']) expect(r.done[action], action).toBeGreaterThan(0);
    expect(r.levels.length).toBeGreaterThan(5);
    expect(content.levels.map(({ id }) => id)).toEqual(expect.arrayContaining(r.levels));
  });

  it('lets the spring go on levels that wait, and breaks no rule for it', () => {
    const content = platesOf([waitingOn('turn-back', { chains: 1 }), waitingOn('locked'), waitingOn('first-turn')]);
    const happened: Record<string, number> = {};
    for (const seed of [1, 2]) {
      const r = fuzz(seed, 20_000, content);
      expect(r.failure, JSON.stringify(r.failure)).toBe(null);
      expect(r.done['let go']).toBeGreaterThan(0);
      for (const [event, n] of Object.entries(r.happened)) happened[event] = (happened[event] ?? 0) + n;
    }
    // a lock is too rare a thing to be asked of each seed
    for (const event of ['ran', 'solved', 'locked']) expect(happened[event], event).toBeGreaterThan(0);
  });

  it('presses the empty place of a tray that has lost a wheel, and breaks no rule for it', () => {
    const content = platesOf([LACKING]);
    let said = 0;
    for (const seed of [1, 2]) {
      const r = fuzz(seed, 20_000, content);
      expect(r.failure, JSON.stringify(r.failure)).toBe(null);
      said += r.happened['said missing'] ?? 0;
      expect(r.done['press the empty place']).toBeGreaterThan(0);
    }
    expect(said).toBeGreaterThan(0);
  });

  it('plays the days, with midnight coming now and then, and breaks no rule for it', () => {
    const r = fuzz(1, 30_000, PLATE_CONTENT, (n) => daysAt(STORE, n));
    expect(r.failure, JSON.stringify(r.failure)).toBe(null);
    for (const action of ['open', 'midnight', 'reload', 'follow']) expect(r.done[action], action).toBeGreaterThan(0);
    expect(r.happened['midnight with a wheel in the hand']).toBeGreaterThan(0);
    expect(r.happened['open day gone']).toBeGreaterThan(0);
    expect(r.levels.filter((id) => id.startsWith('day-')).length).toBeGreaterThan(10);
  });

  it('changes the spring’s wheel over on plates where it does, by the dog and by the finger, and breaks no rule', () => {
    const done: Record<string, number> = {},
      happened: Record<string, number> = {};
    for (const seed of [1, 2, 3, 4]) {
      const r = fuzz(seed, 20_000, SHIFT_CONTENT);
      expect(r.failure, JSON.stringify(r.failure)).toBe(null);
      for (const [what, n] of Object.entries(r.done)) done[what] = (done[what] ?? 0) + n;
      for (const [event, n] of Object.entries(r.happened)) happened[event] = (happened[event] ?? 0) + n;
    }
    for (const what of ['swap', 'tap red', 'follow', 'reload']) expect(done[what], what).toBeGreaterThan(0);
    for (const event of ['changed over', 'dog', 'locked', 'freed', 'solved', 'gilded'])
      expect(happened[event], event).toBeGreaterThan(0);
  });

  it('plays the same way twice from a seed', () => {
    expect(fuzz(2, 600)).toEqual(fuzz(2, 600));
  });
});
