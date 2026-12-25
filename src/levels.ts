/**
 * The levels, as data, in the order they are played. They were found by
 * search, and plans/dials.md and plans/differentials.md say what was looked
 * for. Every one goes through
 * the reader, so that a level that will not do stops the game, and the tests,
 * by name.
 *
 * The holes are the spring's, then the dials', then the rest. A level is kept
 * in the save by its id, which is made from its name, so a level that is
 * renamed is a new level to an old save.
 */
import { readLevel, type Level, type Point, type Size, type Tier, type Tray } from './level';

/**
 * A dial's hole, the speed wanted of it as a top and a bottom, the tier and size of the wheel it comes with, and the
 * size of a second over that where it has two.
 */
type Want = [hole: number, n: number, d: number, tier: Tier, size: Size, over?: Size];

/** What only some levels have: a chain, and something to tell a new player. */
interface More {
  chains?: 1;
  tells?: string;
}

function level(name: string, holes: Point[], dials: Want[], middle: Point, tray: Tray, more: More = {}): Level {
  return readLevel({
    id: name.toLowerCase().replaceAll(' ', '-'),
    name,
    holes,
    dials: dials.map(([hole, n, d, tier, size, over]) => ({ hole, want: { n, d }, tier, size, over })),
    middle,
    tray,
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
    [3, 2.5],
    parts(1, 2),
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
    [3.5, 4],
    parts(1, 1, 2),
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
    [2, 4.5],
    parts(1, 1, 2),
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
    { tells: 'Any wheels you like, as few as you can' },
  ),
  level(
    'Opposite ways',
    [
      [4, 1],
      [4, 6],
      [4, 4],
      [1, 4],
      [1, 6],
      [1, 1],
    ],
    [
      [1, 2, 1, 1, 1],
      [2, -2, 1, 1, 1],
    ],
    [2.5, 3.5],
    budget,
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
    [4, 4.5],
    parts(1, 1, 1, 2),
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
  ),
  level(
    'Big wheels',
    [
      [6, 1],
      [6, 3],
      [2, 1],
      [2, 5],
      [4, 1],
      [0, 3],
      [6, 5],
    ],
    [[1, -1, 1, 1, 1]],
    [3, 3],
    parts(1, 1, 1, 3, 3),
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
    CHAIN,
  ),
  level(
    'Two for one',
    [
      [6, 1],
      [6, 5],
      [3, 1],
      [0, 1],
      [3, 5],
    ],
    [
      [1, -1, 1, 1, 1],
      [2, -1, 2, 1, 2],
    ],
    [3, 3],
    parts(1, 1, 2),
    CHAIN,
  ),
  level(
    'The short cut',
    [
      [6, 4],
      [6, 0],
      [2, 4],
      [0, 0],
      [2, 0],
    ],
    [[1, -1, 1, 1, 1]],
    [3, 2],
    parts(1, 1, 1, 2, 3),
    CHAIN,
  ),
  level(
    'Both ways',
    [
      [7, 7],
      [3, 8],
      [1, 8],
      [5, 0],
      [3, 4],
      [3, 0],
    ],
    [
      [1, -1, 1, 1, 1],
      [2, 1, 1, 1, 1],
    ],
    [4, 4],
    parts(1, 1, 1, 2, 3),
    CHAIN,
  ),
  level(
    'The big four',
    [
      [0, 0],
      [6, 8],
      [0, 2],
      [1, 6],
      [3, 4],
      [4, 2],
    ],
    [[1, -1, 1, 1, 1]],
    [3, 4],
    parts(1, 2, 2, 3, 3, 4),
    CHAIN,
  ),
  level(
    'Hand to hand',
    [
      [0, 2],
      [6, 4],
      [6, 0],
      [0, 4],
      [3, 0],
      [3, 4],
    ],
    [[1, 1, 1, 1, 1]],
    [3, 2],
    parts(1, 1, 1, 2, 2, 3),
    CHAIN,
  ),
  level(
    'The last link',
    [
      [0, 8],
      [6, 2],
      [2, 6],
      [5, 8],
      [2, 8],
      [3, 2],
      [2, 4],
    ],
    [[1, -1, 2, 1, 1]],
    [3, 5],
    parts(1, 1, 1, 2, 2, 2, 3),
    CHAIN,
  ),
  // a dial with two wheels
  level(
    'In between',
    [
      [0, 4],
      [4, 4],
      [4, 0],
      [0, 2],
    ],
    [[1, -2, 3, 0, 3, 2]],
    [3, 2.5],
    parts(1, 2),
    // the one plate that opens with something turning: that the other of the two is still says that they are not joined
    { tells: 'Its two wheels are not joined: turn both' },
  ),
  level(
    'One at rest',
    [
      [2, 2],
      [0, 4],
      [0, 0],
      [2, 0],
      [0, 2],
    ],
    [[1, -1, 2, 0, 1, 2]],
    [1, 2],
    parts(1, 1, 2),
    { tells: 'One of the two alone turns it half as fast' },
  ),
  level(
    'Tug of war',
    [
      [2, 8],
      [2, 2],
      [0, 4],
      [2, 6],
      [0, 0],
      [2, 4],
    ],
    [[1, -1, 3, 0, 1, 3]],
    [1, 4],
    parts(1, 1, 1),
    { tells: 'The hand goes halfway between its two' },
  ),
  level(
    'Crossed',
    [
      [0, 3],
      [4, 0],
      [2, 3],
      [0, 0],
    ],
    [[1, -1, 4, 0, 2, 1]],
    [2, 1.5],
    parts(1, 1, 2),
    CHAIN,
  ),
  level(
    'Middle ground',
    [
      [0, 0],
      [2, 4],
      [5, 4],
      [2, 0],
      [5, 0],
      [6, 2],
      [2, 2],
    ],
    [[1, 1, 3, 0, 1, 3]],
    [3, 2],
    parts(1, 1, 1, 2, 2, 2),
  ),
  level(
    'Fair shares',
    [
      [6, 0],
      [3, 6],
      [6, 4],
      [3, 0],
      [0, 4],
      [6, 2],
      [3, 3],
      [6, 6],
    ],
    [
      [1, -5, 4, 0, 2, 1],
      [2, -1, 1, 0, 1],
    ],
    [3, 3],
    parts(1, 1, 1, 2, 2),
  ),
  level(
    'The slow hand',
    [
      [3, 6],
      [0, 0],
      [4, 0],
      [2, 3],
      [0, 3],
      [0, 6],
    ],
    [[1, 1, 4, 0, 1, 2]],
    [2, 3],
    parts(1, 1, 2, 2, 2),
    CHAIN,
  ),
  level(
    'Split the difference',
    [
      [3, 0],
      [4, 6],
      [2, 3],
      [0, 3],
      [4, 3],
      [0, 0],
    ],
    [[1, 3, 4, 0, 2, 1]],
    [2, 3],
    parts(1, 1, 1, 2, 2, 2),
    CHAIN,
  ),
];
