/**
 * A clockwork railway in the snow: a tin train that runs round a line in a
 * valley, under mountains, and where there are two dials another on a line
 * within it, that goes the other way.
 *
 * All of it is on a board that leans to the player, so that a train is seen
 * from over it and from in front. Each shaft comes in to a winding house at the
 * foot of the mountains, and from there it turns a hoop of iron with brass
 * studs, which goes round between the rails of its line. The engine has hold
 * of that, as a cable car has of its cable, and so it goes as the hoop does.
 *
 * At each beat it chuffs: it hops, and once it is lit a puff goes up out of
 * its funnel and is left behind.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import {
  ball,
  blocked,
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
import { cut, each, lamp, PAINT, PALE, WARM } from '../craft';
import { finished, type Finish } from '../finishes';
import type { Colour, Pool } from '../pool';
import { part as within, type Toy } from '../toy';
import { HIGH, shafts, tinged, type Box, type Toymaker } from './box';

const TAU = Math.PI * 2;

// ---- the board, and how it lies ----

/** How far the board leans to the player, where its middle is, and how far out it goes. */
const LEAN = 0.3,
  MIDDLE = { y: 0, z: 2.55 },
  OUT = 9.5;
const C = Math.cos(LEAN),
  S = Math.sin(LEAN);
/** What was made on a flat board, laid on the one that leans. */
const laid = (mesh: Mesh): Mesh => shifted(tipped(mesh, 0, -LEAN), 0, MIDDLE.y, MIDDLE.z);

// ---- the colours ----

const SNOW: Dye = [0.62, 0.7, 0.86],
  SHADE: Dye = [0.26, 0.34, 0.54],
  ROCK: Dye = [0.05, 0.045, 0.085],
  BALLAST: Dye = [0.05, 0.043, 0.05],
  TIMBER: Dye = [0.06, 0.034, 0.024],
  LOG: Dye = [0.4, 0.19, 0.075],
  FIR: Dye = [0.03, 0.2, 0.11],
  RED: Dye = [0.72, 0.045, 0.025],
  YELLOW: Dye = [0.9, 0.46, 0.035],
  BLACK: Dye = [0.022, 0.022, 0.028];
const STEAM: Finish = { albedo: [0.5, 0.5, 0.5], roughness: 1, surface: { metal: 0, glow: 1 }, solid: false };
/** The light on the land: what is left of the day, and what there is with the lamps lit. */
const DUSK: Colour = [0.27, 0.32, 0.46],
  LIT: Colour = [0.64, 0.53, 0.42];

// ---- the land ----

/** How far out each line is, where there are two and where there is one. */
const LINES = { two: [6.45, 3.1], one: [6.3] } as const;
/** How far off the middle of a line are its rails, and the ends of its sleepers, and how high the rails are. */
const GAUGE = 0.6,
  WIDE = 1.05,
  RAIL = 0.5;

/** Unevenness that comes round to itself, from -1 to 1. */
const uneven = (a: number, r: number) =>
  0.5 * Math.sin(3 * a + 1.7 * r) + 0.3 * Math.sin(5 * a - 2.3 * r + 1) + 0.2 * Math.sin(9 * a + 3.1 * r + 2);

/** How high the ground is: a hill in the middle, drifts wherever there is no line, and a bank up to the mountains. */
function ground(lines: readonly number[], x: number, y: number): number {
  const r = Math.hypot(x, y),
    a = Math.atan2(y, x),
    inner = lines.at(-1)! - 1.2;
  return (
    (lines.length > 1 ? 0.6 : 1.3) * (1 - rise(0.3, inner, r)) +
    0.16 * uneven(a, r) * lines.reduce((k, line) => k * rise(1, 1.8, Math.abs(r - line)), 1) +
    (0.35 + 1.5 * rise(-0.1, 0.7, y / (r || 1))) * rise(7.6, 9.4, r)
  );
}
const land = (lines: readonly number[]): Mesh => {
  // it goes further out in front, where the well is wider
  const out = (u: number, v: number) => (OUT + 0.9 * rise(0, 1, -Math.sin(u * TAU))) * (1 - v);
  return sheet(
    64,
    16,
    (u, v): Vec3 => {
      const x = out(u, v) * Math.cos(u * TAU),
        y = out(u, v) * Math.sin(u * TAU);
      return [x, y, ground(lines, x, y)];
    },
    (u, v) => {
      const r = out(u, v),
        off = Math.min(...lines.map((line) => Math.abs(r - line)));
      return mixed(SHADE, SNOW, 0.35 + 0.5 * rise(0.9, 1.6, off) + 0.3 * uneven(u * TAU + 1, r * 1.3));
    },
  );
};

