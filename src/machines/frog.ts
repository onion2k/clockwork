/**
 * A frog and a skipping rope, on a landing stage at dusk.
 *
 * The spring's rod goes up and down with a slotted bar across its head, and the
 * pin of a crank goes to and fro in the slot and round with it. The crank's
 * wheel has wooden pegs in its rim, which take round the pegs of a second wheel
 * that stands square to it, and so its shaft lies along the stage and swings
 * the rope: up behind the frog, over its head and down before it. The last
 * wheel's rod has a toadstool on its head, and kicks the frog up off it as
 * the rope comes by.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import type { Frog } from '../acts/frog';
import {
  ball,
  blocked,
  carved,
  dabbed,
  DYE,
  dyed,
  faded,
  GRAIN,
  lathed,
  limb,
  MATT,
  metalled,
  POURED,
  rise,
  shaded,
  sheet,
  shifted,
  sized,
  tipped,
  VARNISH,
  type Dye,
} from '../carve';
import { each, lamp, PAINT, WARM } from '../craft';
import { finished } from '../finishes';
import { AXLES } from '../level';
import type { Colour, Pool } from '../pool';
import { STAGE } from '../stage';
import { floorAt, FOOT, RAKE, ROD, THROW, type Boards, type Play } from './boards';

const TAU = Math.PI * 2;
const held = (v: number, most: number) => Math.min(most, Math.max(-most, v));

// ---- where everything is ----

/** The middle of a rod, which is as far off the back as the hole it comes up through. */
const STEM = ROD + 0.47;
/** The crank: where its axle is, how far out its pin is, and how far off the back its pegs go round. */
const CRANK = { x: AXLES.frog[0][0] * 10, y: 5.6, r: THROW / 2, z: 6.9 };
/** The pegs of the two wheels: how many, how far out they meet; and so how far off the back the second one's shaft lies. */
const PEGS = 10,
  MEET = 2.35,
  SHAFT = CRANK.z - MEET;
/** The rope: where its two ends are, how far out the arm has the one of them, and how far its middle swings, up and in depth. */
const NEAR = { x: -8.5, z: SHAFT, out: 1.5 },
  FAR = { x: 15.6, z: 7 },
  SWING = { y: 6, z: 3.9, bulge: 0.9 };
/** The toadstool: where its middle is, and how high the top of it is when it is down. */
const CAP = { x: AXLES.frog[1][0] * 10, y: -1, z: 7.6 };
/** How high the frog's feet go off that, and how far off the back it stands. */
const JUMP = 5.3,
  FROG_Z = 7.3;
/** Where the frog lies when it is down: this far along from the toadstool, on the boards. */
const TUMBLED = { x: 7.8, z: 7 };

/** How far up each rod comes, the spring's first: the one to the slotted bar on its head, and the other to the toadstool's gills. */
export const rods = (): readonly [Mesh, Mesh] => {
  const stem = (top: number, wide: number) =>
    shifted(
      lathed(
        [
          [0, 0],
          [wide, 0],
          [wide, top - FOOT - 0.8],
          [wide + 0.4, top - FOOT - 0.2],
          [0, top - FOOT],
        ],
        1,
        14,
      ),
      0,
      FOOT,
      STEM,
    );
  return [stem(CRANK.y - CRANK.r - 1.1, 0.48), stem(CAP.y - 1.05, 0.62)];
};

// ---- shapes of its own ----

/** How far a thing is laid back that is made facing the player, to lie on the boards or the water. */
const LAID = -Math.atan2(1, RAKE);
/** Something flat laid on the boards at a place on them. */
const laid = (mesh: Mesh, x: number, z: number, up = 0): Mesh => shifted(tipped(mesh, 0, LAID), x, floorAt(z) + up, z);

// ---- the pond at dusk ----

/** Where the boards stop and the water begins; how high the far bank is; and how high the paint goes. */
const BRINK = 2.3,
  BANK = 6.1,
  SKY = 20.6;
const WIDE = STAGE.w / 2 + 0.4;

