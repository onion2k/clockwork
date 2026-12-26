/**
 * A carousel at a fair, at dusk: six painted horses that go round a mirrored
 * drum on gilt poles, over a round deck and under a striped canopy, and rise
 * and fall as they go. Its shaft comes in at the side to a brass box, and is
 * turned down there to run in under the deck, which all of it goes round with.
 * The poles are lifted by cranks up in the canopy, out of sight, by the other
 * dial, where there is another.
 *
 * A well is not as deep as a carousel is wide, so it is squashed from front to
 * back, and the eye does the rest: its deck is seen from a little above and
 * its canopy from below, as they are by whoever stands before one, and the
 * horses at the back are the smaller. A horse is at its nearest, and at the
 * top of its leap, as each beat ends.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import {
  ball,
  dabbed,
  darker,
  DYE,
  dyed,
  faded,
  lathed,
  limb,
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
} from '../carve';
import { each, PAINT } from '../craft';
import type { Colour, Pool } from '../pool';
import { BEATS } from '../toy';
import { lit, shafts, type Box, type Toymaker } from './box';

const TAU = Math.PI * 2;

// ---- how it stands in its well ----

/** Where its pillar is, from front to back, and how much less deep it is than wide. */
const MIDDLE = 4.3,
  SQUASHED = 0.56;
/** How far down the deck and the ground come for each unit nearer, for the top of them to be seen. */
const RAKE = 0.62;
/** How high the deck is, in its middle, and the eaves of the canopy, and how far out each goes. */
const DECK = -4.6,
  EAVES = 4.1,
  OUT = 7.6,
  EDGE = 7.1;
/** How many horses, and how far from the pillar they go round. */
const HORSES = BEATS.carousel,
  RING = 5.35;

/**
 * One slice of what goes round, `a` round from the front. It is turned about the pillar and only then squashed, which no pool
 * does by itself, so what it wrote is written over. A slice is narrow, and the light on it is near enough right.
 */
function slice({ pose }: Box, pool: Pool, y: number, a: number, rake: number) {
  pose(pool, 0, y, MIDDLE, 0, a);
  const m = pool.matrices,
    o = (pool.count - 1) * 16;
  for (let c = o; c < o + 12; c += 4) {
    m[c + 2] *= SQUASHED;
    m[c + 1] -= rake * m[c + 2];
  }
}

// ---- the canopy, the deck and the drum, by the slice ----

const SLICES = 16,
  WIDTH = TAU / SLICES;
const RED: Dye = [0.62, 0.04, 0.035],
  CREAM: Dye = [0.86, 0.72, 0.47],
  TEAL: Dye = [0.03, 0.24, 0.25],
  PLUM: Dye = [0.12, 0.016, 0.03];
/** Round the pillar, so far out, a share of the slice across. */
const round = (r: number, u: number, y: number): Vec3 => {
  const a = (u - 0.5) * WIDTH;
  return [r * Math.sin(a), y, r * Math.cos(a)];
};
/** How far out the cloth is, so far up it from the eaves to the top: it sweeps in, and then up. */
const TALL = 3.2;
const cloth = (v: number): Vec2 => [0.42 + (OUT - 0.42) * (1 - v) ** 1.55, TALL * v ** 0.9];

