/**
 * A village pump, and a duck in the tub under it.
 *
 * The dial's shaft comes in to a gear-case on a post, and turns the wheel on
 * the front of it. A rod on the wheel's pin takes the long end of the pump's
 * handle up and down, and the short end lifts the plunger in the column: as
 * the handle goes down the water comes. It is at its lowest as a beat ends.
 * The post is hollow, and carries the drive on down to a sweep under the
 * water, which takes the duck round. Where there are two dials the other has
 * the sweep to itself, by a shaft of its own.
 *
 * While all is not right there is a drip at the spout for each stroke, and
 * the duck goes about in the bottom of the tub. Then it runs: the tub fills,
 * the duck comes up over the rim with it, and there is a rainbow.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, SURFACE_VERTEX, type Mesh } from 'artshape-render/mesh/types';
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
  raked,
  rise,
  sheet,
  shifted,
  sized,
  tipped,
  VARNISH,
  type Dye,
} from '../carve';
import { each, PAINT } from '../craft';
import { finished } from '../finishes';
import type { Colour } from '../pool';
import { BEATS, part as through } from '../toy';
import { shaftsTo, vault, type Box, type Toymaker } from './box';

const TAU = Math.PI * 2;

// ---- how it is laid out ----

/**
 * What is level goes up the picture as it goes back, by so much for each unit, and what is round is less deep than it is
 * wide: so it is looked down on a little, and the water in the tub is seen, though the eye is under it.
 */
const RAKE = 0.95,
  SQUASH = 0.5;
/** The tub: its middle, how far out it is at its head and at its foot, how high its rim is over the ground, and how far out the water in it goes. */
const TUB = { x: -0.2, z: 5.2, r: 6.3, foot: 5.5, tall: 3.5, in: 5.75 } as const;
/** How high the ground is under the middle of the tub, and at any place before or behind that. */
const GROUND = -6.7;
const ground = (z: number) => GROUND + RAKE * (TUB.z - z);
/** How high the water is over the ground, at its least and with the tub full. */
const LOW = 1.3,
  FULL = 3.1;
/** Where the water falls from, which is over the middle of the tub. */
const MOUTH = { x: TUB.x, y: 1.1, z: TUB.z } as const;
/** The column of the pump: its middle, and how high its head is. */
const COLUMN = { x: 4.9, z: 1.75, top: 5 } as const;
/** The wheel that works it: its axle, how far out its pin is, and how long the rod is from that up to the handle. */
const CRANK = { x: -4.1, y: 1, z: 2, r: 1.45, rod: 3.9 } as const;
/** The handle: the pin it rocks on, how far along it the rod has hold of it, and how far to the other side the plunger does. */
const HANDLE = { x: 3.1, y: 5.8, z: 3.6, long: 7.1, short: 1.8 } as const;

/** Something round and upright, made about nought, as it stands on the ground or in the tub. */
const stood = (mesh: Mesh): Mesh => raked(sized(mesh, 1, 1, SQUASH), RAKE);

// ---- what is behind it ----

const HIGH_SKY: Dye = [0.022, 0.04, 0.085],
  LOW_SKY: Dye = [0.15, 0.2, 0.25],
  GRASS: Dye = [0.12, 0.22, 0.05];
/** The sky is in a bowl, that goes on up the side of the well. */
const sky = (): Mesh => {
  const bowl = faded(vault(), 1, -2, 8, LOW_SKY, HIGH_SKY);
  // under the hills it is what the meadow is, where that comes to the side of the well
  const { positions: p } = bowl,
    s = bowl.surface!;
  for (let i = 0; i < p.length / 3; i++)
    if (p[i * 3 + 1] < -2.4) for (let k = 0; k < 3; k++) s[i * SURFACE_VERTEX + k] = GRASS[k] * 1.6;
  return bowl;
};
/** A line of hills, so far off, as high as it is told at each place along. */
const hills = (z: number, tall: (x: number) => number, foot: Dye, head: Dye): Mesh =>
  sheet(
    28,
    5,
    (u, v) => {
      const x = 9.6 * (2 * u - 1),
        a = (v * Math.PI) / 2;
      return [x, -5 + (5 + tall(x)) * Math.sin(a), z + 1.4 * Math.cos(a) + 3 * Math.abs(x / 9) ** 6];
    },
    (_, v) => mixed(foot, head, rise(0.45, 1, v)),
  );
