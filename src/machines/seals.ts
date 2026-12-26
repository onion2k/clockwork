/**
 * Two seals and a ball, in the ring of a small circus at night. Each seal sits on a tub, each tub is on the head of a
 * rod, the spring's red and the last wheel's blue, and slides up out of a plinth on the boards as the rod is lifted.
 * It is the lift that tosses the ball: the seal only holds its nose to it.
 *
 * A ball that is missed goes on past the second seal, bounces once on the boards and is out at the side, and another is
 * let fall to the first.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, SURFACE_VERTEX, type Mesh } from 'artshape-render/mesh/types';
import type { Seals } from '../acts/seals';
import {
  ball,
  carved,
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
import { each, mirrored, PAINT, WARM } from '../craft';
import { finished } from '../finishes';
import { AXLES } from '../level';
import type { Colour } from '../pool';
import { STAGE } from '../stage';
import { floorAt, FOOT, RAKE, ROD, THROW, type Boards, type Play } from './boards';

const TAU = Math.PI * 2;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

// ---- where it all is ----

/** How far off the back of the well the seals are and the ball between them; how deep a tub is for each unit it is wide. */
const DEPTH = 5.8,
  SQUASH = 0.65;
/** The foot of a tub at its lowest, how tall one is, and how high the plinth is that it slides in, which it then stands a little way down into. */
const REST = -3.85,
  TUB = 2.35,
  RIM = -3.5;
/** The tip of a seal's nose from the middle of the top of its tub as it meets the ball, and which way it points then. */
const NOSE = { x: 3.5, y: 7.5 },
  AIM = 0.87;
/** How large the ball is, how high it is tossed, and how far to the front one that is missed comes down, clear of the tubs. */
const BALL = 1.5,
  TOSS = 3,
  MISSED = 9.5;
/** How much further one that is missed goes than it is told: as fast as it came, so that it is out at the side by the next. */
const ON = 3.6;
const SIDE = AXLES.seals[1][0] * 10,
  TOP = REST + TUB,
  /** Where the middle of the ball is as it is met. */
  MEET = SIDE - NOSE.x - BALL * Math.cos(AIM),
  HIGH = TOP + THROW + NOSE.y + BALL * Math.sin(AIM);

// ---- ways of making it ----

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
/** Turned on a lathe and stood up, and as much less deep than it is wide as a tub is. */
const stood = (profile: Vec2[], around = 28): Mesh => sized(lathed(profile, 1, around), 1, 1, SQUASH);
/** A star of five points, standing on nought. */
const star = (r: number, tall: number): Mesh =>
  carved(
    Array.from({ length: 10 }, (_, i): Vec2 => {
      const a = Math.PI / 2 + (i / 10) * TAU,
        far = i % 2 ? r * 0.45 : r;
      return [far * Math.cos(a), far * Math.sin(a)];
    }),
    0,
    tall,
    { edge: 0.12, swell: 0.16, steps: 1 },
  );

// ---- the tubs ----

const FOOTED = 3.4,
  HEADED = 3;
