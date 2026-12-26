/**
 * A lighthouse on its rock, at night. Its dial turns a spindle that stands in
 * the tower, seen at the door, and on the head of that is the lens: a drum
 * with a way out for the light at the front of it and another at the back. So
 * there are two beams, which go round with it: long as they go by, and short
 * as they come to us and go from us. Twice to a turn, one comes straight at us,
 * and that is the flash, and the beat that is heard.
 *
 * The sea is three rows of carved waves, each carried round on a crank, the
 * next always half a turn behind, so that they roll as they come in. They are
 * the other dial's, where there is another. At each beat of it a sea breaks
 * on the rock.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, SURFACE_VERTEX, type Mesh } from 'artshape-render/mesh/types';
import {
  ball,
  blocked,
  carved,
  darker,
  DYE,
  dyed,
  lathed,
  limb,
  MATT,
  metalled,
  mixed,
  POURED,
  rise,
  sheet,
  shifted,
  tipped,
  VARNISH,
  type Dye,
} from '../carve';
import { each, PAINT } from '../craft';
import { finished, type Finish } from '../finishes';
import { part as share } from '../toy';
import type { Toymaker } from './box';

const TAU = Math.PI * 2;

/** Painted by where on it each place is, and which way that faces. */
function painted(mesh: Mesh, dye: (at: Vec3, faces: Vec3) => Dye): Mesh {
  dyed(mesh, DYE.ivory);
  const { positions: p, normals: n } = mesh,
    s = mesh.surface!;
  for (let v = 0; v < p.length; v += 3) {
    const to = dye([p[v], p[v + 1], p[v + 2]], [n[v], n[v + 1], n[v + 2]]);
    for (let i = 0; i < 3; i++) s[(v / 3) * SURFACE_VERTEX + i] = to[i] * 2;
  }
  return mesh;
}

// ---- the night ----

const ZENITH: Dye = [0.007, 0.016, 0.062],
  HORIZON: Dye = [0.03, 0.11, 0.17],
  UNDER: Dye = [0.02, 0.014, 0.012];