/** The ground, from the front edge of the well to the hills. */
const meadow = (): Mesh =>
  dabbed(
    sheet(
      24,
      10,
      (u, v) => {
        // its front goes down under the frame
        const z = Math.min(9, 9.8 - 8.8 * v),
          y = ground(z) - 7 * Math.max(0, 0.09 - v),
          wide = Math.sqrt(Math.max(1, 11 ** 2 - y * y));
        return [wide * (2 * u - 1), y, z];
      },
      (u, v) => mixed(mixed([0.2, 0.3, 0.06], GRASS, v), darker(GRASS, 0.6), 0.5 + 0.5 * Math.sin(u * 23 + v * 9)),
    ),
    [TUB.x + 1.4, ground(6), 6],
    8,
    darker(GRASS, 0.25),
    0.8,
  );

/** Daisies in the grass round the tub, each to the side and off the floor of the well. */
const DAISIES: readonly Vec2[] = [
  [-6.7, 5.4],
  [-5.9, 6.9],
  [-3.6, 8.5],
  [-1.2, 8.8],
  [2.1, 8.75],
  [4.6, 8.1],
  [6.4, 6.3],
  [7.1, 4.9],
];
const daisies = (): Mesh =>
  mergeMeshes(
    DAISIES.map(([x, z], i) =>
      shifted(
        mergeMeshes([
          each(7, (k) => {
            const a = (k / 7) * TAU + i;
            return shifted(tipped(dyed(ball(0.21, 0.1, 0.06, 6), DYE.ivory), 2, a), 0.22 * Math.cos(a), 0.2 * Math.sin(a), 0.1); // prettier-ignore
          }),
          shifted(dyed(ball(0.13, 0.13, 0.12, 8), DYE.gold), 0, 0, 0.14),
        ]),
        x,
        ground(z) + 0.2,
        z,
      ),
    ),
  );

// ---- the tub ----

const STAVES = 22,
  OAK: Dye = [0.5, 0.27, 0.1];
/** How far out the side of it is, so far up. */
const side = (y: number) => TUB.foot + (TUB.r - TUB.foot) * (y / TUB.tall);
/** Round staves, a rim to them, and two hoops. */
function tub(): Mesh {
  const hoop = (y: number, tall: number) => {
    const r = side(y) + 0.08;
    return metalled(
      lathed(
        [
          [r - 0.1, y],
          [r + 0.12, y + 0.06],
          [r + 0.16, y + tall / 2],
          [r + 0.14, y + tall - 0.06],
          [r - 0.05, y + tall],
        ],
        1,
        56,
      ),
      DYE.brass,
      0.8,
    );
  };
  return stood(
    mergeMeshes([
      each(STAVES, (i) =>
        sheet(
          4,
          1,
          (u, v) => {
            const a = ((i + u) / STAVES) * TAU,
              r = side(TUB.tall * v) + 0.13 * Math.sin(Math.PI * Math.min(1, Math.max(0, u)));
            return [r * Math.sin(a), TUB.tall * v, r * Math.cos(a)];
          },
          (u, v) =>
            darker(
              mixed(OAK, darker(OAK, 0.62), (i * 0.618) % 1),
              (0.35 + 0.65 * Math.sqrt(Math.sin(Math.PI * u))) * (0.55 + 0.45 * v),
            ),
          { rough: 1.2 },
        ),
      ),
      // the head of it, that is rubbed pale, and its inside
      dyed(
        lathed(
          [
            [TUB.r + 0.1, TUB.tall - 0.05],
            [TUB.r + 0.05, TUB.tall + 0.12],
            [TUB.r - 0.12, TUB.tall + 0.2],
            [TUB.in + 0.1, TUB.tall + 0.2],
            [TUB.in, TUB.tall + 0.05],
          ],
          1,
          56,
        ),
        [0.66, 0.42, 0.2],
      ),
      faded(
        lathed(
          [
            [TUB.in, TUB.tall + 0.06],
            [TUB.in, 1.9],
            [TUB.foot - 0.4, 0.2],
          ],
          1,
          56,
        ),
        1,
        0.6,
        TUB.tall,
        darker(OAK, 0.1),
        darker(OAK, 0.6),
      ),
      hoop(0.3, 0.55),
      hoop(2.25, 0.55),
    ]),
  );
}

