/**
 * What every machine that draws has: a stick of chalk and the marks it leaves, the line that is painted for it to keep
 * to, and a few things turned on a lathe. How fine a line is, and how faint what is painted, is said here and nowhere else.
 */
import type { Vec2 } from 'artshape-render/geom/types';
import type { Mesh } from 'artshape-render/mesh/types';
import { DYE, dyed, lathed, metalled, type Dye } from '../carve';
import type { Finish } from '../finishes';
import type { ChalkDye } from '../level';
import type { Colour } from '../pool';

/** How much higher one colour lies than another that it crosses, so that the two never flicker. */
export const OVER = 0.035;
/** How wide a line of chalk is, and one that is painted for it: as fine as can be made out on a phone. */
export const WIDE = 0.27,
  UNDER = 0.36;

/** Chalk gives a little light of its own, for it to be the brightest thing there. */
export const CHALK: Finish = { albedo: [1, 1, 1], roughness: 1, surface: { metal: 0, glow: 0.5 } };
/** Paint gives a very little, so as to be made out in the shade of the plate. */
export const PAINTED_ON: Finish = { albedo: [1, 1, 1], roughness: 1, surface: { metal: 0, glow: 0.12 } };
/** What each stick draws, what is painted for it to go over, and the stick. The paint is a shade over the slate and no more: it is there for who looks for it. */
export const TINT: Readonly<Record<ChalkDye, { line: Colour; paint: Dye; stick: Dye }>> = {
  white: { line: [1, 0.94, 0.8], paint: [0.058, 0.061, 0.057], stick: [0.9, 0.86, 0.74] },
  rose: { line: [1, 0.42, 0.5], paint: [0.062, 0.043, 0.047], stick: [0.9, 0.4, 0.46] },
  lemon: { line: [1, 0.72, 0.14], paint: [0.05, 0.049, 0.036], stick: [0.92, 0.7, 0.16] },
  sky: { line: [0.36, 0.74, 1], paint: [0.032, 0.054, 0.07], stick: [0.36, 0.68, 0.92] },
};
export const LACQUER: readonly Dye[] = [DYE.red, DYE.blue, [0.82, 0.48, 0.03]];
/** What a slate is painted, and the old chalk on it that never quite came off. */
export const SLATY: Dye = [0.022, 0.034, 0.036],
  DUST: Dye = [0.06, 0.074, 0.074];

/** A line painted along these places, which come back to where they begin, `w` wide and with no thickness: it lies on nought. */
export function painted(at: readonly Vec2[], w: number, dye: Dye): Mesh {
  const n = at.length,
    positions: number[] = [],
    normals: number[] = [],
    indices: number[] = [];
  at.forEach(([x, y], i) => {
    const [ax, ay] = at[i ? i - 1 : n - 2],
      [bx, by] = at[i < n - 1 ? i + 1 : 1],
      long = Math.hypot(bx - ax, by - ay) || 1,
      [u, v] = [((ay - by) / long) * (w / 2), ((bx - ax) / long) * (w / 2)];
    positions.push(x + u, y + v, 0, x - u, y - v, 0);
    normals.push(0, 0, 1, 0, 0, 1);
    if (i) indices.push(2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i - 2, 2 * i + 1, 2 * i);
  });
  return dyed(
    {
      positions: Float32Array.from(positions),
      normals: Float32Array.from(normals),
      uvs: new Float32Array(n * 4),
      indices: Uint32Array.from(indices),
    },
    dye,
    { glow: 0.12 },
  );
}
/** One mark, a unit wide and a little over a unit long, to go over the end of the next. There are a thousand and more: it is two triangles. */
export function mark(): Mesh {
  const outline: Vec2[] = [
    [0.56, -0.5],
    [0.56, 0.5],
    [-0.56, 0.5],
    [-0.56, -0.5],
  ];
  return {
    positions: Float32Array.from(outline.flatMap(([x, y]) => [x, y, 0])),
    normals: Float32Array.from(outline.flatMap(() => [0, 0, 1])),
    uvs: new Float32Array(outline.length * 2),
    indices: Uint32Array.from(outline.slice(2).flatMap((_, i) => [0, i + 1, i + 2])),
  };
}

export const spun = (dye: Dye, metal: boolean, around: number, ...p: number[]): Mesh => {
  const profile = Array.from({ length: p.length / 2 }, (_, i): Vec2 => [p[2 * i], p[2 * i + 1]]),
    mesh = lathed(profile, 2, around);
  return metal ? metalled(mesh, dye, 0.8) : dyed(mesh, dye);
};
/** Something round turned on a lathe with a hole through it: from one radius to another, its upper edges taken off round. */
export const collar = (
  dye: Dye,
  inner: number,
  outer: number,
  z: number,
  tall: number,
  around = 72,
  metal = false,
): Mesh => {
  const e = Math.min(tall / 2, (outer - inner) / 3);
  return spun(
    dye,
    metal,
    around,
    ...[outer, z, outer, z + tall - e, outer - e * 0.35, z + tall - e * 0.35, outer - e, z + tall],
    ...[inner + e, z + tall, inner + e * 0.35, z + tall - e * 0.35, inner, z + tall - e, inner, z + tall / 2],
  );
};

/** How much brighter the drawing is for the light, and as it is finished: the brightness goes up and down once. */
export const lit = (light: number, finished: number) =>
  1 + 0.35 * light + (finished >= 0 && finished < 1.4 ? 1.1 * Math.sin((finished / 1.4) * Math.PI) : 0);
