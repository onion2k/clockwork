/**
 * What is fanned here is a windmill, on an island, with a boat that sails
 * round it.
 *
 * The dial's shaft comes in at the side of the cap and turns the great shaft
 * that the four sails are on, once round for each turn of its own. At each
 * beat a sail goes down past the door. Under the mill the drive goes on to a
 * sweep, that is out of sight below the water and takes the boat about. Where
 * there are two dials the other has the sweep to itself.
 *
 * The narrow boards of a sail go first and the cloth comes after, as on any
 * mill, and a boat goes bow first: so either is seen to be going backwards.
 * When all is right there are lamps along the sails and in the windows, the
 * flag flies, and the miller comes out to see.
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
import { cut, each, lamp, PAINT } from '../craft';
import { finished } from '../finishes';
import type { Colour } from '../pool';
import { shaftsTo, vault, type Toymaker } from './box';

const TAU = Math.PI * 2;

// ---- how it is laid out ----

/**
 * What is level goes up the picture as it goes back, by so much for each unit, and what is round is less deep than it is
 * wide: so the island and the water are looked down on a little, though the eye is under them.
 */
const RAKE = 0.85,
  SQUASH = 0.55;
/** The mill's middle, off the floor of the well, and how high the water is there. */
const MIDDLE = 4.2,
  WATER = -5;
const level = (z: number) => WATER + RAKE * (MIDDLE - z);
/** The mill: how high its foot and its head are, and how far out it is at each. */
const TOWER = { foot: -4.3, head: 1.1, wide: 2.95, narrow: 1.9 } as const;
/** The hub that the sails are on, and how far out they go. */
const HUB = { y: 1.35, z: 6.95 } as const,
  REACH = 6.7;
/** How far round the mill the boat goes, to the side and in depth, and where the middle of that is; and how far it is tipped to the front. */
const LAP = { x: 5.7, z: 3.35, mid: 4.65 } as const,
  TIP = 0.14;

/** Something round and upright, made about nought, as it stands on the island. */
const stood = (mesh: Mesh): Mesh => raked(sized(mesh, 1, 1, SQUASH), RAKE);

// ---- what is behind it ----

const NIGHT: Dye = [0.012, 0.022, 0.07],
  EVENING: Dye = [0.27, 0.1, 0.055],
  FAR: Dye = [0.075, 0.095, 0.115];
/** The sky is in a bowl that goes on up the side of the well; under the far bank it is water. */
function sky(): Mesh {
  const bowl = faded(vault(), 1, -3, 5.5, EVENING, NIGHT);
  const { positions: p } = bowl,
    s = bowl.surface!;
  for (let i = 0; i < p.length / 3; i++)
    if (p[i * 3 + 1] < -2.6) for (let k = 0; k < 3; k++) s[i * SURFACE_VERTEX + k] = FAR[k] * 2;
  return bowl;
}
/** The far bank, with poplars on it. */
const bank = (): Mesh =>
  mergeMeshes([
    sheet(
      24,
      3,
      (u, v) => {
        const x = 9.2 * (2 * u - 1);
        return [x, -2.7 + (0.95 + 0.35 * Math.sin(x * 0.7 + 1)) * v, 0.7 + 0.3 * (1 - v) + 3 * Math.abs(x / 9) ** 6];
      },
      (_, v) => mixed([0.015, 0.04, 0.03], [0.05, 0.09, 0.05], v),
    ),
    ...POPLARS.map(([x, tall]) =>
      faded(
        shifted(
          lathed(
            [
              [0.1, 0],
              [0.22 * tall, tall * 0.35],
              [0.27 * tall, tall * 0.7],
              [0.2 * tall, tall * 1.25],
              [0.08 * tall, tall * 1.75],
              [0, tall * 1.95],
            ],
            1,
            9,
          ),
          x,
          -2,
          0.95 + 3 * Math.abs(x / 9) ** 6,
        ),
        1,
        -2,
        1.8,
        [0.012, 0.03, 0.025],
        [0.035, 0.075, 0.045],
      ),
    ),
  ]);