/** The water in it: deep at its edge, and white where more comes down into it. */
const water = (): Mesh =>
  stood(
    sheet(
      40,
      8,
      (u, v) => {
        const a = u * TAU,
          r = TUB.in * (1 - v);
        return [r * Math.sin(a), 0.05 * Math.sin(r * 4) * (r < 5 ? 1 : 0), r * Math.cos(a)];
      },
      (_, v) =>
        mixed(mixed([0.02, 0.16, 0.23], [0.05, 0.33, 0.42], rise(0, 0.7, v)), [0.4, 0.7, 0.75], rise(0.72, 1, v)),
      { rough: 0.55 },
    ),
  );
/** A ring on the water, that is wider the longer ago it was begun. */
const ripple = (): Mesh =>
  finished(
    stood(
      lathed(
        [
          [1.05, 0],
          [1, 0.05],
          [0.92, 0],
        ],
        1,
        36,
      ),
    ),
    1,
    1,
    1,
  );

// ---- the pump ----

/** Red lead, as pumps were painted, with the spring's own red a good deal bluer than it. */
const RED: Dye = [0.72, 0.13, 0.035],
  IRON: Dye = [0.05, 0.055, 0.062];
function column(): Mesh {
  const foot = ground(COLUMN.z),
    { top } = COLUMN;
  const band = (y: number, r: number) =>
    metalled(
      lathed(
        [
          [r - 0.1, y - 0.2],
          [r + 0.12, y - 0.12],
          [r + 0.16, y],
          [r + 0.12, y + 0.12],
          [r - 0.1, y + 0.2],
        ],
        1,
        28,
      ),
      DYE.gold,
      0.8,
    );
  const upright = mergeMeshes([
    dyed(
      lathed(
        [
          [1.2, foot],
          [1.25, 0.2],
          [1.3, 0.8],
          // the head of it is wider, for the plunger and what is over that
          [1.78, 1.15],
          [1.85, 1.4],
          [1.85, 3.7],
          [1.95, 3.9],
          [1.95, 4.15],
          [1.75, 4.3],
          [1.55, 4.65],
          [1, top],
          [0.55, top + 0.15],
          [0.5, top + 0.5],
          [0, top + 0.5],
        ],
        1,
        32,
      ),
      RED,
    ),
    band(0.9, 1.45),
    band(4.02, 1.95),
  ]);
  // the spout comes round to the front, over the middle of the tub
  const [dx, dz] = [MOUTH.x - COLUMN.x, MOUTH.z - COLUMN.z];
  const spout = mergeMeshes([
    dyed(
      limb(
        [
          [-0.8, 2.4, 0.6],
          [dx * 0.4, 2.85, dz * 0.45],
          [dx * 0.8, 2.8, dz * 0.85],
          [dx * 0.985, 2.15, dz],
          [dx, MOUTH.y + 0.25, dz],
        ],
        [1.15, 1, 0.94, 0.92, 0.88],
        16,
      ),
      RED,
    ),
    metalled(
      shifted(
        lathed(
          [
            [0.7, -0.12],
            [0.95, -0.1],
            [1.08, 0.1],
            [1.08, 0.35],
            [0.84, 0.5],
          ],
          1,
          20,
        ),
        dx,
        MOUTH.y,
        dz,
      ),
      DYE.gold,
      0.8,
    ),
    shifted(
      dyed(
        lathed(
          [
            [0.74, 0],
            [0, 0.02],
          ],
          1,
          16,
        ),
        DYE.ink,
      ),
      dx,
      MOUTH.y - 0.08,
      dz,
    ),
  ]);
  // the fork that the handle rocks in, on its shoulder
  const fork = metalled(
    limb(
      [
        [-1.4, 3.6, 1],
        [HANDLE.x - COLUMN.x - 0.1, 4.7, 1.5],
        [HANDLE.x - COLUMN.x, HANDLE.y, 1.4],
      ],
      [0.5, 0.42, 0.5],
      10,
    ),
    IRON,
    0.9,
  );
  return shifted(mergeMeshes([upright, spout, fork]), COLUMN.x, 0, COLUMN.z);
}
/** The handle, about the pin it rocks on: iron, with a wooden grip at the end. */
const handle = (): Mesh => {
  const { long, short } = HANDLE;
  return mergeMeshes([
    dyed(
      limb(
        [
          [short, 0, -1],
          [0.7, 0.05, -0.2],
          [-0.6, 0.2, 0],
          [-3, 0.75, 0],
          [-5.6, 0.55, 0],
          [-long, 0, 0],
          [-long - 1.2, -0.45, 0],
        ],
        [0.36, 0.58, 0.58, 0.54, 0.48, 0.46, 0.36],
        12,
      ),
      [0.7, 0.62, 0.46],
    ),
    metalled(shifted(lathed([[0.62, 0], [0.62, 0.8], [0.4, 1], [0, 1]], 2, 16), 0, 0, -0.4), DYE.brass, 0.8), // prettier-ignore
    dyed(shifted(ball(0.95, 0.68, 0.68, 14), -long - 1.75, -0.7), [0.7, 0.42, 0.16]),
  ]);
};
/** What goes up and down out of the head of the column, in the cap there. */
const plunger = (): Mesh =>
  metalled(
    lathed(
      [
        [0.24, -2],
        [0.24, 0],
        [0.4, 0.1],
        [0.4, 0.5],
        [0, 0.6],
      ],
      1,
      12,
    ),
    DYE.steel,
    0.8,
  );

