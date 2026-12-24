/** The levels, their answers, and the gate that holds both: each way it can fail is made to happen. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  changes,
  faults,
  loopAgainst,
  luck,
  named,
  work,
  type Answers,
  type Figures,
  type Fits,
  type Randoms,
} from '../scripts/levels';
import { fraction, readLevel, type Level } from '../src/level';
import { seeded } from '../src/random';
import { answers } from '../src/solve';
import { fits, solved, wheelsOf, type Piece } from '../src/train';

// Loaded inside each test and not at the top: a level the reader refuses would otherwise stop this file from loading,
// which fails no test, and the mutation gate would count it as let through.
const load = async () => (await import('../src/levels')).LEVELS;

const file = JSON.parse(readFileSync('src/answers.json', 'utf8')) as Answers;

describe('the levels', () => {
  it('are the tables, in order, each a level the reader takes', async () => {
    const LEVELS = await load();
    expect(LEVELS.map((l) => l.name)).toEqual([
      'First turn',
      'Turn back',
      'Big in the middle',
      'Two on one',
      'Four holes',
      'Locked',
      'Your own way',
      'Two hands',
      'Fast and slow',
      'Nothing obvious',
      'Twice the speed',
      'The long way',
      'Crossing',
      'Three quarters',
      'A long reach',
      'Out of reach',
      'Upstairs',
      'Two ways at once',
      'Round the dial',
      'Down and back',
      'Three for one',
      'Three times',
    ]);
    // the chain comes after all that is done with wheels alone
    expect(LEVELS.map((l) => l.chains)).toEqual(LEVELS.map((_, i) => (i < 14 ? 0 : 1)));
    expect(LEVELS[0].id).toBe('first-turn');
    expect(LEVELS[2].id).toBe('big-in-the-middle');
    for (const level of LEVELS) expect(readLevel(level)).toEqual(level);
    expect(LEVELS.map((l) => l.tray.kind === 'budget')).toEqual(
      LEVELS.map((l) => ['Your own way', 'Two hands'].includes(l.name)),
    );
  });

  it("have the tables' answers", async () => {
    const LEVELS = await load();
    // 7 and 8 were searched to 6 parts only by the rough solver
    expect(LEVELS.map((l) => answers(l, 6).length)).toEqual([
      1, 1, 1, 1, 1, 1, 3, 3, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
    ]);
    expect(answers(LEVELS[6])[0].length).toBe(3);
    expect(answers(LEVELS[7])[0].length).toBe(3);
    // by wheels, which is what a record counts
    expect(LEVELS.slice(10).map((l) => wheelsOf(answers(l)[0]).length)).toEqual([5, 5, 6, 6, 1, 3, 3, 4, 4, 5, 5, 5]);
    for (const l of LEVELS.slice(14)) expect(answers({ ...l, chains: 0 }), l.id).toEqual([]);
  });

  it('tell how it is played as each thing comes up, in no more than the line holds', async () => {
    const LEVELS = await load();
    const tells = LEVELS.filter((l) => l.tells).map((l) => l.id);
    expect(tells).toEqual([
      'first-turn',
      'turn-back',
      'big-in-the-middle',
      'two-on-one',
      'your-own-way',
      'fast-and-slow',
      'a-long-reach',
      'upstairs',
    ]);
    // as many letters as the longest thing said of two dials, which the page is measured with
    for (const { id, tells } of LEVELS) expect(tells.length, id).toBeLessThanOrEqual(44);
  });

  it('are not to be had by luck after the tenth', async () => {
    const LEVELS = await load();
    for (const l of LEVELS.slice(10, 14)) expect(luck(l), l.id).toBeLessThan(0.01);
    // the first three with a chain are there to show what it does, and have little else on them
    for (const l of LEVELS.slice(17)) expect(luck(l), l.id).toBeLessThan(0.02);
  });

  it('has a shorter train for the long way, out of wheels its tray has not got', async () => {
    const long = (await load())[11];
    const any = { ...long, tray: { kind: 'budget', par: 4, cap: 5 } } as const;
    expect(answers(any)[0].length).toBeLessThan(answers(long)[0].length);
  });

  it('have every answer in the file, each going on one part at a time and solving its level', async () => {
    const LEVELS = await load();
    expect(Object.keys(file)).toEqual(LEVELS.map((l) => l.id));
    for (const level of LEVELS) {
      expect(file[level.id]).toEqual(answers(level));
      for (const answer of file[level.id]) {
        const placed: Piece[] = [];
        for (const part of answer) {
          expect(fits(level, placed, part), level.id).toBe(null);
          placed.push(part);
        }
        expect(solved(level, placed), level.id).toBe(true);
      }
    }
  });
});

const level = (change: Partial<Level> = {}): Level => ({
  id: 'one',
  name: 'One',
  holes: [
    [0, 0],
    [3, 0],
  ],
  dials: [{ hole: 1, want: fraction(-1, 2) }],
  middle: [1.5, 0],
  tray: { kind: 'parts', sizes: [2] },
  chains: 0,
  tells: '',
  ...change,
});

describe('solving by luck', () => {
  it('is certain with a part for each tier, even odds with one, and hopeless with the wrong part', () => {
    expect(luck(level({ tray: { kind: 'parts', sizes: [2, 2] } }), 100, seeded(1))).toBe(1);
    // the one 2 meshes on the lower tier and turns nothing on the upper
    expect(luck(level())).toBeCloseTo(0.5, 1);
    expect(luck(level({ tray: { kind: 'parts', sizes: [1] } }), 100, seeded(1))).toBe(0);
  });

  it('is the same every time, and between the two where there is a choice', () => {
    const choice = level({ tray: { kind: 'parts', sizes: [1, 2] } });
    const figure = luck(choice);
    expect(figure).toBeGreaterThan(0.4);
    expect(figure).toBeLessThan(0.6);
    expect(luck(choice)).toBe(figure);
  });

  it('stops at the cap of a budget', async () => {
    const LEVELS = await load();
    // the dial needs three wheels here, so with room for two no run of luck gets it
    const own = LEVELS[6];
    expect(luck({ ...own, tray: { kind: 'budget', par: 2, cap: 2 } }, 300)).toBe(0);
    expect(luck(own, 300)).toBeGreaterThan(0);
  });
});

/** The rules with the room taken out of them, by centring it on each part's own hole. */
const anyRoom: Fits = (l, placed, part) => fits({ ...l, middle: l.holes[part.hole] }, placed, part);

