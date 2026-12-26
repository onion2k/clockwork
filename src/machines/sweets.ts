/**
 * A sorter of sweets, in the window of an old sweet shop.
 *
 * The spring's shaft goes up the side of it with a crown of pegs on its head, which takes round the staves of a lantern
 * three times as fast. That is on the end of a second shaft, which lies along the top and has a drum on it with five cups
 * and a blank. The sweets come down a glass to the top of the drum, and it takes them over its front and lets them go at
 * its foot, five to a turn and then none. The last wheel's shaft comes up through the middle of a tub in three parts, and
 * carries the hopper that they drop into and the spout that they go down.
 *
 * What lies level here, the tub and what goes round over it, is made less deep than it is wide and is leant to the front
 * as the boards are, so that it is looked down into: `lean` does that to what stands still and `leant` to what does not.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import {
  BOUNCES,
  colourOf,
  count,
  DEEP,
  DOWN,
  DROPS,
  letAt,
  LIES,
  PARTS,
  PILES,
  ROLLS,
  RUN,
  SETTLES,
  SLIDES,
  SPACES,
  type Sweet,
  type Sweets,
} from '../acts/sweets';
import {
  ball,
  blocked,
  carved,
  darker,
  DYE,
  dyed,
  faded,
  GRAIN,
  lathed,
  limb,
  MATT,
  metalled,
  mixed,
  raked,
  rise,
  sheet,
  shifted,
  sized,
  tipped,
  VARNISH,
  type Dye,
} from '../carve';
import { each } from '../craft';
import type { Finish } from '../finishes';
import { AXLES } from '../level';
import type { Colour, Pool } from '../pool';
import { STAGE } from '../stage';
import { floorAt, RAKE, shaft, type Boards, type Play } from './boards';

const TAU = Math.PI * 2;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

// ---- where it all is ----

/** The middle of the tub, as high as its rim is at the front; how deep it is for each unit it is wide; and how far down it goes for each unit forward. */
const TUB = { x: AXLES.sweets[1][0] * 10, y: 0.4, z: 5.3 },
  SQUASH = 0.54,
  LEAN = 1.29;
/** How large a sweet is, and how far out the side of the tub is, inside and out. */
const SWEET = 1.08,
  INNER = 7.6,
  OUTER = 8.2;
/** How high over the boards the middle of a sweet is that lies on them, since they are aslant. */
const RESTS = SWEET * Math.hypot(1, RAKE);
/** How far round from its top the drum lets go of a sweet, in turns; how far it is from cup to cup; and how far out a sweet in a cup is. */
const LETS = 0.445,
  CUP = DOWN / RUN,
  CUPPED = 2.3;
/** The drum, which lets them go right over the middle of the tub. */
const DRUM = { y: 9.2, z: TUB.z - CUPPED * Math.sin(LETS * TAU), r: CUPPED, wide: 1.75 };
/** The spring's shaft, and the crown on it: how far out its pegs are, and how many; and the lantern, whose staves are as far apart as those. */
const SIDE = AXLES.sweets[0][0] * 10,
  CROWN = { r: 3, pegs: 18, y: DRUM.y - 1.7 },
  LANTERN = { r: CROWN.r / PARTS, staves: CROWN.pegs / PARTS, x: SIDE + CROWN.r };
/** How high the foot of the hopper is over the rim of the tub; and the spout, from where it leaves that to the end of it: how far out, and how high. */
const HOPPER = 4.2,
  SPOUT = { from: 0.7, to: 5.6, high: HOPPER + 0.5, low: 3.1 };
/** How high the spout is, so far along it: it is steeper at the end. */
const spoutAt = (v: number) => SPOUT.high + (SPOUT.low - SPOUT.high) * (0.65 * v + 0.35 * v * v);

/** How far off the back of the well each shaft stands. */
export const stands = [DRUM.z, TUB.z] as const;
export const rods = (): readonly [Mesh, Mesh] => [
  shaft(CROWN.y + 0.4, DYE.red, 0.8),
  shaft(TUB.y + HOPPER - 0.2, DYE.blue, 0.62),
];

/** Something made about the tub's shaft, level and as deep as it is wide, put where it goes. */
const lean = (mesh: Mesh): Mesh => shifted(raked(sized(mesh, 1, 1, SQUASH), LEAN), TUB.x, TUB.y, TUB.z);
/** The same for the last of a pool, once it has been turned. */
function leant({ matrices: m, count: n }: Pool) {
  for (let o = (n - 1) * 16, i = 0; i < 3; i++, o += 4) {
    const z = m[o + 2] * SQUASH;
    m[o + 1] -= LEAN * z;
    m[o + 2] = z;
  }
}
/** A place so far round from the front, so far out and so high, about the tub's shaft. */
const about = (a: number, r: number, h: number): Vec3 => [r * Math.sin(a), h, r * Math.cos(a)];

