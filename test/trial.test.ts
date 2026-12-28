/** The trial's levels as they are read from their file, and that the page can list, number and play them. */
import { describe, expect, it } from 'vitest';
import { LEVELS, PARTS, placing } from '../src/levels';
import { solved } from '../src/train';
import file from '../src/trial/levels.json';
import spring from '../src/trial/spring.json';
import stamp from '../src/trial/stamp.json';
import step from '../src/trial/step.json';
import { faults, idle, needless, unfair, work } from '../scripts/levels';
import { ways } from '../scripts/ways';
import type { Level } from '../src/level';
import { answers } from '../src/solve';
import { contentOf, type TrialFile } from '../src/trial/content';
import { newGame } from './helpers';

const FILE = file as unknown as TrialFile;
const plate = (id: string) => ({ ...FILE.steps[0].levels[0], id });

describe('the levels of the trial', () => {
  it('are listed by their steps, in one part, and numbered through from one', () => {
    const { parts, content } = contentOf({
      steps: [
        { name: 'Step 1', levels: [plate('t-a'), plate('t-b')] },
        { name: 'Step 2', levels: [plate('t-c')] },
      ],
    });
    expect(parts.map(({ name }) => name)).toEqual(['Trial']);
    expect(parts.map(({ chapters }) => chapters.map((c) => [c.name, c.levels.length]))).toEqual([
      [
        ['Step 1', 2],
        ['Step 2', 1],
      ],
    ]);
    expect(content.levels.map(({ id, name }) => [id, name])).toEqual([
      ['t-a', 'Step 1'],
      ['t-b', 'Step 1'],
      ['t-c', 'Step 2'],
    ]);
    const placeOf = placing(parts);
    expect(content.levels.map((l) => placeOf(l))).toEqual([1, 2, 3].map((number) => ({ number, of: 3 })));
  });

  it('are refused by name where one will not do', () => {
    const wrong = { ...plate('t-bad'), holes: [] };
    expect(() => contentOf({ steps: [{ name: 'Step 1', levels: [wrong] }] })).toThrow('t-bad');
  });

  it('are each another level, and none of them the game’s', () => {
    const { levels } = contentOf(FILE).content;
    expect(new Set(levels.map(({ id }) => id)).size).toBe(levels.length);
    const ours = new Set(LEVELS.map(({ id }) => id));
    expect(levels.filter(({ id }) => ours.has(id))).toEqual([]);
  });

  it('are solved by the answers they come with, and by hints alone', () => {
    const { content } = contentOf(FILE);
    for (const level of content.levels) {
      const answers = content.answers[level.id] ?? [];
      expect(answers.length, level.id).toBeGreaterThan(0);
      for (const answer of answers) expect(solved(level, answer), level.id).toBe(true);
      const { game } = newGame(null, content);
      game.open(level.id);
      expect(game.solved, level.id).toBe(false);
      for (let i = 0; i < 20 && !game.solved; i++) {
        const { do: what, part } = game.hint()!;
        expect(what, level.id).toBe('add');
        expect(game.place(part), level.id).toBeNull();
      }
      expect(game.solved, level.id).toBe(true);
    }
  });
});

describe('where a level is in its own part', () => {
  it('is as the game has always had it', () => {
    const placeOf = placing(PARTS);
    expect(placeOf(LEVELS[0])).toEqual({ number: 1, of: 137 });
    expect(placeOf(LEVELS[68])).toEqual({ number: 69, of: 137 });
    expect(placeOf(LEVELS[137])).toEqual({ number: 1, of: 9 });
  });
});

