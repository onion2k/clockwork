/**
 * Two bears with a two-handed saw, cutting rounds off a log on a sawhorse
 * between them, at the edge of a wood as the light goes.
 *
 * Each stands on a plank that is pinned at its inner end to a stump. A rod
 * comes up under the outer end with a roller at its head, the spring's red and
 * the last wheel's blue: it lifts the plank, and he is tipped in to the log and
 * gives; it is let down, and he leans back on the saw and pulls. One that the
 * saw holds stays where he is, and the roller goes down from under his plank.
 *
 * The log lies away from the player, so that the end of it is what is looked
 * at, and the saw goes through it a slice's thickness back from there. Each
 * slice drops from the front of it and rolls off the stage.
 *
 * All of it is told of the one on the left, who looks to the right; the other
 * is his mirror, in another coat.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, SURFACE_VERTEX, type Mesh } from 'artshape-render/mesh/types';
import { TAUT, type Bears } from '../acts/bears';
import {
  ball,
  blocked,
  dabbed,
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
  rise,
  sheet,
  shifted,
  sized,
  tipped,
  VARNISH,
  type Dye,
} from '../carve';
import { cut, each, mirrored, PAINT, WARM } from '../craft';
import { finished, type Finish } from '../finishes';
import { AXLES } from '../level';
import { STAGE } from '../stage';
import { floorAt, FOOT, ROD, THROW, type Boards, type Play } from './boards';

const TAU = Math.PI * 2;

// ---- where it all is, for the one on the left ----

/**
 * The pin his plank turns on; how far from that the rod is; how thick the plank is, and the batten under the outer end of
 * it; and how large the roller is that bears on that.
 */
const PIN = { x: -8.8, y: -1.25 },
  ARM = PIN.x - AXLES.bears[0][0] * 10,
  PLANK = 0.75,
  BATTEN = 0.5,
  ROLLER = 0.75;
/** How far off the back of the well he stands, how far from the pin, and how far he is turned from the player to the log, and his face. */
const STANDS = 5,
  FROM_PIN = -3.3,
  TURNED = 0.95,
  LOOKS = 0.55;
/** From where he stands: the joint at his waist, and from that his shoulders, one to each side, and his neck. */
const WAIST = 4.3,
  SHOULDER = { out: 2.65, up: 3.9, fore: 0.35 },
  NECK = { up: 5.3, fore: 0.75 };
/** How long his arm is to the elbow, and from there to the middle of his paw. */
const UPPER = 4.2,
  FORE = 4.5;

/** The log: how thick, how high its middle is, where the saw goes through it, and how thick a slice is. */
const LOG = { r: 2.95, y: 2.4, z: 8, slice: 1.35 };
/** How far a handle is from the middle of the log as he leans back, and how far it goes; and so how long the saw is. */
const OUT = 10,
  STROKE = 4.8,
  LONG = 2 * OUT - STROKE,
  /** How deep its blade is, and how many pieces it is in, for it to bend. */
  DEEP = 1.7,
  LINKS = 20;
/** Where his paws are on a handle, up from the blade. */
const GRIPS = [0, 1.45] as const;
/** How high the heap of sawdust is, and how much of it is seen on its way there at once. */
const HEAP = 0.95,
  SPECKS = 18;
/** How a slice that has come off goes: how fast it comes to fall, how fast it is thrown up again off the boards, and how fast it rolls. */
const FALLS = 45,
  BOUNCES = 8,
  ROLLS = 10.5;

// ---- the colours ----

const BARK: Dye = [0.13, 0.07, 0.038],
  SAPWOOD: Dye = [0.74, 0.5, 0.25],
  HEART: Dye = [0.55, 0.29, 0.11],
  DUST: Dye = [0.7, 0.47, 0.22];

/** What the two of them are finished in: carved wood with little left of its varnish. */
const CARVED: Finish = {
  ...VARNISH,
  roughness: 0.62,
  surface: {
    coat: 0.3,
    coatRoughness: 0.42,
    relief: 3,
    scale: 1 / 13,
    slope: 1.6,
    cavity: 0.85,
    space: 'local',
    glow: 1.6,
  },
};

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

/** A round of something that is stood up: how high it is, how far it goes to each side and to the front, and how far forward its middle is. */
type Hoop = readonly [y: number, w: number, d: number, z?: number];
/** Something stood up out of its hoops, from the lowest, in a curve through them: a body, or a band round one. It is open at both ends. */
function stood(hoops: readonly Hoop[], around = 20, fine = 3): Mesh {
  const n = hoops.length - 1;
  return sheet(around, n * fine, (u, v) => {
    const t = Math.min(1, Math.max(0, v)) * n,
      s = Math.min(n - 1, Math.floor(t)),
      f = t - s,
      row = (i: number, k: number) => hoops[Math.min(n, Math.max(0, i))][k] ?? 0,
      at = (k: number) => {
        const [a, b, c, d] = [row(s - 1, k), row(s, k), row(s + 1, k), row(s + 2, k)];
        return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f);
      };
    return [at(1) * Math.sin(u * TAU), at(0), at(3) + at(2) * Math.cos(u * TAU)];
  });
}
/** The coat of a bear: cut all over with a gouge, so that it is lighter and darker from place to place, and dark underneath. */
function fur(mesh: Mesh, coat: Dye): Mesh {
  dyed(mesh, coat, { rough: 1.5 });
  const { positions: p } = mesh,
    s = mesh.surface!;
  for (let v = 0; v < p.length / 3; v++) {
    const [x, y, z] = [p[v * 3], p[v * 3 + 1], p[v * 3 + 2]],
      k = 1 + 0.22 * Math.sin(4.3 * x + 2.1 * z) * Math.sin(3.9 * y - 1.7 * z + 1.3);
    for (let i = 0; i < 3; i++) s[v * SURFACE_VERTEX + i] *= k;
  }
  facing(mesh, [-0.35, 0.85, 0.35], 0.35, 1, mixed(coat, [0.9, 0.62, 0.3], 0.3), 0.55);
  return facing(mesh, [0.2, -1, 0], 0.2, 1, darker(coat, 0.35), 0.8);
}
const both = (make: (side: 1 | -1) => Mesh): Mesh[] => [make(1), make(-1)];

