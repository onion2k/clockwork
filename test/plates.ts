/**
 * The plates the tests are played on. They are the tests' own and not the
 * levels the game ships, so that a level can be changed for being a better
 * puzzle without a test of the rules having anything to say about it. Each has
 * what the solver finds for its answers, worked out when it is first asked for.
 */
import {
  BELT,
  budget as budgetOf,
  CHAIN,
  chain,
  level as made,
  parts as tray,
  stage,
  teeth,
} from '../src/chapters/making';
import type { Answers, Content } from '../src/game';
import { readLevel, type Guide, type Level, type Point, type Size, type Tier, type Tray } from '../src/level';
import { answers } from '../src/solve';

/** A dial's hole, the speed wanted of it, and the tier and size of its wheel. */
type Want = [hole: number, n: number, d: number, tier: Tier, size: Size];

const plate = (id: string, holes: Point[], dials: Want[], middle: Point, tray: Tray, chains: 0 | 1 = 0): Level =>
  readLevel({
    id,
    name: id,
    holes,
    dials: dials.map(([hole, n, d, tier, size]) => ({ hole, want: { n, d }, tier, size })),
    middle,
    tray,
    chains,
  });

const parts = (...sizes: Size[]): Tray => ({ kind: 'parts', sizes });
const budget: Tray = { kind: 'budget', par: 4, cap: 8 };

// prettier-ignore
export const PLATES: readonly Level[] = [
  plate('first-turn', [[0, 0], [3, 0], [3, 3]], [[2, 1, 1, 0, 1]], [1.5, 0], parts(2)),
  plate('turn-back', [[0, 0], [2, 2], [2, 0], [2, 4]], [[3, -1, 1, 0, 1]], [1, 1], parts(1, 1)),
  plate('two-on-one', [[3, 3], [0, 0], [0, 3], [3, 0]], [[3, -1, 2, 1, 1]], [1.5, 1.5], parts(1, 2, 2)),
  plate('four-holes', [[0, 0], [3, 4], [3, 0], [0, 4]], [[1, 1, 6, 1, 3]], [2, 2], parts(1, 2)),
  plate('locked', [[0, 0], [0, 4], [3, 0], [4, 4]], [[3, -1, 1, 1, 1]], [1, 3], parts(2, 2, 3)),
  plate('your-own-way', [[6, 5], [2, 1], [4, 5], [2, 5], [0, 5]], [[1, -1, 3, 0, 3]], [3, 3], budget),
  plate('two-hands', [[6, 3], [2, 3], [2, 7], [5, 7], [4, 3], [0, 7]], [[1, 1, 1, 0, 1], [2, -1, 3, 0, 3]], [3, 5], budget),
  plate('nothing-obvious', [[5, 8], [2, 8], [5, 6], [2, 4], [5, 4], [6, 2]], [[1, 1, 2, 1, 2]], [4, 5], parts(1, 1, 2, 2, 3)),
  plate('twice-the-speed', [[0, 3], [1, 7], [4, 7], [2, 3], [6, 6], [4, 3], [1, 5]], [[6, -2, 1, 1, 1]], [3, 5], parts(1, 1, 1, 2, 2, 3)),
  plate('a-long-reach', [[0, 0], [0, 5]], [[1, 1, 1, 0, 1]], [0, 2.5], parts(1), 1),
  plate('upstairs', [[1, 2], [1, 8], [1, 5], [4, 2]], [[1, -1, 4, 1, 2]], [2.5, 5], parts(1, 2), 1),
  plate('two-ways-at-once', [[0, 7], [0, 4], [3, 4], [3, 7], [0, 1]], [[1, -1, 1, 1, 1], [2, 1, 1, 0, 1]], [1.5, 4], parts(2, 2), 1),
];

/**
 * Levels that were cut from the game (plans/fewer.md) and that a test still wants, for where their rigs stand: what each
 * port had to give up to the other, or two rings that are half off the plate when they are slid. They are kept as they were.
 */
