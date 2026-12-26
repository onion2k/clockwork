/**
 * A music box with its front off. On its lid, before a painted shell, a
 * dancer turns on the tip of one toe; and in it is a drum set with pins, with
 * a comb of eight steel teeth before it. The shafts go in behind the shell.
 * The first of them turns the drum, by the spindle that comes down to its end,
 * and the other turns the dancer, or the same one does where there is only one.
 *
 * Each pin comes over the front of the drum and down on to its tooth, takes
 * the end of it along, and lets it go just as its beat ends, when it is heard.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import {
  ball,
  blocked,
  carved,
  dabbed,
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
  tipped,
  VARNISH,
  type Dye,
} from '../carve';
import { each, PAINT } from '../craft';
import type { Colour } from '../pool';
import { part as through, TUNE } from '../toy';
import { lit, shafts, type Toymaker } from './box';

const TAU = Math.PI * 2;

const ROSE: Dye = [0.86, 0.3, 0.36],
  BLUSH: Dye = [0.95, 0.62, 0.6],
  PEARL: Dye = [0.86, 0.78, 0.68],
  TEAL: Dye = [0.012, 0.15, 0.19],
  PLUM: Dye = [0.075, 0.014, 0.04];

// ---- the shell ----

/** Where its ribs meet, and how far from the middle of the window its edge is. */
const HINGE = -3,
  RIM = 8.15,
  LOBES = 9,
  SPREAD = 1.57;
/** How far it is from where the ribs meet to the edge, that way. */
const reach = (a: number) => {
  const up = HINGE * Math.cos(a);
  return Math.sqrt(up * up + RIM * RIM - HINGE * HINGE) - up;
};
/** A place on it, by the way from where the ribs meet, and by how far out: hollow like a dish, with a round fold to each lobe. */
const onShell = (a: number, out: number): Vec3 => {
  const fold = Math.abs(Math.cos((a / SPREAD) * LOBES * 0.5 * Math.PI)),
    far = reach(a) * out * (0.95 + 0.05 * Math.sqrt(fold));
  return [far * Math.sin(a), HINGE + far * Math.cos(a), 0.7 + 1.7 * out ** 2 + 0.75 * out * fold ** 0.7];
};
const shell = (): Mesh =>
  sheet(
    LOBES * 8,
    12,
    (u, v) => onShell((u * 2 - 1) * SPREAD, v),
    (u, v) => {
      const fold = Math.abs(Math.cos((u * 2 - 1) * LOBES * 0.5 * Math.PI));
      if (v > 0.96) return DYE.gold;
      // it is dark behind her, and pale at its edge
      return darker(mixed(TEAL, PEARL, 0.8 * rise(0.84, 1, v)), (0.25 + 0.75 * fold ** 0.6) * (0.5 + 0.5 * v));
    },
    { rough: 1.1 },
  );

// ---- the box ----

/** How high the lid is, so far from the back: it comes down to the front, for the top of it to be seen. */
const lid = (z: number) => -3.35 - 0.42 * (z - 4.4),
  FRONT = 6.6;
const DRUM = { y: -6.05, z: 4.3, r: 1.65, half: 4.8 } as const;
/** How far round from the front of the drum, and down, a pin is when it lets a tooth go; for how much of that way it has had it; and how far a pin stands out. */
const MEET = 0.76,
  TAKEN = 0.3,
  PIN = 0.4;

const box = (): Mesh =>
  mergeMeshes([
    // the top of the lid, darker to the back
    sheet(
      16,
      6,
      (u, v) => {
        const z = FRONT - (FRONT - 0.3) * v;
        return [(u - 0.5) * 19, lid(z), z];
      },
      (u, v) => darker(DYE.walnut, (0.6 + 1.4 * Math.sin(Math.PI * u) ** 2) * (1 - 0.5 * v)),
    ),
    // the front edge of it, moulded, with a line of gilt at the top and the foot
    ...(
      [
        [0.2, 0.1, 0.14, DYE.gold],
        [0.06, -0.26, 0.3, DYE.walnut],
        [0.18, -0.58, 0.09, DYE.gold],
      ] as const
    ).map(([out, y, thick, dye]) =>
      shifted(
        dyed(
          limb(
            [
              [-9.3, 0, 0],
              [9.3, 0, 0],
            ],
            thick,
            10,
          ),
          dye === DYE.gold ? dye : darker(dye, 1.3),
          dye === DYE.gold ? { metal: 1, rough: 0.8 } : {},
        ),
        0,
        lid(FRONT) + y,
        FRONT + out,
      ),
    ),
  ]);
