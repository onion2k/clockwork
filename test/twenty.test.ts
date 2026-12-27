/** The choosing of the twenty, on levels and pools made up for it, which have only what is read of them. */
import { describe, expect, it } from 'vitest';
import type { PoolIdea } from '../scripts/pool';
import type { Thing } from '../scripts/alike';
import {
  broken,
  carried,
  choose,
  GENTLE_AND_HARD,
  had,
  LOOPED,
  LOOPS,
  TWENTY,
  type Chosen,
  type Had,
} from '../scripts/twenty';
import type { MadeLevel } from '../src/trial/content';
import type { Level, RigPlan } from '../src/level';
import { STAGES } from '../src/level';
import type { Piece } from '../src/train';
import { LONG } from './helpers';

// ---- twenty made up by hand, which keep every rule, to be broken one way at a time ----

const PATTERN = 'GGHGGHGGHGHHGHHGHHGH';
const NOTHING: Had = { ideas: new Set(), carried: new Set(), trains: [] };

interface More {
  readonly idea?: string;
  readonly kind?: string;
  readonly machine?: boolean;
  readonly free?: number;
  readonly pieces?: number;
  readonly dials?: number;
  readonly train?: readonly Thing[];
}

/** A train of four wheels on a bend, each number's its own: no two share more than two of them, however they are laid. */
const bend = (n: number): Thing[] => [0, 1, 2, 3].map((k) => ({ x: k * 10, y: n * k * k * 0.7, is: 'wheel 1' }));
/** The same stood on its end. */
const stood = (train: readonly Thing[]) => train.map(({ x, y, is }) => ({ x: -y, y: x, is }));

/** A level that keeps every rule at its place among the others of a pattern. */
function at(i: number, grade: 'G' | 'H' | 'M', before: number, more: More = {}): Chosen {
  // five of each grade with a machine, and of the hard ones five roomy, in both halves
  const machine = more.machine ?? before % 2 === 0;
  const free = more.free ?? (grade === 'H' && before % 2 === 0 ? TWENTY.free : TWENTY.free - 1);
  return {
    idea: more.idea ?? `idea ${i}`,
    job: 'job',
    step: 1,
    kind: more.kind ?? `kind ${i}`,
    machine,
    off: 0,
    worth: 1,
    grade: grade === 'G' ? 'gentle' : grade === 'H' ? 'hard' : 'middling',
    free,
    train: more.train ?? bend(i),
    features: {
      speed: `${i % 2}/1`,
      stacks: i % 2,
      dials: more.dials ?? 1,
      loop: 'chain',
      rusted: false,
      shape: 'square, spring left',
    },
    level: { tray: { kind: 'parts', sizes: [1] } } as unknown as Level,
    answers: [Array.from({ length: more.pieces ?? 4 }, () => ({}) as Piece)],
  };
}

function twenty(pattern = PATTERN, changes: Record<number, More> = {}): Chosen[] {
  const seen = { G: 0, H: 0, M: 0 };
  return [...pattern].map((g, i) => {
    const grade = g as 'G' | 'H' | 'M';
    return at(i, grade, seen[grade]++, changes[i]);
  });
}

const told = (levels: readonly Chosen[], before = NOTHING) => broken(levels, before).map((b) => [b.rule, b.by]);
/** The pattern with the grades at two places the other way about. */
const swapped = (i: number, j: number, of = PATTERN) =>
  [...of].map((g, k) => (k === i ? of[j] : k === j ? of[i] : g)).join('');

