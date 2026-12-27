/** The trial's levels as they are written: what the page reads is held to all that a level of the game is held to. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { faults, idle } from '../scripts/levels';
import { idOf, type Trial } from '../scripts/trial';
import { readLevel } from '../src/level';
import { amiss } from '../src/seat';
import { answers } from '../src/solve';
import { LONG } from './helpers';
import { PLATES } from './plates';

const file = () => JSON.parse(readFileSync('src/trial/levels.json', 'utf8')) as Trial;
const read = () =>
  file().steps.flatMap(({ name, levels }) =>
    levels.map((entry) => ({ entry, level: readLevel({ ...entry, name, tells: '' }) })),
  );

describe('a level’s id', () => {
  it('is of the plate and nothing else', () => {
    const [one, other] = PLATES;
    expect(idOf(one)).toMatch(/^t-[0-9a-f]{8}$/);
    expect(idOf({ ...one, id: 'else', name: 'Else' })).toBe(idOf(one));
    expect(idOf({ ...one, middle: [one.middle[0] + 0.5, one.middle[1]] })).not.toBe(idOf(one));
    expect(idOf(other)).not.toBe(idOf(one));
  });
});

describe('the sixty that are written', LONG, () => {
  it('are three steps of twenty, each with an id of its own made from its plate', () => {
    expect(file().steps.map((s) => [s.name, s.levels.length])).toEqual([
      ['Step 1', 20],
      ['Step 2', 20],
      ['Step 3', 20],
    ]);
    const all = read();
    expect(new Set(all.map((l) => l.entry.id)).size).toBe(60);
    for (const { entry, level } of all) expect(entry.id).toBe(idOf(level));
  });

  it('are each taken by the reader as they stand, with their answer and no other', () => {
    for (const { entry, level } of read()) {
      const all = answers(level);
      expect(all, entry.id).toEqual(entry.answers);
      expect(all.length, entry.id).toBe(1);
      expect(faults([level], [{ answers: all, random: 0 }]), entry.id).toEqual([]);
    }
  });

  it('each set something working, with nothing amiss about it', () => {
    for (const { entry, level } of read()) {
      expect(idle([level]), entry.id).toEqual([]);
      if (level.rig) expect(amiss(level), entry.id).toEqual([]);
    }
  });
});