function pond({ set }: Boards) {
  const sky = dyed(
    sheet(16, 30, (u, v) => [WIDE * (2 * u - 1), BANK - 1.4 + (SKY - BANK + 1.4) * v, 0.08]),
    [0.05, 0.06, 0.15],
    { glow: 0.1 },
  );
  faded(sky, 1, BANK - 1, BANK + 8.5, [0.32, 0.1, 0.065], [0.024, 0.034, 0.1]);
  dabbed(sky, [MOON.x, MOON.y, 0], 8, [0.13, 0.11, 0.14], 0.9);
  // clouds are dabs a great deal wider than they are high
  sized(sky, 1 / LONG, 1, 1);
  for (const [x, y, r, over] of CLOUDS) dabbed(sky, [x / LONG, y, 0], r, [0.36, 0.13, 0.11], over);
  sized(sky, LONG, 1, 1);
  /** A line of trees or of hills, as tall as it is told at each place along. */
  const ridge = (z: number, n: number, tall: (x: number) => number, dye: Dye, foot: Dye) =>
    faded(
      sheet(n, 2, (u, v) => {
        const x = WIDE * (2 * u - 1);
        return [x, BANK - 0.7 + (0.7 + tall(x)) * v, z + 0.35 * Math.sin((v * Math.PI) / 2)];
      }),
      1,
      BANK - 0.4,
      BANK + 2.4,
      foot,
      dye,
    );
  // the water comes from under the far bank to the edge of the boards: the trees are in the far of it, then the sky, and it is deep near by
  const shore = floorAt(BRINK + 0.3) + 0.18,
    mid = 3.7;
  const water = (up: number, from: number, to: number, near: Dye, far: Dye) =>
    faded(
      sheet(12, up, (u, v) => {
        const y = from + (to - from) * v,
          z = Math.max(0.24, BRINK + 0.3 - (y - shore) / RAKE, 0.6 - 0.06 * y);
        return [WIDE * (2 * u - 1), y, z];
      }),
      1,
      from,
      to,
      near,
      far,
    );
  const EVENING: Dye = [0.15, 0.07, 0.085];
  const moon = dyed(ball(1.9, 1.9, 0.25, 20), [0.66, 0.54, 0.34], { glow: 0.3 });
  for (const [x, y, r] of [
    [-0.6, 0.6, 0.8],
    [0.7, -0.3, 0.6],
    [-0.3, -0.9, 0.55],
  ])
    dabbed(moon, [x, y, 0.2], r, [0.4, 0.32, 0.24], 0.6);
  /** Light lying on the water, in strips that are longer the nearer they are. */
  const glimmer = (x: number, y: number, w: number, dye: Dye, glow = 0) =>
    shifted(dyed(ball(w / 2, 0.1 + 0.02 * w, 0.1, 6), dye, { glow }), x, y, 0.75 - 0.07 * y);
  set(
    MATT,
    sky,
    shifted(moon, MOON.x, MOON.y, 0.1),
    ...STARS.map(([x, y]) => shifted(dyed(ball(0.09, 0.09, 0.05, 4), DYE.ivory, { glow: 0.5 }), x, y, 0.12)),
    ridge(0.12, 24, (x) => 2.4 + 1.2 * Math.sin(x * 0.21 + 1) + 0.5 * Math.sin(x * 0.5), [0.05, 0.035, 0.085], [0.12, 0.05, 0.07]), // prettier-ignore
    ridge(0.3, 88, (x) => 0.7 + 0.5 * Math.sin(x * 0.33) + 0.8 * Math.abs(Math.sin(x * 0.85 + 2)) + 0.35 * Math.abs(Math.sin(x * 2.1)), [0.012, 0.025, 0.028], [0.02, 0.03, 0.036]), // prettier-ignore
    water(10, shore, mid, [0.002, 0.06, 0.12], EVENING),
    water(4, mid, BANK, EVENING, [0.02, 0.025, 0.04]),
    ...[0, 1, 2, 3, 4, 5].map((i) =>
      glimmer(
        MOON.x + (i % 2 ? 0.45 : -0.35),
        BANK - 0.6 - i * 0.78,
        1.5 + 0.4 * ((i * 3) % 4) + i * 0.15,
        [0.6, 0.45, 0.25],
        0.18,
      ),
    ),
    ...[-15, -9, -6, -1, 2.5, 5, 15.5, 18].map((x, i) =>
      glimmer(x, 1.9 + ((i * 7) % 5) * 0.72, 2.6 + ((i * 3) % 4) * 0.8, i % 2 ? [0.2, 0.1, 0.11] : [0.05, 0.1, 0.14]),
    ),
    // leaves on the water, and a flower
    ...LEAVES.map(([x, z, r, turn]) =>
      laid(tipped(faded(leaf(r), 0, -r, r, [0.03, 0.1, 0.04], [0.11, 0.25, 0.05]), 2, turn), x, z, 0.24),
    ),
    shifted(lily(), 9.7, floorAt(1.5) + 0.5, 1.6),
  );
}
/** How much longer a cloud is than it is high; and where they are, how high each is, and how plain. */
const LONG = 7;
const CLOUDS: readonly (readonly [number, number, number, number])[] = [
  [-12, 13, 1, 0.45],
  [-6, 10.6, 1.1, 0.7],
  [6.5, 11.3, 1.2, 0.75],
  [15, 9.6, 1, 0.8],
  [1, 9, 0.9, 0.6],
];
const STARS: readonly Vec2[] = [
  [-17, 15.5],
  [-12.4, 16.6],
  [-9, 14.4],
  [-4.4, 15.9],
  [-1.6, 13.5],
  [3.4, 16.4],
  [6, 14.8],
  [13.4, 16.2],
  [16.8, 13.9],
  [18.6, 16.4],
];
const MOON = { x: 10, y: 12.4 };
/** Where the leaves are on the water: along, off the back, how large, and which way they lie. */
const LEAVES: readonly (readonly [number, number, number, number])[] = [
  [-6.4, 1.5, 1.7, 0.6],
  [-3.6, 1, 1.2, 2.4],
  [7.4, 1.1, 1.4, 3.4],
  [9.9, 1.5, 1.8, 1.2],
];
/** A leaf that lies on the water, with a cleft in it. */
const leaf = (r: number): Mesh =>
  carved(
    Array.from({ length: 18 }, (_, i): Vec2 => {
      const a = 0.2 + (i / 17) * (TAU - 0.4);
      return [r * Math.cos(a), r * Math.sin(a)];
    }).concat([[r * 0.25, 0]]),
    0,
    0.16,
    { edge: 0.1, swell: 0, steps: 1 },
  );
/** The flower among them, open. */
const lily = (): Mesh =>
  mergeMeshes([
    ...Array.from({ length: 12 }, (_, i) => {
      const inner = i >= 7,
        a = ((i + (inner ? 0.5 : 0)) / (inner ? 5 : 7)) * TAU;
      const petal = faded(ball(0.3, 0.85, 0.16, 8), 1, -0.8, 0.8, [0.7, 0.2, 0.26], [0.86, 0.7, 0.64]);
      return tipped(tipped(shifted(petal, 0, 0.75), 0, inner ? 0.45 : 1.05), 1, a);
    }),
    dyed(ball(0.3, 0.3, 0.3, 8), DYE.gold),
  ]);