describe('a rule that is broken', () => {
  it('is none of them for twenty that keep them all', () => {
    expect(told(twenty())).toEqual([]);
  });

  it('is the count, where there are too few or one is of another grade', () => {
    expect(told(twenty().slice(1))).toContainEqual(['count', 1]);
    expect(told(twenty(`${PATTERN.slice(0, 3)}M${PATTERN.slice(4)}`))).toContainEqual(['count', 1]);
  });

  it('is a level with two dials', () => {
    expect(told(twenty(PATTERN, { 4: { dials: 2 } }))).toEqual([['one dial', 1]]);
  });

  it('is an opening that is not gentle, and a last that is not hard', () => {
    expect(told(twenty(swapped(1, 2)))).toEqual([['opening', 1]]);
    expect(told(twenty(swapped(18, 19)))).toEqual([['last', 1]]);
  });

  it('is either half having other than seven of its own grade', () => {
    expect(told(twenty(swapped(9, 10)))).toEqual([
      ['first ten', 1],
      ['last ten', 1],
    ]);
  });

  it('is more than four of one grade running', () => {
    expect(told(twenty('GGGGGHGHGHHHGHHGHHGH'))).toEqual([['run', 1]]);
  });

  it('is other than five of the hard being roomy', () => {
    expect(told(twenty(PATTERN, { 2: { free: 4 } }))).toEqual([['roomy', 1]]);
  });

  it('is a half with no roomy hard one, or none that is not', () => {
    const roomy = (of: readonly number[]) =>
      Object.fromEntries([2, 5, 8, 10, 11, 13, 14, 16, 17, 19].map((i) => [i, { free: of.includes(i) ? 6 : 3 }]));
    expect(told(twenty(PATTERN, roomy([10, 11, 13, 14, 16])))).toEqual([['halves', 1]]);
    expect(told(twenty(PATTERN, roomy([2, 5, 8, 10, 11])))).toEqual([['halves', 1]]);
  });

  it('is an idea there twice, or one of the sixty’s', () => {
    expect(told(twenty(PATTERN, { 7: { idea: 'idea 3' } }))).toEqual([['idea twice', 1]]);
    expect(told(twenty(), { ...NOTHING, ideas: new Set(['idea 6']) })).toEqual([['tried idea', 1]]);
  });

  it('is a machine or toy that two have', () => {
    expect(told(twenty(PATTERN, { 7: { kind: 'kind 3' } }))).toEqual([['own', 1]]);
  });

  it('is a machine the sixty had at that speed with that tray', () => {
    const [first] = twenty();
    expect(
      told(twenty(), { ...NOTHING, carried: new Set([carried(first.kind, first.features, first.level)]) }),
    ).toEqual([['had', 1]]);
    const other = { tray: { kind: 'parts', sizes: [2] } } as unknown as Level;
    expect(told(twenty(), { ...NOTHING, carried: new Set([carried(first.kind, first.features, other)]) })).toEqual([]);
  });

  it('is a grade with other than five machines', () => {
    expect(told(twenty(PATTERN, { 0: { machine: false } }))).toEqual([['machines', 1]]);
  });

  it('is one grade with many more pieces than the other, by what is over half a piece', () => {
    const five = (n: number) =>
      Object.fromEntries([...PATTERN].flatMap((g, i) => (g === 'H' ? [[i, { pieces: n }]] : [])));
    expect(told(twenty(PATTERN, five(5)))).toEqual([['pieces', 0.5]]);
    expect(told(twenty(PATTERN, five(3)))).toEqual([['pieces', 0.5]]);
    expect(told(twenty(PATTERN, { 2: { pieces: 9 } }))).toEqual([]);
  });

  it('is two that look the same when they are done, wherever they are, by what is over half', () => {
    expect(TWENTY.alike).toBe(0.5);
    expect(told(twenty(PATTERN, { 9: { train: bend(3) } }))).toEqual([['alike', 0.5]]);
    // half of what is on the two of them is the same, and no more
    const half = [...bend(3).slice(0, 3), ...[50, 70].map((x) => ({ x, y: 0, is: 'wheel 1' }))];
    expect(told(twenty(PATTERN, { 9: { train: half } }))).toEqual([]);
  });

  it('is neighbours that look the same however they are turned, and not two that are apart', () => {
    expect(told(twenty(PATTERN, { 9: { train: stood(bend(8)) } }))).toEqual([['alike', 0.5]]);
    expect(told(twenty(PATTERN, { 9: { train: stood(bend(3)) } }))).toEqual([]);
  });

  it('is one that looks as one of the sixty did, or that one turned where it has the same machine', () => {
    const before = (kind: string, train: readonly Thing[]) => ({ ...NOTHING, trains: [{ kind, train }] });
    expect(told(twenty(), before('else', bend(5)))).toEqual([['alike', 0.5]]);
    expect(told(twenty(), before('else', stood(bend(5))))).toEqual([]);
    expect(told(twenty(), before('kind 5', stood(bend(5))))).toEqual([['alike', 0.5]]);
  });

  it('is neighbours that differ in too little', () => {
    const levels = twenty();
    // the last two, so that only the one pair is made alike
    levels[19] = { ...levels[19], features: levels[18].features };
    expect(told(levels)).toEqual([['neighbours alike', 2]]);
  });
});

