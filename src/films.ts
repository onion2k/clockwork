/**
 * The little films that the picture show has: four pictures to each, that make a
 * story and come round again. A picture is a few flat shapes, each over the
 * last, so that it can be cut out for the machine's screen and drawn on the
 * page's button from the same lines. Nothing here knows of either.
 */
import type { Vec2 } from 'artshape-render/geom/types';
import { oval as round, type Dye } from './carve';
import { cropped, through } from './craft';
import type { FilmKind } from './level';

/** How wide and how high a picture is, with its middle on nought. */
export const PICTURE = { w: 40, h: 27 } as const;
/** How many there are to a film. */
const TO_A_FILM = 4;
/** Which picture of a film it is, that has gone by so many since the first, or is as many before it. */
export const pictureOf = (n: number): number => ((n % TO_A_FILM) + TO_A_FILM) % TO_A_FILM;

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

/** A horse that jumps a fence, with a rider. Each leg is told by how it leans from the shoulder and from the knee. */
function horse(x: number, y: number, a: number, legs: readonly (readonly [number, number])[]): Cel[] {
  const leg = ([p, q]: readonly [number, number], i: number): Vec2[][] => {
    const from: Vec2 = [i < 2 ? 5 : -5, -1],
      knee: Vec2 = [from[0] - Math.sin(p) * 4.4, from[1] - Math.cos(p) * 4.4];
    return [limb(from, knee, 2.7, 1.7), limb(knee, [knee[0] - Math.sin(p - q) * 4.4, knee[1] - Math.cos(p - q) * 4.4], 1.6, 1.3)]; // prettier-ignore
  };
  return moved(
    [
      ...of(0x4d2c1c, ...legs.flatMap((one, i) => (i % 2 ? leg(one, i) : []))),
      ...of(INK, limb([-7, 1.2], [-12.4, -1.6], 2.4, 0.8), oval(0, 0, 15.8, 7.4)),
      ...of(INK, limb([5, 1.5], [10.4, 8], 5.4, 3.2), limb([9.6, 8.6], [14.6, 5], 4, 2.4), limb([9.8, 9], [10.2, 11.8], 1.6, 0.5)), // prettier-ignore
      ...of(INK, ...legs.flatMap((one, i) => (i % 2 ? [] : leg(one, i)))),
      ...of(0xc23a28, limb([0.4, 3], [2.6, 8.4], 3.6, 3), limb([2.4, 7], [7, 5.4], 1.4)),
      ...of(0xf2c9a0, oval(3.4, 11.2, 3.6)),
      ...of(INK, limb([0.8, 3.2], [2.2, -1.6], 1.8, 1.4), [[1.2, 12], [5.8, 11.6], [5.2, 13.2], [3, 14], [1.4, 13.2]]), // prettier-ignore
    ],
    x,
    y,
    a,
    0.78,
  );
}
/** A mouse, sitting, seen from the side: it looks to the right. */
const mouse = (): Cel[] => [
  ...of(0xd99a98, limb([-3.4, -3.4], [-8.4, -2.2], 0.9, 0.5)),
  ...of(0x8d8894, oval(0, -1.4, 7.6, 8), oval(2.2, 4, 6.4, 5.6), limb([3.6, 3.8], [7, 3.2], 3.4, 1)),
  ...of(0xd99a98, oval(-0.4, 7, 4.4, 4.6), oval(7, 3.3, 1.3)),
  ...of(INK, oval(3.6, 4.8, 1.2, 1.4)),
];
const PETALS = Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2);
/** A rocket, standing on its fins with its middle on nought. */
const rocket = (): Cel[] => [
  ...of(0xd2452f, limb([-2.4, -4], [-5.4, -8.4], 3, 1), limb([2.4, -4], [5.4, -8.4], 3, 1)),
  ...of(0xf4eee2, soft([0, 9.4], [2.9, 4], [3, -3], [2, -6.6], [-2, -6.6], [-3, -3], [-2.9, 4])),
  ...of(0xd2452f, [[0, 9.8], [2.2, 5.6], [-2.2, 5.6]], box(0, -5.2, 4.6, 1.2)), // prettier-ignore
  ...of(0x3d4b57, oval(0, 1.8, 3.8)),
  ...of(0xa8dcea, oval(0, 1.8, 2.5)),
];
const flames = (k: number): Cel[] => [
  ...of(0xf08a24, soft([-2.3, 0], [-2.2, -3 * k], [0, -8 * k], [2.2, -3 * k], [2.3, 0])),
  ...of(0xffe27a, soft([-1.2, 0], [-1.1, -2 * k], [0, -4.8 * k], [1.1, -2 * k], [1.2, 0])),
];
const stars = (): Cel[] =>
  of(0xfff2c2, ...[[-16, 9], [-9, 3], [-14, -6], [4, 10.5], [13, -3], [17, 9], [-3, -10], [9, 4]].map(([x, y], i) => star(x, y, i % 3 ? 0.8 : 1.3, 4, 0.36))); // prettier-ignore
