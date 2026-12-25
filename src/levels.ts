/**
 * The levels, as data, in the order they are played. They were found by
 * search, and plans/dials.md says what was looked for. Every one goes through
 * the reader, so that a level that will not do stops the game, and the tests,
 * by name.
 *
 * Each sets something going: a toy, which its dials drive, by plans/mechanisms.md; or a rig, half of which
 * the spring drives and half the last wheel, by plans/machines.md. Where a rig stands was found by search
 * too, and `amiss` in seat.ts holds that it is clear of everything there could be on the plate.
 *
 * The holes are the spring's, then the dials', then the rest. A level is kept
 * in the save by its id, which is made from its name, so a level that is
 * renamed is a new level to an old save.
 */
import {
  readLevel,
  type Level,
  type Point,
  type RigPlan,
  type Size,
  type Step,
  type Tier,
  type ToyKind,
  type Tray,
} from './level';

/** A dial's hole, the speed wanted of it as a top and a bottom, and the tier and size of the wheel it comes with. */
type Want = [hole: number, n: number, d: number, tier: Tier, size: Size];

/** What only some levels have: a chain, and something to tell a new player. */
interface More {
  chains?: 1;
  tells?: string;
}

function level(
  name: string,
  holes: Point[],
  dials: Want[],
  middle: Point,
  tray: Tray,
  drives: ToyKind | RigPlan,
  more: More = {},
): Level {
  return readLevel({
    id: name.toLowerCase().replaceAll(' ', '-'),
    name,
    holes,
    dials: dials.map(([hole, n, d, tier, size]) => ({ hole, want: { n, d }, tier, size })),
    middle,
    tray,
    toy: typeof drives === 'string' ? drives : null,
    rig: typeof drives === 'string' ? null : drives,
    ...more,
  });
}

const parts = (...sizes: Size[]): Tray => ({ kind: 'parts', sizes });
/** One to a level, where there is one at all. */
const CHAIN: More = { chains: 1 };
const budget: Tray = { kind: 'budget', par: 4, cap: 8 };

/** A step of a rig's drive, from so many teeth to so many, to a wheel that is here. */
const chain = (from: number, to: number, at: Point): Step => ({ by: 'chain', from, to, at });
const teeth = (from: number, to: number, at: Point): Step => ({ by: 'teeth', from, to, at });

