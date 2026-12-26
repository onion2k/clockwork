/**
 * The levels that the first of the machines were made for, with those machines yet: cakes under cherries, two trains, a
 * cuckoo, a frog and two smiths. The game's own draw in chalk now, and these are the tests', so that what is held of a
 * machine does not go when a level changes to another. Their answers are found when they are asked for (`contentOf`).
 */
import type { Level } from '../src/level';
import { chain, level, parts, stage, teeth } from '../src/chapters/making';

export const MACHINES: readonly Level[] = [
  level(
    'The gap',
    [
      [0, 0],
      [-4, 3],
      [0, 3],
    ],
    [[1, 1, 2, 0, 2]],
    [-2, -0.25],
    parts(2),
    {
      kind: 'cakes',
      scale: 1.1,
      hands: 6,
      apart: 3,
      sprocket: 8,
      long: 10,
      belt: [chain(12, 8, [-4.4, -4.46])],
      star: [chain(8, 6, [-4.15, -1.83]), teeth(8, 8, [-3.05, -1.79])],
    },
    { tells: 'Drag the wheel into the hole' },
  ),
  level(
    'Round about',
    [
      [3, -4],
      [5, -1],
      [5, -4],
      [1, -1],
      [1, -4],
    ],
    [[1, -1, 2, 0, 2]],
    [3, -4.25],
    parts(1, 2),
    {
      kind: 'trains',
      scale: 0.9,
      red: [chain(8, 8, [0.2, -6.83]), teeth(16, 22, [2.08, -7.85])],
      blue: [chain(12, 6, [5.31, -7.78]), teeth(16, 22, [3.25, -7.21])],
    },
    { tells: 'Neither train should have to stop' },
  ),
  level(
    'Odd and even',
    [
      [6, -2],
      [2, -5],
      [4, -2],
      [6, -5],
      [2, -2],
    ],
    [[1, -1, 2, 0, 2]],
    [4, -1.75],
    parts(1, 1, 2),
    stage('cuckoo', 0.85, [4.6, 1.87], [16, 6], [16, 6], [1, 2], 'flipped'),
  ),
  level(
    'Piggyback',
    [
      [0, 0],
      [3, -3],
      [0, -3],
    ],
    [[1, 1, 4, 1, 2]],
    [2, 0.25],
    parts(1, 2),
    stage('frog', 1.1, [1.97, 3.4], [12, 6], [16, 6], [1, 3], 'flipped'),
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
    [2, 7.25],
    parts(1, 1, 2),
    stage('smiths', 1, [1.75, 10.59], [12, 8], [12, 6], [2, 3], 'flipped'),
    { tells: 'Each wheel turns the next the other way' },
  ),
];

/** One of them by its name; a test that names one that is not there is wrong. */
export function machine(id: string): Level {
  const found = MACHINES.find((l) => l.id === id);
  if (!found) throw new Error(`no machine called ${id}`);
  return found;
}
