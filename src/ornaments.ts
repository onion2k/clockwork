/**
 * The shapes the plate is dressed with, and the machine that stands round it.
 * What is let into the plate is made to a round of `ROUND` and scaled to the
 * room there is; the rest is made to its own size.
 *
 * Z is up, out of the plate, whose face is at nought.
 */
import { circleOutline } from 'artshape-render/geom/outline';
import { circle } from 'artshape-render/geom/profile';
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { extrude } from 'artshape-render/mesh/extrude';
import { sweep } from 'artshape-render/mesh/sweep';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { moved, turned, wire } from './cogs';
import { finished } from './finishes';
import { RED } from './works';
import { roundRect } from './window';

const TAU = Math.PI * 2;

/** The round everything let into the plate is made to. */
export const ROUND = 10;
/** How far out the plate is cut away under a pane, as a share of the round. */
export const PANE = 0.84;

/** A bar from one place to another, as thick as `r`, its ends closed. */
const rod = (path: Vec3[], r: number, taper?: (t: number) => number, around = 14): Mesh =>
  sweep(path, { profile: circle(r, around), caps: true, taper });
const line = (from: Vec3, to: Vec3, n = 2): Vec3[] =>
  Array.from({ length: n }, (_, i): Vec3 => {
    const t = i / (n - 1);
    return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t];
  });
const lifted = (mesh: Mesh, z: number): Mesh => {
  for (let i = 2; i < mesh.positions.length; i += 3) mesh.positions[i] += z;
  return mesh;
};
/** A ring with a round back, from `r0` to `r1` out and `up` high. */
const collar = (r0: number, r1: number, up: number, segments = 72): Mesh => {
  const w = r1 - r0;
  return turned(
    [
      [r1, -0.4],
      [r1, up * 0.35],
      [r1 - w * 0.16, up * 0.8],
      [r1 - w * 0.42, up],
      [r1 - w * 0.68, up * 0.86],
      [r0, up * 0.3],
      [r0, -0.6],
    ],
    segments,
  );
};
/**
 * A flat band lying at `z`, between two lines of as many points each: for what is printed on a face, or is only light,
 * and has no sides that could be seen.
 */
const band = (one: readonly Vec2[], other: readonly Vec2[], z: number, glow = 0): Mesh => {
  const n = one.length,
    positions = new Float32Array(n * 6),
    normals = new Float32Array(n * 6),
    indices: number[] = [];
  for (let i = 0; i < n; i++) {
    positions.set([...one[i], z, ...other[i], z], i * 6);
    normals.set([0, 0, 1, 0, 0, 1], i * 6);
  }
  // wound to be seen from above, whichever of the two lines is the outer
  const [ax, ay] = one[0],
    [bx, by] = one[1],
    [cx, cy] = other[0],
    up = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax) > 0;
  for (let i = 0; i < n - 1; i++) {
    const [a, b, c, d] = [i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 3];
    indices.push(...(up ? [a, b, c, c, b, d] : [a, c, b, c, d, b]));
  }
  return finished({ positions, normals, uvs: new Float32Array(n * 4), indices: Uint32Array.from(indices) }, 1, 1, glow);
};
/** Something standing at each of `n` places round a circle. */
const round = (n: number, r: number, make: () => Mesh, from = 0): Mesh[] =>
  Array.from({ length: n }, (_, i) => {
    const a = from + (i / n) * TAU;
    return moved(make(), r * Math.cos(a), r * Math.sin(a), a);
  });
/** The light of the lamp caught along the edge of a pane, thinning to nothing at both its ends. */
const glint = (r: number, thick: number, from: number, to: number, z: number): Mesh => {
  const n = 24,
    outer: Vec2[] = [],
    inner: Vec2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      a = from + (to - from) * t,
      half = (thick / 2) * Math.sin(Math.PI * t) ** 0.7 + 0.01;
    outer.push([(r + half) * Math.cos(a), (r + half) * Math.sin(a)]);
    inner.push([(r - half) * Math.cos(a), (r - half) * Math.sin(a)]);
  }
  return band(outer, inner, z, 1);
};

// ---- the pane, and the works behind it ----