// ---- a bear ----

/** What there is to tell the two by. */
interface Bear {
  readonly coat: Dye;
  readonly pale: Dye;
  readonly cloth: Dye;
  readonly extra: (cloth: Dye) => Mesh[];
}

/** From the pin: the plank, and what of him goes with it: his feet, and his legs in their breeches. */
function lower({ coat, cloth }: Bear): Mesh {
  const long = ARM + 1.7,
    plank = shifted(dyed(blocked(long, PLANK, 2.7, 4.9, 0.14, 0.3), DYE.oak, { rough: 1.2 }), 0.7 - long / 2, 0),
    top = PLANK / 2,
    dark = darker(cloth, 0.55);
  const legs = both((s) =>
    mergeMeshes([
      faded(
        dyed(
          limb(
            [
              [s * 1.5, top + 1.15, 0],
              [s * 1.6, top + 2.3, 0.15],
              [s * 1.35, top + 4, -0.05],
            ],
            [1.3, 1.45, 1.8],
            10,
          ),
          cloth,
          { rough: 1.4 },
        ),
        1,
        top + 0.4,
        top + 3,
        dark,
        cloth,
      ),
      // a turn-up, and the foot that comes out of it
      shifted(
        dyed(
          lathed(
            [
              [1.2, -0.35],
              [1.5, -0.2],
              [1.55, 0.2],
              [1.3, 0.35],
            ],
            1,
            14,
          ),
          darker(cloth, 0.8),
          { rough: 1.4 },
        ),
        s * 1.5,
        top + 1.15,
      ),
      fur(shifted(ball(1.3, 0.8, 1.85, 14), s * 1.6, top + 0.62, 0.95), coat),
      ...[-0.7, 0, 0.7].map((x) =>
        shifted(dyed(ball(0.24, 0.24, 0.42, 6), DYE.ivory), s * 1.6 + x, top + 0.45, 2.7 - 0.25 * Math.abs(x)),
      ),
    ]),
  );
  const seat = shifted(dyed(ball(2.85, 1.7, 2.55, 16), cloth, { rough: 1.4 }), 0, top + WAIST - 0.1, 0);
  const him = tipped(mergeMeshes([...legs, facing(seat, [0, -1, 0], 0.1, 0.9, dark)]), 1, TURNED);
  // what the roller bears on is let on to the underside of the plank, and is as wide as the roller goes along it
  const batten = shifted(
    dyed(blocked(2.3, BATTEN + 0.1, 3, 5.75, 0.12), darker(DYE.oak, 0.7), { rough: 1.2 }),
    -ARM,
    -PLANK / 2 - BATTEN / 2 + 0.05,
  );
  return mergeMeshes([plank, batten, shifted(him, FROM_PIN, 0, STANDS)]);
}

/** From the joint at his waist: his body and his shoulders, the band of his breeches, and what he has on over them. */
function torso({ coat, pale, cloth, extra }: Bear): Mesh {
  const hoops: Hoop[] = [
    [-0.9, 2.5, 2.25, 0.05],
    [0.3, 2.95, 2.8, 0.2],
    [1.6, 3, 2.85, 0.3],
    [3, 3, 2.5, 0.3],
    [4.3, 2.8, 2.05, 0.3],
    [5.2, 2, 1.7, 0.5],
    [6, 1.2, 1.2, 0.7],
  ];
  const body = fur(stood(hoops, 20, 2), coat);
  // his front is paler
  facing(body, [0, 0.1, 1], 0.72, 1, pale, 0.7);
  const { positions: p, surface } = body,
    s = surface!;
  // and what is under the band is cloth
  for (let v = 0; v < p.length / 3; v++) {
    const k = rise(1.05, 0.75, p[v * 3 + 1]);
    for (let i = 0; i < 3; i++) s[v * SURFACE_VERTEX + i] += (cloth[i] * 2 - s[v * SURFACE_VERTEX + i]) * k;
  }
  const band = dyed(
    stood(
      [
        [0.35, 2.95, 2.75, 0.2],
        [0.45, 3.12, 2.95, 0.22],
        [1.05, 3.16, 3, 0.26],
        [1.2, 3, 2.82, 0.28],
      ],
      24,
      1,
    ),
    darker(cloth, 0.8),
    { rough: 1.3 },
  );
  return tipped(
    mergeMeshes([
      body,
      band,
      // the mass of his shoulders
      ...both((side) => fur(shifted(ball(1.95, 1.75, 1.85, 14), side * 2.35, 3.95, 0.3), coat)),
      ...extra(cloth),
    ]),
    1,
    TURNED,
  );
}