// ---- the sweets ----

/** What colour each part is, the first two of the three to the front and the left: they are told apart by how light they are as well. */
const COLOURS: readonly [Dye, Dye, Dye] = [
  [0.86, 0.3, 0.42],
  [1, 0.75, 0.12],
  [0.1, 0.42, 0.16],
];
/** A ball of four wide leaves with a narrow one between each and the next, that go round so far as they go up. */
const leaved = (share: number, twist: number, wide: Dye, narrow: Dye): Mesh =>
  each(8, (i) =>
    sheet(
      i % 2 ? 1 : 2,
      6,
      (u, v) => {
        const a = ((Math.floor(i / 2) + (i % 2 ? share + (1 - share) * u : share * u)) / 4 + twist * v) * TAU,
          b = (v - 0.5) * Math.PI;
        return about(a, SWEET * Math.cos(b), SWEET * Math.sin(b));
      },
      () => (i % 2 ? narrow : wide),
    ),
  );
/** One of each colour: a bonbon with a ripple in it, a lemon drop, and a striped mint. */
const SORTS: readonly (() => Mesh)[] = [
  () => leaved(0.66, 0.3, COLOURS[0], [0.66, 0.1, 0.24]),
  () =>
    dyed(
      lathed([[0, -1.26], [0.26, -1.18], [0.78, -0.78], [1.06, -0.26], [1.06, 0.26], [0.78, 0.78], [0.26, 1.18], [0, 1.26]], 2, 12), // prettier-ignore
      COLOURS[1],
    ),
  () => leaved(0.74, 0, COLOURS[2], [0.62, 0.72, 0.5]),
];

/** Where a sweet of a pile is: how far round from the middle of its part, how far out, and how high over the rim at the front. */
interface Rest {
  readonly a: number;
  readonly r: number;
  readonly h: number;
}
/** The top one of each pile lies over the two rows under it; then it is at the rim; then further in; and then it is through the floor. */
const RESTING: readonly (readonly Rest[])[] = Array.from({ length: PILES }, (_, pile) => {
  const over = pile - (PILES - 1) / 2,
    // there is less room the further in it is, and so each other one is nearer the middle
    r = pile % 2 ? 2.85 : 4.4;
  return [
    { a: 0.36 * over, r, h: -2.6 },
    { a: 0.36 * over, r, h: 0 },
    { a: 0.41 * over, r: 6.45, h: 0.02 },
    { a: 0.37 * over, r: 5.55, h: 1.72 },
  ];
});
/** Where one is that has just come down, wherever that was on the rest. */
const LANDS = { r: 5.7, h: 1.9 };

// ---- the tub ----

/** How high the rim is over what it is at the front, so far round from there; and how high its foot is, where the boards are. */
const rim = (a: number) => 2.9 * ((1 - Math.cos(a)) / 2) ** 1.4;
const foot = (a: number) => {
  const q = OUTER * SQUASH * Math.cos(a);
  return floorAt(TUB.z + q) - TUB.y + LEAN * q;
};
/** How far round from the front the middle of a part is, and how far the spout is. */
const middleOf = (part: number) => ((part - 1) / PARTS) * TAU;
const facing = (blue: number) => TAU * (blue - 0.5);
/** The walls between the parts, how thick they are, and how high one is so far out: it goes from the post in the middle to the rim. */
const WALLS = [0, 1, 2].map((i) => facing(i / PARTS)),
  THICK = 0.26;
const wallAt = (a: number, r: number) => 1.3 + (rim(a) - 0.95) * ((r - 1) / (INNER - 1)) ** 1.5;

/** How much of the outside of the tub is made, to each side of the front; and how wide the band is that is painted in the colour of a part. */
const SEEN = 1.75,
  BAND = 1.15,
  FLOOR = -1.05;