const oblong = (w: number, h: number): Vec2[] => [
  [-w / 2, -h / 2],
  [w / 2, -h / 2],
  [w / 2, h / 2],
  [-w / 2, h / 2],
];
/** What a line lies on: a bank of stones, and its sleepers. */
function bed(r: number): Mesh {
  const n = Math.round(r * 5.4);
  return mergeMeshes([
    dyed(
      lathed(
        [
          [r + WIDE + 0.25, -0.1],
          [r + WIDE, 0.2],
          [r - WIDE, 0.2],
          [r - WIDE - 0.25, -0.1],
        ],
        2,
        64,
      ),
      BALLAST,
    ),
    each(n, (i) => {
      const a = (i / n) * TAU;
      return shifted(
        tipped(dyed(cut(oblong(WIDE * 1.9, 0.44), 0.15, 0.17), mixed(TIMBER, LOG, 0.3 * ((i * 0.618) % 1))), 2, a),
        r * Math.cos(a),
        r * Math.sin(a),
      );
    }),
  ]);
}
const rails = (r: number): Mesh =>
  metalled(
    mergeMeshes(
      [-GAUGE, GAUGE].map((off) =>
        lathed(
          [
            [r + off + 0.1, 0.3],
            [r + off + 0.08, RAIL],
            [r + off - 0.08, RAIL],
            [r + off - 0.1, 0.3],
          ],
          2,
          72,
        ),
      ),
    ),
    DYE.steel,
    0.7,
  );
/** What takes the train round: a hoop between the rails, with studs that are seen going by. */
const hoop = (r: number): Mesh => {
  const n = Math.round(r * 2.5);
  return mergeMeshes([
    metalled(
      lathed(
        [
          [r + 0.2, 0.33],
          [r + 0.16, 0.38],
          [r - 0.16, 0.38],
          [r - 0.2, 0.33],
        ],
        2,
        64,
      ),
      DYE.iron,
      0.9,
    ),
    metalled(
      each(n, (i) => {
        const a = ((i + 0.5) / n) * TAU;
        return shifted(ball(0.14, 0.14, 0.1, 6), r * Math.cos(a), r * Math.sin(a), 0.38);
      }),
      DYE.brass,
      0.7,
    ),
  ]);
};

/**
 * A mountain, with snow on it as far down as it lies. It leans back to the player by as much as the board leans to him, so
 * that its top is not in the wall of the well.
 */
function mountain(wide: number, tall: number, seed: number): Mesh {
  return sheet(
    16,
    10,
    (u, v): Vec3 => {
      const a = u * TAU,
        // ridges run down it from its top
        ridge = 1 + 0.2 * Math.cos(4 * a + seed) + 0.12 * Math.cos(3 * a - 2 * seed),
        r = wide * (1 - v) ** 1.25 * ridge;
      return [r * Math.cos(a), r * Math.sin(a) - 0.24 * tall * v, tall * v];
    },
    (u, v) =>
      mixed(ROCK, SNOW, rise(0.3, 0.42, v + 0.11 * Math.cos(4 * u * TAU + seed) + 0.07 * Math.cos(7 * u * TAU))),
  );
}
/** They stand round the back of the valley, but for where a shaft comes in. */
const mountains = (ways: readonly number[]): Mesh =>
  mergeMeshes(
    Array.from({ length: 9 }, (_, i) => {
      const a = 0.1 + (i / 8) * (Math.PI - 0.2),
        near = Math.min(...ways.map((way) => Math.abs(way - a)));
      return near < 0.17
        ? []
        : [
            shifted(
              mountain(1.55 + 0.45 * ((i * 0.38) % 1), 2.7 + 1.5 * Math.sin(a) + 1.3 * ((i * 0.618) % 1), i * 1.9),
              8.9 * Math.cos(a),
              8.9 * Math.sin(a),
              0.4,
            ),
          ];
    }).flat(),
  );
