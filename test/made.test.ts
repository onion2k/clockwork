/** The trial's levels as they are written: what the page reads is held to all that a level of the game is held to. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { gradeOf } from '../scripts/grade';
import { faults, idle } from '../scripts/levels';
import { idOf, type Trial } from '../scripts/trial';
import { readLevel } from '../src/level';
import { amiss } from '../src/seat';
import { answers } from '../src/solve';
import { LONG } from './helpers';
import { PLATES } from './plates';

const FIRST = 'scripts/trial-first.json',
  PAGE = 'src/trial/levels.json';
const file = (path: string) => JSON.parse(readFileSync(path, 'utf8')) as Trial;
/** Every level of both files: the sixty that were played first, and the twenty that the page reads. */
const read = () =>
  [FIRST, PAGE].flatMap((path) =>
    file(path).steps.flatMap(({ name, levels }) =>
      levels.map((entry) => ({ entry, level: readLevel({ ...entry, name, tells: '' }) })),
    ),
  );
const shaped = (path: string) => file(path).steps.map((s) => [s.name, s.levels.length]);

describe('a level’s id', () => {
  it('is of the plate and nothing else', () => {
    const [one, other] = PLATES;
    expect(idOf(one)).toMatch(/^t-[0-9a-f]{8}$/);
    expect(idOf({ ...one, id: 'else', name: 'Else' })).toBe(idOf(one));
    expect(idOf({ ...one, middle: [one.middle[0] + 0.5, one.middle[1]] })).not.toBe(idOf(one));
    expect(idOf(other)).not.toBe(idOf(one));
  });
});

describe('the levels that are written', LONG, () => {
  it('are the sixty in three steps of twenty, and the twenty in one', () => {
    expect(shaped(FIRST)).toEqual([
      ['Step 1', 20],
      ['Step 2', 20],
      ['Step 3', 20],
    ]);
    expect(shaped(PAGE)).toEqual([['Twenty more', 20]]);
  });

  it('each have an id of its own made from its plate', () => {
    const all = read();
    expect(new Set(all.map((l) => l.entry.id)).size).toBe(80);
    for (const { entry, level } of all) expect(entry.id).toBe(idOf(level));
  });

  it('are ten gentle and ten hard, as each says, where they are the twenty', () => {
    const [{ levels }] = file(PAGE).steps;
    for (const entry of levels) {
      const level = readLevel({ ...entry, name: 'Twenty more', tells: '' });
      expect(entry.grade, entry.id).toBe(gradeOf(level, entry.answers[0]));
    }
    expect(levels.filter((e) => e.grade === 'gentle').length).toBe(10);
    expect(levels.filter((e) => e.grade === 'hard').length).toBe(10);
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