/** The frame of a pane, and the bolts that hold it. */
export const paneFrame = (): Mesh => finished(collar(ROUND * PANE - 0.3, ROUND, 1.5), 1, 1);
export const paneBolts = (): Mesh =>
  mergeMeshes(
    round(
      8,
      ROUND * 0.915,
      () =>
        finished(
          turned(
            [
              [0.52, 1],
              [0.5, 1.6],
              [0.3, 1.85],
              [0, 1.9],
            ],
            16,
          ),
        ),
      TAU / 16,
    ),
  );
export const paneGlint = (): Mesh =>
  mergeMeshes([
    glint(ROUND * 0.72, 0.62, 1.75, 2.95, 0.5),
    glint(ROUND * 0.62, 0.2, 2.0, 2.7, 0.5),
    glint(ROUND * 0.74, 0.3, 5.1, 5.7, 0.5),
  ]);
/** What is behind the works: a glow that is warm in the middle and gone at the edge. */
export function ember(): Mesh {
  const mesh = finished(
    turned(
      Array.from({ length: 9 }, (_, i): Vec2 => [ROUND * 1.15 * (1 - i / 8), 0]),
      48,
    ),
    1,
    1,
  );
  for (let v = 0; v < mesh.positions.length / 3; v++) {
    const out = Math.hypot(mesh.positions[v * 3] + 2, mesh.positions[v * 3 + 1] - 1.5) / ROUND;
    mesh.surface![v * 8 + 7] = Math.max(0, 1 - out) ** 1.6;
  }
  return mesh;
}
/** A clock's wheel, thin and with fine teeth: nothing like one of the player's. */
export function clockWheel(r: number, teeth: number, spokes: number): Mesh {
  const outline: Vec2[] = [];
  for (let i = 0; i < teeth; i++)
    for (const [at, out] of [
      [0, 0],
      [0.22, 0],
      [0.36, 1],
      [0.62, 1],
      [0.78, 0],
    ]) {
      const a = ((i + at) / teeth) * TAU,
        d = r + out * Math.min(0.75, (r / teeth) * 5);
      outline.push([d * Math.cos(a), d * Math.sin(a)]);
    }
  const holes = Array.from({ length: spokes }, (_, i): Vec2[] => {
    const wide = 0.32,
      a0 = (i / spokes) * TAU,
      a1 = ((i + 1) / spokes) * TAU,
      inner = r * 0.28,
      outer = r * 0.8;
    const arc = (d: number, from: number, to: number, n: number): Vec2[] =>
      Array.from({ length: n + 1 }, (_, k): Vec2 => {
        const a = from + ((to - from) * k) / n;
        return [d * Math.cos(a), d * Math.sin(a)];
      });
    return [
      ...arc(outer, a0 + wide / outer, a1 - wide / outer, 12),
      ...arc(inner, a1 - wide / inner, a0 + wide / inner, 5),
    ].reverse();
  });
  return mergeMeshes([
    // no bevel: it is small, in the dark and behind glass
    finished(extrude({ outline, holes, thickness: 0.7 })),
    finished(
      turned(
        [
          [0.75, 0.2],
          [0.7, 1],
          [0.4, 1.2],
          [0, 1.2],
        ],
        20,
      ),
    ),
  ]);
}
/** The balance: a heavy rim that swings to and fro, with a screw at each quarter, and its spring. */
export const balance = (): Mesh =>
  mergeMeshes([
    finished(wire(circleOutline(3.3, 40), 0.34, 0, 6)),
    finished(rod(line([-3.2, 0, 0], [3.2, 0, 0]), 0.26)),
    ...round(8, 3.75, () => finished(rod(line([-0.3, 0, 0], [0.3, 0, 0]), 0.24, undefined, 8))),
    finished(
      turned(
        [
          [0.6, 0],
          [0.55, 0.7],
          [0, 0.8],
        ],
        16,
      ),
    ),
  ]);
export const hairspring = (): Mesh =>
  finished(
    sweep(
      Array.from({ length: 110 }, (_, i): Vec3 => {
        const u = i / 109,
          a = u * 5 * TAU;
        return [(0.6 + 1.9 * u) * Math.cos(a), (0.6 + 1.9 * u) * Math.sin(a), 0];
      }),
      { profile: circle(0.07, 4), caps: true },
    ),
  );

// ---- the gauge ----

