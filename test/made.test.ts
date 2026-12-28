/** The trial's levels as they are written: what the page reads is held to all that a level of the game is held to. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { gradeOf } from '../scripts/grade';
import { faults, idle } from '../scripts/levels';
import { featured } from '../scripts/steps';
import { alike, finished } from '../scripts/alike';
import { freeHoles } from '../scripts/grade';
import { entryOf, idOf, type Trial } from '../scripts/trial';
import { broken, had, LOOPED, LOOPS, type Chosen } from '../scripts/twenty';
import { readLevel } from '../src/level';
import { amiss } from '../src/seat';
import { answers } from '../src/solve';
import { LONG } from './helpers';
import { PLATES } from './plates';

const FIRST = 'scripts/trial-first.json',
  SECOND = 'scripts/trial-second.json',
  PAGE = 'src/trial/levels.json';
const file = (path: string) => JSON.parse(readFileSync(path, 'utf8')) as Trial;
/** Every level of the three files: the sixty and the twenty that were played, and the twenty that the page reads. */
const read = () =>
  [FIRST, SECOND, PAGE].flatMap((path) =>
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

  it('is of its stepper too, which is written only where there is one', () => {
    const [one] = PLATES,
      two = { ...one, steps: 1 as const };
    expect(idOf(two)).not.toBe(idOf(one));
    const written = (level: typeof one) =>
      entryOf({ level, answers: [], off: 0 } as unknown as Parameters<typeof entryOf>[0]);
    expect(written(two)).toMatchObject({ id: idOf(two), steps: 1 });
    // those that were made before there were any are written as they were, and keep the ids that their saves have
    expect(written(one)).not.toHaveProperty('steps');
  });
});

describe('the levels that are written', LONG, () => {
  it('are the sixty in three steps of twenty, and each twenty in one', () => {
    expect(shaped(FIRST)).toEqual([
      ['Step 1', 20],
      ['Step 2', 20],
      ['Step 3', 20],
    ]);
    expect(shaped(SECOND)).toEqual([['Twenty more', 20]]);
    expect(shaped(PAGE)).toEqual([['Gold', 20]]);
  });

  it('each have an id of its own made from its plate', () => {
    const all = read();
    expect(new Set(all.map((l) => l.entry.id)).size).toBe(100);
    for (const { entry, level } of all) expect(entry.id).toBe(idOf(level));
  });

  it('are ten gentle and ten hard, as each says, where they are the second twenty', () => {
    const [{ levels }] = file(SECOND).steps;
    for (const entry of levels) {
      const level = readLevel({ ...entry, name: 'Twenty more', tells: '' });
      expect(entry.grade, entry.id).toBe(gradeOf(level, entry.answers[0]));
    }
    expect(levels.filter((e) => e.grade === 'gentle').length).toBe(10);
    expect(levels.filter((e) => e.grade === 'hard').length).toBe(10);
  });

  it('keep every rule of the third set against the eighty played, where the page reads them', () => {
    const made = (path: string) =>
      file(path).steps.flatMap(({ levels }) =>
        levels.map((entry) => ({ steps: 0 as const, ...entry, name: 'Gold', tells: '' })),
      );
    const levels = made(PAGE).map((entry): Chosen => {
      const level = readLevel(entry),
        [answer] = entry.answers;
      expect(entry.grade, entry.id).toBe(gradeOf(level, answer));
      expect(['hard', 'middling'], entry.id).toContain(entry.grade);
      return {
        idea: entry.id,
        job: '',
        step: 1,
        kind: entry.rig?.kind ?? entry.toy!,
        machine: entry.rig !== null,
        off: entry.off,
        worth: 0,
        grade: entry.grade!,
        free: freeHoles(level),
        train: finished(level, answer),
        features: featured(level, answer),
        level,
        answers: [[...answer]],
      };
    });
    // with no pool there is no telling an idea, which the chooser's own tests hold on pools made up for it
    const before = had([], [...made(FIRST), ...made(SECOND)]);
    expect(before.trains.length).toBe(80);
    expect(broken(levels, before, LOOPS)).toEqual([]);
  });

  it('have none where the page reads them that is nearly the picture of another, turned or mirrored any way', () => {
    // said here too, for a ceiling that is not there is over nothing, and the rest would pass by default
    expect(LOOPED.alike).toBe(0.5);
    const trains = read().map(({ entry, level }) => ({ id: entry.id, train: finished(level, entry.answers[0]) }));
    const tooNear = trains.slice(80).flatMap((one, i) =>
      trains
        .slice(0, 80 + i)
        .filter((other) => alike(one.train, other.train, true) > LOOPED.alike)
        .map((other) => `${one.id} and ${other.id}`),
    );
    expect(tooNear).toEqual([]);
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
