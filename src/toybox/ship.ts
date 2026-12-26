/**
 * A galleon on a stage sea. The sea is as they made it in the old theatres:
 * rollers carved in a twist, the one behind the other, so that as a roller is
 * turned its crests run along it from one side to the other. She rides
 * between them on a crank of her own, and is put up and down by it twice to a
 * turn of her dial, her bows going under and throwing the water up at each
 * beat that is heard.
 *
 * The rollers are the other dial's, where there is another. They go astern of
 * her while all goes as it should, and one that is wrong is seen to carry
 * her backwards.
 *
 * Lit, there is a light in every window she has, and the moon is out.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, SURFACE_VERTEX, type Mesh } from 'artshape-render/mesh/types';
import {
  ball,
  carved,
  darker,
  DYE,
  dyed,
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
import { each, PAINT, PALE } from '../craft';
import { finished } from '../finishes';
import { part as share } from '../toy';
import { shafts, type Toymaker } from './box';

const TAU = Math.PI * 2;

// ---- the night behind her ----

/** Painted by where on it each place is. */
function painted(mesh: Mesh, dye: (x: number, y: number, z: number) => Dye): Mesh {
  dyed(mesh, DYE.ivory);
  const { positions: p } = mesh,
    s = mesh.surface!;
  for (let v = 0; v < p.length / 3; v++) {
    const at = dye(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]);
    for (let i = 0; i < 3; i++) s[v * SURFACE_VERTEX + i] = at[i] * 2;
  }
  return mesh;
}

/** Where the moon is. What is behind her is made for one that sails to the left, and is turned about with her. */
const MOON = { x: 4.9, y: 5.5, z: 1.35, r: 2 } as const;
const ZENITH: Dye = [0.012, 0.03, 0.115],
  HORIZON: Dye = [0.13, 0.25, 0.36],
  HALO: Dye = [0.26, 0.36, 0.48],
  /** Under the sea it is as dark as it is under any stage. */
  UNDER: Dye = [0.03, 0.016, 0.011];
/** How high the sky is off the floor, so far out: nearly flat, and brought forward at its edge. */
const bowled = (r: number) => 0.15 + 2.2 * (r / 9) ** 3;
const sky = (): Mesh =>
  painted(
    lathed(
      Array.from({ length: 13 }, (_, i): Vec2 => {
        const r = 9.2 * (1 - i / 12);
        return [r, bowled(r)];
      }),
      2,
      52,
    ),
    (x, y) =>
      mixed(
        mixed(
          mixed(HORIZON, ZENITH, rise(-2.5, 6, y)),
          HALO,
          0.8 * (1 - rise(1.4, 4.8, Math.hypot(x - MOON.x, y - MOON.y))),
        ),
        UNDER,
        rise(-3.4, -4.2, y),
      ),
  );
const star = (r: number): Mesh =>
  carved(
    Array.from({ length: 8 }, (_, i): Vec2 => {
      const a = (i / 8) * TAU,
        out = i % 2 ? r * 0.34 : r;
      return [out * Math.cos(a), out * Math.sin(a)];
    }),
    0,
    0.06,
    { edge: 0.05, swell: 0.06, steps: 1 },
  );
const STARS: readonly Vec3[] = [
  [-6.9, 4.4, 0.55],
  [-4.6, 7.4, 0.42],
  [-7.6, 1.9, 0.36],
  [-1.6, 8.7, 0.4],
  [2.2, 7.3, 0.24],
  [7.6, 1.2, 0.3],
  [-5.4, 2.6, 0.2],
];

/** The moon: a round with its seas painted on it by the vertex, since it is seen by a light of its own. */
function moon(): Mesh {
  const seas: readonly Vec3[] = [
    [-0.75, 0.5, 0.95],
    [0.3, 0.9, 0.6],
    [0.8, -0.1, 0.75],
    [-0.3, -0.85, 0.6],
  ];
  const mesh = painted(ball(MOON.r, MOON.r, 0.7, 28), (x, y) => {
    let k = 0.5;
    for (const [u, v, r] of seas) k *= 1 - 0.34 * (1 - rise(0.2 * r, r, Math.hypot(x - u, y - v)));
    // a little less at its edge, so that it is a ball and not a plate
    k *= 1 - 0.3 * rise(0.7, 1, Math.hypot(x, y) / MOON.r);
    return [k, k, k];
  });
  for (let v = 0; v < mesh.positions.length / 3; v++) mesh.surface![v * SURFACE_VERTEX + 7] = 1;
  return mesh;
}

