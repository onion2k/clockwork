/** With a chain, which turns two wheels the same way over any distance. */
import type { Level } from '../level';
import { CHAIN, chain, level, parts, stage, teeth } from './making';

export const linked: readonly Level[] = [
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
    'Two for one',
    [
      [4, 0],
      [0, 4],
      [4, 7],
      [4, 4],
      [0, 7],
    ],
    [
      [1, -1, 1, 1, 1],
      [2, -1, 2, 1, 2],
    ],
    [2, 4],
    parts(1, 1, 2),
    'owl',
    CHAIN,
  ),
  level(
    'Second helping',
    [
      [6, 7],
      [1, 4],
      [4, 6],
      [3, 4],
      [1, 6],
      [6, 4],
    ],
    [[1, 2, 1, 0, 1]],
    [4, 3],
    parts(1, 1, 1, 2),
    stage('frog', 1.05, [3.86, -0.29], [12, 6], [6, 6], [1, 1]),
    CHAIN,
  ),
  level(
    'The long way',
    [
      [5, 3],
      [2, 5],
      [3, 3],
      [0, 3],
      [0, 0],
      [2, 0],
      [0, 6],
    ],
    [[1, 1, 1, 1, 1]],
    [2, 3.5],
    parts(1, 1, 1, 1, 2),
    'lighthouse',
    { ...CHAIN, tells: 'A chain can go on the upper wheels' },
  ),
  level(
    'Last of all',
    [
      [5, 3],
      [0, 0],
      [5, 5],
      [0, 5],
      [0, 2],
      [3, 5],
    ],
    [[1, -2, 1, 1, 1]],
    [2, 3],
    parts(1, 1, 1, 1, 1, 2),
    {
      kind: 'trains',
      scale: 1,
      red: [chain(8, 8, [1.27, -0.68]), teeth(14, 22, [3.49, -0.35])],
      blue: [chain(6, 12, [6.86, 0.54]), teeth(14, 22, [4.61, 0.45])],
    },
    { ...CHAIN, tells: 'Neither train should have to stop' },
  ),
];
