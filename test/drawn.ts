/**
 * The six levels of the chalk as they were let into the plate, before each had an easel. A drawing can still be let into a
 * plate, which is what `seat.ts` finds the room for, and no level has one there: so these are what that is tried on.
 */
import { BELT, CHAIN, level, parts } from '../src/chapters/making';
import type { Level } from '../src/level';

export const IN_PLATE: readonly Level[] = [
  level(
    'First flower',
    [
      [0, 2],
      [2, 0],
      [6, 1],
      [0, 0],
    ],
    [[1, 1, 1, 1, 1]],
    [3, 4],
    parts(1, 1),
    {
      kind: 'slate',
      scale: 1.04,
      at: [3.35, 5.44],
      spring: [36, 8],
      rim: { teeth: 24, toward: 312, by: 240 },
      sponge: 243,
      cranks: [
        {
          chain: [18, 6],
          arm: [15, 6],
          toward: 180,
          out: 14.3,
          pens: [
            { swing: 9.1, dye: 'white', across: false },
            { swing: 6.2, dye: 'white', across: false },
          ],
        },
      ],
    },
    { tells: 'Make the chalk follow the painted flower' },
  ),
  level(
    'Widdershins',
    [
      [1, 2],
      [1, 0],
      [4, 2],
      [7, 2],
      [3, 0],
    ],
    [[1, -1, 1, 1, 1]],
    [4, -1],
    parts(1, 1, 2),
    {
      kind: 'slate',
      scale: 0.94,
      at: [5.15, -3.36],
      spring: [36, 8],
      rim: { teeth: 24, toward: 48, by: 120 },
      sponge: 260,
      cranks: [
        {
          chain: [36, 8],
          arm: [16, 8],
          toward: 216,
          out: 15.6,
          pens: [
            { swing: 7.3, dye: 'rose', across: false },
            { swing: 4.5, dye: 'rose', across: true },
          ],
        },
      ],
    },
    CHAIN,
  ),
  level(
    'Full bloom',
    [
      [1, 1],
      [1, 3],
      [3, 1],
      [6, 3],
      [5, 1],
    ],
    [[1, 2, 3, 1, 1]],
    [4, -1],
    parts(1, 1, 2, 3),
    {
      kind: 'slate',
      scale: 0.74,
      at: [2.55, -3.86],
      spring: [36, 8],
      rim: { teeth: 24, toward: 312, by: 24 },
      sponge: 271,
      cranks: [
        {
          chain: [36, 6],
          arm: [21, 8],
          toward: 192,
          out: 12.6,
          pens: [
            { swing: 12.4, dye: 'lemon', across: false },
            { swing: 9.4, dye: 'lemon', across: false },
          ],
        },
      ],
    },
    BELT,
  ),
  level(
    'Snowflake',
    [
      [8, 4],
      [2, 0],
      [2, 2],
      [2, 4],
      [5, 4],
    ],
    [
      [1, 2, 1, 1, 1],
      [2, -2, 1, 1, 1],
    ],
    [5, 1],
    parts(1, 1, 2),
    {
      kind: 'slate',
      scale: 1.02,
      at: [5.95, -1.16],
      spring: [36, 8],
      rim: { teeth: 24, toward: 192, by: null },
      sponge: 162,
      cranks: [
        {
          chain: [24, 10],
          arm: [15, 8],
          toward: 264,
          out: 17.2,
          pens: [
            { swing: 7.4, dye: 'sky', across: false },
            { swing: 4.4, dye: 'sky', across: false },
          ],
        },
        { chain: [18, 10], arm: [10, 8], toward: 224, out: 6, pens: [{ swing: 5, dye: 'lemon', across: false }] },
      ],
    },
    { ...BELT, tells: 'Two wheels, and a chalk to each' },
  ),
  level(
    'Curiosity',
    [
      [0, 2],
      [6, 2],
      [0, 4],
      [6, 4],
      [3, 4],
    ],
    [[1, 2, 1, 1, 1]],
    [3, 6],
    parts(1, 1, 2, 2),
    {
      kind: 'draughtsman',
      scale: 0.92,
      at: [3.175, 8.967],
      picture: 'cat',
      dye: 'lemon',
      across: { from: -1, long: 66, short: 6.5, bent: 320, off: 20.5, chain: [10, 12] },
      up: { from: -1, long: -62, short: 6, bent: 250, off: 15.5, chain: [10, 24] },
    },
    { ...CHAIN, tells: 'Red draws across, the blue wheel up and down' },
  ),
  level(
    'Garland',
    [
      [0, 2],
      [4, 2],
      [2, 5],
      [2, 2],
      [0, 5],
      [5, 5],
    ],
    [[1, -1, 1, 1, 1]],
    [2, 2],
    parts(1, 1, 1, 2),
    {
      kind: 'roll',
      scale: 1,
      at: [2, -0.48],
      spring: [20, 12],
      wide: 76,
      tall: 22,
      along: 22,
      pinion: 10,
      cranks: [
        {
          chain: [36, 8],
          arm: [9, 6],
          toward: -90,
          out: -19,
          pens: [
            { swing: 9.4, dye: 'white', across: false },
            { swing: 4, dye: 'rose', across: true },
          ],
        },
      ],
    },
    CHAIN,
  ),
];