// ---- what works it ----

/** The post, with the gear-case on the head of it that the shaft comes in to. */
const post = (): Mesh => {
  const foot = ground(1.6);
  return shifted(
    mergeMeshes([
      dyed(
        lathed(
          [
            [0.95, foot],
            [0.95, foot + 0.6],
            [0.62, foot + 0.9],
            [0.55, CRANK.y - 1],
          ],
          1,
          14,
        ),
        IRON,
      ),
      dyed(
        shifted(
          lathed(
            [
              [1.15, -0.5],
              [1.25, -0.35],
              [1.25, 0.3],
              [1.1, 0.45],
              [0, 0.45],
            ],
            2,
            24,
          ),
          0,
          CRANK.y,
        ),
        IRON,
      ),
    ]),
    CRANK.x,
    0,
    0.95,
  );
};
/** The wheel on the front of it, about its axle, with its pin along x and a weight over against that. */
const wheel = (): Mesh => {
  const R = 2.05;
  return mergeMeshes([
    dyed(
      lathed(
        [
          [R - 0.15, -0.28],
          [R, -0.18],
          [R, 0.22],
          [R - 0.12, 0.32],
          [R - 0.35, 0.32],
          [R - 0.45, 0.1],
          [0, 0.1],
        ],
        2,
        36,
      ),
      [0.09, 0.1, 0.11],
      { rough: 1.2 },
    ),
    // the weight is a half of it, filled in
    metalled(
      sheet(12, 3, (u, v) => {
        const a = Math.PI / 2 + Math.PI * u,
          r = (R - 0.42) * (1 - v);
        return [r * Math.cos(a), r * Math.sin(a), 0.34 - 0.12 * (1 - v)];
      }),
      DYE.brass,
      0.9,
    ),
    metalled(shifted(lathed([[0.5, 0.1], [0.5, 0.5], [0.3, 0.65], [0, 0.65]], 2, 14), 0, 0), DYE.gold, 0.8), // prettier-ignore
    metalled(shifted(lathed([[0.42, 0.05], [0.42, 0.5], [0.3, 0.55], [0.3, 2.2], [0, 2.25]], 2, 14), CRANK.r, 0), DYE.gold, 0.8), // prettier-ignore
  ]);
};
/** The rod between that and the handle, from its foot up along y, with an eye at each end. */
const rod = (): Mesh =>
  mergeMeshes([
    metalled(
      limb(
        [
          [0, 0.3, 0],
          [0, CRANK.rod - 0.3, 0],
        ],
        0.24,
        8,
      ),
      DYE.steel,
      0.8,
    ),
    ...[0, CRANK.rod].map((y) =>
      metalled(
        shifted(lathed([[0.55, -0.25], [0.6, -0.15], [0.6, 0.15], [0.5, 0.25], [0, 0.3]], 2, 14), 0, y), // prettier-ignore
        DYE.brass,
        0.8,
      ),
    ),
  ]);