/** A cloud, of round lumps let half into each other: pale along the top and the night's own colour beneath. */
const cloud = (lumps: readonly Vec3[]): Mesh =>
  painted(mergeMeshes(lumps.map(([x, y, r]) => shifted(ball(r * 1.2, r, r * 0.45, 12), x, y))), (_, y) =>
    mixed([0.09, 0.16, 0.26], [0.4, 0.47, 0.55], rise(-0.5, 1.1, y)),
  );

const CLOUDS: readonly (readonly Vec3[])[] = [
  [
    [-2.6, -0.2, 0.7],
    [-1.5, 0.15, 0.95],
    [0, 0.5, 1.35],
    [1.5, 0.1, 1],
    [2.6, -0.2, 0.7],
  ],
  [
    [-2, -0.15, 0.6],
    [-0.8, 0.25, 0.95],
    [0.6, 0.05, 0.85],
    [1.7, -0.1, 0.6],
  ],
];

// ---- the sea ----

const DEEP: Dye = [0.006, 0.07, 0.12],
  SWELL: Dye = [0.015, 0.23, 0.3],
  LIGHT: Dye = [0.12, 0.5, 0.52],
  FOAM: Dye = [0.86, 0.9, 0.84];
interface Roll {
  readonly y: number;
  readonly z: number;
  /** How thick it is in its hollows, how much further out its crests are, and how far it is from one to the next. */
  readonly r: number;
  readonly crest: number;
  readonly long: number;
  /** How many waves go by to a beat, where the hull is on one to each, and where along them it begins. */
  readonly quick: number;
  readonly from: number;
  /** How much of the light of the front it has, and how finely it is cut, along it and round it. */
  readonly pale: number;
  readonly fine: Vec2;
}
/** From the back to the front. She is on the second. */
const ROLLS: readonly Roll[] = [
  { y: -2.2, z: 2.1, r: 0.95, crest: 0.85, long: 4.2, quick: 0.8, from: 0.2, pale: 0.55, fine: [42, 12] },
  { y: -4.3, z: 4.1, r: 1.1, crest: 1.05, long: 5.2, quick: 1, from: 0, pale: 0.8, fine: [50, 14] },
  { y: -6.75, z: 6.3, r: 1.3, crest: 1.2, long: 6.2, quick: 1.1, from: 0.05, pale: 1, fine: [56, 17] },
];
/** Where round a roller each line along it is, from half a turn before the crest to half a turn after: closer together by the crest. */
const round = (v: number) => {
  const w = 2 * v - 1;
  return Math.PI * w * (0.42 + 0.58 * w * w);
};
/** How high a wave is, so far round from its crest: from nought in the hollow to one. */
const heap = (p: number) => ((1 + Math.cos(p)) / 2) ** 1.7;
/** How far out anything may go: past the side of the well, and no further. A roller is drawn in at its ends, under the frame, to keep to it. */
const LAST = 11.1;
/**
 * A roller, along x about nought. Its crest goes round it as the thread of a screw does, so that the crests go to the right as
 * its front comes down; and it leans that way, as one about to break does. It is cut along the crests and not straight across,
 * so that the foam has a clean edge.
 */
function roller({ y, r, crest, long, pale, fine }: Roll): Mesh {
  const half = Math.min(9.6, Math.sqrt(LAST ** 2 - (y - 0.3) ** 2)),
    turns = TAU / long;
  return sheet(
    ...fine,
    (u, v) => {
      const p = round(v),
        x = half * (2 * u - 1),
        a = p + turns * x,
        up = heap(p),
        to = Math.min(half, x + 0.75 * crest * up * up),
        out = Math.min(r + crest * up, Math.sqrt(Math.max(0, LAST ** 2 - to * to)) + y);
      return [to, out * Math.sin(a), out * Math.cos(a)];
    },
    (u, v) => {
      // dark under the crest on the side it goes to, foam along the top of it, and paler where it has been
      const p = round(v),
        up = heap(p),
        after = p > 0,
        lace = 0.05 * Math.sin(u * 151) + 0.04 * Math.sin(u * 97 + 1),
        body = mixed(DEEP, after ? LIGHT : SWELL, after ? rise(0.05, 0.95, up) : rise(0.2, 1, up)),
        foam = after ? rise(0.8 + lace, 0.9 + lace, up) : rise(0.93, 0.96, up);
      return darker(mixed(body, FOAM, foam), 0.35 + 0.65 * pale);
    },
    { rough: 0.9 },
  );
}