const POPLARS: readonly Vec2[] = [
  [-7.6, 1.6],
  [-6.6, 2.1],
  [-5.5, 1.8],
  [-4.6, 1.3],
  [4.3, 1.2],
  [6.4, 1.7],
  [7.4, 2],
];
/** The water, from the far bank to the near one. */
const water = (): Mesh =>
  sheet(
    36,
    26,
    (u, v) => {
      const z = 8.75 - 7.95 * v,
        y = level(z),
        wide = Math.sqrt(Math.max(1, 11 ** 2 - y * y));
      return [wide * (2 * u - 1), y, z];
    },
    (u, v) => {
      const wave = Math.sin(v * 46 + 2.2 * Math.sin(u * 17 + v * 9));
      return mixed(
        mixed([0.015, 0.1, 0.17], [0.13, 0.095, 0.09], rise(0.5, 1, v)),
        [0.08, 0.24, 0.3],
        0.32 * (wave + 0.4),
      );
    },
    { rough: 0.8 },
  );

/** The near bank, that is looked at the mill from: how high the edge of it is, so far along. It is higher to the sides, as the frame is. */
const NEAR = 9.05,
  edge = (x: number) => -8.95 + 0.032 * x * x + 0.1 * Math.sin(x * 2.1);
const near = (): Mesh =>
  sheet(
    24,
    4,
    (u, v) => {
      const x = 7.6 * (2 * u - 1),
        a = (v * Math.PI) / 2,
        low = -Math.sqrt(11 ** 2 - x * x);
      return [x, low + (edge(x) - low) * Math.sin(a), NEAR - 0.4 + 0.4 * Math.cos(a)];
    },
    (_, v) => mixed([0.03, 0.07, 0.02], [0.1, 0.2, 0.045], rise(0.3, 1, v)),
    { rough: 1.5 },
  );
/** Tulips along it, in three colours. */
const TULIPS = 13,
  PETALS: readonly Dye[] = [
    [0.85, 0.1, 0.03],
    [0.95, 0.6, 0.06],
    [0.85, 0.28, 0.3],
  ];
/** A blade of green that goes up so far and over so far, with a fold along it. */
const blade = (x: number, y: number, z: number, over: number, tall: number, wide: number): Mesh =>
  sheet(
    2,
    4,
    (u, v) => [
      x + over * v * v + wide * (2 * u - 1) * (1 - 0.6 * v),
      y + tall * v,
      z + 0.08 * (1 - Math.abs(2 * u - 1)),
    ],
    (_, v) => mixed([0.06, 0.15, 0.03], [0.15, 0.32, 0.07], v),
  );
const tulips = (): Mesh =>
  each(TULIPS, (i) => {
    const x = ((i + 0.5) / TULIPS - 0.5) * 12.6 + 0.3 * Math.sin(i * 2.4),
      foot = edge(x) - 0.2,
      tall = 0.75 + 0.35 * ((i * 0.618) % 1),
      lean = 0.1 * Math.sin(i * 1.7),
      z = NEAR - 0.35;
    return mergeMeshes([
      // the stem, and two leaves that bend out from it
      blade(x, foot, z, lean, tall + 0.05, 0.07),
      ...[-1, 1].map((s) => blade(x, foot, z + 0.05, 0.42 * s, 0.6, 0.12)),
      shifted(
        faded(
          lathed(
            [
              [0.06, 0],
              [0.27, 0.14],
              [0.31, 0.36],
              [0.24, 0.62],
              [0.05, 0.56],
            ],
            1,
            9,
          ),
          1,
          0,
          0.4,
          darker(PETALS[i % 3], 0.55),
          PETALS[i % 3],
        ),
        x + lean,
        foot + tall,
        z,
      ),
    ]);
  });

// ---- the island and the mill ----

const GRASS: Dye = [0.13, 0.25, 0.05],
  BRICK: Dye = [0.42, 0.16, 0.085],
  CREAM: Dye = [0.8, 0.7, 0.5];
const island = (): Mesh =>
  shifted(
    stood(
      mergeMeshes([
        dyed(
          lathed(
            [
              [4.55, -0.3],
              [4.5, 0.15],
              [4.25, 0.32],
            ],
            1,
            40,
          ),
          [0.2, 0.13, 0.07],
        ),
        dabbed(
          faded(
            lathed(
              [
                [4.32, 0.28],
                [4.1, 0.5],
                [3.2, 0.72],
                [0, 0.8],
              ],
              1,
              40,
            ),
            1,
            0.2,
            0.7,
            [0.2, 0.32, 0.07],
            GRASS,
          ),
          [1, 0.7, 2.4],
          2.8,
          darker(GRASS, 0.3),
          0.7,
        ),
      ]),
    ),
    0,
    WATER,
    MIDDLE,
  );

