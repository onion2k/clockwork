/**
 * Two trains on rings that cross: a clockwork railway of painted tin, seen from over it. The spring takes the red one
 * round, and the last wheel the blue.
 *
 * Under each ring of rails there is a hoop, toothed on its outside where its half of the machine drives it, and a run of
 * it is seen going by in the slot between the rails. A train has hold of the hoop through the slot, as a cable car has
 * of its cable, and so it goes as its hoop does; and one that is held at a signal lets go, and stands while the hoop
 * runs on under it. Nothing else turns, and nothing can: the land in the middle belongs to both.
 *
 * All that stands still is made with the red ring's middle to the left of the blue's and as far off nought, and is
 * turned to where they are on the plate. What is of the blue ring is a mirror's picture of what is of the red.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, SURFACE_VERTEX, type Mesh } from 'artshape-render/mesh/types';
import {
  ball,
  blocked,
  carved,
  DYE,
  dyed,
  faded,
  lathed,
  limb,
  metalled,
  mixed,
  POURED,
  rise,
  shaded,
  shifted,
  sized,
  tipped,
  VARNISH,
  type Dye,
} from '../carve';
import { moved } from '../cogs';
import { lamp, mirrored, PAINT, WARM } from '../craft';
import { finished, type Finish } from '../finishes';
import { TRACK } from '../level';
import { TEETH } from '../phase';
import type { Colour } from '../pool';
import { CAR, CARS, PUFF_LASTS, PUFFS, type TwoTrains } from '../rig';
import { LAWN, radius, SIGNAL, type Seat } from '../seat';
import { block, cut } from '../sheet';
import { toothOutline } from '../teeth';
import type { Make, Put, Write } from './boards';

const TAU = Math.PI * 2;
const RED: Colour = [1, 0.03, 0.012],
  GREEN: Colour = [0.08, 1, 0.25];
const STEAM: Finish = { albedo: [0.9, 0.92, 0.95], roughness: 1, surface: { metal: 0, glow: 0.7 } };

/** What the land and all that is built on it is made of: plaster and flock, painted, with no shine to it at all. */
const FLOCK: Finish = {
  albedo: [0.5, 0.5, 0.5],
  roughness: 1,
  surface: { relief: 3, scale: 1 / 15, slope: 1, cavity: 0.9, space: 'local' },
  solid: true,
};

// ---- the colours ----

/** The two trains, and what is told of each by its colour: its hoop, its engine and the roofs of its carriages. */
const LIVERY: readonly [Dye, Dye] = [
  [0.62, 0.035, 0.02],
  [0.03, 0.16, 0.7],
];
const GRASS: Dye = [0.07, 0.145, 0.032],
  MEADOW: Dye = [0.16, 0.225, 0.05],
  HOLLOW: Dye = [0.032, 0.08, 0.025],
  EARTH: Dye = [0.2, 0.125, 0.06],
  CRAG: Dye = [0.3, 0.26, 0.2],
  BALLAST: Dye = [0.17, 0.135, 0.1],
  COPING: Dye = [0.5, 0.42, 0.3],
  TIMBER: Dye = [0.05, 0.026, 0.015],
  WATER: Dye = [0.02, 0.1, 0.11];

// ---- how high things are, off the back of the well ----

/** The two hoops' teeth, the red under the blue where they pass; what is seen of each in its slot; and how thick they are. */
const TEETH_Z = [0.4, 1.7] as const,
  BAND_Z = [3.5, 3.72] as const,
  THICK = 1;
/** The ground, the top of the stones the sleepers lie in, and the top of a rail. */
const GROUND = 3.6,
  BED = 0.42,
  RAIL = 0.34;
/** How far down the land is cut away under the stones, for the hoops. */
const TRENCH = 3;

// ---- how wide the line is, by the measure of the largest ring ----

/** The rails of the largest ring there is, by which the line and the trains on it were drawn; a smaller ring has them that much smaller. */
const DRAWN = 11.4;
/** How far off the middle of the line are: the edge of its slot, each rail, the ends of the sleepers, and the foot of the stones. */
const SLOT = 0.34,
  GAUGE = 0.92,
  SLEEPER = 1.64,
  FOOT = 2.05;

// ---- how a thing is made ----

/** A skin over so many places by so many, rounded where it bends. It faces up where the first go to the right and the second go on from there. */
function skin(m: number, n: number, at: (i: number, j: number) => Vec3, closed = false): Mesh {
  const wide = m + 1,
    positions = new Float32Array(wide * (n + 1) * 3),
    normals = new Float32Array(positions.length),
    indices = new Uint32Array(m * n * 6);
  for (let j = 0, o = 0; j <= n; j++)
    for (let i = 0; i <= m; i++, o += 3) {
      const [x, y, z] = at(i, j);
      positions[o] = x;
      positions[o + 1] = y;
      positions[o + 2] = z;
    }
  const p = (i: number, j: number) => (j * wide + i) * 3;
  for (let j = 0, o = 0; j <= n; j++)
    for (let i = 0; i <= m; i++, o += 3) {
      const a = p(Math.max(0, i - 1), j),
        b = p(Math.min(m, i + 1), j),
        c = p(i, closed && j === 0 ? n - 1 : Math.max(0, j - 1)),
        d = p(i, closed && j === n ? 1 : Math.min(n, j + 1)),
        ux = positions[b] - positions[a],
        uy = positions[b + 1] - positions[a + 1],
        uz = positions[b + 2] - positions[a + 2],
        vx = positions[d] - positions[c],
        vy = positions[d + 1] - positions[c + 1],
        vz = positions[d + 2] - positions[c + 2],
        x = uy * vz - uz * vy,
        y = uz * vx - ux * vz,
        z = ux * vy - uy * vx,
        long = Math.hypot(x, y, z) || 1;
      normals[o] = x / long;
      normals[o + 1] = y / long;
      normals[o + 2] = z / long;
    }
  for (let j = 0, o = 0; j < n; j++)
    for (let i = 0; i < m; i++, o += 6) {
      const a = j * wide + i,
        d = a + wide;
      indices[o] = indices[o + 3] = a;
      indices[o + 1] = a + 1;
      indices[o + 2] = indices[o + 4] = d + 1;
      indices[o + 5] = d;
    }
  return finished({ positions, normals, uvs: new Float32Array((positions.length / 3) * 2), indices }, 1, 1);
}
/** A mesh as it is, and another like it that a mirror shows. */
const bothWays = (mesh: Mesh): Mesh =>
  mergeMeshes([
    mesh,
    mirrored({
      ...mesh,
      positions: mesh.positions.slice(),
      normals: mesh.normals.slice(),
      indices: mesh.indices.slice(),
    }),
  ]);
/** Nothing lies as even as a sum: a little up or down, from nought to one, by where it is and always the same there. */
const uneven = (x: number, y: number) =>
  0.5 + 0.25 * Math.sin(x * 1.31 + 1.7 * Math.sin(y * 0.83)) + 0.25 * Math.sin(y * 1.77 + 1.3 * Math.sin(x * 0.61 + 2));

// ---- the two rings ----

/** Where everything of the two rings is, with the red one's middle at (-half, 0) and the blue's at (half, 0). */
interface Rings {
  /** How far out the rails are, and how far each middle is from nought. */
  readonly r: number;
  readonly half: number;
  /** How large the line is against the one it was drawn as. */
  readonly m: number;
  /** How far out from its ring's middle the land goes, and how far from nought a signal is. */
  readonly out: number;
  readonly notch: number;
}