// ---- and twenty chosen from a pool ----

const MACHINES = ['cakes', 'trains', ...STAGES].slice(0, 12);
const SPEEDS = [1, -1, 2, -2];
const SHAPES = [
  [24, 4],
  [4, 24],
  [16, 16],
];

let numbered = 0;
function idea(k: number, hard: boolean, dials: 1 | 2 = 1): PoolIdea {
  const [w, h] = SHAPES[(k >> 1) % 3];
  // six holes or nine, so that some of the hard are roomy and some not
  const holes = [
    [0, 0],
    [w, h],
    // those the wheels go in are where they are on no other, so that no two ideas are one plate, or look the same when done
    ...Array.from({ length: k % 4 < 2 ? 4 : 7 }, (_, i) => [
      (((numbered + 1) * 0.618 + i * 0.31) % 1) * w,
      (((numbered + 1) * 0.414 + i * 0.47) % 1) * h,
    ]),
  ];
  const speed = SPEEDS[(k * 3 + (k >> 3)) % 4];
  const answer: Piece[] = [
    { hole: 2, tier: 0, size: 1 },
    hard ? { tier: 0, from: 0, to: 3 } : { hole: 3, tier: 0, size: 1 },
  ];
  if (k % 3 === 0) answer.push({ hole: 4, tier: 0, size: 1 });
  const level = {
    id: `made-${++numbered}`,
    holes,
    dials: Array.from({ length: dials }, () => ({ hole: 1, want: { n: speed, d: 1 }, tier: 0, size: 1 })),
    middle: [3, 3],
    tray: { kind: 'parts', sizes: [1, 1 + (k % 3)] },
    chains: hard ? 1 : 0,
    crossed: false,
    rusted: hard ? [] : [{ hole: 5, tier: 0, size: 1 }],
    toy: null,
    rig: null,
  } as unknown as Level;
  const rig = k % 2 ? ({ kind: MACHINES[(k >> 1) % 12] } as unknown as RigPlan) : null;
  return {
    idea: `made ${numbered}`,
    step: hard ? 2 : 3,
    job: `${hard ? 'hard' : 'gentle'} ${(k >> 2) % 5}`,
    plates: [
      {
        level,
        answers: [answer],
        carriers: [{ with: { toy: rig ? null : 'bell', rig, middle: [3, 3] }, off: k % 29, worth: 1 + (k % 7) }],
      },
    ],
  };
}

const rich = () => [
  ...Array.from({ length: 240 }, (_, k) => idea(k, false)),
  ...Array.from({ length: 240 }, (_, k) => idea(k, true)),
  ...Array.from({ length: 40 }, (_, k) => idea(k, k % 2 === 0, 2)),
];

/** What the page's file would have of a level of the pool. */
const madeOf = (l: Level, answers: Piece[][]): MadeLevel => ({ ...l, answers, off: 0 });