/** His head, from his neck, and looking a little more to the player than the rest of him. */
function head({ coat, pale }: Bear, hat: Mesh[]): Mesh {
  const skull = fur(shifted(ball(2.5, 2.2, 2.2, 18), 0, 1.6, 0.2), coat);
  dabbed(skull, [0, 1, 2.6], 2, pale, 0.75);
  return tipped(
    mergeMeshes([
      skull,
      // his jowls, and the hair that hangs from them in points
      ...both((s) => fur(shifted(ball(1.2, 1.25, 1.2, 10), s * 1.35, 0.8, 0.35), coat)),
      ...both((s) =>
        mergeMeshes(
          [0, 1, 2].map((i) =>
            shifted(
              tipped(fur(ball(0.5, 0.95, 0.42, 6), darker(coat, 1.1 - 0.15 * i)), 2, s * (0.75 - 0.4 * i)),
              s * (2.2 - 0.5 * i),
              0.45 - 0.45 * i,
              0.3 + 0.1 * i,
            ),
          ),
        ),
      ),
      // the muzzle, the nose on the end of it, and the line of his mouth
      shifted(
        faded(dyed(ball(1.35, 1, 1.5, 12), pale, { rough: 1.4 }), 1, -1, 0.3, darker(pale, 0.6), pale),
        0,
        0.5,
        2.2,
      ),
      shifted(dyed(ball(0.62, 0.48, 0.45, 10), DYE.ink, { rough: 0.8 }), 0, 1.02, 3.52),
      ...both((s) =>
        dyed(
          limb(
            [
              [0, 0.55, 3.74],
              [s * 0.5, 0.05, 3.52],
              [s * 1.15, 0.3, 2.85],
            ],
            0.09,
            4,
          ),
          DYE.ink,
        ),
      ),
      // small dark eyes with a light in each, and brows that go up to the middle, since there is no harm in him
      ...both((s) => shifted(dyed(ball(0.44, 0.5, 0.26, 10), DYE.ink, { rough: 0.4 }), s * 0.98, 2.05, 2.12)),
      ...both((s) => shifted(dyed(ball(0.15, 0.15, 0.08, 6), DYE.ivory, { glow: 0.5 }), s * 0.98 - 0.13, 2.25, 2.37)),
      ...both((s) =>
        shifted(tipped(fur(ball(0.62, 0.2, 0.35, 6), darker(coat, 0.55)), 2, s * -0.22), s * 1.08, 2.92, 1.8),
      ),
      // ears as round as they go
      ...both((s) =>
        mergeMeshes([
          fur(shifted(ball(1.12, 1.12, 0.55, 12), s * 1.75, 3.6, -0.6), coat),
          shifted(dyed(ball(0.68, 0.68, 0.3, 8), pale), s * 1.73, 3.52, -0.2),
        ]),
      ),
      ...hat,
    ]),
    1,
    LOOKS,
  );
}
/** A soft cap with a peak, that sits between his ears. */
const cap = (cloth: Dye): Mesh[] =>
  [
    faded(dyed(ball(1.75, 0.95, 1.8, 14), cloth, { rough: 1.4 }), 1, -0.8, 0.5, darker(cloth, 0.5), cloth),
    shifted(dyed(ball(1.35, 0.16, 1.1, 12), darker(cloth, 0.45)), 0, -0.25, 1.65),
    shifted(dyed(ball(0.28, 0.2, 0.28, 6), cloth), 0, 0.92, 0),
  ].map((mesh) => shifted(tipped(mesh, 0, 0.12), 0, 3.75, 0.35));
/** An arm to the elbow, along x: the most of it is at the shoulder. */
const upper = ({ coat }: Bear): Mesh =>
  fur(
    mergeMeshes([
      limb(
        [
          [0, 0, 0],
          [UPPER, 0, 0],
        ],
        [1.85, 0.95],
        14,
      ),
      // the hair at his elbow
      shifted(ball(1.1, 0.5, 0.6, 6), UPPER - 0.5, -0.65, 0),
    ]),
    coat,
  );
/** The rest of it, with the paw closed on the handle at its end. */
const fore = ({ coat }: Bear): Mesh =>
  mergeMeshes([
    fur(
      limb(
        [
          [0, 0, 0],
          [FORE - 0.5, 0, 0],
        ],
        [1.05, 0.8],
        14,
      ),
      coat,
    ),
    fur(shifted(ball(0.98, 0.85, 0.95, 12), FORE, 0, 0), darker(coat, 0.8)),
    ...[-0.45, 0, 0.45].map((y) => fur(shifted(ball(0.42, 0.25, 0.5, 6), FORE + 0.35, y, 0.72), darker(coat, 1.1))),
  ]);

const BEARS: readonly [Bear, Bear] = [
  {
    coat: [0.42, 0.2, 0.07],
    pale: [0.74, 0.5, 0.26],
    cloth: DYE.red,
    extra: (cloth) => {
      // a kerchief, with a corner of it down his front
      const corner = sheet(
        8,
        5,
        (u, v) => {
          const half = 0.12 + 1.75 * v,
            x = (2 * u - 1) * half,
            y = 2 + 2.95 * v;
          return [x, y, 3.42 - 0.16 * x * x - 0.42 * v * v + 0.1 * Math.cos(3 * x)];
        },
        (u, v) => darker(cloth, 0.75 + 0.3 * v + 0.12 * Math.cos((2 * u - 1) * 9)),
        { rough: 1.4 },
      );
      return [
        corner,
        shifted(
          tipped(
            dyed(
              lathed(
                [
                  [1.6, -0.75],
                  [2.35, -0.6],
                  [2.62, -0.05],
                  [2.25, 0.45],
                  [1.5, 0.6],
                ],
                1,
                18,
              ),
              cloth,
              { rough: 1.4 },
            ),
            0,
            0.3,
          ),
          0,
          5.1,
          0.5,
        ),
      ];
    },
  },
  {
    coat: [0.21, 0.115, 0.066],
    pale: [0.6, 0.42, 0.26],
    cloth: DYE.blue,
    extra: (cloth) => [
      ...both((side) =>
        dyed(
          limb(
            [
              [side * 1.35, 0.9, 2.95],
              [side * 1.55, 2.9, 2.75],
              [side * 1.55, 4.75, 1.5],
              [side * 1.35, 4.9, -0.4],
            ],
            0.34,
            5,
          ),
          cloth,
          { rough: 1.3 },
        ),
      ),
      ...both((side) => shifted(metalled(ball(0.36, 0.36, 0.2, 8), DYE.brass), side * 1.35, 0.95, 3.12)),
    ],
  },
];

