/**
 * An oven, and what more than one machine that bakes is made with: the bricks
 * it is laid of, its fire, and how a thing is turned or planed.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, SURFACE_VERTEX, type Mesh } from 'artshape-render/mesh/types';
import { DYE, dyed, faded, lathed, sheet, shifted, type Dye, type Gloss } from '../carve';
import { through } from '../craft';
import { finished } from '../finishes';
import type { Colour } from '../pool';
import { cut } from '../sheet';

export const FIRE: Colour = [1, 0.3, 0.05];
/** Brick, stone and canvas, which have no shine. */
export const MATTER: Gloss = { rough: 1.1 };

/** Turned on a lathe, by how far out and how far along by turns. */
export const spun = (axis: 0 | 1 | 2, around: number, line: readonly number[]): Mesh =>
  lathed(
    Array.from({ length: line.length / 2 }, (_, i): Vec2 => [line[2 * i], line[2 * i + 1]]),
    axis,
    around,
  );
/** A plank, a brick or a pane about `x` and `y`, standing on `z`: four square corners and a slope round the front of it. */
export const plank = (x: number, y: number, w: number, h: number, z: number, tall: number): Mesh => {
  const [l, t] = [w / 2, h / 2];
  return shifted(
    cut(
      [
        [l, t],
        [-l, t],
        [-l, -t],
        [l, -t],
      ],
      z,
      tall,
      Math.min(0.16, tall / 3, h / 5),
    ),
    x,
    y,
  );
};
/**
 * What of a thing faces away from the eye left out, however it is rolled: it is only ever looked at from the front. That is
 * near half of all there is. Of what is let into a wall there is only its face to be seen, which is `least` of 0.5.
 */
export function trimmed(mesh: Mesh, least = -0.36): Mesh {
  const { indices: from, normals: n } = mesh,
    kept: number[] = [];
  for (let i = 0; i < from.length; i += 3)
    if (Math.max(n[from[i] * 3 + 2], n[from[i + 1] * 3 + 2], n[from[i + 2] * 3 + 2]) > least)
      kept.push(from[i], from[i + 1], from[i + 2]);
  mesh.indices = Uint32Array.from(kept);
  return mesh;
}

const BRICK: readonly Dye[] = [
  [0.3, 0.115, 0.06],
  [0.24, 0.085, 0.045],
  [0.34, 0.15, 0.08],
];
const SOOT: Dye = [0.05, 0.035, 0.03];
export const IRON: Dye = [0.04, 0.04, 0.046];
/** The oven's front, of brick, from one side to the other and so high, with an arched way through it that a cake is seen in. */
export function oven(left: number, right: number, high: number): Mesh[] {
  const x = (left + 0.9 + right) / 2,
    half = (right - left - 4.6) / 2,
    rise = Math.min(half, 2.6),
    foot = -0.3,
    spring = 6.2 - rise,
    round = (a: number, out: number): Vec2 => [x + (half + out) * Math.cos(a), spring + (rise + out) * Math.sin(a)],
    // what the bricks are laid in: down each side, under the way through, and from the arch out to the corners
    bed = (from: number, to: number, y: number, tall: number) =>
      plank((from + to) / 2, y + tall / 2, to - from, tall, 9.8, 0.6),
    over = sheet(12, 1, (u, v): Vec3 => {
      const a = (1 - u) * Math.PI,
        [ax, ay] = round(a, 0),
        square = (t: number) => Math.min(1, Math.max(-1, 1.5 * t));
      return [
        ax + (x + half * square(Math.cos(a)) - ax) * v,
        ay + (spring + (high - spring) * square(Math.sin(a)) - ay) * v,
        10.4,
      ];
    }),
    stones = 2 * Math.ceil(half + 1.6) + 1,
    bricks: Mesh[] = [];
  const TALL = 1.24,
    LONG = 2.5;
  for (let j = 0; j < 8; j++)
    for (let i = -1; i < (right - left) / LONG; i++) {
      const from = Math.max(left, left + (i + (j % 2) / 2) * LONG),
        to = Math.min(right, left + (i + 1 + (j % 2) / 2) * LONG),
        y = -0.85 + j * TALL;
      // cut off where the arch's own stones are
      const up = (y + TALL / 2 - spring) / (rise + 1.45),
        clear = y < foot || up > 1 ? -1 : (half + 1.45) * Math.sqrt(1 - Math.max(0, up) ** 2),
        ends = clear < 0 ? [[from, to]] : [[from, Math.min(to, x - clear)], [Math.max(from, x + clear), to]]; // prettier-ignore
      for (const [a, b] of ends)
        if (b - a > 0.4)
          bricks.push(
            dyed(plank((a + b) / 2, y, b - a - 0.16, TALL - 0.16, 10.3, 0.5), BRICK[(i * 5 + j * 7 + 9) % 3], MATTER),
          );
    }
  return [
    dyed(
      mergeMeshes([
        bed(left, x - half, -1.5, high + 1.5),
        bed(x + half, right, -1.5, high + 1.5),
        bed(x - half, x + half, -1.5, foot + 1.5),
        over,
      ]),
      SOOT,
      MATTER,
    ),
    ...bricks.map((brick) => trimmed(brick, 0.5)),
    // the stones of the arch, and those it stands on
    ...Array.from({ length: stones }, (_, i) => {
      const [a, b] = [i + 0.04, i + 0.96].map((t) => (t / stones) * Math.PI);
      return dyed(cut([round(a, 0.05), round(b, 0.05), round(b, 1.35), round(a, 1.35)], 9, 1.92), DYE.stone, MATTER);
    }),
    ...[-1, 1].flatMap((side) =>
      [0, 1].map((i) => {
        const tall = (spring - foot) / 2;
        return dyed(
          plank(x + side * (half + 0.7), foot + (i + 0.5) * tall, 1.3, tall - 0.12, 9, 1.92),
          DYE.stone,
          MATTER,
        );
      }),
    ),
  ];
}
/** The fire at the back of it, brightest at its foot. */
export const glowing = (w: number, h: number): Mesh => {
  const mesh = finished(plank(0, h / 2, w, h, 0, 0.1), 1, 1, 1),
    s = mesh.surface!;
  for (let v = 0; v < mesh.positions.length / 3; v++)
    for (let i = 0; i < 3; i++) s[v * SURFACE_VERTEX + i] *= 1 - 0.9 * (mesh.positions[v * 3 + 1] / h);
  return mesh;
};
/** A tongue of the fire. */
export const flame = (): Mesh => {
  const line: Vec2[] = [
    [1, 0.6],
    [0.9, 1.7],
    [0.35, 2.7],
    [0.3, 4.2],
    [-0.5, 3],
    [-1, 1.8],
    [-0.9, 0.6],
    [0, 0],
  ];
  const mesh = finished(cut(through(line, 3), 0, 0.4), 1, 1, 1);
  // yellow at its foot, and red where it ends
  return faded(mesh, 1, 0.6, 4, [0.5, 0.5, 0.5], [0.42, 0.12, 0.02]);
};