export const GONE: readonly Level[] = [
  made(
    'High wire',
    [
      [-7, 2],
      [-1, 2],
      [-4, 2],
    ],
    [[1, -1, 2, 1, 1]],
    [-4, -1],
    tray(1, 2),
    {
      kind: 'trains',
      scale: 1.1,
      red: [chain(8, 8, [-6.63, -2.05]), teeth(14, 24, [-4.86, -3.97])],
      blue: [chain(12, 6, [-1.24, -3.73]), teeth(14, 24, [-3.67, -2.78])],
    },
    { ...CHAIN, tells: 'A chain can go on the upper wheels' },
  ),
  made(
    'Long reach',
    [
      [1, 4],
      [5, 4],
      [5, 7],
      [1, 7],
      [3, 4],
    ],
    [[1, 2, 1, 0, 1]],
    [3, 8],
    tray(1, 2, 2, 2),
    stage('smiths', 1, [3.05, 11.34], [12, 8], [12, 8], [2, 1], 'flipped'),
    CHAIN,
  ),
  made(
    'Tight line',
    [
      [5, 5],
      [0, 5],
      [3, 2],
      [3, 5],
      [5, 3],
      [0, 2],
      [5, 1],
    ],
    [[1, -1, 1, 0, 1]],
    [2, 5],
    tray(1, 1, 1, 2, 2),
    stage('bears', 1.1, [2, 8.2], [8, 6], [8, 6], [2, 2]),
    CHAIN,
  ),
  made(
    'Cross as you like',
    [
      [6, 4],
      [5, 6],
      [2, 6],
      [3, 4],
      [0, 4],
      [0, 6],
    ],
    [[1, 1, 1, 1, 1]],
    [3, 3],
    budgetOf(3, 6),
    stage('boat', 1.2, [2.6, -0.4], [14, 6], [14, 6], [1, 1]),
    { ...BELT, tells: 'Any wheels you like, as few as you can' },
  ),
];

/** One of those by its id; a test that names one that is not there is wrong. */
export function gone(id: string): Level {
  const there = GONE.find((l) => l.id === id);
  if (!there) throw new Error(`no level that was cut is called ${id}`);
  return there;
}

/** Levels with what the solver finds for each, found when it is asked for. */
export function contentOf(levels: readonly Level[]): Content {
  const named = new Map(levels.map((l) => [l.id, l]));
  const all: Answers = {};
  const found = new Proxy(all, {
    get(known: Record<string, ReturnType<typeof answers>>, id: string) {
      const level = named.get(id);
      return level && (known[id] ??= answers(level));
    },
  });
  return { levels, answers: found };
}

export const PLATE_CONTENT = contentOf(PLATES);

/**
 * Two with something missing and one that may be solved any way, which the levels gate passes, and which are not among the
 * plates above: what is missing is a thing of its own, and they are asked things the others are not. The one way of the
 * first takes four wheels and a chain, and with the 2 it has lost put back there is one of two.
 */
export const LACKING: Level = readLevel({
  id: 'lacking',
  name: 'Lacking',
  holes: [
    [0, 0],
    [0, 3],
    [3, 3],
    [3, 5],
    [2, 0],
  ],
  dials: [{ hole: 4, want: { n: -1, d: 1 }, tier: 1, size: 1 }],
  middle: [0, 2],
  tray: { kind: 'parts', sizes: [1, 1, 1, 2], lost: 2 },
  chains: 1,
});
/** Ten ways up to five wheels, two of them with two, and so par at three. */
export const PLENTY: Level = readLevel({
  id: 'plenty',
  name: 'Plenty',
  holes: [
    [0, 0],
    [0, 2],
    [0, 4],
    [-2, 2],
    [-2, 4],
    [-2, 0],
  ],
  dials: [{ hole: 5, want: { n: -1, d: 1 }, tier: 1, size: 1 }],
  middle: [0, 2],
  tray: { kind: 'budget', par: 3, cap: 5 },
  chains: 1,
});

/** A plate by its name; a test that names one that is not there is wrong. */
export function level(id: string): Level {
  const there = PLATES.find((l) => l.id === id);
  if (!there) throw new Error(`no plate is called ${id}`);
  return there;
}

/** One of the plates, or one made of it with something more, whose spring waits to be let go. */
export const waitingOn = (id: string, more: object = {}): Level => readLevel({ ...level(id), ...more, waits: true });

/** A place in a gap of the flower that the right rake of the garden rakes, which has five. */
export const gap = (i: number, out = 17.6): Point => [
  out * Math.cos(((i + 0.5) / 5) * Math.PI * 2),
  out * Math.sin(((i + 0.5) / 5) * Math.PI * 2),
];

/**
 * A plate with a bed of sand on an easel and two stones in it, which the right rake goes between and a wrong one is lifted
 * over: guided by what is said, or by nothing that is. It is solved by its one wheel.
 */