function tub(): Mesh {
  /** A round bar that goes about the tub, or as much of it as is seen. */
  const hoop = (r: number, thick: number, up: (a: number) => number, half = SEEN, n = 6) =>
    metalled(
      limb(
        Array.from({ length: n + 1 }, (_, i) => {
          const a = half * ((2 * i) / n - 1);
          return about(a, r, up(a));
        }),
        thick,
        5,
      ),
      DYE.brass,
      0.85,
    );
  const third = TAU / PARTS;
  /** The outside of a part, its inside, which is seen at the back over the sweets, and its floor. */
  const part = (dye: Dye, mid: number) => {
    const [from, to] = [Math.max(-SEEN, mid - third / 2), Math.min(SEEN, mid + third / 2)];
    return mergeMeshes([
      sheet(
        12,
        2,
        (u, v) => {
          const a = from + (to - from) * u;
          return about(a, OUTER + 0.12 * Math.sin(v * Math.PI), rim(a) - BAND * (1 - v));
        },
        () => dye,
      ),
      sheet(
        12,
        1,
        (u, v) => {
          const a = mid + third * (0.5 - u);
          return about(a, INNER, FLOOR + (rim(a) - FLOOR) * v);
        },
        () => mixed(dye, DYE.walnut, 0.25),
      ),
      sheet(
        10,
        2,
        (u, v) => about(mid + third * (u - 0.5), INNER - (INNER - 1) * v, FLOOR),
        (_, v) => darker(dye, 0.3 - 0.15 * v),
      ),
    ]);
  };
  const wall = (a: number) =>
    tipped(
      sheet(
        10,
        4,
        (u, v) => {
          // up the one side of it, over, and down the other
          const r = 1 + (INNER - 1) * v,
            across = clamp(2.5 * Math.abs(u - 0.5)) * Math.sign(0.5 - u),
            up = clamp(5 * (0.5 - Math.abs(u - 0.5)));
          return [THICK * across, FLOOR + (wallAt(a, r) - FLOOR) * up, r];
        },
        () => DYE.cream,
      ),
      1,
      a,
    );
  return lean(
    mergeMeshes([
      // staves from the boards up to the band
      sheet(
        40,
        1,
        (u, v) => {
          const a = SEEN * (2 * u - 1);
          return about(a, OUTER - 0.5 + 0.5 * v, foot(a) + (rim(a) - BAND - foot(a)) * v);
        },
        (u, v) => darker(DYE.walnut, (0.75 + 0.5 * v) * (Math.floor(u * 20) % 2 ? 1.25 : 0.95)),
      ),
      ...COLOURS.map((dye, i) => part(dye, middleOf(i))),
      ...WALLS.map(wall),
      hoop(OUTER, 0.2, (a) => rim(a) - BAND),
      hoop(OUTER - 0.35, 0.24, (a) => foot(a) + 0.25),
      hoop(OUTER - 0.2, 0.3, rim, Math.PI, 14),
      // the post in the middle, which the shaft comes up through
      dyed(
        lathed([[1.4, FLOOR], [1.4, 0.9], [1.65, 1.1], [1.65, 1.4], [1.35, 1.6], [0.8, 1.6]], 1, 18), // prettier-ignore
        DYE.walnut,
      ),
      metalled(lathed([[1.4, 1.55], [1.3, 1.9], [0.8, 2]], 1, 18), DYE.brass, 0.8), // prettier-ignore
    ]),
  );
}

// ---- the hopper and the spout ----

/** How far out the gutter of the spout is, and how far over the foot of it the middle of that. */
const GUTTER = 1.35,
  WALLED = Math.PI * 1.1;
/** The two of them about their shaft, with the spout to the front, before they are leant. */
function spout(): Mesh {
  const pale = mixed(DYE.blue, DYE.ivory, 0.35),
    at = (r: number, a: number, v: number): Vec3 => [
      r * Math.sin(a),
      spoutAt(v) + 1.15 - r * Math.cos(a),
      SPOUT.from + (SPOUT.to - SPOUT.from) * v,
    ];
  const gutter = (r: number, way: 1 | -1, dye: Dye) =>
    sheet(
      8,
      6,
      // it begins inside the wall of the hopper
      (u, v) => at(r, way * (u - 0.5) * WALLED, 0.18 + 0.82 * v),
      () => dye,
    );
  const ring = (r: number, h: number, thick: number) =>
    metalled(lathed([[r, h - thick], [r + thick, h], [r, h + thick]], 1, 18), DYE.brass, 0.8); // prettier-ignore
  return mergeMeshes([
    gutter(GUTTER, 1, DYE.blue),
    gutter(GUTTER - 0.15, -1, mixed(DYE.blue, DYE.ivory, 0.12)),
    ...[-0.5, 0.5].map((side) =>
      dyed(
        limb(
          [0.3, 0.65, 1].map((v) => at(GUTTER - 0.07, side * WALLED, v)),
          0.17,
          6,
        ),
        pale,
      ),
    ),
    // brass round the end of it
    metalled(
      limb(
        [-0.5, -0.25, 0, 0.25, 0.5].map((side) => at(GUTTER, side * WALLED * 1.03, 1)),
        0.2,
        6,
      ),
      DYE.brass,
      0.8,
    ),
    dyed(
      lathed(
        [
          [0.95, HOPPER - 0.4],
          [1.1, HOPPER],
          [1.9, HOPPER + 1.3],
          [2.1, HOPPER + 1.9],
          [2.05, HOPPER + 2],
          [1.9, HOPPER + 1.9],
          [1.6, HOPPER + 1.2],
          [0, HOPPER + 0.8],
        ],
        1,
        18,
      ),
      DYE.blue,
    ),
    ring(2.05, HOPPER + 1.9, 0.2),
    ring(1.12, HOPPER - 0.3, 0.2),
  ]);
}

