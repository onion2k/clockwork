/**
 * The wheel that ticks, with wheels alone, from two pieces up: it has a film to stop, a picture at a time, for the light to
 * be on each. There is a film to a level, and every machine that has to stop stands on a board beside its plate, but for the
 * stamp. The puzzles are of those that plans/rough/stamp-search.ts found, no two of them more than half alike.
 */
import type { Level } from '../level';
import { beside, level, parts, ticks } from './making';

export const show: readonly Level[] = [
  level(
    'Curtain up',
    [
      [3, 0],
      [0, 3],
      [0, 0],
    ],
    [[1, 1, 2, 1, 1]],
    [1, 1],
    parts(2, 2, 2),
    beside('show', 'flower'),
    { ...ticks(1), tells: 'The wheel with a gap goes on top of another' },
  ),
  level(
    'Popcorn',
    [
      [4, 5],
      [0, 0],
      [4, 3],
      [4, 0],
    ],
    [[1, -1, 4, 1, 2]],
    [2, 2],
    parts(1, 1, 2),
    beside('show', 'balloon'),
    ticks(1),
  ),
  level(
    'Slow motion',
    [
      [6, 4],
      [2, 0],
      [4, 4],
      [2, 4],
      [0, 4],
      [5, 0],
    ],
    [[1, -1, 2, 1, 2]],
    [3, 2],
    parts(1, 1, 2, 3),
    beside('show', 'snowman'),
    ticks(2),
  ),
  level(
    'Double bill',
    [
      [6, 0],
      [2, 6],
      [6, 2],
      [2, 2],
      [5, 6],
      [0, 6],
    ],
    [[1, 1, 2, 1, 1]],
    [3, 3.5],
    parts(1, 1, 2, 2, 3),
    beside('show', 'horse'),
    ticks(1),
  ),
  level(
    'The big picture',
    [
      [0, 0],
      [0, 6],
      [0, 3],
      [4, 3],
      [4, 6],
      [4, 0],
      [2, 0],
    ],
    [[1, 1, 2, 1, 2]],
    [2, 3.5],
    parts(1, 1, 1, 2, 2),
    beside('show', 'rocket'),
    ticks(2),
  ),
  level(
    'Final reel',
    [
      [0, 0],
      [6, 6],
      [3, 0],
      [3, 4],
      [6, 4],
      [3, 2],
      [0, 2],
      [6, 2],
    ],
    [[1, 1, 2, 0, 1]],
    [3, 2.5],
    parts(1, 1, 1, 1, 2, 2),
    beside('show', 'frog'),
    ticks(1),
  ),
];
