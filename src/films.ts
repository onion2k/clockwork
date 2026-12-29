/**
 * The little films that the picture show has: four pictures to each, that make a
 * story and come round again. The third is the moment of it, which is all over
 * the screen and makes whoever is watching jump, and the fourth is what came of
 * that, which they laugh at (`story.ts`). A picture is a few flat shapes, each over the
 * last, so that it can be cut out for the machine's screen and drawn on the
 * page's button from the same lines. Nothing here knows of either.
 */
import type { Vec2 } from 'artshape-render/geom/types';
import { oval as round, type Dye } from './carve';
import { cropped, through } from './craft';
import type { FilmKind } from './level';
import { PARTS } from './story';

/** How wide and how high a picture is, with its middle on nought. */
export const PICTURE = { w: 40, h: 27 } as const;
/** One shape in a picture. Its line can be seen the whole way round from its middle. */
export interface Cel {
  readonly line: readonly Vec2[];
  readonly dye: Dye;
}

// ---- the ways of drawing them ----

const rgb = (hex: number): Dye => [16, 8, 0].map((by) => (((hex >> by) & 255) / 255) ** 2.2) as unknown as Dye;
const of = (hex: number, ...lines: (readonly Vec2[])[]): Cel[] => lines.map((line) => ({ line, dye: rgb(hex) }));
const moved = (cels: readonly Cel[], x: number, y: number, a = 0, sx = 1, sy = sx): Cel[] => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return cels.map(({ line, dye }) => ({
    line: line.map(([u, v]): Vec2 => [x + u * sx * c - v * sy * s, y + u * sx * s + v * sy * c]),
    dye,
  }));
};
const oval = (x: number, y: number, w: number, h = w): Vec2[] => round(w, h, 20).map(([u, v]): Vec2 => [x + u, y + v]);
const box = (x: number, y: number, w: number, h: number): Vec2[] => [
  [x - w / 2, y - h / 2],
  [x + w / 2, y - h / 2],
  [x + w / 2, y + h / 2],
  [x - w / 2, y + h / 2],
];
/** A line round these, with no corners to it. */
const soft = (...p: Vec2[]): Vec2[] => through(p, 3);
/** From one place to another, as thick as this at the one end and as that at the other. */
const limb = ([x, y]: Vec2, [u, v]: Vec2, thick: number, end = thick): Vec2[] => {
  const long = Math.hypot(u - x, v - y) || 1,
    [nx, ny] = [(v - y) / long, (x - u) / long],
    [ox, oy] = [(u - x) / long, (v - y) / long],
    [a, b] = [thick / 2, end / 2];
  return [
    [x + nx * a, y + ny * a],
    [u + nx * b, v + ny * b],
    [u + ox * b, v + oy * b],
    [u - nx * b, v - ny * b],
    [x - nx * a, y - ny * a],
    [x - ox * a, y - oy * a],
  ];
};
const star = (x: number, y: number, r: number, points: number, inner: number, turn = 0): Vec2[] =>
  Array.from({ length: points * 2 }, (_, i): Vec2 => {
    const a = turn + (i * Math.PI) / points,
      far = i % 2 ? r * inner : r;
    return [x + far * Math.cos(a), y + far * Math.sin(a)];
  });
/** The whole of a picture in one colour, and the ground under it from so high down. */
const sky = (hex: number) => of(hex, box(0, 0, PICTURE.w, PICTURE.h));
const ground = (hex: number, top: number) => of(hex, box(0, (top - PICTURE.h / 2) / 2, PICTURE.w, top + PICTURE.h / 2));

// ---- the films ----

const INK = 0x2a1a16;