// ---- what lets the sweets down ----

/** A round bar along x, cut in a twist as the shafts are. */
function twisted(from: number, to: number, r: number, dye: Dye): Mesh {
  const long = to - from,
    ridge = (u: number, v: number) => 0.5 + 0.5 * Math.cos(TAU * 3 * (u + 0.05 * v * long));
  return sheet(
    14,
    Math.max(2, Math.round(long)),
    (u, v) => {
      const at = r * (1 - 0.16 * (1 - ridge(u, v)));
      return [from + v * long, at * Math.cos(TAU * u), at * Math.sin(TAU * u)];
    },
    (u, v) => darker(dye, 0.35 + 0.75 * ridge(u, v)),
  );
}
/** How far out the drum is, so many turns round from its top as it is when a run begins: five cups that a sweet lies in, and a blank. */
const BLANK = 1.8;
function drumAt(turn: number): number {
  let out = BLANK;
  for (let k = 0; k < RUN; k++) {
    const a = (turn - LETS + k * CUP) * TAU,
      side = DRUM.r * Math.sin(a),
      room = (SWEET * 1.04) ** 2 - side * side;
    if (Math.cos(a) > 0 && room > 0) out = Math.min(out, DRUM.r * Math.cos(a) - Math.sqrt(room));
  }
  return out;
}
/** A star of five points, standing on nought. */
const star = (r: number): Mesh =>
  carved(
    Array.from({ length: 10 }, (_, i): Vec2 => {
      const a = Math.PI / 2 + (i / 10) * TAU,
        far = i % 2 ? r * 0.45 : r;
      return [far * Math.cos(a), far * Math.sin(a)];
    }),
    0,
    0.14,
    { edge: 0.08, swell: 0.1, steps: 1 },
  );
/** The second shaft about its own middle, with the lantern on the one end of it and the drum on the other. */
function driven(): Mesh {
  const { wide } = DRUM,
    ends = [LANTERN.x - 0.85, LANTERN.x + 0.85],
    around = 50;
  return mergeMeshes([
    twisted(ends[1], -wide, 0.62, DYE.red),
    twisted(wide, 2.9, 0.62, DYE.red),
    ...ends.map(
      (x) =>
      dyed(shifted(lathed([[0, -0.2], [1.35, -0.2], [1.45, -0.1], [1.45, 0.1], [1.35, 0.2], [0, 0.2]], 0, 20), x, 0), DYE.red), // prettier-ignore
    ),
    ...Array.from({ length: LANTERN.staves }, (_, i) => {
      const [x, y, z] = about((i / LANTERN.staves) * TAU, LANTERN.r, 0);
      return dyed(shifted(lathed([[0.24, ends[0]], [0.24, ends[1]]], 0, 8), y, z, x), DYE.pine); // prettier-ignore
    }),
    sheet(
      around,
      2,
      (u, v) => {
        const r = drumAt(u);
        return [wide * (2 * v - 1), r * Math.cos(u * TAU), r * Math.sin(u * TAU)];
      },
      (u) => darker(DYE.red, 0.4 + 0.65 * rise(1.1, BLANK, drumAt(u))),
    ),
    // a gold star on the blank of it, or nobody would see it go round
    tipped(
      shifted(metalled(star(0.95), DYE.gold, 0.8), 0, 0, BLANK - 0.06),
      0,
      (LETS + (1 - (RUN - 1) * CUP) / 2 - 0.25) * TAU,
    ),
    ...[-1, 1].flatMap((s) => [
      sheet(
        around,
        1,
        (u, v) => {
          const r = drumAt(s * u) * v,
            a = s * u * TAU;
          return [s * wide, r * Math.cos(a), r * Math.sin(a)];
        },
        () => darker(DYE.red, 0.8),
      ),
      metalled(shifted(lathed([[1.7, -0.16], [2, -0.12], [2, 0.12], [1.7, 0.16]], 0, 24), s * wide, 0), DYE.brass, 0.8), // prettier-ignore
    ]),
  ]);
}
/** The crown: pegs stood up round the edge of a wheel, about the spring's shaft. */
const crown = (): Mesh =>
  mergeMeshes([
    dyed(
      lathed(
        [
          [0.7, -1],
          [1.5, -0.9],
          [1.7, -0.6],
          [CROWN.r - 0.7, -0.55],
          [CROWN.r + 0.4, -0.75],
          [CROWN.r + 0.55, -0.5],
          [CROWN.r + 0.55, -0.1],
          [CROWN.r + 0.4, 0.05],
          [1.4, 0.1],
          [1.2, 0.7],
          [0, 0.8],
        ],
        1,
        26,
      ),
      DYE.red,
    ),
    ...Array.from({ length: CROWN.pegs }, (_, i) =>
      dyed(
        shifted(lathed([[0.25, 0], [0.25, 0.8], [0.14, 1], [0, 1]], 1, 7), ...about((i / CROWN.pegs) * TAU, CROWN.r, 0)), // prettier-ignore
        DYE.pine,
      ),
    ),
    metalled(shifted(ball(0.7, 0.8, 0.7, 12), 0, 1.3), DYE.brass, 0.8),
  ]);