/** So far from the red's middle and so far from the blue's, on the one side or the other. */
function meet({ half }: Rings, a: number, b: number, side: number): Vec2 {
  const x = (a * a - b * b) / (4 * half);
  return [x, side * Math.sqrt(Math.max(0, a * a - (x + half) ** 2))];
}
/** How far round the red ring from its near side to the blue one, at `a` out, it is `b` from the blue's middle. */
const until = ({ half }: Rings, a: number, b: number) =>
  Math.acos(Math.min(1, Math.max(-1, (a * a + 4 * half * half - b * b) / (4 * a * half))));

/** What there is of the red line between its crossings: a skin that goes by [how far out, how high], round each of its two runs. */
function between(rings: Rings, profile: readonly Vec2[], steps: number, clear: number): Mesh {
  const { r, half } = rings,
    n = profile.length - 1,
    round = (from: (a: number) => number, to: (a: number) => number, many: number) =>
      // from the inner edge to the outer, for it to face up
      skin(n, many, (i, j) => {
        const a = r + profile[n - i][0],
          t = from(a) + ((to(a) - from(a)) * j) / many;
        return [a * Math.cos(t) - half, a * Math.sin(t), profile[n - i][1]];
      });
  const near = until(rings, r, r - clear) / Math.PI,
    far = 1 - until(rings, r, r + clear) / Math.PI;
  return mergeMeshes([
    round(
      (a) => -until(rings, a, r - clear),
      (a) => until(rings, a, r - clear),
      Math.ceil(steps * near),
    ),
    round(
      (a) => until(rings, a, r + clear),
      (a) => TAU - until(rings, a, r + clear),
      Math.ceil(steps * far),
    ),
  ]);
}

/** How wide a rail is to either side, at its foot. */
const WIDE = 0.105;
/** The section of one that is so far off the middle of the line, by how far out and how high, outside first. */
const railAt = (off: number, z: number, m: number): Vec2[] => {
  const w = WIDE * m;
  return [
    [off + w, z],
    [off + w * 0.7, z + RAIL],
    [off - w * 0.7, z + RAIL],
    [off - w, z],
  ];
};

/** A sleeper from the one place to the other along x, whose ends are not seen. */
const plank = (from: number, to: number, w: number, z: number, top: number): Mesh =>
  faces(
    [
      [from, -w, top],
      [to, -w, top],
      [to, w, top],
      [from, w, top],
    ],
    [
      [from, -w, z],
      [to, -w, z],
      [to, -w, top],
      [from, -w, top],
    ],
    [
      [to, w, z],
      [from, w, z],
      [from, w, top],
      [to, w, top],
    ],
  );

/** The lines themselves: the stones, the sleepers and the rails of both, and a diamond where they cross. */
function lines(rings: Rings): { stones: Mesh; metal: Mesh } {
  const { r, m, out, half } = rings,
    top = GROUND + BED,
    // the land may end sooner than the stones would
    edge = Math.min(FOOT * m, out - r + 0.12),
    crossing = FOOT * m,
    shoulder = Math.min(1.62 * m, edge - 0.2),
    slot = SLOT * m;
  const outer: Vec2[] = [
      [edge, GROUND - 0.12],
      [shoulder, top],
      [slot, top],
    ],
    inner: Vec2[] = [
      [-slot, top],
      [-1.62 * m, top],
      [-FOOT * m, GROUND - 0.12],
    ],
    // the sides of the slot, which are of iron
    lips: Vec2[][] = [
      [
        [slot, top],
        [slot - 0.02, TRENCH],
      ],
      [
        [0.02 - slot, TRENCH],
        [-slot, top],
      ],
    ];
  const stones = [
    ...[outer, inner].map((side) => dyed(between(rings, side, 64, crossing), BALLAST)),
    ...lips.map((side) => dyed(between(rings, side, 64, crossing), [0.1, 0.085, 0.075])),
  ];
  // the sleepers, in two to leave the slot clear
  const n = Math.round((TAU * r) / (1.22 * m)),
    long = Math.min(SLEEPER * m, shoulder - 0.05),
    timber: Mesh[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * TAU,
      x = r * Math.cos(t) - half,
      y = r * Math.sin(t);
    if (Math.abs(Math.hypot(x - half, y) - r) < crossing + 0.2) continue;
    for (const [from, to] of [
      [slot + 0.14, long],
      [-SLEEPER * m, -slot - 0.14],
    ])
      timber.push(moved(plank(from, to, 0.18 * m, top - 0.05, top + 0.14), x, y, t));
  }
  stones.push(dyed(mergeMeshes(timber), TIMBER));
  const metal = [GAUGE, -GAUGE].map((off) => between(rings, railAt(off * m, top + 0.08, m), 64, crossing));

  // ---- where they cross ----

  const diamond: Mesh[] = [],
    plate: Mesh[] = [];
  /** A piece of what there is at a crossing, by how far it is off the middle of each line. */
  const piece = (side: number, a: readonly number[], b: readonly number[], z: (i: number, j: number) => number) =>
    skin(a.length - 1, b.length - 1, (i, j) => {
      const [x, y] = meet(rings, r + a[i], r + b[j], side);
      return [x, y, z(i, j)];
    });
  const thin = 0.13 * m;
  for (const side of [1, -1])
    for (const u of [1, -1])
      for (const v of [1, -1]) {
        // whichever way about it faces up
        const flip = u * v * side < 0,
          at = (w: number, to: readonly number[]) => to.map((d) => d * w),
          laid = (a: readonly number[], b: readonly number[], z: (i: number, j: number) => number) => {
            const [p, q] = [at(u, a), at(v, b)];
            return flip ? piece(side, [...p].reverse(), q, (i, j) => z(p.length - 1 - i, j)) : piece(side, p, q, z);
          };
        const lie = [thin, crossing * 0.79, crossing];
        plate.push(
          dyed(
            laid(lie, lie, (i, j) => (i === 2 && j === 2 ? GROUND - 0.12 : top)),
            BALLAST,
          ),
        );
        const iron = [thin, thin + 0.05, 1.3 * m, 1.36 * m];
        plate.push(
          metalled(
            laid(iron, iron, (i, j) => top + (i % 3 && j % 3 ? 0.1 : 0)),
            [0.13, 0.11, 0.1],
            1,
          ),
        );
        // the rails go through each other, and are nicked where the other's wheels go by
        const w = WIDE * m,
          rail = [GAUGE * m - w, GAUGE * m - w * 0.7, GAUGE * m + w * 0.7, GAUGE * m + w];
        for (const run of [
          [thin + 0.03, (GAUGE - 0.3) * m],
          [(GAUGE - 0.14) * m, crossing],
        ]) {
          const high = (i: number) => top + 0.08 + (i === 0 || i === 3 ? 0 : RAIL);
          diamond.push(
            laid(rail, run, (i) => high(i)),
            laid(run, rail, (_, j) => high(j)),
          );
        }
      }
  return {
    stones: mergeMeshes([bothWays(mergeMeshes(stones)), ...plate]),
    metal: metalled(mergeMeshes([bothWays(mergeMeshes(metal)), ...diamond]), [0.8, 0.8, 0.82], 1.1),
  };
}

// ---- the land ----

/** The less of two, and less than either where they are near the same. */
const least = (a: number, b: number, soft: number) => {
  const near = Math.max(0, soft - Math.abs(a - b));
  return Math.min(a, b) - (near * near) / (4 * soft);
};
/** How far outside the land a place is: two rounds with a tongue between them for each signal to stand on. */
const outside = ({ half, out, notch }: Rings, x: number, y: number) =>
  least(
    least(Math.hypot(x + half, y) - out, Math.hypot(x - half, y) - out, 0.8),
    Math.hypot(x, Math.abs(y) - notch) - 1.45,
    1.6,
  );