/** What is seen past the shell, and under the lid: a lining the colour of plums. */
const lining = (): Mesh =>
  dyed(
    lathed(
      [
        [10.8, 0],
        [0, 0],
      ],
      2,
      48,
    ),
    PLUM,
  );

// ---- the drum and the comb ----

/** The steel of the comb, which is dull so as not to be brighter than she is. */
const STEEL: Dye = [0.27, 0.31, 0.38];
const TEETH = 8,
  STEP = 1.13;
const toothAt = (i: number) => (i - (TEETH - 1) / 2) * STEP;
/** The drum, about its own axle: a pin is at the comb when it has been turned one beat for each that is before it, and its own. */
function drum(): Mesh {
  const { r, half } = DRUM,
    along = (profile: Vec2[]): Mesh => shifted(lathed(profile, 0, 36), -half, 0);
  return mergeMeshes([
    metalled(
      along([
        [r, 0.3],
        [r, 2 * half - 0.3],
      ]),
      darker(DYE.brass, 0.42),
      1,
    ),
    // a hoop at each end, and the axle
    ...[0, 2 * half - 0.5].map((x) =>
      metalled(
        shifted(
          along([
            [0, 0],
            [r + 0.1, 0],
            [r + 0.26, 0.1],
            [r + 0.26, 0.4],
            [r + 0.1, 0.5],
            [0, 0.5],
          ]),
          x,
          0,
        ),
        DYE.gold,
        0.8,
      ),
    ),
    metalled(
      along([
        [0.42, -1.4],
        [0.42, 2 * half + 1.4],
      ]),
      DYE.steel,
      0.7,
    ),
    ...TUNE.map((tooth, i) =>
      tipped(
        shifted(
          dyed(
            lathed(
              [
                [0.44, 0],
                [0.4, PIN * 0.6],
                [0.24, PIN],
                [0, PIN + 0.03],
              ],
              2,
              10,
            ),
            [1, 0.94, 0.8],
          ),
          toothAt(tooth),
          0,
          r - 0.03,
        ),
        0,
        MEET - ((i + 1) / TUNE.length) * TAU,
      ),
    ),
  ]);
}
/** A tooth of the comb, from its root up, and how long it is. They are shorter the higher they are pitched, and lie back to the drum. */
const LONG = 2.3,
  LEAN = -0.66;
const tooth = (): Mesh =>
  metalled(
    carved(
      [
        [-0.44, 0],
        [0.44, 0],
        [0.4, LONG - 0.12],
        [0.28, LONG],
        [-0.28, LONG],
        [-0.4, LONG - 0.12],
      ],
      -0.1,
      0.2,
      { edge: 0.07, swell: 0, steps: 1 },
    ),
    STEEL,
    1.1,
  );
const size = (i: number) => 1 - 0.034 * i;
/** Where the end of a tooth is as it stands, which is where a pin comes to it, and where its root is. */
const TIP: Vec2 = [
    DRUM.y - (DRUM.r + PIN - 0.08) * Math.sin(MEET - TAKEN),
    DRUM.z + (DRUM.r + PIN - 0.08) * Math.cos(MEET - TAKEN) + 0.12,
  ],
  root = (i: number): Vec2 => [TIP[0] - LONG * size(i) * Math.cos(LEAN), TIP[1] - LONG * size(i) * Math.sin(LEAN)];
/** What the teeth are cut from, with its three screws. */
function back(): Mesh {
  const [[ay, az], [by, bz]] = [root(-0.6), root(TEETH - 0.4)],
    long = STEP * (TEETH + 0.2);
  return shifted(
    tipped(
      tipped(
        mergeMeshes([
          metalled(shifted(blocked(long, 1.1, -0.14, 0.34, 0.08), 0, -0.4), STEEL, 1.2),
          ...[-2.4, 0, 2.4].map((x) =>
            metalled(
              shifted(
                lathed(
                  [
                    [0.32, 0],
                    [0.3, 0.12],
                    [0, 0.2],
                  ],
                  2,
                  10,
                ),
                x,
                -0.45,
                0.2,
              ),
              DYE.brass,
              0.8,
            ),
          ),
        ]),
        2,
        Math.atan2(by - ay, long) / Math.cos(LEAN),
      ),
      0,
      LEAN,
    ),
    0,
    (ay + by) / 2,
    (az + bz) / 2,
  );
}
/** What holds the ends of the axle. */
const bearing = (x: number): Mesh =>
  shifted(
    mergeMeshes([
      metalled(tipped(blocked(1.5, 1.6, -0.35, 0.7, 0.12), 1, Math.PI / 2), DYE.brass, 1),
      dyed(shifted(tipped(blocked(1.5, 1.6, -0.3, 0.6, 0.12), 1, Math.PI / 2), 0, -1.4), DYE.walnut),
    ]),
    x,
    DRUM.y,
    DRUM.z,
  );