/** A frog on its leaf, with its mouth as wide as it is told, and as far shut. */
const frog = (full: number, open: number): Cel[] => [
  ...of(0x2f7d4b, soft([-18, -9.4], [-10, -7.4], [0, -8], [3, -9.6], [-1, -12], [-13, -12])),
  ...of(0x4f9a2c, limb([-13, -5.6], [-15.6, -8.8], 5, 2.6), limb([-6, -5], [-3, -8.8], 3.4, 2.2)),
  ...of(0x6cbb35, soft([-14.6, -6], [-13, 1.6], [-9, 4.4], [-4.6, 3], [-3.4, -2], [-5.6, -7.6], [-12, -8.4])),
  ...of(0x6cbb35, oval(-7, 1.4, 11 + full, 8 + full), oval(-9.6, 6, 4.8), oval(-4.4, 6.2, 4.8)),
  ...of(0xfffbe8, oval(-9.4, 6.4, 3.4), oval(-4, 6.6, 3.4)),
  ...of(INK, oval(-8.8, 6.5, 1.5, 1.9), oval(-3.4, 6.7, 1.5, 1.9)),
  ...(open ? of(0x7c1f2a, oval(-4.4, 0, 6, 4.6)) : of(0x2f5f1c, limb([-10.4, 0.4], [-6, -1], 0.8), limb([-6, -1], [-2, 0.8], 0.8))), // prettier-ignore
];
const fly = (x: number, y: number): Cel[] =>
  moved([...of(0xdff0f4, oval(-1.6, 1.8, 2.6, 3.6), oval(1.4, 1.9, 2.6, 3.6)), ...of(INK, oval(0, 0, 4.2, 2.9))], x, y);