/** How far out the side of a tub is, so far up it. */
const side = (y: number) => FOOTED + (HEADED - FOOTED) * (y / TUB);
/** A tub with a zigzag round it, standing on nought. */
function tub(coat: Dye): Mesh {
  const points = 14,
    [low, high] = [0.5, 1.8];
  const on = (a: number, y: number): Vec3 => [side(y) * Math.sin(a), y, side(y) * SQUASH * Math.cos(a)];
  const tooth = (from: number, to: number, a: number, b: number, foot: number, tip: number, dye: Dye) =>
    sheet(
      2,
      2,
      (u, v) => {
        const [l, r] = [from + (a - from) * v, to + (b - to) * v];
        return on(l + (r - l) * u, foot + (tip - foot) * v);
      },
      () => dye,
      { rough: 1.5 },
    );
  const step = TAU / points;
  return mergeMeshes([
    // the drum of it, and its underside, which is seen when it is up
    dyed(
      stood([
        [0, 0],
        [FOOTED - 0.3, 0],
        [side(0) - 0.02, 0.1],
        [side(low), low],
      ]),
      darker(coat, 0.7),
    ),
    ...Array.from({ length: points }, (_, i) => {
      const a = i * step;
      return mergeMeshes([
        tooth(a, a + step, a + step / 2, a + step / 2 + 1e-3, low, high, DYE.cream),
        tooth(a - 1e-3, a, a - step / 2, a + step / 2, low, high, coat),
      ]);
    }),
    dyed(
      stood([
        [side(high), high],
        [side(high) + 0.05, high + 0.05],
        [HEADED - 0.05, TUB - 0.25],
      ]),
      coat,
    ),
    // a hoop of brass at its foot and at its head, and the cushion
    metalled(
      stood([
        [side(0.1), 0.05],
        [side(0.1) + 0.2, 0.12],
        [side(0.4) + 0.2, 0.45],
        [side(0.5), 0.55],
      ]),
      DYE.brass,
      0.8,
    ),
    metalled(
      stood([
        [side(high), high],
        [side(high) + 0.24, high + 0.08],
        [side(high) + 0.22, high + 0.34],
        [side(high) - 0.05, high + 0.4],
      ]),
      DYE.brass,
      0.8,
    ),
    dyed(
      stood([
        [HEADED + 0.02, high + 0.35],
        [HEADED - 0.12, TUB],
        [0, TUB + 0.02],
      ]),
      DYE.walnut,
    ),
  ]);
}

/** A rod with its head, up to the foot of a tub at its lowest. What it is painted it is given. */
const piston = (): Mesh => {
  const foot = FOOT - 1;
  return shifted(
    mergeMeshes([
      lathed(
        [
          [0, foot],
          [0.95, foot],
          [0.95, REST - 2.3],
          [1.15, REST - 2.2],
          [1.15, REST - 1.9],
          [0.95, REST - 1.8],
          [0.95, REST - 1.1],
          [1.5, REST - 0.55],
        ],
        1,
        18,
      ),
      stood(
        [
          [1.4, REST - 0.55],
          [2.3, REST - 0.45],
          [2.45, REST - 0.3],
          [2.45, REST],
        ],
        20,
      ),
    ]),
    0,
    0,
    DEPTH,
  );
};
/** How far up each rod comes, the spring's first, and to which side of where it began. */
export const rods = (): readonly [Mesh, Mesh] => [piston(), piston()];

/**
 * The plinth a tub slides down into, with a brass collar round the way in. It is level where the boards are not, so its
 * front stands clear of them and its back is let into them; and round, or its corners would show how. It is over the plate that every rod of a stage has where it
 * comes through the boards.
 */
function plinth(): Mesh {
  const front = ROD - DEPTH + 0.2,
    foot = floorAt(ROD) - 0.5,
    // how far out of the face of it, and how high: a foot, a panel and a cornice
    steps: readonly Vec2[] = [
      [0.3, foot],
      [0.3, foot + 1.2],
      [0, foot + 1.4],
      [0, RIM - 0.95],
      [0.14, RIM - 0.7],
      [0.14, RIM - 0.2],
      [0, RIM - 0.15],
    ],
    stain: readonly number[] = [0.7, 1.5, 0.55, 1.6, 1.15, 1.5];
  return mergeMeshes([
    ...stain.map((dark, j) =>
      sheet(
        18,
        1,
        (u, v) => {
          const [out, y] = [0, 1].map((k) => steps[j][k] + (steps[j + 1][k] - steps[j][k]) * v),
            a = Math.PI * (1.08 - 1.16 * u);
          return [(4.05 + out) * Math.cos(a), y, (front + out) * Math.sin(a)];
        },
        (_, v) => darker(DYE.walnut, dark * (j ? 1 : 0.4 + 0.6 * v)),
      ),
    ),
    metalled(
      stood(
        [
          [3.85, RIM - 0.3],
          [3.85, RIM - 0.05],
          [3.75, RIM + 0.1],
          [3.8, RIM + 0.35],
          [3.6, RIM + 0.45],
          [3.48, RIM + 0.3],
          [3.48, RIM - 1],
        ],
        28,
      ),
      DYE.brass,
      0.95,
    ),
  ]);
}

