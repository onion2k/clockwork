/**
 * Two wheels that tick, and take turns (plans/chapters.md): four to a plate at the fewest and nine at the most. Each of the four
 * pairs is on two levels, four apart, and there is room for one where they meet. On all but the first a train of whole wheels can
 * have both going at once, so that it is seen what they have to wait for.
 */
import type { Level } from '../level';
import { BELT, CHAIN, level, parts, turns as taking, TURNS } from './making';

export const turns: readonly Level[] = [
  level(
    'After you',
    [
      [0, 0],
      [0, 3],
      [4, 3],
      [0, -3],
      [4, -3],
    ],
    [
      [2, 1, 4, 1, 2],
      [4, 1, 4, 1, 2],
    ],
    [2, 0],
    parts(2, 2),
    taking('bridge'),
    { ...TURNS, tells: 'Take turns: tap a ticking wheel to turn it' },
  ),
  level(
    'Table for two',
    [
      [0, 0],
      [3, 3],
      [3, -3],
      [0, 3],
      [0, -3],
      [3, 0],
    ],
    [
      [1, 1, 2, 1, 1],
      [2, 1, 2, 1, 1],
    ],
    [1, 0],
    parts(2, 2),
    taking('door'),
    TURNS,
  ),
  level(
    'Early bird',
    [
      [0, 0],
      [-1, -3],
      [2, 3],
      [2, 0],
      [2, -3],
      [-2, 0],
      [-2, 3],
    ],
    [
      [1, -1, 2, 1, 1],
      [2, -1, 4, 1, 2],
    ],
    [0, 0],
    parts(1, 1, 2, 2),
    taking('nest'),
    TURNS,
  ),
  level(
    'Thin ice',
    [
      [0, 0],
      [-4, 0],
      [-3, 3],
      [0, -3],
      [0, 3],
      [-4, -3],
      [-2, 0],
    ],
    [
      [1, -1, 4, 0, 1],
      [2, 1, 2, 1, 1],
    ],
    [-2, 0],
    parts(1, 2, 2, 2),
    taking('icehole'),
    { ...BELT, ...TURNS },
  ),
  level(
    'The high pass',
    [
      [0, 0],
      [3, 1],
      [-3, 3],
      [-2, 0],
      [-2, -3],
      [0, 3],
      [2, -3],
      [3, 3],
    ],
    [
      [1, -1, 4, 0, 1],
      [2, 1, 2, 1, 1],
    ],
    [0, 0],
    parts(1, 1, 2, 2, 2),
    taking('bridge'),
    { ...CHAIN, ...TURNS },
  ),
  level(
    'No room for two',
    [
      [0, 0],
      [-4, 3],
      [-3, -1],
      [0, 3],
      [-3, -3],
      [0, -3],
      [-5, -3],
    ],
    [
      [1, 1, 4, 1, 2],
      [2, 1, 2, 0, 1],
    ],
    [-2, 0],
    parts(1, 1, 1, 2, 2),
    taking('door'),
    { ...BELT, ...TURNS },
  ),
  level(
    'Two in the bush',
    [
      [0, 0],
      [-5, -3],
      [-3, 3],
      [0, -3],
      [0, 3],
      [-3, -3],
      [-3, -1],
    ],
    [
      [1, -1, 2, 0, 1],
      [2, 1, 2, 1, 1],
    ],
    [-2, 0],
    parts(1, 1, 1, 2, 2),
    taking('nest'),
    { ...CHAIN, ...TURNS },
  ),
  level(
    'In at the deep end',
    [
      [0, 0],
      [5, -1],
      [3, 0],
      [0, -3],
      [0, 3],
      [3, -3],
      [5, -3],
      [4, 3],
    ],
    [
      [1, 1, 2, 1, 1],
      [2, -1, 4, 0, 1],
    ],
    [2, 0],
    parts(1, 1, 1, 2, 2, 2),
    taking('icehole'),
    { ...BELT, ...TURNS },
  ),
];