/** A slice of the canopy: a stripe of its cloth, its share of the gilt round the eaves, a flap under that, and the ceiling. */
const over = (stripe: Dye, flap: Dye): Mesh =>
  mergeMeshes([
    sheet(
      4,
      8,
      (u, v) => {
        const [r, y] = cloth(v),
          full = 1.1 * Math.sin(Math.PI * Math.min(1, Math.max(0, u))) * v * (1 - v) ** 2;
        return round(r + full * 0.4, u, y + full);
      },
      (u, v) => darker(stripe, (0.72 + 0.28 * Math.sin(Math.PI * u)) * (0.8 + 0.2 * (1 - v))),
      { rough: 1.3 },
    ),
    // the board round the eaves
    ...(
      [
        [OUT - 0.1, 0.1, OUT + 0.28, 0.02, DYE.gold],
        [OUT + 0.28, 0.02, OUT + 0.28, -0.62, darker(flap, 0.8)],
        [OUT + 0.28, -0.62, OUT + 0.02, -0.74, DYE.gold],
      ] as const
    ).map(([r0, y0, r1, y1, dye], i) => {
      const mesh = sheet(
        4,
        1,
        (u, v) => round(r1 + (r0 - r1) * v, u, y1 + (y0 - y1) * v),
        () => dye,
      );
      return i % 2 ? mesh : metalled(mesh, dye, 0.8);
    }),
    // a flap, round at its foot, with a gilt hem
    sheet(
      8,
      3,
      (u, v) => {
        const c = 2 * Math.min(1, Math.max(0, u)) - 1;
        return round(OUT + 0.12 + 0.1 * (1 - v), u, -0.7 - (0.35 + 0.95 * Math.sqrt(1 - c * c)) * (1 - v));
      },
      (_, v) => (v < 0.3 ? DYE.gold : flap),
      { rough: 1.2 },
    ),
    // the ceiling
    sheet(
      2,
      2,
      (u, v) => round(OUT - 0.1 - (OUT - 2) * v, u, -0.5),
      (_, v) => darker(mixed(stripe, DYE.walnut, 0.45), 0.55 - 0.2 * v),
      { rough: 1.6 },
    ),
  ]);

/** A slice of the deck: its boards, and its share of the painted rim between two lines of gilt. */
const under = (panel: Dye, boards: Dye): Mesh =>
  mergeMeshes([
    sheet(
      4,
      2,
      (u, v) => round(EDGE + 0.06 - (EDGE - 2) * v, u, 0),
      (u, v) => darker(boards, (0.75 + 0.25 * Math.sin(Math.PI * u)) * (1 - 0.35 * v)),
    ),
    metalled(
      sheet(4, 1, (u, v) => round(EDGE + 0.2 - 0.2 * v, u, -0.3 + 0.32 * v)),
      DYE.gold,
      0.8,
    ),
    sheet(
      4,
      1,
      (u, v) => round(EDGE + 0.05, u, -1.2 + 0.9 * v),
      () => panel,
    ),
    metalled(
      sheet(4, 1, (u, v) => round(EDGE + 0.2 * v, u, -1.45 + 0.25 * v)),
      DYE.gold,
      0.8,
    ),
  ]);
/**
 * The drum round the pillar, of so many flat sides, each a tall mirror in a gilt frame. It is dim, so that what goes by before it is
 * seen. This is one of them.
 */
const SIDES = 8,
  DRUM = 2.5,
  FOOT = -1.5,
  HEAD = 8.2;
const side = (): Mesh => {
  const out = DRUM * Math.cos(Math.PI / SIDES),
    half = DRUM * Math.sin(Math.PI / SIDES),
    flat = (x: number, from: number, to: number, z: number, dye: (u: number, v: number) => Dye, rough = 1): Mesh =>
      sheet(2, 5, (u, v) => [(u * 2 - 1) * x, from + (to - from) * v, out + z], dye, { rough });
  return mergeMeshes([
    flat(half, FOOT, HEAD, 0, () => PLUM, 1.8),
    flat(half - 0.22, 1, HEAD, 0.03, () => DYE.gold, 1.4),
    // what a mirror has in it is painted: the dusk, and a light across it
    flat(
      half - 0.32,
      1.12,
      HEAD,
      0.06,
      (u, v) => mixed([0.012, 0.022, 0.045], [0.1, 0.13, 0.17], rise(0.3, 0.8, v * 1.1 - 0.35 * u) * (1 - v * 0.6)),
      0.8,
    ),
    metalled(
      shifted(
        tube(
          [
            [0, FOOT, 0],
            [0, HEAD, 0],
          ],
          [0.13, 0.13],
          5,
          3,
        ),
        half,
        0,
        out,
      ),
      darker(DYE.gold, 0.8),
      0.9,
    ),
  ]);
};

// ---- the horses ----