// ---- the glass ----

/** How high the way that the sweets come by is over the top of the drum, so far along: down the glass, which is a little aslant, and off the end of it; and how far it is before the drum. The far end of the glass comes forward, or it would be half in the shadow of the window. */
const GLASS = { from: 2.5, to: 21.5, r: 1.32, up: 0.92, slope: 0.032, fore: 0.12 };
const foreAt = (x: number) => GLASS.fore * Math.max(0, x - GLASS.from);
const wayAt = (x: number) =>
  GLASS.up * (1 - clamp(1 - x / GLASS.from) ** 2) + GLASS.slope * Math.max(0, x - GLASS.from);
/** The same in places as far apart as each other, by how far it is to go. */
const STEP = 0.25;
const WAY: readonly Vec2[] = (() => {
  const out: Vec2[] = [],
    fine = 0.02;
  for (let x = 0, far = 0; x < GLASS.to; x += fine) {
    if (far >= STEP * out.length) out.push([x, wayAt(x)]);
    far += Math.hypot(fine, wayAt(x + fine) - wayAt(x), foreAt(x + fine) - foreAt(x));
  }
  return out;
})();
/** How many sweets there are in the glass and the drum, as far as is seen; and how far up the glass, in sweets, the next one waits while the blank of the drum goes by. */
const QUEUE = 15,
  WAITS = 0.32;

/** Glass throws no shadow on what is in it, and nor do the sweets in it on each other: they would look to have holes in them. */
const CLEAR: Finish = { ...VARNISH, solid: false };
/** The glass is not seen through, since nothing here can be: it is the back of a tube, its two edges, and the light along the front of it. */
function glass(): Mesh {
  const { from, to, r } = GLASS,
    y = (x: number) => DRUM.y + DRUM.r + wayAt(x),
    dark: Dye = [0.035, 0.06, 0.06],
    pale: Dye = [0.42, 0.55, 0.52],
    // where the edges are to an eye that is a little under it
    edge = Math.atan2(1, 0.31);
  /** A strip along it, from one angle to another round from the front. */
  const strip = (a: number, b: number, x0: number, x1: number, n: number, dye: (v: number) => Dye, glow = 0) =>
    sheet(
      3,
      n,
      (u, v) => {
        const x = x0 + (x1 - x0) * u,
          t = a + (b - a) * v;
        return [x, y(x) + r * Math.sin(t), DRUM.z + foreAt(x) + r * Math.cos(t)];
      },
      (_, v) => dye(v),
      { glow },
    );
  return mergeMeshes([
    strip(edge + Math.PI, edge, from, to, 10, (v) => mixed(dark, pale, Math.abs(2 * v - 1) ** 4)),
    ...[edge, edge + Math.PI].map((a, i) =>
      dyed(
        limb(
          [from, to].map((x): Vec3 => [x, y(x) + r * Math.sin(a), DRUM.z + foreAt(x) + r * Math.cos(a)]),
          0.08,
          5,
        ),
        i ? [0.43, 0.54, 0.52] : [0.62, 0.78, 0.75],
        { glow: 0.12 },
      ),
    ),
    ...[3.2, 9.1, 15.6].map((x) => strip(0.22, 0.33, x, x + 4.6, 1, () => DYE.ivory, 0.3)),
    ...HOLDERS.map((x) =>
      metalled(
        shifted(lathed([[r, -0.35], [r + 0.2, -0.25], [r + 0.2, 0.25], [r, 0.35]], 0, 20), x, y(x), DRUM.z + foreAt(x)), // prettier-ignore
        DYE.brass,
        0.8,
      ),
    ),
  ]);
}
/** The brass rings on it: one at the end of it, and the others where it is held up. */
const HOLDERS = [GLASS.from, 8.6, 15];