/** How far round the needle goes, and where it begins: clockwise, from the lower left to the lower right. */
export const SWEEP = (270 * Math.PI) / 180,
  FROM = (225 * Math.PI) / 180;
const onGauge = (t: number) => FROM - SWEEP * t;
const arcBand = (r0: number, r1: number, t0: number, t1: number, z: number): Mesh => {
  const n = Math.ceil(48 * (t1 - t0)),
    arc = (r: number): Vec2[] =>
      Array.from({ length: n + 1 }, (_, i): Vec2 => {
        const at = onGauge(t0 + ((t1 - t0) * i) / n);
        return [r * Math.cos(at), r * Math.sin(at)];
      });
  return band(arc(r1), arc(r0), z);
};
export const gaugeFace = (r = ROUND): Mesh =>
  finished(lifted(extrude({ outline: circleOutline(r * 0.86, 72), thickness: 0.5 }), 0.3), 1, 1);
export const gaugeFrame = (r = ROUND): Mesh => finished(collar(r * 0.82, r, 1.9), 1, 1);
export const gaugeMarks = (r = ROUND): Mesh =>
  mergeMeshes([
    arcBand(r * 0.735, r * 0.75, 0, 0.8, 0.65),
    ...Array.from({ length: 21 }, (_, i) => {
      const from = r * (i % 5 ? 0.68 : 0.61),
        to = r * 0.75,
        half = r * (i % 5 ? 0.009 : 0.017);
      const mark = band(
        [
          [from, half],
          [to, half],
        ],
        [
          [from, -half],
          [to, -half],
        ],
        0.65,
      );
      return moved(mark, 0, 0, onGauge(i / 20));
    }),
  ]);
export const gaugeRed = (r = ROUND): Mesh => arcBand(r * 0.68, r * 0.75, RED, 1, 0.63);
/** The needle, along +x, with its counterweight. */
export const needle = (r = ROUND): Mesh =>
  mergeMeshes([
    finished(
      lifted(
        extrude({
          outline: [
            [-r * 0.24, -r * 0.045],
            [0, -r * 0.04],
            [r * 0.68, -r * 0.008],
            [r * 0.68, r * 0.008],
            [0, r * 0.04],
            [-r * 0.24, r * 0.045],
          ],
          thickness: 0.2,
        }),
        1,
      ),
    ),
    finished(
      turned(
        [
          [r * 0.1, 0.8],
          [r * 0.1, 1.35],
          [r * 0.06, 1.6],
          [0, 1.65],
        ],
        24,
      ),
    ),
  ]);
export const gaugeGlint = (r = ROUND): Mesh =>
  mergeMeshes([glint(r * 0.7, r * 0.05, 1.8, 2.8, 1.75), glint(r * 0.7, r * 0.025, 5.2, 5.7, 1.75)]);

// ---- the sight glass ----

/** The glass of a tube along +y, from nought to one, `r` thick. */
export const tube = (r: number): Mesh => finished(rod(line([0, 0, 0], [0, 1, 0]), r, undefined, 28), 1, 1);
/** What is in it: the same, and light comes through it on the side away from the lamp. */
export function liquid(r: number): Mesh {
  const mesh = finished(rod(line([0, 0, 0], [0, 1, 0]), r, undefined, 28), 1, 1);
  for (let v = 0; v < mesh.positions.length / 3; v++) {
    const across = mesh.positions[v * 3] / r;
    // brightest along that side, and never quite dark
    mesh.surface![v * 8 + 7] = 0.1 + 0.9 * Math.max(0, across + 0.15) ** 1.8;
  }
  return mesh;
}
/** The lip a liquid has where it meets the glass. */
export const lip = (r: number): Mesh =>
  finished(
    sweep(
      Array.from({ length: 40 }, (_, i): Vec3 => [r * Math.cos((i / 40) * TAU), 0, r * Math.sin((i / 40) * TAU)]),
      { profile: circle(r * 0.045, 6), closed: true },
    ),
    1,
    1,
    1,
  );