describe('twenty chosen from a pool', LONG, () => {
  const pool = rich();
  // far fewer changes than the command tries, which are enough for a pool that has so much of everything
  const FEW = 20_000;
  let kept: ReturnType<typeof choose> | null = null;
  const chosen = () => (kept ??= choose(pool, [], 1, FEW));
  const names = (levels: readonly Chosen[]) => levels.map((c) => `${c.idea} ${c.kind}`);

  it('are ten gentle and ten hard, with no rule broken', () => {
    const { levels, broken: list } = chosen();
    expect(list).toEqual([]);
    expect(levels.length).toBe(20);
    expect(levels.filter((c) => c.grade === 'gentle').length).toBe(10);
    expect(levels.filter((c) => c.grade === 'hard').length).toBe(10);
    expect(new Set(levels.map((c) => c.kind)).size).toBe(20);
    expect(levels.every((c) => c.level.dials.length === 1)).toBe(true);
    expect(levels.every((c) => (c.machine ? c.level.rig?.kind : c.level.toy) === c.kind)).toBe(true);
    expect(levels.filter((c) => c.grade === 'hard' && c.free >= 5).length).toBe(5);
  });

  it('are spread over the jobs and shapes of each grade as evenly as they can be', () => {
    for (const grade of ['gentle', 'hard']) {
      const of = chosen().levels.filter((c) => c.grade === grade);
      for (const [by, many] of [
        [(c: Chosen) => c.job, 5],
        [(c: Chosen) => c.features.shape, 3],
      ] as const) {
        const counts = new Map<string, number>();
        for (const c of of) counts.set(by(c), (counts.get(by(c)) ?? 0) + 1);
        expect(counts.size).toBe(many);
        expect(Math.max(...counts.values()) - Math.min(...counts.values())).toBeLessThanOrEqual(1);
      }
    }
  });

  it('are the same from the same seed, and others from another', () => {
    expect(names(choose(pool, [], 1, FEW).levels)).toEqual(names(chosen().levels));
    expect(names(choose(pool, [], 2, FEW).levels)).not.toEqual(names(chosen().levels));
  });

  it('owe nothing to what the pretend player made of them', () => {
    const other = pool.map((i, k) => ({
      ...i,
      plates: i.plates.map((p) => ({ ...p, carriers: p.carriers.map((c) => ({ ...c, off: (k * 17) % 31 })) })),
    }));
    expect(names(choose(other, [], 1, FEW).levels)).toEqual(names(chosen().levels));
  });

  it('are none of the sixty’s ideas, and on nothing it had at that speed with that tray', () => {
    const before = chosen().levels.map((c) => madeOf(c.level, c.answers));
    const of = had(pool, before);
    // and one or two that happen to look as one of them does, turned
    for (const c of chosen().levels) expect(of.ideas).toContain(c.idea);
    expect(of.ideas.size).toBeLessThan(25);
    expect(of.carried.size).toBeGreaterThan(10);
    expect(of.trains).toEqual(chosen().levels.map(({ kind, train }) => ({ kind, train })));
    const { levels, broken: list } = choose(pool, before, 1, FEW);
    expect(list).toEqual([]);
    for (const c of levels) {
      expect(of.ideas.has(c.idea)).toBe(false);
      expect(of.carried.has(carried(c.kind, c.features, c.level))).toBe(false);
    }
  });

  it('count one of the sixty’s mirrored, and read from its other end, as the same idea', () => {
    const [{ level, answers }] = pool[241].plates;
    const back = (hole: number) => (hole < 2 ? 1 - hole : hole);
    const mirrored = {
      ...level,
      holes: level.holes.map((_, i) => [-level.holes[back(i)][0], level.holes[back(i)][1]] as const),
    };
    const other = answers[0].map((p) => ('hole' in p ? p : { ...p, from: back(p.from) }));
    const again = {
      ...pool[241],
      idea: 'mirrored',
      plates: [{ ...pool[241].plates[0], level: mirrored, answers: [other] }],
    };
    // a wheel that is another size makes it another
    const larger = other.map((p, i) => (i ? p : { ...p, size: 2 as const }));
    const unlike = { ...again, idea: 'larger', plates: [{ ...again.plates[0], answers: [larger] }] };
    const of = had([...pool, again, unlike], [madeOf(level, answers)]);
    expect([...of.ideas]).toEqual([pool[241].idea, 'mirrored']);
  });

  it('leave places empty before they take an idea of the sixty’s, or a level with two dials', () => {
    const some = [...pool.slice(0, 30), ...pool.slice(240, 270)];
    const before = some.map((i) => madeOf(i.plates[0].level, i.plates[0].answers));
    const twos = pool.filter((i) => i.plates[0].level.dials.length === 2);
    const { levels, broken: list } = choose([...some, ...twos], before, 1, 2000);
    expect(levels).toEqual([]);
    expect(list.filter((b) => b.rule === 'count').map((b) => b.by)).toEqual([10, 10]);
  });

  it('say what is missing from a pool that is too small, and do not fail', () => {
    const few = [...pool.slice(0, 240), ...pool.slice(240, 244)];
    const { levels, broken: list } = choose(few, [], 1, 2000);
    expect(levels.filter((c) => c.grade === 'hard').length).toBeLessThanOrEqual(4);
    expect(list.filter((b) => b.rule === 'count').map((b) => b.by)).toEqual([20 - levels.length]);
    const none = choose([], [], 1, 2000).broken.filter((b) => b.rule === 'count');
    expect(none.map((b) => b.by)).toEqual([10, 10]);
  });
});

