/** With a belt that crosses itself, and turns its two wheels opposite ways, and then with all that came before it: a chain or a belt, and wheels that will not come off. */
import type { Level } from '../level';
import { BELT, CHAIN, chain, level, parts, rust, stage, teeth } from './making';

export const together: readonly Level[] = [
  level(
    'Crossed over',
    [
      [0, 0],
      [5, 0],
    ],
    [[1, -1, 1, 0, 1]],
    [2.5, -3],
    parts(),
    stage('horse', 1.2, [2.5, -4.8], [12, 6], [12, 6], [1, 1]),
    { ...BELT, tells: 'Crossed, it turns them opposite ways' },
  ),
  level(
    'The other way about',
    [
      [4, 2],
      [2, 4],
      [6, 2],
      [6, 4],
    ],
    [[1, -1, 2, 1, 2]],
    [4, 6],
    parts(1, 1, 1, 2),
    {
      kind: 'trains',
      scale: 1.05,
      red: [chain(14, 14, [1.02, 8.44]), teeth(12, 24, [3.16, 9.44])],
      blue: [chain(12, 6, [6.8, 8.12]), teeth(12, 24, [4.65, 9.1])],
    },
    BELT,
  ),
  level(
    'Hand in hand',
    [
      [4, 5],
      [1, 5],
      [1, 2],
      [4, 2],
    ],
    [[1, 1, 1, 1, 1]],
    [2.5, 5],
    parts(1, 2, 2),
    stage('smiths', 0.95, [2.74, 8.46], [8, 6], [8, 6], [2, 2]),
    { ...BELT, rusted: [rust(2, 0, 1)] },
  ),
  level(
    'Both sides',
    [
      [2, 7],
      [4, 7],
      [6, 4],
      [6, 7],
      [2, 4],
    ],
    [[1, -2, 1, 1, 1]],
    [4, 3],
    parts(1, 1, 2, 2),
    stage('mouse', 1.15, [4.8, -0.4], [12, 6], [6, 6], [1, 1], 'flipped'),
    { ...CHAIN, rusted: [rust(2, 0, 2)] },
  ),
  level(
    'Tight corner',
    [
      [5, 6],
      [0, 5],
      [0, 3],
      [5, 3],
      [2, 3],
    ],
    [[1, -1, 2, 0, 1]],
    [3, 6],
    parts(1, 1, 1, 2),
    stage('bears', 1.2, [3, 8.4], [8, 6], [16, 6], [2, 2]),
    { ...BELT, rusted: [rust(2, 0, 1)] },
  ),
  level(
    'The last word',
    [
      [6, 8],
      [0, 6],
      [6, 4],
      [0, 8],
      [3, 6],
      [3, 8],
    ],
    [[1, -2, 1, 1, 1]],
    [3, 5.5],
    parts(1, 1, 2),
    stage('serpent', 1.05, [2.2, 1.9], [12, 6], [6, 6], [1, 1]),
    { ...BELT, rusted: [rust(2, 0, 1), rust(3, 0, 1)] },
  ),
];
