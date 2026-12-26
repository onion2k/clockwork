/**
 * An old sailor in a rowing boat, seen from its stern, on a sea that runs by
 * under him. He faces us, as one who rows does, and is going away from us, in
 * between two rocks, to an island with a lighthouse on it.
 *
 * Under the sea are the works. Each shaft has a wheel on its head with wooden
 * pegs in its rim, which take the pegs in the face of a second that stands
 * square to it. In the back of that is the pin of a crank, and the pin has hold
 * of the foot of a long rod, which goes up through a brass ball that it slides
 * and swivels in. So its foot goes round one way and its head the other, and on
 * its head is a ring that the oar goes through: down and to the stern with the
 * blade in the water, and up and back again with it out.
 *
 * The oar turns in its rowlock and slides in that ring, so that the boat can
 * swing on its pin and still be rowed. The sea is two bands of carved waves
 * that go round on a roller, one on each side of the pin, and the blade of an
 * oar goes in between two waves and takes its own band along with it.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, SURFACE_VERTEX, type Mesh } from 'artshape-render/mesh/types';
import type { Boat } from '../acts/boat';
import {
  ball,
  blocked,
  carved,
  dabbed,
  darker,
  DYE,
  dyed,
  faded,
  lathed,
  MATT,
  metalled,
  mixed,
  rise,
  sheet,
  shifted,
  sized,
  tipped,
  VARNISH,
  type Dye,
  type Gloss,
} from '../carve';
import { lamp, mirrored, PAINT, rod, through, WARM } from '../craft';
import { finished } from '../finishes';
import { AXLES } from '../level';
import type { Pool } from '../pool';
import { STAGE } from '../stage';
import { floorAt, RAKE, shaft, type Boards, type Play } from './boards';

const TAU = Math.PI * 2;
const held = (v: number, most: number) => Math.min(most, Math.max(-most, v));

// ---- where it all is ----

/** The pin the boat swings on, at the bottom of it; and how far back they lean, with the bow the higher. */
const PIN = { y: 1.2, z: 4.6 },
  TILT = 0.54;
/** The sea: how high it is where the boat's pin comes through it, and how far it falls for each unit to the front. */
const SEA = { y: 2, slope: 0.85 };
const seaAt = (z: number) => SEA.y - SEA.slope * (z - PIN.z);
/** How far out the ring is on the head of a rod. */
const OUT = 10.5;
/** The two wheels of pegs: how many each has, how far out they meet, how far the one that stands is from the shaft, and which way it is off it. */
const PEGS = 8,
  MEET = 1.35,
  FACE = 1.95,
  THICK = 0.4,
  ASIDE = 0.5;
/** The crank: how high it goes round and how far off the back, how far out its pin is, and how far out from its wheel the rod's foot is on that. */
const CRANK = { y: -4.3, z: 8.75, r: 0.95, foot: 0.62 };
/** The ball each rod goes through, and how long a rod is. */
const EYE = { y: -1.2, z: 7.8 },
  ROD_LONG = [8.4, 8.85] as const;
const [C, S] = [Math.cos(ASIDE), Math.sin(ASIDE)];
/** How far to the side of its crank a shaft stands, and how far off the back of the well. */
const SHAFT = { x: (FACE + THICK / 2) * C, z: CRANK.z - (FACE + THICK / 2) * S };

/** A rowlock, by the boat's own measure from its pin: how far out, how high, how far to the stern. */
const LOCK: Vec3 = [4.95, 3.35, -0.2];
/** An oar: how much of it is inside of its rowlock, and where its blade begins and ends outside. */
const OAR = { in: 3.35, blade: 8.6, end: 13.4 };

export const stands = [SHAFT.z, SHAFT.z] as const;
export const rods = (): readonly [Mesh, Mesh] => [
  shaft(CRANK.y + MEET, DYE.red, 0.6),
  shaft(CRANK.y + MEET, DYE.blue, 0.6),
];

// ---- ways of making it ----

const IRON: Dye = [0.05, 0.055, 0.06];

/** Painted by which way it faces: so much of `dye` where it is turned to `way`, from none at `from` to all of it at `to`. */
function facing(mesh: Mesh, way: Vec3, from: number, to: number, dye: Dye, over = 1): Mesh {
  const { normals: n } = mesh,
    s = mesh.surface!,
    long = Math.hypot(...way);
  for (let v = 0; v < n.length / 3; v++) {
    const k = over * rise(from, to, (n[v * 3] * way[0] + n[v * 3 + 1] * way[1] + n[v * 3 + 2] * way[2]) / long);
    for (let i = 0; i < 3; i++) s[v * SURFACE_VERTEX + i] += (dye[i] * 2 - s[v * SURFACE_VERTEX + i]) * k;
  }
  return mesh;
}
/** The same thing on both sides, the one what the other is in a glass. */
const twice = (make: () => Mesh): Mesh => mergeMeshes([make(), mirrored(make())]);

/**
 * Bent through these places and as thick at each as it is told, with round ends: what `limb` is, for what is small and there
 * is a great deal of, in as few steps as it is seen in.
 */
function bent(path: readonly Vec3[], thick: readonly number[], around = 6, fine = 2): Mesh {
  const n = path.length - 1,
    line: Vec3[] = [],
    wide: number[] = [],
    at = (i: number) => path[Math.min(n, Math.max(0, i))];
  for (let i = 0; i <= n * fine; i++) {
    const s = Math.min(n - 1, Math.floor(i / fine)),
      t = i / fine - s,
      [a, b, c, d] = [at(s - 1), at(s), at(s + 1), at(s + 2)];
    line.push(
      b.map(
        (v, k) =>
          v + 0.5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + t * (3 * v - a[k] - 3 * c[k] + d[k]))),
      ) as Vec3,
    );
    wide.push(thick[s] + (thick[s + 1] - thick[s]) * t);
  }
  const end = (from: Vec3, to: Vec3, w: number, by: number) => {
    const long = Math.hypot(...to.map((v, k) => v - from[k])) || 1;
    return to.map((v, k) => v + ((v - from[k]) / long) * w * by) as Vec3;
  };
  const last = line.length - 1,
    all = [
      end(line[1], line[0], wide[0], 1),
      end(line[1], line[0], wide[0], 0.65),
      ...line,
      end(line[last - 1], line[last], wide[last], 0.65),
      end(line[last - 1], line[last], wide[last], 1),
    ],
    r = [0.12 * wide[0], 0.74 * wide[0], ...wide, 0.74 * wide[last], 0.12 * wide[last]];
  return rod(all, 1, (t) => r[Math.round(t * (r.length - 1))], around);
}
/** Turned on a lathe along x, from [how far out, how far along]. */
const spindle = (profile: Vec2[], around = 10): Mesh => lathed(profile, 0, around);
/** The front half of a heap, by how far it goes each way: a cloud is a row of them. */
const heap = (rx: number, ry: number, rz: number): Mesh =>
  sheet(14, 2, (u, v) => {
    const a = u * TAU,
      far = Math.cos((v * Math.PI) / 2);
    return [rx * far * Math.cos(a), ry * far * Math.sin(a), rz * Math.sin((v * Math.PI) / 2)];
  });