/** What turns the drum: a spindle down from the lid, with a thread wound on it for it to be seen to turn, to a brass box at its end. */
const spindle = (): Mesh =>
  mergeMeshes([
    metalled(
      lathed(
        [
          [0.36, 0],
          [0.36, 1.9],
        ],
        1,
        10,
      ),
      DYE.iron,
      1,
    ),
    metalled(
      limb(
        Array.from({ length: 9 }, (_, i): Vec3 => {
          const a = (i / 8) * TAU * 1.4;
          return [0.36 * Math.cos(a), (i / 8) * 1.8, 0.36 * Math.sin(a)];
        }),
        0.12,
        5,
      ),
      DYE.brass,
      0.8,
    ),
  ]);
const ENDED = DRUM.half + 1.3;
const corner = (): Mesh =>
  shifted(
    mergeMeshes([
      metalled(ball(0.72, 0.72, 0.72, 14), DYE.brass, 0.9),
      ...[1, 2].map((way) => {
        const collar = lathed(
          [
            [0.4, 0.45],
            [0.62, 0.5],
            [0.62, 0.8],
            [0.4, 0.86],
          ],
          1,
          14,
        );
        return metalled(way === 1 ? collar : tipped(collar, 2, Math.PI / 2), DYE.brass, 0.9);
      }),
      dyed(shifted(blocked(0.8, 1.6, -0.4, 0.8, 0.12), 0, -1.3), DYE.walnut),
    ]),
    ENDED,
    DRUM.y,
    DRUM.z,
  );

// ---- the dancer ----

/** A round step under her, that turns with her, with a bead to each share of it. */
const STEPPED = 0.8;
const pedestal = (): Mesh =>
  mergeMeshes([
    metalled(
      lathed(
        [
          [1.6, -0.85],
          [1.6, 0.1],
          [1.45, 0.2],
        ],
        1,
        28,
      ),
      DYE.gold,
      0.8,
    ),
    metalled(
      lathed(
        [
          [1.35, STEPPED - 0.2],
          [1.5, STEPPED - 0.12],
          [1.4, STEPPED],
          [0, STEPPED],
        ],
        1,
        28,
      ),
      DYE.gold,
      0.8,
    ),
    each(10, (i) =>
      tipped(shifted(dyed(ball(0.4, 0.42, 0.24, 8), i % 2 ? ROSE : DYE.cream), 0, 0.42, 1.3), 1, (i / 10) * TAU),
    ),
  ]);

const SKIN: Dye = [0.86, 0.55, 0.4],
  TIGHTS: Dye = [0.88, 0.66, 0.58],
  HAIR: Dye = [0.16, 0.06, 0.025];
/** A frill of so many pleats about her waist, from so far out and so high to so far out and so low. */
const frill = (pleats: number, from: Vec2, to: Vec2, dye: (v: number, up: number) => Dye): Mesh =>
  sheet(
    pleats * 5,
    5,
    (u, v) => {
      const a = u * TAU,
        out = 1 - v,
        wave = Math.cos(a * pleats) * out ** 1.5,
        r = from[0] + (to[0] - from[0]) * out ** 0.8 + 0.1 * wave;
      return [r * Math.sin(a), from[1] + (to[1] - from[1]) * out ** 1.7 + 0.24 * wave, r * Math.cos(a)];
    },
    (u, v) => dye(1 - v, Math.cos(u * TAU * pleats)),
    { rough: 1.6 },
  );