/**
 * Where a dial's shaft goes to. The first goes to the gear-case on the post, where it can. The other, and one that would
 * have to go through the column to get there, goes to a case of its own on the side of the well, and on from there out of sight.
 */
const goal = (angle: number, i: number): Vec3 => {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return !i && c < 0.55 && s > -0.3 ? [CRANK.x, CRANK.y, 0.95] : [8 * c, 8 * s, 2.9];
};
/** The case that a shaft goes to where it goes no further. */
const ends = (box: Box): Mesh[] =>
  box.shafts
    .map(goal)
    .filter(([x]) => x !== CRANK.x)
    .map(
      ([x, y, z]) =>
      shifted(dyed(lathed([[0.9, -1.5], [1, 0.1], [0.9, 0.6], [0.6, 0.75], [0, 0.8]], 2, 18), IRON), x, y, z), // prettier-ignore
    );

// ---- the duck ----

/**
 * How far round the tub it swims, to the side and in depth, and where the middle of that is; how far it is tipped to the
 * front, to be looked down on as the tub is; and how large it is.
 */
const LAP = { x: 3, z: 1.2, mid: 4.5 } as const,
  TIP = 0.12,
  STOUT = 1.12;
/** A duck that looks along x, sitting on nought. */
function duck(): Mesh {
  const down: Dye = [0.95, 0.6, 0.06],
    deep: Dye = [0.8, 0.38, 0.03],
    beak: Dye = [0.9, 0.24, 0.02];
  const parts: Mesh[] = [
    faded(
      limb(
        [
          [-2.5, 1.75, 0],
          [-1.7, 0.85, 0],
          [-0.2, 0.5, 0],
          [1, 0.75, 0],
          [1.25, 1.5, 0],
        ],
        [0.3, 1.05, 1.5, 1.3, 1],
        20,
      ),
      1,
      -1,
      0.7,
      deep,
      down,
    ),
    dyed(shifted(ball(1.42, 1.36, 1.36, 22), 1.2, 2.75), down),
    // the beak is of two leaves, and is a little open
    dyed(shifted(tipped(ball(0.85, 0.26, 0.62, 14), 2, 0.16), 2.75, 2.75), beak),
    dyed(shifted(tipped(ball(0.7, 0.22, 0.52, 14), 2, -0.16), 2.65, 2.42), darker(beak, 0.75)),
  ];
  for (const s of [-1, 1])
    parts.push(
      faded(shifted(tipped(ball(1.35, 0.72, 0.34, 14), 2, -0.22), -0.65, 0.95, 1.32 * s), 0, -1.9, 0.6, [1, 0.74, 0.2], down), // prettier-ignore
      dyed(shifted(ball(0.36, 0.42, 0.2, 12), 1.85, 3.1, 1.1 * s), DYE.ink, { rough: 0.5 }),
      dyed(shifted(ball(0.13, 0.13, 0.1, 8), 1.92, 3.24, 1.28 * s), DYE.ivory, { glow: 0.6 }),
    );
  return mergeMeshes(parts);
}