/** A man of snow, as much of him as there is left, and how far over his hat has gone. */
const snowman = (left: number, over: number): Cel[] => {
  const low = 5.4 * left,
    high = 3.8 * left,
    y = -10 + low * 0.9,
    head = y + low * 0.75 + high * 0.75;
  return [
    ...of(0x6b4326, limb([-low * 0.8, y + 1.4], [-low - 5, y + 5 * left], 0.9), limb([low * 0.8, y + 1.4], [low + 5, y + 4 * left], 0.9)), // prettier-ignore
    ...of(0xf6f9fb, oval(0, y, low * 2.15 + (1 - left) * 9, low * 2), oval(over, head, high * 2.1, high * 2)),
    ...of(0xc23a28, limb([over - high * 0.8, head - high * 0.8], [over + high * 0.8, head - high * 0.8], 1.9)),
    ...of(INK, oval(over - 1.5, head + 0.9, 1.1, 1.4), oval(over + 1.5, head + 0.9, 1.1, 1.4), oval(0, y + 1.2, 1.1), oval(0, y - 1.6, 1.1)), // prettier-ignore
    ...of(0xf08a24, limb([over, head - 0.3], [over + 4.2, head - 0.9], 1.6, 0.3)),
    ...moved(of(0x33303a, box(0, 0, 8.4, 1.2), box(0, 2.6, 5.2, 5)), over * 1.4, head + high * 0.8, -over * 0.16),
  ];
};
/** A rabbit's head, looking out at us, with its ears as far up as this. */
const rabbit = (ears: number): Cel[] => [
  ...of(0xe9e4dc, limb([-1.7, 2], [-2.5, 2 + 7 * ears], 2.3, 1.8), limb([1.7, 2], [2.5, 2 + 7 * ears], 2.3, 1.8)),
  ...of(0xf0a3ae, limb([-1.8, 3], [-2.4, 1.4 + 6.6 * ears], 1, 0.8), limb([1.8, 3], [2.4, 1.4 + 6.6 * ears], 1, 0.8)),
  ...of(0xf7f3ec, oval(0, 0, 7.6, 6.8)),
  ...of(INK, oval(-1.7, 0.8, 1.1, 1.5), oval(1.7, 0.8, 1.1, 1.5)),
  ...of(0xf0a3ae, oval(0, -0.8, 1.4, 1)),
  ...of(0xffffff, box(0, -2.4, 1.4, 1.5)),
];
/** A fish with its nose to the right, as long as this from that to its tail, and its mouth as wide as it is told. */
const fish = (hex: number, fin: number, long: number, open: number): Cel[] => {
  const k = long / 12;
  return moved(
    [
      ...of(fin, [[-4, 0], [-8, 3.6], [-6.8, 0], [-8, -3.6]], soft([-1, 2.4], [-2.4, 5.4], [2.4, 3])), // prettier-ignore
      ...of(hex, open ? [[0, 0.4], [5, 0.4 + open], [2.4, 3.6], [-1.6, 3.9], [-5, 0.8], [-5, -0.8], [-1.6, -3.9], [2.4, -3.6], [5, 0.4 - open]] : soft([5.6, 0], [2.4, 3.4], [-2, 3.6], [-5.4, 0], [-2, -3.6], [2.4, -3.4])), // prettier-ignore
      ...of(0xfffdf2, oval(1.7, 1.7, 2)),
      ...of(INK, oval(2, 1.7, 1)),
    ],
    0,
    0,
    0,
    k,
  );
};
/** A penguin on its feet, with its back to the left. */
const penguin = (): Cel[] => [
  ...of(0xf2a02c, oval(-1, -6.6, 3, 1.2), oval(1.6, -6.6, 3, 1.2)),
  ...of(0x26303f, soft([0, 7], [2.8, 4.6], [3, -2], [1.6, -6.2], [-2.2, -6.2], [-3.8, -2], [-2.8, 4.6])),
  ...of(0xf9f7f0, soft([1, 3.4], [2.6, 1], [2.4, -3.6], [0.8, -5.6], [-0.8, -4], [-0.6, 1])),
  ...of(0xf2a02c, [[2.4, 5.4], [5.6, 4.4], [2.4, 3.6]]), // prettier-ignore
  ...of(0xffffff, oval(1.1, 5, 1.6)),
  ...of(INK, oval(1.4, 5, 0.8)),
  ...of(0x1a2230, limb([-1.6, 1.6], [-2.8, -3.2], 1.9, 0.9)),
];
/** A gull, with its feet on nought. */
const gull = (up: number): Cel[] => [
  ...of(0xf2a02c, box(-0.6, 0.7, 0.5, 1.5), box(0.6, 0.7, 0.5, 1.5)),
  ...of(0xffffff, oval(0, 2.7, 6, 3.4), oval(2.6, 4.8, 2.7)),
  ...of(0x8b98a8, up ? [[1, 2.8], [-2.6, 7.4], [-2.4, 2.6]] : soft([1.2, 3.4], [-4, 2.8], [-1, 1.8])), // prettier-ignore
  ...of(0xf2a02c, [[3.7, 5.2], [6, 4.5], [3.7, 4.2]]), // prettier-ignore
  ...of(INK, oval(3, 5.1, 0.8)),
];
/** A butterfly with its wings as wide as this. */
const wings = (k: number): Cel[] =>
  [
    ...[-1, 1].flatMap((s) => [
      ...of(0x3a2a6e, soft([0, 1], [s * 5, 9.6], [s * 13, 9], [s * 12.4, 2], [s * 6, -0.6]), soft([0, 0], [s * 7, -0.4], [s * 9.6, -6], [s * 5, -9.6], [s * 1.4, -5])), // prettier-ignore
      ...of(0x4f88ec, soft([s * 1.4, 1.6], [s * 5.4, 8.2], [s * 11.6, 7.8], [s * 11, 2.8], [s * 6, 0.6]), soft([s * 1.2, -1], [s * 6.6, -1.4], [s * 8.4, -5.6], [s * 5, -8.2], [s * 2, -4.6])), // prettier-ignore
      ...of(0xffd34a, oval(s * 8, 5.2, 3.2), oval(s * 5.4, -4.6, 2.6)),
    ]),
    ...of(INK, oval(0, 0, 2, 11), limb([-0.4, 5], [-2.6, 9.4], 0.5), limb([0.4, 5], [2.6, 9.4], 0.5)),
  ].map(({ line, dye }) => ({ line: line.map(([x, y]): Vec2 => [x * k, y * (0.6 + 0.4 * k)]), dye }));
const sun = (x: number, y: number, r: number) => of(0xffc83a, star(x, y, r * 1.5, 12, 0.72), oval(x, y, r * 2));