// ---- the ship, whose bows are to the right as she is made ----

const STERN = -4.6,
  BOW = 4.5,
  /** How far her bows are turned to us, and how far round her yards are braced from there. */
  TURNED = 0.34,
  BRACED = 0.86;
const along = (s: number) => STERN + (BOW - STERN) * s;
/** How wide she is to one side, and how high the rail and the keel are, so far along. */
const beam = (s: number) =>
  1.75 *
  (s < 0.35 ? 0.74 + 0.26 * Math.sin((s / 0.35) * (Math.PI / 2)) : Math.max(0, 1 - ((s - 0.35) / 0.65) ** 2.4) ** 0.75);
const rail = (s: number) => {
  const x = along(s);
  return 0.75 + (x < 0 ? 0.105 : 0.07) * x * x;
};
const keel = (s: number) =>
  -1.7 + 0.5 * (1 - rise(0, 0.25, s)) + (rail(1) + 1.45) * Math.max(0, (s - 0.62) / 0.38) ** 2.2;
/** How far round she is from the keel to the rail: a little past where she is widest, so that she draws in at the top. */
const ROUND = 0.62 * Math.PI;
/** A place on her side, so far along and so far up, `out` from the planks. */
const side = (s: number, q: number, out = 0): Vec3 => {
  const a = ROUND * q,
    wide = beam(s) + out,
    [lo, hi] = [keel(s), rail(s)];
  return [
    along(s) + (s > 0.8 ? 0.35 * ((s - 0.8) / 0.2) ** 2 * q : 0),
    lo + ((hi - lo) * (1 - Math.cos(a))) / (1 - Math.cos(ROUND)),
    wide * Math.sin(a) ** 0.8,
  ];
};
const line = (q: number, out: number, from = 0, to = 1, n = 12): Vec3[] =>
  Array.from({ length: n + 1 }, (_, i) => side(from + ((to - from) * i) / n, q, out));

const OAK: Dye = [0.4, 0.165, 0.05],
  TAR: Dye = [0.1, 0.035, 0.02],
  OCHRE: Dye = [0.78, 0.4, 0.09],
  LINEN: Dye = [0.86, 0.76, 0.56];
/** Where her wale is, and the band over it that her windows are in. */
const WALE = 0.66;
function hull(): Mesh {
  // the side of her that is to us: there is no seeing the other
  const planks = sheet(
    22,
    20,
    (u, v) => side(u, v),
    (_, v) => {
      if (v > WALE) return OCHRE;
      const seam = Math.abs(((v * 10) % 1) - 0.5) > 0.36 ? 0.6 : 1;
      return darker(mixed(TAR, OAK, rise(0.2, 0.42, v)), seam);
    },
    { rough: 1.25 },
  );
  const stern = Array.from({ length: 13 }, (_, i): Vec2 => {
    const [, y, z] = side(0, i / 12);
    return [z, y];
  });
  return mergeMeshes([
    planks,
    // the end of her
    dyed(
      shifted(
        tipped(
          carved([...stern, ...stern.map(([z, y]): Vec2 => [-z, y]).reverse()], -0.02, 0.25, { edge: 0.1, swell: 0 }),
          1,
          -Math.PI / 2,
        ),
        STERN,
        0,
      ),
      OCHRE,
    ),
    metalled(limb(line(1, 0.03), 0.17, 8), DYE.gold, 0.8),
    metalled(limb(line(WALE, 0.05), 0.15, 8), DYE.gold, 0.8),
    // the post at her stern, and a scroll under the bowsprit
    metalled(limb([side(0, 0.4, 0.04), side(0, 0.72, 0.06), side(0, 1, 0.04)], 0.15, 7), DYE.gold, 0.8),
    metalled(
      limb(
        [
          [4.5, 1.25, 0],
          [5.1, 1.55, 0],
          [5.45, 1.25, 0],
          [5.2, 0.95, 0],
          [5, 1.15, 0],
        ],
        [0.3, 0.26, 0.2, 0.17, 0.15],
        8,
      ),
      DYE.gold,
      0.8,
    ),
  ]);
}