/** The line round the land, seen from the middle of it. */
function shore(rings: Rings, n = 88): Vec2[] {
  return Array.from({ length: n }, (_, i): Vec2 => {
    const c = Math.cos((i / n) * TAU),
      s = Math.sin((i / n) * TAU);
    let near = 0,
      far = rings.half + rings.out + 4;
    for (let k = 0; k < 14; k++) {
      const mid = (near + far) / 2;
      if (outside(rings, mid * c, mid * s) < 0) near = mid;
      else far = mid;
    }
    return [near * c, near * s];
  });
}

/** A hill: where its top is, how high, how far it goes, and how much of that is flat. */
interface Hill {
  readonly x: number;
  readonly y: number;
  readonly tall: number;
  readonly wide: number;
  readonly flat: number;
}
/** How far a place is off the nearer line. */
const offLine = ({ half, r }: Rings, x: number, y: number) =>
  Math.min(Math.abs(Math.hypot(x + half, y) - r), Math.abs(Math.hypot(x - half, y) - r));

/** How high the land is at a place, where there is no line. */
function height(rings: Rings, hills: readonly Hill[], x: number, y: number): number {
  let up = 0;
  for (const h of hills) {
    const far = Math.hypot(x - h.x, y - h.y) / h.wide,
      t = 1 - rise(h.flat, 1, far);
    up += h.tall * t;
  }
  const off = offLine(rings, x, y) / rings.m;
  // it is cut away beside a line, and all but gone under it
  return GROUND + up * rise(FOOT + 0.1, FOOT + 1.7, off) + 0.16 * (uneven(x, y) - 0.5) * rise(FOOT, FOOT + 1, off);
}

