/**
 * A butterfly over a flower, in the sun: blue enamel let into gold wire, on a
 * brass post that comes up out of the flower's heart. It is seen from over its
 * shoulder, so that its wings come at us and go from us as they beat.
 *
 * The shaft comes in behind it to a gear-case on the post, which has a disc on
 * each side with a pin in it, one to a wing and each by a dial of its own where
 * there are two. A brass rod goes from the pin up to a lug under the wing, and
 * pushes that up and draws it down again, once to a beat. The beat is the
 * top of the stroke, when the wings are nearest shut, which is how they are at rest.
 *
 * While its dials are wrong the flower is half shut and the garden is in the
 * shade. When they are right the sun comes out, the flower opens, the wings are
 * lit through as glass is, and gold dust comes up at each beat.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, SURFACE_VERTEX, type Mesh } from 'artshape-render/mesh/types';
import {
  ball,
  blocked,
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
  tipped,
  VARNISH,
  type Dye,
} from '../carve';
import { each, mirrored, PAINT, SUN } from '../craft';
import type { Finish } from '../finishes';
import type { Pool } from '../pool';
import { part as within } from '../toy';
import { lit, shaftsTo, tinged, vault, type Box, type Toymaker } from './box';

const TAU = Math.PI * 2;

// ---- how it is held ----

/** Which way each of a thing's own three goes, a column to each: written over for every thing that is put anywhere. */
const M = new Float64Array(9);
/** Begun again, square to the plate. */
const square = () => {
  M.fill(0);
  M[0] = M[4] = M[8] = 1;
};
/** Turned about one of its own three, the way a screw goes in along it. */
function turn(axis: 0 | 1 | 2, angle: number) {
  const c = Math.cos(angle),
    s = Math.sin(angle),
    u = ((axis + 1) % 3) * 3,
    v = ((axis + 2) % 3) * 3;
  for (let k = 0; k < 3; k++) {
    const a = M[u + k],
      b = M[v + k];
    M[u + k] = a * c + b * s;
    M[v + k] = b * c - a * s;
  }
}
/** Where along one of the well's three a place is, that is told by the thing's own. */
const along = (k: 0 | 1 | 2, x: number, y: number, z: number) => M[k] * x + M[3 + k] * y + M[6 + k] * z;
/** Puts it there, turned as it is now. */
const put = ({ pose }: Box, pool: Pool, x: number, y: number, z: number, scale = 1) =>
  pose(
    pool,
    x,
    y,
    z,
    Math.atan2(M[5], M[8]),
    Math.asin(Math.min(1, Math.max(-1, -M[2]))),
    Math.atan2(M[1], M[0]),
    scale,
  );

/**
 * The middle of the butterfly, how large it is of what it is drawn, and how it is held: headed over to the left, its head away
 * from us, and rolled to show us its right side. It is as large as has its wings under the plate at the top of their stroke.
 */
const AT = [0.2, 0, 2.8] as const,
  LARGE = 0.84,
  HEADED = 0.32,
  LEANT = 0.5,
  ROLLED = 0.08;
const held = () => {
  square();
  turn(2, HEADED);
  turn(0, -LEANT);
  turn(1, ROLLED);
};

// ---- how it goes ----

/** Where the hinge of a wing is, by the butterfly: how far to its side, and how high. */
const HINGE = { x: 0.5, z: 0.35 } as const;
/** The gear-case on the post, and how far to each side of it a disc is, and how high. */
const CASE = { x: AT[0], y: -3, z: 0.75 } as const,
  DISC = { x: 1.55, z: 1.6 } as const;
/** How far out the pin of each disc is: the right wing is the nearer to being over its own, so the same push would send it further. */
const PINS = [0.45, 0.8] as const;
/** The lug under a wing that its rod is on: how far out from the hinge, how far to the back, and how high. */
const LUG = { x: 2.1, y: -1.2, z: 0.55 } as const;
/** How far the body goes up as its wings come down, to each side of the middle; and how far from flat a wing is at the top of its stroke. */
const BOB = 0.35,
  HIGH = 0.9;