/** The outline of a star of so many points. */
const star = (points: number, r: number, inner: number): Vec2[] =>
  Array.from({ length: 2 * points }, (_, i): Vec2 => {
    const a = Math.PI / 2 + (i / (2 * points)) * TAU,
      far = i % 2 ? inner : r;
    return [far * Math.cos(a), far * Math.sin(a)];
  });

/** A turning as its three rows: about x, then about y, then about z. */
function turning(m: Float64Array, ax: number, ay: number, az: number) {
  const cx = Math.cos(ax),
    sx = Math.sin(ax),
    cy = Math.cos(ay),
    sy = Math.sin(ay),
    cz = Math.cos(az),
    sz = Math.sin(az);
  m[0] = cz * cy;
  m[1] = cz * sy * sx - sz * cx;
  m[2] = cz * sy * cx + sz * sx;
  m[3] = sz * cy;
  m[4] = sz * sy * sx + cz * cx;
  m[5] = sz * sy * cx - cz * sx;
  m[6] = -sy;
  m[7] = cy * sx;
  m[8] = cy * cx;
}
/** The one turning after the other: `b` is on what `a` has turned. */
function after(out: Float64Array, a: Float64Array, b: Float64Array) {
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) out[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[c + 3] + a[r * 3 + 2] * b[c + 6];
}
/** Where a place on a thing is, that stands at `from` and is turned so. */
function where(out: Float64Array, m: Float64Array, from: Float64Array, x: number, y: number, z: number) {
  for (let r = 0; r < 3; r++) out[r] = from[r] + m[r * 3] * x + m[r * 3 + 1] * y + m[r * 3 + 2] * z;
}

// ---- the boat ----

const HULL = { stern: 3.7, long: 9.1, wide: 4.7, at: 0.36 };
const BOW = HULL.stern - HULL.long;
/** How wide to each side the boat is at its rail so far from the stern to the bow, how high the rail is there, and how high the keel. */
const breadth = (v: number) =>
  v < HULL.at
    ? HULL.wide - 1.35 * ((HULL.at - v) / HULL.at) ** 2
    : 0.1 + (HULL.wide - 0.1) * Math.max(0, 1 - ((v - HULL.at) / (1 - HULL.at)) ** 2.3) ** 0.75;
const rail = (v: number) =>
  v < HULL.at ? 3.1 + 0.55 * ((HULL.at - v) / HULL.at) ** 2 : 3.1 + 2.3 * ((v - HULL.at) / (1 - HULL.at)) ** 2.2;
const keel = (v: number) => 0.35 * rise(0.3, 0, v) + 2.4 * rise(0.66, 1.02, v);
/** A place on its side: so far to the bow, and so far up from the keel to the rail. */
function side(v: number, t: number, out = 0): Vec3 {
  const a = (t * Math.PI) / 2,
    low = keel(v);
  return [
    breadth(v) * Math.sin(a) ** 0.62 + out,
    low + (rail(v) - low) * (1 - Math.cos(a)) ** 0.8,
    HULL.stern - HULL.long * v,
  ];
}

const WHITE: Dye = [0.8, 0.76, 0.62],
  GREEN: Dye = [0.04, 0.2, 0.12],
  WET: Dye = [0.2, 0.05, 0.03],
  MAHOGANY: Dye = [0.27, 0.095, 0.035];

/** One side of it: four planks, each a little out over the one under it, so that there is a shadow along every one. */
function strakes(): Mesh {
  const edges = [0, 0.4, 0.62, 0.82, 1],
    paints = [WET, WHITE, WHITE, GREEN];
  return mergeMeshes([
    ...paints.map((paint, i) =>
      sheet(
        12,
        1,
        (u, v) => side(u, edges[i] + (edges[i + 1] - edges[i]) * v, 0.24 * (1 - v) * Math.min(1, 4 * (1 - u))),
        (_, v) => darker(paint, v < 0.5 ? 0.8 : 1),
      ),
    ),
    // the inside of it, that is seen past him
    sheet(
      10,
      3,
      (u, v) => side(0.02 + 0.95 * (1 - u), 0.12 + 0.88 * v, -0.22),
      (_, v) => darker(DYE.oak, 0.3 + 0.8 * v),
    ),
    dyed(
      bent(
        Array.from({ length: 10 }, (_, i) => side((i / 9) * 0.985, 1, 0.08)),
        Array.from({ length: 10 }, () => 0.27),
        6,
        1,
      ),
      [0.5, 0.27, 0.1],
    ),
    // a rowlock, on a block on the rail
    shifted(
      mergeMeshes([
        dyed(shifted(blocked(0.9, 0.5, -0.6, 1.2, 0.12), -0.15, -0.45), DYE.oak),
        metalled(
          bent(
            [
              [0, 0.62, 0.45],
              [0, 0.05, 0.5],
              [0, -0.42, 0],
              [0, 0.05, -0.5],
              [0, 0.62, -0.45],
            ],
            [0.13, 0.15, 0.17, 0.15, 0.13],
          ),
          DYE.brass,
          0.9,
        ),
      ]),
      ...LOCK,
    ),
    // half of the gilt on its stern
    shifted(
      metalled(
        bent(
          [
            [1.1, 0.05, 0],
            [1.9, 0.32, 0],
            [2.6, 0, 0],
            [2.35, -0.4, 0],
            [2, -0.16, 0],
          ],
          [0.09, 0.15, 0.14, 0.13, 0.08],
        ),
        DYE.gold,
        0.9,
      ),
      0,
      2.45,
      HULL.stern + 0.32,
    ),
  ]);
}
function hull(): Mesh {
  // the board across its stern is as its side is there, and higher in the middle than at its corners
  const half = Array.from({ length: 8 }, (_, i): Vec2 => {
    const [x, y] = side(0, i / 7, 0.06);
    return [x, y];
  });
  const top = rail(0),
    board = carved(
      [
        ...half,
        [1.7, top + 0.42],
        [0, top + 0.6],
        [-1.7, top + 0.42],
        ...half
          .slice(1)
          .reverse()
          .map(([x, y]): Vec2 => [-x, y]),
      ],
      HULL.stern - 0.25,
      0.5,
      { edge: 0.2, swell: 0.14, steps: 2 },
    );
  const seat = (z: number, y: number, w: number, deep: number) =>
    shifted(tipped(dyed(blocked(w, deep, 0, 0.3, 0.1), DYE.pine), 0, -Math.PI / 2), 0, y, z);
  return mergeMeshes([
    twice(strakes),
    faded(dyed(board, MAHOGANY, { rough: 0.9 }), 1, 0, top, darker(MAHOGANY, 0.4), mixed(MAHOGANY, DYE.oak, 0.35)),
    shifted(metalled(carved(star(5, 0.95, 0.42), 0, 0.2, { edge: 0.1, swell: 0.16, steps: 1 }), DYE.gold, 0.9), 0, 2.4, HULL.stern + 0.3), // prettier-ignore
    seat(-1.7, 1.75, 8.4, 1.5),
    // the post of its bow, that stands up over the rest and has a knob on it
    dyed(
      bent(
        [
          [0, keel(1), BOW + 0.05],
          [0, 4, BOW - 0.1],
          [0, 6.6, BOW + 0.05],
        ],
        [0.3, 0.36, 0.32],
      ),
      GREEN,
    ),
    shifted(metalled(ball(0.7, 0.7, 0.7, 10), DYE.gold, 0.8), 0, 7.2, BOW + 0.05),
  ]);
}