// ---- what tips them ----

/** Under a plank from its middle to the middle of the roller. */
const UNDER = PLANK / 2 + BATTEN + ROLLER;
/** How far he is tipped to the log with the rod so far up: the plank lies along the roller, wherever that has it. */
function tipOf(lifted: number): number {
  const y = THROW * (lifted - 0.5) - UNDER;
  return Math.acos(-UNDER / Math.hypot(y, ARM)) - Math.atan2(ARM, y);
}
/** How far up each rod comes, the spring's first: a pole with a fork at its head, and a roller in that which goes back under the plank. */
export const rods = (): readonly [Mesh, Mesh] => {
  const y = PIN.y - UNDER - THROW / 2,
    one = () =>
      mergeMeshes([
        shifted(
          lathed(
            [
              [0, FOOT - 1],
              [0.62, FOOT - 1],
              [0.62, y - 1],
              [0.85, y - 0.9],
              [0.85, y - 0.6],
              [0, y - 0.5],
            ],
            1,
            14,
          ),
          0,
          0,
          ROD,
        ),
        shifted(
          lathed(
            [
              [0, 4.2],
              [ROLLER, 4.2],
              [ROLLER, 8.72],
              [ROLLER - 0.12, 8.84],
              [0.36, 8.84],
              [0.3, 9],
              [0, 9.02],
            ],
            2,
            16,
          ),
          0,
          y,
        ),
      ]);
  return [one(), one()];
};

/** Bark goes in furrows along the log, and is the same however far along that is; so a log that has been moved on is not seen to have changed. */
const furrow = (a: number) => 0.5 + 0.3 * Math.sin(a * 13) + 0.2 * Math.sin(a * 7 + 1);
/** The end of a log about nought, `z` along: its rings, a little out of the middle, with a shake in them. */
function rings(z: number, around: number, fine: number): Mesh {
  return sheet(
    around,
    fine,
    (u, v) => {
      const a = -u * TAU,
        r = (LOG.r - 0.12) * Math.max(0.004, v);
      return [r * Math.cos(a) + 0.35 * (1 - v), r * Math.sin(a) + 0.2 * (1 - v), z];
    },
    (u, v) => {
      const i = Math.round(v * fine),
        wood = mixed(HEART, SAPWOOD, 0.25 + 0.9 * v),
        shake = Math.abs(u - 0.62) < 0.02 && v < 0.75 ? 0.35 : 1;
      return i === fine ? darker(BARK, 0.8) : darker(wood, (i % 2 ? 1.05 : 0.78) * shake);
    },
    { rough: 1.5 },
  );
}
/** So much of the log, from one place along it to another, with its end to the front. */
const trunk = (from: number, to: number, around = 36, fine = 10): Mesh =>
  mergeMeshes([
    sheet(
      around,
      1,
      (u, v) => {
        const a = -u * TAU,
          r = LOG.r + 0.16 * furrow(a);
        return [r * Math.cos(a), r * Math.sin(a), to + (from - to) * v];
      },
      (u) => darker(BARK, 0.45 + 1.1 * furrow(-u * TAU)),
      { rough: 1.8 },
    ),
    rings(to, Math.round(around * 0.62), fine),
    // the edge of the bark, which stands out past the wood
    sheet(
      around,
      1,
      (u, v) => {
        const a = -u * TAU,
          r = LOG.r - 0.14 + (0.14 + 0.16 * furrow(a)) * v;
        return [r * Math.cos(a), r * Math.sin(a), to];
      },
      () => darker(BARK, 0.9),
    ),
  ]);

/** A piece of the blade, about its own middle and a little longer than it is, with two teeth to it. */
function link(): Mesh {
  const w = LONG / LINKS + 0.06,
    [top, foot] = [DEEP / 2, -DEEP / 2];
  const piece = cut(
    [
      [-w / 2, top],
      [-w / 2, foot + 0.5],
      [-w / 4, foot],
      [0, foot + 0.5],
      [w / 4, foot],
      [w / 2, foot + 0.5],
      [w / 2, top],
    ],
    LOG.z - 0.1,
    0.2,
  );
  return faded(
    dyed(piece, DYE.steel, { metal: 0.5, rough: 0.8 }),
    1,
    foot + 0.3,
    top,
    [0.9, 0.93, 0.97],
    [0.42, 0.46, 0.53],
  );
}
const handle = (): Mesh =>
  shifted(
    mergeMeshes([
      dyed(
        lathed(
          [
            [0, -1.75],
            [0.42, -1.7],
            [0.5, -1.45],
            [0.4, -1.1],
            [0.4, 1.9],
            [0.32, 2.15],
            [0, 2.2],
          ],
          1,
          12,
        ),
        DYE.pine,
      ),
    ]),
    0,
    0,
    LOG.z,
  );