interface Coat {
  readonly hide: Dye;
  readonly belly: Dye;
  readonly mane: Dye;
  readonly saddle: Dye;
}
const COATS: readonly Coat[] = [
  { hide: [0.88, 0.8, 0.66], belly: [0.7, 0.5, 0.36], mane: [0.9, 0.5, 0.12], saddle: [0.6, 0.04, 0.05] },
  { hide: [0.6, 0.24, 0.08], belly: [0.4, 0.13, 0.05], mane: [0.88, 0.72, 0.45], saddle: [0.03, 0.3, 0.26] },
  { hide: [0.27, 0.4, 0.55], belly: [0.13, 0.18, 0.3], mane: [0.88, 0.84, 0.74], saddle: [0.85, 0.45, 0.07] },
];
/**
 * A limb through every one of these places, as thick at each as it is told, and round at its ends. It is as `limb` is but in
 * few triangles, for there are six horses with some twenty of them each: so many rings of so many corners. `flat` is how
 * thick it is from side to side, against how thick it is up and down.
 */
function tube(path: readonly Vec3[], thick: readonly number[], around: number, rings: number, flat = 1): Mesh {
  const n = path.length - 1,
    positions = new Float32Array((rings + 1) * (around + 1) * 3),
    normals = new Float32Array(positions.length),
    indices: number[] = [];
  /** How far along the line of it, from nought to one, and the way it goes there. */
  const along = (t: number): { p: Vec3; way: Vec3; r: number } => {
    const s = Math.min(n - 1, Math.floor(t * n)),
      f = t * n - s,
      at = (i: number) => path[Math.min(n, Math.max(0, i))],
      [a, b, c, d] = [at(s - 1), at(s), at(s + 1), at(s + 2)],
      bent = (k: number) => 2 * a[k] - 5 * b[k] + 4 * c[k] - d[k],
      twice = (k: number) => 3 * b[k] - a[k] - 3 * c[k] + d[k],
      each = (of: (k: number) => number): Vec3 => [of(0), of(1), of(2)];
    return {
      p: each((k) => b[k] + 0.5 * f * (c[k] - a[k] + f * (bent(k) + f * twice(k)))),
      way: each((k) => 0.5 * (c[k] - a[k] + f * (2 * bent(k) + 3 * f * twice(k)))),
      r: thick[s] + (thick[s + 1] - thick[s]) * f,
    };
  };
  const long = path.slice(1).reduce((sum, p, i) => sum + Math.hypot(...p.map((v, k) => v - path[i][k])), 0),
    // each end is half a ball, past the last of its places
    head = thick[0] / long,
    tail = thick[n] / long;
  for (let j = 0; j <= rings; j++) {
    const t = (j / rings) * (1 + head + tail) - head,
      on = Math.min(1, Math.max(0, t)),
      { p, way, r } = along(on),
      w = Math.hypot(...way) || 1,
      [x, y, z] = way.map((q) => q / w),
      over = t < 0 ? t / head : t > 1 ? (t - 1) / tail : 0,
      wide = Math.sqrt(Math.max(0, 1 - over * over)),
      level = Math.hypot(x, y) || 1;
    for (let i = 0; i <= around; i++) {
      const a = (i / around) * TAU,
        [c, s] = [Math.cos(a), Math.sin(a)],
        // over the top of it, and to the side of it
        out = (c: number, s: number, ahead: number): Vec3 => [
          x * ahead - (y / level) * c - ((x * z) / level) * s,
          y * ahead + (x / level) * c - ((y * z) / level) * s,
          z * ahead + level * s,
        ],
        o = (j * (around + 1) + i) * 3,
        m = out(c * wide, (s * wide) / flat, over),
        far = Math.hypot(...m) || 1;
      positions.set(
        out(c * wide * r, s * wide * r * flat, over * r).map((v, k) => v + p[k]),
        o,
      );
      normals.set(
        m.map((v) => v / far),
        o,
      );
      if (i === around || j === rings) continue;
      const q = o / 3,
        up = q + around + 1;
      indices.push(q, up + 1, up, q, q + 1, up + 1);
    }
  }
  return { positions, normals, uvs: new Float32Array((positions.length / 3) * 2), indices: Uint32Array.from(indices) };
}

