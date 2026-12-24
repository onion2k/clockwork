/**
 * The levels, as data, in the order they are played: the tables in
 * plans/clockwork.md and plans/chains.md. Every one goes through the reader, so that a level that
 * will not do stops the game, and the tests, by name.
 *
 * The holes are the spring's, then the dials', then the rest. A level is kept
 * in the save by its id, which is made from its name, so a level that is
 * renamed is a new level to an old save.
 */
import { readLevel, type Level, type Point, type Size, type Tray } from './level';

/** A dial's hole, and the speed wanted of it as a top and a bottom. */
type Want = [hole: number, n: number, d: number];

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
    dials: dials.map(([hole, n, d]) => ({ hole, want: { n, d } })),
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
    'First turn',
    [
      [0, 0],
      [3, 0],
    ],
    [[1, -1, 2]],
    [1.5, 0],
    parts(2),
    { tells: 'Drag the wheel onto the dial' },
  ),
  level(
    'Turn back',
    [
      [0, 0],
      [2, 2],
      [2, 0],
    ],
    [[1, 1, 1]],
    [1, 1],
    parts(1, 1),
    { tells: 'Keep the white hand in the gold frame' },
  ),
  level(
    'Big in the middle',
    [
      [0, 0],
      [4, 4],
      [4, 0],
    ],
    [[1, 1, 1]],
    [3, 2],
    parts(1, 3),
    { tells: 'Each wheel turns the next the other way' },
  ),
  level(
    'Two on one',
    [
      [3, 3],
      [0, 0],
      [0, 3],
    ],
    [[1, 1, 4]],
    [1.5, 1.5],
    parts(1, 2, 2),
    { tells: 'A wheel can sit on top of another' },
  ),
  level(
    'Four holes',
    [
      [0, 0],
      [3, 4],
      [3, 0],
      [0, 4],
    ],
    [[1, 1, 6]],
    [2, 2],
    parts(1, 2, 3),
  ),
  level(
    'Locked',
    [
      [0, 0],
      [0, 4],
      [3, 0],
      [3, 4],
    ],
    [[1, 1, 3]],
    [1, 2],
    parts(2, 2, 3),
  ),
  level(
    'Your own way',
    [
      [6, 5],
      [2, 1],
      [4, 5],
      [2, 5],
      [0, 5],
    ],
    [[1, -1, 3]],
    [3, 3],
    budget,
    { tells: 'Any wheels you like, as few as you can' },
  ),
  level(
    'Two hands',
    [
      [6, 3],
      [2, 3],
      [2, 7],
      [5, 7],
      [4, 3],
      [0, 7],
    ],
    [
      [1, 1, 1],
      [2, -1, 3],
    ],
    [3, 5],
    budget,
  ),
  level(
    'Fast and slow',
    [
      [0, 7],
      [1, 3],
      [4, 3],
      [6, 4],
      [2, 7],
      [4, 7],
    ],
    [
      [1, 2, 1],
      [2, -1, 1],
    ],
    [3, 5],
    parts(1, 1, 1, 2, 2, 2, 3),
    { tells: 'There is more here than you need' },
  ),
  level(
    'Nothing obvious',
    [
      [5, 8],
      [2, 8],
      [5, 6],
      [2, 4],
      [5, 4],
      [6, 2],
    ],
    [[1, 1, 2]],
    [4, 5],
    parts(1, 1, 2, 2, 2, 3),
  ),
  level(
    'Twice the speed',
    [
      [0, 3],
      [1, 7],
      [4, 7],
      [2, 3],
      [6, 6],
      [4, 3],
    ],
    [[1, 2, 1]],
    [3, 5],
    parts(1, 1, 1, 2, 2, 3),
  ),
  level(
    'The long way',
    [
      [1, 7],
      [4, 7],
      [1, 3],
      [4, 3],
      [1, 5],
      [0, 1],
    ],
    [[1, 1, 2]],
    [2, 4],
    parts(1, 1, 2, 2, 2, 3),
  ),
  level(
    'Crossing',
    [
      [0, 5],
      [4, 2],
      [4, 8],
      [2, 5],
      [0, 8],
      [0, 2],
      [4, 5],
    ],
    [
      [1, -1, 2],
      [2, 1, 2],
    ],
    [2, 5],
    parts(1, 1, 1, 2, 2, 2),
  ),
  level(
    'Three quarters',
    [
      [0, 2],
      [4, 2],
      [4, 6],
      [1, 4],
      [6, 2],
      [2, 2],
      [1, 6],
    ],
    [
      [1, 1, 1],
      [2, 3, 4],
    ],
    [3, 4],
    parts(1, 1, 1, 2, 2, 3, 3),
  ),
  // the chain
  level(
    'A long reach',
    [
      [0, 0],
      [0, 5],
    ],
    [[1, 1, 1]],
    [0, 2.5],
    parts(1),
    { ...CHAIN, tells: 'First the wheel, then the chain round both' },
  ),
  level(
    'Out of reach',
    [
      [2, 1],
      [5, 6],
      [2, 3],
      [5, 3],
    ],
    [[1, -2, 1]],
    [3.5, 3.5],
    parts(1, 1, 2),
    CHAIN,
  ),
  level(
    'Upstairs',
    [
      [1, 2],
      [1, 8],
      [1, 5],
      [4, 2],
    ],
    [[1, -1, 4]],
    [2.5, 5],
    parts(1, 2, 2),
    { ...CHAIN, tells: 'A chain can go on the upper wheels' },
  ),
  level(
    'Two ways at once',
    [
      [0, 7],
      [0, 4],
      [3, 4],
      [3, 7],
      [0, 1],
    ],
    [
      [1, -1, 1],
      [2, 1, 1],
    ],
    [1.5, 4],
    parts(1, 1, 2, 2),
    CHAIN,
  ),
  level(
    'Round the dial',
    [
      [4, 4],
      [1, 1],
      [1, 4],
      [4, 1],
      [1, 7],
    ],
    [
      [1, 1, 2],
      [2, -1, 2],
    ],
    [2.5, 4],
    parts(1, 1, 2, 2),
    CHAIN,
  ),
  level(
    'Down and back',
    [
      [1, 7],
      [2, 2],
      [5, 2],
      [5, 7],
      [7, 7],
      [3, 8],
    ],
    [
      [1, -1, 2],
      [2, 1, 1],
    ],
    [4, 5],
    parts(1, 2, 2, 2, 3, 3),
    CHAIN,
  ),
  level(
    'Three for one',
    [
      [7, 2],
      [3, 7],
      [1, 1],
      [6, 7],
      [5, 2],
      [3, 2],
    ],
    [[1, 2, 1]],
    [4, 4],
    parts(1, 1, 2, 2, 3, 3),
    CHAIN,
  ),
  level(
    'Three times',
    [
      [0, 4],
      [4, 0],
      [1, 0],
      [0, 2],
      [4, 4],
      [6, 4],
    ],
    [[1, 3, 1]],
    [3, 2],
    parts(1, 1, 2, 2, 3),
    CHAIN,
  ),
];