/** How far apart the places are that the land is made by. */
const GRID = 0.8;
/** The land itself: green where it is low, paler on the hills, earth round the pond and stone where it is steep. */
function land(rings: Rings, hills: readonly Hill[], pond: Hill, turn: number): Mesh {
  const { half, out, notch, m } = rings,
    far = half + out + 0.3,
    high = Math.max(out, notch + 1.6) + 0.3,
    across = Math.ceil((2 * far) / GRID),
    along = Math.ceil((2 * high) / GRID);
  const kept = new Uint8Array((across + 1) * (along + 1));
  const mesh = skin(across, along, (i, j) => {
    let x = -far + (2 * far * i) / across,
      y = -high + (2 * high * j) / along,
      o = outside(rings, x, y);
    if (o < 0) kept[j * (across + 1) + i] = 1;
    else if (o >= 1.4) return [x, y, GROUND];
    else
      // what is just past the edge is drawn in to it
      for (let k = 0; k < 3; k++) {
        const e = 0.05,
          gx = (outside(rings, x + e, y) - o) / e,
          gy = (outside(rings, x, y + e) - o) / e;
        x -= gx * o;
        y -= gy * o;
        o = outside(rings, x, y);
      }
    const under = offLine(rings, x, y) < 0.95 * m;
    return [x, y, under ? TRENCH - 0.1 : height(rings, hills, x, y)];
  });
  // only the squares with something of the land in them
  const all = mesh.indices,
    some: number[] = [];
  for (let o = 0; o < all.length; o += 6)
    if (kept[all[o]] || kept[all[o + 1]] || kept[all[o + 2]] || kept[all[o + 5]])
      for (let k = 0; k < 6; k++) some.push(all[o + k]);
  mesh.indices = Uint32Array.from(some);
  // its colours go by how high it is and how steep
  dyed(mesh, GRASS);
  const { positions: p, normals, surface } = mesh,
    // the lamp is up to the left of it, whichever way it lies: its shade is painted on as well, as it was on tin
    lx = -0.52 * Math.cos(turn) + 0.42 * Math.sin(turn),
    ly = 0.52 * Math.sin(turn) + 0.42 * Math.cos(turn);
  for (let o = 0, s = 0; o < p.length; o += 3, s += SURFACE_VERTEX) {
    const x = p[o],
      y = p[o + 1],
      up = p[o + 2] - GROUND;
    // what is well under the stones is not seen, nor what is outside
    if (up < -0.3 || (up === 0 && normals[o + 2] === 1)) continue;
    const steep = 1 - normals[o + 2];
    let dye = mixed(mixed(HOLLOW, GRASS, rise(-0.3, 0.8, up + uneven(x, y) * 0.9)), MEADOW, rise(1.2, 3.6, up));
    dye = mixed(dye, CRAG, rise(0.4, 0.62, steep) * (0.6 + 0.4 * uneven(y * 3, x * 3)));
    const wet = Math.hypot(x - pond.x, y - pond.y) / pond.wide;
    dye = mixed(EARTH, dye, rise(1, 1.24, wet));
    const shade = 0.4 + 0.6 * Math.max(0, (normals[o] * lx + normals[o + 1] * ly + normals[o + 2] * 0.74) / 0.74);
    for (let k = 0; k < 3; k++) surface![s + k] = dye[k] * 2 * shade;
  }
  return mesh;
}
/** A lane, laid over the land from place to place. */
function lane(rings: Rings, hills: readonly Hill[], path: readonly Vec2[], wide: number): Mesh {
  const line = through(path);
  return dyed(
    skin(2, line.length - 1, (i, j) => {
      const [ax, ay] = line[Math.max(0, j - 1)],
        [bx, by] = line[Math.min(line.length - 1, j + 1)],
        long = Math.hypot(bx - ax, by - ay) || 1,
        off = (i - 1) * wide,
        x = line[j][0] + (off * (by - ay)) / long,
        y = line[j][1] - (off * (bx - ax)) / long;
      return [x, y, height(rings, hills, x, y) + (i === 1 ? 0.14 : 0.02)];
    }),
    [0.5, 0.36, 0.2],
  );
}
/** A field between four corners, in ridges from the first side to the third. */
function field(rings: Rings, hills: readonly Hill[], corners: readonly Vec2[], ridges: number, crop: Dye): Mesh {
  // whichever way about it is told, it faces up
  const [a, b, c, d] =
      (corners[1][0] - corners[0][0]) * (corners[3][1] - corners[0][1]) -
        (corners[1][1] - corners[0][1]) * (corners[3][0] - corners[0][0]) >
      0
        ? corners
        : [corners[1], corners[0], corners[3], corners[2]],
    mesh = dyed(
      skin(2 * ridges, 4, (i, j) => {
        const u = i / (2 * ridges),
          v = j / 4,
          x = (a[0] * (1 - u) + b[0] * u) * (1 - v) + (d[0] * (1 - u) + c[0] * u) * v,
          y = (a[1] * (1 - u) + b[1] * u) * (1 - v) + (d[1] * (1 - u) + c[1] * u) * v;
        return [x, y, height(rings, hills, x, y) + (i % 2 ? 0.26 : 0.06)];
      }),
      crop,
    ),
    { surface } = mesh;
  for (let v = 0; v < mesh.positions.length / 3; v++)
    if ((v % (2 * ridges + 1)) % 2 === 0) for (let k = 0; k < 3; k++) surface![v * SURFACE_VERTEX + k] *= 0.45;
  return mesh;
}
/** A line through these, open at its ends. */
function through(p: readonly Vec2[], fine = 5): Vec2[] {
  const n = p.length - 1,
    at = (i: number) => p[Math.min(n, Math.max(0, i))];
  return Array.from({ length: n * fine + 1 }, (_, i): Vec2 => {
    const s = Math.min(n - 1, Math.floor(i / fine)),
      t = i / fine - s,
      [a, b, c, d] = [at(s - 1), at(s), at(s + 1), at(s + 2)],
      go = (k: 0 | 1) =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * t +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
          (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
    return [go(0), go(1)];
  });
}
/** The edge of the land: a wall of stone with a coping to it. */
function wall(line: readonly Vec2[]): Mesh {
  const n = line.length,
    steps: Vec2[] = [
      [0.12, GROUND - 0.1],
      [0.1, GROUND - 1],
    ],
    cap: Vec2[] = [
      [-0.26, GROUND - 0.1],
      [-0.16, GROUND + 0.18],
      [0.14, GROUND + 0.16],
      [0.22, GROUND - 0.12],
    ];
  const round = (section: readonly Vec2[]) =>
    skin(
      section.length - 1,
      n,
      (i, j) => {
        const [ax, ay] = line[(j + n - 1) % n],
          [bx, by] = line[(j + 1) % n],
          long = Math.hypot(bx - ax, by - ay),
          [x, y] = line[j % n],
          [off, z] = section[i];
        return [x + (off * (by - ay)) / long, y - (off * (bx - ax)) / long, z];
      },
      true,
    );
  return mergeMeshes([shaded(dyed(round(steps), CRAG), 2, GROUND - 1, GROUND, 0.4), dyed(round(cap), COPING)]);
}

// ---- what stands on it ----

/** A tree that is as high as it is told: a fir in three skirts, each lighter at its hem, or a round one. */
const fir = (tall: number): Mesh =>
  mergeMeshes(
    [
      [0.06, 0.38, 0.5],
      [0.32, 0.29, 0.42],
      [0.58, 0.19, 0.42],
    ].map(([z, r, h], i) =>
      shifted(
        faded(
          lathed(
            [
              [r * tall, 0],
              [r * tall * 0.5, h * tall * 0.42],
              [0, h * tall],
            ],
            2,
            9 - i,
          ),
          2,
          0,
          h * tall * 0.6,
          [0.045 + 0.015 * i, 0.19 + 0.04 * i, 0.075],
          [0.012, 0.055, 0.03],
        ),
        0,
        0,
        z * tall,
      ),
    ),
  );
const oak = (tall: number, dye: Dye): Mesh => {
  const w = tall * 0.42;
  return mergeMeshes([
    shifted(dyed(ball(w, w, tall * 0.4, 8), mixed(dye, HOLLOW, 0.5)), 0, 0, tall * 0.42),
    shifted(dyed(ball(w * 0.74, w * 0.72, tall * 0.34, 7), dye), -w * 0.16, w * 0.2, tall * 0.62),
    shifted(dyed(ball(w * 0.5, w * 0.5, tall * 0.26, 6), mixed(dye, MEADOW, 0.4)), w * 0.42, -w * 0.3, tall * 0.6),
  ]);
};

/** Flat pieces of something, each with so many corners, facing the way they go round to the left. */
function faces(...these: readonly (readonly Vec3[])[]): Mesh {
  let corners = 0;
  for (const o of these) corners += o.length;
  const positions = new Float32Array(corners * 3),
    normals = new Float32Array(corners * 3),
    indices = new Uint32Array((corners - 2 * these.length) * 3);
  let at = 0,
    next = 0;
  for (const o of these) {
    const [a, b, c] = o,
      [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
      [x, y, z] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx],
      long = Math.hypot(x, y, z) || 1;
    for (let i = 0; i < o.length; i++) {
      positions.set(o[i], (at + i) * 3);
      normals[(at + i) * 3] = x / long;
      normals[(at + i) * 3 + 1] = y / long;
      normals[(at + i) * 3 + 2] = z / long;
      if (i < 2) continue;
      indices[next++] = at;
      indices[next++] = at + i - 1;
      indices[next++] = at + i;
    }
    at += o.length;
  }
  return finished({ positions, normals, uvs: new Float32Array(corners * 2), indices }, 1, 1);
}
/** A box with nothing under it. */
const crate = (w: number, h: number, z: number, tall: number): Mesh => {
  const [x, y, t] = [w / 2, h / 2, z + tall];
  return faces(
    [
      [-x, -y, t],
      [x, -y, t],
      [x, y, t],
      [-x, y, t],
    ],
    ...[0, 1, 2, 3].map((i): Vec3[] => {
      const corner = (k: number): Vec2 => [k % 4 === 0 || k % 4 === 3 ? -x : x, k % 4 < 2 ? -y : y],
        [a, b] = [corner(i), corner(i + 1)];
      return [
        [...a, z],
        [...b, z],
        [...b, t],
        [...a, t],
      ];
    }),
  );
};
/** A roof with a ridge along x, that comes out over its walls. */
const ridged = (w: number, h: number, z: number, tall: number): Mesh => {
  const [x, y, t] = [w / 2, h / 2, z + tall];
  return faces(
    [
      [-x, -y, z],
      [x, -y, z],
      [x, 0, t],
      [-x, 0, t],
    ],
    [
      [x, y, z],
      [-x, y, z],
      [-x, 0, t],
      [x, 0, t],
    ],
    [
      [x, -y, z],
      [x, y, z],
      [x, 0, t],
    ],
    [
      [-x, y, z],
      [-x, -y, z],
      [-x, 0, t],
    ],
  );
};
const THATCH: Dye = [0.5, 0.3, 0.1],
  TILE: Dye = [0.4, 0.15, 0.07],
  SLATE: Dye = [0.16, 0.17, 0.19],
  LIME: Dye = [0.78, 0.7, 0.55],
  VERDIGRIS: Dye = [0.2, 0.46, 0.36];
/** A cottage, along x: its walls, its roof and a chimney. It goes down a little into the hill it is on. */
const cottage = (w: number, h: number, roof: Dye): Mesh => {
  const eaves = 1.15,
    tall = h * 0.66;
  return mergeMeshes([
    dyed(crate(w, h, -1, eaves + 1), LIME),
    dyed(crate(w + 0.3, h + 0.36, eaves - 0.12, 0.13), mixed(roof, DYE.soot, 0.6)),
    dyed(ridged(w + 0.3, h + 0.36, eaves, tall), roof),
    dyed(ridged(w + 0.34, 0.3, eaves + tall - 0.1, 0.17), mixed(roof, LIME, 0.3)),
    shifted(dyed(crate(0.36, 0.36, 1, tall + 0.6), TILE), w * 0.26, 0),
    shifted(dyed(crate(0.24, 0.24, 1.6 + tall, 0.02), DYE.soot), w * 0.26, 0),
  ]);
};
/** What is lit of a house: two windows on each long side of it and one at each end. */
const windows = (w: number, h: number, z = 0.42): Mesh =>
  mergeMeshes(
    [
      [-w * 0.24, -h / 2, 0],
      [w * 0.24, -h / 2, 0],
      [w / 2, 0, 1],
      [w * 0.24, h / 2, 2],
      [-w * 0.24, h / 2, 2],
      [-w / 2, 0, 3],
    ].map(([x, y, quarter]) => {
      const pane = faces([
        [-0.22, -0.03, z],
        [0.22, -0.03, z],
        [0.22, -0.03, z + 0.5],
        [-0.22, -0.03, z + 0.5],
      ]);
      return moved(pane, x, y, (quarter * Math.PI) / 2);
    }),
  );
/** A church with a spire, which is the highest thing there is. */
const church = (): Mesh =>
  mergeMeshes([
    dyed(crate(2.7, 1.5, -1, 2.5), LIME),
    dyed(ridged(2.9, 1.9, 1.45, 1.1), SLATE),
    shifted(dyed(crate(1.36, 1.36, -1, 3.1), LIME), -1.5, 0),
    shifted(dyed(crate(1.5, 1.5, 2.1, 0.14), DYE.cream), -1.5, 0),
    shifted(
      dyed(
        lathed(
          [
            [0.74, 0],
            [0.4, 0.5],
            [0, 1.6],
          ],
          2,
          8,
        ),
        VERDIGRIS,
      ),
      -1.5,
      0,
      2.24,
    ),
    shifted(metalled(ball(0.12, 0.12, 0.12, 6), DYE.gold), -1.5, 0, 3.8),
  ]);
/** A sheep, which is seen from over it. */
const sheep = (): Mesh =>
  mergeMeshes([
    shifted(dyed(ball(0.34, 0.24, 0.24, 6), DYE.ivory), 0, 0, 0.3),
    shifted(dyed(crate(0.2, 0.18, 0.26, 0.2), DYE.soot), 0.38, 0),
  ]);
/** A boat with its sail up. */
const boat = (): Mesh =>
  mergeMeshes([
    dyed(
      cut(
        [
          [0.75, 0],
          [0.3, 0.26],
          [-0.5, 0.22],
          [-0.5, -0.22],
          [0.3, -0.26],
        ],
        0,
        0.24,
        0.05,
      ),
      DYE.oak,
    ),
    dyed(
      faces([
        [-0.45, 0.22, 0.35],
        [0.1, 0.34, 1.7],
        [0.55, 0.02, 0.35],
      ]),
      DYE.ivory,
    ),
  ]);

/** The platform between the two lines, where one waits for either train, and the roof over it. */
function station(rings: Rings, turn: number): Mesh[] {
  const { r, m, half } = rings,
    a = r - (FOOT + 0.12) * m,
    wide = a - half,
    tall = Math.sqrt(a * a - half * half) * 0.72,
    side = Array.from({ length: 11 }, (_, i): Vec2 => {
      const y = tall * (i / 5 - 1);
      return [Math.sqrt(a * a - y * y) - half, y];
    }),
    outline = [...side, ...side.map(([x, y]): Vec2 => [-x, -y])];
  const long = tall * 1.56,
    roof = 2 * wide * 0.84,
    bays = 7,
    bay = long / bays,
    over = GROUND + 2.1,
    tower = Math.max(1.5 * m, roof * 0.6);
  // those who wait for a train, at either end of it
  const people = Array.from({ length: 6 }, (_, i) => {
    const y = (i % 2 ? 1 : -1) * (long / 2 + 0.3 + (i >> 1) * 0.3);
    return shifted(
      person([DYE.plum, DYE.walnut, DYE.oak, DYE.dusk, DYE.moss, DYE.oak][i]),
      (((i * 5) % 7) / 7 - 0.4) * wide,
      y,
    );
  });
  return [
    dyed(carved(outline, GROUND - 0.2, 0.7, { edge: 0.1, swell: 0, steps: 1 }), DYE.cream),
    dyed(
      carved(
        outline.map(([x, y]): Vec2 => [x * 0.84, y * 0.96]),
        GROUND - 0.2,
        0.74,
        { edge: 0.05, swell: 0, steps: 1 },
      ),
      DYE.stone,
    ),
    ...people.map((mesh) => shifted(mesh, 0, 0, GROUND + 0.55)),
    // its roof, on posts: glass, with a rib between one bay and the next
    ...[-0.4, 0, 0.4].map((t) => shifted(dyed(crate(0.22, 0.22, GROUND, 2.4), DYE.iron), 0, t * long)),
    moved(
      mergeMeshes([
        dyed(crate(long + 0.16, roof, over, 0.14), DYE.cream),
        ...Array.from({ length: bays }, (_, i) =>
          shifted(
            dyed(ridged(bay - 0.14, roof - 0.2, over + 0.12, 0.62), i % 2 ? [0.07, 0.2, 0.17] : [0.09, 0.25, 0.2], {
              rough: 0.6,
            }),
            (i - (bays - 1) / 2) * bay,
            0,
          ),
        ),
        dyed(ridged(long + 0.02, 0.3, over + 0.68, 0.14), DYE.cream),
      ]),
      0,
      0,
      Math.PI / 2,
    ),
    // and a clock in the middle of it, over all
    dyed(crate(tower, tower, over, 1.1), TILE),
    dyed(shifted(crate(tower + 0.16, tower + 0.16, 0, 0.12), 0, 0, over + 1.1), DYE.cream),
    ...[
      { r: 0.44, z: 1.22, dye: DYE.soot },
      { r: 0.37, z: 1.27, dye: DYE.ivory },
    ].map(({ r: face, z, dye }) =>
      dyed(
        shifted(
          lathed(
            [
              [face * tower, 0],
              [face * tower, 0.04],
              [0, 0.05],
            ],
            2,
            16,
          ),
          0,
          0,
          over + z,
        ),
        dye,
      ),
    ),
    // ten past ten, as they all are in a shop window
    ...[
      { long: 0.24, at: 2.4 },
      { long: 0.32, at: 0.6 },
    ].map(({ long: hand, at: a }) =>
      moved(
        shifted(dyed(crate(hand * tower, 0.09, over + 1.3, 0.05), DYE.soot), (hand * tower) / 2, 0),
        0,
        0,
        a - turn,
      ),
    ),
  ];
}
/** One of those on the platform: a coat, and a head or a hat. */
const person = (coat: Dye): Mesh =>
  mergeMeshes([
    dyed(
      lathed(
        [
          [0.2, 0],
          [0.17, 0.5],
          [0, 0.62],
        ],
        2,
        7,
      ),
      coat,
    ),
    dyed(crate(0.2, 0.2, 0.58, 0.2), DYE.skin),
  ]);

// ---- the trains ----

/**
 * Bent to go round a ring of this size: what is made along x is put round nought, with its middle at `r` along x. It is
 * the same whichever way it goes, for something that has two ends alike.
 */
function bent(mesh: Mesh, r: number): Mesh {
  const { positions: p, normals: n } = mesh;
  for (let i = 0; i < p.length; i += 3) {
    const t = p[i] / r,
      out = r - p[i + 1],
      c = Math.cos(t),
      s = Math.sin(t),
      // along it, and in from it
      [along, off] = [n[i], n[i + 1]];
    p[i] = out * c;
    p[i + 1] = out * s;
    n[i] = -off * c - along * s;
    n[i + 1] = -off * s + along * c;
  }
  return mesh;
}
/** A roof along x, over an arch: with its ends rounded down, and as many steps as it takes to bend. */
function arched(long: number, wide: number, z: number, tall: number, ends = 0.2, steps = 5, around = 8): Mesh {
  const x: number[] = [-long / 2, -long / 2 + ends * 0.25, -long / 2 + ends];
  for (let i = 1; i < steps; i++) x.push(-long / 2 + ends + ((long - 2 * ends) * i) / steps);
  x.push(long / 2 - ends, long / 2 - ends * 0.25, long / 2);
  const last = x.length - 1,
    full = (i: number) => (i === 0 || i === last ? 0 : i === 1 || i === last - 1 ? 0.66 : 1);
  return skin(last, around, (i, j) => {
    const a = -Math.PI / 2 + (j / around) * Math.PI,
      f = full(i);
    return [x[i], (wide / 2) * Math.sin(a) * (0.9 + 0.1 * f), z + tall * Math.cos(a) * f];
  });
}
/** How much wider and taller a train is than it was drawn, for its length: it is what is looked at. */
const STOUT = 1.1;
const BUFF: Dye = [0.86, 0.72, 0.46];

/** Turned, and put where it goes: on its end, or lying along the engine. */
const turnery = (profile: Vec2[], axis: 0 | 2, around: number, x: number, y: number, z: number): Mesh =>
  shifted(lathed(profile, axis, around), x, y, z);
/** How high the middle of the boiler is, and how far before the middle of the engine its chimney. */
const BOILER = 1.8,
  CHIMNEY = 1.4;
/** The engine, along x, of the size that goes on the largest ring. */
function engine(coat: Dye): Mesh {
  const brass = (mesh: Mesh) => metalled(mesh, DYE.gold, 0.6),
    iron = (mesh: Mesh) => dyed(mesh, DYE.iron, { rough: 1.2 }),
    hoops = [-0.12, 0.98].map((x) =>
      turnery(
        [
          [0.84, 0],
          [0.89, 0.02],
          [0.89, 0.12],
          [0.84, 0.14],
        ],
        0,
        16,
        x,
        0,
        BOILER,
      ),
    );
  return mergeMeshes([
    dyed(crate(3.1, 1.5, 0.1, 0.5), DYE.soot),
    dyed(block(3.5, 2.5, 0.55, 0.24, 0.2), mixed(coat, DYE.soot, 0.55)),
    // what is beside the boiler: a tank with a line of gold along it, a cylinder, and a buffer
    ...[1, -1].flatMap((s) => [
      shifted(dyed(block(1.55, 0.46, 0.75, 1, 0.12), coat), 0.02, s),
      shifted(brass(crate(1.3, 0.09, 1.7, 0.08)), 0.02, s * 1.02),
      shifted(metalled(block(0.72, 0.42, 0.62, 0.5, 0.12), DYE.steel, 0.9), 1.28, s * 1.12),
      metalled(
        turnery(
          [
            [0.1, 0],
            [0.24, 0.22],
            [0.24, 0.3],
            [0, 0.32],
          ],
          0,
          8,
          1.72,
          s * 0.82,
          0.8,
        ),
        DYE.steel,
      ),
    ]),
    dyed(
      turnery(
        [
          [0.84, 0],
          [0.84, 1.85],
        ],
        0,
        18,
        -0.85,
        0,
        BOILER,
      ),
      coat,
    ),
    ...hoops.map(brass),
    // the smokebox and its door
    iron(
      turnery(
        [
          [0.88, 0],
          [0.88, 0.62],
          [0.74, 0.76],
          [0, 0.86],
        ],
        0,
        18,
        1.04,
        0,
        BOILER,
      ),
    ),
    shifted(dyed(block(0.2, 2.5, 0.45, 0.6, 0.06), coat), 1.72, 0),
    // the chimney, with a lip of brass and the dark in it
    iron(
      turnery(
        [
          [0.42, 0],
          [0.29, 0.25],
          [0.31, 1.25],
        ],
        2,
        12,
        CHIMNEY,
        0,
        2.5,
      ),
    ),
    brass(
      turnery(
        [
          [0.31, 0],
          [0.52, 0.16],
          [0.52, 0.34],
          [0.32, 0.36],
        ],
        2,
        14,
        CHIMNEY,
        0,
        3.7,
      ),
    ),
    dyed(
      turnery(
        [
          [0.34, 0],
          [0, 0.01],
        ],
        2,
        10,
        CHIMNEY,
        0,
        4.03,
      ),
      DYE.soot,
      { rough: 2 },
    ),
    // the dome, and the valve before the cab
    brass(
      turnery(
        [
          [0.46, 0],
          [0.34, 0.14],
          [0.34, 0.4],
          [0.22, 0.62],
          [0, 0.7],
        ],
        2,
        12,
        0.42,
        0,
        2.56,
      ),
    ),
    brass(
      turnery(
        [
          [0.2, 0],
          [0.14, 0.45],
          [0, 0.56],
        ],
        2,
        8,
        -0.46,
        0,
        2.55,
      ),
    ),
    // the cab
    shifted(dyed(block(0.8, 2.4, 0.75, 1.85, 0.06), coat), -1.3, 0),
    shifted(brass(block(1.08, 2.7, 2.52, 0.16, 0.2)), -1.32, 0),
    shifted(dyed(arched(1.02, 2.62, 2.64, 0.52, 0.12, 2), BUFF), -1.32, 0),
  ]);
}
/** What a train has hold of its hoop by: an arm out of the front of the engine, and a blade down through the slot. */
const shoe = (): Mesh =>
  metalled(
    mergeMeshes([
      shifted(block(0.7, 0.34, 0.5, 0.16, 0.08), 2, 0),
      shifted(block(0.3, 0.34, -0.85, 1.5, 0.08), 2.24, 0),
    ]),
    DYE.gold,
    0.7,
  );
/** How far that is lifted, where the train is not going as its hoop does. */
const LIFTED = 0.62;
/** A carriage, along x, as it is before it is bent. */
const carriage = (coat: Dye): Mesh =>
  mergeMeshes([
    dyed(crate(3.75, 0.3, 0.4, 0.3), DYE.soot),
    dyed(crate(3.1, 1.6, 0.1, 0.5), DYE.soot),
    dyed(block(3.24, 2.3, 0.5, 1.6, 0.24), mixed(coat, DYE.soot, 0.3)),
    dyed(block(3.4, 2.64, 2, 0.16, 0.34), DYE.gold),
    dyed(arched(3.32, 2.54, 2.12, 0.72, 0.3, 5, 8), coat),
    dyed(arched(2.72, 1.06, 2.66, 0.36, 0.12, 5, 4), DYE.gold),
  ]);
/** The glass along its roof, which is lit: so many panes. */
const PANES = 5;
const glass = (): Mesh =>
  mergeMeshes(
    Array.from({ length: PANES }, (_, i) =>
      shifted(arched(0.4, 0.78, 2.74, 0.36, 0.06, 1, 4), (i - (PANES - 1) / 2) * 0.51, 0),
    ),
  );

/** The rods that join its wheels, which go to and fro on either side of it. */
const rods = (): Mesh =>
  mergeMeshes([1, -1].map((s) => shifted(metalled(crate(1.9, 0.14, 0.6, 0.2), DYE.steel, 0.6), 0.1, s * 1.38)));

// ---- the hoops, and the signals ----

/** A hoop with its teeth round it, and what is seen of it in the slot: a band with a mark on it every so far. */
function hoop(teeth: number, rings: Rings, half: 0 | 1): Mesh {
  const { r, m } = rings,
    coat = LIVERY[half],
    outline = toothOutline(teeth / TEETH).filter((_, i) => [0, 2, 4, 5, 7, 9].includes(i % 10)),
    n = Math.round((TAU * r) / (1.1 * m)),
    round = (from: number, to: number, z: number, steps: number, a = 0, b = TAU) =>
      skin(1, steps, (i, j) => {
        const t = a + ((b - a) * j) / steps,
          d = i ? to : from;
        return [d * Math.cos(t), d * Math.sin(t), z];
      });
  const w = (SLOT + 0.12) * m;
  return mergeMeshes([
    dyed(cut(outline, TEETH_Z[half], THICK, 0.2), mixed(coat, DYE.soot, 0.15), { metal: 0.5, rough: 1.1 }),
    dyed(round(r - w, r + w, BAND_Z[half], 64), mixed(coat, DYE.soot, 0.62), { rough: 1.4 }),
    dyed(
      mergeMeshes(
        Array.from({ length: n }, (_, i) => {
          const t = (i / n) * TAU;
          return round(r - w, r + w, BAND_Z[half] + 0.05, 1, t, t + (0.2 * m) / r);
        }),
      ),
      mixed(coat, BUFF, 0.3),
    ),
  ]);
}

/** How far a signal leans back to be seen, and where on its board the two lamps are, along it from its foot. */
const LEANS = 0.75,
  BOARD = [3.25, 1.75] as const,
  STEM = -1.75,
  LENS = 0.62;
/** A signal: a white post on a foot of stone, and a black board with a hood over each of its lamps. */
function signal(): Mesh {
  const board = Array.from({ length: 20 }, (_, i): Vec2 => {
    const a = (i / 20) * TAU,
      [c, s] = [Math.cos(a), Math.sin(a)];
    return [1.08 * c, 2.5 + (s < 0 ? -0.75 : 0.75) + 1.08 * s];
  });
  const flat = mergeMeshes([
    dyed(
      limb(
        [
          [0, 0, 0],
          [0, 4.4, 0],
        ],
        0.2,
        8,
      ),
      DYE.ivory,
    ),
    dyed(carved(board, 0.12, 0.2, { edge: 0.06, swell: 0, steps: 1 }), DYE.ivory),
    dyed(
      carved(
        board.map(([x, y]): Vec2 => [x * 0.86, 2.5 + (y - 2.5) * 0.93]),
        0.2,
        0.2,
        { edge: 0.06, swell: 0, steps: 1 },
      ),
      DYE.soot,
    ),
    // a hood over the upper half of each
    ...BOARD.map((y) =>
      dyed(
        skin(1, 10, (i, j) => {
          const a = -0.25 + (j / 10) * (Math.PI + 0.5),
            q = LENS + 0.08;
          return [q * Math.cos(a), y + q * Math.sin(a), i ? 0.3 : 1];
        }),
        DYE.iron,
      ),
    ),
  ]);
  return mergeMeshes([
    shifted(tipped(flat, 0, LEANS), 0, STEM, GROUND + 0.2),
    shifted(dyed(blocked(1.1, 0.9, GROUND - 0.1, 0.5, 0.15), CRAG), 0, STEM),
  ]);
}
/** A lens, that gives the light of a signal. */
const lens = (): Mesh =>
  lathed(
    [
      [1, 0],
      [0.86, 0.34],
      [0.5, 0.56],
      [0, 0.64],
    ],
    2,
    18,
  );

// ---- all of it, put together ----

/** What there is on the land, of two finishes, and what is lit of it. */
interface Country {
  readonly flock: Mesh;
  readonly varnished: Mesh;
  readonly windows: Mesh;
}
/** The land in the two rings: a village on a hill in the red one, and a wood with a pond under it in the blue. */
function country(rings: Rings, turn: number): Country {
  const { r, m } = rings,
    // a place in one round or the other, from the middle of what its neighbour has left of it, and up is up the plate
    up = Math.cos(turn) < 0 ? -m : m,
    on = (side: number, x: number, y: number): Vec2 => [side * r + x * m, y * up];
  const hill = (side: number, x: number, y: number, tall: number, wide: number, flat: number): Hill => {
    const [u, v] = on(side, x, y);
    return { x: u, y: v, tall: tall * m, wide: wide * m, flat };
  };
  const hills = [
      hill(-1, 0, 2.4, 3.3, 6.2, 0.16),
      hill(-1, 0.6, -6.4, 1, 3.6, 0.1),
      hill(1, 2.9, 3.2, 4.5, 5.8, 0.1),
      hill(1, -2.6, 4.6, 1.7, 3.4, 0.1),
      // the pond lies in a hollow
      hill(1, 0, -3.8, -0.5, 3.4, 0.5),
    ],
    pond = hill(1, 0, -3.8, 0, 2.7, 0);
  /** Something stood on the land. */
  const stands = (mesh: Mesh, [x, y]: Vec2, angle: number) =>
    moved(shifted(sized(mesh, m), 0, 0, height(rings, hills, x, y)), x, y, angle);

  // each house by its place, which way about it is, and how large, for its windows to be put in it
  const houses: readonly { mesh: Mesh; place: Vec2; angle: number; w: number; h: number }[] = [
    { mesh: church(), place: on(-1, 0.6, 2.8), angle: 0.12, w: 2.7, h: 1.5 },
    { mesh: cottage(2.3, 1.6, THATCH), place: on(-1, -3, -0.9), angle: 0.5, w: 2.3, h: 1.6 },
    { mesh: cottage(2.2, 1.5, TILE), place: on(-1, 1.7, -2.4), angle: -0.3, w: 2.2, h: 1.5 },
    { mesh: cottage(2.1, 1.5, SLATE), place: on(-1, 3.3, 1), angle: 1.2, w: 2.1, h: 1.5 },
    { mesh: cottage(2.4, 1.6, THATCH), place: on(1, -2.3, -0.4), angle: 0.3, w: 2.4, h: 1.6 },
  ];
  const trees: Mesh[] = [],
    plant = (mesh: Mesh, place: Vec2, angle: number) => {
      // none where a train would brush by it
      if (offLine(rings, ...place) >= (FOOT + 0.7) * m) trees.push(stands(mesh, place, angle));
    };
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4,
      d = 0.98 * Math.sqrt(i + 0.6),
      tall = 2 + ((i * 5) % 7) * 0.13;
    plant(
      i % 5 === 3 ? oak(tall * 0.85, DYE.leaf) : fir(tall),
      on(1, 1.5 + d * Math.cos(a), 3.6 + d * Math.sin(a) * 1.15),
      i,
    );
  }
  for (const [side, x, y, tall] of [
    [-1, -3.2, 4.6, 1.9],
    [-1, 2.6, 5.9, 2.1],
    [-1, 1.4, 6.8, 1.7],
    [-1, 2.6, -4.9, 2.2],
    [-1, 2, -6.4, 1.8],
    [1, -2.8, -6.2, 2],
    [1, 2.9, -4.4, 2.1],
    [1, 1.2, -7, 1.8],
  ])
    plant(oak(tall, x < 0 ? DYE.leaf : [0.17, 0.25, 0.05]), on(side, x, y), x);
  const flock = [
    [-0.6, -0.3],
    [0.7, 0.2],
    [1.5, -0.6],
    [-1.6, 0.4],
    [0.2, -0.9],
  ].map(([x, y], i) => stands(sheep(), on(-1, x, y), i * 2.1));
  const path = [on(-1, 3.4, 3.4), on(-1, 3.3, -0.2), on(-1, 0.6, -1.5), on(-1, -2, -1.7), on(-1, -3.4, 0.6)],
    wheat = [on(-1, -2.4, -3), on(-1, 0.2, -3), on(-1, 0.8, -6.2), on(-1, -1, -5.6)];
  const { stones, metal } = lines(rings),
    water = carved(
      Array.from({ length: 22 }, (_, i): Vec2 => {
        const a = (i / 22) * TAU,
          d = pond.wide * (0.88 + 0.12 * Math.sin(2 * a + 0.6));
        return [pond.x + d * Math.cos(a), pond.y + d * Math.sin(a)];
      }),
      GROUND - 0.1,
      0.24,
      { edge: 0.05, swell: 0, steps: 1 },
    );
  return {
    flock: mergeMeshes([
      land(rings, hills, pond, turn),
      stones,
      wall(shore(rings)),
      lane(rings, hills, path, 0.3 * m),
      field(rings, hills, wheat, 6, [0.55, 0.38, 0.1]),
      ...trees,
      ...houses.map(({ mesh, place, angle }) => stands(mesh, place, angle)),
      ...flock,
      ...station(rings, turn),
    ]),
    varnished: mergeMeshes([
      metal,
      dyed(water, WATER, { rough: 0.35 }),
      // its sail is to the front whichever way the land lies
      moved(shifted(sized(boat(), 1.25 * m), 0, 0, GROUND + 0.1), ...on(1, 0.3, -3.6), 0.3 - turn),
    ]),
    windows: mergeMeshes(houses.map(({ place, angle, w, h }) => stands(windows(w, h), place, angle))),
  };
}