/** A sail set on a mast at `x`: how wide it is at its head and its foot, and from how high to how high. It is bellied out before her. */
function sail(x: number, head: number, foot: number, low: number, high: number, belly: number, emblem = false): Mesh {
  const [c, s] = [Math.cos(BRACED), Math.sin(BRACED)];
  const at = (u: number, v: number, off: number): Vec3 => {
    const wide = (foot + (head - foot) * v) * (1 - 0.1 * Math.sin(Math.PI * v)),
      w = (u - 0.5) * wide,
      full = Math.max(0, Math.sin(Math.PI * u)) ** 0.7 * Math.sin(Math.PI * (0.12 + 0.88 * v) * 0.94) ** 0.8,
      n = 0.25 + belly * full + off,
      drop = 0.28 * Math.sin(Math.PI * u) * (1 - v);
    return [x + w * c + n * s, low + (high - low) * v + drop, -w * s + n * c];
  };
  const cloth = sheet(
    15,
    10,
    (u, v) => at(u, v, 0),
    (u, v) => {
      const hem = Math.min(u, 1 - u, v * 1.2, 1),
        seam = Math.abs(((u * 5) % 1) - 0.5) > 0.4 ? 0.86 : 1;
      return darker(LINEN, (hem < 0.05 ? 0.72 : seam) * (0.72 + 0.28 * rise(0, 0.6, v)));
    },
    { rough: 1.7 },
  );
  const yard = (v: number, thick: number) => {
    const [a, b] = [at(-0.06, v, -0.15), at(1.06, v, -0.15)];
    return dyed(
      limb([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], [thick * 0.6, thick, thick * 0.6], 8),
      DYE.walnut,
    );
  };
  // a sun on it, that goes in and out with the sail
  const rays = 10,
    tall = high - low,
    sun = sheet(
      rays * 6,
      3,
      (u, v) => {
        const a = -u * TAU,
          ray = Math.abs(1 - ((u * rays * 2) % 2)) ** 1.5,
          out = 0.33 * tall * (v < 0.7 ? v * 0.8 : 0.53 + (v - 0.7) * (0.1 + 1.45 * ray));
        return at(0.5 + (out * Math.cos(a)) / foot, 0.52 + (out * Math.sin(a)) / tall, 0.06);
      },
      () => [0.6, 0.075, 0.03],
      { rough: 1.6 },
    );
  return mergeMeshes(emblem ? [cloth, yard(1, 0.17), sun] : [cloth, yard(1, 0.17)]);
}
const MAIN = -1.35,
  FORE = 2.05,
  MIZZEN = -3.75;
const TOPS = { main: 8.9, fore: 7.6 } as const;
function rig(): Mesh {
  const mast = (x: number, foot: number, top: number, thick: number) =>
    dyed(
      limb(
        [
          [x, foot, 0],
          [x, (foot + top) / 2, 0],
          [x, top, 0],
        ],
        [thick, thick * 0.85, thick * 0.45],
        9,
      ),
      DYE.oak,
    );
  // the three-cornered one, from the end of the bowsprit to the foremast
  const jib = sheet(
    8,
    10,
    (u, v) => {
      const tack: Vec3 = [7, 2.9, 0.1],
        clew: Vec3 = [3.7, 2.35, 0.9],
        head: Vec3 = [2.9, 6.5, 0.15],
        foot = tack.map((t, k) => clew[k] + (t - clew[k]) * u) as Vec3,
        full = 0.7 * Math.sin(Math.PI * u) * Math.sin(Math.PI * (0.1 + 0.9 * v));
      return [
        foot[0] + (head[0] - foot[0]) * v,
        foot[1] + (head[1] - foot[1]) * v,
        foot[2] + (head[2] - foot[2]) * v + full,
      ];
    },
    (u, v) => darker(LINEN, 0.7 + 0.25 * v - (u > 0.9 ? 0.15 : 0)),
    { rough: 1.7 },
  );
  return mergeMeshes([
    mast(MAIN, 0, TOPS.main, 0.24),
    mast(FORE, 0, TOPS.fore, 0.21),
    mast(MIZZEN, 1.5, 5.9, 0.16),
    dyed(
      limb(
        [
          [3.6, 1.5, 0],
          [5.4, 2.35, 0],
          [7.2, 3.1, 0],
        ],
        [0.2, 0.17, 0.09],
        8,
      ),
      DYE.oak,
    ),
    sail(MAIN, 4.4, 5.3, 1.75, 5.4, 1.3, true),
    sail(MAIN, 3.1, 4.3, 5.7, 8.3, 0.95),
    sail(FORE, 3.6, 4.4, 1.85, 4.75, 1.15),
    sail(FORE, 2.6, 3.5, 5, 7.1, 0.8),
    sail(MIZZEN, 2, 2.7, 3.1, 5.6, 0.7),
    jib,
  ]);
}
/** A pennant from nought along x, in the wind that is in her sails. */
const pennant = (long: number): Mesh =>
  sheet(
    10,
    2,
    (u, v) => [long * u, (v - 0.5) * 0.85 * (1 - 0.85 * u) + 0.16 * Math.sin(u * 7), 0.2 * Math.sin(u * 6 + 0.6)],
    () => [0.66, 0.05, 0.03],
    { rough: 1.4 },
  );