// ---- the sailor ----

const OILSKIN: Dye = [0.86, 0.49, 0.04],
  FOLD: Dye = [0.42, 0.18, 0.02],
  BEARD: Dye = [0.84, 0.8, 0.7],
  WEATHERED: Dye = [0.74, 0.35, 0.19];
/** His shoulders off the middle of his hips, his neck, and how long each half of an arm is. */
const SHOULDER: Vec3 = [2.15, 3.85, 0.1],
  NECK: Vec3 = [0, 4.75, 0.35],
  ARM = 2.5;
/** Where his hips are in the boat. */
const SEAT: Vec3 = [0, 2.3, -1.75];

/** His coat, off the middle of his hips. */
function coat(): Mesh {
  const body = lathed(
    [
      [0, -0.4],
      [2.35, -0.35],
      [2.62, 0.5],
      [2.6, 1.7],
      [2.45, 2.9],
      [2.1, 3.9],
      [1.45, 4.6],
      [0, 5],
    ],
    1,
    20,
  );
  return mergeMeshes([
    faded(dyed(sized(body, 1, 1, 0.78), OILSKIN, { rough: 1.3 }), 1, -0.4, 1.8, FOLD, OILSKIN),
    twice(() =>
      mergeMeshes([
        shifted(dyed(ball(1.12, 1.05, 1.1, 12), OILSKIN, { rough: 1.3 }), SHOULDER[0] - 0.25, SHOULDER[1] - 0.05, 0),
        // a knee, as he has his feet against the stern
        faded(
          dyed(
            bent(
              [
                [1.2, -0.1, 0.6],
                [1.75, 0.35, 2.4],
                [1.6, -1.6, 3.9],
              ],
              [1.05, 0.95, 0.75],
              8,
            ),
            OILSKIN,
            { rough: 1.3 },
          ),
          1,
          -1.5,
          0.8,
          FOLD,
          darker(OILSKIN, 0.75),
        ),
      ]),
    ),
    // where it is buttoned
    dyed(
      bent(
        [
          [0, 0, 2.02],
          [0, 1.6, 2.08],
          [0, 3.4, 1.72],
        ],
        [0.12, 0.12, 0.12],
        4,
      ),
      FOLD,
    ),
    ...[0.5, 1.4, 2.3].map((y) => shifted(metalled(ball(0.26, 0.26, 0.16, 7), DYE.brass, 0.9), 0.45, y, 2.03)),
  ]);
}

/** His head, off where it nods: a sou'wester, a beard and a nose, and what is between them. */
function head(): Mesh {
  const face = dyed(ball(1.72, 1.85, 1.65, 18), WEATHERED, { rough: 1.3 }),
    hat: Gloss = { rough: 1.2 };
  for (const way of [-1, 1]) dabbed(face, [way * 0.95, -0.1, 1.35], 0.85, [0.78, 0.17, 0.09], 0.9);
  const lock = (path: Vec3[], thick: number[], around = 7) => dyed(bent(path, thick, around), BEARD, { rough: 1.5 });
  const brim = sheet(
    22,
    3,
    (u, v) => {
      const a = -u * TAU,
        // wide behind to keep the rain off his neck, and turned up in front
        back = 0.5 - 0.5 * Math.sin(a),
        r = 1.72 + v * (0.85 + 0.75 * back),
        up = 0.75 + v * (0.55 - 1.45 * back) + 0.12 * Math.sin(v * Math.PI);
      return [r * Math.cos(a), up, r * Math.sin(a) * 0.98];
    },
    (_, v) => (v > 0.9 ? FOLD : OILSKIN),
    hat,
  );
  return shifted(
    mergeMeshes([
      face,
      shifted(dyed(ball(0.56, 0.5, 0.6, 10), [0.8, 0.26, 0.14], { rough: 1.1 }), 0, -0.1, 1.85),
      twice(() =>
        mergeMeshes([
          shifted(dyed(ball(0.34, 0.5, 0.3, 7), WEATHERED), 1.68, 0, 0.1),
          // an eye that is dark and bright, under a brow like his beard
          shifted(dyed(ball(0.33, 0.37, 0.16, 9), DYE.ivory), 0.68, 0.36, 1.5),
          shifted(dyed(ball(0.22, 0.27, 0.14, 8), DYE.ink, { rough: 0.5 }), 0.65, 0.34, 1.62),
          lock(
            [
              [0.3, 0.78, 1.66],
              [0.75, 0.97, 1.6],
              [1.2, 0.75, 1.32],
            ],
            [0.16, 0.23, 0.12],
            5,
          ),
          lock(
            [
              [0.1, -0.55, 1.95],
              [0.8, -0.72, 1.85],
              [1.45, -0.4, 1.35],
            ],
            [0.34, 0.36, 0.12],
          ),
          lock(
            [
              [1.6, 0.35, 0.5],
              [1.7, -0.7, 0.7],
              [1.15, -1.75, 1.1],
            ],
            [0.3, 0.55, 0.4],
          ),
          lock(
            [
              [1.05, -0.8, 1.15],
              [1.05, -1.7, 1.3],
              [0.55, -2.55, 1.35],
            ],
            [0.6, 0.62, 0.2],
          ),
        ]),
      ),
      lock(
        [
          [0, -0.9, 1.25],
          [0, -1.9, 1.5],
          [0, -2.95, 1.4],
        ],
        [0.75, 0.82, 0.2],
        8,
      ),
      dyed(
        lathed(
          [
            [1.82, 0.62],
            [1.86, 1],
            [1.72, 1.7],
            [1.25, 2.35],
            [0.6, 2.65],
            [0, 2.72],
          ],
          1,
          20,
        ),
        OILSKIN,
        hat,
      ),
      brim,
      dyed(
        lathed(
          [
            [1.84, 0.78],
            [2, 0.88],
            [1.98, 1.1],
            [1.8, 1.16],
          ],
          1,
          20,
        ),
        FOLD,
      ),
    ]),
    0,
    1.75,
    0.2,
  );
}
/** Half an arm, along x from where it is jointed; and the lower half has his hand on the end of it. */
const sleeve = (long: number, from: number, to: number): Mesh =>
  faded(
    dyed(
      spindle(
        [
          [0, -0.8 * from],
          [0.7 * from, -0.6 * from],
          [from, 0],
          [to, long],
          [0.75 * to, long + 0.5 * to],
          [0, long + 0.6 * to],
        ],
        10,
      ),
      OILSKIN,
      { rough: 1.3 },
    ),
    1,
    -0.8,
    0.4,
    mixed(FOLD, OILSKIN, 0.35),
    OILSKIN,
  );
