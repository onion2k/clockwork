/**
 * Two wheels to bring right on one plate, a blue one and a yellow, each of which works its own part of one machine
 * (plans/pair.md). The train has to branch, and either of them can be got right while the other goes wrong, so that there is
 * something to keep and something to put right. They go from few pieces to many, and none of the three machines puts on the
 * same show twice.
 */
import type { Level } from '../level';
import { BELT, CHAIN, level, parts, trio } from './making';

export const pair: readonly Level[] = [
  level(
    'Strike up',
    [
      [4, 7],
      [0, 7],
      [1, 0],
      [4, 4],
      [0, 4],
      [2, 7],
    ],
    [
      [1, -1, 1, 0, 1],
      [2, -1, 2, 1, 2],
    ],
    [2, 3],
    parts(1, 2, 2, 2),
    trio('band', 'march'),
    { ...CHAIN, tells: 'Two wheels to bring right: blue and yellow' },
  ),
  level(
    'Flip side',
    [
      [0, 2],
      [6, 4],
      [1, 0],
      [3, 2],
      [3, 6],
      [6, 6],
      [6, 2],
    ],
    [
      [1, 1, 1, 0, 1],
      [2, 1, 2, 1, 1],
    ],
    [3, 3.5],
    parts(1, 1, 1, 2, 2),
    trio('fry', 'pancakes'),
    CHAIN,
  ),
  level(
    'Big top',
    [
      [5, 3],
      [0, 6],
      [1, 0],
      [3, 3],
      [3, 6],
      [5, 0],
      [1, 3],
      [5, 6],
    ],
    [
      [1, -1, 1, 1, 1],
      [2, 1, 2, 0, 2],
    ],
    [3, 3],
    parts(1, 1, 1, 2, 2),
    trio('swings', 'circus'),
  ),
  level(
    'Serenade',
    [
      [2, 2],
      [5, 0],
      [4, 5],
      [0, 2],
      [0, 0],
      [4, 2],
      [0, 5],
    ],
    [
      [1, -2, 1, 1, 1],
      [2, 1, 2, 0, 2],
    ],
    [2, 2.5],
    parts(1, 1, 1, 2, 2, 3),
    trio('band', 'serenade'),
    BELT,
  ),
  level(
    'Hold the mustard',
    [
      [4, 7],
      [0, 0],
      [6, 5],
      [1, 7],
      [1, 3],
      [4, 3],
      [6, 7],
      [6, 3],
      [4, 1],
    ],
    [
      [1, -2, 1, 1, 1],
      [2, 1, 1, 0, 1],
    ],
    [3, 4],
    parts(1, 1, 1, 2, 2, 2, 2),
    trio('fry', 'burgers'),
    CHAIN,
  ),
  level(
    'To and fro',
    [
      [3, 2],
      [0, 1],
      [0, 8],
      [3, 4],
      [0, 4],
      [3, 6],
      [3, 0],
      [0, 6],
      [2, 8],
      [5, 4],
    ],
    [
      [1, -1, 4, 1, 2],
      [2, -2, 1, 1, 1],
    ],
    [2, 4],
    parts(1, 1, 1, 1, 2, 2),
    trio('swings', 'orchard'),
    BELT,
  ),
];