/** The light of the lamp down the side of a tube. */
export const tubeGlint = (r: number): Mesh =>
  mergeMeshes([
    finished(
      rod(
        line([-0.62 * r, 0.07, 0.8 * r], [-0.62 * r, 0.93, 0.8 * r], 12),
        0.07 * r,
        (t) => 0.25 + 0.75 * Math.sin(Math.PI * t) ** 0.4,
        6,
      ),
      1,
      1,
      1,
    ),
    finished(
      rod(
        line([-0.4 * r, 0.12, 0.93 * r], [-0.4 * r, 0.6, 0.93 * r], 12),
        0.03 * r,
        (t) => 0.25 + 0.75 * Math.sin(Math.PI * t) ** 0.4,
        6,
      ),
      1,
      1,
      1,
    ),
  ]);
/** A bubble: dark in the middle, where the liquid behind it is seen, and bright round its edge. */
export function bubble(): Mesh {
  const mesh = finished(
    turned(
      Array.from({ length: 6 }, (_, i): Vec2 => {
        const a = (i / 5) * (Math.PI / 2);
        return [Math.cos(a), Math.sin(a)];
      }),
      12,
    ),
    1,
    1,
  );
  for (let v = 0; v < mesh.positions.length / 3; v++) {
    const out = Math.hypot(mesh.positions[v * 3], mesh.positions[v * 3 + 1]);
    mesh.surface![v * 8 + 7] = 0.12 + 0.88 * out ** 5;
  }
  return mesh;
}
/** How far out the caps of a tube reach, to the tube's own thickness. */
export const CAP = 1.42;
/** What a tube along y goes into at each end: a stepped cap, with a nut under it. */
export function tubeCap(r: number): Mesh {
  const at = [-0.35, -0.3, 0.45, 0.5, 0.9, 0.95, 1.25, 1.3].map((k) => k * r),
    wide = [0.9, 1.3, 1.3, 1.12, 1.12, CAP, CAP, 1.1];
  return finished(
    sweep(
      at.map((y): Vec3 => [0, y, 0]),
      { profile: circle(r, 22), caps: true, taper: (t) => wide[Math.min(wide.length - 1, Math.round(t * 7))] },
    ),
    1,
    1,
  );
}

// ---- the lever ----

/** What a lever moves over: a dark plate with a slot, and the stop at each end of it. */
export const quadrant = (): Mesh =>
  mergeMeshes([
    finished(collar(ROUND * 0.86, ROUND, 1.1), 1, 1),
    ...[0.95, Math.PI - 0.95].map((a) =>
      moved(
        finished(
          turned(
            [
              [0.85, 0],
              [0.8, 1.3],
              [0.5, 1.6],
              [0, 1.6],
            ],
            20,
          ),
        ),
        7 * Math.cos(a),
        7 * Math.sin(a),
      ),
    ),
  ]);
export const quadrantFace = (): Mesh =>
  finished(lifted(extrude({ outline: circleOutline(ROUND * 0.88, 64), thickness: 0.4 }), 0.1), 1, 1);
/** The arm, along +y from its pivot, and the knob at the end of it. */
export const arm = (): Mesh =>
  mergeMeshes([
    finished(rod(line([0, -2.4, 1.3], [0, 7.4, 1.9], 6), 0.95, (t) => 1.25 - 0.5 * t)),
    finished(
      turned(
        [
          [1.7, 0.3],
          [1.7, 1.6],
          [1.2, 2.2],
          [0, 2.3],
        ],
        32,
      ),
    ),
  ]);
export const knob = (): Mesh => {
  const ball = turned(
    Array.from({ length: 13 }, (_, i): Vec2 => {
      const a = -0.6 + (i / 12) * (Math.PI / 2 + 0.6);
      return [2.3 * Math.cos(a), 2.3 * Math.sin(a) + 1.6];
    }),
    32,
  );
  return finished(moved(ball, 0, 7.8), 1, 1);
};

// ---- the gem and the plaque ----

/** The setting a gem sits in, claws and all, and the gem: cut, so that it is told from the ruby, which is round. */
export const collet = (): Mesh =>
  mergeMeshes([
    finished(collar(ROUND * 0.72, ROUND, 2.6, 48)),
    ...round(
      4,
      ROUND * 0.76,
      () =>
        finished(
          turned(
            [
              [1.1, 2],
              [1, 3.6],
              [0.5, 4.2],
              [0, 4.2],
            ],
            12,
          ),
        ),
      TAU / 8,
    ),
  ]);