/** How far out the wall is, so high up: it is drawn in more at its foot than at its head, as they are. */
const wall = (y: number) => {
  const t = (y - TOWER.foot) / (TOWER.head - TOWER.foot);
  return TOWER.wide + (TOWER.narrow - TOWER.wide) * (1 - (1 - t) ** 1.5);
};
/** A place on the front of the wall, so far across and so high up, and so far off it. */
const onWall = (x: number, y: number, off = 0): Vec3 => {
  const deep = SQUASH * Math.sqrt(Math.max(0, wall(y) ** 2 - x * x)) + off;
  return [x, y - RAKE * deep, MIDDLE + deep];
};
function tower(): Mesh {
  const { foot, head } = TOWER,
    tall = head - foot,
    courses = 26,
    n = 30;
  // the bricks are laid in courses, no two of the same red
  const bricks = sheet(
    n,
    courses,
    (u, v) => {
      const a = (u * 1.1 - 0.55) * Math.PI,
        y = foot + tall * v,
        r = wall(y),
        deep = SQUASH * r * Math.cos(a);
      return [r * Math.sin(a), y - RAKE * deep, MIDDLE + deep];
    },
    (u, v) => {
      const [i, j] = [Math.round(u * n), Math.round(v * courses)],
        odd = (i * 0.618 + j * 0.382 + ((i * j) % 7) * 0.13) % 1;
      return darker(mixed(BRICK, [0.6, 0.28, 0.15], odd * 0.8), (0.72 + 0.28 * v) * (j % 2 ? 0.8 : 1.05));
    },
    { rough: 1.5 },
  );
  const ring = (y: number, out: number, thick: number, dye: Dye) =>
    dyed(
      shifted(
        stood(
          lathed(
            [
              [wall(y) - 0.1, y - thick],
              [wall(y) + out, y - thick * 0.7],
              [wall(y) + out, y + thick * 0.7],
              [wall(y) - 0.1, y + thick],
            ],
            1,
            36,
          ),
        ),
        0,
        0,
        MIDDLE,
      ),
      dye,
    );
  return mergeMeshes([bricks, ring(foot + 0.2, 0.18, 0.28, [0.4, 0.34, 0.27]), ring(head - 0.1, 0.3, 0.26, CREAM)]);
}
/** The cap, which is tarred, with a ridge of cream boards at its foot and a pole for the flag. */
const CAP = { wide: 2.35, tall: 2.45 } as const,
  POLE = { x: 0.1, y: TOWER.head + CAP.tall - 0.3, z: MIDDLE + 0.1, tall: 2.6 } as const;
const cap = (): Mesh =>
  mergeMeshes([
    shifted(
      faded(
        stood(
          lathed(
            [
              [CAP.wide, 0],
              [CAP.wide + 0.08, 0.25],
              [CAP.wide * 0.93, 0.9],
              [CAP.wide * 0.72, 1.55],
              [CAP.wide * 0.4, 2.1],
              [0, CAP.tall],
            ],
            1,
            32,
          ),
        ),
        1,
        0,
        2.4,
        [0.03, 0.075, 0.06],
        [0.07, 0.16, 0.12],
      ),
      0,
      TOWER.head,
      MIDDLE,
    ),
    // the great shaft, out of the front of it to the hub
    dyed(
      shifted(
        lathed(
          [
            [0.62, 0],
            [0.62, HUB.z - MIDDLE - 0.4],
          ],
          2,
          16,
        ),
        0,
        HUB.y,
        MIDDLE,
      ),
      DYE.oak,
    ),
    dyed(
      shifted(
        lathed(
          [
            [1.05, 0],
            [1.05, 0.3],
            [0.62, 0.4],
          ],
          2,
          20,
        ),
        0,
        HUB.y,
        MIDDLE + CAP.wide * SQUASH - 0.15,
      ),
      CREAM,
    ),
    dyed(
      limb(
        [
          [POLE.x, POLE.y, POLE.z],
          [POLE.x, POLE.y + POLE.tall, POLE.z],
        ],
        0.11,
        6,
      ),
      CREAM,
    ),
    metalled(shifted(ball(0.24, 0.24, 0.24, 10), POLE.x, POLE.y + POLE.tall + 0.15, POLE.z), DYE.gold),
  ]);

