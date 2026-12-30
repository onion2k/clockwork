/**
 * The spring's wheel changes over at each end of a run, so that the same plate has to take somebody out and bring them home
 * (plans/chapters.md). They go from few pieces to many. There are no more plates of it to be had that are not one of these
 * again, so it is as long as it can be; three of them run, each on two.
 */
import type { Level } from '../level';
import { BELT, CHAIN, level, parts, runs } from './making';

export const errands: readonly Level[] = [
  level(
    'Fetch',
    [
      [0, 0],
      [2, 4],
      [2, 0],
      [2, 2],
      [4, 0],
      [4, 2],
    ],
    [[1, -1, 1, 0, 1]],
    [2.9, -0.3],
    parts(1, 1, 1, 3),
    runs('dog', [20, 10], -0.8, -2.6),
    { back: [1, 3], tells: 'Out and back: tap red to change it over' },
  ),
  level(
    'Rooting about',
    [
      [0, 0],
      [6, 4],
      [3, 0],
      [3, 4],
      [0, 2],
      [0, 4],
    ],
    [[1, -1, 1, 0, 1]],
    [2.9, 0.7],
    parts(1, 1, 2, 2, 2),
    runs('mole', [18, 10], 0, -1),
    { back: [1, 1] },
  ),
  level(
    'The long way home',
    [
      [0, 0],
      [1, -6],
      [0, -3],
      [-4, -3],
      [-2, 0],
      [-4, 0],
    ],
    [[1, -1, 2, 1, 1]],
    [-2.1, -4.3],
    parts(1, 1, 1, 1, 2, 2),
    runs('bear', [25, 10], 0, -1),
    { ...BELT, back: [1, 2] },
  ),
  level(
    'Good dog',
    [
      [0, 0],
      [6, 2],
      [3, 0],
      [0, 2],
      [0, 4],
      [3, 4],
    ],
    [[1, -1, 2, 1, 1]],
    [2.9, 0.7],
    parts(1, 1, 1, 2, 2, 2),
    runs('dog', [25, 10], 0, -1),
    { ...CHAIN, back: [1, 2] },
  ),
  level(
    'Dig deep',
    [
      [0, 0],
      [-6, 1],
      [0, 2],
      [-3, 2],
      [0, -2],
      [-3, -2],
    ],
    [[1, -1, 2, 1, 1]],
    [-2.9, -1.3],
    parts(1, 1, 1, 2, 2, 2),
    runs('mole', [25, 10], 0, 1.8),
    { ...BELT, back: [1, 2] },
  ),
  level(
    'Sticky paws',
    [
      [0, 0],
      [4, 2],
      [0, 2],
      [2, 2],
      [0, -3],
      [4, -1],
    ],
    [[1, -1, 1, 1, 1]],
    [1.9, -2.3],
    parts(1, 1, 1, 1, 2, 2, 2),
    runs('bear', [20, 10], 0.8, 1),
    { ...CHAIN, back: [1, 2] },
  ),
];