/** A clump of rushes: blades that lean out as they go up, and the heads of them over that. */
function rushes(x: number, z: number, blades: readonly [number, number][], heads: readonly [number, number][]): Mesh {
  const foot = floorAt(z);
  return shifted(
    mergeMeshes([
      ...blades.map(([lean, tall], i) =>
        faded(
          // a strap with a fold down the middle of it, that bends over as it narrows
          sheet(2, 7, (u, v) => {
            const wide = 0.42 * (1 - v ** 2.2) + 0.02;
            return [
              lean * (0.25 * v + 0.75 * v ** 2.4) + wide * (2 * u - 1),
              tall * (v - 0.12 * v ** 4),
              0.12 * i + 0.5 * v * v - 0.22 * Math.abs(2 * u - 1) * (1 - v),
            ];
          }),
          1,
          0,
          tall,
          [0.02, 0.05, 0.025],
          i % 2 ? [0.12, 0.2, 0.05] : [0.06, 0.16, 0.06],
        ),
      ),
      ...heads.flatMap(([lean, tall]) => [
        dyed(
          limb(
            [
              [lean * 0.2, 0, 0],
              [lean, tall + 1.7, 0],
            ],
            [0.17, 0.08],
            5,
          ),
          [0.13, 0.17, 0.05],
        ),
        shifted(
          tipped(faded(ball(0.52, 1.45, 0.52, 8), 1, -1.4, 1.4, [0.1, 0.04, 0.02], [0.24, 0.1, 0.04]), 2, -lean / tall),
          lean * 0.93,
          tall,
          0,
        ),
      ]),
    ]),
    x,
    foot,
    z,
  );
}

// ---- the works that turn the rope ----

/** Iron that has been blacked, and is worn grey where it stands out. */
const IRON: Dye = [0.032, 0.04, 0.042];
/** The pegs of a wheel, which are of wood and are put in from its rim or from its face. */
const PEG: Dye = [0.66, 0.42, 0.19];

function works({ set, actor, pose, show }: Boards) {
  const { x, y, r, z } = CRANK,
    lug = (mx: number, my: number, mz: number, wide: number) =>
      shifted(
        metalled(
          lathed(
            [
              [0, 0],
              [wide, 0],
              [wide + 0.12, 0.2],
              [wide + 0.12, 0.8],
              [wide, 1],
              [0, 1],
            ],
            2,
            16,
          ),
          DYE.brass,
          0.9,
        ),
        mx,
        my,
        mz,
      );
  const post = NEAR.x - 1.7;
  /** What a leg is bolted down by, flat on the boards. */
  const stub = (sx: number, sz: number) =>
    laid(dyed(lathed([[0, 0], [1.25, 0], [1.2, 0.3], [0.8, 0.42], [0.62, 1], [0, 1]], 2, 14), IRON), sx, sz); // prettier-ignore
  /** A leg of it, cast with a ring at its neck and at its ankle. */
  const leg = (top: Vec3, base: Vec3) => {
    const along = (t: number) => top.map((v, k) => v + (base[k] - v) * t) as Vec3;
    return [
      dyed(limb([top, along(0.5), base], [0.42, 0.5, 0.64], 7), IRON),
      ...[0.22, 0.8].map((t) => shifted(dyed(ball(0.72 + 0.12 * t, 0.26, 0.72, 8), IRON), ...along(t))),
    ];
  };
  set(
    POURED,
    // what holds the crank: two iron legs behind it, and a bar from the one to the other
    ...[-1, 1].flatMap((side) => [
      ...leg([x + side * 0.4, y, z - 1.5], [x + side * 2.5, floorAt(z - 1.4) + 0.3, z - 1.4]),
      stub(x + side * 2.5, z - 1.4),
    ]),
    shifted(dyed(blocked(3.2, 0.5, z - 1.7, 0.5, 0.12), IRON), x, -0.4),
    // and what holds the rope's shaft, and goes up and over to keep the rod upright
    ...leg([post, y - 0.6, SHAFT], [post, floorAt(SHAFT) + 0.3, SHAFT]),
    stub(post, SHAFT),
    dyed(
      limb(
        [
          [post, y, SHAFT],
          [post, y + 1.7, SHAFT + 0.1],
          [post - 0.6, y + 3.7, SHAFT + 1.5],
          [x + 0.6, y + 4.1, STEM],
        ],
        [0.62, 0.52, 0.48, 0.42],
        9,
      ),
      IRON,
    ),
  );
  set(
    VARNISH,
    lug(x, y, z - 2, 0.8),
    shifted(metalled(lathed([[0, 0], [0.85, 0], [0.95, 0.2], [0.95, 0.9], [0.85, 1.1], [0, 1.1]], 0, 16), DYE.brass, 0.9), post - 0.55, y, SHAFT), // prettier-ignore
    shifted(metalled(lathed([[0, 0], [0.8, 0], [0.92, 0.2], [0.92, 0.9], [0.8, 1.1], [0, 1.1]], 1, 16), DYE.brass, 0.9), x, y + 3.5, STEM), // prettier-ignore
  );
  const red = DYE.red,
    deep: Dye = [red[0] * 0.45, red[1] * 0.5, red[2] * 0.5];
  // the crank's wheel, about its axle: the pegs in its rim, the web and the weight on it, and the pin the rod has hold of
  const wheel = actor(
    mergeMeshes([
      dyed(
        lathed(
          [
            [0, -0.5],
            [2, -0.5],
            [2.12, -0.35],
            [2.12, 0.35],
            [2, 0.5],
            [1.72, 0.5],
            [1.62, 0.25],
            [0, 0.25],
          ],
          2,
          28,
        ),
        red,
      ),
      dyed(shifted(lathed([[0, 0], [1.6, 0], [1.6, 0.05], [0, 0.05]], 2, 20), 0, 0, 0.23), deep), // prettier-ignore
      each(PEGS, (i) =>
        tipped(
          shifted(
            dyed(
              lathed(
                [
                  [0, 0],
                  [0.27, 0],
                  [0.27, 0.75],
                  [0.15, 0.95],
                  [0, 0.95],
                ],
                1,
                7,
              ),
              PEG,
            ),
            0,
            2,
          ),
          2,
          (i / PEGS) * TAU,
        ),
      ),
      dyed(shifted(blocked(1.1, 2.7, 0.2, 0.75, 0.2, 0.5), 0, -0.85), red),
      dyed(carved([[-1.5, 0.35], [1.5, 0.35], [1.45, 1], [0.8, 1.62], [0, 1.78], [-0.8, 1.62], [-1.45, 1]], 0.2, 0.7, { edge: 0.2, swell: 0 }), red), // prettier-ignore
      metalled(shifted(lathed([[0, 0], [0.5, 0], [0.5, 0.35], [0.3, 0.5], [0, 0.5]], 2, 12), 0, 0, 0.9), DYE.brass, 0.9), // prettier-ignore
      metalled(shifted(lathed([[0, 0], [0.4, 0], [0.4, 2], [0.55, 2.05], [0.5, 2.35], [0, 2.45]], 2, 12), 0, -r, 0.7), DYE.steel, 0.9), // prettier-ignore
    ]),
    VARNISH,
  );
  // the slotted bar on the rod's head, and the tail of the rod that goes up through the arm of the frame
  const slot = actor(
    mergeMeshes([
      ...[-0.92, 0.92].map((up) => shifted(dyed(blocked(5.3, 0.86, STEM - 0.5, 1, 0.22, 0.35), red), 0, up)),
      ...[-1, 1].map((side) => shifted(dyed(blocked(0.8, 2.4, STEM - 0.5, 1.05, 0.25, 0.38), red), side * 2.5, 0)),
      ...[-0.5, 0.5].map((up) => shifted(metalled(blocked(4.3, 0.12, STEM - 0.45, 0.9, 0.04), DYE.brass, 0.8), 0, up)),
      shifted(dyed(lathed([[0, 0], [0.75, 0], [0.42, 0.5], [0.42, 4.9], [0, 4.9]], 1, 12), red), 0, 1.3, STEM), // prettier-ignore
      shifted(metalled(ball(0.72, 0.72, 0.72, 14), DYE.brass, 0.9), 0, 6.6, STEM),
    ]),
    VARNISH,
  );
  // the second wheel, on the rope's shaft: its pegs come out of its face, and the shaft goes along behind to the rope's arm
  const face = x - 2 - 0.95 - 0.12,
    arm = NEAR.x - face;
  const second = actor(
    mergeMeshes([
      dyed(
        shifted(
          lathed(
            [
              [0, 0],
              [2.6, 0],
              [2.85, 0.15],
              [2.85, 0.65],
              [2.7, 0.8],
              [0, 0.8],
            ],
            0,
            26,
          ),
          -0.8,
          0,
        ),
        red,
      ),
      each(PEGS, (i) => {
        const a = ((i + 0.5) / PEGS) * TAU;
        return shifted(
          dyed(
            lathed(
              [
                [0, 0],
                [0.27, 0],
                [0.27, 0.75],
                [0.15, 0.95],
                [0, 0.95],
              ],
              0,
              7,
            ),
            PEG,
          ),
          0,
          MEET * Math.cos(a),
          MEET * Math.sin(a),
        );
      }),
      metalled(shifted(lathed([[0, 0], [0.42, 0], [0.42, arm], [0, arm]], 0, 10), -0.4, 0), DYE.steel, 0.9), // prettier-ignore
      // the arm, which hangs down as the rope does
      dyed(limb([[arm - 0.5, 0.3, 0], [arm - 0.5, -NEAR.out, 0]], [0.62, 0.42], 10), red), // prettier-ignore
      metalled(shifted(ball(0.5, 0.5, 0.5, 12), arm - 0.05, -NEAR.out, 0), DYE.brass, 0.9),
    ]),
    VARNISH,
  );
  return (turn: number, red: number) => {
    show(wheel, x, y, z, turn);
    show(slot, x, y - r + THROW * red);
    pose(second, face, y, SHAFT, turn, 0);
  };
}