/** Her windows, and the lantern over her stern: what of them is lit. */
const WINDOWS: readonly number[] = [0.07, 0.2, 0.34, 0.48, 0.62];
const LANTERN: Vec3 = [-5, 4.1, 0.2];
/** Something put on her side and facing the way that does. */
const onSide = (mesh: Mesh, s: number, q: number, out: number): Mesh => {
  const at = side(s, q, out),
    ahead = side(Math.min(1, s + 0.02), q, out),
    way = Math.atan2(ahead[2] - at[2], ahead[0] - at[0]),
    climb = Math.atan2(ahead[1] - at[1], ahead[0] - at[0]);
  return shifted(tipped(tipped(mesh, 2, climb), 1, -way), ...at);
};
const PANE = 0.84;
const frames = (): Mesh =>
  mergeMeshes([
    ...WINDOWS.map((s) =>
      onSide(
        metalled(
          sized(
            lathed(
              [
                [0.44, -0.05],
                [0.44, 0.1],
                [0.36, 0.16],
                [0.29, 0.1],
              ],
              2,
              14,
            ),
            1,
            1.1,
            1,
          ),
          DYE.gold,
          0.8,
        ),
        s,
        PANE,
        0.02,
      ),
    ),
    // the lantern's post, its foot and its cap
    metalled(
      limb(
        [
          [-4.5, 2.7, 0.1],
          [-5, 3.1, 0.2],
          [LANTERN[0], 3.6, 0.2],
        ],
        0.1,
        6,
      ),
      DYE.gold,
      0.8,
    ),
    metalled(
      shifted(
        lathed(
          [
            [0.12, 0],
            [0.4, 0.16],
            [0.4, 0.26],
          ],
          1,
          12,
        ),
        LANTERN[0],
        3.5,
        0.2,
      ),
      DYE.gold,
      0.8,
    ),
    metalled(
      shifted(
        lathed(
          [
            [0.46, 0],
            [0.4, 0.14],
            [0.1, 0.4],
            [0.08, 0.62],
            [0, 0.66],
          ],
          1,
          12,
        ),
        LANTERN[0],
        4.42,
        0.2,
      ),
      DYE.gold,
      0.8,
    ),
  ]);

/** The water her bows throw up: tongues of it in a fan from nought, long ones and short, with drops off the end of each. */
const spray = (): Mesh =>
  each(7, (i) => {
    const a = 0.25 + i * 0.36,
      long = 1.5 + 1.15 * ((i * 0.618 + 0.3) % 1),
      thick = 0.1 + 0.09 * long,
      // up and out, and bending over as it goes
      at = (t: number, z: number): Vec3 => [
        Math.cos(a) * long * t * (0.75 + 0.45 * t),
        long * (Math.sin(a) * t - 0.3 * Math.cos(a) ** 2 * t * t),
        z,
      ],
      drop = (t: number, r: number) => dyed(shifted(ball(r, r, r, 7), ...at(t, 0.4)), FOAM);
    return mergeMeshes([
      dyed(
        limb([at(0, 0), at(0.5, 0.15), at(1, 0.35)], [thick * 0.8, thick, thick * 0.35], 7),
        mixed(FOAM, LIGHT, 0.14 * (i % 3)),
      ),
      drop(1.25, thick * 0.6),
      drop(1.5, thick * 0.4),
      // and the foam that it comes up out of
      dyed(shifted(ball(0.4, 0.3, 0.3, 8), 0.95 * Math.cos(a), 0.3 * Math.sin(a), 0.1), FOAM),
    ]);
  });

/** The light of an oil lamp, that is still yellow where it is bright. */
const AMBER: Dye = [1, 0.47, 0.1];
/** Where the middle of her is, how large she is against how she is made, and how far she goes up and down and tips. */
const SHIP = { x: 0.2, y: -1.75, z: 4.8, size: 0.98, lift: 0.45, tip: 0.13 } as const;