/** A rhombus of holes on 3-4-5s, too wide for the room, with the spring far from it. */
const rhombus = level({
  id: 'loop',
  holes: [
    [40, 40],
    [0, 0],
    [3, 4],
    [6, 0],
    [3, -4],
  ],
  tray: { kind: 'parts', sizes: [2, 2, 3, 3] },
});

describe('the gate', () => {
  const judge = (...levels: Level[]) => faults(levels, levels.map(work));

  it('passes the levels', async () => {
    const LEVELS = await load();
    expect(faults(LEVELS, LEVELS.map(work))).toEqual([]);
  });

  it('fails a level with no answer', () => {
    expect(judge(level({ tray: { kind: 'parts', sizes: [1] } }))).toEqual(['one: no answer']);
  });

  it('fails a par that is not at least one over the best', () => {
    const budget = (par: number) => level({ tray: { kind: 'budget', par, cap: 4 } });
    expect(judge(budget(1))).toEqual(['one: par 1 is not at least one over the best, 1']);
    expect(judge(budget(2))).toEqual([]);
  });

  it('fails two levels with one id', () => {
    expect(judge(level(), level())).toEqual(['one: two levels share this id']);
  });

  it('fails a loop that can be placed and does not line up, naming the wheels', () => {
    const wheels = loopAgainst(rhombus, anyRoom)!;
    expect(wheels.map((w) => w.size).sort()).toEqual([2, 2, 3, 3]);
    expect(new Set(wheels.map((w) => w.tier)).size).toBe(1);
    expect(faults([rhombus], [work(level())], anyRoom)).toEqual([
      'loop: the teeth cannot line up with a 2 at 0,0 lower, a 3 at 3,4 lower, a 2 at 6,0 lower, a 3 at 3,-4 lower',
    ]);
  });

  it('passes over a loop the tray cannot make, or the room cannot hold', () => {
    expect(loopAgainst({ ...rhombus, tray: { kind: 'parts', sizes: [2, 3, 3] } }, anyRoom)).toBe(null);
    expect(loopAgainst(rhombus)).toBe(null);
  });

  const levels = [level({ tray: { kind: 'parts', sizes: [2, 2] } })];
  const figures: Figures[] = [{ answers: [[{ hole: 1, tier: 0, size: 2 }]], random: 1 }];
  const was: Answers = { one: figures[0].answers };
  const random: Randoms = { one: 1 };

  it('works a level into its answers and its figure', () => {
    expect(work(levels[0])).toEqual(figures[0]);
  });

  it('passes what has not moved', () => {
    expect(changes(levels, figures, was, random)).toEqual([]);
  });

  it('fails an answer missing from the file, or one that differs', () => {
    expect(changes(levels, figures, {}, random)).toEqual(['one: answers none -> 1']);
    expect(changes(levels, figures, { one: [] }, random)).toEqual(['one: answers 0 -> 1']);
    const other = { one: [[{ hole: 1, tier: 1 as const, size: 2 as const }]] };
    expect(changes(levels, figures, other, random)).toEqual(['one: answers 1 -> 1, and not the same ones']);
  });

  it('fails a random figure that has moved, however little', () => {
    expect(changes(levels, figures, was, { one: 0.5 })).toEqual(['one: random 50% -> 100%']);
    expect(changes(levels, figures, was, { one: 1 - 1 / 6000 })).toEqual(['one: random 99.98% -> 100%']);
    expect(changes(levels, figures, was, {})).toEqual(['one: random none -> 100%']);
  });

  it('fails a level that has gone but is still in the files', () => {
    expect(changes(levels, figures, { ...was, gone: [] }, { ...random, other: 0 })).toEqual([
      'gone: in the files, and no such level',
      'other: in the files, and no such level',
    ]);
  });
});