/** What the far end of the rope is made fast to: a pile of the landing stage, with a lantern on it. */
function pile({ set }: Boards) {
  const x = 17.2,
    foot = floorAt(FAR.z);
  set(
    GRAIN,
    // turned with its grain along x and stood up, as the grain is laid on
    shifted(
      tipped(
        faded(lathed([[0, 0], [1.35, 0], [1.15, 3], [1.1, 9.6], [1.25, 9.8], [1.25, 10.4], [1, 10.7], [0, 10.7]], 0, 10), 0, 0, 6, [0.05, 0.035, 0.015], [0.24, 0.125, 0.055]), // prettier-ignore
        2,
        Math.PI / 2,
      ),
      x,
      foot,
      FAR.z,
    ),
    // the last board of the landing stage, over the water
    shifted(dyed(blocked(STAGE.w, 0.7, 0, 0.6, 0.2), [0.2, 0.105, 0.045]), 0, floorAt(BRINK) + 0.1, BRINK),
  );
  const ring = (r: number, up: number, thick: number, dye: Dye) =>
    shifted(
      dyed(
        lathed(
          Array.from({ length: 5 }, (_, i): Vec2 => {
            const a = -Math.PI / 2 + (i / 4) * Math.PI;
            return [r + thick * Math.cos(a), thick * Math.sin(a)];
          }),
          1,
          14,
        ),
        dye,
      ),
      x,
      foot + up,
      FAR.z,
    );
  set(
    VARNISH,
    // old rope wound round it, and the swivel the skipping rope turns in
    ...[0, 1, 2].map((i) => ring(1.12, 7 - i * 0.6, 0.34, [0.42, 0.29, 0.14])),
    shifted(metalled(lathed([[0, 0], [0.5, 0], [0.62, 0.3], [0.62, 1.1], [0.3, 1.5], [0, 1.5]], 0, 14), DYE.brass, 0.9), FAR.x - 0.4, CRANK.y, FAR.z), // prettier-ignore
    // the lantern
    shifted(metalled(lathed([[0, 0], [1.3, 0], [1.3, 0.35], [0.95, 0.6], [0, 0.6]], 1, 14), LAMP, 0.9), x, foot + 10.7, FAR.z), // prettier-ignore
    shifted(metalled(lathed([[0, 0], [1.35, 0], [1.4, 0.25], [0.75, 0.95], [0.4, 1.5], [0.42, 1.9], [0, 2]], 1, 14), LAMP, 0.9), x, foot + 13.4, FAR.z), // prettier-ignore
    ...[0, 1, 2, 3].map((i) => {
      const a = ((i + 0.5) / 4) * TAU;
      return metalled(
        limb(
          [
            [x + Math.cos(a), foot + 11.2, FAR.z + Math.sin(a)],
            [x + Math.cos(a), foot + 13.5, FAR.z + Math.sin(a)],
          ],
          0.12,
          5,
        ),
        LAMP,
      );
    }),
    // a stone or two with moss on them, where it goes into the boards
    ...[
      [-1.5, 1.2, 1],
      [1.4, 1.6, 1.25],
    ].map(
      ([dx, dz, r]) => // prettier-ignore
      shifted(faded(ball(r, r * 0.8, r, 10), 1, -0.3, 0.7, [0.07, 0.065, 0.06], [0.12, 0.18, 0.05]), x + dx, floorAt(FAR.z + dz) + 0.35, FAR.z + dz), // prettier-ignore
    ),
  );
}
/** Old brass that nobody has rubbed. */
const LAMP: Dye = [0.5, 0.28, 0.09];