export const draw: Toymaker = (box, last) => {
  const { part, pose, shine, stretch } = box,
    drive = shafts(box, 1.6, 3);
  const behind = part(
      mergeMeshes([
        sky(),
        shifted(cloud(CLOUDS[0]), -6, 0.7, 1.4),
        shifted(cloud(CLOUDS[1]), 6.9, 1.4, 1.7),
        ...STARS.map(([x, y, r], i) =>
          metalled(shifted(tipped(star(r), 2, i), x, y, bowled(Math.hypot(x, y))), DYE.gold, 0.5),
        ),
      ]),
      MATT,
    ),
    orb = part(moon(), PAINT.lamp, 1, true),
    rolls = ROLLS.map((roll) => part(roller(roll), VARNISH)),
    turn = (mesh: Mesh) => tipped(mesh, 1, -TURNED),
    ship = part(
      turn(
        mergeMeshes([
          hull(),
          rig(),
          frames(),
          metalled(
            limb(
              [
                [0, -1.4, 0],
                [0, -5.4, 0],
              ],
              0.3,
              8,
            ),
            DYE.brass,
          ),
        ]),
      ),
      VARNISH,
    ),
    flags = part(turn(pennant(2.3)), MATT, 2),
    glass = part(finished(ball(1, 1, 0.35, 12), 1, 1, 1), PAINT.lamp, WINDOWS.length + 1, true),
    wash = part(spray(), VARNISH),
    // where on her each of what is not one with her is, now that she is turned
    placed = (at: Vec3) => {
      const [c, s] = [Math.cos(TURNED), Math.sin(TURNED)];
      return [at[0] * c - at[2] * s, at[1], at[0] * s + at[2] * c] as const;
    },
    panes = [...WINDOWS.map((s) => placed(side(s, PANE, 0.08))), placed(LANTERN)],
    tops = [placed([MAIN, TOPS.main - 0.3, 0]), placed([FORE, TOPS.fore - 0.3, 0])],
    bows = placed([3.6, -0.9, 0.6]);

  return (toy) => {
    drive(toy);
    // she sails the way the top of her dial goes, and her sea the other
    const way = toy.facing[0] > 0 ? -1 : 1,
      beat = toy.beat(0) * TAU,
      size = SHIP.size,
      tip = way * (0.025 - SHIP.tip * Math.cos(beat)),
      c = Math.cos(tip) * size,
      s = Math.sin(tip) * size,
      x = SHIP.x,
      y = SHIP.y - SHIP.lift * Math.sin(beat),
      z = SHIP.z;
    stretch(behind, 0, 0, 0, 0, -way, 1, 1);
    for (let i = 0; i < ROLLS.length; i++) {
      const { y: at, z: deep, quick, from } = ROLLS[i];
      // where its crests are to go to the left it is put in the other way about, for them to lean that way
      pose(rolls[i], 0, at, deep, (toy.beat(last) * quick + from) * TAU, way > 0 ? Math.PI : 0);
    }
    stretch(ship, x, y, z, tip, way * size, size, size);
    for (let i = 0; i < tops.length; i++) {
      const [u, v, w] = tops[i];
      stretch(
        flags,
        x + way * u * c - v * s,
        y + way * u * s + v * c,
        z + w * size,
        tip + 0.12 * Math.sin(beat * 2 + i),
        way * size * (0.93 + 0.07 * Math.cos(beat * 2 + i)),
        size,
        size,
      );
    }
    for (let i = 0; i < panes.length; i++) {
      const [u, v, w] = panes[i];
      shine(
        glass,
        x + way * u * c - v * s,
        y + way * u * s + v * c,
        z + w * size,
        size * (i < WINDOWS.length ? 0.32 : 0.42),
        AMBER,
        0.05 + 2.1 * toy.lamps,
        tip,
      );
    }
    shine(orb, MOON.x * -way, MOON.y, MOON.z, 1, PALE, 0.3 + 1.5 * toy.lamps);
    const since = share(toy.beat(0)) / 0.5;
    if (since > 0.01 && since < 0.99) {
      const [u, v, w] = bows,
        high = Math.sin(Math.PI * since ** 0.6) ** 0.7;
      stretch(
        wash,
        x + way * u * c - v * s,
        y + way * u * s + v * c - 0.9 * since * since,
        z + w * size,
        0,
        way * 1.1 * high,
        1.1 * high,
        high,
      );
    }
  };
};