// ---- the seals ----

/** What there is to tell the two by: the first is old and stout and grey, and the second young, brown and quick. */
interface Seal {
  readonly back: Dye;
  readonly sheen: Dye;
  readonly belly: Dye;
  readonly coat: Dye;
  /** How stout it is; how large its head; and where its neck begins. */
  readonly stout: number;
  readonly head: number;
  readonly neck: Vec2;
}
const SEALS: readonly [Seal, Seal] = [
  {
    back: [0.022, 0.03, 0.047],
    sheen: [0.3, 0.37, 0.48],
    belly: [0.5, 0.48, 0.44],
    coat: DYE.red,
    stout: 1.08,
    head: 0.98,
    neck: [0.95, 4.3],
  },
  {
    back: [0.05, 0.027, 0.017],
    sheen: [0.44, 0.31, 0.22],
    belly: [0.64, 0.47, 0.31],
    coat: DYE.blue,
    stout: 0.93,
    head: 0.9,
    neck: [0.9, 4.25],
  },
];
/** Where the end of the nose is on a head that is not yet turned to the ball, from where it nods. */
const TIP: Vec2 = [2.72, 0.12];
/** Dark and wet on the back, where the light runs along it, and pale under the throat and down the front. */
const hide = (mesh: Mesh, { back, sheen, belly }: Seal): Mesh =>
  facing(
    facing(dyed(mesh, back, { rough: 0.66 }), [-0.6, 0.72, 0.35], 0.76, 1, sheen, 0.5),
    [0.86, -0.36, 0.36],
    0.3,
    1,
    belly,
  );

/** A ruff about nought, whose neck comes up through it: round at its edge, and gathered in small pleats. */
function ruff(r: number, coat: Dye): Mesh {
  const pleats = 15,
    pale = mixed(coat, DYE.cream, 0.85),
    // how far out it is and how high, round from under it to over it
    round = [
      [0.55, -0.3],
      [0.88, -0.26],
      [1, -0.06],
      [0.95, 0.12],
      [0.55, 0.34],
    ] as const;
  return each(round.length - 1, (k) =>
    sheet(
      pleats * 4,
      1,
      (u, v) => {
        const a = -u * TAU,
          [r0, h0] = round[k],
          [r1, h1] = round[k + 1],
          far = r0 + (r1 - r0) * v,
          wave = Math.cos(a * pleats) * (far - 0.5);
        return [
          r * far * (1 + 0.07 * wave) * Math.cos(a),
          r * (h0 + (h1 - h0) * v + 0.2 * wave),
          r * far * (1 + 0.07 * wave) * Math.sin(a),
        ];
      },
      (u) => darker(k === 2 ? pale : coat, 0.75 + 0.35 * Math.cos(u * TAU * pleats)),
      { rough: 1.5 },
    ),
  );
}