// ---- the frog ----

const GREEN: Dye = [0.1, 0.33, 0.035],
  LIGHT: Dye = [0.27, 0.46, 0.07],
  DARK: Dye = [0.035, 0.16, 0.03],
  CREAM: Dye = [0.78, 0.62, 0.25];
/** Its thigh and its shin, and how high its ankle is off what it stands on. */
const THIGH = 2.7,
  SHIN = 2.5,
  ANKLE = 0.42;
/** Where its legs and its arms are joined to it, off the middle of its hips. */
const HIP = { x: 1.8, z: 0.2 },
  SHOULDER = { x: 2.3, y: 2.75, z: 0.9 };
const EYE = { x: 1.75, y: 6.5, z: 1.05 };

/** The whole of it but its limbs and its eyes, off the middle of its hips. */
function body(): Mesh {
  const trunk = dyed(ball(2.95, 2.8, 2.3, 22), GREEN, { rough: 1.35 });
  faded(trunk, 1, -2.6, 0.4, DARK, GREEN);
  dabbed(trunk, [0, -0.3, 2.5], 3.2, CREAM, 1.6);
  const head = dyed(ball(3.25, 2, 2.35, 26), GREEN, { rough: 1.25 });
  faded(head, 1, -1.1, 0.1, CREAM, GREEN);
  dabbed(head, [0, 1.4, 1.8], 1.7, LIGHT, 0.6);
  for (const side of [-1, 1]) dabbed(head, [side * 2.4, -0.35, 1.5], 1.1, [0.8, 0.3, 0.1], 0.75);
  // along the front of its face from one cheek to the other, and up at the ends
  const smile = Array.from({ length: 9 }, (_, i): Vec3 => {
    const a = ((i - 4) / 4) * 1.18,
      x = 3.25 * Math.sin(a) * 0.98,
      y = -0.72 + 1.05 * Math.sin(a) ** 2;
    return [x, y, 2.35 * Math.sqrt(Math.max(0, 1 - (x / 3.25) ** 2 - (y / 2) ** 2)) + 0.02];
  });
  return mergeMeshes([
    shifted(trunk, 0, 1.45),
    shifted(
      mergeMeshes([
        head,
        dyed(limb(smile, 0.15, 6), [0.05, 0.02, 0.012]),
        ...[-1, 1].flatMap((side) => [
          shifted(dyed(ball(0.14, 0.18, 0.1, 8), [0.03, 0.05, 0.015]), side * 0.5, 0.72, 2.16),
          shifted(faded(ball(1.36, 1.42, 1.15, 16), 1, -0.6, 1.2, GREEN, [0.16, 0.4, 0.05]), side * EYE.x, 1.85, -0.1),
        ]),
      ]),
      0,
      4.65,
      0.45,
    ),
    // a bow at its neck
    ...[-1, 1].map((side) =>
      shifted(
        dyed(
          carved(
            [
              [side * 0.1, -0.35],
              [side * 1.6, -0.85],
              [side * 1.85, 0],
              [side * 1.6, 0.85],
              [side * 0.1, 0.35],
            ],
            0,
            0.5,
            { edge: 0.35, swell: 0.25 },
          ),
          DYE.blue,
        ),
        0,
        2.75,
        2.05,
      ),
    ),
    shifted(dyed(ball(0.42, 0.5, 0.4, 10), [0.09, 0.3, 0.8]), 0, 2.75, 2.5),
  ]);
}
/** One eye, looking at the player. */
const eye = (): Mesh =>
  mergeMeshes([
    dyed(ball(1.14, 1.16, 1.1, 18), [0.84, 0.76, 0.56], { rough: 1.2 }),
    shifted(dyed(ball(0.86, 0.88, 0.3, 14), [0.78, 0.4, 0.04]), 0, 0, 0.84),
    shifted(dyed(ball(0.6, 0.7, 0.22, 14), DYE.ink), 0, 0, 1.02),
    shifted(dyed(ball(0.2, 0.2, 0.1, 6), [1, 1, 0.95], { glow: 0.3 }), -0.24, 0.3, 1.2),
  ]);