export const LEVELS: readonly Level[] = [
  level(
    'The gap',
    [
      [0, 0],
      [-4, 3],
      [0, 3],
    ],
    [[1, 1, 2, 0, 2]],
    [-2, -0.25],
    parts(2),
    {
      kind: 'cakes',
      scale: 1.1,
      hands: 6,
      apart: 3,
      sprocket: 8,
      long: 10,
      belt: [chain(12, 8, [-4.4, -4.1])],
      star: [chain(8, 6, [-4.15, -1.47]), teeth(8, 8, [-3.05, -1.43])],
    },
    { tells: 'Drag the wheel into the hole' },
  ),
  level(
    'Round about',
    [
      [3, -4],
      [5, -1],
      [5, -4],
      [1, -1],
      [1, -4],
    ],
    [[1, -1, 2, 0, 2]],
    [3, -4.25],
    parts(1, 2),
    {
      kind: 'trains',
      scale: 0.9,
      red: [chain(8, 8, [0.2, -6.83]), teeth(16, 22, [2.08, -7.85])],
      blue: [chain(12, 6, [5.31, -7.78]), teeth(16, 22, [3.25, -7.21])],
    },
    { tells: 'Neither train should have to stop' },
  ),
  level(
    'Odd and even',
    [
      [2, 6],
      [5, 2],
      [2, 4],
      [5, 6],
      [2, 2],
    ],
    [[1, -1, 2, 0, 2]],
    [3, 5],
    parts(1, 1, 2),
    'fan',
    { tells: 'Keep the white hand in the gold frame' },
  ),
  level(
    'Piggyback',
    [
      [0, 0],
      [3, 3],
      [0, 3],
    ],
    [[1, 1, 4, 1, 2]],
    [1.5, 1.5],
    parts(1, 2),
    'train',
    { tells: 'A wheel can sit on top of another' },
  ),
  level(
    'Up and over',
    [
      [2, 3],
      [4, 6],
      [4, 3],
      [0, 3],
      [0, 6],
    ],
    [[1, -1, 2, 1, 2]],
    [2, 3.5],
    parts(1, 1, 2),
    'fish',
    { tells: 'Each wheel turns the next the other way' },
  ),
  level(
    'Which on which',
    [
      [4, 3],
      [1, 6],
      [1, 3],
      [1, 0],
      [4, 0],
    ],
    [[1, 1, 1, 1, 2]],
    [2.5, 3],
    parts(1, 1, 2, 2),
    'planets',
  ),
  level(
    'Anything goes',
    [
      [3, 1],
      [2, 7],
      [6, 1],
      [6, 4],
      [6, 7],
      [2, 4],
    ],
    [[1, 1, 2, 0, 2]],
    [4, 4],
    budget,
    'butterfly',
    { tells: 'Any wheels you like, as few as you can' },
  ),
  level(
    'Opposite ways',
    [
      [0, 0],
      [0, 5],
      [0, 3],
      [3, 3],
      [3, 5],
      [3, 0],
    ],
    [
      [1, 2, 1, 1, 1],
      [2, -2, 1, 1, 1],
    ],
    [1, 2.5],
    budget,
    'train',
  ),
  level(
    'Left over',
    [
      [6, 4],
      [2, 7],
      [2, 2],
      [6, 7],
      [4, 4],
      [2, 4],
      [5, 2],
    ],
    [
      [1, -1, 2, 0, 2],
      [2, -1, 1, 1, 1],
    ],
    [4, 6],
    parts(1, 1, 1, 2),
    'bell',
    { tells: 'There is more here than you need' },
  ),
  level(
    'Double time',
    [
      [0, 5],
      [1, 1],
      [6, 3],
      [4, 5],
      [2, 5],
      [4, 1],
    ],
    [[1, 2, 1, 1, 1]],
    [3, 3],
    parts(1, 1, 2, 2, 3),
    'pump',
  ),
  level(
    'Two at once',
    [
      [1, 1],
      [5, 4],
      [3, 7],
      [4, 2],
      [5, 7],
      [1, 4],
      [4, 0],
      [1, 7],
    ],
    [
      [1, -1, 2, 1, 2],
      [2, -1, 1, 1, 1],
    ],
    [3, 3.5],
    parts(1, 1, 1, 2, 2),
    'fish',
  ),
  level(
    'Five in hand',
    [
      [3, 8],
      [2, 2],
      [4, 5],
      [2, 5],
      [6, 8],
      [6, 5],
    ],
    [[1, 1, 2, 0, 2]],
    [4, 5],
    parts(1, 1, 1, 2, 2, 2),
    'carousel',
  ),
  level(
    'Half and whole',
    [
      [6, 3],
      [4, 6],
      [4, 1],
      [0, 1],
      [1, 3],
      [1, 6],
      [2, 8],
      [4, 3],
    ],
    [
      [1, 1, 2, 1, 1],
      [2, 1, 1, 1, 1],
    ],
    [3, 4.5],
    parts(1, 1, 1, 2, 2),
    'music box',
  ),
  level(
    'Fair wind',
    [
      [0, 4],
      [2, 7],
      [2, 4],
      [4, 4],
      [0, 1],
      [4, 7],
      [4, 1],
    ],
    [[1, -2, 1, 1, 1]],
    [2, 4],
    parts(1, 1, 1, 2, 2, 2),
    'fan',
  ),
  // the chain
  level(
    'Linked',
    [
      [0, 0],
      [0, 6],
    ],
    [[1, 1, 2, 0, 2]],
    [-2, 4.25],
    parts(),
    {
      kind: 'cakes',
      scale: 0.95,
      hands: 6,
      apart: 3,
      sprocket: 8,
      long: 7,
      belt: [chain(12, 8, [-5.27, 2.85])],
      star: [chain(8, 6, [-4.63, 6.55]), teeth(12, 12, [-4.34, 5.16])],
    },
    { ...CHAIN, tells: 'Drag the chain round both wheels' },
  ),
  level(
    'High wire',
    [
      [-7, 2],
      [-1, 2],
      [-4, 2],
    ],
    [[1, -1, 2, 1, 1]],
    [-4, -1],
    parts(1, 2),
    {
      kind: 'trains',
      scale: 1.1,
      red: [chain(8, 8, [-6.63, -2.05]), teeth(14, 24, [-4.86, -3.97])],
      blue: [chain(12, 6, [-1.24, -3.73]), teeth(14, 24, [-3.67, -2.78])],
    },
    { ...CHAIN, tells: 'A chain can go on the upper wheels' },
  ),
  level(
    'Low road',
    [
      [2, 1],
      [2, 7],
      [2, 4],
      [5, 7],
    ],
    [[1, -1, 4, 1, 2]],
    [3.5, 4],
    parts(1, 2),
    'pump',
    CHAIN,
  ),
  level(
    'Quick step',
    [
      [6, 1],
      [2, 1],
      [6, 4],
      [2, 4],
    ],
    [[1, 2, 1, 1, 1]],
    [4, 2.5],
    parts(1, 2, 2),
    'lighthouse',
    CHAIN,
  ),
  level(
    'Two for one',
    [
      [0, 0],
      [4, 0],
      [0, 3],
      [0, 6],
      [4, 3],
    ],
    [
      [1, -1, 1, 1, 1],
      [2, -1, 2, 1, 2],
    ],
    [2, 2],
    parts(1, 1, 2),
    'owl',
    CHAIN,
  ),
  level(
    'Odd one out',
    [
      [5, 8],
      [2, 1],
      [1, 3],
      [2, 5],
      [5, 5],
      [2, 7],
    ],
    [[1, -1, 1, 1, 1]],
    [3, 4],
    parts(1, 1, 1, 2, 3),
    'music box',
    CHAIN,
  ),
  level(
    'Far and wide',
    [
      [4, 8],
      [1, 1],
      [4, 1],
      [6, 0],
      [6, 4],
      [4, 4],
    ],
    [[1, -1, 1, 1, 1]],
    [3, 4],
    parts(1, 1, 1, 2, 3),
    'ship',
    CHAIN,
  ),
  level(
    'Night shift',
    [
      [2, 0],
      [6, 8],
      [2, 6],
      [0, 2],
      [2, 4],
      [2, 2],
    ],
    [[1, -2, 1, 1, 1]],
    [3, 4],
    parts(1, 1, 1, 2, 3),
    'owl',
    CHAIN,
  ),
  level(
    'The long way',
    [
      [6, 0],
      [6, 8],
      [2, 5],
      [2, 8],
      [6, 2],
      [6, 5],
    ],
    [[1, 1, 1, 1, 1]],
    [4, 4],
    parts(1, 1, 1, 2, 2),
    'lighthouse',
    CHAIN,
  ),
  level(
    'Last of all',
    [
      [-6, 5],
      [-4, 7],
      [-4, 3],
      [-1, 7],
      [-6, 3],
      [-1, 3],
      [0, 1],
    ],
    [[1, -2, 1, 1, 1]],
    [-3, 3.75],
    parts(1, 1, 1, 2, 2, 2),
    {
      kind: 'trains',
      scale: 0.6,
      red: [chain(8, 8, [-5.69, 0.02]), teeth(14, 22, [-4.38, -0.31])],
      blue: [chain(6, 12, [-2.31, -0.59]), teeth(14, 22, [-3.58, -0.12])],
    },
    CHAIN,
  ),
];