interface Parts {
  readonly body: Mesh;
  readonly tail: Mesh;
  readonly neck: Mesh;
  readonly head: Mesh;
  /** Where the head nods from where the neck does. */
  readonly nod: Vec2;
  readonly from: Vec2;
}
const TAIL: Vec2 = [-3.1, 0.95];
/** A seal, that looks to the right, over the middle of the top of its tub. */
function seal(who: Seal): Parts {
  const { stout: s, neck: from, head: h, coat } = who,
    [c, d] = [Math.cos(AIM) * h, Math.sin(AIM) * h],
    nod: Vec2 = [NOSE.x - (TIP[0] * c - TIP[1] * d) - from[0], NOSE.y - (TIP[0] * d + TIP[1] * c) - from[1]];
  const body = mergeMeshes([
    hide(
      limb(
        [
          [TAIL[0], TAIL[1], 0],
          [-2, 1.3 * s, 0],
          [-0.8, 1.72 * s, 0],
          [0.35, 2.9, 0],
          [from[0] + 0.05, from[1], 0],
        ],
        [0.72, 1.3 * s, 1.76 * s, 1.72 * s, 1.2 * s],
        20,
      ),
      who,
    ),
    // the two it stands up on, the far one a little before the near
    hide(
      limb(
        [
          [-0.15, 2.7, 1.15],
          [0.7, 1.5, 1.7],
          [1.15, 0.45, 1.8],
          [2.2, 0.2, 1.65],
        ],
        [0.85, 0.66, 0.42, 0.24],
        10,
      ),
      { ...who, belly: who.back },
    ),
    hide(
      limb(
        [
          [1, 2.4, -0.9],
          [1.9, 1.3, -1.2],
          [2.15, 0.45, -1.2],
          [2.75, 0.2, -1.1],
        ],
        [0.7, 0.52, 0.38, 0.2],
        8,
      ),
      { ...who, belly: who.back },
    ),
    shifted(tipped(ruff(1.85 * s, coat), 2, -0.42), from[0], from[1] - 0.1),
  ]);
  // what it swims with, held up behind it: two leaves, one behind the other
  const fluke = (angle: number, z: number) =>
    shifted(
      tipped(
        shifted(hide(ball(1.3, 0.56, 0.24, 12), { ...who, belly: mixed(who.back, who.sheen, 0.4) }), 1, 0),
        2,
        angle,
      ),
      -1.95,
      1,
      z,
    );
  const tail = mergeMeshes([
    hide(
      limb(
        [
          [0.2, 0.06, 0],
          [-0.9, -0.12, 0],
          [-1.75, 0.35, 0],
          [-1.98, 1.15, 0],
        ],
        [0.74, 0.62, 0.45, 0.34],
        12,
      ),
      who,
    ),
    fluke(1.05, 0.25),
    fluke(2.1, -0.2),
  ]);
  const neck = hide(
    limb(
      [
        [0, 0, 0],
        [nod[0] * 0.4, nod[1] * 0.55, 0],
        [nod[0], nod[1], 0],
      ],
      [1.2 * s, 1.14 * s, 1.18 * h],
      18,
    ),
    who,
  );
  const head = mergeMeshes([
    hide(
      limb(
        [
          [0, 0, 0],
          [0.65, 0.14, 0],
          [1.5, 0, 0],
          [1.95, 0.02, 0],
        ],
        [1.2, 1.22, 0.82, 0.46],
        16,
      ),
      who,
    ),
    // its lips, pale and full, and the nose
    ...[-0.36, 0.36].map((z) => shifted(dyed(ball(0.62, 0.42, 0.45, 10), who.belly, { rough: 1.2 }), 1.92, -0.2, z)),
    shifted(dyed(ball(0.4, 0.38, 0.42, 10), DYE.ink, { rough: 1.3 }), TIP[0] - 0.4, TIP[1], 0),
    // an eye that is dark and wet, in a pale rim that is what is seen of it from far off
    shifted(dyed(ball(0.54, 0.48, 0.24, 12), who.belly), 0.98, 0.42, 0.98),
    shifted(dyed(ball(0.37, 0.37, 0.24, 12), DYE.ink, { rough: 0.4 }), 1.02, 0.42, 1.13),
    shifted(dyed(ball(0.1, 0.1, 0.08, 8), DYE.ivory, { glow: 0.5 }), 0.98, 0.55, 1.33),
    shifted(tipped(dyed(ball(0.34, 0.14, 0.16, 8), who.back), 2, -0.5), -0.15, 0.4, 1.12),
    // the line of its mouth, which turns up at the end
    dyed(
      limb(
        [
          [2.25, -0.3, 0.42],
          [1.75, -0.52, 0.8],
          [1.2, -0.4, 1],
        ],
        0.06,
        4,
      ),
      DYE.ink,
    ),
    ...[-0.7, -0.2, 0.3].map((a) =>
      dyed(
        limb(
          [
            [1.95, -0.2, 0.75],
            [1, -0.75 + a, 1.5],
          ],
          [0.07, 0.035],
          4,
        ),
        DYE.ivory,
      ),
    ),
  ]);
  return { body, tail, neck, head: tipped(sized(head, h), 2, AIM), nod, from };
}

// ---- the ball ----