const thigh = (): Mesh => {
  const mesh = limb(
    [
      [0, -0.2, 0],
      [0, 1.1, 0.1],
      [0, THIGH, 0],
    ],
    [1.1, 1.2, 0.72],
    10,
  );
  faded(mesh, 2, -0.8, 1, DARK, GREEN);
  for (const [y, x] of [
    [0.4, 0.3],
    [1.5, -0.35],
    [2.4, 0.2],
  ])
    dabbed(mesh, [x, y, 1.15], 0.62, DARK, 0.9);
  return mesh;
};
const shin = (): Mesh =>
  faded(
    limb(
      [
        [0, 0, 0],
        [0, SHIN * 0.5, 0],
        [0, SHIN, 0],
      ],
      [0.68, 0.6, 0.45],
      8,
    ),
    1,
    0,
    SHIN,
    GREEN,
    LIGHT,
  );
/** A foot, off its ankle: three long toes with a web between them, going out from under it to the front. */
const foot = (): Mesh =>
  mergeMeshes([
    ...[-0.5, 0, 0.5].flatMap((a) => {
      const long = a ? 1.9 : 2.1,
        [x, z] = [long * Math.sin(a), long * Math.cos(a)];
      return [
        dyed(limb([[0, 0, -0.1], [x, -ANKLE + 0.24, z]], [0.42, 0.24], 7), LIGHT), // prettier-ignore
        shifted(dyed(ball(0.42, 0.32, 0.42, 8), [0.5, 0.56, 0.12]), x, -ANKLE + 0.3, z),
      ];
    }),
    sized(dyed(ball(0.95, 0.12, 0.95, 12), GREEN), 1, 1, 1),
  ]);
/** An arm, hanging from its shoulder, and the hand on the end of it. */
const HANG = 4.1;
const armOf = (): Mesh =>
  mergeMeshes([
    faded(
      limb(
        [
          [0, 0, 0],
          [0, -HANG * 0.5, 0.2],
          [0, -HANG + 0.45, 0.75],
        ],
        [0.72, 0.52, 0.36],
        8,
      ),
      1,
      -HANG,
      -1,
      LIGHT,
      GREEN,
    ),
    ...[-0.75, 0, 0.75].map((a) =>
      shifted(
        dyed(limb([[0, 0, 0], [0.95 * Math.sin(a), -0.3 - 0.35 * Math.cos(a), 0.55 * Math.cos(a)]], [0.26, 0.3], 6), LIGHT), // prettier-ignore
        0,
        -HANG + 0.62,
        0.8,
      ),
    ),
  ]);

/** How high its hips are over the soles of its feet, `u` through its part: it crouches, springs, tucks, reaches down, and gives as it lands. */
function stands(u: number): number {
  let p = 1.2;
  p += (4.8 - p) * rise(0.01, 0.08, u);
  p += (2.35 - p) * rise(0.09, 0.24, u);
  p += (3.5 - p) * rise(0.34, 0.47, u);
  p += (1.05 - p) * rise(0.49, 0.56, u);
  p += (SITS - p) * rise(0.58, 0.72, u);
  p += (1.2 - p) * rise(0.88, 1, u);
  return p;
}
/** And where it only sits, and how far through that is. */
const SITS = 1.6,
  SITTING = 0.75;

/** A turning, as its three rows, and what it is made of: about x, then about y, then about z. */
function turning(m: Float64Array, ax: number, ay: number, az: number) {
  const cx = Math.cos(ax),
    sx = Math.sin(ax),
    cy = Math.cos(ay),
    sy = Math.sin(ay),
    cz = Math.cos(az),
    sz = Math.sin(az);
  m[0] = cz * cy;
  m[1] = cz * sy * sx - sz * cx;
  m[2] = cz * sy * cx + sz * sx;
  m[3] = sz * cy;
  m[4] = sz * sy * sx + cz * cx;
  m[5] = sz * sy * cx - cz * sx;
  m[6] = -sy;
  m[7] = cy * sx;
  m[8] = cy * cx;
}

function frog({ actor, pose }: Boards) {
  const trunk = actor(body(), VARNISH),
    eyes = actor(eye(), VARNISH, 2),
    thighs = actor(thigh(), VARNISH, 2),
    shins = actor(shin(), VARNISH, 2),
    feet = actor(foot(), VARNISH, 2),
    arms = actor(armOf(), VARNISH, 2);
  // which way round it is, and a part of it is on it: written into each frame
  const it = new Float64Array(9),
    part = new Float64Array(9);
  let ox = 0,
    oy = 0,
    oz = 0;
  /** One of its parts, where that is on it, and turned as it is on it: about x, then y, then z. */
  const on = (pool: Pool, x: number, y: number, z: number, ax: number, ay: number, az: number) => {
    turning(part, ax, ay, az);
    const row = (r: number, c: number) =>
      it[r * 3] * part[c] + it[r * 3 + 1] * part[c + 3] + it[r * 3 + 2] * part[c + 6];
    pose(
      pool,
      ox + it[0] * x + it[1] * y + it[2] * z,
      oy + it[3] * x + it[4] * y + it[5] * z,
      oz + it[6] * x + it[7] * y + it[8] * z,
      Math.atan2(row(2, 1), row(2, 2)),
      Math.asin(held(-row(2, 0), 1)),
      Math.atan2(row(1, 0), row(0, 0)),
    );
  };
  return {
    /** Puts it with the middle of its hips here, turned so. */
    put(x: number, y: number, z: number, ax: number, ay: number, az: number) {
      ox = x;
      oy = y;
      oz = z;
      turning(it, ax, ay, az);
      pose(trunk, x, y, z, ax, ay, az);
    },
    /** A leg, with its ankle here off the middle of its hips; the knee goes where it has to. */
    leg(side: 1 | -1, x: number, y: number, z: number, droop: number, splay: number) {
      const hx = side * HIP.x,
        dx = x - hx,
        long = Math.hypot(dx, y),
        d = Math.min(THIGH + SHIN - 0.02, long),
        ex = dx / long,
        ey = y / long,
        a = (THIGH * THIGH - SHIN * SHIN + d * d) / (2 * d),
        h = side * Math.sqrt(Math.max(0, THIGH * THIGH - a * a)),
        kx = hx + ex * a - ey * h,
        ky = ey * a + ex * h;
      on(thighs, hx, 0, HIP.z, 0, 0, Math.atan2(hx - kx, ky));
      on(shins, kx, ky, HIP.z, 0, 0, Math.atan2(kx - x, y - ky));
      on(feet, x, y, z, droop, side * splay, 0);
    },
    arm(side: 1 | -1, out: number, forward: number) {
      on(arms, side * SHOULDER.x, SHOULDER.y, SHOULDER.z, forward, 0, side * out);
    },
    look(up: number, side: number, cross: number) {
      on(eyes, -EYE.x, EYE.y, EYE.z, -up, side + cross, 0);
      on(eyes, EYE.x, EYE.y, EYE.z, -up, side - cross, 0);
    },
  };
}