/** The door and the windows: where the middle of the foot of each is, how wide and how tall. */
const DOOR = { x: 0.95, y: TOWER.foot + 0.15, w: 1.35, h: 2.1 } as const;
const OPENINGS = [DOOR, { x: 0.85, y: -0.95, w: 0.95, h: 1.2 }, { x: -0.95, y: -2.35, w: 0.95, h: 1.2 }] as const;
type Opening = (typeof OPENINGS)[number];
/** How high the top of one is at a place across it, which is round. */
const arch = ({ w, h }: Opening, across: number) => h - w / 2 + (w / 2) * Math.sqrt(Math.max(0, 1 - across * across));
/** What gives light in it, on the wall. */
const pane = (o: Opening): Mesh =>
  finished(
    sheet(10, 6, (u, v) => {
      const across = Math.min(1, Math.max(-1, 2 * u - 1));
      return onWall(o.x + (across * o.w) / 2, o.y + arch(o, across) * v, 0.05);
    }),
    1,
    1,
    1,
  );
/** What is round it, and the bars across a window. */
function surround(o: Opening): Mesh {
  const line = Array.from({ length: 9 }, (_, i): Vec3 => {
    const a = Math.PI * (1 - i / 8);
    return onWall(o.x + (o.w / 2 + 0.08) * Math.cos(a), o.y + o.h - o.w / 2 + (o.w / 2 + 0.08) * Math.sin(a), 0.08);
  });
  const path = [onWall(o.x - o.w / 2 - 0.08, o.y, 0.08), ...line, onWall(o.x + o.w / 2 + 0.08, o.y, 0.08)],
    bars: Mesh[] = [];
  if (o !== DOOR)
    bars.push(
      limb([onWall(o.x, o.y, 0.1), onWall(o.x, o.y + o.h, 0.1)], 0.06, 4),
      limb([onWall(o.x - o.w / 2, o.y + 0.6, 0.1), onWall(o.x + o.w / 2, o.y + 0.6, 0.1)], 0.06, 4),
      limb([onWall(o.x - o.w / 2 - 0.2, o.y - 0.05, 0.16), onWall(o.x + o.w / 2 + 0.2, o.y - 0.05, 0.16)], 0.13, 6),
    );
  return dyed(mergeMeshes([limb(path, 0.13, 6), ...bars]), CREAM);
}

/** Flour that has been ground, beside the door. */
const sacks = (): Mesh =>
  mergeMeshes(
    SACKS.map(([x, z, lean]) =>
      shifted(
        tipped(
          faded(
            lathed(
              [
                [0.36, 0],
                [0.5, 0.2],
                [0.47, 0.75],
                [0.16, 1.02],
                [0.13, 1.1],
                [0.27, 1.32],
                [0.1, 1.28],
              ],
              1,
              12,
            ),
            1,
            0,
            1,
            [0.4, 0.31, 0.19],
            [0.78, 0.68, 0.48],
          ),
          2,
          lean,
        ),
        x,
        level(z) + 0.6,
        z,
      ),
    ),
  );
const SACKS: readonly Vec3[] = [
  [2.35, 5.35, 0.16],
  [3.05, 5.45, -0.1],
];

// ---- the sails ----

/** Where the cloth begins and ends along a sail, how wide the frame is behind the spar, and how wide the boards before it are. */
const CLOTH = { from: 1.55, to: REACH - 0.75 } as const,
  FRAME = 1.95,
  BOARDS = 0.5;