const upper = (): Mesh => sleeve(ARM, 0.98, 0.72);
const lower = (): Mesh =>
  mergeMeshes([
    sleeve(ARM - 0.75, 0.72, 0.76),
    dyed(
      spindle(
        [
          [0.7, ARM - 0.95],
          [0.86, ARM - 0.8],
          [0.84, ARM - 0.5],
          [0.5, ARM - 0.45],
        ],
        10,
      ),
      FOLD,
    ),
    shifted(dyed(ball(0.62, 0.62, 0.62, 9), WEATHERED), ARM - 0.05, 0, 0),
  ]);

// ---- the oars, and what works them ----

/** The right-hand oar, along x from its rowlock. */
function oar(paint: Dye): Mesh {
  const { in: inside, blade, end } = OAR,
    half = (end - blade) / 2,
    leaf = carved(
      through(
        [
          [-half - 0.3, 0],
          [-half + 0.9, 0.85],
          [half - 0.6, 1.32],
          [half, 0.95],
          [half, -0.95],
          [half - 0.6, -1.32],
          [-half + 0.9, -0.85],
        ],
        3,
      ),
      -0.1,
      0.26,
      { edge: 0.12, swell: 0.1, steps: 1 },
    );
  // one end of it is dipped in white
  dyed(leaf, paint, { rough: 1.1 });
  faded(leaf, 0, half - 1.1, half - 0.7, paint, DYE.ivory);
  return mergeMeshes([
    dyed(
      spindle([
        [0, -inside],
        [0.3, 0.05 - inside],
        [0.27, 1 - inside],
      ]),
      DYE.pine,
    ),
    dyed(
      spindle([
        [0.36, 0.95 - inside],
        [0.42, 0],
        [0.36, blade],
        [0.24, blade + 1.6],
        [0, blade + 3.2],
      ]),
      paint,
    ),
    // leather where it lies in the rowlock, and the button that keeps it there
    dyed(
      spindle([
        [0.4, -1.1],
        [0.5, -1.05],
        [0.5, 0.2],
        [0.76, 0.25],
        [0.76, 0.55],
        [0.4, 0.6],
      ]),
      DYE.walnut,
    ),
    shifted(leaf, (blade + end) / 2, 0),
  ]);
}

/** The ring that an oar slides in, about its middle; the rod's head is under it. */
const ring = (): Mesh =>
  metalled(
    spindle(
      [
        [0.44, -0.4],
        [0.72, -0.46],
        [0.9, 0],
        [0.72, 0.46],
        [0.44, 0.4],
      ],
      14,
    ),
    DYE.brass,
    0.85,
  );
/** A rod, up from the crank's pin. */
const upright = (paint: Dye, tall: number): Mesh =>
  mergeMeshes([
    dyed(
      lathed(
        [
          [0.34, 0.3],
          [0.36, tall * 0.5],
          [0.42, tall - 0.7],
        ],
        1,
        10,
      ),
      paint,
    ),
    metalled(
      lathed(
        [
          [0.4, tall - 1.3],
          [0.6, tall - 1.25],
          [0.7, tall - 0.95],
          [0.6, tall - 0.6],
        ],
        1,
        10,
      ),
      DYE.brass,
      0.9,
    ),
    metalled(
      tipped(
        spindle(
          [
            [0, -0.32],
            [0.62, -0.32],
            [0.7, 0],
            [0.62, 0.32],
            [0, 0.32],
          ],
          12,
        ),
        1,
        ASIDE,
      ),
      DYE.brass,
      0.9,
    ),
  ]);

/** A wooden peg along x, from nought. */
const peg = (long: number): Mesh =>
  dyed(
    spindle(
      [
        [0.23, 0],
        [0.23, long - 0.16],
        [0, long],
      ],
      6,
    ),
    [0.62, 0.4, 0.18],
  );
/** The wheel on a shaft's head, which lies flat, with its pegs in its rim. */
const lying = (paint: Dye): Mesh =>
  mergeMeshes([
    dyed(
      lathed(
        [
          [0, -0.34],
          [1, -0.34],
          [1.12, -0.2],
          [1.12, 0.2],
          [1, 0.34],
          [0, 0.34],
        ],
        1,
        16,
      ),
      paint,
    ),
    // one is put in where the two wheels meet
    ...Array.from({ length: PEGS }, (_, i) => tipped(shifted(peg(0.85), 1, 0), 1, Math.PI + ASIDE + (i / PEGS) * TAU)),
  ]);
/** The one that stands, about its axle, which is along x: its pegs are in the face it turns to the shaft, and the crank's pin is in its back. */
const standing = (paint: Dye): Mesh => {
  const t = THICK / 2,
    { r, foot } = CRANK;
  return mergeMeshes([
    dyed(
      spindle(
        [
          [0, -t],
          [1.62, -t],
          [1.78, 0.12 - t],
          [1.78, t - 0.12],
          [1.62, t],
          [0, t],
        ],
        22,
      ),
      paint,
    ),
    dyed(
      spindle(
        [
          [0, -t - 0.05],
          [1.22, -t - 0.05],
          [1.28, -t],
        ],
        18,
      ),
      DYE.oak,
    ),
    // and a gap between two of its pegs is there for that one
    ...Array.from({ length: PEGS }, (_, i) => {
      const a = ((i + 0.5) / PEGS) * TAU;
      return shifted(peg(0.8), t, MEET * Math.cos(a), MEET * Math.sin(a));
    }),
    // the arm of the crank, and its pin
    dyed(shifted(tipped(blocked(0.8, r + 0.9, 0, 0.3, 0.1, 0.38), 1, -Math.PI / 2), -t, r / 2), paint),
    shifted(
      metalled(
        spindle(
          [
            [0, -0.52],
            [0.32, -0.48],
            [0.34, -0.34],
            [0.26, -0.3],
            [0.26, 0.4],
          ],
          10,
        ),
        DYE.steel,
        0.9,
      ),
      -t - foot,
      r,
    ),
  ]);
};
/** What holds the axle of the one to the shaft of the other: an iron collar with an arm to it. */
const collar = (x: number): Mesh =>
  mergeMeshes([
    dyed(
      bent(
        [
          [x + SHAFT.x, CRANK.y, SHAFT.z],
          [x, CRANK.y, CRANK.z],
        ],
        [0.34, 0.3],
      ),
      IRON,
    ),
    shifted(
      dyed(
        lathed(
          [
            [0.6, -0.4],
            [0.9, -0.4],
            [0.98, 0],
            [0.9, 0.4],
            [0.6, 0.4],
          ],
          1,
          12,
        ),
        IRON,
      ),
      x + SHAFT.x,
      CRANK.y,
      SHAFT.z,
    ),
  ]);