/** A ball of eight leaves in both their colours, since it is as much the one's as the other's, with a boss at each end. */
function striped(): Mesh {
  const leaves = 8;
  return mergeMeshes([
    ...Array.from({ length: leaves }, (_, i) =>
      sheet(
        3,
        12,
        (u, v) => {
          const a = ((i + u) / leaves) * TAU,
            b = (v - 0.5) * Math.PI;
          return [BALL * Math.cos(b) * Math.sin(a), BALL * Math.sin(b), BALL * Math.cos(b) * Math.cos(a)];
        },
        () => (i % 2 ? DYE.ivory : i % 4 ? DYE.blue : DYE.red),
        { rough: 0.9 },
      ),
    ),
    ...[-1, 1].map((end) => shifted(dyed(ball(0.42, 0.16, 0.42, 8), DYE.gold), 0, end * (BALL - 0.06))),
  ]);
}

// ---- the ring, and the tent ----

/** The kerb goes round from one side to the other, and is furthest off in the middle. */
const kerb = (a: number, out = 0): Vec2 => [(20.4 + out) * Math.sin(a), 9 - (7.9 + out) * Math.cos(a)];
const SAWDUST: Dye = [0.34, 0.2, 0.085];
/** How bright the ring is, at a place in it: there is a pool of light in the middle. */
const spot = (x: number, z: number) => 0.38 + 0.75 * (1 - rise(0.35, 1.05, Math.hypot(x / 14, (z - 5.8) / 6)));

function ground(): Mesh {
  return sheet(
    30,
    8,
    (u, v) => {
      const x = (u - 0.5) * 39,
        far = 9 - 7.9 * Math.sqrt(Math.max(0, 1 - (x / 20.4) ** 2)),
        z = 9.7 + (far - 9.7) * v;
      return [x, floorAt(z) + 0.06, z];
    },
    (u, v) => darker(SAWDUST, spot((u - 0.5) * 39, 9.7 - 8.6 * v)),
  );
}
function ring(): Mesh {
  const panels = 20,
    HALF = 1.42,
    TALL = 1.25;
  return mergeMeshes([
    ...Array.from({ length: panels }, (_, i) =>
      sheet(
        3,
        2,
        (u, v) => {
          const [x, z] = kerb((((i + u) / panels) * 2 - 1) * HALF);
          return [x, floorAt(z) - 0.1 + TALL * v, z];
        },
        (_, v) => darker(i % 2 ? [0.12, 0.024, 0.055] : [0.27, 0.18, 0.08], 0.35 + 0.55 * v),
      ),
    ),
    dyed(
      limb(
        Array.from({ length: 15 }, (_, i): Vec3 => {
          const [x, z] = kerb(((i / 14) * 2 - 1) * HALF, 0.2);
          return [x, floorAt(z) + TALL + 0.1, z];
        }),
        0.42,
        8,
      ),
      [0.27, 0.15, 0.055],
    ),
  ]);
}

/** Those who have come to see it, in two rows: a hat here and there, and none of them with a face. */
function crowd(): Mesh {
  const coats: readonly Dye[] = [
    [0.075, 0.03, 0.05],
    [0.045, 0.045, 0.07],
    [0.085, 0.045, 0.025],
    [0.035, 0.05, 0.04],
  ];
  return mergeMeshes(
    [-1, 1].flatMap((way) =>
      Array.from({ length: 18 }, (_, i) => {
        const row = i % 2,
          x = way * (5.3 + Math.floor(i / 2) * 1.85 + row * 0.9 + ((i * 7) % 5) * 0.08),
          y = 2.9 + row * 1.35 + ((i * 5) % 7) * 0.09 - 0.004 * x * x,
          z = 0.95 - row * 0.35,
          coat = darker(coats[(i * 5 + (way > 0 ? 1 : 0)) % 4], 0.8 - 0.25 * row),
          face: Dye = darker([0.2, 0.1, 0.06], 0.6 - row * 0.2),
          tall = i % 5 === 1;
        const parts = [
          shifted(dyed(ball(1.05, 1.15, 0.4, 7), coat), x, y - 1.45, z),
          shifted(
            facing(dyed(ball(0.58, 0.68, 0.45, 8), face), [0, 1, -0.4], -0.1, 0.2, darker(coat, 0.35)),
            x,
            y,
            z + 0.1,
          ),
        ];
        if (i % 3 === 1)
          parts.push(
            shifted(
              dyed(
                lathed(
                  [
                    [0.95, 0],
                    [0.55, 0.14],
                    [0.58, tall ? 0.95 : 0.5],
                    [0, tall ? 1 : 0.68],
                  ],
                  1,
                  8,
                ),
                darker(coat, 0.7),
              ),
              x,
              y + 0.3,
              z,
            ),
          );
        // one or two have brought a light
        if (i % 7 === 3)
          parts.push(shifted(dyed(ball(0.2, 0.26, 0.2, 6), [0.9, 0.5, 0.16], { glow: 0.5 }), x + 0.8, y - 0.5, 1.2));
        return mergeMeshes(parts);
      }),
    ),
  );
}

