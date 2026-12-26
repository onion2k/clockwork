/**
 * What the small painted things of a plate are made with: the paints, and the
 * few ways of making a shape that the toys and the rigs share. A shape stands
 * on nought and up from it, and is drawn by a pool.
 */
import { circleOutline } from 'artshape-render/geom/outline';
import { circle } from 'artshape-render/geom/profile';
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { extrude } from 'artshape-render/mesh/extrude';
import { sweep } from 'artshape-render/mesh/sweep';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { turned, wire } from './cogs';
import { finished, type Finish } from './finishes';
import type { Colour } from './pool';
import { roundRect } from './window';

// ---- what things are painted ----

export const paint = (
  albedo: [number, number, number],
  roughness: number,
  surface: Finish['surface'] = {},
): Finish => ({
  albedo,
  roughness,
  surface,
});
/** Painted tin: a colour with a varnish over it, which is never as fine as the ruby's. */
export const tin = (r: number, g: number, b: number): Finish =>
  paint([r, g, b], 0.35, { coat: 0.8, coatRoughness: 0.22 });
export const PAINT = {
  night: paint([0.006, 0.016, 0.07], 0.4, { metal: 0.4, coat: 0.7, coatRoughness: 0.22 }),
  dusk: paint([0.03, 0.06, 0.13], 0.6),
  plum: paint([0.09, 0.03, 0.15], 0.6, { coat: 0.3, coatRoughness: 0.3 }),
  leaf: paint([0.02, 0.09, 0.07], 0.55, { coat: 0.4, coatRoughness: 0.25 }),
  slate: paint([0.03, 0.035, 0.045], 0.5),
  grass: paint([0.035, 0.12, 0.03], 0.95),
  pond: paint([0.01, 0.1, 0.12], 0.25, { coat: 0.8, coatRoughness: 0.22 }),
  sea: paint([0.012, 0.09, 0.16], 0.3, { coat: 0.6, coatRoughness: 0.25 }),
  swell: paint([0.03, 0.2, 0.3], 0.3, { coat: 0.6, coatRoughness: 0.25 }),
  foam: paint([0.1, 0.38, 0.46], 0.35, { coat: 0.5, coatRoughness: 0.3 }),
  wood: paint([0.16, 0.075, 0.03], 0.7),
  plank: paint([0.3, 0.15, 0.06], 0.55, { coat: 0.4, coatRoughness: 0.3 }),
  tree: paint([0.02, 0.09, 0.025], 0.9),
  pad: paint([0.05, 0.2, 0.05], 0.6),
  rock: paint([0.07, 0.065, 0.065], 0.9),
  red: tin(0.5, 0.03, 0.02),
  blue: tin(0.05, 0.16, 0.36),
  green: tin(0.03, 0.2, 0.09),
  cream: tin(0.62, 0.52, 0.36),
  rose: tin(0.6, 0.16, 0.2),
  skin: tin(0.62, 0.36, 0.24),
  orange: tin(0.75, 0.2, 0.02),
  feather: tin(0.17, 0.08, 0.03),
  down: tin(0.42, 0.25, 0.1),
  bell: paint([0.9, 0.5, 0.13], 0.34, { metal: 0.3, coat: 0.7, coatRoughness: 0.25 }),
  blade: paint([0.5, 0.2, 0.08], 0.55, { metal: 0.5 }),
  wing: paint([0.03, 0.2, 0.62], 0.3, { metal: 0.6, coat: 1, coatRoughness: 0.2 }),
  /** What gives light. Its colour is written each frame, and with it how bright it is. */
  lamp: paint([1, 0.6, 0.2], 1, { metal: 0, glow: 1 }),
} satisfies Record<string, Finish>;
export const WARM: Colour = [1, 0.6, 0.2],
  PALE: Colour = [1, 0.82, 0.5],
  SUN: Colour = [1, 0.55, 0.12],
  SPRAY: Colour = [0.5, 0.9, 1],
  WATER: Colour = [0.4, 0.8, 1],
  AMBER: Colour = [1, 0.5, 0.06];

// ---- the ways of making them ----

export const up = (mesh: Mesh, z: number): Mesh => {
  for (let i = 2; i < mesh.positions.length; i += 3) mesh.positions[i] += z;
  return mesh;
};
/** Wound the way the extruder wants, whichever way it was written down. */
export const wound = (o: Vec2[]): Vec2[] =>
  o.reduce((sum, [x, y], i) => sum + x * o[(i + 1) % o.length][1] - o[(i + 1) % o.length][0] * y, 0) > 0
    ? o
    : [...o].reverse();