// ---- the sea ----

/** How far apart the waves are on a band, how many of them it goes by for a stroke, and how many are drawn. */
const PITCH = 2.2,
  WAVES = 3,
  MANY = 6;
/** Where on its band a wave is as its shaft begins: an oar's blade goes in half way between two. */
const FIRST = 0.4;
/** Where a band comes up at the back and goes over at the front, how thick the roller is there, and how far along that is. */
const BACK = 1.2,
  LIP = 7.75,
  ROLLER = 0.6,
  FALL = Math.atan(SEA.slope),
  ALONG = (LIP - BACK) / Math.cos(FALL);
/** Where the middle of that roller is. */
const DRUM = { y: seaAt(LIP) - ROLLER * Math.cos(FALL), z: LIP - ROLLER * Math.sin(FALL) };
const DEEP: Dye = [0.002, 0.05, 0.07],
  WATER: Dye = [0.004, 0.17, 0.2],
  LIGHT: Dye = [0.015, 0.36, 0.34],
  FOAM: Dye = [0.58, 0.66, 0.58];
/** How far to the side the water lies low, to have the boat in it however that lies; how wide a point of a wave is, and in how many steps; and half of the way left for a rod. */
const HOLLOW = [4.3, 5.6] as const,
  POINT = 4.52,
  FINE = 6,
  WAY = 1.05;

/** One wave of the band on the right, lying along x with its face to the front, about where it is on the band. Every other one has its points where the last had its hollows. */
function wave(odd: 0 | 1): Mesh {
  const up = (x: number) => rise(HOLLOW[0], HOLLOW[1], x);
  // from its foot behind, up its back and over its edge, and down its face: how far to the front, how much of its height, and its paint
  const line: readonly (readonly [number, number, Dye])[] = [
    [-1.2, 0, DEEP],
    [-0.3, 0.75, WATER],
    [0.15, 1, FOAM],
    [0.5, 0.9, FOAM],
    [0.46, 0.72, LIGHT],
    [0.36, 0.4, WATER],
    [0.42, 0, DEEP],
  ];
  const last = line.length - 1,
    foot = -1.05;
  const strip = (from: number, steps: number, begun: number) => {
    const wide = (steps * POINT) / FINE,
      // up slowly to each and down soon, the way the wind drives it
      point = (x: number) => {
        const p = (x - from) / POINT + begun + odd / 2,
          t = p - Math.floor(p + 1e-6);
        return Math.abs(t < 0.68 ? 1 - t / 0.68 : (t - 0.68) / 0.32) ** 1.5;
      };
    return sheet(
      steps,
      last,
      (u, v) => {
        const x = from + wide * (1 - u),
          high = point(x),
          k = Math.min(1, Math.max(0, v)) * last,
          i = Math.min(last - 1, Math.floor(k)),
          t = k - i,
          z = line[i][0] + (line[i + 1][0] - line[i][0]) * t,
          h = line[i][1] + (line[i + 1][1] - line[i][1]) * t,
          // its edge is in points, as carved water always was, and lies low where the boat is
          crest = (0.95 * high - 0.05) * up(x) - (1 - up(x));
        // and it leans on to the front the more the higher it is
        return [x, foot + (crest - foot) * h, z + 0.4 * high * h * up(x)];
      },
      (u, v) => mixed(mixed(DEEP, WATER, 0.4), line[Math.round(v * last)][2], up(from + wide * (1 - u))),
      { rough: 1.3 },
    );
  };
  // there is a way left through it for the oar's rod; and what would lie under the boat, where nobody sees it, is not made
  return mergeMeshes([strip(OUT - WAY - (8 / FINE) * POINT, 8, 4 / FINE), strip(OUT + WAY, 13, 0)]);
}

/** What is under the waves, a board painted as deep water, as much of it as is seen in the ways between the bands and behind the works. */
function depths(): Mesh {
  const wide = STAGE.w / 2 + 0.3;
  return mergeMeshes([
    sheet(
      2,
      5,
      (u, v) => {
        const z = LIP - 0.9 - (LIP - 1.4) * v;
        return [wide * (2 * u - 1), seaAt(z) - 1.35, z];
      },
      (_, v) => mixed(darker(DEEP, 0.6), WATER, 0.5 * v),
    ),
    sheet(
      2,
      4,
      (u, v) => [wide * (2 * u - 1), -4 + (seaAt(LIP) + 4.1) * v, 5.3 + 1.6 * v],
      (_, v) => darker(DEEP, 0.9 - 0.7 * v),
    ),
  ]);
}

const STONES: readonly (readonly [number, number, number])[] = [
  [-15.2, 8, 0.9],
  [-14, 8.8, 0.55],
  [2.6, 7, 0.7],
  [3.6, 7.6, 0.45],
  [17.6, 7.4, 1],
  [18.9, 8.4, 0.6],
];
/** Where the weed grows, how tall each blade of it is and how far it bends over. */
const WEEDS: readonly (readonly [number, number, number, number])[] = [
  [-18.4, 7.4, 3.3, 0.5],
  [-17.5, 7.3, 2.6, -0.6],
  [-16.9, 7.2, 3, 0.9],
  [-0.4, 7.3, 2.7, -0.5],
  [0.5, 7.4, 3.1, 0.4],
  [1.3, 7.2, 2.3, 0.8],
  [5.4, 7.2, 2.4, -0.4],
];
/** The bed of the sea, laid over the boards of the stage, and what lies on it. */
function bed(): Mesh {
  const SAND: Dye = [0.13, 0.12, 0.075],
    lies = (mesh: Mesh, x: number, z: number) => shifted(tipped(mesh, 0, -Math.atan2(1, RAKE)), x, floorAt(z) + 0.1, z);
  return mergeMeshes([
    sheet(
      20,
      4,
      (u, v) => {
        const x = (STAGE.w / 2) * (2 * u - 1),
          z = 9.75 - 4.7 * v;
        return [x, floorAt(z) + 0.14 + 0.08 * Math.sin(x * 1.3 + v * 9), z];
      },
      (u, v) => darker(SAND, (0.95 - 0.55 * v) * (0.9 + 0.2 * Math.sin(u * 57 + v * 9))),
      { rough: 1.6 },
    ),
    ...STONES.map(([x, z, r]) =>
      shifted(
        facing(dyed(ball(r, r * 0.7, r, 8), [0.07, 0.09, 0.085]), [-0.3, 1, 0.3], 0.2, 1, [0.16, 0.18, 0.15]),
        x,
        floorAt(z) + r * 0.4,
        z,
      ),
    ),
    lies(
      dyed(carved(star(5, 0.85, 0.36), 0, 0.2, { edge: 0.14, swell: 0.22, steps: 1 }), [0.4, 0.17, 0.05]),
      -2.2,
      8.2,
    ),
    lies(dyed(carved(star(5, 0.6, 0.26), 0, 0.2, { edge: 0.1, swell: 0.16, steps: 1 }), [0.36, 0.22, 0.08]), 7.4, 7.8),
    ...WEEDS.map(([x, z, tall, bend], i) =>
      sheet(
        2,
        6,
        (u, v) => {
          const wide = 0.34 * (1 - v ** 3) + 0.03;
          return [
            x + bend * v * v + 0.35 * Math.sin(v * 6 + i) * v + wide * (2 * u - 1),
            floorAt(z) + tall * v,
            z + 0.25 * Math.cos(v * 6 + i),
          ];
        },
        (_, v) => mixed([0.02, 0.07, 0.05], i % 2 ? [0.12, 0.19, 0.045] : [0.05, 0.2, 0.09], v),
      ),
    ),
  ]);
}