export function gem(): Mesh {
  // a table, and three rows of facets down to the girdle, each flat
  const rows: readonly (readonly [number, number, number])[] = [
    [7.6, 0.4, 0],
    [6.6, 3, 0.5],
    [4.4, 4.6, 0],
  ];
  const n = 8,
    p: number[] = [],
    point = ([r, z, half]: readonly [number, number, number], i: number): Vec3 => [
      r * Math.cos(((i + half) / n) * TAU),
      r * Math.sin(((i + half) / n) * TAU),
      z,
    ];
  const face = (a: Vec3, b: Vec3, c: Vec3) => p.push(...a, ...b, ...c);
  for (let i = 0; i < n; i++) {
    const [low, mid, top] = rows;
    face(point(low, i), point(low, i + 1), point(mid, i));
    face(point(mid, i), point(low, i + 1), point(mid, i + 1));
    face(point(mid, i), point(mid, i + 1), point(top, i + 1));
    face(point(mid, i), point(top, i + 1), point(top, i));
    face(point(top, i), point(top, i + 1), [0, 0, top[1]]);
  }
  const positions = new Float32Array(p),
    normals = new Float32Array(p.length);
  for (let t = 0; t < p.length; t += 9) {
    const u = [p[t + 3] - p[t], p[t + 4] - p[t + 1], p[t + 5] - p[t + 2]],
      v = [p[t + 6] - p[t], p[t + 7] - p[t + 1], p[t + 8] - p[t + 2]];
    const c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
      long = Math.hypot(...c) || 1;
    for (let k = 0; k < 3; k++) normals.set([c[0] / long, c[1] / long, c[2] / long], t + k * 3);
  }
  const mesh = finished(
    { positions, normals, indices: Uint32Array.from({ length: p.length / 3 }, (_, i) => i) } as Mesh,
    1,
    1,
  );
  // each facet sends back as much light as it happens to, which is what is seen of a cut stone
  for (let t = 0; t < p.length / 9; t++)
    for (let k = 0; k < 3; k++) mesh.surface![(t * 3 + k) * 8 + 7] = 0.06 + 0.94 * ((t * 0.618034 + 0.3) % 1) ** 2.4;
  return mesh;
}

/** A figure of the Romans', as strokes: each from one place to another, in a box one high. */
const STROKES: Readonly<
  Record<string, { wide: number; lines: readonly (readonly [number, number, number, number, number])[] }>
> = {
  I: { wide: 0.34, lines: [[0.17, 0, 0.17, 1, 0.15]] },
  V: {
    wide: 0.8,
    lines: [
      [0.08, 1, 0.4, 0, 0.15],
      [0.72, 1, 0.4, 0, 0.08],
    ],
  },
  X: {
    wide: 0.8,
    lines: [
      [0.08, 1, 0.72, 0, 0.15],
      [0.72, 1, 0.08, 0, 0.08],
    ],
  },
  L: {
    wide: 0.62,
    lines: [
      [0.17, 0, 0.17, 1, 0.15],
      [0.17, 0.04, 0.6, 0.04, 0.08],
    ],
  },
  // round, as near as strokes come to it: thick at its back and thin where it opens, with nothing for a serif to stand on
  C: {
    wide: 0.76,
    lines: [
      [0.13, 0.3, 0.13, 0.7, 0.15],
      [0.12, 0.66, 0.34, 0.95, 0.13],
      [0.3, 0.955, 0.56, 0.955, 0.09],
      [0.52, 0.97, 0.7, 0.75, 0.08],
      [0.12, 0.34, 0.34, 0.05, 0.13],
      [0.3, 0.045, 0.56, 0.045, 0.09],
      [0.52, 0.03, 0.7, 0.25, 0.08],
    ],
  },
};
/** The plate a number is on, and the number on it, `tall` high, about its own middle. */
export const plaque = (w: number, h: number): Mesh =>
  mergeMeshes([
    finished(lifted(extrude({ outline: roundRect(w, h, 1.1, 6), thickness: 1.2, bevel: 0.3 }), 0.5), 1, 0.6),
    finished(wire(roundRect(w - 1.3, h - 1.3, 0.6, 4), 0.12, 1.1, 6)),
    ...[-1, 1].map((side) =>
      moved(
        finished(
          turned(
            [
              [0.55, 1],
              [0.45, 1.5],
              [0, 1.65],
            ],
            16,
          ),
        ),
        side * (w / 2 - 1.7),
        0,
      ),
    ),
  ]);