/** Where the lug is, along one of the well's three, with its wing so far up. It is as it is held now. */
const lugAt = (k: 0 | 1 | 2, side: number, up: number, bob: number) => {
  const c = Math.cos(up),
    s = Math.sin(up);
  return (
    AT[k] +
    (k === 1 ? bob : 0) +
    LARGE * along(k, side * (HINGE.x + LUG.x * c - LUG.z * s), LUG.y, HINGE.z + LUG.x * s + LUG.z * c)
  );
};
/** How far it is from a pin to there. */
const reach = (side: number, up: number, bob: number, x: number, y: number) =>
  Math.hypot(lugAt(0, side, up, bob) - x, lugAt(1, side, up, bob) - y, lugAt(2, side, up, bob) - DISC.z);
/** How long each rod is, for its wing to be as high as it goes with the pin at the top. One is longer, since it is held rolled over. */
const RODS = PINS.map((pin, i) => {
  const side = i ? -1 : 1;
  held();
  return reach(side, HIGH, -BOB, CASE.x + side * DISC.x, CASE.y + pin);
});
/** How far up a wing is, by where the pin is that its rod is on: as far as has the lug a rod's length from that. It is as it is held now. */
function lifted(side: number, rod: number, x: number, y: number, bob: number): number {
  let low = -1.1,
    high = 1.5;
  for (let i = 0; i < 14; i++) {
    const up = (low + high) / 2;
    if (reach(side, up, bob, x, y) < rod) low = up;
    else high = up;
  }
  return (low + high) / 2;
}

// ---- its wings ----

const EDGE: Dye = [0.012, 0.014, 0.05],
  DEEP: Dye = [0.03, 0.05, 0.62],
  BLUE: Dye = [0.01, 0.24, 0.95],
  AQUA: Dye = [0.05, 0.75, 0.95],
  FLAME: Dye = [1, 0.22, 0.02],
  GOLD: Dye = [0.95, 0.62, 0.2];
/** Enamel over gold, a little of whose light is its own: how much is written each frame. */
const ENAMEL: Finish = {
  albedo: [0.5, 0.5, 0.5],
  roughness: 0.42,
  surface: { coat: 0.6, coatRoughness: 0.26, glow: 1 },
  solid: true,
};