/** What the bands go round on, seen in the ways between them; the pin the boat swings on; and what holds the ball of each rod. */
const roller = (): Mesh =>
  mergeMeshes([
    shifted(
      dyed(
        spindle(
          [
            [0.32, 0],
            [0.32, STAGE.w],
          ],
          12,
        ),
        DYE.walnut,
      ),
      -STAGE.w / 2,
      DRUM.y,
      DRUM.z,
    ),
    // it is painted as the sea is where that goes over it, so as not to be seen between two waves
    ...[
      [HOLLOW[0], OUT - WAY],
      [OUT + WAY, STAGE.w / 2],
    ].map(([from, to]) =>
      twice(() =>
        shifted(
          dyed(
            spindle([
              [0, from],
              [0.42, from + 0.05],
              [0.42, to - 0.05],
              [0, to],
            ]),
            mixed(DEEP, WATER, 0.4),
          ),
          0,
          DRUM.y,
          DRUM.z,
        ),
      ),
    ),
    shifted(
      metalled(
        tipped(
          lathed(
            [
              [0.3, -1.2],
              [0.3, 1],
            ],
            1,
            8,
          ),
          0,
          TILT,
        ),
        DYE.steel,
        1.2,
      ),
      0,
      PIN.y,
      PIN.z,
    ),
    ...[-OUT, OUT].flatMap((x) => [
      dyed(
        bent(
          [
            [x, DRUM.y, DRUM.z],
            [x, EYE.y, EYE.z],
          ],
          [0.62, 0.5],
        ),
        IRON,
      ),
      shifted(metalled(ball(0.8, 0.62, 0.8, 12), DYE.brass, 0.95), x, EYE.y, EYE.z),
    ]),
  ]);

// ---- the way in ----

const WIDE = STAGE.w / 2 + 0.4,
  SKY = 21;
const LIGHTHOUSE = { x: 11, z: 1.4, y: 4.9, tall: 8.1 };

const sky = (): Mesh =>
  sheet(
    2,
    22,
    (u, v) => [WIDE * (2 * u - 1), 2 + (SKY - 2) * v, 0.08],
    (_, v) => mixed([0.55, 0.45, 0.24], [0.06, 0.125, 0.165], rise(0.1, 0.62, v)),
  );
/** A bank of cloud, flat below and in round heaps above, one behind the other: darker under, and lit along the top. */
function cloud(x: number, y: number, z: number, k: number, dye: Dye, lit: Dye): Mesh {
  const heaps: readonly (readonly [number, number, number])[] = [
    [-5.4, 0, 0.75],
    [-3.6, 0.1, 1.2],
    [-1.2, 0.25, 1.65],
    [1.3, 0.15, 1.35],
    [3.4, 0.05, 1.05],
    [5.4, 0, 0.7],
  ];
  return mergeMeshes(
    heaps.map(([dx, dy, r], i) => {
      const one = heap(r * 1.5, r, 0.4),
        { positions: p } = one;
      for (let v = 1; v < p.length; v += 3) p[v] = Math.max(-0.28 * r, p[v]);
      return shifted(
        facing(faded(dyed(one, dye), 1, -0.3 * r, r, darker(dye, 0.75), dye), [-0.35, 1, 0.2], 0.25, 0.95, lit),
        x + dx * k,
        y + dy * k,
        z + 0.12 * ((i * 2) % 3),
      );
    }),
  );
}
/** Land, as high as it is told at each place along, that swells to the front. */
const land = (from: number, to: number, z: number, tall: (x: number) => number, dye: Dye, low: Dye): Mesh =>
  sheet(
    24,
    3,
    (u, v) => {
      const x = from + (to - from) * u;
      return [x, 3 + (tall(x) - 3) * v, z + 0.8 * Math.cos((v * Math.PI) / 2)];
    },
    (_, v) => mixed(low, dye, rise(0.1, 0.7, v)),
  );
const island = (x: number) => 5.4 + 1.5 * Math.exp(-(((x - 11.5) / 4.5) ** 2)) + 0.3 * Math.sin(x * 0.8);

/** Rays of gilt wood behind its lamp, to the one side and the other: dull till that is lit. */
const rays = (): Mesh =>
  mergeMeshes(
    Array.from({ length: 12 }, (_, i) => {
      const a = ((i + 0.5) / 12) * TAU,
        long = i % 2 ? 2.2 : 3.1;
      return finished(
        tipped(
          carved(
            [
              [1.15, -0.1],
              [long, -0.3],
              [long, 0.3],
              [1.15, 0.1],
            ],
            0,
            0.16,
            { edge: 0.06, swell: 0, steps: 1 },
          ),
          2,
          a,
        ),
        1,
        1,
        1,
      );
    }),
  );