/** What gives light of its own, all over. */
const lit = (mesh: Mesh): Mesh => finished(mesh, 1, 1, 1);
/** Under this much of an angle, a train and its hoop have gone alike. */
const SLIP = 1e-5;
/** The top of the rails, that a train stands on. */
const ON_RAILS = GROUND + BED + 0.08 + RAIL;
/** How large the driving wheels of an engine are, and how far out on one its rod is. */
const WHEEL = 0.62,
  CRANK = 0.2;
/** How bright a lamp of a signal is, lit and not. */
const LIT = 1.45,
  UNLIT = 0.025;

export function drawTrains(at: Seat, teeth: number, put: Put, pool: Make): Write {
  const k = at.scale,
    [[ax, ay], [bx, by]] = at.middles,
    out = radius(teeth, k) / k - LAWN,
    half = Math.hypot(bx - ax, by - ay) / k / 2,
    r = (radius(teeth, k) * TRACK) / k,
    m = r / DRAWN,
    rings: Rings = { r, half, m, out, notch: Math.sqrt((out + SIGNAL) ** 2 - half * half) };
  // where all that stands still goes: between the two, turned as they lie
  const [x0, y0, turn] = [(ax + bx) / 2, (ay + by) / 2, Math.atan2(by - ay, bx - ax)],
    here = [[x0, y0, turn]] as const,
    { flock, varnished, windows: panes } = country(rings, turn);
  put(flock, FLOCK, here);
  put(varnished, VARNISH, here);
  put(signal(), VARNISH, at.signals);

  const stout = (mesh: Mesh) => sized(mesh, m, STOUT * m, STOUT * m),
    /** Something of a carriage, on the rails and bent to go round on them. */
    onRails = (mesh: Mesh) => bent(shifted(stout(mesh), 0, 0, ON_RAILS), r);
  const homes = pool(lit(panes), PAINT.lamp, 1, true),
    hoops = ([0, 1] as const).map((i) => pool(hoop(teeth, rings, i), POURED, 1)),
    engines = LIVERY.map((coat) => pool(stout(engine(coat)), VARNISH, 1)),
    carriages = LIVERY.map((coat) => pool(onRails(carriage(coat)), VARNISH, CARS - 1)),
    roofs = pool(lit(onRails(glass())), PAINT.lamp, 2 * (CARS - 1), true),
    drive = pool(stout(rods()), VARNISH, 2),
    shoes = pool(sized(shoe(), m), VARNISH, 2),
    lamps = pool(lamp(), PAINT.lamp, 2, true),
    signals = pool(lit(lens()), PAINT.lamp, 4, true),
    puffs = pool(
      lit(
        mergeMeshes([
          ball(0.8, 0.8, 0.7, 10),
          shifted(ball(0.55, 0.55, 0.5, 8), 0.55, 0.3),
          shifted(ball(0.5, 0.5, 0.45, 8), -0.45, 0.45),
        ]),
      ),
      STEAM,
      PUFFS,
    );
  const top = ON_RAILS * k,
    crank = CRANK * m * k,
    // where the steam comes out, and as high as there is room for it to go
    mouth = ON_RAILS + 4 * STOUT * m,
    highest = 10.2;
  /** How far round each hoop and each train was, and whether the one had hold of the other. */
  const hooped: [number, number] = [NaN, NaN],
    trained: [number, number] = [NaN, NaN],
    held: [boolean, boolean] = [true, true];
  return ({ trains, lamps: light }, turned) => {
    const now: TwoTrains = trains!;
    homes.tint(x0, y0, 0, turn, k, WARM, 0.55 + 1.2 * light);
    for (let i = 0; i < 2; i++) {
      const [x, y] = now.middles[i],
        way = now.ways[i],
        middle = i ? now.blue : now.red,
        a = middle + way * CAR,
        // the way its engine faces, and where the middle of that is
        along = a + (way * Math.PI) / 2,
        c = Math.cos(along),
        s = Math.sin(along),
        ex = x + now.rails * Math.cos(a),
        ey = y + now.rails * Math.sin(a);
      hoops[i].add(x, y, 0, turned[i], k);
      engines[i].add(ex, ey, top, along, k);
      for (let car = 1; car < CARS; car++) {
        const round = middle + way * (1 - car) * CAR;
        carriages[i].add(x, y, 0, round, k);
        roofs.tint(x, y, 0, round, k, WARM, 0.5 + 1.1 * light);
      }
      // it has hold of its hoop as long as the two go together: one that waits for a signal has let go, and so has one
      // that hurries. Where neither goes, it is as it was
      const went = turned[i] - hooped[i];
      if (Math.abs(went) > SLIP) held[i] = Math.abs(middle - trained[i] - went) < SLIP;
      hooped[i] = turned[i];
      trained[i] = middle;
      shoes.add(ex, ey, top + (held[i] ? 0 : LIFTED * m * k), along, k);
      // the rods go round with the wheels, and not with the hoop
      const wheel = (middle * way * r) / (WHEEL * m),
        to = crank * Math.cos(wheel);
      drive.add(ex + to * c, ey + to * s, top - crank * Math.sin(wheel), along, k);
      const ahead = 1.9 * m * k;
      lamps.tint(ex + ahead * c, ey + ahead * s, top + 1.5 * m * k, 0, 0.34 * m * k, WARM, 0.5 + 1.6 * light);

      const [sx, sy] = at.signals[i],
        green = now.green(i);
      for (let which = 0; which < 2; which++) {
        const up = BOARD[which];
        signals.tint(
          sx,
          sy + (STEM + up * Math.cos(LEANS) - 0.4 * Math.sin(LEANS)) * k,
          (GROUND + 0.2 + up * Math.sin(LEANS) + 0.3 * Math.cos(LEANS)) * k,
          0,
          LENS * k,
          which ? GREEN : RED,
          (which === 1) === green ? LIT : UNLIT,
        );
      }
    }
    for (const { age, x, y } of now.puffs) {
      if (age >= PUFF_LASTS) continue;
      const t = age / PUFF_LASTS,
        // it was let out where the middle of the engine was, and comes from its chimney
        along = Math.atan2(y - now.middles[1][1], x - now.middles[1][0]) + (now.ways[1] * Math.PI) / 2;
      puffs.add(
        x + (CHIMNEY * m * Math.cos(along) + t * 1.3) * k,
        y + (CHIMNEY * m * Math.sin(along) + t * 2.2) * k,
        (mouth + t * (highest - mouth)) * k,
        t * 2,
        (0.45 + 1.3 * Math.sin(Math.PI * t ** 0.7)) * 0.72 * k,
      );
    }
  };
}
