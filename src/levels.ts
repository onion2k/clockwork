/**
 * The first ten levels, as data, in the order they are played: the table in
 * plans/clockwork.md. Every one goes through the reader, so that a level that
 * will not do stops the game, and the tests, by name.
 *
 * The holes are the spring's, then the dials', then the rest. A level is kept
 * in the save by its id, which is made from its name, so a level that is
 * renamed is a new level to an old save.
 */
import { readLevel, type Level, type Point, type Size, type Tray } from './level';

/** A dial's hole, and the speed wanted of it as a top and a bottom. */
type Want = [hole: number, n: number, d: number];

function level(name: string, holes: Point[], dials: Want[], middle: Point, tray: Tray): Level {
  return readLevel({
    id: name.toLowerCase().replaceAll(' ', '-'),
    name,
    holes,
    dials: dials.map(([hole, n, d]) => ({ hole, want: { n, d } })),
    middle,
    tray,
  });
}

const parts = (...sizes: Size[]): Tray => ({ kind: 'parts', sizes });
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
];