/** How high the sky is off the floor, so far out: nearly flat, and brought forward at its edge. */
const bowled = (r: number) => 0.15 + 2.2 * (r / 9) ** 3;
const sky = (): Mesh =>
  painted(
    lathed(
      Array.from({ length: 11 }, (_, i): Vec2 => {
        const r = 9.2 * (1 - i / 10);
        return [r, bowled(r)];
      }),
      2,
      48,
    ),
    ([, y]) => mixed(mixed(HORIZON, ZENITH, rise(-4.5, 2.5, y)), UNDER, rise(-7, -8, y)),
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
/** Where the stars are and how large, clear of the beams. */
const STARS: readonly Vec3[] = [
  [-6.4, 0.9, 0.5],
  [-4.2, 2.1, 0.32],
  [-7.6, 2.6, 0.3],
  [-4.9, -0.9, 0.3],
  [4.4, 1.7, 0.42],
  [6.6, 0.3, 0.32],
  [7.5, 2.3, 0.44],
  [-3.4, 8.3, 0.36],
  [2.6, 8.7, 0.44],
  [5.2, 7.6, 0.3],
  [-5.8, 7, 0.44],
];

// ---- the tower ----

/** Where the tower stands, where its foot and its gallery are, and where the middle of its light is. */
const DEEP = 4.4,
  FOOT = -4.6,
  GALLERY = 2.5,
  LIGHT = 3.95;
const wide = (y: number) => 1.42 + 0.95 * (1 - rise(FOOT - 1, GALLERY + 1.5, y)) ** 1.25;
const RED: Dye = [0.62, 0.05, 0.03],
  WHITE: Dye = [0.84, 0.79, 0.67];
const BANDS = 5;
const tower = (): Mesh => {
  const band = (i: number): Mesh => {
    const [from, to] = [0, 1].map((k) => FOOT + ((GALLERY - FOOT) * (i + k)) / BANDS);
    return dyed(
      lathed(
        Array.from({ length: 4 }, (_, k): Vec2 => {
          const y = from + ((to - from) * k) / 3;
          return [wide(y), y];
        }),
        1,
        32,
      ),
      i % 2 ? WHITE : RED,
    );
  };
  const brass = (profile: Vec2[], around = 28, dye: Dye = DYE.brass) => metalled(lathed(profile, 1, around), dye, 0.8);
  return shifted(
    mergeMeshes([
      ...Array.from({ length: BANDS }, (_, i) => band(i)),
      // what the gallery stands out on, its floor, and its rail
      dyed(
        lathed(
          [
            [wide(GALLERY - 0.5) - 0.02, GALLERY - 0.55],
            [2.05, GALLERY],
            [2.2, GALLERY + 0.06],
            [2.2, GALLERY + 0.3],
            [1.2, GALLERY + 0.32],
          ],
          1,
          32,
        ),
        darker(DYE.walnut, 0.9),
      ),
      brass([
        [2.1, GALLERY + 0.86],
        [2.2, GALLERY + 0.92],
        [2.1, GALLERY + 0.98],
        [2.02, GALLERY + 0.92],
        [2.1, GALLERY + 0.86],
      ]),
      each(12, (i) => {
        const a = ((i + 0.5) / 12) * TAU;
        return metalled(
          limb(
            [
              [2.1 * Math.cos(a), GALLERY + 0.2, 2.1 * Math.sin(a)],
              [2.1 * Math.cos(a), GALLERY + 0.95, 2.1 * Math.sin(a)],
            ],
            0.065,
            5,
          ),
          DYE.brass,
        );
      }),
      // the posts of the lantern, and what it stands on
      dyed(
        lathed(
          [
            [1.3, GALLERY + 0.3],
            [1.3, GALLERY + 0.62],
            [1.05, GALLERY + 0.66],
          ],
          1,
          24,
        ),
        RED,
      ),
      each(8, (i) => {
        const a = ((i + 0.5) / 8) * TAU;
        return metalled(
          limb(
            [
              [1.24 * Math.cos(a), GALLERY + 0.6, 1.24 * Math.sin(a)],
              [1.24 * Math.cos(a), LIGHT + 1.02, 1.24 * Math.sin(a)],
            ],
            0.075,
            5,
          ),
          DYE.brass,
        );
      }),
      // its cap, which is seen from beneath, with a ball on it
      dyed(
        lathed(
          [
            [1.1, LIGHT + 0.98],
            [1.55, LIGHT + 0.98],
            [1.68, LIGHT + 1.08],
            [1.55, LIGHT + 1.3],
            [1.2, LIGHT + 1.85],
            [0.6, LIGHT + 2.3],
            [0.2, LIGHT + 2.5],
          ],
          1,
          28,
        ),
        RED,
      ),
      brass(
        [
          [0.2, LIGHT + 2.42],
          [0.26, LIGHT + 2.55],
          [0.12, LIGHT + 2.62],
          [0.33, LIGHT + 2.8],
          [0.36, LIGHT + 2.95],
          [0.25, LIGHT + 3.15],
          [0.06, LIGHT + 3.3],
          [0.03, LIGHT + 3.75],
        ],
        14,
        DYE.gold,
      ),
      doorway(),
      ...PANES.map((y) => windowFrame(y)),
    ]),
    0,
    0,
    DEEP,
  );
};

/** How high the windows up the tower are. */
const PANES = [-0.35, 1.55] as const;
/** The outline of a way in with a round head: so wide, and so high to where it begins to be round. */
const arch = (w: number, h: number): Vec2[] => [
  [-w / 2, 0],
  [w / 2, 0],
  ...Array.from({ length: 9 }, (_, i): Vec2 => [
    (w / 2) * Math.cos((i / 8) * Math.PI),
    h + (w / 2) * Math.sin((i / 8) * Math.PI),
  ]),
];
/** Half as thick as it is round, along the line of an arch. */
const arched = (w: number, h: number, y: number, z: number, thick: number): Mesh =>
  limb(
    [...arch(w, h).slice(1), arch(w, h)[0]].map(([x, up]): Vec3 => [x, y + up, z]),
    thick,
    7,
  );
const DOOR = { w: 1.5, h: 1.35, y: FOOT + 0.25 } as const;
const doorway = (): Mesh => {
  const face = wide(DOOR.y) + 0.02;
  return mergeMeshes([
    dyed(shifted(carved(arch(DOOR.w, DOOR.h), face - 0.4, 0.42, { edge: 0.02, swell: 0 }), 0, DOOR.y), DYE.soot),
    metalled(arched(DOOR.w, DOOR.h, DOOR.y, face + 0.12, 0.17), DYE.brass, 0.8),
  ]);
};
const windowFrame = (y: number): Mesh => metalled(arched(0.7, 0.55, y, wide(y) + 0.04, 0.11), DYE.brass, 0.8);

/** The spindle, as much of it as is seen at the door: iron, with a brass thread wound on it. */
const SPINDLE = 0.34;
const spindle = (): Mesh => {
  const long = DOOR.h + DOOR.w / 2;
  return mergeMeshes([
    metalled(
      lathed(
        [
          [SPINDLE, 0],
          [SPINDLE, long],
        ],
        1,
        12,
      ),
      DYE.iron,
      1,
    ),
    metalled(
      limb(
        Array.from({ length: 13 }, (_, i): Vec3 => {
          const a = (i / 12) * TAU * 1.5;
          return [SPINDLE * Math.cos(a), (i / 12) * long, SPINDLE * Math.sin(a)];
        }),
        0.12,
        5,
      ),
      DYE.brass,
      0.8,
    ),
  ]);
};

/** The lens, about nought: a drum round the lamp, shut at each side, with a ring of glass before each way out of it. */
const lens = (): Mesh => {
  const plate = (from: number) =>
    sheet(
      6,
      1,
      (u, v) => {
        const a = from + (u - 0.5) * 1.5;
        return [0.92 * Math.sin(a), -0.72 + 1.44 * v, 0.92 * Math.cos(a)];
      },
      () => DYE.brass,
      { metal: 1, rough: 0.9 },
    );
  const hoop = (y: number) =>
    metalled(
      lathed(
        [
          [0.9, y - 0.1],
          [1, y],
          [0.9, y + 0.1],
        ],
        1,
        18,
      ),
      DYE.gold,
      0.8,
    );
  const eye = (way: number) =>
    metalled(
      shifted(
        lathed(
          [
            [0.62, -0.06],
            [0.7, 0.05],
            [0.55, 0.12],
          ],
          2,
          16,
        ),
        0,
        0,
        way * 0.8,
      ),
      DYE.gold,
      0.8,
    );
  return mergeMeshes([plate(Math.PI / 2), plate(-Math.PI / 2), hoop(-0.72), hoop(0.72), eye(1), eye(-1)]);
};

// ---- the light ----

/**
 * What only gives light, and takes next to none: it is so many times as bright as its colour, and that is as dark as can be.
 * Nothing here can be seen through, so where a light comes to nothing it has to be as the night is seen behind it.
 */
const STRONG = 40,
  LIGHTED: Finish = { albedo: [0.5, 0.5, 0.5], roughness: 1, surface: { metal: 1, glow: STRONG } };
const GLARE: Dye = [1, 0.8, 0.46],
  /** The night to the left of the tower's head and to the right of it, with the lamps out and with them lit. */
  DARK: readonly [Dye, Dye] = [
    [0.045, 0.047, 0.082],
    [0.032, 0.034, 0.06],
  ],
  LIT: readonly [Dye, Dye] = [
    [0.053, 0.056, 0.096],
    [0.04, 0.042, 0.079],
  ];
/** Lit by so much at each place as `at` says, over the night behind it. */
function lit(mesh: Mesh, night: Dye, much: number, at: (x: number, y: number) => number): Mesh {
  painted(mesh, ([x, y]) => darker(mixed(night, darker(GLARE, much), at(x, y)), 1 / STRONG));
  for (let v = 0; v < mesh.positions.length / 3; v++) mesh.surface![v * SURFACE_VERTEX + 7] = 1;
  return mesh;
}
/** A beam along x from the lantern, as long as this, and spreading; it is brightest along its middle and by the lantern. */
const REACH = 8.6,
  /** How far there is to the front of it, and to the back. */
  DEPTH = 4,
  NEAR = 0.9;
const spread = (x: number) => 0.62 + 1.35 * ((x - NEAR) / (REACH - NEAR));
const beam = (night: Dye, much: number): Mesh =>
  lit(
    sheet(12, 10, (u, v) => {
      const x = NEAR + (REACH - NEAR) * u;
      return [x, (2 * v - 1) * spread(x), 0];
    }),
    night,
    much,
    (x, y) => {
      const t = (x - NEAR) / (REACH - NEAR);
      return Math.max(0, 1 - t) ** 2.2 * Math.max(0, 1 - (y / spread(x)) ** 2) ** 2.4;
    },
  );
/** The glare round the lantern, about nought and as far out as one. */
const halo = (): Mesh =>
  lit(
    lathed(
      Array.from({ length: 7 }, (_, i): Vec2 => [1 - i / 6, 0]),
      2,
      28,
    ),
    mixed(LIT[0], LIT[1], 0.5),
    2,
    (x, y) => (1 - Math.min(1, Math.hypot(x, y))) ** 2.6,
  );

// ---- the rock ----

/** Hewn: every face of it flat, and its corners knocked in and out by where they are. */
function boulder(x: number, y: number, z: number, rx: number, ry: number, rz: number, around = 9): Mesh {
  const whole = ball(rx, ry, rz, around),
    { positions: p, indices } = whole,
    positions = new Float32Array(indices.length * 3),
    normals = new Float32Array(indices.length * 3);
  const knock = (i: number) => {
    const [a, b, c] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]].map((v) => Math.round(v * 50) / 50),
      n = Math.sin(a * 12.9 + b * 78.2 + c * 37.7 + x * 5.1) * 43758.5;
    return 0.8 + 0.34 * (n - Math.floor(n));
  };
  for (let t = 0; t < indices.length; t += 3) {
    const q = [0, 1, 2].map((k): Vec3 => {
        const i = indices[t + k],
          m = knock(i);
        return [p[i * 3] * m, p[i * 3 + 1] * m, p[i * 3 + 2] * m];
      }),
      [u, v] = [1, 2].map((k) => q[k].map((w, j) => w - q[0][j])),
      n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
      long = Math.hypot(...n) || 1,
      out = n[0] * q[0][0] + n[1] * q[0][1] + n[2] * q[0][2] < 0 ? -1 : 1;
    q.forEach((at, k) => {
      positions.set([at[0] + x, at[1] + y, at[2] + z], (t + k) * 3);
      normals.set(
        n.map((w) => (w / long) * out),
        (t + k) * 3,
      );
    });
  }
  const mesh = finished({
    positions,
    normals,
    uvs: new Float32Array(indices.length * 2),
    indices: Uint32Array.from(indices, (_, i) => i),
  });
  return painted(mesh, ([, at], [, up, front]) =>
    mixed(
      mixed(darker(DYE.stone, 0.55), [0.42, 0.38, 0.33], rise(-0.3, 0.9, up * 0.8 + front * 0.35)),
      // wet and weedy at the foot
      [0.02, 0.05, 0.045],
      rise(-5.2, -6.6, at),
    ),
  );
}
const rock = (): Mesh =>
  mergeMeshes([
    boulder(0, -6.3, DEEP, 4.3, 2.1, 2.9, 14),
    boulder(-3.7, -6.1, DEEP + 0.7, 1.9, 1.5, 1.8),
    boulder(4.3, -6, DEEP + 0.2, 2.5, 1.6, 2, 11),
    boulder(-1.7, -6.1, DEEP + 2, 1.5, 1.1, 1.1),
    boulder(2.1, -6.2, DEEP + 2.1, 1.7, 1.2, 1.1),
    boulder(-6, -6.9, DEEP, 1.4, 1.1, 1.3),
  ]);