/** How far back a sail is, so far behind its spar and so far out: it is set to the wind, and more so near the hub. */
const set = (x: number, r: number) => -x * (0.36 - 0.2 * (r / REACH));
/** One sail that goes up from the hub, and to the left as it turns. */
function sail(): Mesh {
  const wood: Dye = [0.2, 0.085, 0.035];
  const lath = (a: Vec2, b: Vec2, wide: number) => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]],
      long = Math.hypot(dx, dy),
      piece = cut([[0, -wide / 2], [long, -wide / 2], [long, wide / 2], [0, wide / 2]], 0, 0.12); // prettier-ignore
    const mesh = shifted(tipped(piece, 2, Math.atan2(dy, dx)), a[0], a[1], -0.16),
      { positions: p } = mesh;
    for (let i = 0; i < p.length; i += 3) p[i + 2] += set(p[i], p[i + 1]);
    return dyed(mesh, wood);
  };
  const rungs = 9,
    at = (i: number) => CLOTH.from + ((REACH - 0.1 - CLOTH.from) * i) / (rungs - 1);
  return mergeMeshes([
    // the spar, which is as deep as it is wide at the hub
    dyed(
      limb(
        [
          [0, 0.3, 0],
          [0, REACH * 0.6, 0],
          [0, REACH, 0],
        ],
        [0.3, 0.23, 0.15],
        7,
      ),
      [0.3, 0.13, 0.05],
    ),
    // the frame: rungs across it, and rails along it
    ...Array.from({ length: rungs }, (_, i) => lath([-0.05, at(i)], [FRAME, at(i)], 0.13)),
    ...[1, 0.5].map((k) => lath([FRAME * k, at(0)], [FRAME * k, at(rungs - 1)], 0.13)),
    // the boards that go before
    sheet(
      2,
      6,
      (u, v) => {
        const r = CLOTH.from + (REACH - 0.15 - CLOTH.from) * v,
          x = -BOARDS * (1 - u);
        return [x, r, set(x, r) + 0.06];
      },
      (_, v) => darker([0.55, 0.2, 0.08], 0.8 + 0.3 * (Math.round(v * 6) % 2)),
    ),
    // and the cloth, which is blown back between the rungs and is brailed up short of the tip
    sheet(
      8,
      24,
      (u, v) => {
        const x = 0.1 + (FRAME - 0.04) * u,
          long = CLOTH.to - CLOTH.from - 0.7 * u * u,
          r = CLOTH.from + long * v,
          rung = ((r - CLOTH.from) / (at(1) - at(0))) * Math.PI;
        return [x, r, set(x, r) + 0.19 - 0.09 * Math.abs(Math.sin(rung)) - 0.1 * Math.sin(Math.PI * u)];
      },
      (u, v) => {
        const long = CLOTH.to - CLOTH.from - 0.7 * u * u,
          rung = ((long * v) / (at(1) - at(0))) * Math.PI;
        return darker([0.98, 0.88, 0.67], (0.55 + 0.45 * Math.abs(Math.sin(rung)) ** 0.5) * (u === 0.5 ? 0.72 : 1));
      },
      { rough: 1.8 },
    ),
  ]);
}
const sails = (): Mesh => {
  const one = sail();
  return mergeMeshes([
    // each is a copy of the one, since what is turned is turned where it lies
    each(4, (i) => tipped(mergeMeshes([one]), 2, (i / 4) * TAU)),
    // what they are all let into
    dyed(
      lathed(
        [
          [0.75, -0.55],
          [0.8, 0.2],
          [0.62, 0.42],
        ],
        2,
        8,
      ),
      [0.3, 0.13, 0.05],
    ),
  ]);
};
/** The brass on the end of the great shaft, which is round, and so is not seen to go with them. */
const boss = (): Mesh =>
  shifted(
    metalled(
      lathed(
        [
          [0.66, 0.38],
          [0.66, 0.5],
          [0.42, 0.72],
          [0, 0.85],
        ],
        2,
        18,
      ),
      DYE.gold,
      0.8,
    ),
    0,
    HUB.y,
    HUB.z,
  );
/** How many lamps there are along each, and how far before the foot of the mill a sail is as a beat ends: it is heard as it goes by. */
const LAMPS = 5,
  BEFORE = 0.22;
/** The light of an oil lamp, and of a room with one in it. */
const LIT: Colour = [1, 0.46, 0.08],
  GLOW: Colour = [1, 0.36, 0.05];

// ---- the boat, the flag and the miller ----

/** A cloth that is seen from both sides. */
const both = (at: (u: number, v: number) => Vec3, dye: (u: number, v: number) => Dye): Mesh =>
  mergeMeshes([
    sheet(6, 8, at, dye, { rough: 1.6 }),
    sheet(
      6,
      8,
      (u, v) => {
        const [x, y, z] = at(1 - u, v);
        return [x, y, z - 0.05];
      },
      (u, v) => dye(1 - u, v),
      { rough: 1.6 },
    ),
  ]);