/** What it stands on: the head of the last wheel's rod, off the top of it. */
function toadstool(): Mesh {
  const cap = dyed(
    lathed(
      [
        [4.55, -1.72],
        [4.75, -1.42],
        [4.6, -1.05],
        [4.1, -0.6],
        [3.2, -0.24],
        [1.7, -0.04],
        [0, 0],
      ],
      1,
      28,
    ),
    DYE.blue,
  );
  // its gills, which are in the dark towards the stalk
  const gills = shaded(
    dyed(
      lathed(
        [
          [0, -0.85],
          [0.9, -0.95],
          [2.6, -1.3],
          [4.55, -1.72],
        ],
        1,
        28,
      ),
      [0.85, 0.62, 0.36],
      { rough: 1.8 },
    ),
    1,
    -0.8,
    -1.7,
    0.45,
  );
  const spots = [
    [-1.15, 4.1, 0.55],
    [-0.62, 4.45, 0.42],
    [-0.2, 3.9, 0.62],
    [0.32, 4.4, 0.5],
    [0.75, 4, 0.6],
    [1.25, 4.4, 0.42],
  ].map(([a, r, w]) =>
    shifted(
      dyed(ball(w, w * 0.62, 0.4, 10), DYE.ivory),
      r * Math.sin(a),
      r > 4.2 ? -0.95 : -0.6,
      r * Math.cos(a) - 0.1,
    ),
  );
  return sized(mergeMeshes([cap, gills, ...spots]), 1, 1, 0.55);
}

// ---- the rope ----

/** How many beads there are on it, and how many places it is reckoned at. */
const BEADS = 39,
  FINE = 40;
const bead = (dye: Dye): Mesh =>
  shifted(
    dyed(
      lathed(
        [
          [0, 0],
          [0.26, 0],
          [0.42, 0.16],
          [0.42, 0.64],
          [0.26, 0.8],
          [0, 0.8],
        ],
        0,
        7,
      ),
      dye,
    ),
    -0.4,
    0,
  );

function rope({ actor, pose }: Boards) {
  const beads = [actor(bead(DYE.red), VARNISH, BEADS), actor(bead(DYE.ivory), VARNISH, BEADS)] as const,
    line = new Float64Array((FINE + 1) * 3),
    far = new Float64Array(FINE + 1);
  /**
   * The rope, `turn` round from where it hangs lowest; and where the frog is in the way of it, `caught` round the front of its
   * legs by as much as that is over nought.
   */
  return (turn: number, caught: number) => {
    const c = Math.cos(turn),
      s = Math.sin(turn);
    for (let i = 0; i <= FINE; i++) {
      const t = i / FINE,
        out = Math.sin(Math.PI * t) ** 0.8,
        near = NEAR.out * (1 - t) * (1 - out),
        x = NEAR.x + (FAR.x - NEAR.x) * t;
      let z = NEAR.z + (FAR.z - NEAR.z) * t + SWING.bulge * out - (near + SWING.z * out) * s;
      const wrap = 10.3 - ((x - CAP.x) / 4.4) ** 2 * 3;
      if (caught > 0 && z < wrap) z += (wrap - z) * caught;
      line[i * 3] = x;
      line[i * 3 + 1] = CRANK.y - (near + SWING.y * out) * c;
      line[i * 3 + 2] = z;
      far[i] = i
        ? far[i - 1] + Math.hypot(x - line[i * 3 - 3], line[i * 3 + 1] - line[i * 3 - 2], z - line[i * 3 - 1])
        : 0;
    }
    // the beads are as far apart as each other, however it lies
    const each = far[FINE] / BEADS;
    for (let i = 0, k = 1; i < BEADS; i++) {
      const at = (i + 0.5) * each;
      while (k < FINE && far[k] < at) k++;
      const o = k * 3,
        u = (at - far[k - 1]) / (far[k] - far[k - 1]),
        dx = line[o] - line[o - 3],
        dy = line[o + 1] - line[o - 2],
        dz = line[o + 2] - line[o - 1];
      pose(
        beads[i % 3 ? 0 : 1],
        line[o - 3] + dx * u,
        line[o - 2] + dy * u,
        line[o - 1] + dz * u,
        0,
        -Math.atan2(dz, Math.hypot(dx, dy)),
        Math.atan2(dy, dx),
        each / 0.8,
      );
    }
  };
}

/** A star, for the frog to see when it is down. */
const star = (): Mesh =>
  finished(
    carved(
      Array.from({ length: 10 }, (_, i): Vec2 => {
        const a = (i / 10) * TAU + Math.PI / 2,
          r = i % 2 ? 0.42 : 1;
        return [r * Math.cos(a), r * Math.sin(a)];
      }),
      0,
      0.3,
      { edge: 0.12, swell: 0.15, steps: 1 },
    ),
    1,
    1,
    1,
  );
const STAR: Colour = [1, 0.8, 0.3];