function lighthouse(): Mesh {
  const { x, y, z, tall } = LIGHTHOUSE,
    bands = 5,
    DARK: Dye = [0.075, 0.085, 0.1],
    wide = (t: number) => 1.55 - 0.65 * t ** 0.8,
    turned = (profile: Vec2[], dye: Dye) => dyed(lathed(profile, 1, 16), dye);
  return shifted(
    mergeMeshes([
      ...Array.from({ length: bands }, (_, i) =>
        turned(
          [i / bands, (i + 1) / bands].map((t): Vec2 => [wide(t), t * tall]),
          i % 2 ? DARK : [0.6, 0.54, 0.42],
        ),
      ),
      // the walk round the lamp, and the cap over it
      turned(
        [
          [0.8, tall - 0.3],
          [1.35, tall],
          [1.35, tall + 0.25],
          [0.7, tall + 0.25],
        ],
        DARK,
      ),
      turned(
        [
          [0, tall + 1.5],
          [1.05, tall + 1.5],
          [1, tall + 1.7],
          [0.45, tall + 2.3],
          [0.2, tall + 2.5],
          [0.22, tall + 2.8],
          [0, tall + 2.95],
        ],
        DARK,
      ),
      ...[-0.72, 0.72].map((dx) => shifted(dyed(blocked(0.16, 1.4, 0, 0.2, 0.05), DARK), dx, tall + 0.85, 0.2)),
    ]),
    x,
    y,
    z,
  );
}
/** A cottage by the light, for whoever keeps it. */
function cottage(x: number, z: number): Mesh {
  const wall: Dye = [0.5, 0.46, 0.36],
    pane = (dx: number) => shifted(dyed(blocked(0.42, 0.5, 0.8, 0.05, 0.03), [0.9, 0.5, 0.12], { glow: 0.5 }), dx, 0);
  return shifted(
    mergeMeshes([
      dyed(blocked(2.6, 1.5, 0, 0.8, 0.06), wall),
      dyed(
        shifted(
          carved(
            [
              [-1.55, 0],
              [1.55, 0],
              [1.1, 1],
              [-1.1, 1],
            ],
            0,
            0.95,
            { edge: 0.1, swell: 0, steps: 1 },
          ),
          0,
          0.6,
        ),
        [0.08, 0.085, 0.1],
      ),
      dyed(shifted(blocked(0.4, 0.8, 0.2, 0.4, 0.05), 0.75, 1.75), wall),
      pane(-0.75),
      pane(0.75),
      dyed(blocked(0.5, 0.95, 0.78, 0.05, 0.03), [0.1, 0.06, 0.03]),
    ]),
    x,
    island(x) + 0.5,
    z,
  );
}

/** A piece of one of the two rocks that the way in is between: broken in flat faces, with ledges, wet at the foot and with the foam round it. */
const crag = (x: number, z: number, r: number, tall: number, seed: number): Mesh =>
  sheet(
    12,
    5,
    (u, v) => {
      const a = -u * TAU,
        // it has six sides, and is not as far across from each
        turn = (((u * 6) % 1) + 1) % 1,
        flat = Math.cos(Math.PI / 6) / Math.cos((turn - 0.5) * (Math.PI / 3)),
        rough = 1 + 0.22 * Math.sin(a * 2 + seed * 7) + 0.12 * Math.sin(a * 3 + seed * 3),
        far = v > 0.99 ? 0 : r * flat * rough * (1 - 0.6 * v ** 1.3),
        up = v > 0.99 ? 1 : v * (0.92 + 0.1 * Math.sin(a + seed));
      return [x + far * Math.cos(a) - 0.25 * r * up, seaAt(z) - 0.7 + tall * up, z + 0.6 * far * Math.sin(a)];
    },
    (_, v) => {
      if (v < 0.1) return FOAM;
      return v < 0.3 ? [0.02, 0.05, 0.045] : v < 0.55 ? [0.06, 0.075, 0.07] : [0.14, 0.145, 0.125];
    },
    { rough: 1.7 },
  );

/** A gull, about its feet, that looks to the right. */
const gull = (): Mesh => {
  const GREY: Dye = [0.3, 0.33, 0.36];
  return mergeMeshes([
    shifted(tipped(faded(dyed(ball(1.05, 0.6, 0.55, 10), DYE.ivory), 1, 0, 0.5, DYE.ivory, GREY), 2, 0.22), 0, 0.95),
    shifted(dyed(ball(0.45, 0.42, 0.4, 9), DYE.ivory), 0.95, 1.75, 0.05),
    shifted(dyed(spindle([[0.15, 0], [0, 0.55]], 6), [0.8, 0.45, 0.06]), 1.3, 1.7, 0.05), // prettier-ignore
    shifted(dyed(ball(0.08, 0.08, 0.05, 5), DYE.ink), 1.08, 1.85, 0.42),
    ...[-0.15, 0.2].map((x) => shifted(dyed(blocked(0.1, 0.6, 0, 0.1, 0.03), [0.7, 0.35, 0.06]), x, 0.25)),
  ]);
};
/** One of its wings, along x from where it is jointed. */
const wing = (): Mesh =>
  faded(
    dyed(shifted(ball(1.05, 0.13, 0.42, 9), 0.85, 0), [0.36, 0.39, 0.42]),
    0,
    1.2,
    1.5,
    [0.36, 0.39, 0.42],
    [0.05, 0.05, 0.06],
  );
/** Where the gull sits. */
const PERCH: Vec3 = [-6.9, 6.9, 2.9];

// ---- how they go ----

