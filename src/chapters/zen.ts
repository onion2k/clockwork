/** Gardens with no picture in the sand to go by and nothing said of speed: a rake that goes as it should goes round every stone. */
import type { Level } from '../level';
import { BELT, CHAIN, level, parts } from './making';

export const zen: readonly Level[] = [
  level(
    'Stepping stones',
    [
      [3, 8],
      [0, 0],
      [3, 6],
      [3, 4],
      [5, 4],
    ],
    [[1, 3, 1, 1, 1]],
    [2.5, 4],
    parts(1, 1, 1, 3),
    {
      kind: 'slate',
      scale: 1.32,
      easel: true,
      spring: [36, 8],
      rim: { teeth: 16, toward: 295, by: 345 },
      sponge: 150,
      made: 'sand',
      garden: {
        stones: [
          { x: -9, y: 9, r: 4.5 },
          { x: 9, y: -9, r: 4.6 },
          { x: -9, y: -9, r: 4.6 },
          { x: 9, y: 9, r: 4.6 },
          { x: -6.5, y: 20, r: 3.1 },
        ],
        guide: 'stones',
      },
      cranks: [
        {
          chain: [16, 18],
          arm: [12, 8],
          toward: 110,
          out: 11,
          pens: [{ swing: 7, dye: 'white', across: false }],
          rakes: [{ swing: 7, wide: 4.8 }],
        },
      ],
    },
    CHAIN,
  ),
  level(
    'Still water',
    [
      [0, 0],
      [0, 6],
      [3, 0],
      [3, 4],
      [3, 6],
    ],
    [[1, -1, 4, 1, 2]],
    [1.5, 3],
    parts(1, 2, 2, 2),
    {
      kind: 'slate',
      scale: 1.32,
      easel: true,
      spring: [36, 8],
      rim: { teeth: 16, toward: 295, by: 345 },
      sponge: 150,
      made: 'sand',
      garden: {
        stones: [
          { x: -9.5, y: 0, r: 5 },
          { x: -3.5, y: 20.5, r: 4 },
          { x: 9.5, y: -0.5, r: 5 },
          { x: -2.5, y: -19.5, r: 3.5 },
          { x: 18, y: -13.5, r: 2.3 },
        ],
        guide: 'stones',
      },
      cranks: [
        {
          chain: [36, 8],
          arm: [16, 9],
          toward: 110,
          out: 11,
          pens: [{ swing: 7, dye: 'white', across: false }],
          rakes: [{ swing: 7, wide: 5.4 }],
        },
      ],
    },
    BELT,
  ),
  level(
    'The long shore',
    [
      [6, 0],
      [0, 3],
      [3, 0],
      [3, 5],
      [3, 2],
      [6, 5],
    ],
    [[1, 2, 3, 0, 1]],
    [3, 3],
    parts(1, 2, 2, 2, 3),
    {
      kind: 'roll',
      scale: 1.02,
      easel: true,
      spring: [16, 12],
      wide: 76,
      tall: 32,
      along: 11,
      pinion: 10,
      made: 'sand',
      garden: {
        stones: [
          { x: 57, y: -7.5, r: 4.9 },
          { x: 78.5, y: 4.5, r: 5 },
          { x: 39, y: 6, r: 5 },
          { x: 17.5, y: -10, r: 4.1 },
          { x: 66, y: 6.5, r: 4.3 },
        ],
        guide: 'stones',
      },
      cranks: [
        {
          chain: [14, 8],
          arm: [8, 8],
          toward: 90,
          out: -17.5,
          pens: [{ swing: 6, dye: 'white', across: false }],
          rakes: [{ swing: 6, wide: 6.4 }],
        },
      ],
    },
    CHAIN,
  ),
];