export const garden = (guide?: Guide): Level =>
  readLevel({
    id: 'a-garden',
    name: 'A garden',
    holes: [
      [0, 0],
      [3, 0],
      [3, 3],
    ],
    dials: [{ hole: 2, want: { n: 1, d: 1 }, tier: 0, size: 1 }],
    middle: [1.5, 0],
    tray: parts(2),
    rig: {
      kind: 'slate',
      scale: 1,
      easel: true,
      spring: [24, 8],
      rim: { teeth: 24, toward: 180, by: 90 },
      sponge: 60,
      made: 'sand',
      cranks: [{ chain: [12, 6], arm: [15, 6], toward: 0, out: 14.3, rakes: [{ swing: 7.6, wide: 4.6 }] }],
      garden: {
        guide,
        stones: [gap(0), gap(2)].map(([x, y]) => ({ x, y, r: 3.5 })),
      },
    },
  });

/**
 * Plates whose spring's wheel changes over (`plans/shifting.md`): the blue wheel has to go one way with the red one down and
 * the other way with it up. Each has one answer and no more. In order: the fewest pieces, one more, one with a belt, and
 * one with a chain.
 */
type Shift = [
  id: string,
  holes: Point[],
  dial: Tier,
  down: [n: number, d: number],
  up: [n: number, d: number],
  middle: Point,
  sizes: Size[],
  loop: object,
];
const shift = ([id, holes, tier, down, up, middle, sizes, loop]: Shift): Level =>
  readLevel({
    id,
    name: id,
    holes,
    dials: [{ hole: 1, want: { n: down[0], d: down[1] }, back: { n: up[0], d: up[1] }, tier, size: 1 }],
    middle,
    tray: parts(...sizes),
    ...loop,
  });

// prettier-ignore
export const SHIFTS: readonly Level[] = ([
  ['shift-four', [[0, 0], [-4, -2], [0, -2], [-2, -2], [0, -4], [-2, -4]], 0, [-1, 1], [1, 3], [-1, -3], [1, 1, 1, 3], {}],
  ['shift-five', [[0, 0], [6, -4], [3, 0], [3, -4], [0, -2], [0, -4]], 0, [-1, 1], [1, 1], [3, -2], [1, 1, 2, 2, 2], {}],
  ['shift-belt', [[0, 0], [6, -1], [3, 0], [3, 4], [0, 2], [0, 4]], 1, [-1, 2], [1, 2], [3, 2], [1, 1, 1, 1, 2, 2], { chains: 1, crossed: true }],
  ['shift-chain', [[0, 0], [-2, -4], [-2, 0], [-2, -2], [3, 0], [1, -4]], 1, [-1, 1], [1, 2], [1, -2], [1, 1, 1, 1, 2, 2, 2], { chains: 1 }],
] as Shift[]).map(shift);

export const SHIFT_CONTENT = contentOf(SHIFTS);

/**
 * Plates with two wheels that tick and have to take turns (`plans/shifting.md`, the goats), copied from those a search found
 * (`plans/rough/shifting-plates.json`). Each has one answer. In order: the fewest pieces, one with a belt and two speeds,
 * and one with a chain.
 */
type Turns = [
  id: string,
  holes: Point[],
  dials: [tier: Tier, size: Size, n: number, d: number][],
  middle: Point,
  sizes: Size[],
  loop: object,
];
const turns = ([id, holes, dials, middle, sizes, loop]: Turns): Level =>
  readLevel({
    id,
    name: id,
    holes,
    dials: dials.map(([tier, size, n, d], i) => ({
      hole: i + 1,
      want: { n, d },
      beat: { n: 1, d: 1 },
      tier,
      size,
    })),
    middle,
    tray: parts(...sizes),
    steps: 2,
    ...loop,
  });

// prettier-ignore
export const TURNS: readonly Level[] = ([
  ['turns-four', [[0, 0], [4, 3], [4, -3], [0, 3], [0, -3]], [[1, 2, 1, 4], [1, 2, 1, 4]], [2, 0], [2, 2], {}],
  ['turns-belt', [[0, 0], [-4, 0], [-3, 3], [0, -3], [0, 3], [-4, -3], [-2, 0]], [[0, 1, -1, 4], [1, 1, 1, 2]], [-2, 0], [1, 2, 2, 2], { chains: 1, crossed: true }],
  ['turns-chain', [[0, 0], [3, 1], [-3, 3], [-2, 0], [-2, -3], [0, 3], [2, -3], [3, 3]], [[0, 1, -1, 4], [1, 1, 1, 2]], [0, 0], [1, 1, 2, 2, 2], { chains: 1 }],
] as Turns[]).map(turns);

export const TURN_CONTENT = contentOf(TURNS);