/** The horse the log lies on: a cross at each end, and a rail between them. */
function horse(): Mesh {
  const cross = LOG.y - (LOG.r + 0.12) * Math.SQRT2 - 0.35 * Math.SQRT2;
  const pair = (z: number) => {
    const foot = floorAt(z) - 0.3,
      long = (cross - foot) * Math.SQRT2,
      up = 4.4;
    return both((s) =>
      shifted(
        tipped(
          shifted(
            dyed(blocked(long + up, 0.8, z + (s > 0 ? 0 : 0.35), 0.7, 0.14), darker(DYE.oak, 0.8)),
            (up - long) / 2,
            0,
          ),
          2,
          (s * Math.PI) / 4 + (s > 0 ? 0 : Math.PI),
        ),
        0,
        cross,
      ),
    );
  };
  return mergeMeshes([
    ...pair(6),
    ...pair(2.6),
    shifted(dyed(blocked(1, 1, 2.6, 4.6, 0.2), darker(DYE.oak, 0.6)), 0, cross - 0.6),
  ]);
}

/** The stump that a plank is pinned to. */
function stump(): Mesh {
  const top = PIN.y - 0.75,
    z = 5.3,
    foot = floorAt(z + 2.4);
  const bark = sheet(
    32,
    2,
    (u, v) => {
      const a = u * TAU,
        flare = 1 + 0.35 * (1 - v) ** 3,
        r = 1.75 * flare * (1 + 0.07 * furrow(a));
      return [r * Math.sin(a), foot + (top - foot) * v, z + 1.35 * r * Math.cos(a)];
    },
    (u, v) => darker(BARK, (0.45 + 1.1 * furrow(u * TAU)) * (0.6 + 0.4 * v)),
    { rough: 1.8 },
  );
  return shifted(bark, PIN.x, 0);
}
/** The iron it is pinned by: a strap up the face of the stump, and the end of the pin through that and the plank. */
const strap = (): Mesh =>
  mergeMeshes([
    shifted(dyed(blocked(1.5, 3, 7.62, 0.24, 0.1, 0.72), [0.05, 0.05, 0.058]), PIN.x, PIN.y - 0.8),
    shifted(dyed(ball(0.36, 0.36, 0.26, 10), [0.34, 0.34, 0.36]), PIN.x, PIN.y, 7.86),
    shifted(dyed(ball(0.2, 0.2, 0.14, 6), [0.2, 0.2, 0.22]), PIN.x, PIN.y - 1.75, 7.86),
  ]);

// ---- the edge of the wood ----

/** How far the light goes from what gives it, at the back. */
const HIGH: Dye = [0.018, 0.03, 0.085],
  LATE: Dye = [0.1, 0.06, 0.13],
  LOW: Dye = [0.62, 0.24, 0.07],
  NEEDLES: Dye = [0.014, 0.036, 0.032];
/** The last of the light, low down behind the trees. */
function sky(): Mesh {
  return sheet(
    13,
    12,
    (u, v) => [(u - 0.5) * (STAGE.w + 1), -4 + 24 * v, 0.1],
    (u, v) => {
      const y = -4 + 24 * v,
        x = (u - 0.5) * STAGE.w,
        near = 1 - Math.min(1, Math.hypot(x + 4, 1.4 * (y - 3)) / 22);
      return mixed(mixed(LATE, HIGH, rise(4, 15, y)), LOW, 0.95 * near ** 1.6);
    },
  );
}
/** The top of a wood a long way off: how high it is from the left to the right, in points. */
function wood(z: number, high: readonly number[], jag: number, dye: Dye, foot: Dye): Mesh {
  const across = 72;
  return sheet(
    across,
    2,
    (u, v) => {
      const t = Math.min(0.9999, Math.max(0, u)) * (high.length - 1),
        k = Math.floor(t),
        i = Math.round(u * across),
        top = high[k] + (high[k + 1] - high[k]) * rise(0, 1, t - k) + (i & 1 ? jag * (0.6 + 0.2 * ((i * 5) % 4)) : 0);
      return [(u - 0.5) * (STAGE.w + 1), -4 + (top + 4) * v, z];
    },
    (_, v) => mixed(foot, dye, rise(0.35, 0.95, v)),
  );
}
/** A hill in front of that, bare on its top. */
const hill = (): Mesh =>
  sheet(
    30,
    2,
    (u, v) => {
      const x = (u - 0.5) * (STAGE.w + 1),
        top = 2.6 + 3.6 * Math.exp(-(((x - 5.5) / 7.5) ** 2)) + 1.6 * Math.exp(-(((x + 17) / 7) ** 2));
      return [x, -3 + (top + 3) * v, 0.55 + 0.25 * (1 - v)];
    },
    (_, v) => mixed([0.03, 0.03, 0.03], [0.13, 0.07, 0.065], v * v),
  );
/** Bushes along the foot of it, that hide where the boards end. */
const bushes = (): Mesh =>
  sheet(
    84,
    2,
    (u, v) => {
      const x = (u - 0.5) * (STAGE.w + 1),
        top = 1.3 + 0.7 * Math.sin(x * 0.45 + 1) + 0.9 * Math.abs(Math.sin(x * 1.35 + 0.6 * Math.sin(x * 0.7)));
      return [x, -1 + (top + 1) * v, 0.95 + 0.7 * Math.sin(Math.PI * 0.5 * (1 - v))];
    },
    (_, v) => mixed([0.012, 0.022, 0.014], [0.05, 0.075, 0.035], v * v),
  );