/** Something cut out of a sheet, its underside at `z`. */
export const slab = (outline: Vec2[], z: number, tall: number, bevel = 0.08): Mesh =>
  up(finished(extrude({ outline: wound(outline), thickness: tall, bevel }), 1, 0.7), z + tall / 2);
export const box = (w: number, h: number, z: number, tall: number, corner = 0.2): Mesh =>
  slab(roundRect(w, h, corner, 2), z, tall, Math.min(0.12, tall / 3));
/**
 * The same with square edges and no underside, for what is small and there are many of: a slab of the renderer's is
 * hundreds of triangles whatever its shape. Its outline has to be seen the whole way round from its middle.
 */
export const cut = (outline: Vec2[], z: number, tall: number): Mesh => {
  const o = wound(outline),
    n = o.length;
  const positions = new Float32Array((n * 5 + 1) * 3),
    normals = new Float32Array((n * 5 + 1) * 3),
    indices: number[] = [];
  const mean = (k: 0 | 1) => o.reduce((sum, p) => sum + p[k], 0) / n;
  positions.set([mean(0), mean(1), z + tall], n * 15);
  normals.set([0, 0, 1], n * 15);
  o.forEach(([x, y], i) => {
    const [u, v] = o[(i + 1) % n],
      long = Math.hypot(u - x, v - y) || 1,
      out = [(v - y) / long, (x - u) / long, 0];
    positions.set([x, y, z + tall, x, y, z, u, v, z, u, v, z + tall, x, y, z + tall], i * 15);
    normals.set([0, 0, 1, ...out, ...out, ...out, ...out], i * 15);
    const at = i * 5;
    indices.push(n * 5, at, ((i + 1) % n) * 5, at + 1, at + 2, at + 3, at + 1, at + 3, at + 4);
  });
  return finished({ positions, normals, uvs: new Float32Array((n * 5 + 1) * 2), indices: Uint32Array.from(indices) });
};
export const round = (r: number, z: number, tall: number, n = 48): Mesh => slab(circleOutline(r, n), z, tall);
/** A line through every one of these, that closes on itself. */
export const through = (p: readonly Vec2[], fine = 4): Vec2[] => {
  const n = p.length,
    out: Vec2[] = [];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < fine; j++) {
      const t = j / fine,
        [a, b, c, d] = [p[(i + n - 1) % n], p[i], p[(i + 1) % n], p[(i + 2) % n]];
      const at = (k: 0 | 1) =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * t +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
          (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      out.push([at(0), at(1)]);
    }
  return out;
};
export const rod = (path: Vec3[], r: number, taper?: (t: number) => number, around = 12): Mesh =>
  finished(sweep(path, { profile: circle(r, around), caps: true, taper }));
export const bar = (from: Vec3, to: Vec3, r: number): Mesh => rod([from, to], r);
export const dome = (r: number, tall: number, z = 0, around = 32): Mesh => {
  const steps = around / 4;
  const profile = Array.from({ length: steps + 1 }, (_, i): Vec2 => {
    const a = (i / steps) * (Math.PI / 2);
    return [r * Math.cos(a), z + tall * Math.sin(a)];
  });
  return finished(turned(profile, around));
};
export const spun = (profile: Vec2[], around = 32): Mesh => finished(turned(profile, around));
export const ring = (r: number, thick: number, z: number, around = 72): Mesh =>
  finished(wire(circleOutline(r, around), thick, z, 6));
/** So many of something, each where it is told. */
export const each = (n: number, make: (i: number) => Mesh): Mesh =>
  mergeMeshes(Array.from({ length: n }, (_, i) => make(i)));
export const lamp = (): Mesh => {
  const mesh = turned(
    [
      [1, 0],
      [0.7, 0.5],
      [0, 0.7],
    ],
    20,
  );
  return finished(mesh, 1, 1, 1);
};
export const mirrored = (mesh: Mesh): Mesh => {
  for (let i = 0; i < mesh.positions.length; i += 3) {
    mesh.positions[i] *= -1;
    mesh.normals[i] *= -1;
  }
  for (let i = 0; i < mesh.indices.length; i += 3)
    [mesh.indices[i], mesh.indices[i + 1]] = [mesh.indices[i + 1], mesh.indices[i]];
  return mesh;
};
/** Leant over sideways, by so much for each unit along y, and what it is seen to face with it. */
export const leant = (mesh: Mesh, slope: number): Mesh => {
  const { positions: p, normals: n } = mesh;
  for (let i = 0; i < p.length; i += 3) {
    p[i + 2] += slope * p[i + 1];
    const y = n[i + 1] - slope * n[i + 2],
      long = Math.hypot(n[i], y, n[i + 2]);
    n[i] /= long;
    n[i + 1] = y / long;
    n[i + 2] /= long;
  }
  return mesh;
};