/** A boat that goes along x, afloat on nought. */
function boat(): Mesh {
  const L = 2.15,
    half = (u: number) => 0.72 * Math.max(0, 1 - Math.abs(2 * u - 1) ** 2.6) ** 0.7,
    // the bow and the stern are higher than the middle
    top = (u: number) => 0.55 + 0.55 * (2 * u - 1) ** 2 * (u > 0.5 ? 1.25 : 0.8);
  const hull = sheet(
    16,
    8,
    (u, v) => {
      const a = Math.PI * (1 - v),
        x = L * (2 * u - 1);
      return [x * (1 - 0.12 * Math.sin(a)), top(u) - (top(u) + 0.35) * Math.sin(a) ** 0.8, -half(u) * Math.cos(a)];
    },
    (_, v) => {
      const up = Math.abs(2 * v - 1);
      return up > 0.7 ? CREAM : [0.5, 0.13, 0.04];
    },
    { rough: 1.6 },
  );
  const deck = sheet(
    12,
    2,
    (u, v) => [L * (2 * u - 1), top(u) - 0.1, half(u) * (1 - 2 * v)],
    () => [0.5, 0.29, 0.12],
  );
  const mast = 4.3,
    tan: Dye = [0.62, 0.17, 0.05];
  return mergeMeshes([
    hull,
    deck,
    dyed(limb([[0.35, 0.3, 0], [0.35, mast, 0]], [0.11, 0.07], 6), DYE.pine), // prettier-ignore
    dyed(limb([[0.35, 1.05, 0.05], [-1.95, 1.2, 0.25]], 0.08, 5), DYE.pine), // prettier-ignore
    both(
      (u, v) => {
        const back = 0.24 - 2.1 * (1 - u) * (1 - 0.72 * v);
        return [back, 1.2 + (2.75 - 0.45 * (1 - u)) * v, 0.2 * (1 - u) + 0.32 * Math.sin(Math.PI * u) * (1 - 0.5 * v)];
      },
      (u, v) => darker(tan, 0.85 + 0.3 * Math.sin(u * 5 + v * 3)),
    ),
    both(
      (u, v) => [
        0.5 + 1.5 * u * (1 - v),
        0.95 + 0.3 * u + (2.85 - 0.3 * u) * v,
        0.22 * Math.sin(Math.PI * u) * (1 - v),
      ],
      () => CREAM,
    ),
  ]);
}
/** The flag, that is flown along x from the pole. */
const flag = (): Mesh =>
  both(
    (u, v) => {
      const x = 2.5 * u * (1 - 0.16 * (1 - Math.abs(2 * v - 1)) * rise(0.6, 1, u));
      return [x, (v - 0.5) * 1.15 * (1 - 0.12 * u), 0.22 * Math.sin(u * 7) * u];
    },
    (_, v) => (v > 0.67 ? [0.75, 0.16, 0.05] : v > 0.33 ? CREAM : [0.75, 0.16, 0.05]),
  );
/** The miller, in his apron and his white hat, standing on nought; and an arm of his, up from the shoulder. */
const miller = (): Mesh =>
  mergeMeshes([
    dyed(lathed([[0.62, 0], [0.56, 0.6], [0.44, 1.15], [0.2, 1.4]], 1, 14), [0.07, 0.16, 0.34]), // prettier-ignore
    dyed(shifted(ball(0.42, 0.6, 0.2, 12), 0, 0.62, 0.45), [0.9, 0.86, 0.74]),
    dyed(shifted(ball(0.42, 0.42, 0.42, 14), 0, 1.72), DYE.skin),
    dyed(shifted(ball(0.12, 0.1, 0.12, 8), 0, 1.68, 0.42), DYE.blush),
    ...[-1, 1].map((s) => dyed(shifted(ball(0.06, 0.08, 0.05, 6), 0.16 * s, 1.8, 0.38), DYE.ink)),
    dyed(shifted(ball(0.3, 0.12, 0.14, 8), 0, 1.55, 0.34), [0.85, 0.82, 0.75]),
    dyed(shifted(ball(0.52, 0.3, 0.5, 12), 0, 2.13), [0.85, 0.8, 0.68]),
    dyed(shifted(ball(0.36, 0.12, 0.34, 10), 0, 1.33), [0.75, 0.16, 0.05]),
  ]);