/** A mouse, sitting, seen from the side: it looks to the right, with its eye open or shut. */
const mouse = (shut = false): Cel[] => [
  ...of(0xd99a98, limb([-3.4, -3.4], [-8.4, -2.2], 0.9, 0.5)),
  ...of(0x8d8894, oval(0, -1.4, 7.6, 8), oval(2.2, 4, 6.4, 5.6), limb([3.6, 3.8], [7, 3.2], 3.4, 1)),
  ...of(0xd99a98, oval(-0.4, 7, 4.4, 4.6), oval(7, 3.3, 1.3)),
  ...of(INK, shut ? limb([2.6, 5], [4.6, 5], 0.6) : oval(3.6, 4.8, 1.2, 1.4)),
];
/** The front of an engine, that smiles, with the rails about its middle. */
const engine = (): Cel[] => [
  ...of(0xfffaf0, oval(-1, 14.6, 4.6), oval(2.4, 17, 5.6)),
  ...of(INK, box(0, 10.4, 3.6, 5)),
  ...of(0xb58a3a, box(0, 12.8, 5, 1.2)),
  ...of(0xc9382e, oval(0, 2.6, 14)),
  ...of(INK, oval(0, 2.6, 9.8)),
  ...of(0xffe07a, oval(0, 6.6, 3.2)),
  ...of(0xffffff, oval(-2.5, 2.9, 3), oval(2.5, 2.9, 3)),
  ...of(INK, oval(-2.4, 2.7, 1.5), oval(2.6, 2.7, 1.5)),
  ...of(0xffffff, [[-2.6, 0.2], [2.6, 0.2], [1.5, -1.2], [-1.5, -1.2]]), // prettier-ignore
  ...of(0xe0a63e, box(0, -4.6, 16, 2)),
  ...of(INK, [[-7.4, -5.6], [7.4, -5.6], [4.4, -9.4], [-4.4, -9.4]]), // prettier-ignore
];
/** Rails that go off to the hills, and as much of what they are laid on. */
const rails = (): Cel[] => [
  ...sky(0xf7e3b4),
  ...of(0xb7946a, [[-20, -1], [-11, 4.6], [-3, 0.8], [6, 5.2], [20, -1], [20, -4], [-20, -4]]), // prettier-ignore
  ...ground(0xd9b981, -1),
  ...of(0x6a4a36, box(0, -3, 4, 0.8), box(0, -5.6, 9, 1.1), box(0, -9, 16, 1.4), box(0, -12.6, 24, 1.6)),
  ...of(0x3b2c28, ...[-1, 1].map((s): Vec2[] => [[s * 0.4, -1], [s * 1, -1], [s * 10, -13.5], [s * 7.6, -13.5]])), // prettier-ignore
];
/** A gentleman's face, looking so far to the left, with his hat where it is told to be. */
const gent = (look: number, wide: number, [x, y, a]: readonly [number, number, number]): Cel[] => [
  ...of(0x2b3440, [[-9, -13.5], [-6, -8], [6, -8], [9, -13.5]]), // prettier-ignore
  ...of(0xf4eee2, [[-2.6, -8], [2.6, -8], [0, -12.6]]), // prettier-ignore
  ...of(0xe5a583, oval(-7.4, -0.6, 3, 4), oval(7.4, -0.6, 3, 4)),
  ...of(0xf2c09a, oval(0, -0.8, 14.6, 17)),
  ...of(0xffffff, oval(-3, 1.2, 3.6 * wide, 4 * wide), oval(3, 1.2, 3.6 * wide, 4 * wide)),
  ...of(INK, oval(-3 - look, 1, 1.6), oval(3 - look, 1, 1.6)),
  ...of(0xd9876a, oval(-look * 0.6, -1.6, 2.8, 2.4)),
  ...of(INK, soft([0, -3], [3.4, -4.8], [6, -3.2], [2.6, -3.2]), soft([0, -3], [-3.4, -4.8], [-6, -3.2], [-2.6, -3.2])),
  ...moved(of(0x23262e, box(0, 0, 19, 1.7), soft([-6, 0.4], [-5.6, 5.4], [0, 7.4], [5.6, 5.4], [6, 0.4])), x, y, a),
];
/** A pie, standing on its edge, with the cream to the right of it. */
const pie = (): Cel[] => [
  ...of(0xb9bec6, oval(-1.4, 0, 3, 13)),
  ...of(0xc98a45, oval(-0.2, 0, 3.4, 11.6)),
  ...of(0xfffaf0, soft([0.4, 5.4], [3.4, 4.2], [3, 1.4], [5.4, 0], [3, -1.6], [3.6, -4.4], [0.4, -5.4])),
];
const BACK = 0x7fb0b4;