const STRIPES = 17,
  WIDE = 60,
  SEEN = STAGE.w / 2 + 0.6,
  /** How many of the seams between them are in the window, each with a lamp at its foot. */
  BULBS = 12;
/** The edge of the canopy: high in the middle, where the ball goes, and lower to each side. */
const eaves = (x: number) => 11.2 - 0.0062 * x * x;
/** Cloth in stripes that falls from the top of the mast and ends in a row of round flaps. */
function canopy(): Mesh {
  const one: Dye = [0.075, 0.013, 0.033],
    other: Dye = [0.145, 0.088, 0.038];
  return each(STRIPES, (i) => {
    const at = (u: number, v: number): Vec3 => {
      const x = ((i + u) / STRIPES - 0.5) * WIDE,
        low = eaves(Math.min(SEEN, Math.abs(x))),
        y = low + (23 - low) * v,
        // it is drawn in to the top of the mast
        near = Math.min(SEEN, Math.max(-SEEN, x * (1 - v * 0.4))),
        belly = Math.sin(Math.PI * clamp(u));
      return [near, y - (1 - v) ** 3 * 0.2 * belly, 0.7 + 1.5 * (1 - v) ** 1.6 + 0.55 * belly * (1 - 0.4 * v)];
    };
    const dye = i % 2 ? other : one,
      // dark in the seams, and up under the roof where the lamps do not come
      lit = (u: number, v: number) => (0.45 + 0.55 * Math.sin(Math.PI * u)) * (1 - 0.8 * rise(0, 0.7, v));
    return mergeMeshes([
      sheet(5, 4, at, (u, v) => darker(dye, lit(u, v))),
      // and its flap
      sheet(
        7,
        2,
        (u, v) => {
          const [x, y, z] = at(u, 0),
            deep = 0.35 + 1.25 * Math.sqrt(Math.max(0, 1 - (2 * clamp(u) - 1) ** 2));
          return [x, y - deep * (1 - v), z + 0.35 * (1 - v)];
        },
        (u, v) => darker(i % 2 ? one : other, (0.5 + 0.5 * Math.sin(Math.PI * u)) * (0.75 + 0.25 * v)),
      ),
    ]);
  });
}

/** The way in at the back, between two poles: curtains that meet at the top and are tied back, and a lamp somewhere behind. */
function entry(): Mesh {
  // how far each is drawn from the middle, so far up
  const open = (v: number) => 0.05 + 1.75 * rise(1, 0.34, v) - 0.6 * rise(0.32, 0, v);
  const half = (way: 1 | -1) =>
    sheet(
      18,
      8,
      (u, v) => {
        const [near, far] = [open(v), 4.1],
          x = way > 0 ? near + (far - near) * u : -far + (far - near) * u;
        return [x, 0.2 + 9.6 * v, 0.62 + 0.18 * Math.sin(u * TAU * 4)];
      },
      (u, v) =>
        darker([0.15, 0.026, 0.045], (0.6 + 0.4 * Math.sin(u * TAU * 4 + 0.6)) * (0.35 + 0.75 * rise(1, 0.3, v))),
    );
  return mergeMeshes([half(-1), half(1)]);
}
/** What is behind them all: the wall of the tent, darker the higher it is, and the light in the way in. */
const wall = (): Mesh =>
  mergeMeshes([
    sheet(
      20,
      6,
      (u, v) => [(u - 0.5) * (STAGE.w + 1), -1 + 15 * v, 0.15],
      (_, v) => darker([0.06, 0.024, 0.032], 0.3 + 0.7 * (1 - v)),
    ),
    dabbed(
      dyed(
        sheet(
          2,
          8,
          (u, v) => [(u - 0.5) * 4, 9 * v, 0.3],
          () => DYE.ink,
        ),
        [0.12, 0.05, 0.02],
      ),
      [0, 2.6, 0.3],
      5.5,
      [0.42, 0.18, 0.045],
    ),
  ]);