export function play({ set, actor, pose, shine, show }: Boards): Play {
  const works = AXLES.boat.map(([x]) => x * 10 - SHAFT.x),
    DUSK: Dye = [0.13, 0.17, 0.18],
    GILT: Dye = [0.5, 0.42, 0.26];
  set(
    MATT,
    sky(),
    cloud(-11.5, 12.4, 0.3, 1.05, DUSK, GILT),
    cloud(-17.5, 9.8, 0.4, 0.7, mixed(DUSK, GILT, 0.25), GILT),
    cloud(17, 9.7, 0.35, 0.7, DUSK, GILT),
    land(-22, 2, 0.3, (x) => 6.4 + 1.3 * Math.sin(x * 0.3 + 1) + 0.4 * Math.sin(x * 0.9), [0.11, 0.16, 0.15], [0.07, 0.11, 0.11]), // prettier-ignore
    land(1, 22, 0.6, island, [0.085, 0.15, 0.065], [0.05, 0.08, 0.06]),
    depths(),
    bed(),
    ...[-1, 1].flatMap((way) => [
      crag(way * 6.5, 2.9, 2.2, 4.8, 0.4 + 0.3 * way),
      crag(way * 8.5, 2.2, 1.7, 3.2, 1.3),
      crag(way * 5, 2.6, 1.1, 2.7, 2.1),
    ]),
  );
  set(VARNISH, lighthouse(), cottage(15.2, 1.1), roller(), ...works.map(collar));

  const boat = actor(hull(), VARNISH),
    body = actor(coat(), VARNISH),
    top = actor(head(), VARNISH),
    uppers = actor(upper(), VARNISH, 2),
    lowers = actor(lower(), VARNISH, 2),
    oars = [actor(mirrored(oar(DYE.red)), VARNISH), actor(oar(DYE.blue), VARNISH)] as const,
    rings = actor(ring(), VARNISH, 2),
    uprights = [DYE.red, DYE.blue].map((dye, i) => actor(upright(dye, ROD_LONG[i]), VARNISH)),
    stood = [DYE.red, DYE.blue].map((dye) => actor(standing(dye), VARNISH)),
    laid = [DYE.red, DYE.blue].map((dye) => actor(lying(dye), VARNISH)),
    waves = ([0, 1] as const).map((right) =>
      ([0, 1] as const).map((odd) => actor(right ? wave(odd) : mirrored(wave(odd)), MATT, MANY / 2)),
    ),
    lamps = actor(lamp(), PAINT.lamp, 1, true),
    shone = actor(rays(), PAINT.lamp, 1, true),
    bird = actor(gull(), VARNISH),
    wings = actor(wing(), VARNISH, 2);

  // which way round the boat is, and he is, and something on one of them; and where: all written into each frame
  const tilt = new Float64Array(9),
    yaw = new Float64Array(9),
    it = new Float64Array(9),
    lean = new Float64Array(9),
    him = new Float64Array(9),
    pin = Float64Array.of(0, PIN.y, PIN.z),
    hips = new Float64Array(3),
    at = new Float64Array(3),
    lock = new Float64Array(3),
    from = new Float64Array(3);
  const put = (pool: Pool, m: Float64Array, p: Float64Array) => {
    pose(pool, p[0], p[1], p[2], Math.atan2(m[7], m[8]), Math.asin(held(-m[6], 1)), Math.atan2(m[3], m[0]));
  };
  /** Something made along x, from here and off that way. */
  const along = (pool: Pool, x: number, y: number, z: number, dx: number, dy: number, dz: number, roll = 0) => {
    pose(pool, x, y, z, roll, -Math.asin(held(dz / Math.hypot(dx, dy, dz), 1)), Math.atan2(dy, dx));
  };

  return ({ act, jolt }, light, red, blue) => {
    const { turn, ran, red: one, blue: two } = act as Boat;
    // the boat swings on its pin, and leans over as it does; its bow comes up as the oars bite, and goes down as it runs on a rock
    const c1 = Math.cos(TAU * one),
      c2 = Math.cos(TAU * two);
    turning(tilt, TILT + 0.018 * (Math.sin(TAU * one) + Math.sin(TAU * two)) - 0.16 * jolt, 0, 0);
    turning(yaw, 0, turn, -0.16 * turn);
    after(it, tilt, yaw);
    put(boat, it, pin);

    // he goes forward for the stroke and back with it, and round where one hand is before the other
    turning(lean, -TILT + 0.12 + 0.11 * (c1 + c2), 0.16 * (c1 - c2), 0);
    after(him, it, lean);
    where(hips, it, pin, SEAT[0], SEAT[1], SEAT[2]);
    put(body, him, hips);
    where(at, him, hips, NECK[0], NECK[1], NECK[2]);
    pose(top, at[0], at[1] + 0.5 * jolt, at[2], 0.06 + 0.05 * (c1 + c2) + 0.3 * jolt, 0.5 * turn, 0.25 * turn);

    for (let i = 0; i < 2; i++) {
      const way = i ? 1 : -1,
        x = works[i],
        gone = i ? blue : red,
        spin = TAU * gone;
      // the two wheels, and where the pin of the crank is
      pose(laid[i], x + SHAFT.x, CRANK.y + MEET, SHAFT.z, 0, spin);
      pose(stood[i], x, CRANK.y, CRANK.z, spin, ASIDE);
      const out = THICK / 2 + CRANK.foot,
        round = CRANK.r * Math.sin(spin),
        px = x - out * C + round * S,
        py = CRANK.y + CRANK.r * Math.cos(spin),
        pz = CRANK.z + out * S + round * C;
      // the rod goes from there by the ball
      const ex = way * OUT - px,
        ey = EYE.y - py,
        ez = EYE.z - pz,
        tall = ROD_LONG[i],
        long = tall / Math.hypot(ex, ey, ez);
      pose(uprights[i], px, py, pz, Math.asin((ez * long) / tall), 0, Math.atan2(-ex, ey));
      // the oar goes from its rowlock by the ring on the head of that
      where(lock, it, pin, way * LOCK[0], LOCK[1], LOCK[2]);
      const tx = px + ex * long,
        ty = py + ey * long,
        tz = pz + ez * long,
        ox = tx - lock[0],
        oy = ty - lock[1],
        oz = tz - lock[2];
      along(oars[i], lock[0], lock[1], lock[2], way * ox, way * oy, way * oz, 0.35);
      along(rings, tx, ty, tz, ox, oy, oz);

      // and his hand is on the end of it, the elbow out to the side of the line there from his shoulder, and down
      const grip = (OAR.in - 0.5) / Math.hypot(ox, oy, oz);
      where(from, him, hips, way * SHOULDER[0], SHOULDER[1], SHOULDER[2]);
      const hx = lock[0] - ox * grip - from[0],
        hy = lock[1] - oy * grip - from[1],
        hz = lock[2] - oz * grip - from[2],
        far = hx * hx + hy * hy + hz * hz,
        dot = (way * 0.9 * hx - 0.35 * hy - 0.5 * hz) / far,
        bx = way * 0.9 - dot * hx,
        by = -0.35 - dot * hy,
        bz = -0.5 - dot * hz,
        bend = Math.sqrt(Math.max(0, ARM * ARM - far / 4)) / Math.hypot(bx, by, bz),
        kx = hx / 2 + bx * bend,
        ky = hy / 2 + by * bend,
        kz = hz / 2 + bz * bend;
      along(uppers, from[0], from[1], from[2], kx, ky, kz);
      along(lowers, from[0] + kx, from[1] + ky, from[2] + kz, hx - kx, hy - ky, hz - kz);

      // his own side of the sea, that comes to us and goes over the roller
      const round6 = MANY * PITCH;
      for (let k = 0; k < MANY; k++) {
        const s = ((k + FIRST + ran[i] * WAVES) * PITCH) % round6,
          gone = s < 0 ? s + round6 : s,
          over = Math.max(0, gone - ALONG) / ROLLER,
          a = FALL + over,
          on = Math.min(gone, ALONG);
        if (over < 2.6)
          pose(
            waves[i][k % 2],
            0,
            seaAt(BACK) - on * Math.sin(FALL) + ROLLER * (Math.cos(a) - Math.cos(FALL)),
            BACK + on * Math.cos(FALL) + ROLLER * (Math.sin(a) - Math.sin(FALL)),
            a,
            0,
          );
      }
    }

    const { x, y, z, tall } = LIGHTHOUSE;
    shine(lamps, x, y + tall + 0.9, z + 0.4, 0.8, WARM, 0.25 + 2 * light);
    shine(shone, x, y + tall + 0.9, z - 0.6, 1, WARM, 0.2 + 0.7 * light);

    // the gull is up off its rock when the boat runs on one, and down again
    const since = jolt > 0 ? Math.min(1, -Math.log(jolt) / 4.5) : 1,
      high = since < 1 ? 2.4 * Math.sin(Math.PI * since) : 0,
      flap = high ? 0.9 * Math.sin(since * 26) : -0.12;
    show(bird, PERCH[0], PERCH[1] + high, PERCH[2]);
    pose(wings, PERCH[0] + 0.35, PERCH[1] + high + 1.2, PERCH[2] + 0.45, 0, Math.PI - 0.12, -0.25 - flap);
    pose(wings, PERCH[0] + 0.35, PERCH[1] + high + 1.2, PERCH[2] - 0.45, 0, Math.PI + 0.12, -0.25 - flap);
  };
}