const LEAP: readonly (readonly [number, number, number, readonly (readonly [number, number])[]])[] = [
  [-7.5, -1.6, 0, [[-0.95, -1.3], [0.5, 0.5], [0.7, 0.5], [-0.5, 0.4]]], // prettier-ignore
  [-3.5, 0.4, 0.5, [[-1, -1.8], [-1.3, -2.1], [0.75, 0.1], [0.45, 0.1]]], // prettier-ignore
  [1.6, 3, 0, [[-1.35, -0.4], [-1.1, -0.9], [1.25, 0.35], [1.05, 0.55]]], // prettier-ignore
  [6.6, 0.2, -0.42, [[-0.55, 0], [-0.2, 0], [1.2, 0.9], [0.9, 0.9]]], // prettier-ignore
];

/** Each film's four pictures, made when they are asked for: a level shows one film, and the rest are never drawn. */
const MADE: Readonly<Record<FilmKind, (i: number) => Cel[]>> = {
  horse: (i) => [
    ...sky(0xf6e7bd),
    ...ground(0x9db45a, -9.8),
    ...horse(...LEAP[i]),
    ...of(0xa8552d, box(-1.4, -7, 1.2, 7), box(4.6, -7, 1.2, 7), box(1.6, -5, 9, 1.2), box(1.6, -8, 9, 1.2)),
  ],
  flower: (i) => {
    const tall = [0, 3, 8.4, 11][i],
      top = -4 + tall;
    return [
      ...sky([0xd8ecef, 0xe4f1e6, 0xf6efc8, 0xffe9a8][i]),
      ...(i ? sun(14, [0, 2, 6, 7.6][i], 3.2) : []),
      ...ground(0x8aa552, -9.6),
      ...(i ? of(0x3f8a3a, limb([0, -5], [0, top], 1.4)) : []),
      // a drop on its way down, and then two leaves, and larger ones
      ...(i
        ? of(0x4d9c3f, ...[-1, 1].map((s) => soft([0, -3.2 + i], [s * 3 * (1 + i / 3), -1.4 + i * 1.6], [s * 3.8 * (1 + i / 3), 0.6 + i * 1.7], [s * 1.6, -1.2 + i * 1.3]))) // prettier-ignore
        : [
            ...of(0x7a93a5, box(-10, 5.6, 7, 7), limb([-7, 4], [-1.6, 8.4], 1.6), oval(-1.4, 8.6, 3)),
            ...of(0x5fb1d6, ...[0, 1, 2].map((d) => limb([0.4 + d, 6.4 - d * 3], [0.8 + d, 4.4 - d * 3], 1))),
          ]),
      ...(i === 2 ? of(0xe2568a, soft([0, 9], [2.4, 5.6], [0, 3.2], [-2.4, 5.6])) : []),
      ...(i === 3
        ? [
            ...of(0xe2568a, ...PETALS.map((a) => oval(4 * Math.cos(a), top + 4 * Math.sin(a), 5))),
            ...of(0xffd34a, oval(0, top, 5)),
            ...of(INK, oval(-1, top + 0.5, 0.8, 1.1), oval(1, top + 0.5, 0.8, 1.1)),
          ]
        : []),
      ...of(0xb9562f, [[-4.6, -4.8], [4.6, -4.8], [3.4, -12], [-3.4, -12]], box(0, -5, 10.6, 2.2)), // prettier-ignore
    ];
  },
  rocket: (i) => [
    ...sky([0xbfe3ee, 0x8cc4de, 0x141b3c, 0x10142e][i]),
    ...(i < 2 ? of(0xf7fbfb, oval(-12, 5, 9, 4), oval(12, 8, 11, 4.6), oval(-9, 3.4, 8, 3.4)) : stars()),
    ...(i < 2 ? ground(0x8a9a5b, -10.4) : []),
    ...(i === 0 ? [...of(0x6d6a70, box(6.6, -3.4, 1.4, 15), box(4.6, 1, 4, 1)), ...moved(rocket(), 0, -1.8)] : []),
    ...(i === 1 ? [...of(0xf0ece4, oval(-6, -10, 11, 6), oval(6, -10, 11, 6), oval(0, -8.8, 10, 6)), ...moved(flames(1), 0, -3), ...moved(rocket(), 0, 3.6)] : []), // prettier-ignore
    ...(i === 2 ? [...of(0xf3e3ae, oval(14, 8, 11)), ...of(0xd8c384, oval(12.4, 9, 2.6), oval(15.4, 5.8, 2)), ...moved([...moved(flames(0.8), 0, -6.4), ...rocket()], -4, -2, -0.95)] : []), // prettier-ignore
    ...(i === 3 ? [...of(0x4f8fc0, oval(-12, 7.4, 8)), ...of(0x7fb35c, oval(-13, 8.4, 3.4, 2.6), oval(-10.6, 5.6, 2.6, 2)), ...of(0xeadfb4, soft([-26, -9], [-10, -5.6], [4, -5.4], [26, -9], [26, -18], [-26, -18])), ...of(0xc9b987, oval(-13, -10.4, 6, 2), oval(12, -10.8, 5, 1.6)), ...moved(rocket(), -1, 2, 0, 0.95), ...of(0x6d6a70, box(9, -2.4, 0.8, 9)), ...of(0xd2452f, box(12, 0.4, 5.4, 3.6))] : []), // prettier-ignore
  ],
  balloon: (i) => {
    const r = [2.6, 5, 7.8, 0][i],
      x = 1 + r;
    return [
      ...sky([0xf3e2c4, 0xf3e2c4, 0xf3e2c4, 0xffd66b][i]),
      ...ground(0xa9714b, -9.4),
      ...(i < 3
        ? [
            ...moved(mouse(), -9, -4.6, 0, 1.15),
            ...of(0xe14b7a, oval(x, -0.8, r * 2, r * 2.1), [[0.4, -1.8], [0.4, 0.2], [2, -0.8]]), // prettier-ignore
            ...of(0xf7a9c0, oval(x - r * 0.35, -0.8 + r * 0.45, r * 0.5, r * 0.6)),
          ]
        : [
            // it is on its back, and there is nothing of the other but bits
            ...of(0xffffff, star(4, 1, 11, 11, 0.62)),
            ...of(
              0xe14b7a,
              star(4, 1, 6.4, 9, 0.5, 0.3),
              oval(15, 8, 3, 2),
              oval(16, -3, 2.4, 3),
              oval(-3.6, 10, 2.6, 2),
            ),
            ...moved(mouse(), -13, -4.4, 1.15, 1.15),
          ]),
    ];
  },
  frog: (i) => [
    ...sky(0xcfeadf),
    ...ground(0x6fb7bd, -7),
    ...of(0x3f8a3a, limb([16, -9], [16, 5], 1), limb([13.4, -10], [13.4, 0], 1)),
    ...of(0x7b4a24, limb([16, 4], [16, 9], 2.4), limb([13.4, -1], [13.4, 3.4], 2.2)),
    // it goes down on its leaf before it has it, and comes up as it does
    ...moved(
      frog(i === 3 ? 5 : 0, i === 2 ? 1 : 0),
      0,
      [0, -2.8, 0.6, 0][i],
      0,
      [1, 1.1, 0.98, 1.1][i],
      [1, 0.72, 1.06, 1][i],
    ),
    ...(i === 2 ? of(0xe8697f, limb([-3.8, 0], [8, 6.4], 1.8, 2.8)) : []),
    ...(i < 3 ? fly([12, 4, 8.6][i], [8.6, 8, 7][i]) : of(0xe8697f, oval(-12, 0, 2.8, 2), oval(-1.6, 0, 2.8, 2))), // prettier-ignore
  ],
  snowman: (i) => [
    ...sky([0xb9d3e6, 0xcfe4ec, 0xf7ecc4, 0xffe08a][i]),
    ...sun(13, [-9, 3, 7, 7][i], [2.6, 2.8, 3.4, 4.4][i]),
    ...ground([0xeef4f8, 0xe3eee6, 0xb5cf87, 0x8fb857][i], -8.6),
    ...(i < 3
      ? snowman([1, 0.8, 0.5][i], [0, 0.9, 2.4][i])
      : [
          ...of(0xa9d5e6, soft([-9, -10.4], [-4, -8.8], [4, -9], [9.6, -10.4], [4, -12], [-5, -12])),
          ...moved(of(0x33303a, box(0, 0, 8.4, 1.2), box(0, 2.6, 5.2, 5)), -2.6, -8.8, 0.24),
          ...of(0xf08a24, limb([4, -10], [8.4, -10.6], 1.6, 0.3)),
          ...of(0xe2568a, ...[0, 1, 2, 3, 4].map((k) => oval(-13 + 1.6 * Math.cos(k * 1.257), -6 + 1.6 * Math.sin(k * 1.257), 1.9))), // prettier-ignore
          ...of(0xffd34a, oval(-13, -6, 1.7)),
          ...of(0x3f8a3a, limb([-13, -7.8], [-13, -11], 0.8)),
        ]),
  ],
  butterfly: (i) => [
    ...sky([0xdff0d2, 0xe6ecd0, 0xf6ecc6, 0xbfe3ee][i]),
    // the twig that all of it is on, but for the last
    ...(i < 3 ? of(0x7a5230, limb([-20, 9.6], [20, 7.4], 1.6, 1.2)) : []),
    ...(i === 0
      ? [
          ...of(0x4d9c3f, soft([-17, -4], [-6, 3], [8, 2.6], [17, -3], [6, -8.4], [-7, -8.6])),
          ...of(0xdff0d2, oval(11.6, 1.4, 6), oval(6, 4, 4.4)),
          ...of(0x3f7a33, limb([-16, -4.2], [14, -4], 0.6)),
          ...of(0xb7d433, ...[-11, -7.4, -3.8, -0.2].map((x, k) => oval(x, -0.8 + (k % 2) * 1.4, 5))),
          ...of(0xf0a12c, oval(4, 1, 6)),
          ...of(INK, limb([3, 3.4], [2, 6.6], 0.6), limb([5, 3.4], [6.4, 6.4], 0.6), oval(3.4, 1.6, 1, 1.4), oval(5.8, 1.6, 1, 1.4)), // prettier-ignore
        ]
      : []),
    ...(i === 1 ? [...of(0x7a5230, limb([0, 9], [0, 6], 0.6)), ...of(0x8aa63a, soft([0, 7], [4.4, 3], [4, -4], [0, -9], [-4, -4], [-4.4, 3])), ...of(0x6d8a2a, limb([-3.8, 3], [3.8, 1.6], 0.8), limb([-3.9, -1], [3.9, -2.4], 0.8), limb([-3, -4.8], [3, -6], 0.8))] : []), // prettier-ignore
    ...(i === 2 ? [...of(0x7a5230, limb([0, 9], [0, 6], 0.6)), ...moved(wings(0.42), 0, -2.4), ...of(0x8aa63a, soft([0, 7], [3.4, 4], [2.6, 1], [-2.6, 1], [-3.4, 4]))] : []), // prettier-ignore
    ...(i === 3 ? [...sun(-15, 9, 2.6), ...moved(wings(1), 1, 0, -0.16)] : []),
  ],
  rabbit: (i) => [
    ...sky([0x241a3d, 0x3c2b57, 0x4a2f63, 0x6d3a6e][i]),
    ...of(0x5a4279, [[0, 13.5], [-15, -8], [15, -8]]), // prettier-ignore
    ...ground(0x8a4a2c, -8),
    ...(i === 3 ? of(0xffd34a, ...[[-14, 6], [-10, -2], [13, 8], [15, 0], [9, -4]].map(([x, y]) => star(x, y, 1.9, 5, 0.45))) : []), // prettier-ignore
    ...(i ? moved(rabbit([0, 1, 1, 1][i]), 0, [0, -4.6, 0.4, 5.4][i], 0, [1, 1, 1, 1.12][i]) : []),
    // its paws are over the brim of the hat, and then all of it is out
    ...(i === 3 ? of(0xf7f3ec, oval(0, -1.4, 7, 7), limb([-3, 0.6], [-7.4, 3.6], 1.9), limb([3, 0.6], [7.4, 3.6], 1.9)) : []), // prettier-ignore
    ...of(0x17141f, [[-5, -3.4], [5, -3.4], [4.2, -11.4], [-4.2, -11.4]], box(0, -3.4, 14, 1.6)), // prettier-ignore
    ...of(0xc23a28, [[-4.9, -4.6], [4.9, -4.6], [4.7, -6.4], [-4.7, -6.4]]), // prettier-ignore
    ...(i === 2 ? of(0xf7f3ec, oval(-3.4, -2.6, 2.6, 2), oval(3.4, -2.6, 2.6, 2)) : []),
    // a wand, that taps the hat to begin with
    ...(i < 2 ? moved([...of(INK, box(0, 0, 9, 1)), ...of(0xf7f3ec, box(-4.6, 0, 1.6, 1.1))], [-9, 12][i], [1.8, 5][i], [2.4, 1][i]) : []), // prettier-ignore
  ],
  whale: (i) => {
    const up = [0, 2.6, 3.4, 3.4][i];
    return [
      ...sky([0xcfe9f4, 0xcfe9f4, 0xb8e0f0, 0xffe2a8][i]),
      ...sun([-14, -14, -14, 14][i], [8, 8, 8, 6][i], 2.6),
      // an island with a gull on it, and then it is seen what it is an island of
      ...(i > 1 ? of(0xe6f6fb, limb([0, 0], [0, [0, 0, 4.4, 7][i]], 2.2, 3), oval(-3, [0, 0, 4.4, 7][i], 5, 3), oval(3, [0, 0, 4.4, 7][i], 5, 3)) : []), // prettier-ignore
      ...(i ? of(0x355c8c, [[-10, -5 + up], [-17, 3.4 + up], [-12.6, 2 + up], [-10.4, 5 + up], [-7, -4 + up]]) : []), // prettier-ignore
      ...of(0x3f6ea6, oval(0, -8 + up, 24, 13)),
      ...(i ? [...of(0xffffff, oval(7.4, -5.8 + up, 2.6)), ...of(INK, oval(7.8, -5.8 + up, 1.3)), ...of(0x26476f, limb([6, -9.6 + up], [11, -8.4 + up], 0.8))] : []), // prettier-ignore
      ...moved(gull(i > 1 ? 1 : 0), 0, [-1.7, 0.9, 5, 7.6][i], 0, [1, 1, 1, 0.92][i]),
      ...of(0x2f86a8, soft([-24, -7], [-14, -6], [-6, -7.4], [4, -6], [13, -7.4], [24, -6], [24, -16], [-24, -16])),
    ];
  },
  castle: (i) => [
    ...sky([0xc4eadd, 0xc4eadd, 0xa4cdc8, 0xf7dfae][i]),
    ...sun(-14, [9, 8, 7, 5][i], 2.4),
    ...of(0x4aa3c4, box(0, -4.6, 40, 4)),
    ...ground(0xeccf8e, -6),
    ...(i === 0
      ? [
          ...of(0xd8b46a, soft([-9, -7], [-4, 0.4], [2, -1], [6, -7], [3, -9.4], [-7, -9.4])),
          ...of(0xd2452f, [[8.4, -1], [16, -1], [14.8, -9.6], [9.6, -9.6]]), // prettier-ignore
          ...of(0xffd34a, box(12.2, -1, 8.6, 1.4)),
          ...of(0x3f78d8, limb([-3, 0], [-6, 7], 1.1), box(-6.8, 8.4, 3.6, 2)),
        ]
      : []),
    ...(i === 1 || i === 2
      ? moved(
          [
            ...of(0xd8b46a, box(0, -4.8, 17, 8), box(-6.6, 0.6, 5.6, 7), box(6.6, 0.6, 5.6, 7), box(0, 2.4, 6, 9)),
            ...of(0xd8b46a, ...[-8.6, -4.6, 4.6, 8.6].map((x) => box(x, 4.7, 1.5, 1.8)), box(-2.2, 7.6, 1.5, 1.8), box(2.2, 7.6, 1.5, 1.8)), // prettier-ignore
            ...of(0x8a6432, soft([-1.7, -8.6], [-1.7, -4], [0, -2.6], [1.7, -4], [1.7, -8.6]), box(0, 3, 1.4, 2.4)),
            ...of(0x6d6a70, box(0, 9.4, 0.5, 4)),
            ...of(0xd2452f, [[0.2, 11.4], [4, 10.2], [0.2, 9]]), // prettier-ignore
          ],
          i === 2 ? -4 : 0,
          -0.6,
        )
      : []),
    // a wave that is as high as that, and curls over it
    ...(i === 2 ? [...of(0x2f86a8, soft([22, -12], [8.4, -10], [9, -2], [7.4, 4], [2.8, 6.4], [7, 10.4], [14, 10], [22, 6])), ...of(0xf7fbfb, oval(3.6, 6.6, 4, 3), oval(7, 9.6, 5, 3), oval(12, 10.2, 5, 3))] : []), // prettier-ignore
    ...(i === 3
      ? [
          ...of(0xd8b46a, soft([-12, -8], [-5, -4.6], [4, -5], [10, -8], [4, -10.4], [-6, -10.4])),
          ...of(0xa9d5e6, oval(-2, -10.8, 22, 2.2)),
          ...of(0xe0562f, oval(0, -2.6, 8.4, 5), limb([-4, -2], [-7.4, 1.4], 1.3), limb([4, -2], [7.4, 1.4], 1.3), oval(-8, 2.6, 3.4), oval(8, 2.6, 3.4), limb([-2.8, -4], [-5.6, -6.8], 1, 0.6), limb([2.8, -4], [5.6, -6.8], 1, 0.6), box(-1.6, 0.6, 0.6, 2.4), box(1.6, 0.6, 0.6, 2.4)), // prettier-ignore
          ...of(0xffffff, oval(-1.6, 2, 1.9), oval(1.6, 2, 1.9)),
          ...of(INK, oval(-1.4, 2, 0.9), oval(1.8, 2, 0.9)),
          ...of(0x6d6a70, moved(of(0, box(0, 0, 0.5, 6)), 10, 5, -0.2)[0].line),
          ...of(0xd2452f, [[10.6, 8], [14.6, 7.6], [11, 5.4]]), // prettier-ignore
        ]
      : []),
  ],
  penguin: (i) => [
    ...sky([0xbfd9ee, 0xbfd9ee, 0xcfe4f2, 0xf6d9b8][i]),
    ...(i > 1 ? sun([0, 0, 13, -14][i], 8, 2.4) : []),
    ...of(0xa9c6dc, [[-20, 2], [-12, 10], [-5, 0], [4, 7], [12, -2], [20, 3], [20, -8], [-20, -8]]), // prettier-ignore
    ...of(0x2f86a8, box(0, -11, 40, 6)),
    ...of(0xf6fafc, i < 2 ? [[-20, 1.4], [-11, 1.4], [-2, -5.6], [9, -8], [9, -11], [-20, -13.5]] : [[-20, 1.4], [-15, 1.4], [-11, -8], [-10, -11], [-20, -13.5]]), // prettier-ignore
    ...(i === 0 ? moved(penguin(), -14, 7, 0, 0.82) : []),
    ...(i === 1 ? moved(penguin(), 0.6, -1.8, -1.9, 0.9) : []),
    ...(i === 2
      ? [
          ...of(0x26303f, limb([3, -7], [1.6, 1.6], 5, 2.8)),
          ...of(0xf2a02c, oval(-0.2, 3, 3, 1.7), oval(3.4, 3.2, 3, 1.7)),
          ...of(
            0xe6f6fb,
            star(3, -8.4, 10, 9, 0.5, 0.2),
            oval(-7, 2, 1.8, 2.4),
            oval(12, 3, 2, 2.6),
            oval(8, 7, 1.6, 2),
          ),
          ...of(0x2f86a8, box(0, -12, 40, 4.4)),
        ]
      : []),
    ...(i === 3
      ? [
          ...moved(penguin(), 0, 1.2, 0, 1.4),
          ...moved(fish(0xf08a24, 0xd2652f, 8, 0), 9.6, 7.4, 1.2),
          ...of(0x2f86a8, soft([-24, -4.4], [-12, -3.6], [-2, -5], [8, -3.8], [24, -5], [24, -16], [-24, -16])),
        ]
      : []),
  ],
  fish: (i) => [
    ...sky([0x9bd8dc, 0x86cbd6, 0x6db6cb, 0x4f97b8][i]),
    ...ground(0xe6cf95, -10.4),
    ...of(0x4d9c3f, limb([-15, -11], [-16.6, 0], 1.6, 0.6), limb([-12.6, -11], [-11.8, -4], 1.4, 0.5), limb([16, -11], [17, -2], 1.6, 0.6)), // prettier-ignore
    // the little one, one that has it, and then one that has that
    ...(i < 2 ? moved(fish(0xf08a24, 0xd2652f, 9, 0), [-2, 11.6][i], [1, 1][i]) : []),
    ...(i === 1 ? moved(fish(0x6cbb35, 0x3f8a3a, 22, 2.6), -6, 0.6) : []),
    ...(i === 2 ? [...moved(fish(0x3f6ea6, 0x26476f, 44, 2.9), -16, 0), ...moved(fish(0x6cbb35, 0x3f8a3a, 20, 0), 9.4, 1, 0, 1, 1.12)] : []), // prettier-ignore
    ...(i === 3 ? moved(fish(0x3f6ea6, 0x26476f, 30, 0), 1.6, 0.4, 0, 1, 1.25) : []),
    ...of(0xe6f6fb, ...[0, 1, 2].map((k) => oval([14, -8, 16, -15][i] + k * 0.7, [4, 9, 6, 6][i] + k * 2.6, 1.2 + k * 0.4))), // prettier-ignore
  ],
};

/** What of a shape is in the picture: it is cut off at each of the four sides, one after another. */
const within = (line: readonly Vec2[]): readonly Vec2[] =>
  ([[0, 1], [0, -1], [1, 1], [1, -1]] as const).reduce((left, [k, way]) => cropped(left, k, way, (k ? PICTURE.h : PICTURE.w) / 2), line); // prettier-ignore

/** The pictures of a film, in their order, and nothing in one that is not within it. */
export const pictures = (kind: FilmKind): readonly (readonly Cel[])[] =>
  Array.from({ length: TO_A_FILM }, (_, i) =>
    MADE[kind](i)
      .map(({ line, dye }) => ({ line: within(line), dye }))
      .filter(({ line }) => line.length > 2),
  );