// ---- the third set: all with a chain or a belt and nothing rusted on ----

/** Seven of four pieces, seven of five and six of six, in turn, and chains and belts and machines and toys by halves. */
const PIECES = [4, 5, 6];
function looped(i: number, more: More & { readonly loop?: 'chain' | 'belt' } = {}): Chosen {
  const level = at(i, i % 3 ? 'M' : 'H', 0, {
    machine: i % 4 < 2,
    pieces: PIECES[i % 3],
    ...more,
  });
  return { ...level, features: { ...level.features, loop: more.loop ?? (i % 2 ? 'belt' : 'chain') } };
}
const gold = (changes: Record<number, Parameters<typeof looped>[1]> = {}) =>
  Array.from({ length: 20 }, (_, i) => looped(i, changes[i]));
const toldOfLoops = (levels: readonly Chosen[], before = NOTHING) =>
  broken(levels, before, LOOPS).map((b) => [b.rule, b.by]);
/** So many of these places changed one way. */
const each = (places: readonly number[], more: Parameters<typeof looped>[1]) =>
  Object.fromEntries(places.map((i) => [i, more]));

describe('a rule of the third set that is broken', () => {
  it('is none of them for twenty that keep them all, whatever their order of grades', () => {
    expect(toldOfLoops(gold())).toEqual([]);
    expect(toldOfLoops([...gold()].reverse())).toEqual([]);
  });

  it('is the count, where there are too few', () => {
    expect(toldOfLoops(gold().slice(0, 19))).toContainEqual(['count', 1]);
  });

  it('is chains and belts further from half than one', () => {
    expect(LOOPED.chains).toBe(10);
    expect(toldOfLoops(gold(each([1], { loop: 'chain' })))).toEqual([]);
    expect(toldOfLoops(gold(each([1, 3], { loop: 'chain' })))).toEqual([['loops', 1]]);
    expect(toldOfLoops(gold(each([0, 2, 4], { loop: 'belt' })))).toEqual([['loops', 2]]);
  });

  it('is more than a third with six pieces, or fewer than four of a count', () => {
    // one more of six than there may be, taken from the fives, of which there are still enough
    expect(toldOfLoops(gold(each([1], { pieces: 6 })))).toEqual([['sixes', 1]]);
    expect(toldOfLoops(gold(each([0, 3, 6, 9], { pieces: 5 })))).toEqual([['mix', 1]]);
  });

  it('is other than ten with a machine', () => {
    expect(toldOfLoops(gold(each([0], { machine: false })))).toEqual([['machines', 1]]);
  });

  it('is what was had before, a machine or toy twice, two dials, and two that look alike', () => {
    expect(toldOfLoops(gold(), { ...NOTHING, ideas: new Set(['idea 6']) })).toEqual([['tried idea', 1]]);
    expect(toldOfLoops(gold(each([7], { kind: 'kind 3' })))).toEqual([['own', 1]]);
    expect(toldOfLoops(gold(each([4], { dials: 2 })))).toEqual([['one dial', 1]]);
    expect(toldOfLoops(gold(), { ...NOTHING, trains: [{ kind: 'else', train: bend(5) }] })).toEqual([['alike', 0.5]]);
  });

  it('is two that look the same however they are turned or mirrored, neighbours or not', () => {
    expect(LOOPED.alike).toBe(0.5);
    const mirrored = bend(3).map(({ x, y, is }) => ({ x: -x, y, is }));
    for (const train of [stood(bend(3)), mirrored])
      expect(toldOfLoops(gold(each([9], { train })))).toEqual([['alike', 0.5]]);
    // and against one that was played, whatever machine it had
    for (const train of [stood(bend(5)), bend(5).map(({ x, y, is }) => ({ x, y: -y, is }))])
      expect(toldOfLoops(gold(), { ...NOTHING, trains: [{ kind: 'else', train }] })).toEqual([['alike', 0.5]]);
    // half of what is on the two of them is the same, turned, and no more
    const half = stood([...bend(3).slice(0, 3), ...[50, 70].map((x) => ({ x, y: 0, is: 'wheel 1' }))]);
    expect(toldOfLoops(gold(each([9], { train: half })))).toEqual([]);
  });

  it('names a level that was had by the set it was of, which for the third is the sixty and then the twenty', () => {
    const before = (n: number) => ({
      ...NOTHING,
      trains: Array.from({ length: 80 }, (_, i) => ({ kind: 'else', train: i === n ? bend(5) : bend(100 + i) })),
    });
    const said = (n: number) => broken(gold(), before(n), LOOPS)[0].said;
    expect(said(59)).toContain('level 60 of the sixty');
    expect(said(60)).toContain('level 1 of the twenty');
    expect(broken(twenty(), before(2), GENTLE_AND_HARD)[0].said).toContain('level 3 of the sixty');
  });
});