/** How much larger she is than she is made. */
const TALL = 1.14;
/** She stands on nought, on the tip of one toe, and looks to the front. */
function dancer(): Mesh {
  const HEAD = 6.75;
  const both = (make: (s: number) => Mesh) => mergeMeshes([make(-1), make(1)]);
  return mergeMeshes([
    // the leg she stands on, and the one that is drawn up to it
    dyed(
      limb(
        [
          [0, 0.55, 0],
          [0.02, 1.2, 0],
          [0.02, 1.95, 0.05],
          [0.2, 3.6, 0],
        ],
        [0.22, 0.34, 0.33, 0.52],
        12,
      ),
      TIGHTS,
    ),
    dyed(
      limb(
        [
          [-0.25, 3.5, 0],
          [-1.15, 2.95, 0.5],
          [-1.75, 2.5, 0.75],
          [-1.05, 2.1, 0.6],
          [-0.35, 1.85, 0.4],
        ],
        [0.5, 0.42, 0.35, 0.3, 0.2],
        12,
      ),
      TIGHTS,
    ),
    // her shoes
    dyed(
      limb(
        [
          [0, 0.02, 0],
          [0, 0.35, 0.02],
          [0, 0.8, 0],
        ],
        [0.17, 0.27, 0.25],
        10,
      ),
      ROSE,
    ),
    dyed(
      limb(
        [
          [-0.55, 1.93, 0.46],
          [-0.2, 1.72, 0.4],
          [0.05, 1.5, 0.38],
        ],
        [0.24, 0.25, 0.14],
        10,
      ),
      ROSE,
    ),
    // her bodice, and her shoulders and neck
    dyed(
      lathed(
        [
          [0.72, 4],
          [0.63, 4.35],
          [0.78, 4.9],
          [0.84, 5.2],
          [0.7, 5.5],
        ],
        1,
        20,
      ),
      ROSE,
    ),
    metalled(
      lathed(
        [
          [0.6, 4.22],
          [0.72, 4.28],
          [0.72, 4.42],
          [0.6, 4.48],
        ],
        1,
        20,
      ),
      DYE.gold,
    ),
    dyed(shifted(ball(0.86, 0.36, 0.62, 14), 0, 5.45), SKIN),
    dyed(
      limb(
        [
          [0, 5.4, 0],
          [0, 6.1, 0],
        ],
        [0.34, 0.3],
        10,
      ),
      SKIN,
    ),
    // her arms, in a ring over her head
    both((s) =>
      dyed(
        limb(
          [
            [0.72 * s, 5.45, 0],
            [1.75 * s, 6.25, 0.2],
            [1.75 * s, 7.8, 0.35],
            [0.95 * s, 8.95, 0.35],
            [0.28 * s, 9.2, 0.35],
          ],
          [0.31, 0.29, 0.25, 0.2, 0.15],
          9,
        ),
        SKIN,
      ),
    ),
    // her head: a round face, with her hair drawn back from it to a knot, and a gilt band
    dabbed(
      dabbed(
        dyed(shifted(ball(0.98, 1.05, 0.96, 22), 0, HEAD, 0.06), SKIN),
        [0.55, HEAD - 0.3, 0.9],
        0.42,
        [0.88, 0.26, 0.2],
        0.7,
      ),
      [-0.55, HEAD - 0.3, 0.9],
      0.42,
      [0.88, 0.26, 0.2],
      0.7,
    ),
    dyed(shifted(tipped(ball(1.06, 1.02, 1.05, 20), 0, -0.5), 0, HEAD + 0.22, -0.2), HAIR, { rough: 1.1 }),
    dyed(shifted(ball(0.5, 0.48, 0.5, 14), 0, HEAD + 1.35, -0.3), HAIR, { rough: 1.1 }),
    metalled(
      shifted(
        tipped(
          lathed(
            [
              [0.92, 0],
              [1.07, 0.03],
              [1.03, 0.2],
              [0.9, 0.2],
            ],
            1,
            22,
          ),
          0,
          -0.32,
        ),
        0,
        HEAD + 0.52,
        -0.02,
      ),
      DYE.gold,
    ),
    both((s) =>
      mergeMeshes([
        dyed(shifted(ball(0.15, 0.22, 0.1, 10), 0.37 * s, HEAD - 0.02, 0.96), DYE.ink, { rough: 0.5 }),
        dyed(
          limb(
            [
              [0.2 * s, HEAD + 0.36, 0.95],
              [0.4 * s, HEAD + 0.42, 0.9],
              [0.6 * s, HEAD + 0.34, 0.8],
            ],
            0.045,
            5,
          ),
          HAIR,
        ),
      ]),
    ),
    dyed(shifted(ball(0.09, 0.08, 0.1, 8), 0, HEAD - 0.26, 1.04), darker(SKIN, 0.9)),
    dyed(shifted(ball(0.2, 0.1, 0.1, 10), 0, HEAD - 0.5, 0.9), [0.62, 0.05, 0.05]),
  ]);
}

/** Her skirts: a pale one under, and one that is rose at its edge over it. */
const skirts = (): Mesh =>
  mergeMeshes([
    frill(13, [0.7, 3.95], [2.75, 2.55], (out, up) =>
      darker(mixed(DYE.ivory, BLUSH, 0.55), 0.75 + 0.12 * up + 0.15 * out),
    ),
    frill(16, [0.68, 4.2], [3.05, 3.05], (out, up) =>
      darker(mixed(BLUSH, ROSE, 0.25 + 0.75 * rise(0.5, 1, out)), 0.86 + 0.14 * up),
    ),
  ]);