/** A dial five above the spring, too far for any one wheel to mesh with it, and a chain to reach it. */
const reach = (change: Partial<Level> = {}): Level =>
  level({
    holes: [
      [0, 0],
      [0, 5],
    ],
    dials: [{ hole: 1, want: fraction(1, 1) }],
    middle: [0, 2.5],
    tray: { kind: 'parts', sizes: [1] },
    chains: 1,
    ...change,
  });

const link = { tier: 0, from: 0, to: 1 } as const;
const one = { hole: 1, tier: 0, size: 1 } as const;

describe('a chain in the gate', () => {
  it('is put on by luck once its wheels are there', () => {
    // the one wheel goes on either tier; on the lower the chain then goes on, and on the upper it cannot
    expect(luck(reach(), 1000)).toBeCloseTo(0.5, 1);
    expect(luck(reach({ chains: 0 }), 100)).toBe(0);
    // with a wheel for each tier the chain is put on in the end, whichever goes first
    expect(luck(reach({ tray: { kind: 'parts', sizes: [1, 1] } }), 100)).toBe(1);
  });

  it('does not count against a budget when luck places it', () => {
    // any size may be had, and two of them fit on either tier; the chain goes on the one lower wheel it solves with
    expect(luck(reach({ tray: { kind: 'budget', par: 1, cap: 1 } }), 2000)).toBeCloseTo(0.25, 1);
  });

  it('takes wheels out of what luck can place where its runs are', () => {
    // a free hole beside the lower chain: a wheel there is what the chain must miss, and the dial is beyond both
    const busy = reach({
      holes: [
        [0, 0],
        [0, 5],
        [2, 2],
      ],
      tray: { kind: 'parts', sizes: [1, 1] },
    });
    const figure = luck(busy, 2000);
    expect(figure).toBeGreaterThan(0.2);
    expect(figure).toBeLessThan(0.9);
  });

  it('is in the answers the gate works', () => {
    const figures = work(reach());
    expect(figures.answers).toEqual([[one, link]]);
    expect(wheelsOf(figures.answers[0])).toEqual([one]);
  });

  it('is not counted against par', () => {
    const budget = (par: number) => reach({ tray: { kind: 'budget', par, cap: 4 } });
    const judge = (l: Level) => faults([l], [work(l)]);
    expect(judge(budget(1))).toEqual(['one: par 1 is not at least one over the best, 1']);
    expect(judge(budget(2))).toEqual([]);
  });

  it('is held in the file like any part of an answer', () => {
    const levels = [reach()];
    const figures = levels.map(work);
    const random = { one: figures[0].random };
    expect(changes(levels, figures, { one: [[one, link]] }, random)).toEqual([]);
    for (const other of [
      { ...link, tier: 1 as const },
      { ...link, from: 1 },
      { ...link, to: 2 },
    ])
      expect(changes(levels, figures, { one: [[one, other]] }, random)).toEqual([
        'one: answers 1 -> 1, and not the same ones',
      ]);
  });

  it('is named by the holes it joins', () => {
    expect(named(reach(), one)).toBe('a 1 at 0,5 lower');
    expect(named(reach(), { ...link, tier: 1 })).toBe('a chain from 0,0 to 0,5 upper');
  });
});