/** The keeper's cottage, with its foot on the rock. */
const HOUSE = { x: 4.35, y: -4.75, z: DEEP + 0.7 } as const;
const cottage = (): Mesh => {
  const slate: Dye = [0.075, 0.095, 0.125],
    gable: Vec2[] = [
      [-1.05, 0],
      [1.05, 0],
      [1.05, 1.5],
      [0, 2.45],
      [-1.05, 1.5],
    ];
  // its long side is to us: walls, two slopes of a roof that comes out past them, and a chimney
  return shifted(
    tipped(
      mergeMeshes([
        dyed(shifted(blocked(2.9, 1.6, 0, 1.05, 0.08), 0, 0.8), WHITE),
        dyed(
          shifted(tipped(carved(gable, 0, 2.9, { edge: 0.05, swell: 0 }), 1, Math.PI / 2), -1.45, 0, 0),
          darker(WHITE, 0.8),
        ),
        sheet(
          8,
          6,
          (u, v) => [3.4 * (u - 0.5), 1.38 + 1.12 * v, 1.32 * (1 - v) + 0.06],
          (_, v) => darker(slate, (v * 6) % 1 < 0.5 ? 0.8 : 1.35),
        ),
        dyed(shifted(blocked(3.4, 0.16, 0, 1.4, 0.05), 0, 1.36), darker(slate, 0.8)),
        dyed(shifted(blocked(0.55, 1.1, -0.3, 0.6, 0.06), 0.95, 2.6), [0.4, 0.15, 0.08]),
        dyed(shifted(blocked(0.7, 0.2, -0.36, 0.72, 0.05), 0.95, 3.1), [0.3, 0.11, 0.06]),
        metalled(shifted(arched(0.78, 0.5, 0.42, 1.1, 0.1), -0.62, 0), DYE.brass, 0.8),
        dyed(shifted(blocked(0.62, 1.1, 1, 0.1, 0.05), 0.72, 0.58), [0.05, 0.16, 0.15]),
      ]),
      1,
      -0.22,
    ),
    HOUSE.x,
    HOUSE.y,
    HOUSE.z,
  );
};