/** What is behind them: the last of the light. */
const sky = (): Mesh =>
  sheet(
    24,
    6,
    (u, v): Vec3 => {
      const a = Math.PI * (1.1 - 1.2 * u);
      return [9.6 * Math.cos(a), 9.3 * Math.sin(a) - 0.3 - 0.12 * v * 9, 0.6 + 8.4 * v];
    },
    (_, v) => mixed([0.5, 0.24, 0.24], [0.03, 0.05, 0.16], rise(0.1, 0.75, v)),
  );

/** A fir in three skirts, with snow on each. */
const fir = (tall: number): Mesh =>
  each(3, (i) => {
    const r = tall * (0.36 - 0.09 * i),
      h = tall * 0.46;
    return shifted(
      faded(
        lathed(
          [
            [r * 0.7, -0.04 * tall],
            [r, 0],
            [r * 0.45, h * 0.45],
            [0, h],
          ],
          2,
          9,
        ),
        2,
        h * 0.2,
        h * 0.9,
        darker(FIR, 0.8 + 0.35 * i),
        SNOW,
      ),
      0,
      0,
      tall * (0.08 + 0.23 * i),
    );
  });
/** A flat pane of something that gives light: its middle, and from there half of it across and half of it up. */
type Pane = readonly [Vec3, Vec3, Vec3];
const panes = (these: readonly Pane[]): Mesh => {
  const positions: number[] = [],
    normals: number[] = [],
    indices: number[] = [];
  these.forEach(([at, u, v], i) => {
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
      long = Math.hypot(...n);
    for (const [s, t] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      positions.push(...at.map((p, k) => p + s * u[k] + t * v[k]));
      normals.push(...n.map((k) => k / long));
    }
    indices.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  return finished(
    {
      positions: Float32Array.from(positions),
      normals: Float32Array.from(normals),
      uvs: new Float32Array(these.length * 8),
      indices: Uint32Array.from(indices),
    },
    1,
    1,
    1,
  );
};
/** A house of logs with its gable to the front, and so much snow on its roof. */
const HOUSE = { w: 1.8, long: 1.5, eaves: 1.15, ridge: 2.1 } as const;
function house(): Mesh {
  const { w, long, eaves, ridge } = HOUSE,
    h = w / 2,
    slope = Math.atan2(ridge - eaves, h),
    side = Math.hypot(ridge - eaves, h) + 0.3;
  return mergeMeshes([
    // its walls, and the boards under the snow, sawn to the shape of the gable
    ...(
      [
        [0, long, LOG],
        [0.2, long + 0.44, darker(LOG, 0.4)],
      ] as const
    ).map(([out, deep, dye]) =>
      shifted(
        tipped(
          dyed(
            cut(
              out
                ? [
                    [-h - 0.24, eaves - 0.24],
                    [h + 0.24, eaves - 0.24],
                    [0, ridge + 0.03],
                  ]
                : [
                    [-h, -0.6],
                    [h, -0.6],
                    [h, eaves],
                    [0, ridge],
                    [-h, eaves],
                  ],
              0,
              out ? 0.14 : deep,
            ),
            dye,
          ),
          0,
          Math.PI / 2,
        ),
        0,
        out ? -long / 2 + 0.02 : long / 2,
      ),
    ),
    ...[-1, 1].map((s) =>
      dyed(
        shifted(
          tipped(shifted(blocked(side, long + 0.3, 0, 0.3, 0.13), (s * side) / 2, 0), 1, s * slope),
          0,
          0.02,
          ridge,
        ),
        SNOW,
      ),
    ),
    dyed(shifted(cut(oblong(0.34, 0.34), eaves, 1.25), 0.48, 0.3), ROCK),
    dyed(shifted(blocked(0.42, 0.42, eaves + 1.2, 0.16, 0.08), 0.48, 0.3), SNOW),
  ]);
}
/** What is lit of a house: a window each side of its door, and one over them. */
const houseLights = (): Mesh =>
  panes(
    (
      [
        [-0.45, 0.62, 0.26, 0.34],
        [0.45, 0.62, 0.26, 0.34],
        [0, 1.45, 0.2, 0.22],
      ] as const
    ).map(([x, z, w, h]): Pane => [
      [x, -HOUSE.long / 2 - 0.02, z],
      [w, 0, 0],
      [0, 0, h],
    ]),
  );
/** A snowman by the line, who has seen them all go by. */
const snowman = (): Mesh => {
  const white: Dye = [0.86, 0.9, 1],
    spots = (r: number, these: readonly Vec3[]) =>
      mergeMeshes(these.map((at) => dyed(shifted(ball(r, r * 0.7, r, 6), ...at), DYE.ink)));
  return mergeMeshes([
    ...(
      [
        [0.72, 0.45],
        [0.55, 1.2],
        [0.5, 1.95],
      ] as const
    ).map(([r, z]) => dyed(shifted(ball(r, r, r * 0.92, 14), 0, 0, z), white)),
    dyed(
      limb(
        Array.from({ length: 9 }, (_, i): Vec3 => {
          const a = (i / 8) * TAU;
          return [0.44 * Math.sin(a), -0.44 * Math.cos(a), 1.6];
        }),
        0.12,
        6,
      ),
      RED,
    ),
    dyed(
      limb(
        [
          [0, -0.45, 1.95],
          [0, -0.95, 1.9],
        ],
        [0.13, 0.03],
        6,
      ),
      [0.95, 0.3, 0.03],
    ),
    spots(0.09, [
      [-0.19, -0.44, 2.12],
      [0.19, -0.44, 2.12],
      [0, -0.52, 1.32],
      [0, -0.55, 1.02],
    ]),
    // his hat is on the back of his head
    dyed(
      shifted(
        tipped(
          lathed(
            [
              [0.52, 0],
              [0.52, 0.08],
              [0.33, 0.1],
              [0.32, 0.6],
              [0, 0.62],
            ],
            2,
            14,
          ),
          0,
          -0.45,
        ),
        0,
        0.2,
        2.25,
      ),
      DYE.ink,
    ),
  ]);
};
/** Where a thing stands on the ground, how large it is, and which way it faces. */
type Place = readonly [x: number, y: number, size: number, turn: number];

/** The lamps along the line: how many there are, how far out, and how high. */
const POSTS = { n: 7, up: 1.5 } as const;
const post = (i: number, out: number): Vec2 => {
  const a = ((i + 0.5) / POSTS.n) * TAU - Math.PI / 2;
  return [out * Math.cos(a), out * Math.sin(a)];
};

/** Where each fir is, and how tall: those outside the line, and those within it. */
const ROUND = [
  [8.1, -3.6, 2.1],
  [6.7, -5.7, 1.7],
  [-7.9, -3.9, 2.2],
  [-8.6, -2.2, 1.7],
  [-6.4, -6.1, 1.6],
  [8.6, -1.9, 1.7],
] as const;
const FIRS = {
  two: [[-1.25, 0.75, 2], [-0.15, 1.35, 1.7], [1.3, 0.75, 1.5], ...ROUND],
  one: [[-2.2, 1.2, 2.6], [-1.1, 2.4, 2.4], [0.4, 3.2, 2.2], [-3.2, 0, 2.1], [2.9, 1.8, 2.3], ...ROUND],
} as const;

// ---- a train, which goes along x with the rails at nought ----

/** A roof bent over from side to side. */
const roof = (from: number, to: number, half: number, z: number, tall: number, dye: Dye): Mesh => {
  const mid = (from + to) / 2,
    long = (to - from) / 2;
  return mergeMeshes([
    sheet(
      6,
      10,
      (u, v): Vec3 => {
        const a = (v - 0.5) * Math.PI,
          end = 1 - 0.35 * Math.abs(2 * u - 1) ** 6;
        return [mid + (2 * u - 1) * long, half * Math.sin(a) * (0.94 + 0.06 * end), z + tall * Math.cos(a) * end];
      },
      () => dye,
    ),
    dyed(shifted(blocked(long * 2, half * 2, z - 0.14, 0.16, 0.06, 0.2), mid, 0), dye),
  ]);
};
/** Its boiler, how far it goes and how high its middle is; its funnel; and its wheels. */
const BOILER = { from: -0.5, to: 1.85, r: 0.88, z: 1.6 },
  FUNNEL = { x: 1.2, top: 3.4 },
  WHEEL = 0.62,
  WHEELS = [-0.95, 0.55] as const,
  ENGINE = 2;
const along = (profile: Vec2[], around = 18): Mesh => lathed(profile, 0, around);
function engine(dye: Dye): Mesh {
  const { from, to, r, z } = BOILER;
  return mergeMeshes([
    // the frame, the plate over its wheels, and a plough for the snow
    dyed(shifted(blocked(3.6, 1.2, 0.35, 0.45, 0.1), -0.1, 0), BLACK),
    dyed(shifted(blocked(3.8, 1.84, 0.84, 0.16, 0.06), -0.05, 0), darker(dye, 0.6)),
    sheet(
      10,
      4,
      (u, v): Vec3 => {
        const y = (2 * u - 1) * (0.98 - 0.14 * v);
        return [2.55 - 0.55 * Math.abs(y) - 0.45 * v ** 1.6, y, 0.02 + 0.72 * v];
      },
      (_, v) => mixed(darker(dye, 0.7), DYE.gold, rise(0.7, 0.8, v)),
    ),
    // the boiler, the bands round it, and the black box at its front with a door in it
    dyed(
      shifted(
        along([
          [r, 0],
          [r, to - from - 0.3],
        ]),
        from,
        0,
        z,
      ),
      dye,
    ),
    ...[0.02, 0.95, 1.85].map((x) =>
      metalled(
        shifted(
          along([
            [r + 0.02, 0],
            [r + 0.06, 0.03],
            [r + 0.06, 0.15],
            [r + 0.02, 0.18],
          ]),
          from + x,
          0,
          z,
        ),
        DYE.gold,
        0.7,
      ),
    ),
    dyed(
      shifted(
        along([
          [r - 0.02, 0],
          [r - 0.06, 0.3],
          [r - 0.2, 0.42],
          [0.35, 0.5],
          [0, 0.52],
        ]),
        to - 0.32,
        0,
        z,
      ),
      BLACK,
    ),
    // the funnel, and the dome
    dyed(
      shifted(
        lathed(
          [
            [0.4, 0],
            [0.3, 0.25],
            [0.34, 0.7],
            [0.62, 1.05],
          ],
          2,
          14,
        ),
        FUNNEL.x,
        0,
        FUNNEL.top - 1.2,
      ),
      BLACK,
    ),
    metalled(
      shifted(
        lathed(
          [
            [0.62, 0],
            [0.7, 0.07],
            [0.66, 0.2],
            [0.44, 0.17],
            [0.3, -0.1],
          ],
          2,
          14,
        ),
        FUNNEL.x,
        0,
        FUNNEL.top - 0.16,
      ),
      DYE.gold,
      0.7,
    ),
    metalled(shifted(ball(0.4, 0.4, 0.5, 12), 0.25, 0, z + r), DYE.gold, 0.7),
    // the cab, with its own roof
    dyed(shifted(blocked(1.5, 1.8, 0.9, 1.6, 0.12), -1.2, 0), dye),
    roof(-2.15, -0.25, 1.08, 2.5, 0.45, dye),
  ]);
}
/** The windows of the cab, two to a side and two that look forward. */
const cabLights = (): Mesh =>
  panes([
    ...[-1, 1].map((s): Pane => [
      [-1.2, 0.92 * s, 1.95],
      [-0.42 * s, 0, 0],
      [0, 0, 0.3],
    ]),
    ...[-0.5, 0.5].map((y): Pane => [
      [-0.43, y, 2.12],
      [0, 0.2, 0],
      [0, 0, 0.2],
    ]),
  ]);
/** Two wheels on an axle, along y. */
const axle = (dye: Dye): Mesh =>
  mergeMeshes(
    [-1, 1].flatMap((s) => {
      const put = (mesh: Mesh) => shifted(tipped(mesh, 0, (-s * Math.PI) / 2), 0, s * 0.72);
      return [
        metalled(
          put(
            lathed(
              [
                [WHEEL, 0],
                [WHEEL, 0.2],
                [WHEEL - 0.12, 0.22],
                [WHEEL - 0.14, 0.1],
              ],
              2,
              16,
            ),
          ),
          DYE.steel,
          0.8,
        ),
        dyed(
          put(
            lathed(
              [
                [WHEEL - 0.1, 0.1],
                [0, 0.12],
              ],
              2,
              12,
            ),
          ),
          darker(dye, 0.4),
        ),
        dyed(put(each(5, (i) => tipped(shifted(cut(oblong(0.5, 0.13), 0.1, 0.08), 0.27, 0), 2, (i / 5) * TAU))), dye),
        metalled(
          put(
            lathed(
              [
                [0.16, 0.1],
                [0.14, 0.28],
                [0, 0.28],
              ],
              2,
              8,
            ),
          ),
          DYE.gold,
        ),
      ];
    }),
  );
/** The rod that ties the wheels of a side together, for both sides, by the pin of the first. */
const PIN = 0.34;
const rods = (): Mesh =>
  metalled(
    each(2, (i) => {
      const y = i ? 1.02 : -1.02;
      return mergeMeshes([
        limb(
          [
            [WHEELS[0], y, 0],
            [WHEELS[1], y, 0],
          ],
          0.09,
          6,
        ),
        ...WHEELS.map((x) => shifted(ball(0.15, 0.1, 0.15, 8), x, y)),
      ]);
    }),
    DYE.steel,
    0.7,
  );

const COACH = 2.8;
/** A carriage: its body, a cream band for its windows, and a roof with a lantern along the top of it, whose panes are lit too. */
function coach(dye: Dye): Mesh {
  const half = COACH / 2;
  return mergeMeshes([
    dyed(blocked(COACH - 0.3, 1.3, 0.35, 0.4, 0.08), BLACK),
    dyed(blocked(COACH, 1.8, 0.6, 0.6, 0.1), dye),
    dyed(blocked(COACH - 0.06, 1.74, 1.1, 0.95, 0.1), DYE.cream),
    roof(-half - 0.08, half + 0.08, 1, 2.05, 0.42, dye),
    dyed(blocked(COACH - 0.7, 0.84, 2.3, 0.4, 0.05), darker(dye, 0.5)),
    dyed(blocked(COACH - 0.5, 1.04, 2.7, 0.16, 0.08), dye),
    ...[-1, 1].flatMap((s) =>
      [-0.85, 0.85].map((x) =>
        dyed(
          shifted(
            tipped(
              lathed(
                [
                  [0.42, 0],
                  [0.42, 0.2],
                  [0, 0.24],
                ],
                2,
                12,
              ),
              0,
              (-s * Math.PI) / 2,
            ),
            x,
            s * 0.7,
            0.42,
          ),
          BLACK,
        ),
      ),
    ),
  ]);
}
const coachLights = (): Mesh =>
  panes(
    [-1, 1].flatMap((s) => [
      ...[-0.88, 0, 0.88].map((x): Pane => [
        [x, 0.885 * s, 1.58],
        [-0.33 * s, 0, 0],
        [0, 0, 0.34],
      ]),
      [
        [0, 0.43 * s, 2.55],
        [-0.95 * s, 0, 0],
        [0, 0, 0.13],
      ] satisfies Pane,
    ]),
  );

// ---- where all of it is ----

/** How many beats a puff lasts, and so how many of a train's there can be. */
const PUFFS = 3;
/** How far off the board one may go up where the board is so far down the plate, for it to stay under the plate's face. */
const ceiling = (y: number, size: number) => (HIGH - size - MIDDLE.z + S * y) / C;
/** How far a train is off its rails at so much of a beat: a hop as it chuffs. */
const hop = (at: number) => (at < 0.4 ? Math.sin((at / 0.4) * Math.PI) : 0);

/** Puts a thing on the board: `a` round on it, `b` about its own axles, and `up` off it. */
function put({ pose }: Box, pool: Pool, x: number, y: number, up: number, a: number, b: number, scale: number) {
  const ca = Math.cos(a),
    sa = Math.sin(a),
    cb = Math.cos(b),
    sb = Math.sin(b),
    down = S * sa * cb + C * sb;
  pose(
    pool,
    x,
    MIDDLE.y + C * y + S * up,
    MIDDLE.z - S * y + C * up,
    Math.atan2(-S * ca, C * cb - S * sa * sb),
    Math.asin(Math.min(1, Math.max(-1, down))),
    Math.atan2(C * sa * cb - S * sb, ca * cb),
    scale,
  );
}
/** The same for what gives light, so bright. */
function light(
  box: Box,
  pool: Pool,
  x: number,
  y: number,
  up: number,
  a: number,
  b: number,
  scale: number,
  [red, green, blue]: Colour,
  bright: number,
) {
  tinged(pool, red * bright, green * bright, blue * bright);
  put(box, pool, x, y, up, a, b, scale);
}

export const draw: Toymaker = (box, last) => {
  const { set, part } = box,
    two = last > 0,
    lines: readonly number[] = two ? LINES.two : LINES.one,
    size = two ? [0.95, 0.84] : [1.05],
    middle: Place = two ? [0.1, -0.35, 1.05, 0.12] : [0.5, -0.9, 1.7, 0.12],
    houses: Place[] = [
      middle,
      ...box.shafts.map((a): Place => [8.45 * Math.cos(a), 8.45 * Math.sin(a), 1.15, 0.5 * Math.cos(a)]),
    ],
    drive = shafts(box, 2.2, 8.4),
    between = two ? (lines[0] + lines[1]) / 2 : lines[0] - 1.7,
    posts = Array.from({ length: POSTS.n }, (_, i) => post(i, between));
  /** Something put on the ground, so large and so far round. */
  const placed = (mesh: Mesh, [x, y, scale, turn]: Place): Mesh =>
    shifted(tipped(sized(mesh, scale), 2, turn), x, y, ground(lines, x, y));
  set(
    VARNISH,
    laid(
      mergeMeshes([
        ...lines.map(rails),
        ...posts.map(([x, y]) =>
          dyed(
            shifted(
              lathed(
                [
                  [0.22, 0],
                  [0.09, 0.2],
                  [0.07, POSTS.up],
                ],
                2,
                6,
              ),
              x,
              y,
            ),
            BLACK,
          ),
        ),
      ]),
    ),
  );

  const LIVERY = [RED, YELLOW],
    // the land and all that is snowed on, which is one thing to draw, since the light on it changes
    valley = part(
      mergeMeshes([
        sky(),
        laid(
          mergeMeshes([
            land(lines),
            ...lines.map(bed),
            mountains(box.shafts),
            ...houses.map((at) => placed(house(), at)),
            placed(snowman(), [-2.9, -8.6, 0.95, 0.2]),
            ...FIRS[two ? 'two' : 'one'].map(([x, y, tall]) => placed(fir(tall), [x, y, 1, x])),
          ]),
        ),
      ]),
      MATT,
      1,
      true,
    ),
    daylight: [number, number, number] = [0, 0, 0],
    hoops = lines.map((r) => part(hoop(r), VARNISH)),
    engines = lines.map((_, i) => part(engine(LIVERY[i]), VARNISH)),
    coaches = lines.map((_, i) => part(coach(LIVERY[i]), VARNISH, 2)),
    axles = lines.map((_, i) => part(axle(LIVERY[i]), VARNISH, 2)),
    ties = part(rods(), VARNISH, lines.length),
    cabs = part(cabLights(), PAINT.lamp, lines.length, true),
    windows = part(coachLights(), PAINT.lamp, 2 * lines.length, true),
    heads = part(tipped(lamp(), 1, Math.PI / 2), PAINT.lamp, lines.length, true),
    // all that is lit and stands still: the lamps on their posts, and the windows of the houses
    lit = part(
      laid(
        mergeMeshes([
          ...posts.map(([x, y]) => shifted(finished(ball(0.34, 0.34, 0.34, 10), 1, 1, 1), x, y, POSTS.up + 0.2)),
          ...houses.map((at) => placed(houseLights(), at)),
        ]),
      ),
      PAINT.lamp,
      1,
      true,
    ),
    puffs = part(dyed(ball(1, 1, 1, 12), [0.85, 0.86, 0.9], { glow: 0.55 }), STEAM, PUFFS * lines.length);

  const goes = (toy: Toy, i: number) => {
    const r = lines[i],
      k = size[i],
      way = toy.facing[i],
      // the two set off well apart
      a = toy.turned[i] + 0.9 + i * 2.4,
      beat = toy.beat(i),
      up = RAIL + 0.22 * hop(within(beat)),
      nod = -0.09 * hop(within(beat)),
      // along its line and not out from the middle, and with its front the way it should go
      on = (way * Math.PI) / 2,
      x = r * Math.cos(a),
      y = r * Math.sin(a),
      rolled = (way * (toy.turned[i] * r)) / (WHEEL * k);
    put(box, hoops[i], 0, 0, 0, a, 0, 1);
    put(box, engines[i], x, y, up, a + on, nod, k);
    light(box, cabs, x, y, up, a + on, nod, k, WARM, 0.03 + 3 * toy.lamps);
    const ca = Math.cos(a + on),
      sa = Math.sin(a + on);
    for (let j = 0; j < WHEELS.length; j++)
      put(box, axles[i], x + WHEELS[j] * k * ca, y + WHEELS[j] * k * sa, up + WHEEL * k, a + on, rolled, k);
    const pin = PIN * k * Math.cos(rolled);
    put(box, ties, x + pin * ca, y + pin * sa, up + (WHEEL - PIN * Math.sin(rolled)) * k, a + on, 0, k);
    // the lamp on the front of its boiler
    light(
      box,
      heads,
      x + 1.98 * k * ca,
      y + 1.98 * k * sa,
      up + BOILER.z * k,
      a + on,
      0,
      0.42 * k,
      PALE,
      0.1 + 3 * toy.lamps,
    );
    for (let j = 0; j < 2; j++) {
      const b = a - (way * k * (ENGINE + 0.4 + COACH / 2 + j * (COACH + 0.3))) / r,
        u = r * Math.cos(b),
        v = r * Math.sin(b);
      put(box, coaches[i], u, v, RAIL, b + on, 0, k);
      light(box, windows, u, v, RAIL, b + on, 0, k, WARM, 0.03 + 3 * toy.lamps);
    }
    if (toy.lamps)
      for (let j = 0; j < PUFFS; j++) {
        const age = within(beat) + j,
          // where its funnel was at that beat
          b = a - (way * age * TAU) / 8,
          f = (FUNNEL.x * k) / r,
          full = Math.min(1, age * 5) * (1 - rise(1.6, PUFFS, age)) * toy.lamps,
          large = Math.max(0.001, (0.42 + 0.22 * age) * full * k * k),
          v = r * Math.sin(b + way * f);
        put(
          box,
          puffs,
          r * Math.cos(b + way * f),
          v,
          Math.min(ceiling(v, large), RAIL + (FUNNEL.top + 0.3) * k + Math.min(1.5, age)),
          0,
          0,
          large,
        );
      }
  };
  return (toy) => {
    drive(toy);
    for (let k = 0; k < 3; k++) daylight[k] = DUSK[k] + (LIT[k] - DUSK[k]) * toy.lamps;
    box.shine(valley, 0, 0, 0, 1, daylight, 1);
    box.shine(lit, 0, 0, 0, 1, WARM, 0.07 + 3 * toy.lamps);
    for (let i = 0; i <= last; i++) goes(toy, i);
  };
};