/** Rounds that they have cut already, so many of them stacked up on a level: they are out of the light. */
const PILE: readonly Vec2[] = [
  [-2.3, 0],
  [0, 0],
  [2.3, 0],
  [-1.2, 1.95],
  [1.15, 1.98],
  [0.05, 3.9],
];
const pile = (n: number): Mesh => {
  const all = mergeMeshes(
      PILE.slice(0, n).map(([x, y], i) => {
        const size = 0.375 + 0.02 * ((i * 5) % 3);
        return shifted(
          tipped(sized(trunk(-1.6, 1.4, 11, 5), size, size, 1), 2, i * 2.4),
          x,
          y + 1.15,
          3 + 0.12 * ((i * 7) % 4),
        );
      }),
    ),
    s = all.surface!;
  for (let v = 0; v < s.length; v++) if (v % SURFACE_VERTEX < 3) s[v] *= 0.42;
  return all;
};
/** Toadstools, brown ones, at the foot of a tree: how large each is, and where. */
const TOADSTOOLS: readonly (readonly [size: number, x: number, z: number])[] = [
  [1, 0, 0],
  [0.66, 1.35, 0.7],
  [0.5, -0.95, 0.9],
];
const toadstools = (x: number, z: number): Mesh =>
  each(TOADSTOOLS.length, (i) => {
    const [size, dx, dz] = TOADSTOOLS[i];
    return shifted(
      sized(
        mergeMeshes([
          dyed(
            lathed(
              [
                [0.42, -0.3],
                [0.3, 0.6],
                [0.28, 1.5],
              ],
              1,
              8,
            ),
            darker(DYE.cream, 0.5),
          ),
          faded(
            dyed(
              lathed(
                [
                  [0.2, 1.35],
                  [1.12, 1.25],
                  [1.05, 1.6],
                  [0.7, 2.1],
                  [0, 2.3],
                ],
                1,
                12,
              ),
              [0.3, 0.15, 0.06],
            ),
            1,
            1.2,
            1.5,
            darker(DYE.cream, 0.4),
            [0.3, 0.15, 0.06],
          ),
        ]),
        size,
      ),
      x + dx,
      floorAt(z + dz),
      z + dz,
    );
  });
/** Sawdust, in a heap where it falls. */
const heap = (): Mesh =>
  sheet(
    18,
    4,
    (u, v) => {
      const a = u * TAU,
        r = (1 - v) * (1 + 0.12 * Math.sin(3 * a) + 0.08 * Math.sin(5 * a + 1)),
        z = LOG.z - 0.1 + 1.35 * r * Math.cos(a);
      return [2.7 * r * Math.sin(a), floorAt(z) + 0.1 + HEAP * rise(0, 1, v), z];
    },
    (u, v) => darker(DUST, 0.65 + 0.35 * v + 0.12 * Math.sin(u * 40 + v * 9)),
    { rough: 1.3 },
  );
/** A fir: skirts of green, one over another, each cut in points at its hem. */
function fir(high: number, wide: number, dye: Dye, around = 12): Mesh {
  const skirts = 5,
    line: Vec2[] = [[wide * 0.1, high * 0.1]];
  for (let i = 0; i < skirts; i++) {
    const r = wide * (1 - i / (skirts + 0.3)) ** 0.9,
      y = high * (0.1 + (0.82 * i) / skirts);
    line.push([r, y], [r * 0.9, y + high * 0.025], [r * 0.4, y + high * 0.15]);
  }
  line.push([0, high]);
  const tree = dyed(lathed(line, 1, around), dye, { rough: 1.4 }),
    { positions: p, surface } = tree,
    s = surface!;
  for (let v = 0; v < p.length / 3; v++) {
    const [x, y, z] = [p[v * 3], p[v * 3 + 1], p[v * 3 + 2]],
      r = Math.hypot(x, z),
      out = r / (wide * (1.12 - y / high));
    if (r > wide * 0.12 && Math.round((Math.atan2(z, x) / TAU) * around) & 1) p[v * 3 + 1] += high * 0.035;
    for (let i = 0; i < 3; i++) s[v * SURFACE_VERTEX + i] *= 0.35 + 0.9 * Math.min(1, Math.max(0, out - 0.1));
  }
  return tree;
}
/** A hut a long way off on a hill, with somebody at home in it: where it stands, and its window. */
const HUT = { x: 4.6, y: 5.9, z: 0.75 },
  WINDOW = { x: 0.55, y: 1.25, w: 0.95, h: 1.1 };
/** A plain board, so wide and so high about its middle: for what is a long way off, or small. */
const board = (w: number, h: number, z: number, tall: number, dye: Dye): Mesh =>
  dyed(
    cut(
      [
        [-w / 2, -h / 2],
        [w / 2, -h / 2],
        [w / 2, h / 2],
        [-w / 2, h / 2],
      ],
      z,
      tall,
    ),
    dye,
  );
/** It is of logs, with its gable to the front, and stands on nought. */
function hut(): Mesh {
  const [half, eaves, ridge, rows] = [2.3, 2.3, 4.6, 8],
    tall = ridge / rows,
    log = darker(BARK, 0.32),
    thatch: Dye = [0.05, 0.036, 0.06];
  return mergeMeshes([
    ...Array.from({ length: rows - 1 }, (_, i) => {
      const y = (i + 0.5) * tall,
        w = Math.min(half, ((ridge - y) / (ridge - eaves)) * half);
      return shifted(board(2 * w, tall, 0, 0.6 + 0.12 * (i % 2), darker(log, 0.85 + 0.6 * (i % 2))), 0, y);
    }),
    // the ends of its roof, that stand out over the wall, and a chimney
    ...both((s) => {
      const [ex, ey] = [s * (half + 0.8), eaves - 0.8],
        up = ridge + 0.25 - ey;
      return shifted(
        tipped(board(Math.hypot(ex, up), 0.5, 0, 1.3, thatch), 2, Math.atan2(-s * up, Math.abs(ex))),
        ex / 2,
        ey + up / 2,
      );
    }),
    shifted(board(0.75, 1.9, 0, 0.6, darker(DYE.stone, 0.3)), -1.2, 4.3),
    shifted(board(WINDOW.w + 0.35, WINDOW.h + 0.35, 0.5, 0.35, log), WINDOW.x, WINDOW.y),
  ]);
}
/** What is lit of its window, by what light there is: four panes. */
const panes = (): Mesh =>
  each(4, (i) => {
    const [w, h] = [WINDOW.w / 2, WINDOW.h / 2];
    return finished(
      shifted(board(w - 0.07, h - 0.07, 0, 0.1, DYE.ivory), ((i % 2) - 0.5) * w, (Math.floor(i / 2) - 0.5) * h),
      1,
      1,
      1,
    );
  });
