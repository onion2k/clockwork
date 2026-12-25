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
import { fraction, readLevel, type Fraction, type Level } from '../src/level';
import { seeded } from '../src/random';
import { answers } from '../src/solve';
import { axleOf, fits, solved, speeds, wheelsOf, type Piece, type Tier } from '../src/train';
import { level as plate } from './plates';

// Loaded inside each test and not at the top: a level the reader refuses would otherwise stop this file from loading,
// which fails no test, and the mutation gate would count it as let through.
const load = async () => (await import('../src/levels')).LEVELS;

const file = JSON.parse(readFileSync('src/answers.json', 'utf8')) as Answers;

describe('the levels', () => {
  /** Each level's name, how many answers it has, and the wheels in the best of them. */
  const TABLE: [name: string, answers: number, best: number][] = [
    ['The gap', 1, 1],
    ['Round about', 1, 2],
    ['Odd and even', 1, 2],
    ['Piggyback', 1, 2],
    ['Up and over', 1, 3],
    ['Which on which', 1, 4],
    ['Anything goes', 4, 3],
    ['Opposite ways', 2, 3],
    ['Left over', 1, 3],
    ['Double time', 1, 4],
    ['Two at once', 1, 4],
    ['Five in hand', 1, 5],
    ['Half and whole', 1, 5],
    ['Big wheels', 1, 5],
    ['Linked', 1, 0],
    ['High wire', 1, 2],
    ['Low road', 1, 2],
    ['Quick step', 1, 3],
    ['Two for one', 1, 3],
    ['The short cut', 1, 4],
    ['Both ways', 1, 4],
    ['The big four', 1, 4],
    ['Hand to hand', 1, 5],
    ['The last link', 1, 6],
    ['In between', 1, 2],
    ['One at rest', 1, 3],
    ['Tug of war', 1, 3],
    ['Crossed', 1, 3],
    ['Middle ground', 1, 4],
    ['Fair shares', 1, 4],
    ['The slow hand', 1, 5],
    ['Split the difference', 1, 5],
  ];
  /** Where the chain comes, after all that is done with wheels alone. */
  const CHAINED = 14;
  /** And where a dial comes to have two wheels, some of those with a chain besides. */
  const SPLIT = 24;
  const BOTH = ['crossed', 'the-slow-hand', 'split-the-difference'];

  it('are the table, in order, each a level the reader takes', async () => {
    const LEVELS = await load();
    expect(LEVELS.map((l) => l.name)).toEqual(TABLE.map(([name]) => name));
    const chained = (id: string, i: number) => (i < SPLIT ? i >= CHAINED : BOTH.includes(id));
    expect(LEVELS.map((l) => l.chains)).toEqual(LEVELS.map(({ id }, i) => (chained(id, i) ? 1 : 0)));
    expect(LEVELS.map((l) => l.dials.filter((d) => d.over).length)).toEqual(LEVELS.map((_, i) => (i < SPLIT ? 0 : 1)));
    expect(LEVELS[0].id).toBe('the-gap');
    expect(LEVELS.at(-1)!.id).toBe('split-the-difference');
    for (const level of LEVELS) expect(readLevel(level)).toEqual(level);
    expect(LEVELS.filter((l) => l.tray.kind === 'budget').map((l) => l.name)).toEqual([
      'Anything goes',
      'Opposite ways',
    ]);
  });

  it("have the table's answers, by wheels, which is what a record counts", async () => {
    const LEVELS = await load();
    const found = LEVELS.map((l) => [l.name, answers(l).length, wheelsOf(answers(l)[0]).length]);
    expect(found).toEqual(TABLE);
    for (const l of LEVELS) if (l.chains) expect(answers({ ...l, chains: 0 }), l.id).toEqual([]);
  });

  it('turn both wheels of a dial that has two, but for the one that shows what one alone does', async () => {
    const LEVELS = await load();
    const standing = LEVELS.slice(SPLIT).filter((l) => {
      const dial = l.dials.find((d) => d.over)!;
      const turning = speeds(l, answers(l)[0]) as (object | null)[];
      return [0, 1].some((tier) => !turning[axleOf(l, { hole: dial.hole, tier: tier as Tier })]);
    });
    expect(standing.map((l) => l.id)).toEqual(['one-at-rest']);
  });

  it('open the first dial with two wheels on one of them turning and the other still', async () => {
    const level = (await load())[SPLIT];
    const { hole, size, over, want } = level.dials[0];
    const bare = speeds(level, []) as (Fraction | null)[];
    // on every plate before it two wheels in one hole turned as one, and here they are seen not to
    expect(bare[axleOf(level, { hole, tier: 0 })]).toEqual(fraction(-1, 3));
    expect(bare[axleOf(level, { hole, tier: 1 })]).toBeNull();
    // the lower is the wider, so that both are seen whole
    expect(size).toBeGreaterThan(over!);
    // and the hand goes the way it is wanted to, and too slow for it: there is something to be seen to change
    expect(want).toEqual(fraction(-2, 3));
  });

  it('have a dial that stands still until something is put on, and a hole for every wheel of an answer', async () => {
    const LEVELS = await load();
    for (const level of LEVELS) {
      const bare = speeds(level, []);
      expect(bare, level.id).not.toBe('locked');
      // but for the spring, not one of its own wheels turns; and but for the one that opens with one of its two turning
      expect((bare as (object | null)[]).filter(Boolean), level.id).toHaveLength(level === LEVELS[SPLIT] ? 2 : 1);
      for (const { hole } of level.dials) {
        for (const answer of answers(level))
          expect(
            wheelsOf(answer).some((p) => p.hole === hole),
            level.id,
          ).toBe(false);
      }
    }
  });

  it('tell how it is played as each thing comes up, in no more than the line holds', async () => {
    const LEVELS = await load();
    expect(LEVELS.filter((l) => l.tells).map((l) => l.id)).toEqual([
      'the-gap',
      'round-about',
      'odd-and-even',
      'piggyback',
      'anything-goes',
      'left-over',
      'linked',
      'high-wire',
      'in-between',
      'one-at-rest',
      'tug-of-war',
    ]);
    // as many letters as the longest thing said of two dials, which the page is measured with
    for (const { id, tells } of LEVELS) expect(tells.length, id).toBeLessThanOrEqual(44);
  });

  it('are not to be had by luck once there is more to them than what they teach', async () => {
    const LEVELS = await load();
    for (const l of LEVELS.slice(9, CHAINED)) expect(luck(l), l.id).toBeLessThan(0.02);
    // the first five with a chain are there to show what it does, and have little else on them
    for (const l of LEVELS.slice(CHAINED + 5, SPLIT)) expect(luck(l), l.id).toBeLessThan(0.02);
    // and so with the first four that have a dial with two wheels
    for (const l of LEVELS.slice(SPLIT + 4)) expect(luck(l), l.id).toBeLessThan(0.02);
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

/** A hole beside the spring and a dial beyond it: a 2 in the one has the other right. */
const level = (change: Partial<Level> = {}): Level => ({
  id: 'one',
  name: 'One',
  holes: [
    [0, 0],
    [3, 0],
    [3, 3],
  ],
  dials: [{ hole: 2, want: fraction(1, 1), tier: 0, size: 1 }],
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
    // three wheels are needed here, so with room for two no run of luck gets it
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
  dials: [],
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

  it('fails a dial whose wheel cannot stand where it is, and one that turns with nothing put on', () => {
    // three from the spring: a 3 there runs into its wheel, and a 2 is in its teeth
    const own = (size: 2 | 3) =>
      level({ dials: [{ hole: 1, want: fraction(-1, 2), tier: 0, size }], tray: { kind: 'parts', sizes: [1] } });
    expect(judge(own(3))).toContain("one: a dial's wheel cannot stand where it is: hits a wheel");
    expect(judge(own(2))).toContain('one: a dial turns with nothing put on');
    expect(judge(level()).join()).not.toMatch(/dial/);
  });

  it('lets the spring turn one of the two wheels of a dial with nothing put on, but not to solve it', () => {
    // four from the spring, where a 3 is in its teeth
    const own = (want: Fraction) =>
      level({
        holes: [
          [0, 0],
          [4, 0],
          [4, 4],
        ],
        dials: [{ hole: 1, want, tier: 0, size: 3, over: 2 }],
        middle: [3, 1.5],
        tray: { kind: 'parts', sizes: [1, 2] },
      });
    expect(judge(own(fraction(-2, 3)))).toEqual([]);
    expect(judge(own(fraction(-1, 6)))).toContain('one: a dial is right with nothing put on');
  });

  it('fails a hole that nothing in the tray can ever go in, unless it is a dial’s', () => {
    // two from the spring, where only a 1 goes
    const holes = [...level().holes, [0, -2]] as Level['holes'];
    expect(judge(level({ holes }))).toEqual(['one: nothing the tray has can ever go at 0,-2']);
    expect(judge(level({ holes, tray: { kind: 'parts', sizes: [1, 2] } }))).toEqual([]);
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

/** A dial five above the spring, out of its reach but for a chain, and a hole beside the spring that is no help. */
const reach = (change: Partial<Level> = {}): Level =>
  level({
    holes: [
      [0, 0],
      [0, 5],
      [3, 0],
    ],
    dials: [{ hole: 1, want: fraction(1, 1), tier: 0, size: 1 }],
    middle: [1, 2.5],
    tray: { kind: 'parts', sizes: [2] },
    chains: 1,
    ...change,
  });

const link = { tier: 0, from: 0, to: 1 } as const;

describe('a chain in the gate', () => {
  it('is put on by luck from the start, where two of the level’s own wheels will have it', () => {
    // of the three things to do first, the chain solves it, the 2 above leaves it to be put on, and the 2 below is in
    // the spring's teeth and keeps it off
    expect(luck(reach())).toBeCloseTo(2 / 3, 1);
    expect(luck(reach({ chains: 0 }), 100)).toBe(0);
    expect(luck(reach({ tray: { kind: 'parts', sizes: [] } }), 100)).toBe(1);
  });

  it('is put on once its wheels are there', () => {
    // the dial's own wheel is the chain's other end here, and the tray's two must go on for it to have a first
    const figure = luck(plate('upstairs'), 2000);
    expect(figure).toBeGreaterThan(0.1);
    expect(figure).toBeLessThan(0.9);
  });

  it('does not count against a budget when luck places it', () => {
    // with one wheel to spend, it still goes on after that: were it counted, only a fifth would have it
    expect(luck(reach({ tray: { kind: 'budget', par: 1, cap: 1 } }), 2000)).toBeGreaterThan(0.5);
  });

  it('takes wheels out of what luck can place where its runs are, and they it', () => {
    // a free hole beside it: a wheel on the lower tier is in its way, and it in the wheel's, and one above is not
    const busy = reach({
      holes: [
        [0, 0],
        [0, 5],
        [2, 2],
      ],
      tray: { kind: 'parts', sizes: [1, 1] },
    });
    expect(luck(busy)).toBeCloseTo(0.5, 1);
  });

  it('is in the answers the gate works, by itself where it is enough', () => {
    const figures = work(reach());
    expect(figures.answers).toEqual([[link]]);
    expect(wheelsOf(figures.answers[0])).toEqual([]);
  });

  it('is not counted against par', () => {
    const budget = (par: number): Level => ({ ...plate('upstairs'), tray: { kind: 'budget', par, cap: 4 } });
    const judge = (l: Level) => faults([l], [work(l)]);
    expect(judge(budget(2))).toEqual(['upstairs: par 2 is not at least one over the best, 2']);
    expect(judge(budget(3))).toEqual([]);
    expect(judge(reach({ tray: { kind: 'budget', par: 1, cap: 4 } }))).toEqual([]);
  });

  it('is held in the file like any part of an answer', () => {
    const levels = [reach()];
    const figures = levels.map(work);
    const random = { one: figures[0].random };
    expect(changes(levels, figures, { one: [[link]] }, random)).toEqual([]);
    for (const other of [
      { ...link, tier: 1 as const },
      { ...link, from: 1 },
      { ...link, to: 2 },
    ])
      expect(changes(levels, figures, { one: [[other]] }, random)).toEqual([
        'one: answers 1 -> 1, and not the same ones',
      ]);
  });

  it('is named by the holes it joins', () => {
    expect(named(reach(), { hole: 1, tier: 0, size: 1 })).toBe('a 1 at 0,5 lower');
    expect(named(reach(), { ...link, tier: 1 })).toBe('a chain from 0,0 to 0,5 upper');
  });
});