/** A horse in the middle of a leap, that looks along x; nought is where its pole goes through it. */
function horse({ hide, belly, mane, saddle }: Coat): Mesh {
  const coat = (path: readonly Vec3[], thick: readonly number[], around: number, rings: number) =>
      dyed(tube(path, thick, around, rings), hide),
    hair = (path: readonly Vec3[], thick: readonly number[], around: number, rings: number, flat = 1) =>
      dyed(tube(path, thick, around, rings, flat), mane, { rough: 1.2 }),
    hoof = (x: number, y: number, z: number, lean: number) =>
      shifted(
        tipped(
          dyed(
            lathed(
              [
                [0, -0.3],
                [0.3, -0.3],
                [0.2, 0.1],
              ],
              1,
              8,
            ),
            [0.1, 0.05, 0.025],
          ),
          2,
          lean,
        ),
        x,
        y,
        z,
      );
  const parts: Mesh[] = [
    // the barrel of it, with a deep chest and a round rump
    coat(
      [
        [-1.05, 0.14, 0],
        [-0.2, -0.02, 0],
        [0.85, 0.1, 0],
      ],
      [1.04, 0.9, 1.02],
      14,
      9,
    ),
    // its neck, that is arched, and its head tucked in
    coat(
      [
        [0.8, 0.35, 0],
        [1.45, 1.25, 0],
        [1.62, 2.15, 0],
      ],
      [0.98, 0.74, 0.58],
      12,
      7,
    ),
    coat(
      [
        [1.58, 2.3, 0],
        [2.15, 2.02, 0],
        [2.72, 1.28, 0],
      ],
      [0.6, 0.56, 0.4],
      12,
      9,
    ),
    // the crest of its mane, and a lock before its ears
    hair(
      [
        [1.8, 2.92, 0],
        [1.05, 2.58, 0],
        [0.7, 1.65, 0],
        [0.1, 0.98, 0],
      ],
      [0.2, 0.46, 0.46, 0.12],
      8,
      9,
    ),
    hair(
      [
        [1.66, 2.86, 0],
        [2.2, 2.7, 0],
        [2.45, 2.25, 0],
      ],
      [0.26, 0.2, 0.05],
      6,
      6,
    ),
    hair(
      [
        [-1.8, 0.7, 0],
        [-2.4, 0.9, 0],
        [-2.8, 0.15, 0],
        [-2.6, -1.15, 0],
      ],
      [0.2, 0.42, 0.46, 0.07],
      8,
      10,
    ),
  ];
  for (const s of [-1, 1]) {
    // the two of a pair are not together
    const on = s > 0 ? 0 : 0.32;
    parts.push(
      // the legs: those before tucked up, and those behind thrown out
      coat(
        [
          [0.95, -0.25, 0.46 * s],
          [1.8 + on * 0.6, -0.6 + on, 0.54 * s],
          [1.5 + on, -1.4 + on, 0.54 * s],
        ],
        [0.56, 0.3, 0.2],
        6,
        9,
      ),
      hoof(1.45 + on, -1.55 + on, 0.54 * s, -0.5),
      coat(
        [
          [-1.15, -0.1, 0.46 * s],
          [-1.25 - on * 0.4, -0.95, 0.54 * s],
          [-1.9 - on, -1.3, 0.54 * s],
          [-2.05 - on, -1.95, 0.54 * s],
        ],
        [0.72, 0.42, 0.24, 0.2],
        6,
        11,
      ),
      hoof(-2.1 - on, -2.02, 0.54 * s, -0.35),
      // an ear
      coat(
        [
          [1.5, 2.62, 0.28 * s],
          [1.5, 3.2, 0.36 * s],
        ],
        [0.2, 0.04],
        6,
        4,
      ),
      // an eye with a light in it, and a nostril
      shifted(dyed(ball(0.27, 0.29, 0.14, 10), DYE.ivory), 2.05, 2.16, 0.48 * s),
      shifted(dyed(ball(0.19, 0.22, 0.12, 8), DYE.ink, { rough: 0.5 }), 2.1, 2.13, 0.55 * s),
      shifted(dyed(ball(0.08, 0.1, 0.06, 6), belly), 2.93, 1.3, 0.28 * s),
      // locks of its mane down the side of its neck
      ...[0, 1, 2].map((i) =>
        hair(
          [
            [1.25 - i * 0.24, 2.6 - i * 0.55, 0.2 * s],
            [1 - i * 0.24, 2.15 - i * 0.55, 0.64 * s],
            [0.6 - i * 0.2, 1.62 - i * 0.5, 0.66 * s],
          ],
          [0.22, 0.28, 0.04],
          6,
          5,
          0.7,
        ),
      ),
    );
  }
  const it = dabbed(mergeMeshes(parts), [0, -1.2, 0], 1.3, belly, 0.7);
  /** A band round the barrel of it, from one place to another along, and so far down each side. */
  const wrap = (from: number, to: number, r: number, reach: number, dye: Dye): Mesh =>
    sheet(
      12,
      1,
      (u, v) => {
        const a = (0.5 - u) * 2 * reach;
        return [to + (from - to) * v, 0.03 + r * Math.cos(a), r * Math.sin(a)];
      },
      () => dye,
    );
  /** A strap round a limb of it, that crosses it there. */
  const strap = (x: number, y: number, r: number, lean: number): Mesh =>
    shifted(
      tipped(
        metalled(
          lathed(
            [
              [r - 0.05, -0.1],
              [r + 0.04, -0.07],
              [r + 0.04, 0.07],
              [r - 0.05, 0.1],
            ],
            0,
            12,
          ),
          DYE.gold,
          0.9,
        ),
        2,
        lean,
      ),
      x,
      y,
    );
  return mergeMeshes([
    it,
    // the cloth on its back, with a gilt hem, and the saddle on that
    wrap(-0.86, 0.72, 0.99, 1.7, DYE.gold),
    wrap(-0.7, 0.56, 1.03, 1.52, saddle),
    dyed(
      tube(
        [
          [-0.62, 1.38, 0],
          [-0.1, 1.08, 0],
          [0.5, 1.3, 0],
        ],
        [0.26, 0.3, 0.18],
        8,
        6,
        1.5,
      ),
      DYE.walnut,
    ),
    // its bridle, and a strap round the root of its neck
    strap(2.5, 1.62, 0.47, -0.93),
    strap(1.18, 0.82, 0.86, 0.95),
  ]);
}