// ---- its light ----

const BULB: Colour = [1, 0.7, 0.36];
const bulb = (): Mesh => dyed(ball(1, 1, 1, 10), [0.5, 0.5, 0.5], { glow: 1 });
/** How many there are along the front of the lid. */
const FOOTLIGHTS = 6;
/** How much of a beat a pin has a tooth for, at the end of it. */
const HAD = (TAKEN * TUNE.length) / TAU;
/** How far a tooth is out of its place, from nought to one: taken along by its pin, and then let go, when it shakes. */
const sprung = (coming: boolean, gone: boolean, at: number) =>
  (coming ? Math.max(0, (at - 1 + HAD) / HAD) : 0) + (gone ? Math.exp(-4.5 * at) * Math.cos(at * TAU * 3.5) : 0);

export const draw: Toymaker = (into, last) => {
  const { set, part, pose, show, shine } = into,
    // one that comes in over her head is kept behind the shell, or its end would look to be in her hand
    drive = shafts(into, Math.abs(Math.sin(into.shafts[0])) > 0.7 ? 0.5 : 1.3, 6);
  set(MATT, lining());
  set(VARNISH, box(), back(), bearing(-ENDED), corner());
  const roots = Array.from({ length: TEETH }, (_, i) => root(i));
  const fan = part(shell(), MATT, 1, true),
    roll = part(drum(), VARNISH, 1, true),
    comb = part(tooth(), VARNISH, TEETH, true),
    step = part(pedestal(), VARNISH, 1, true),
    she = part(dancer(), VARNISH, 1, true),
    skirt = part(skirts(), MATT, 1, true),
    down = part(spindle(), VARNISH),
    bulbs = part(bulb(), PAINT.lamp, LOBES + FOOTLIGHTS + 1, true);
  return (toy) => {
    drive(toy);
    pose(down, ENDED, DRUM.y + 0.5, DRUM.z, 0, toy.turned[0] * 2);
    const { lamps } = toy,
      bright = 0.8 + 0.5 * lamps,
      glow = 0.12 + 3 * lamps,
      beat = toy.beat(0),
      at = through(beat),
      now = Math.floor(beat);
    lit(fan, 0.75 + 0.95 * lamps, lamps);
    show(fan, 0, 0);
    lit(roll, bright, lamps);
    pose(roll, 0, DRUM.y, DRUM.z, (beat / TUNE.length) * TAU, 0);
    const pin = ((now % TUNE.length) + TUNE.length) % TUNE.length,
      before = (pin + TUNE.length - 1) % TUNE.length;
    for (let i = 0; i < TEETH; i++) {
      const coming = TUNE[pin] === i,
        gone = TUNE[before] === i,
        long = LONG * size(i),
        ring = gone ? Math.exp(-3 * at) * lamps : 0,
        lean = LEAN - TAKEN * sprung(coming, gone, at),
        y = roots[i][0],
        z = roots[i][1];
      lit(comb, bright + 1.2 * ring, lamps + ring);
      pose(comb, toothAt(i), y, z, lean, 0, 0, size(i));
      // where it is lit, the end of the one that sounds has a light on it for as long as it does
      if (ring > 0.08)
        shine(bulbs, toothAt(i), y + long * Math.cos(lean), z + long * Math.sin(lean) + 0.2, 0.62 * ring, BULB, 3.4);
    }
    const about = toy.turned[last] + 0.3;
    lit(step, bright, lamps);
    pose(step, 0, lid(4.4), 4.4, 0, about);
    lit(she, 0.85 + 0.45 * lamps, lamps);
    pose(she, 0, lid(4.4) + STEPPED, 4.4, 0, about, 0, TALL);
    lit(skirt, 0.85 + 0.45 * lamps, lamps);
    pose(skirt, 0, lid(4.4) + STEPPED, 4.4, 0, about, 0, TALL);
    // a bulb at the tip of each lobe of the shell, and a row along the edge of the lid
    for (let i = 0; i < LOBES; i++) {
      const a = (((i + 0.5) * 2) / LOBES - 1) * SPREAD,
        far = reach(a) * 0.97;
      shine(bulbs, far * Math.sin(a), HINGE + far * Math.cos(a), 3.2, 0.36, BULB, glow);
    }
    for (let i = 0; i < FOOTLIGHTS; i++)
      shine(bulbs, (i - (FOOTLIGHTS - 1) / 2) * 2.5, lid(FRONT) + 0.3, FRONT + 0.1, 0.3, BULB, glow);
  };
};