// ---- the sea ----

const TROUGH: Dye = [0.002, 0.014, 0.04],
  SWELL: Dye = [0.004, 0.13, 0.24],
  GLINT: Dye = [0.02, 0.44, 0.52],
  FOAM: Dye = [0.82, 0.88, 0.85];
/** Less varnish than there is on the tower, or the front of a wave is all lamp and no water. */
const WET: Finish = { ...VARNISH, roughness: 0.6, surface: { coat: 0.3, coatRoughness: 0.3 } };
interface Row {
  readonly y: number;
  readonly z: number;
  /** How far it is from one wave to the next, and how high each stands. */
  readonly long: number;
  readonly tall: number;
  /** How far behind the first it is on its crank, as a share of a turn, and how much of the light it has. */
  readonly after: number;
  readonly pale: number;
}
const ROWS: readonly Row[] = [
  { y: -5.7, z: 1.9, long: 3.9, tall: 1.2, after: 0.5, pale: 0.6 },
  { y: -7.1, z: 6.6, long: 4.6, tall: 1.35, after: 0, pale: 0.85 },
  { y: -8.5, z: 7.6, long: 5.4, tall: 1.5, after: 0.5, pale: 1 },
];
/** How far each is carried from the middle of its crank, and how far out a row of them goes. */
const CRANK = 0.42,
  LAST = 10.65;