const arm = (): Mesh =>
  mergeMeshes([
    dyed(limb([[0, 0, 0], [0.1, 0.6, 0.05]], [0.17, 0.13], 8), [0.07, 0.16, 0.34]), // prettier-ignore
    dyed(shifted(ball(0.16, 0.18, 0.16, 8), 0.12, 0.78, 0.05), DYE.skin),
  ]);
/** Where he stands when he has come out. */
const OUT = { x: DOOR.x, z: 6.15 } as const;

// ---- what drives it ----

/** Where each dial's shaft goes to: the cap, and the foot of the island. */
const GOALS: readonly Vec3[] = [
  [0, HUB.y, 3.4],
  [0, -4, 1.4],
];
export const draw: Toymaker = (box, last) => {
  const { part, show, stretch, pose, shine } = box,
    drive = shaftsTo(box, 4.6, (_, dial) => GOALS[dial]);
  box.set(MATT, sky(), bank(), island(), sacks(), near(), tulips());
  box.set(VARNISH, water());
  box.set(VARNISH, tower(), cap(), boss(), ...OPENINGS.map(surround));
  const turning = part(sails(), MATT),
    boats = part(boat(), VARNISH),
    flags = part(flag(), MATT),
    him = part(miller(), VARNISH),
    arms = part(arm(), VARNISH),
    panes = part(mergeMeshes(OPENINGS.map(pane)), PAINT.lamp, 1, true),
    bulbs = part(lamp(), PAINT.lamp, 4 * LAMPS, true);

  return (toy) => {
    drive(toy);
    const { lamps } = toy,
      way = toy.facing[0],
      beat = toy.beat(0),
      a = toy.turned[0] - way * BEFORE;
    // one that should go the other way round is the same mill in a glass
    stretch(turning, 0, HUB.y, HUB.z, a, way, 1, 1);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < LAMPS; j++) {
        const r = 1.9 + ((REACH - 2.1) * j) / (LAMPS - 1),
          at = a + (i / 4) * TAU + Math.PI / 2;
        shine(bulbs, r * Math.cos(at), HUB.y + r * Math.sin(at), HUB.z + 0.2, 0.32, LIT, 0.1 + 2.6 * lamps);
      }
    shine(panes, 0, 0, 0, 1, GLOW, 0.02 + 1.7 * lamps);

    // the boat, about the island on its sweep. It is turned about its own upright and then tipped to the front, to be looked
    // down on as the water is, which is told as one turn about each of the three
    const gone = toy.turned[last] * toy.facing[last] - 1.05,
      x = LAP.x * Math.sin(gone),
      z = LAP.mid + LAP.z * Math.cos(gone),
      heading = Math.atan2(LAP.z * 1.3 * Math.sin(gone), LAP.x * Math.cos(gone)),
      c = Math.cos(heading),
      s = Math.sin(heading);
    pose(
      boats,
      x,
      level(z) + 0.06 * Math.sin(toy.beat(last) * TAU),
      z,
      Math.atan2(Math.sin(TIP), Math.cos(TIP) * c),
      Math.asin(Math.cos(TIP) * s),
      Math.atan2(Math.sin(TIP) * s, c) + 0.05 * Math.sin(toy.beat(last) * Math.PI),
    );

    // the flag hangs until there is a wind for it
    show(
      flags,
      POLE.x + 0.12,
      POLE.y + POLE.tall - 0.6 + 0.2 * lamps,
      POLE.z,
      -1.4 * (1 - rise(0, 1, lamps)) + 0.1 * Math.sin(beat * Math.PI) * lamps,
    );
    // and the miller is indoors
    const out = rise(0.2, 1, lamps),
      hz = MIDDLE + 0.2 + (OUT.z - MIDDLE - 0.2) * out,
      hy = level(hz) + 0.62;
    show(him, OUT.x, hy, hz);
    show(arms, OUT.x + 0.42, hy + 1.1, hz + 0.1, -0.35 + 0.4 * Math.sin(beat * TAU));
  };
};