// ---- the shop ----

const WIDE = STAGE.w / 2 + 0.4,
  STRIPES = 27,
  /** How high the counter is and the shelf over it, and how far to the side of the middle each of the three jars on one is. */
  COUNTER = 5.75,
  SHELF = 10.7,
  JARS = [11.6, 15.3, 19];
/** The two lamps that hang from the beam, and are lit when all of it is right: how far to each side, and the middle of the glass of one. */
const LAMP = { x: 8.1, y: 6.7, z: 3, r: 1.15 },
  LIT: Colour = [1, 0.74, 0.4];
const OPAL: Finish = { ...VARNISH, surface: { ...VARNISH.surface, glow: 1.3 }, solid: false };

/** A jar of something, with a lid. It is kept dark, or it would be taken for what is looked at. */
const jar = (x: number, y: number, dye: Dye, k = 1): Mesh =>
  shifted(
    sized(
      mergeMeshes([
        faded(
          dyed(lathed([[0, 0], [1.2, 0], [1.4, 0.2], [1.45, 2.3], [1.2, 2.75], [0.9, 2.95]], 1, 10), dye), // prettier-ignore
          1,
          1.9,
          2.3,
          dye,
          [0.03, 0.046, 0.044],
        ),
        metalled(
          lathed([[0.95, 2.9], [1.1, 3], [1.1, 3.25], [0.3, 3.5], [0.3, 3.8], [0, 3.95]], 1, 10), // prettier-ignore
          darker(DYE.brass, 0.6),
        ),
      ]),
      k,
    ),
    x,
    y,
    1.2,
  );

function shop({ set }: Boards) {
  const papered = each(STRIPES, (i) =>
      sheet(
        1,
        6,
        (u, v) => [WIDE * ((2 * (i + u)) / STRIPES - 1), 0.4 + 18.6 * v, 0.1],
        () => (i % 2 ? [0.075, 0.12, 0.1] : [0.03, 0.065, 0.06]),
      ),
    ),
    dull: readonly Dye[] = [
      darker(COLOURS[0], 0.2),
      darker(COLOURS[1], 0.17),
      darker(COLOURS[2], 0.25),
      [0.1, 0.05, 0.02],
      [0.14, 0.12, 0.085],
    ],
    drawer = (x: number, y: number) => shifted(blocked(3.6, 2.2, 1.5, 0.35, 0.14), x, y),
    post = (x: number) =>
      shifted(
        lathed([[1.05, 0], [1.05, 0.6], [0.7, 0.9], [0.62, 1.4], [0.85, 3.4], [0.55, 7], [0.5, 9.4], [0.85, 9.8], [0.85, 10.2], [0.6, 10.5], [0.6, 11]], 1, 10), // prettier-ignore
        x,
        floorAt(3),
        2.4,
      );
  set(MATT, faded(papered, 1, 1, 17, [0.05, 0.09, 0.08], [0.012, 0.026, 0.028], 0.72));
  set(
    GRAIN,
    ...[-1, 1].flatMap((s) => [
      dyed(shifted(blocked(12.4, 8, 0, 1.6, 0.15), s * 15.6, COUNTER - 4.35), darker(DYE.walnut, 0.5)),
      dyed(shifted(blocked(13, 0.7, 0, 2.2, 0.2), s * 15.6, COUNTER - 0.35), darker(DYE.walnut, 0.8)),
      dyed(shifted(blocked(13, 0.5, 0, 1.9, 0.15), s * 15.6, SHELF - 0.25), darker(DYE.walnut, 0.8)),
      ...[0, 1, 2, 3, 4, 5].map((i) =>
        dyed(drawer(s * (11.6 + 4 * (i % 3)), COUNTER - (i < 3 ? 2.05 : 4.65)), darker(DYE.oak, 0.28)),
      ),
      dyed(post(s * 10.4), darker(DYE.oak, 0.6)),
    ]),
    // the beam that the machine hangs from
    dyed(shifted(blocked(33, 1.2, 1.7, 1.3, 0.2), 5, DRUM.y), darker(DYE.oak, 0.6)),
  );
  /** What a shaft turns in: a collar about x or about y, and an arm to that from the beam or the wall. */
  const collar = (axis: 0 | 1, x: number, y: number, r: number, from: number) =>
    mergeMeshes([
      metalled(shifted(lathed([[r, -0.45], [r + 0.4, -0.36], [r + 0.4, 0.36], [r, 0.45]], axis, 16), x, y, DRUM.z), DYE.brass, 0.85), // prettier-ignore
      dyed(limb([[x, y - 0.5, from], [x, y, DRUM.z - r - 0.1]], 0.4, 6), DYE.iron), // prettier-ignore
    ]);
  set(
    VARNISH,
    collar(0, -8.8, DRUM.y, 0.6, 2.8),
    collar(0, 2.75, DRUM.y, 0.6, 2.8),
    collar(1, SIDE, 4.6, 0.78, 0.4),
    ...HOLDERS.slice(1).map(
      (x) =>
      dyed(limb([[x, DRUM.y + 0.4, 2.6], [x, DRUM.y + 2.2, DRUM.z - 0.6]], 0.32, 6), DYE.iron), // prettier-ignore
    ),
    ...[-1, 1].flatMap((s) => [
      // what a lamp hangs by: a stalk, and a cap over the glass
      metalled(
        shifted(lathed([[1.02, 0.4], [1.18, 0.5], [1.1, 0.75], [0.7, 1.15], [0.3, 1.35], [0.17, 1.5], [0.17, 2.4]], 1, 16), s * LAMP.x, LAMP.y, LAMP.z), // prettier-ignore
        DYE.brass,
        0.85,
      ),
      ...JARS.map((x, i) => jar(s * x, SHELF, dull[(i * 2 + (s > 0 ? 3 : 0)) % 5], 0.95)),
      ...[0, 1, 2, 3, 4, 5].map(
        (i) =>
        metalled(shifted(lathed([[0.28, 0], [0.22, 0.2], [0, 0.3]], 2, 7), s * (11.6 + 4 * (i % 3)), COUNTER - (i < 3 ? 2.05 : 4.65), 2), darker(DYE.brass, 0.7)), // prettier-ignore
      ),
    ]),
    // there are none on the counter where the crown goes round
    ...JARS.map((x, i) => jar(x, COUNTER, dull[(i * 3 + 1) % 5], 1.05)),
  );
}