// ---- the water that falls ----

/**
 * Strands wound together, which look to run down as they are turned; so long that its foot is under the water when that is
 * low, and wider there.
 */
const FALL = MOUTH.y - GROUND - LOW + 0.5,
  WOUND = 7,
  STRANDS = 5;
const stream = (): Mesh => {
  const strand = (u: number, v: number) => {
    const a = u * TAU + ((FALL * (1 - v)) / WOUND) * TAU;
    return 0.6 * Math.cos(STRANDS * a) + 0.4 * Math.cos(2 * a + 1);
  };
  return sheet(
    30,
    20,
    (u, v) => {
      const a = u * TAU,
        r = (0.74 + 0.16 * (1 - v) ** 2) * (1 + 0.045 * strand(u, v));
      return [r * Math.sin(a), -FALL * (1 - v), r * Math.cos(a)];
    },
    (u, v) => mixed([0.3, 0.64, 0.78], [0.8, 0.96, 1], 0.5 + 0.55 * strand(u, v)),
    { rough: 0.8, glow: 0.3 },
  );
};
const drop = (): Mesh => dyed(ball(1, 1, 1, 10), [0.55, 0.85, 0.95], { rough: 0.5, glow: 0.4 });
const SPLASH = 9,
  RINGS = 3;
const FOAM: Colour = [0.3, 0.85, 1];

// ---- the rainbow ----

/** Its colours, from the outside in, and how far out it is. */
const BOW: readonly Colour[] = [
    [1, 0.1, 0.05],
    [1, 0.4, 0.03],
    [0.95, 0.8, 0.08],
    [0.1, 0.7, 0.2],
    [0.08, 0.32, 1],
    [0.4, 0.12, 0.8],
  ],
  OUT = 8.5,
  BAND = 0.36;
const bow = (): Mesh =>
  finished(
    sheet(48, 1, (u, v) => {
      const a = Math.PI * (1.04 - 1.08 * u),
        r = 1 - (BAND / OUT) * 1.3 * (1 - v);
      return [r * Math.cos(a), r * Math.sin(a), 0];
    }),
    1,
    1,
    1,
  );