/** A twisted pole, from its foot up, and how long it is made. */
const POLE = 8;
const pole = (): Mesh =>
  metalled(
    sheet(6, 26, (u, v) => {
      const a = -u * TAU,
        y = POLE * v,
        r = 0.14 + 0.05 * Math.cos(2 * (a - y * 1.6));
      return [r * Math.sin(-a), y, r * Math.cos(a)];
    }),
    DYE.gold,
    0.7,
  );

// ---- the fair ----

const SKY: Dye = [0.02, 0.05, 0.13],
  GLOW: Dye = [0.42, 0.17, 0.1],
  TREES: Dye = [0.018, 0.035, 0.035],
  GRASS: Dye = [0.035, 0.055, 0.03];
const HORIZON = -2.2;
const sky = (): Mesh =>
  sheet(
    24,
    16,
    (u, v) => {
      const x = (u - 0.5) * 21,
        y = HORIZON - 1 + 13 * v,
        far = Math.min(1, Math.hypot(x, y) / 10.6),
        k = Math.min(1, 10.8 / Math.max(1e-6, Math.hypot(x, y)));
      return [x * k, y * k, 0.05 + 2 * far ** 3];
    },
    (u, v) => {
      const y = HORIZON - 1 + 13 * v,
        x = (u - 0.5) * 21;
      return mixed(mixed(GLOW, SKY, rise(-3, 4.5, y + 0.02 * x * x)), [0.006, 0.012, 0.04], rise(3, 10, y));
    },
  );