// ---- how it goes ----

/** Where those lie that came down on a wall, to the right of the tub and as far to the left: how far to the side, and how far off the back. */
const SPILT: readonly Vec2[] = [
    [11.3, 8.4],
    [16.1, 8.5],
    [13.7, 8.6],
    [12.5, 6.4],
    [14.9, 6.5],
    [17.3, 6.3],
    [18.5, 8.4],
  ],
  /** Where the boards end, and where one is that has gone off the end of them. */
  BRINK = 9.6,
  GONE = 10.5;

export function play(boards: Boards): Play {
  const { set, actor, pose, shine } = boards;
  shop(boards);
  set(VARNISH, tub());
  set(CLEAR, glass());
  const lamps = actor(dyed(ball(LAMP.r, LAMP.r, LAMP.r, 12), DYE.ivory, { glow: 1 }), OPAL, 2, true),
    crowns = actor(crown(), VARNISH),
    drum = actor(driven(), VARNISH),
    spouts = actor(spout(), VARNISH),
    sweets = SORTS.map((make) => actor(make(), VARNISH, 90)),
    // those that are in the glass
    waiting = SORTS.map((make) => actor(make(), CLEAR, QUEUE));

  /** A sweet that is told by how far round from the front it is, how far out and how high, over the tub. */
  const over = (colour: number, a: number, r: number, h: number, spin: number) => {
    const q = SQUASH * r * Math.cos(a);
    pose(sweets[colour], TUB.x + r * Math.sin(a), TUB.y + h - LEAN * q, TUB.z + q, spin, a, 0.4 * spin);
  };

  /** Those that are on their way to the drum, and in it. */
  function queue(beats: number) {
    const runs = beats * PARTS + LETS,
      run = Math.floor(runs + WAITS * CUP),
      // how many have come to the top of the drum: as many as there are cups, and then none while the blank goes by
      come = (run + 1) * RUN - WAITS + Math.min(0, (runs - run) / CUP + WAITS - RUN),
      first = count(beats);
    for (let id = first; id < first + QUEUE; id++) {
      const round = (runs - letAt(id) * PARTS) * TAU;
      if (round > 0) {
        pose(
          sweets[colourOf(id)],
          0,
          DRUM.y + DRUM.r * Math.cos(round),
          DRUM.z + DRUM.r * Math.sin(round),
          round,
          0,
          id,
        );
        continue;
      }
      const far = Math.max(0, id - come) * 2 * SWEET,
        i = Math.floor(far / STEP);
      // the rest of them are out at the side of the window
      if (i + 1 >= WAY.length) break;
      const t = far / STEP - i,
        x = WAY[i][0] + (WAY[i + 1][0] - WAY[i][0]) * t,
        y = WAY[i][1] + (WAY[i + 1][1] - WAY[i][1]) * t;
      pose(waiting[colourOf(id)], x, DRUM.y + DRUM.r + y, DRUM.z + foreAt(x), 0, 0, id - far / SWEET);
    }
  }

  /** What is in a part of the tub: in each pile the top one has come from where it fell, and each under it from the place of the one over that. */
  function heap({ parts, tops }: Sweets, part: number) {
    for (let pile = 0; pile < PILES; pile++) {
      const { ago, from } = tops[part][pile],
        t = rise(0, SETTLES, ago),
        mid = middleOf(part);
      // the lowest is through the floor once they are still
      for (let i = t < 1 ? 0 : 1; i < DEEP; i++) {
        const to = RESTING[pile][i],
          top = i === DEEP - 1,
          was = RESTING[pile][top ? i : i + 1],
          round = (facing(from) - mid) / TAU,
          a = top ? TAU * (round - Math.round(round)) : was.a,
          r = top ? LANDS.r : was.r,
          h = top ? LANDS.h : was.h;
        over(
          parts[part][pile * DEEP + i],
          mid + a + (to.a - a) * t,
          r + (to.r - r) * t,
          h + (to.h - h) * t,
          pile + 1.3 * (i + 1 - t),
        );
      }
    }
  }

  /** One that has been let go: into the hopper, down the spout with it as that goes round, and off the end. */
  function falls({ id, colour, part, age, from }: Sweet, blue: number) {
    const t = age / SLIDES,
      end = spoutAt(1) + SWEET;
    if (t < 1) {
      const top = DRUM.y + DRUM.r * Math.cos(LETS * TAU) - TUB.y,
        v = clamp((t - 0.35) / 0.65) ** 1.3,
        drop = Math.min(1, t / 0.35) ** 2;
      over(
        colour,
        facing(blue),
        drop * SPOUT.from + (SPOUT.to - SPOUT.from) * v,
        top + (spoutAt(v) + SWEET - top) * drop,
        id + 6 * t,
      );
      return;
    }
    const u = (age - SLIDES) / DROPS,
      a = facing(from),
      lands = part < 0 ? wallAt(a, LANDS.r) + SWEET : LANDS.h;
    over(colour, a, SPOUT.to + (LANDS.r - SPOUT.to) * u, end + (lands - end) * u * u, id + 6 + 4 * u);
  }

  /** One that came down on a wall: off that and over the side, a hop on the boards, and it lies there until it rolls off the edge of them. */
  function spilt({ id, colour, from, age, nth }: Sweet) {
    const wall = Math.round(from * PARTS) % PARTS,
      way = wall === 1 || (!wall && nth % 2) ? -1 : 1,
      lies = SPILT[nth % SPACES],
      z1 = lies[1],
      a = facing(from),
      q = SQUASH * LANDS.r * Math.cos(a),
      // where it is as it hits the wall, and where it will lie
      x0 = LANDS.r * Math.sin(a),
      y0 = TUB.y + wallAt(a, LANDS.r) + SWEET - LEAN * q,
      z0 = TUB.z + q,
      x1 = way * lies[0],
      since = age - SLIDES - DROPS,
      t = Math.min(1, since / BOUNCES),
      off = clamp((since - BOUNCES - LIES) / ROLLS),
      first = t < 0.6,
      u = first ? t / 0.6 : (t - 0.6) / 0.4,
      along = first ? 0.8 * u : 0.8 + 0.2 * u,
      z = z0 + (z1 - z0) * along + (GONE - z1) * off * off,
      boards = floorAt(Math.min(z, BRINK)) + RESTS,
      y = first
        ? y0 + (boards - y0) * u * u + 5 * u * (1 - u)
        : boards + 4 * u * (1 - u) - 9 * clamp((z - BRINK) / (GONE - BRINK));
    pose(sweets[colour], TUB.x + x0 + (x1 - x0) * along, y, z, 7 * off + 5 * t, 0, id - 5 * way * along);
  }

  return ({ a, act }, light, red, blue) => {
    const now = act as Sweets;
    shine(lamps, -LAMP.x, LAMP.y, LAMP.z, 1, LIT, 0.22 + 1.1 * light);
    shine(lamps, LAMP.x, LAMP.y, LAMP.z, 1, LIT, 0.22 + 1.1 * light);
    pose(crowns, SIDE, CROWN.y, DRUM.z, 0, TAU * red);
    pose(drum, 0, DRUM.y, DRUM.z, TAU * PARTS * red, 0);
    pose(spouts, TUB.x, TUB.y, TUB.z, 0, facing(blue));
    leant(spouts);
    queue(a);
    for (let part = 0; part < PARTS; part++) heap(now, part);
    for (const s of now.falling)
      if (s.live) {
        if (s.age < SLIDES + DROPS) falls(s, now.blue);
        else spilt(s);
      }
  };
}