export function figures(roman: string, tall: number): Mesh {
  const gap = 0.13;
  const wide = [...roman].reduce((n, c) => n + STROKES[c].wide + gap, -gap);
  let x = -wide / 2;
  const parts: Mesh[] = [];
  const bar = (x0: number, y0: number, x1: number, y1: number, thick: number) => {
    const long = Math.hypot(x1 - x0, y1 - y0) * tall,
      a = Math.atan2(y1 - y0, x1 - x0);
    const mesh = extrude({ outline: roundRect(long, thick * tall, 0.02, 1), thickness: 0.3, bevel: 0.05 });
    parts.push(finished(lifted(moved(mesh, ((x0 + x1) / 2 + x) * tall, ((y0 + y1) / 2 - 0.5) * tall, a), 1.2), 1, 1));
  };
  for (const c of roman) {
    const { wide: w, lines } = STROKES[c];
    for (const [x0, y0, x1, y1, thick] of lines) {
      bar(x0, y0, x1, y1, thick);
      // the serifs, at each end that stands on a line
      for (const [sx, sy] of [
        [x0, y0],
        [x1, y1],
      ])
        if (sy === 0 || sy === 1) if (c !== 'V' || sy === 1) bar(sx - 0.17, sy, sx + 0.17, sy, 0.06);
    }
    x += w + gap;
  }
  return mergeMeshes(parts);
}

// ---- the pipes ----

/** A pipe along a path, its corners already rounded, with a flange at each place given as a share of the way. */
export const pipe = (path: Vec3[], r: number, around = 16): Mesh => finished(rod(path, r, undefined, around), 1, 1);
/** Where two pipes are bolted together: along y. */
export const flange = (r: number): Mesh =>
  mergeMeshes([
    finished(
      sweep(
        [-0.62, -0.6, -0.08, -0.06, 0.06, 0.08, 0.6, 0.62].map((y): Vec3 => [0, y * r, 0]),
        {
          profile: circle(r, 18),
          caps: true,
          taper: (t) => [1.4, 1.5, 1.5, 1.36, 1.36, 1.5, 1.5, 1.4][Math.min(7, Math.round(t * 7))],
        },
      ),
      1,
      1,
    ),
    ...[0.5, 1.2, 1.94, 2.64].map((a) =>
      finished(
        rod(
          line(
            [1.28 * r * Math.cos(a), -0.85 * r, 1.28 * r * Math.sin(a)],
            [1.28 * r * Math.cos(a), 0.85 * r, 1.28 * r * Math.sin(a)],
          ),
          0.17 * r,
          undefined,
          6,
        ),
      ),
    ),
  ]);
/** A path through these places, its corners turned at `bend` round. */
export function bent(places: readonly Vec3[], bend: number): Vec3[] {
  const out: Vec3[] = [places[0]];
  for (let i = 1; i < places.length - 1; i++) {
    const [a, b, c] = [places[i - 1], places[i], places[i + 1]];
    const toward = (to: Vec3): Vec3 => {
      const d = [to[0] - b[0], to[1] - b[1], to[2] - b[2]],
        k = bend / Math.hypot(...d);
      return [b[0] + d[0] * k, b[1] + d[1] * k, b[2] + d[2] * k];
    };
    const from = toward(a),
      to = toward(c);
    for (let j = 0; j <= 7; j++) {
      const t = j / 7,
        u = 1 - t;
      out.push([0, 1, 2].map((k) => u * u * from[k] + 2 * u * t * b[k] + t * t * to[k]) as Vec3);
    }
  }
  out.push(places[places.length - 1]);
  return out;
}
/** A valve's wheel, about its own middle. */
export const valve = (): Mesh =>
  mergeMeshes([
    finished(wire(circleOutline(6, 56), 0.7, 0, 12)),
    ...round(5, 3, () => finished(rod(line([-3, 0, 0], [3, 0, 0]), 0.42, undefined, 8))),
    finished(
      turned(
        [
          [1.5, -3],
          [1.5, 0.6],
          [1, 1.1],
          [0, 1.2],
        ],
        28,
      ),
    ),
  ]);