/** A pole that carries the edge of the canopy, with a knob on it that was gilded once. */
function pole(x: number): Mesh {
  const z = 3,
    foot = floorAt(z),
    high = eaves(x) - 0.4;
  return shifted(
    mergeMeshes([
      faded(
        dyed(
          lathed(
            [
              [0.55, foot],
              [0.5, foot + 0.35],
              [0.28, foot + 0.5],
              [0.25, high],
            ],
            1,
            10,
          ),
          DYE.oak,
          { rough: 1.3 },
        ),
        1,
        -1,
        high,
        darker(DYE.oak, 0.35),
        darker(DYE.oak, 0.6),
      ),
      shifted(
        metalled(
          lathed(
            [
              [0.25, -0.3],
              [0.5, -0.2],
              [0.5, 0],
              [0.24, 0.15],
              [0.52, 0.5],
              [0.55, 0.85],
              [0.32, 1.2],
              [0, 1.6],
            ],
            1,
            12,
          ),
          darker(DYE.gold, 0.8),
          0.95,
        ),
        0,
        high,
      ),
    ]),
    x,
    0,
    z,
  );
}

// ---- how they go ----

/** How a seal looks along at the other when it has nothing to do; how far back it puts its head for the ball; and how it goes after it. */
const LEVEL = -0.5,
  BACK = 0.34,
  AFTER = 0.16;
/**
 * How far back a seal has its head, from how it holds it as it meets the ball. Near its own beat it does its part: back as the
 * ball comes, to it as it is there, and up after it. Otherwise it watches the ball, down to the floor if it goes there.
 */
function gaze(beat: number, { x, y, live }: Seals['ball'], left: number): number {
  const u = beat - Math.round(beat),
    busy = rise(-0.36, -0.16, u) * (1 - rise(0.1, 0.34, u)),
    part = BACK * (rise(-0.34, -0.12, u) - rise(-0.1, 0, u)) + AFTER * (rise(0.01, 0.08, u) - rise(0.1, 0.3, u));
  const watch = LEVEL + (y >= 0 ? 0.2 * y : live && x > 1 ? 0.55 * y * left : 0);
  return watch + (part - watch) * busy;
}

const STAR: Colour = [1, 0.85, 0.35],
  /** What the dark under the ball is painted on, as all that is dyed is; it is made as bright as the ring is where it falls. */
  UNDER: Colour = [0.5, 0.5, 0.5];