/** A wave from nought to one across: up its back, over its crest, and in under the lip of it. */
const WAVE: readonly Vec2[] = [
  [0, 0],
  [0.16, 0.1],
  [0.32, 0.36],
  [0.46, 0.72],
  [0.6, 0.97],
  [0.74, 0.98],
  [0.85, 0.8],
  [0.86, 0.58],
  [0.77, 0.5],
  [0.72, 0.36],
  [0.8, 0.12],
  [1, 0],
];
/** How many flutes are cut along the front of a wave, one under the other, and how deep. */
const FLUTES = 3,
  CUT = 0.2;
/** A row of them, their foot at nought, curling to the right: swelling out to the front, and foam laid along the lip of each. */
function row({ y: foot, long, tall, pale }: Row): Mesh {
  const many = Math.ceil(19 / long),
    n = WAVE.length - 1,
    place = (i: number, k: 0 | 1) => WAVE[((i % n) + n) % n][k] + (k ? 0 : Math.floor(i / n)),
    // through all of them in a curve
    line = (u: number, k: 0 | 1) => {
      const i = Math.floor(u * n),
        t = u * n - i,
        a = place(i - 1, k),
        b = place(i, k),
        c = place(i + 1, k),
        d = place(i + 2, k);
      return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    },
    // the round of a flute, from nought where it meets the next
    flute = (v: number) => Math.abs(Math.sin(Math.PI * FLUTES * Math.min(1, Math.max(0, (v - 0.1) / 0.9))));
  const body = sheet(
    15,
    14,
    (u, v) => {
      const a = v * (Math.PI / 2),
        [s, c] = [Math.sin(a), Math.cos(a)],
        up = line(u, 1),
        proud = CUT * (flute(v) - 1);
      return [
        (line(u, 0) + 0.22 * (1 - s)) * long,
        -1.7 + (up * tall + 1.7 + proud) * s,
        (0.9 + 0.35 * up + proud) * c - 0.1,
      ];
    },
    (u, v) => {
      const up = v * (0.55 + 0.45 * line(u, 1));
      return darker(mixed(TROUGH, mixed(SWELL, GLINT, up * up), flute(v) * (0.5 + 0.5 * up)), 0.35 + 0.65 * pale);
    },
  );
  const lip = dyed(
    limb(
      WAVE.slice(2, 10).map(([x, y]): Vec3 => [x * long, y * tall, 0.06]),
      [0.05, 0.12, 0.2, 0.25, 0.25, 0.22, 0.17, 0.08].map((r) => r * (0.7 + 0.3 * tall)),
      7,
    ),
    darker(FOAM, 0.45 + 0.55 * pale),
  );
  // one wave, and the rest of them the same
  const one = mergeMeshes([body, lip]);
  const all = each(many, (i) => shifted({ ...one, positions: one.positions.slice() }, (i - many / 2) * long, 0)),
    { positions: p } = all;
  // what would be out past the side of the well is drawn in to it, where the frame hides it
  for (let v = 0; v < p.length; v += 3) {
    const k = Math.min(1, LAST / Math.hypot(p[v], p[v + 1] + foot));
    p[v] *= k;
    p[v + 1] = (p[v + 1] + foot) * k - foot;
  }
  return all;
}
/** A sea breaking: tongues of it in a fan from nought, with drops off the end of each. */
const spray = (): Mesh =>
  each(8, (i) => {
    const a = 0.3 + i * 0.36,
      long = 1.35 + 1.1 * ((i * 0.618) % 1),
      thick = 0.1 + 0.09 * long,
      // up and out, and bending over as it goes
      at = (t: number, z: number): Vec3 => [
        Math.cos(a) * long * t * (0.75 + 0.45 * t),
        long * (Math.sin(a) * t - 0.3 * Math.cos(a) ** 2 * t * t),
        z,
      ],
      drop = (t: number, r: number) => dyed(shifted(ball(r, r, r, 7), ...at(t, 0.3)), FOAM);
    return mergeMeshes([
      dyed(
        limb([at(0, 0), at(0.5, 0.1), at(1, 0.25)], [thick * 0.8, thick, thick * 0.35], 6),
        mixed(FOAM, SWELL, 0.12 * (i % 3)),
      ),
      drop(1.25, thick * 0.6),
      drop(1.5, thick * 0.4),
      // and the foam that it comes up out of
      dyed(shifted(ball(0.4, 0.3, 0.3, 8), 0.95 * Math.cos(a), 0.3 * Math.sin(a), 0.1), FOAM),
    ]);
  });

