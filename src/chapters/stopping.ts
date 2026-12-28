/**
 * A wheel that ticks, and the first thing there was for it to stop: a belt of biscuits, each to stand under a sifter of sugar
 * while that is down (plans/stamp.md). They were found by plans/rough/stamp-search.ts, and all but _Sugar rush_ were tried
 * before they came here. This is the one of those machines that is let into the plate.
 */
import type { Level } from '../level';
import { BELT, CHAIN, level, parts, stamp, ticks } from './making';

export const stopping: readonly Level[] = [
  level(
    'Wait for it',
    [
      [2, 3],
      [0, 3],
      [4, 0],
      [0, 0],
      [2, 0],
    ],
    [[1, 1, 1, 1, 1]],
    [2, -0.5],
    parts(1, 2, 2, 2),
    stamp(1.2, [1.8, -4.7], [12, 12], [12, 12], 2),
    { ...CHAIN, ...ticks(2) },
  ),
  level(
    'Fresh batch',
    [
      [4, 3],
      [0, 6],
      [4, 0],
      [0, 0],
      [0, 3],
      [2, 3],
    ],
    [[1, 1, 1, 1, 1]],
    [2, 3],
    parts(1, 1, 2, 2, 2),
    stamp(1.05, [3.4, 6], [12, 12], [8, 8], 2),
    ticks(2),
  ),
  level(
    'Take your time',
    [
      [0, 3],
      [4, 3],
      [2, 0],
      [2, 3],
      [0, 1],
      [4, 0],
    ],
    [[1, 1, 2, 1, 1]],
    [2, -0.5],
    parts(1, 1, 2),
    stamp(1.2, [1.8, -4.7], [8, 8], [8, 8], 1),
    { ...CHAIN, ...ticks(1) },
  ),
  level(
    'Sugar rush',
    [
      [4, 6],
      [0, 0],
      [0, 5],
      [0, 2],
    ],
    [[1, -1, 1, 1, 1]],
    [2, 3],
    parts(1, 1, 2, 2),
    stamp(1.2, [3.4, 0.2], [8, 8], [8, 8], 2, 'flipped'),
    { ...BELT, ...ticks(2) },
  ),
  level(
    'Piece of cake',
    [
      [5, 0],
      [1, 6],
      [5, 2],
      [3, 2],
      [0, 2],
      [0, 0],
      [1, 8],
    ],
    [[1, -1, 1, 0, 1]],
    [3, 4],
    parts(1, 1, 1, 1, 1, 2),
    stamp(0.85, [5.4, 6.2], [8, 8], [8, 8], 2, 'flipped'),
    { ...CHAIN, ...ticks(2) },
  ),
  level(
    'Icing on the cake',
    [
      [4, 3],
      [0, 5],
      [4, 0],
      [0, 0],
      [0, 3],
    ],
    [[1, -1, 4, 0, 1]],
    [2, 3],
    parts(1, 1, 2, 2, 3),
    stamp(1.05, [3.4, 6], [8, 8], [12, 6], 1, 'flipped'),
    { ...BELT, ...ticks(1) },
  ),
];