export function play({ set, actor, show, shine }: Boards): Play {
  set(MATT, wall(), canopy(), entry(), crowd(), ground(), ring());
  set(VARNISH, pole(-4.1), pole(4.1), ...AXLES.seals.map(([x]) => shifted(plinth(), x * 10, 0, DEPTH)));

  const both = SEALS.map((who, i) => {
    const { body, tail, neck, head, nod, from } = seal(who),
      about = (mesh: Mesh) => actor(i ? mirrored(mesh) : mesh, VARNISH);
    return {
      /** Which way it looks. */
      way: i ? -1 : 1,
      body: about(mergeMeshes([shifted(tub(who.coat), 0, -TUB), body])),
      tail: about(tail),
      neck: about(neck),
      head: about(head),
      nod,
      from,
    };
  });
  // its ends are neither at the front nor at the side, so that it is seen to roll whichever way up it is
  const balls = actor(tipped(tipped(striped(), 0, 0.62), 1, 0.3), VARNISH, 2),
    // it lies on the boards as they go up to the back, and is of the colour of the ring at its edge
    under = actor(
      sheet(
        16,
        3,
        (u, v) => {
          const r = 1.9 * (1 - v),
            z = -0.62 * r * Math.cos(u * TAU);
          return [-r * Math.sin(u * TAU), -RAKE * z, z];
        },
        (_, v) => mixed(SAWDUST, darker(SAWDUST, 0.22), rise(0, 0.75, v)),
      ),
      MATT,
      2,
      true,
    ),
    bulbs = actor(
      finished(
        lathed(
          [
            [1, 0],
            [0.7, 0.5],
            [0, 0.7],
          ],
          2,
          8,
        ),
        1,
        1,
        1,
      ),
      PAINT.lamp,
      BULBS,
      true,
    ),
    stars = actor(finished(star(1, 0.2), 1, 1, 1), PAINT.lamp, 3, true);

  /** One ball, and the dark that it throws under it, less of it the higher it is. */
  const throwBall = (x: number, y: number, z: number, roll: number) => {
    show(balls, x, y, z, roll);
    const high = clamp((y - floorAt(z)) / 18);
    // it falls a little behind, as the lamp is in front, and never over the edge of the stage
    const back = Math.min(z - 0.3, 8.5);
    shine(under, x + 0.2, floorAt(back) + 0.1, back, 1.1 - 0.35 * high, UNDER, spot(x, back));
  };

  return ({ a, b, act, jolt }, light, red, blue) => {
    const { ball: now } = act as Seals;
    // how much there is to go before the first seal has a ball to toss again
    const left = 1 - (a - Math.floor(a)),
      gone = now.live && now.x > 1;
    for (let i = 0; i < 2; i++) {
      const { way, body, tail, neck, head, nod, from } = both[i],
        beat = i ? b : a,
        x = way * -SIDE,
        y = TOP + THROW * (i ? blue : red),
        turn = gaze(beat, now, rise(0.02, 0.2, left)),
        bent = 0.45 * turn,
        // the tail goes up as it gives the ball its toss
        flick = 0.3 * (i ? blue : red) - 0.12;
      show(body, x, y, DEPTH);
      show(tail, x + way * TAIL[0], y + TAIL[1], DEPTH, -way * flick);
      show(neck, x + way * from[0], y + from[1], DEPTH, way * bent);
      const c = Math.cos(bent),
        s = Math.sin(bent);
      show(
        head,
        x + way * (from[0] + nod[0] * c - nod[1] * s),
        y + from[1] + nod[0] * s + nod[1] * c,
        DEPTH,
        way * turn,
      );
    }
    if (now.live) {
      const past = Math.max(0, now.x - 1),
        x = MEET * (now.x + past * (ON - 1)),
        z = DEPTH + (MISSED - DEPTH) * rise(0, 0.12, past),
        // on the boards it stands off them the way they lean
        floor = floorAt(z) + BALL * Math.hypot(1, RAKE);
      throwBall(x, now.y < 0 ? HIGH + now.y * (HIGH - floor) : HIGH + TOSS * now.y, z, -x * 0.42);
      // the next is let fall to the first from up under the roof
      if (gone && left < 0.16) throwBall(-MEET, HIGH + 9 * (left / 0.16) ** 2, DEPTH, MEET * 0.42);
    }
    for (let i = 0; i < BULBS; i++) {
      const x = ((i - (BULBS - 1) / 2) / STRIPES) * WIDE;
      shine(bulbs, x, eaves(x) - 0.3, 2.75, 0.3, WARM, 0.3 + 1.5 * light);
    }
    if (jolt > 0.08)
      for (let i = 0; i < 3; i++) {
        const turn = (i / 3) * TAU + jolt * 5;
        shine(stars, MEET + 2.6 + 2.2 * Math.cos(turn), 7.9 + 0.8 * Math.sin(turn), 9, 0.55, STAR, 2 * jolt);
      }
  };
}