/** How high the ground is under the pillar. It comes down to the front as the deck does, and drops away at its edge. */
const EARTH = DECK - 2.2;
const ground = (): Mesh =>
  sheet(
    18,
    9,
    (u, v) => {
      const over = Math.max(0, 1 - v * 9),
        z = 9 - (8.6 * Math.max(0, v * 9 - 1)) / 8,
        y = EARTH - RAKE * (z - MIDDLE) - 0.9 * over,
        wide = Math.sqrt(Math.max(0, 10.9 ** 2 - y * y));
      return [(u - 0.5) * 2 * wide, y, z];
    },
    (u, v) => darker(GRASS, 0.55 + 0.8 * Math.sin(Math.PI * u) * (1 - 0.4 * v)),
  );
const trees = (): Mesh =>
  each(13, (i) => {
    const x = (i - 6) * 1.55,
      r = 0.95 + 0.75 * ((i * 0.618) % 1);
    return shifted(
      dyed(ball(r, r * 1.15, 0.35, 9), darker(TREES, 0.8 + 0.5 * ((i * 0.38) % 1))),
      x,
      HORIZON - 0.9,
      0.7,
    );
  });

/** The shaft runs on from a box at the side down to under the deck: so far out, and so high. */
const TURNED = 7.3,
  LOW = 0.9;
/** What it is turned down in: a round brass box, with a collar that the shaft comes in by. */
const corner = (): Mesh =>
  metalled(
    mergeMeshes([
      ball(0.7, 0.7, 0.7, 14),
      lathed(
        [
          [0.5, 0.5],
          [0.68, 0.6],
          [0.68, 0.9],
          [0.5, 1.12],
        ],
        0,
        14,
      ),
    ]),
    DYE.brass,
    0.9,
  );
/** The piece that goes down, with a thread wound on it for it to be seen to turn. */
const upright = (long: number): Mesh =>
  mergeMeshes([
    metalled(
      lathed(
        [
          [0.36, -long],
          [0.36, 0],
        ],
        1,
        10,
      ),
      DYE.iron,
      1,
    ),
    metalled(
      limb(
        Array.from({ length: 13 }, (_, i): Vec3 => {
          const a = (i / 12) * TAU * 2.4;
          return [0.36 * Math.cos(a), (-i / 12) * long, 0.36 * Math.sin(a)];
        }),
        0.12,
        5,
      ),
      DYE.brass,
      0.8,
    ),
  ]);

/** A bulb, in few triangles, for there are many; and its light. */
const bulb = (): Mesh => dyed(ball(1, 1, 1, 10), [0.5, 0.5, 0.5], { glow: 1 });
const BULB: Colour = [1, 0.74, 0.4];
/** The step that the deck goes round over, which comes down to the front as that does. */
function step(): Mesh {
  const mesh = sized(
    faded(
      lathed(
        [
          [EDGE + 0.5, -2.5],
          [EDGE + 0.45, -2],
          [EDGE - 0.1, -1.9],
          [EDGE - 0.3, -1.2],
        ],
        1,
        48,
      ),
      1,
      -2.1,
      -1.3,
      [0.13, 0.075, 0.045],
      [0.03, 0.018, 0.012],
    ),
    1,
    1,
    SQUASHED,
  );
  const { positions: p } = mesh;
  for (let i = 0; i < p.length; i += 3) p[i + 1] -= RAKE * p[i + 2];
  return shifted(mesh, 0, DECK, MIDDLE);
}