export const draw: Toymaker = (box, last) => {
  const { set, part, show, pose, shine } = box,
    drive = shaftsTo(box, 3.8, goal);
  set(
    MATT,
    sky(),
    hills(0.7, (x) => 0.2 + 0.9 * Math.sin(x * 0.42 + 0.7), [0.05, 0.1, 0.07], [0.06, 0.13, 0.12]),
    hills(1.1, (x) => -1.3 + 0.7 * Math.sin(x * 0.5 - 1.6), [0.05, 0.12, 0.03], [0.13, 0.24, 0.06]),
    meadow(),
    daisies(),
  );
  set(VARNISH, shifted(tub(), TUB.x, GROUND, TUB.z), column(), post(), ...ends(box));
  const wheels = part(wheel(), VARNISH),
    rods = part(rod(), VARNISH),
    handles = part(handle(), VARNISH),
    plungers = part(plunger(), VARNISH),
    pool = part(water(), VARNISH),
    ducks = part(duck(), VARNISH),
    falls = part(stream(), VARNISH),
    drops = part(drop(), VARNISH, SPLASH + 1),
    rings = part(ripple(), PAINT.lamp, RINGS, true),
    bows = part(bow(), PAINT.lamp, BOW.length, true);

  /** How far the handle is rocked, for where the pin is that its rod is on. */
  const pinned = (x: number, y: number) => {
    // the other end of the rod is so far from that, and so far from the pin the handle rocks on
    const dx = x - HANDLE.x,
      dy = y - HANDLE.y,
      far = Math.hypot(dx, dy),
      { long } = HANDLE;
    return (
      Math.atan2(dy, dx) - Math.acos((long * long + far * far - CRANK.rod * CRANK.rod) / (2 * long * far)) - Math.PI
    );
  };

  return (toy) => {
    drive(toy);
    const { lamps } = toy,
      beat = toy.beat(0),
      u = through(beat),
      a = toy.turned[0] * BEATS.pump - Math.PI / 2,
      px = CRANK.x + CRANK.r * Math.cos(a),
      py = CRANK.y + CRANK.r * Math.sin(a),
      rock = pinned(px, py),
      c = Math.cos(rock),
      s = Math.sin(rock),
      hx = HANDLE.x - HANDLE.long * c,
      hy = HANDLE.y - HANDLE.long * s;
    show(wheels, CRANK.x, CRANK.y, CRANK.z, a);
    show(rods, px, py, HANDLE.z + 0.6, Math.atan2(hy - py, hx - px) - Math.PI / 2);
    show(handles, HANDLE.x, HANDLE.y, HANDLE.z, rock);
    show(plungers, COLUMN.x, HANDLE.y + HANDLE.short * s - 0.3, COLUMN.z + 0.6);

    // the water in the tub, and the duck that goes round on it
    const level = GROUND + LOW + (FULL - LOW) * rise(0, 1, lamps),
      gone = toy.turned[last] * toy.facing[last],
      bob = Math.sin(beat * TAU);
    show(pool, TUB.x, level, TUB.z);
    const way = gone + Math.PI / 2,
      dz = LAP.z * Math.sin(way),
      heading = Math.atan2(-LAP.z * 1.6 * Math.cos(way), LAP.x * Math.sin(way));
    // turned about its own upright, and then tipped to the front, which is told as one turn about each of the three
    const ch = Math.cos(heading),
      sh = Math.sin(heading);
    pose(
      ducks,
      TUB.x - LAP.x * Math.cos(way),
      level + RAKE * (TUB.z - LAP.mid - dz) - 0.1 + 0.1 * bob * (0.4 + lamps),
      LAP.mid + dz,
      Math.atan2(Math.sin(TIP), Math.cos(TIP) * ch),
      Math.asin(Math.cos(TIP) * sh),
      Math.atan2(Math.sin(TIP) * sh, ch) + 0.06 * bob,
      STOUT,
    );

    // what falls: a drip that lands as the beat ends, or all of it
    if (lamps > 0.02) {
      // there is the most of it as the handle comes down
      const surge = 0.5 + 0.5 * Math.cos((u - 0.92) * TAU);
      pose(falls, MOUTH.x, MOUTH.y, MOUTH.z, 0, -beat * TAU * 5, 0, rise(0, 0.7, lamps) * (0.84 + 0.24 * surge));
      for (let i = 0; i < SPLASH; i++) {
        const b = through(beat * 2 + i * 0.382),
          to = i * 2.4,
          out = 0.7 + 1.5 * b,
          dz2 = out * Math.sin(to) * SQUASH;
        show(
          drops,
          TUB.x + out * Math.cos(to),
          level - RAKE * dz2 + (4.5 + 5 * surge) * b * (1 - b),
          TUB.z + dz2,
          0,
          0.33 * lamps * (1 - 0.6 * b),
        );
      }
    } else {
      const fell = rise(0, 1, (u - 0.6) / 0.4) ** 2,
        size = 0.42 * rise(0.05, 0.55, u);
      if (size > 0.02) show(drops, MOUTH.x, MOUTH.y - 0.25 - (MOUTH.y - 0.25 - level) * fell, MOUTH.z, 0, size);
    }
    for (let i = 0; i < RINGS; i++) {
      const b = lamps > 0.02 ? through(beat + i / RINGS) : u;
      if (i && lamps <= 0.02) break;
      const size = 0.8 + 4.5 * b;
      shine(rings, TUB.x, level + 0.08, TUB.z, size, FOAM, 0.2 + (0.25 + 0.6 * lamps) * (1 - b) ** 1.5);
    }
    for (let i = 0; i < BOW.length; i++)
      shine(bows, 0, -0.9, 1.85 + i * 0.04, OUT - i * BAND, BOW[i], 0.008 + 0.36 * lamps);
  };
};