/** Each film's four pictures, made when they are asked for: a level shows one film, and the rest are never drawn. */
const MADE: Readonly<Record<FilmKind, (i: number) => Cel[]>> = {
  // it comes along the rails, and nearer, and all over the screen, and there is nothing left of it but smoke
  train: (i) =>
    i < 3
      ? [...(i < 2 ? rails() : sky(0xf7e3b4)), ...moved(engine(), 0, [0.6, -1.6, -3.4][i], 0, [0.36, 0.82, 2.1][i])]
      : [
          ...rails(),
          ...moved(of(INK, box(0, 0, 5, 3.6), box(0, 2.4, 6, 0.9)), 0, 0.8, 0, 0.6),
          ...of(0xe9dcc6, oval(-13, 3, 13), oval(12, 6, 14), oval(0, 8.6, 12), oval(15, -5, 11), oval(-15, -6, 10)),
          ...of(
            0xfffaf0,
            oval(-14, 5, 10),
            oval(11, 8, 11),
            oval(0, 10.4, 9),
            oval(15.6, -3.8, 8),
            oval(-15.6, -4.6, 7),
          ),
          // somebody's hat, that went up with it
          ...moved(of(0x2f6b3c, box(0, 0, 8.4, 1.3), box(0, 2.4, 5.2, 4)), 5.6, 1.4, -0.5),
        ],
  // a mouse blows up a balloon, and more, and it goes off, and the mouse has it all over its nose
  balloon: (i) => {
    const r = [4.4, 9.4][i] ?? 0;
    return [
      ...sky(i === 2 ? 0xffd66b : 0xf3e2c4),
      ...ground(0xa9714b, i === 2 ? -11 : -8.6),
      ...(i < 2
        ? [
            ...moved(mouse(i === 1), [-7.4, -13.6][i], -1.8, 0, 1.5),
            ...of(0xe14b7a, oval([3.4 + r, -2 + r][i], 3, r * 2, r * 2.1)),
            ...of(0xf7a9c0, oval([3.4 + r * 0.6, -2 + r * 0.6][i], 3 + r * 0.45, r * 0.5, r * 0.6)),
          ]
        : []),
      ...(i === 2
        ? [
            ...of(0xf08a24, star(2, 0, 26, 11, 0.62)),
            ...of(0xffffff, star(2, 0, 16, 11, 0.6, 0.2)),
            ...of(0xe14b7a, ...[[11, 9], [15, -4], [-5, 10.6], [-9, -7.4], [4.6, -10.4], [2, 2]].map(([x, y], k) => star(x, y, 2.6, 5, 0.5, k))), // prettier-ignore
            ...moved(mouse(), -14.6, 1.6, 0.9, 1.1),
          ]
        : []),
      ...(i === 3
        ? [
            ...moved(mouse(true), -1.6, -1.6, 0, 1.7),
            ...of(0xe14b7a, soft([7, 9], [12.4, 6.4], [13.4, 1], [10.6, -2.4], [8.4, 1.4], [5.4, 1], [5.4, 5]), oval(-13, -8, 5, 2.4), oval(15, -9.4, 4.4, 2)), // prettier-ignore
            ...of(0xf7a9c0, oval(9.6, 5, 2, 3)),
          ]
        : []),
    ];
  },
  // a gentleman, a pie, the two of them, and what he thinks of it
  pie: (i) => [
    ...sky(BACK),
    ...(i !== 2 ? of(0x6a9ba0, box(-14, 0, 4, 27), box(14, 0, 4, 27)) : []),
    ...gent([0, 2.2, 0, 0][i], [1, 1.25, 1, 0.8][i], ([[0, 6.6, 0], [0, 8.4, 0], [9, 11, -0.7], [2.6, 7.6, -0.3]] as const)[i]), // prettier-ignore
    ...(i === 1 ? moved(pie(), -13.6, 0.6, 0.06) : []),
    ...(i === 2
      ? [
          ...of(0xfffaf0, star(0, -1, 17, 13, 0.56, 0.1), oval(0, -1, 19, 17)),
          ...of(0xe8dcc4, star(-1, -1.4, 7, 9, 0.62)),
          ...of(0xfffaf0, oval(-15.4, 8, 4), oval(14.6, -8, 4.4), oval(-14, -9.6, 3), oval(16, 3, 2.6)),
          ...of(0xb9bec6, oval(-11.8, -2, 4, 11.4)),
        ]
      : []),
    ...(i === 3
      ? [
          ...of(0xfffaf0, soft([-8, 4], [-3, 5.6], [-1, 3], [-2.6, 0.6], [-1.4, -2.6], [-5, -8.6], [-8.4, -4]), soft([8, 3], [6, 5], [4.4, 1], [2.2, -2.4], [4.6, -7.6], [8.6, -3]), oval(0, 8.6, 5, 3)), // prettier-ignore
          ...of(INK, limb([-4.6, 1.6], [-2, 1.6], 0.9), limb([2, 1.6], [4.6, 1.6], 0.9)),
          ...of(0x7c1f2a, soft([-3.4, -4.6], [3.4, -4.6], [2, -7.8], [-2, -7.8])),
          ...of(0xe8697f, soft([-0.4, -6], [3, -5.4], [5.6, -7.6], [3.8, -9], [0, -7.8])),
        ]
      : []),
  ],
};

/** What of a shape is in the picture: it is cut off at each of the four sides, one after another. */
const within = (line: readonly Vec2[]): readonly Vec2[] =>
  ([[0, 1], [0, -1], [1, 1], [1, -1]] as const).reduce((left, [k, way]) => cropped(left, k, way, (k ? PICTURE.h : PICTURE.w) / 2), line); // prettier-ignore

/** The pictures of a film, in their order, and nothing in one that is not within it. */
export const pictures = (kind: FilmKind): readonly (readonly Cel[])[] =>
  Array.from({ length: PARTS }, (_, i) =>
    MADE[kind](i)
      .map(({ line, dye }) => ({ line: within(line), dye }))
      .filter(({ line }) => line.length > 2),
  );