export const draw: Toymaker = (box, last) => {
  const { set, part, show, pose, stretch, shine } = box,
    drive = shafts(box, LOW, TURNED),
    // one that comes in at the head or the foot goes straight on behind the canopy or under the deck
    sides = box.shafts.filter((a) => Math.abs(Math.cos(a)) > 0.7);
  set(MATT, sky());
  set(
    VARNISH,
    // what is on top of it
    shifted(
      metalled(
        lathed(
          [
            [0.8, -0.3],
            [0.66, 0.1],
            [0.2, 0.25],
            [0.2, 0.35],
            [0.46, 0.5],
            [0.5, 0.6],
          ],
          1,
          16,
        ),
        DYE.gold,
        0.7,
      ),
      0,
      EAVES + TALL,
      MIDDLE,
    ),
    ...sides.map((a) => shifted(tipped(corner(), 2, a), TURNED * Math.cos(a), TURNED * Math.sin(a), LOW)),
  );
  const canopy = [RED, CREAM].map((dye, i) => part(over(dye, [CREAM, RED][i]), MATT, SLICES / 2, true)),
    deck = [under(TEAL, DYE.pine), under(RED, [0.5, 0.28, 0.12])].map((mesh) => part(mesh, VARNISH, SLICES / 2, true)),
    drums = part(side(), MATT, SIDES, true),
    horses = COATS.map((coat) => part(horse(coat), VARNISH, HORSES / COATS.length, true)),
    poles = part(pole(), VARNISH, HORSES, true),
    earth = part(mergeMeshes([ground(), trees(), step()]), MATT, 1, true),
    down = part(upright(6.5), VARNISH, Math.max(1, sides.length)),
    bulbs = part(bulb(), PAINT.lamp, 2 * SLICES + 1, true);

  return (toy) => {
    drive(toy);
    for (let i = 0; i < box.shafts.length; i++) {
      const a = box.shafts[i];
      if (Math.abs(Math.cos(a)) > 0.7)
        pose(down, TURNED * Math.cos(a), TURNED * Math.sin(a), LOW, 0, toy.turned[i] * 2);
    }
    const a = toy.turned[0],
      way = toy.facing[0],
      { lamps } = toy,
      leap = toy.beat(last),
      glow = 0.12 + 3.6 * lamps,
      // all of it is brighter for its bulbs
      bright = 0.68 + 0.67 * lamps;
    lit(earth, 0.8 + 0.4 * lamps, 1.5 * lamps);
    show(earth, 0, 0);
    for (let i = 0; i < SLICES; i++) {
      const at = a + (i + 0.5) * WIDTH;
      lit(canopy[i % 2], bright, lamps);
      slice(box, canopy[i % 2], EAVES, at, 0);
      lit(deck[i % 2], bright, lamps);
      slice(box, deck[i % 2], DECK, at, RAKE);
      // a bulb to each board round the eaves, and a smaller one to each round the deck
      const by = a + i * WIDTH,
        x = Math.sin(by),
        z = SQUASHED * Math.cos(by);
      if (z < -0.15) continue;
      shine(bulbs, (OUT + 0.3) * x, EAVES - 0.3, MIDDLE + (OUT + 0.3) * z, 0.37, BULB, glow);
      shine(
        bulbs,
        (EDGE + 0.1) * x,
        DECK - 0.75 - RAKE * (EDGE + 0.1) * z,
        MIDDLE + (EDGE + 0.1) * z,
        0.24,
        BULB,
        glow,
      );
    }
    shine(bulbs, 0, EAVES + TALL + 0.85, MIDDLE + 0.2, 0.5, BULB, glow);
    for (let i = 0; i < SIDES; i++) {
      lit(drums, 0.75 + 0.75 * lamps, 1.5 * lamps);
      slice(box, drums, DECK, a + (i / SIDES) * TAU, 0);
    }
    for (let i = 0; i < HORSES; i++) {
      const at = a + (i / HORSES) * TAU,
        x = RING * Math.sin(at),
        near = Math.cos(at),
        z = MIDDLE + RING * SQUASHED * near,
        // the further off, the smaller and the dimmer
        size = 0.95 + 0.17 * near,
        dim = 0.75 + 0.25 * near,
        // every other one is up while the rest are down, and the one before the pillar is at its highest as the beat ends
        up = 0.6 * Math.cos(Math.PI * (leap + i)) * size,
        floor = DECK - RAKE * (z - MIDDLE),
        head = Math.atan2(SQUASHED * Math.sin(at), near) + (way < 0 ? Math.PI : 0);
      lit(horses[i % COATS.length], bright * dim, lamps);
      pose(horses[i % COATS.length], x, floor + 2.95 * size + up, z, 0, head, 0, size);
      const foot = floor - 0.9 + up;
      lit(poles, bright * dim, lamps);
      stretch(poles, x, foot, z, 0, size, (EAVES + 0.35 + up - foot) / POLE, size);
    }
  };
};