/** The floor of the wood, with the light of the stage in the middle of it. */
function ground(): Mesh {
  return sheet(
    20,
    9,
    (u, v) => {
      const z = 9.7 * (1 - v);
      return [(u - 0.5) * 42, floorAt(z) + 0.06, z];
    },
    (u, v) => {
      const [i, j] = [Math.round(u * 20), Math.round(v * 9)];
      return darker(
        mixed([0.17, 0.12, 0.05], [0.07, 0.095, 0.03], ((i * 7 + j * 11) % 5) / 4),
        0.35 + 0.8 * (1 - rise(0.12, 0.55, Math.abs(u - 0.5))) * (1 - 0.65 * v),
      );
    },
  );
}
/** What is behind them: where each fir stands, how high it is and how wide. */
const FIRS: readonly (readonly [x: number, z: number, high: number, wide: number])[] = [
  [-19.5, 2.4, 17, 4],
  [-14.6, 1.6, 14.5, 3.5],
  [-10.2, 1.1, 11, 2.7],
  [10.2, 1.2, 12, 2.9],
  [14.4, 1.7, 15.5, 3.6],
  [19.6, 2.4, 16, 4],
];
/** And a few that are a long way off, by the hut. */
const FAR: readonly (readonly [x: number, y: number, high: number])[] = [
  [0.4, 4.4, 3.6],
  [1.5, 4.9, 2.7],
  [8.4, 5.2, 3.9],
];

// ---- how they go ----