/** An idea with a chain or a belt and nothing rusted: its chain from the spring or from further along, and 4 to 6 pieces. */
function loop(k: number): PoolIdea {
  const plain = idea(k, true);
  const [{ level, answers, carriers }] = plain.plates;
  const belt = k % 2 === 0,
    pieces = belt ? 5 + (k % 4 === 0 ? 1 : 0) : 4 + (k % 4 === 1 ? 1 : 0);
  const wheels = answers[0].filter((p) => 'hole' in p);
  const answer: Piece[] = [
    ...wheels,
    ...Array.from({ length: pieces - 1 - wheels.length }, (_, i): Piece => ({ hole: 6 + i, tier: 0, size: 1 })),
    { tier: 0, from: k % 3 ? 0 : 2, to: 3 },
  ];
  const holes = Array.from({ length: 10 }, (_, i) => level.holes[i] ?? [i, (i * i) % 7]);
  return {
    ...plain,
    job: `${belt ? 'belt' : 'chain'} ${pieces}`,
    plates: [{ level: { ...level, holes, crossed: belt }, answers: [answer], carriers }],
  };
}

describe('twenty with loops chosen from a pool', LONG, () => {
  // those with loops, and some of the others for the choosing to pass over. It is smaller than the pool the other sets
  // are tried on, and fewer changes are tried, since here every two trains are laid over each other eight ways
  const pool = [...Array.from({ length: 280 }, (_, k) => loop(k)), ...rich().slice(0, 40)];
  const FEW = 8_000;
  /** Enough to show what a choosing goes by, and too few to promise that it keeps every rule. */
  const SOME = 500;
  const names = (levels: readonly Chosen[]) => levels.map((c) => `${c.idea} ${c.kind}`);

  it('all have a chain or a belt and nothing rusted on, with no rule broken', () => {
    const { levels, broken: list } = choose(pool, [], 1, FEW, LOOPS);
    const counted = (by: (c: Chosen) => unknown, which: unknown) => levels.filter((c) => by(c) === which).length;
    expect(list).toEqual([]);
    expect(levels.length).toBe(20);
    expect(levels.every((c) => c.grade === 'hard' || c.grade === 'middling')).toBe(true);
    expect(levels.every((c) => c.level.rusted.length === 0 && c.level.chains === 1)).toBe(true);
    expect(new Set(levels.map((c) => c.kind)).size).toBe(20);
    expect(counted((c) => c.machine, true)).toBe(10);
    expect(Math.abs(counted((c) => c.features.loop, 'chain') - 10)).toBeLessThanOrEqual(1);
    expect(counted((c) => c.answers[0].length, 6)).toBeLessThanOrEqual(6);
    for (const n of [4, 5, 6]) expect(counted((c) => c.answers[0].length, n)).toBeGreaterThanOrEqual(4);
  });

  it('are the same from the same seed, and none of those had before', () => {
    const { levels } = choose(pool, [], 1, SOME, LOOPS);
    expect(names(choose(pool, [], 1, SOME, LOOPS).levels)).toEqual(names(levels));
    // the same seed again, so that it is only what was had that can turn it from the same ones
    const before = levels.map((c) => madeOf(c.level, c.answers));
    const again = choose(pool, before, 1, SOME, LOOPS).levels;
    const { ideas } = had(pool, before);
    expect(again.length).toBe(20);
    expect(again.filter((c) => ideas.has(c.idea))).toEqual([]);
  });
});