/** Half a wing: where all of it spreads from, and the end of each rib of it round its edge, from the hinge. */
interface Leaf {
  readonly root: Vec2;
  readonly ribs: readonly Vec2[];
  /** How far over the hinge it is. */
  readonly z: number;
}
const FORE: Leaf = {
  root: [0, 0.9],
  ribs: [
    [0.1, 2],
    [2.7, 4.4],
    [5.7, 6.1],
    [7.8, 5.9],
    [7.8, 4],
    [7, 2.2],
    [5.4, 0.7],
    [0.2, 0.1],
  ],
  z: 0.42,
};
const HIND: Leaf = {
  root: [0, -0.3],
  ribs: [
    [0.3, 1],
    [5.6, 1.5],
    [6.9, -0.4],
    [6.7, -2.2],
    [5.4, -3.6],
    [4.5, -5.4],
    [3, -3.8],
    [1.4, -3],
    [0.1, -1.2],
  ],
  z: 0,
};
/** How high a wing is over its hinge, so far out: up from the body, and drooping to its tip. */
const arched = (x: number) => 1.5 * Math.sin(Math.min(1.25, x / 6.6) ** 0.85 * Math.PI * 0.8) - 0.03 * x;
/** A place on the edge, so far along it, in ribs. */
function edge({ ribs }: Leaf, s: number): Vec2 {
  const n = ribs.length - 1,
    i = Math.max(0, Math.min(n - 1, Math.floor(s))),
    t = s - i,
    [a, b, c, d] = [ribs[Math.max(0, i - 1)], ribs[i], ribs[i + 1], ribs[Math.min(n, i + 2)]];
  return [0, 1].map(
    (k) =>
      0.5 *
      (2 * b[k] +
        (c[k] - a[k]) * t +
        (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
        (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t),
  ) as [number, number];
}
/** One in the middle between two ribs, and nought on one. */
const between = (s: number) => 1 - (2 * (s - Math.floor(s)) - 1) ** 2;
/** A place on it, so far along its edge in ribs, and so far out to that from its root: each cell of it is cushioned. */
function on(leaf: Leaf, s: number, k: number): Vec3 {
  const [x, y] = edge(leaf, s),
    px = leaf.root[0] + (x - leaf.root[0]) * k,
    py = leaf.root[1] + (y - leaf.root[1]) * k;
  return [px, py, leaf.z + arched(px) + 0.36 * between(s) * rise(0.12, 0.7, k) * (1 - 0.6 * k ** 6)];
}
const STEPS = [0.02, 0.14, 0.3, 0.46, 0.6, 0.72, 0.8, 0.87, 0.94, 1] as const;
/** The enamel of half a wing: light where it springs from, blue over most of it, and nearly black round its edge. */
function enamel(leaf: Leaf, strips: number, dye: (s: number, k: number) => Dye): Mesh {
  const cells = leaf.ribs.length - 1,
    last = STEPS.length - 1;
  const at = (v: number) => {
    const i = Math.min(last - 1, Math.floor(v * last));
    return STEPS[i] + (STEPS[i + 1] - STEPS[i]) * (v * last - i);
  };
  const mesh = sheet(
    cells * strips,
    last,
    (u, v) => on(leaf, (1 - u) * cells, at(v)),
    (u, v) => dye((1 - u) * cells, at(v)),
    { rough: 1, glow: 0.5 },
  );
  // what is black gives no light
  const s = mesh.surface!;
  for (let v = 0; v < s.length; v += SURFACE_VERTEX) s[v + 7] *= rise(0.1, 0.9, s[v] + s[v + 1] + s[v + 2]);
  return mesh;
}
/** One rib of gold, laid along the enamel where two cells of it meet, and wider as it goes out. */
function rib(leaf: Leaf, s: number): Mesh {
  const [x, y] = edge(leaf, s),
    long = Math.hypot(x - leaf.root[0], y - leaf.root[1]);
  return metalled(
    sheet(2, STEPS.length - 2, (u, v) => {
      const k = 0.34 + 0.65 * v,
        [px, py, pz] = on(leaf, s, k),
        off = (u - 0.5) * (0.03 + 0.34 * (k - 0.34));
      return [
        px + (off * (y - leaf.root[1])) / long,
        py - (off * (x - leaf.root[0])) / long,
        pz + 0.13 - 0.5 * Math.abs(off),
      ];
    }),
    GOLD,
    0.7,
  );
}
/** The gold wire that it is let into: round the edge of it, and out along each rib. */
const wires = (leaf: Leaf): Mesh => {
  const n = leaf.ribs.length - 1;
  return mergeMeshes([
    metalled(
      limb(
        Array.from({ length: n * 2 + 1 }, (_, i) => on(leaf, i / 2, 1)),
        0.17,
        5,
      ),
      GOLD,
      0.7,
    ),
    ...Array.from({ length: n - 1 }, (_, i) => rib(leaf, i + 1)),
  ]);
};
const upper = (leaf: Leaf): Mesh =>
  enamel(leaf, 6, (s, k) => {
    const c = between(s),
      // the colour of each cell is round at its end
      ends = 0.7 + 0.13 * Math.sqrt(c);
    const blue = mixed(mixed(AQUA, BLUE, rise(0.12, 0.5, k)), DEEP, rise(0.45, 0.82, k));
    return mixed(blue, EDGE, rise(ends - 0.05, ends + 0.03, k));
  });
/** What is seen of it from below, which is paler. */
function under(leaf: Leaf): Mesh {
  const mesh = enamel(leaf, 2, (s, k) =>
      mixed(mixed([0.16, 0.36, 0.5], [0.06, 0.16, 0.34], k), EDGE, rise(0.8, 0.9, k) * (1 - 0.4 * between(s))),
    ),
    { positions: p, normals: n, indices: at } = mesh;
  for (let i = 0; i < p.length; i += 3) {
    p[i + 2] -= 0.12;
    for (let k = 0; k < 3; k++) n[i + k] *= -1;
  }
  for (let i = 0; i < at.length; i += 3) [at[i], at[i + 1]] = [at[i + 1], at[i]];
  return mesh;
}
const wing = (): Mesh =>
  mergeMeshes([
    ...[HIND, FORE].flatMap((leaf) => [upper(leaf), under(leaf), wires(leaf)]),
    metalled(limb([[LUG.x, LUG.y, 1.2], [LUG.x, LUG.y, LUG.z]], 0.2, 6), DYE.brass), // prettier-ignore
  ]);

/** A drop of glass, as wide and as long as it is told. */
const drop = (r: number, long = r): Mesh =>
  dyed(ball(r, long, r * 0.55, 12), [0.95, 0.95, 0.95], { glow: 0.7, rough: 0.8 });
/** What is glass on a wing: a pearl in the black at the end of each cell. */
const pearls = (): Mesh =>
  mergeMeshes(
    [FORE, HIND].flatMap((leaf) =>
      Array.from({ length: leaf.ribs.length - 3 }, (_, i) => {
        const [x, y, z] = on(leaf, i + 1.5, 0.915);
        return shifted(drop(0.36), x, y, z + 0.06);
      }),
    ),
  );
/** And what is flame: a great eye on the hind part of it, and a drop by its tail. */
const flames = (): Mesh =>
  mergeMeshes(
    [
      [3.05, 0.55, 0.95],
      [6.5, 0.66, 0.5],
    ].map(([s, k, r]) => {
      const [x, y, z] = on(HIND, s, k);
      return shifted(drop(r), x, y, z + 0.16);
    }),
  );

// ---- its body ----

const VELVET: Dye = [0.035, 0.03, 0.09],
  DOWN: Dye = [0.16, 0.2, 0.42];
const JOINTS = 6,
  JOINT = 0.78;
function body(): Mesh {
  // turned in joints, each a little less than the last, with a hoop of gold round the thick of it
  const joints = Array.from({ length: JOINTS }, (_, i) => {
    const thick = 0.82 * Math.cos((i / JOINTS) * 1.15),
      at = (k: number, out: number): Vec2 => [thick * out, -JOINT * (i + k)],
      turned = (profile: Vec2[], dye: Dye) => dyed(lathed(profile, 1, 14), dye);
    return mergeMeshes([
      turned([at(1.06, 0.7), at(0.96, 0.84), at(0.72, 0.99)], VELVET),
      metalled(lathed([at(0.72, 0.99), at(0.5, 1.05), at(0.3, 0.99)], 1, 14), GOLD, 0.8),
      turned([at(0.3, 0.99), at(0.08, 0.84), at(-0.04, 0.7)], VELVET),
    ]);
  });
  const tail = tipped(
    mergeMeshes([...joints, dyed(shifted(ball(0.34, 0.4, 0.34, 8), 0, -JOINT * JOINTS), VELVET)]),
    0,
    0.12,
  );
  return mergeMeshes([
    tail,
    faded(dyed(shifted(ball(0.98, 1.5, 1, 16), 0, 1.2, 0.15), VELVET, { rough: 1.6 }), 2, 0.2, 1.1, VELVET, DOWN),
    dyed(shifted(ball(0.76, 0.72, 0.74, 14), 0, 2.95, 0.2), VELVET, { rough: 1.4 }),
    ...[-1, 1].flatMap((s) => [
      dyed(shifted(ball(0.42, 0.46, 0.44, 12), s * 0.52, 3.2, 0.5), DYE.ink, { rough: 0.45 }),
      dyed(shifted(ball(0.12, 0.12, 0.12, 6), s * 0.56, 3.3, 0.88), [0.9, 0.95, 1], { glow: 0.5 }),
      dyed(
        limb(
          [
            [s * 0.25, 3.5, 0.5],
            [s * 0.7, 4.7, 1.3],
            [s * 1.9, 5.9, 1.5],
          ],
          [0.14, 0.11, 0.13],
          5,
        ),
        VELVET,
      ),
      metalled(shifted(ball(0.32, 0.36, 0.3, 8), s * 2.05, 6, 1.5), GOLD),
    ]),
  ]);
}

// ---- the flower it is over ----

/** The heart of the flower, and how it is held: its face up and to us. */
const HEART = [0.5, -5.6, 2.7] as const,
  FACE = 0.74,
  ASIDE = -0.12;
const PETALS = [
  { n: 9, out: 1, up: 0, scale: 1, shut: 1.05, open: 0.12 },
  { n: 8, out: 0.9, up: 0.25, scale: 0.84, shut: 1.2, open: 0.36 },
  { n: 7, out: 0.9, up: 0.45, scale: 0.58, shut: 1.34, open: 0.62 },
] as const;
/** How large it is while it is shut, of what it is open. */
const BUD = 0.74;
const ALL_PETALS = PETALS.reduce((n, ring) => n + ring.n, 0);
/** A petal, out along y from nought: cupped along its middle, and turned out again at its end. */
const petal = (): Mesh =>
  sheet(
    6,
    8,
    (u, v) => {
      const s = 2 * u - 1,
        w = 1.75 * Math.sin(Math.PI * (0.1 + 0.78 * v) ** 1.15) ** 0.7;
      return [w * s, 5.2 * v - 0.35 * s * s * v, 0.6 * s * s * (1 - 0.5 * v) + 0.9 * Math.sin(v * 2.4) - 0.5 * v ** 3];
    },
    (u, v) => {
      const s = Math.abs(2 * u - 1);
      return mixed(mixed([0.5, 0.012, 0.13], [0.92, 0.1, 0.3], rise(0.05, 0.6, v)), [1, 0.4, 0.52], rise(0.5, 1, v) * (0.5 + 0.5 * s)); // prettier-ignore
    },
    { rough: 1, glow: 0.12 },
  );
const heart = (): Mesh =>
  mergeMeshes([
    faded(ball(1.3, 1.3, 0.95, 16), 2, -0.2, 0.9, [0.62, 0.2, 0.02], [0.98, 0.66, 0.08]),
    ...Array.from({ length: 16 }, (_, i) => {
      const a = i * 2.4,
        r = 1.2 * Math.sqrt((i + 0.5) / 16);
      return dyed(
        shifted(ball(0.24, 0.24, 0.24, 6), r * Math.cos(a), r * Math.sin(a), 0.98 * Math.sqrt(1 - (r / 1.5) ** 2)),
        [1, 0.78, 0.2],
      );
    }),
  ]);

/** The green cup it comes out of, and its stem. */
const calyx = (): Mesh =>
  mergeMeshes([
    shifted(
      tipped(
        tipped(
          faded(
            lathed(
              [
                [0.35, -1.7],
                [0.95, -1.1],
                [1.45, -0.3],
                [1.5, 0.5],
              ],
              2,
              14,
            ),
            2,
            -1.6,
            0.5,
            [0.03, 0.12, 0.03],
            [0.16, 0.36, 0.07],
          ),
          0,
          -FACE,
        ),
        1,
        ASIDE,
      ),
      ...HEART,
    ),
    dyed(
      limb(
        [
          [HEART[0], HEART[1] - 1, HEART[2] - 0.8],
          [HEART[0] - 0.3, -8, 3.4],
          [HEART[0] - 1, -10.4, 3.9],
        ],
        0.36,
        7,
      ),
      [0.07, 0.22, 0.05],
    ),
  ]);

// ---- the garden ----

const LEAF: Dye = [0.07, 0.24, 0.045],
  SHADE: Dye = [0.02, 0.075, 0.035];
/** A leaf, out along y from nought, folded along its middle. */
const blade = (long: number, wide: number, lift: number): Mesh =>
  sheet(
    4,
    7,
    (u, v) => {
      const s = 2 * u - 1,
        w = (wide / 2) * Math.sin(Math.PI * Math.min(1, 0.06 + 0.94 * v) ** 0.8) ** 0.8;
      return [w * s, long * v, 0.5 * Math.abs(s) * w + lift * Math.sin(v * 2.2)];
    },
    (u, v) => mixed(SHADE, LEAF, 0.35 + 0.65 * rise(0, 0.8, Math.abs(2 * u - 1)) * (0.5 + 0.5 * v)),
    { rough: 1 },
  );
/** The leaves round the flower and up the sides of the well: how far round, where, how long and how wide. */
const LEAVES: readonly (readonly [number, number, number, number, number, number])[] = [
  [1.15, -3, -5, 2.6, 6, 2.6],
  [0.55, -5.4, -4.6, 1.6, 6.6, 2.8],
  [-1.05, 4, -5, 2.6, 5.6, 2.6],
  [-0.5, 6, -4.2, 1.6, 6.4, 2.7],
  [1.75, -2.6, -6.3, 4, 4.6, 2.4],
  [-1.75, 3.4, -6.4, 4, 4.6, 2.4],
  [0.2, -7.2, -1.8, 1, 5, 2],
  [-0.2, 7.6, -1.4, 1, 5, 2],
];
/** A small flower a good way off: how far along, how high, how large and of what colour. */
const FAR: readonly (readonly [number, number, number, Dye])[] = [
  [-6.7, 0.4, 1.2, [1, 0.62, 0.12]],
  [6.9, 0.9, 1.1, [0.98, 0.85, 0.7]],
  [-4.9, -2.2, 0.95, [0.98, 0.85, 0.7]],
  [5.4, -2, 0.95, [1, 0.62, 0.12]],
];
const daisy = (r: number, dye: Dye): Mesh =>
  mergeMeshes([
    each(8, (i) =>
      tipped(shifted(dyed(ball(r * 0.27, r * 0.5, r * 0.14, 6), darker(dye, 0.8)), 0, r * 0.62), 2, (i / 8) * TAU),
    ),
    dyed(shifted(ball(r * 0.34, r * 0.34, r * 0.26, 8), 0, 0, 0.1), [0.75, 0.3, 0.03]),
  ]);
/** The far side of the garden, out of which the light comes: gold over the hedge, and rose over that. */
const sky = (): Mesh => {
  const mesh = faded(vault(0.35), 1, -1, 8.5, [1, 0.42, 0.06], [0.5, 0.07, 0.2]);
  dabbed(mesh, [3.4, 3, 0.4], 6, [1, 0.6, 0.16], 0.9);
  const { surface: s, normals: n } = mesh;
  for (let v = 0; v < s!.length; v += SURFACE_VERTEX) s![v + 7] = 0.2;
  // it is lit as if it were flat, or the lamps find the bowl that it is
  for (let i = 0; i < n.length; i++) n[i] = i % 3 === 2 ? 1 : 0;
  return mesh;
};
/** A hedge, round at the top, from one side of the well to the other and down under the flower. */
const hedge = (z: number, tall: (x: number) => number, dye: Dye, head: Dye): Mesh =>
  sheet(
    40,
    6,
    (u, v) => {
      const x = 10 * (2 * u - 1),
        a = (v * Math.PI) / 2,
        // down to the edge of the well, wherever that is
        foot = -Math.sqrt(10.9 ** 2 - x * x),
        lump = 0.35 * Math.abs(Math.sin(x * 1.3 + z)) + 0.25 * Math.abs(Math.sin(x * 2.9 + 2 * z));
      return [x, foot + (tall(x) + lump - foot) * Math.sin(a), z + 1.8 * Math.cos(a) + 3.2 * Math.abs(x / 9.4) ** 5];
    },
    (_, v) => mixed(dye, head, rise(0.55, 1, v)),
    { rough: 1.1 },
  );
const garden = (): Mesh =>
  mergeMeshes([
    hedge(0.5, (x) => -0.6 + 0.12 * Math.abs(x), [0.02, 0.09, 0.05], [0.12, 0.26, 0.07]),
    hedge(1, (x) => -3.4 + 0.3 * Math.abs(x), [0.012, 0.055, 0.03], [0.05, 0.18, 0.045]),
    ...LEAVES.map(([a, x, y, z, long, wide]) => shifted(tipped(tipped(blade(long, wide, 1), 0, 0.35), 2, a), x, y, z)),
    ...FAR.flatMap(([x, y, r, dye]) => [
      shifted(tipped(daisy(r, dye), 0, -0.3), x, y, 1.9),
      dyed(limb([[x, y, 1.6], [x * 0.92, y - 3, 1.4], [x * 0.8, y - 6, 1.5]], 0.13, 5), SHADE), // prettier-ignore
    ]),
  ]);

// ---- what drives it ----

/** The case, and the bush that each disc turns in. */
const gears = (): Mesh =>
  shifted(
    mergeMeshes([
      dyed(blocked(4.4, 1.9, -0.5, 1, 0.3, 0.7), [0.3, 0.12, 0.045], { rough: 1 }),
      ...[-1, 1].map(
        (side) =>
        metalled(shifted(lathed([[1.42, 0.3], [1.42, 0.62], [1.2, 0.72]], 2, 22), side * DISC.x, 0), DYE.brass, 0.8), // prettier-ignore
      ),
    ]),
    CASE.x,
    CASE.y,
    CASE.z,
  );
/** A disc with its pin out along x. */
const disc = (pin: number): Mesh =>
  mergeMeshes([
    metalled(lathed([[1.32, -0.3], [1.32, 0], [1.2, 0.08], [0.4, 0.08], [0.36, 0.2], [0, 0.22]], 2, 24), DYE.gold, 0.8), // prettier-ignore
    metalled(shifted(lathed([[0.24, 0], [0.24, 0.42], [0, 0.46]], 2, 10), pin, 0), DYE.steel), // prettier-ignore
  ]);
/** The rod from a pin to its wing, along x from nought, with an eye at each end. */
const rod = (long: number): Mesh =>
  metalled(
    mergeMeshes([
      limb([[0, 0, 0], [long, 0, 0]], 0.17, 7), // prettier-ignore
      ball(0.34, 0.34, 0.34, 8),
      shifted(ball(0.34, 0.34, 0.34, 8), long, 0),
    ]),
    DYE.brass,
    0.7,
  );
/** What it is carried on: down from under its body into the case, whichever way it is held. */
const post = (): Mesh =>
  metalled(limb([[0, 0, 0], [0, -1.6, -0.9], [0, -4.4, -1.7]], [0.3, 0.3, 0.34], 9), DYE.brass, 0.8); // prettier-ignore

/** How many grains of dust there are, and how long each is in the air, in beats. */
const DUST = 10,
  AIR = 2.5;

export const draw: Toymaker = (box, last) => {
  const { set, part } = box,
    drive = shaftsTo(box, 2.9, () => [CASE.x, CASE.y + 0.5, CASE.z]),
    // the shaft that comes in further to the right has the right wing
    right = Math.cos(box.shafts[last]) > Math.cos(box.shafts[0]) ? last : 0,
    left = right ? 0 : last;
  const skies = part(sky(), MATT, 1, true),
    greens = part(mergeMeshes([garden(), calyx()]), MATT, 1, true);
  set(VARNISH, gears());
  const petals = part(petal(), MATT, ALL_PETALS, true),
    hearts = part(heart(), MATT, 1, true),
    sides = (mesh: Mesh, finish = ENAMEL) =>
      [mesh, mirrored(mergeMeshes([mesh]))].map((one) => part(one, finish, 1, true)),
    wings = sides(wing()),
    whites = sides(pearls()),
    fires = sides(flames()),
    bodies = part(body(), VARNISH),
    posts = part(post(), VARNISH),
    discs = PINS.map((pin) => part(disc(pin), VARNISH)),
    rods = RODS.map((long) => part(rod(long), VARNISH)),
    dust = part(dyed(ball(1, 1, 1, 6), [0.5, 0.5, 0.5], { glow: 1 }), PAINT.lamp, DUST, true);

  return (toy) => {
    const { lamps } = toy;
    drive(toy);
    lit(skies, 0.42 + 0.6 * lamps);
    box.show(skies, 0, 0, 0);
    lit(greens, 0.62 + 0.55 * lamps, lamps);
    box.show(greens, 0, 0, 0);

    // a bud is smaller than the flower that comes of it, and is clear of the butterfly's tail
    const grown = BUD + (1 - BUD) * lamps;
    for (let ring = 0; ring < PETALS.length; ring++) {
      const { n, out, up, scale, shut, open } = PETALS[ring],
        leans = shut + (open - shut) * lamps;
      for (let i = 0; i < n; i++) {
        square();
        turn(1, ASIDE);
        turn(0, -FACE);
        turn(2, ((i + ring * 0.4) / n) * TAU);
        const x = grown * along(0, 0, out, up),
          y = grown * along(1, 0, out, up),
          z = grown * along(2, 0, out, up);
        turn(0, leans);
        lit(petals, 0.62 + 0.45 * lamps);
        put(box, petals, HEART[0] + x, HEART[1] + y, HEART[2] + z, scale * grown);
      }
    }
    square();
    turn(1, ASIDE);
    turn(0, -FACE);
    lit(hearts, 0.6 + 0.8 * lamps);
    const up = 0.75 * grown;
    put(
      box,
      hearts,
      HEART[0] + along(0, 0, 0, up),
      HEART[1] + along(1, 0, 0, up),
      HEART[2] + along(2, 0, 0, up),
      grown * (0.7 + 0.3 * lamps),
    );

    // the pin is at its highest as each beat ends, and the wings with it, and coming down they bear the body up
    const bob = -BOB * Math.cos(TAU * toy.beat(0));
    held();
    put(box, bodies, AT[0], AT[1] + bob, AT[2], LARGE);
    box.show(posts, AT[0], AT[1] + bob - 0.3, AT[2] - 0.2);
    for (let i = 0; i < 2; i++) {
      const side = i ? -1 : 1,
        // the two discs go round towards each other, and each is drawn by its pin
        round = side * TAU * toy.beat(i ? left : right) + Math.PI / 2,
        px = CASE.x + side * DISC.x + PINS[i] * Math.cos(round),
        py = CASE.y + PINS[i] * Math.sin(round);
      box.show(discs[i], CASE.x + side * DISC.x, CASE.y, DISC.z, round);
      held();
      const long = RODS[i],
        up = lifted(side, long, px, py, bob),
        dx = lugAt(0, side, up, bob) - px,
        dy = lugAt(1, side, up, bob) - py,
        dz = lugAt(2, side, up, bob) - DISC.z;
      box.pose(rods[i], px, py, DISC.z, 0, -Math.asin(Math.min(1, dz / long)), Math.atan2(dy, dx));
      const x = AT[0] + LARGE * along(0, side * HINGE.x, 0, HINGE.z),
        y = AT[1] + bob + LARGE * along(1, side * HINGE.x, 0, HINGE.z),
        z = AT[2] + LARGE * along(2, side * HINGE.x, 0, HINGE.z);
      turn(1, -side * up);
      lit(wings[i], 0.7 + 1.05 * lamps);
      put(box, wings[i], x, y, z, LARGE);
      const k = 0.35 + 0.75 * lamps;
      tinged(whites[i], k, k * 0.95, k * 0.85);
      put(box, whites[i], x, y, z, LARGE);
      const f = 0.4 + 0.9 * lamps;
      tinged(fires[i], f * FLAME[0], f * FLAME[1], f * FLAME[2]);
      put(box, fires[i], x, y, z, LARGE);
    }

    if (!lamps) return;
    // each goes up out of the heart of the flower and out to one side, and comes round again
    const beat = toy.beat(0);
    for (let i = 0; i < DUST; i++) {
      const age = within(beat / AIR + i / DUST),
        a = i * 2.4,
        size = 0.26 * Math.sin(age * Math.PI) * lamps;
      box.shine(
        dust,
        HEART[0] + (1 + 6 * age) * Math.cos(a) * 0.95,
        HEART[1] + 1 + 9 * age + Math.sin(a) * 1.2,
        5.4 + 1.6 * Math.sin(a),
        Math.max(0.001, size),
        SUN,
        2.4,
      );
    }
  };
};