export function play({ set, actor, show, pose, shine }: Boards): Play {
  set(
    MATT,
    sky(),
    wood(0.3, [9, 8, 6.4, 5.2, 4.6, 4.4, 5, 7, 9], 1.1, [0.075, 0.042, 0.085], [0.3, 0.12, 0.07]),
    ground(),
    hill(),
    bushes(),
    heap(),
    strap(),
    mirrored(strap()),
    shifted(hut(), HUT.x, HUT.y, HUT.z),
    ...FAR.map(([x, y, high]) => shifted(sized(fir(high, high * 0.3, darker(NEEDLES, 0.7), 6), 1, 1, 0.4), x, y, 1.1)),
    ...FIRS.map(([x, z, high, wide], i) =>
      shifted(fir(high, wide, darker(NEEDLES, 0.8 + 0.12 * (i % 3))), x, floorAt(z) - 1.2, z),
    ),
  );
  set(
    CARVED,
    stump(),
    mirrored(stump()),
    toadstools(-19.2, 7.6),
    shifted(pile(6), -6.6, floorAt(4.4)),
    shifted(mirrored(pile(3)), 6.2, floorAt(4.4)),
  );
  set(GRAIN, horse());

  const two = BEARS.map((who, i) => {
    const about = (mesh: Mesh, most = 1) => actor(i ? mirrored(mesh) : mesh, CARVED, most);
    return {
      way: i ? -1 : 1,
      lower: about(lower(who)),
      torso: about(torso(who)),
      head: about(head(who, i ? cap(who.cloth) : [])),
      upper: about(upper(who), 2),
      fore: about(fore(who), 2),
    };
  });
  const blade = actor(link(), VARNISH, LINKS),
    handles = actor(handle(), VARNISH, 2),
    slices = actor(trunk(LOG.z, LOG.z + LOG.slice), CARVED, 2),
    log = actor(trunk(LOG.slice + 0.05, LOG.z), CARVED),
    specks = actor(dyed(ball(0.2, 0.2, 0.2, 4), DUST), MATT, SPECKS),
    window = actor(panes(), PAINT.lamp, 1, true);

  /** One arm, from a shoulder to a place on a handle: his elbow goes out to where he is told. */
  const reach = (
    i: number,
    sx: number,
    sy: number,
    sz: number,
    tx: number,
    ty: number,
    tz: number,
    px: number,
    py: number,
    pz: number,
  ) => {
    const { way, upper: one, fore: other } = two[i],
      dx = tx - sx,
      dy = ty - sy,
      dz = tz - sz,
      far = Math.hypot(dx, dy, dz),
      long = Math.min(far, (UPPER + FORE) * 0.999),
      // how far along to him the elbow is, and how far off the line
      on = (UPPER * UPPER - FORE * FORE + long * long) / (2 * long),
      off = Math.sqrt(Math.max(0, UPPER * UPPER - on * on)),
      dot = (px * dx + py * dy + pz * dz) / (far * far),
      ox = px - dot * dx,
      oy = py - dot * dy,
      oz = pz - dot * dz,
      out = off / Math.hypot(ox, oy, oz),
      ex = sx + (dx * on) / far + ox * out,
      ey = sy + (dy * on) / far + oy * out,
      ez = sz + (dz * on) / far + oz * out;
    pose(one, way * sx, sy, sz, 0, -way * Math.asin((ez - sz) / UPPER), way * Math.atan2(ey - sy, ex - sx));
    pose(other, way * ex, ey, ez, 0, -way * Math.asin((tz - ez) / FORE), way * Math.atan2(ty - ey, tx - ex));
  };

  const [cosT, sinT] = [Math.cos(TURNED), Math.sin(TURNED)];

  return ({ a, act, jolt }, light, lifted, other) => {
    const { red, blue, low, fell, fed, dust } = act as Bears;
    // how hard they are hauling on a saw that will not give: as far as the rods have gone down without them
    const haul = Math.min(1, Math.max(0, 1 - TAUT - lifted - other));
    // ---- the saw: as far from end to end as they have it, or as long as it is
    const wide = Math.min(LONG, 2 * OUT - STROKE * (red + blue)),
      middle = (STROKE * (red - blue)) / 2,
      slack = Math.max(0, LONG - wide - 0.03) / LONG;
    // half of the arc it is bent into
    let bend = Math.sqrt(6 * slack);
    for (let i = 0; i < 4 && bend > 0.01; i++)
      bend -= (Math.sin(bend) - (1 - slack) * bend) / (Math.cos(bend) - (1 - slack));
    const r = bend > 0.01 ? LONG / (2 * bend) : 0,
      quiver = 0.35 * jolt * Math.sin(jolt * 22),
      level = LOG.y + LOG.r + 0.1 + DEEP / 2 - 2 * LOG.r * low + quiver;
    for (let i = 0; i < LINKS; i++) {
      const t = ((i + 0.5) / LINKS) * 2 - 1,
        a = t * bend;
      if (r) show(blade, middle + r * Math.sin(a), level + r * (Math.cos(a) - Math.cos(bend)), 0, -a);
      else show(blade, middle + (t * LONG) / 2, level);
    }
    const tilt = 0.4 * bend;

    // ---- and the two of them
    for (let i = 0; i < 2; i++) {
      const { way, lower: legs, torso: body, head: face } = two[i],
        v = i ? blue : red,
        tip = tipOf(v),
        hunch = (0.34 + 0.1 * v) * low + 0.16 * (v - 0.5) - 0.3 * haul,
        c = Math.cos(tip),
        s = Math.sin(tip),
        lx = FROM_PIN,
        ly = PLANK / 2 + WAIST,
        wx = PIN.x + lx * c + ly * s,
        wy = PIN.y - lx * s + ly * c,
        bent = tip + hunch,
        bc = Math.cos(bent),
        bs = Math.sin(bent),
        // a place on his body, by how far it is from his waist to the front and up
        nx = NECK.fore * sinT,
        nz = STANDS + NECK.fore * cosT;
      show(legs, way * PIN.x, PIN.y, 0, -way * tip);
      show(body, way * wx, wy, STANDS, -way * bent);
      show(
        face,
        way * (wx + nx * bc + NECK.up * bs),
        wy - nx * bs + NECK.up * bc,
        nz,
        -way * (0.45 * bent + 0.1 - 0.3 * bend + 0.25 * haul + 0.2 * jolt * Math.sin(jolt * 26)),
      );
      const hx = -wide / 2 + way * middle;
      for (let side = -1; side < 2; side += 2) {
        const near = side < 0,
          ax = side * SHOULDER.out * cosT + SHOULDER.fore * sinT,
          az = STANDS - side * SHOULDER.out * sinT + SHOULDER.fore * cosT,
          up = near ? GRIPS[0] : GRIPS[1];
        reach(
          i,
          wx + ax * bc + SHOULDER.up * bs,
          wy - ax * bs + SHOULDER.up * bc,
          az,
          hx - Math.sin(tilt) * up,
          level + Math.cos(tilt) * up,
          LOG.z + (near ? 0.15 : -0.15),
          -0.45,
          -0.8,
          near ? 0.5 : -0.4,
        );
      }
      show(handles, way * hx, level, 0, way * tilt);
    }

    shine(window, HUT.x + WINDOW.x, HUT.y + WINDOW.y, HUT.z + 0.88, 1, WARM, 0.75 + 0.9 * light);

    // ---- the dust that falls from each side of the log, as the saw comes out of it there
    if (dust > 0.05) {
      const foot = level - DEEP / 2,
        half = Math.sqrt(Math.max(0, LOG.r * LOG.r - (foot - LOG.y) ** 2)),
        land = floorAt(LOG.z) + 0.4;
      for (let i = 0; i < SPECKS; i++) {
        const t = a * 4 + i * 0.618,
          f = t - Math.floor(t),
          side = i & 1 ? 1 : -1;
        show(
          specks,
          side * (half + 0.15 + 0.16 * (i % 5) + 0.35 * f * ((i % 3) - 0.6)),
          foot + 0.2 + (land - foot) * f * f,
          LOG.z + 0.14 * (((i * 7) % 5) - 2),
          0,
          dust * (0.7 + 0.2 * (i % 4)),
        );
      }
    }

    // ---- the log, and what has come off it
    const back = LOG.slice * (fed - 1);
    show(log, 0, LOG.y, back);
    show(slices, 0, LOG.y, back);
    if (fell < 5) {
      const floor = floorAt(9.4) + LOG.r + 0.1,
        lands = Math.sqrt((2 * (LOG.y - floor)) / FALLS),
        t = Math.max(0, fell - lands),
        hop = Math.max(0, BOUNCES * t - (FALLS * t * t) / 2),
        x = ROLLS * (t - 0.25 * (1 - Math.exp(-t / 0.25)));
      if (x < STAGE.w / 2 + LOG.r + 0.5)
        pose(
          slices,
          x,
          fell < lands ? LOG.y - (FALLS * fell * fell) / 2 : floor + hop,
          0.7 * rise(0, 0.3, fell),
          0,
          0,
          -x / LOG.r,
        );
    }
  };
}