export function play(boards: Boards): Play {
  const { set, actor, show, shine } = boards;
  pond(boards);
  set(
    MATT,
    rushes(15.4, 1.6, [[-2.4, 7.4], [-1, 9.6], [0.8, 8.6], [2.4, 7], [-3.4, 5], [3.6, 5.4]], [[-0.4, 9.2], [1.7, 7.6]]), // prettier-ignore
    rushes(-17.2, 1.4, [[-2, 8], [-0.4, 10.4], [1.4, 9], [3.2, 6.6], [-3, 5]], [[0.7, 11.6], [-1.6, 9.4]]), // prettier-ignore
    rushes(-4.4, 0.9, [[-1, 4], [0.2, 5.2], [1.2, 3.8]], []), // prettier-ignore
    rushes(-19.4, 8.8, [[-0.6, 5.4], [0.5, 6.4], [1.6, 4.6], [2.5, 3]], []), // prettier-ignore
    rushes(20, 9, [[0.6, 5.4], [-0.5, 6], [-1.7, 4.4], [-2.6, 2.8]], []), // prettier-ignore
  );
  pile(boards);
  const turned = works(boards),
    swung = rope(boards),
    it = frog(boards),
    cap = actor(toadstool(), VARNISH),
    lamps = actor(lamp(), PAINT.lamp, 6, true),
    stars = actor(star(), PAINT.lamp, 3, true);
  // one that has been down sits out what is left of a hop it was not there for the start of, or it would be up in the air at once
  let waits = false;
  return ({ act, jolt, a, b }, light, red, blue) => {
    const now = act as Frog;
    if (now.down) waits = true;
    else if (!now.blue) waits = false;
    const round = now.red * TAU;
    turned(round, red);
    const kicked = CAP.y + THROW * blue;
    show(cap, CAP.x, kicked, CAP.z);

    // how long it has been down: what has been knocked is that much stiller
    const since = now.down && jolt > 0 ? -Math.log(jolt) / 6 : 1,
      over = now.down ? rise(0, 0.26, since) : 0,
      down = now.down === 1 ? over : now.down,
      u = waits ? SITTING : b - Math.floor(b);
    const soles = Math.max(kicked, CAP.y + (waits ? 0 : JUMP * now.blue)),
      hips = soles + stands(u) * (1 - down) + SITS * down;
    // it is in the way of a rope that comes down on it while it is on its feet
    const low = CRANK.y - SWING.y * Math.cos(round),
      stuck = now.down
        ? 1 - rise(0, 0.07, since)
        : now.red > 0.6
          ? rise(soles - 0.5, soles + 0.4, low) * (1 - rise(soles + 5, soles + 7, low))
          : 0;
    swung(round, stuck);

    const air = rise(0.065, 0.13, u) - rise(0.4, 0.49, u),
      joy = rise(0.05, 0.2, u) - rise(0.36, 0.5, u),
      // it goes over sideways on to its back, and on round the same way to its feet again
      spin = now.down === 1 ? 2.8 * over : 2.8 + (TAU - 2.8) * (1 - now.down),
      flat = down * 0.4,
      flown = now.down === 1 ? Math.sin(Math.PI * over) * 4 : Math.sin(Math.PI * now.down) * 2,
      wag = down * Math.sin(since * 34) * 0.3;
    if (now.down) {
      // about the middle of it, which is this far over its hips
      const m = 2.4,
        x = CAP.x + TUMBLED.x * down,
        z = FROG_Z + (TUMBLED.z - FROG_Z) * down,
        y = hips + m + (floorAt(TUMBLED.z) + 3.7 - hips - m) * down + flown;
      it.put(
        x + Math.sin(spin) * Math.cos(flat) * m,
        y - Math.cos(spin) * Math.cos(flat) * m,
        z - Math.sin(flat) * m,
        flat,
        0,
        spin,
      );
    } else it.put(CAP.x, hips, FROG_Z, 0.1 * air - 0.12 * joy, 0, 0);
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1,
        reach = down ? -2.6 * down - (hips - soles) * (1 - down) : soles - hips;
      it.leg(
        side,
        side * (3.1 - 1.3 * air + 0.2 * down + wag * side),
        reach + ANKLE,
        0.7 - 0.5 * air,
        1 * air + 0.6 * down,
        0.45 - 0.2 * air,
      );
      it.arm(side, 0.12 + 2.1 * joy + down * 1.7 + wag, 0.1 - 0.3 * air);
    }
    if (down > 0.2) it.look(0.4 * Math.cos(since * 20), 0.4 * Math.sin(since * 20), 0.25);
    else it.look(held((low - (hips + EYE.y)) * 0.07, 0.42), 0, 0.08);

    // the lantern; and once all is well what flies about the rushes at night, which goes by the rope and stands when that does
    shine(lamps, 17.2, floorAt(FAR.z) + 12.3, FAR.z, 0.85, WARM, 0.45 + 1.6 * light);
    for (let i = 0; i < FLIES.length; i++)
      shine(
        lamps,
        FLIES[i][0] + 1.3 * Math.sin(a * 1.9 + i * 2.1),
        FLIES[i][1] + 0.9 * Math.sin(a * 2.7 + i),
        1.8,
        0.21 * light,
        FLY,
        1.7 * (0.55 + 0.45 * Math.sin(a * 5 + i * 1.7)),
      );
    if (now.down && jolt > 0.05)
      for (let i = 0; i < 3; i++) {
        const w = (i / 3) * TAU + since * 9;
        shine(stars, CAP.x + TUMBLED.x + 3.8 * Math.cos(w), 1.8 + 0.9 * Math.sin(w), 10.4, 0.85 * over, STAR, 1.6);
      }
  };
}
/** Where each of what flies there goes about. */
const FLIES: readonly Vec2[] = [
  [-17.5, 11.5],
  [-6.5, 9.5],
  [5.5, 13.8],
  [12.5, 10.2],
  [14.5, 5],
];
const FLY: Colour = [0.75, 1, 0.3];