describe('the levels whose spring waits', () => {
  // nothing here is of what is in them, which is still being chosen: only that the reader and the gate take them
  const { content } = contentOf(spring as unknown as TrialFile);

  it('are read, each waiting, and are none of the others’', () => {
    expect(content.levels.length).toBeGreaterThan(0);
    for (const level of content.levels) expect(level.waits, level.id).toBe(true);
    const others = new Set([...LEVELS, ...contentOf(FILE).content.levels].map(({ id }) => id));
    expect(content.levels.filter(({ id }) => others.has(id))).toEqual([]);
  });

  it('are what the levels gate accepts, with the one answer each came with', () => {
    for (const level of content.levels) {
      expect(faults([level], [work(level)]), level.id).toEqual([]);
      expect([...idle([level]), ...unfair(level)], level.id).toEqual([]);
      expect(content.answers[level.id], level.id).toEqual(answers(level));
    }
  });

  it('are solved by hints and then by letting the spring go', () => {
    for (const level of content.levels) {
      const { game } = newGame(null, content);
      game.open(level.id);
      for (let step = game.hint(); step; step = game.hint()) {
        expect(step.do, level.id).toBe('add');
        expect(game.place(step.part), level.id).toBeNull();
      }
      expect(game.solved, level.id).toBe(false);
      expect(game.run(), level.id).toBe(true);
      expect(game.solved, level.id).toBe(true);
    }
  });
});

describe('the levels with a wheel that ticks', () => {
  const { content } = contentOf(step as unknown as TrialFile);

  it('are read, each with one to put on and a dial that ticks, and are none of the others’', () => {
    expect(content.levels.length).toBeGreaterThan(0);
    for (const level of content.levels) {
      expect(level.steps, level.id).toBe(1);
      expect(
        level.dials.every(({ beat }) => beat),
        level.id,
      ).toBe(true);
      // what each does is seen in what it sets working, and nothing tells the player what the wheel is
      expect([level.toy !== null, level.rig, level.tells], level.id).toEqual([true, null, '']);
    }
    const others = new Set([...LEVELS, ...contentOf(FILE).content.levels].map(({ id }) => id));
    expect(content.levels.filter(({ id }) => others.has(id))).toEqual([]);
    expect(new Set(content.levels.map(({ id }) => id)).size).toBe(content.levels.length);
  });

  it('are what the levels gate accepts, with the one answer each came with', () => {
    for (const level of content.levels) {
      expect([...faults([level], [work(level)]), ...idle([level])], level.id).toEqual([]);
      expect(answers(level), level.id).toHaveLength(1);
      expect(content.answers[level.id], level.id).toEqual(answers(level));
    }
  });

  it('say how each should go, in words there are', () => {
    for (const { dials } of content.levels) expect(dials[0].beat).toMatchObject({ d: 1 });
  });
});

describe('the levels with a stamp', () => {
  const { content } = contentOf(stamp as unknown as TrialFile);

  it('are five, each with a wheel that ticks and a stamp for it to stop for, and nothing that tells the player so', () => {
    expect(content.levels).toHaveLength(5);
    for (const level of content.levels)
      expect([level.steps, level.rig?.kind, level.toy, level.tells], level.id).toEqual([1, 'stamp', null, '']);
    // each its own plate, and none that is played anywhere else
    const others = [
      ...LEVELS,
      ...[FILE, step as unknown as TrialFile].flatMap((file) => contentOf(file).content.levels),
    ];
    const ids = [...others, ...content.levels].map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('are what the levels gate accepts, with the one answer each came with', () => {
    for (const level of content.levels) {
      expect([...faults([level], [work(level)]), ...idle([level]), ...needless(level)], level.id).toEqual([]);
      expect(content.answers[level.id], level.id).toEqual(answers(level));
      expect(answers(level), level.id).toHaveLength(1);
    }
  });

  it('have each a way for whole wheels to move the belt, which is in the tray and is no answer', () => {
    for (const level of content.levels) {
      const whole = ways(level);
      expect(whole.length, level.id).toBeGreaterThan(1);
      for (const { on } of whole) expect(solved(level, on), level.id).toBe(false);
    }
  });

  it('are refused where nothing but the one that ticks could move it', () => {
    const [level] = content.levels;
    const bare = { ...level, tray: { kind: 'parts', sizes: [1] } } as Level;
    expect(needless(bare)).toEqual([
      `${level.id}: no train of whole wheels moves the belt, so that nothing shows why it should stop`,
    ]);
    // and a level with no stamp is asked nothing
    expect(needless({ ...bare, rig: null })).toEqual([]);
  });
});
