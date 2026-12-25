/**
 * The levels, as data, in the order they are played. They were found by
 * search, and plans/dials.md says what was looked for. Every one goes through
 * the reader, so that a level that will not do stops the game, and the tests,
 * by name.
 *
 * Each has a toy, which its dials drive: plans/mechanisms.md says which was given which.
 *
 * The holes are the spring's, then the dials', then the rest. A level is kept
 * in the save by its id, which is made from its name, so a level that is
 * renamed is a new level to an old save.
 */
import { readLevel, type Level, type Point, type Size, type Tier, type ToyKind, type Tray } from './level';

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
  toy: ToyKind,
  more: More = {},
): Level {
  return readLevel({
    id: name.toLowerCase().replaceAll(' ', '-'),
    name,
    holes,
    dials: dials.map(([hole, n, d, tier, size]) => ({ hole, want: { n, d }, tier, size })),
    middle,
    tray,
    toy,
    ...more,
  });
}

const parts = (...sizes: Size[]): Tray => ({ kind: 'parts', sizes });
/** One to a level, where there is one at all. */
const CHAIN: More = { chains: 1 };
const budget: Tray = { kind: 'budget', par: 4, cap: 8 };

export const LEVELS: readonly Level[] = [
  level(
    'The gap',
    [
      [0, 0],
      [3, 4],
      [3, 0],
    ],
    [[1, 1, 2, 0, 2]],
    [2, 2],
    parts(2),
    'bell',
    { tells: 'Drag the wheel into the hole' },
  ),
  level(
    'Round about',
    [
      [3, 4],
      [5, 1],
      [5, 4],
      [1, 1],
      [1, 4],
    ],
    [[1, -1, 2, 0, 2]],
    [3, 3.5],
    parts(1, 2),
    'carousel',
    { tells: 'Keep the white hand in the gold frame' },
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
    { tells: 'Each wheel turns the next the other way' },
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
    [0, 3],
    parts(),
    'planets',
    { ...CHAIN, tells: 'Drag the chain round both wheels' },
  ),
  level(
    'High wire',
    [
      [2, 7],
      [2, 1],
      [2, 4],
    ],
    [[1, -1, 2, 1, 1]],
    [2, 4],
    parts(1, 2),
    'butterfly',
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
      [6, 5],
      [4, 7],
      [4, 3],
      [1, 7],
      [6, 3],
      [1, 3],
      [0, 1],
    ],
    [[1, -2, 1, 1, 1]],
    [3, 4],
    parts(1, 1, 1, 2, 2, 2),
    'ship',
    CHAIN,
  ),
];