/** The light of an oil lamp in a window, that is still yellow where it is bright. */
const AMBER: Dye = [1, 0.47, 0.1];

export const draw: Toymaker = (box, last) => {
  const { set, part, show, pose, shine, stretch } = box;
  set(
    MATT,
    sky(),
    ...STARS.map(([x, y, r], i) =>
      metalled(shifted(tipped(star(r), 2, i), x, y, bowled(Math.hypot(x, y))), DYE.gold, 0.5),
    ),
  );
  set(VARNISH, tower(), cottage());
  set(POURED, rock());
  const post = part(spindle(), VARNISH),
    drum = part(lens(), VARNISH),
    faint = DARK.map((night) => part(beam(night, 0.3), LIGHTED)),
    bright = LIT.map((night) => part(beam(night, 2.6), LIGHTED)),
    glare = part(halo(), LIGHTED),
    core = part(finished(ball(1, 1, 1, 14), 1, 1, 1), PAINT.lamp, 1, true),
    pane = part(finished(carved(arch(0.64, 0.55), -0.1, 0.12, { edge: 0.02, swell: 0 }), 1, 1, 1), PAINT.lamp, 3, true),
    rows = ROWS.map((one) => part(row(one), WET)),
    wash = part(spray(), VARNISH, 2);
  return (toy) => {
    // the lens stands with a way out to the front at every beat, and is as bright as it can be there
    const a = toy.turned[0],
      lamps = toy.lamps,
      flash = Math.abs(Math.cos(a)) ** 12;
    pose(post, 0, DOOR.y, DEEP + wide(DOOR.y) + 0.02, 0, a * 2);
    pose(drum, 0, LIGHT, DEEP, 0, a);
    shine(core, 0, LIGHT, DEEP, 0.62, GLARE, 0.12 + (1.3 + 1.5 * flash) * lamps);
    for (let i = 0; i < 2; i++) {
      // no longer than there is room for, to the front and to the back
      const way = a + Math.PI * (i + 0.5),
        across = Math.cos(way),
        side = across > 0 ? 1 : 0,
        long =
          Math.min(1, DEPTH / (REACH * Math.max(0.01, Math.abs(Math.sin(way))))) * rise(0.1, 0.5, Math.abs(across));
      if (lamps) pose(bright[side], 0, LIGHT, DEEP, 0, way, 0, long * lamps);
      else pose(faint[side], 0, LIGHT, DEEP, 0, way, 0, long);
    }
    if (lamps) show(glare, 0, LIGHT, DEEP - 1.6, 0, (2.6 + 1.6 * flash) * lamps);
    for (let i = 0; i < PANES.length; i++)
      shine(pane, 0, PANES[i], DEEP + wide(PANES[i]) + 0.05, 1, AMBER, 0.05 + 2 * lamps);
    shine(pane, HOUSE.x - 0.85, HOUSE.y + 0.42, HOUSE.z + 0.97, 1.1, AMBER, 0.05 + 2 * lamps);

    // the sea comes in the way the top of its dial goes
    const sea = toy.facing[last] > 0 ? -1 : 1,
      beat = toy.beat(last);
    for (let i = 0; i < ROWS.length; i++) {
      const { y, z, after } = ROWS[i],
        round = (beat + after) * TAU;
      stretch(rows[i], sea * CRANK * Math.sin(round), y + CRANK * Math.cos(round), z, 0, sea, 1, 1);
    }
    const since = share(beat) / 0.5;
    if (since > 0.01 && since < 0.99) {
      // on the side of the rock that it comes in to, clear of the cottage
      const high = Math.sin(Math.PI * since ** 0.6) ** 0.7;
      show(wash, sea > 0 ? -4.1 : 6.6, -5.7 - 0.8 * since * since, DEEP + 2.2, 0.2 * sea, high);
    }
  };
};
