/**
 * What the small painted things of a plate are made with beside what they are
 * carved from: the colours of what is lit, and the few ways of making a shape
 * that the toys and the rigs share. A shape stands on nought and up from it,
 * and is drawn by a pool.
 */
import { circleOutline } from 'artshape-render/geom/outline';
import { circle } from 'artshape-render/geom/profile';
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { sweep } from 'artshape-render/mesh/sweep';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { turned, wire } from './cogs';
import { finished, type Finish } from './finishes';
import type { Colour } from './pool';

// ---- what gives light ----

export const PAINT = {
  /** Its colour is written each frame, and with it how bright it is. */
  lamp: { albedo: [1, 0.6, 0.2], roughness: 1, surface: { metal: 0, glow: 1 } },
} satisfies Record<string, Finish>;
export const WARM: Colour = [1, 0.6, 0.2],
  PALE: Colour = [1, 0.82, 0.5],
  SUN: Colour = [1, 0.55, 0.12],
  SPRAY: Colour = [0.5, 0.9, 1];

// ---- the ways of making them ----

/** Wound the way the extruder wants, whichever way it was written down. */
export const wound = (o: Vec2[]): Vec2[] =>
  o.reduce((sum, [x, y], i) => sum + x * o[(i + 1) % o.length][1] - o[(i + 1) % o.length][0] * y, 0) > 0
    ? o
    : [...o].reverse();
/**
 * Something cut out of a sheet, `z` up from nought, with square edges and no underside: what is small and there are many of.
 * One the renderer extrudes is hundreds of triangles whatever its shape. Its outline has to be seen the whole way round from its middle.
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
/** What there is of a shape that does not go past a line across x, or across y: past so far to the right or up, or to the left or down. */
export const cropped = (line: readonly Vec2[], k: 0 | 1, way: 1 | -1, far: number): readonly Vec2[] =>
  line.flatMap((p, i): Vec2[] => {
    const q = line[(i + 1) % line.length],
      [a, b] = [p[k] * way - far, q[k] * way - far],
      t = a / (a - b),
      crossed: Vec2[] = a > 0 !== b > 0 ? [[p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]] : [];
    return a > 0 ? crossed : [p, ...crossed];
  });
export const rod = (path: Vec3[], r: number, taper?: (t: number) => number, around = 12): Mesh =>
  finished(sweep(path, { profile: circle(r, around), caps: true, taper }));
export const dome = (r: number, tall: number, z = 0, around = 32): Mesh => {
  const steps = around / 4;
  const profile = Array.from({ length: steps + 1 }, (_, i): Vec2 => {
    const a = (i / steps) * (Math.PI / 2);
    return [r * Math.cos(a), z + tall * Math.sin(a)];
  });
  return finished(turned(profile, around));
};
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
