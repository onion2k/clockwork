/**
 * The top of a clock tower, with its great bell and the two wooden soldiers
 * who strike it, one to each side. The shafts come in behind the bell. On the
 * wall under each soldier there is a cam with three steps, and a rod with a
 * roller at its foot that rides on it; the rod pushes up a crank on his
 * shoulder, and so the hammer goes back over his head as the cam comes round.
 * At each step it is let go, and falls on the shoulder of the bell.
 *
 * Each soldier has a dial of his own where there are two of them. Where there
 * is one, they strike by turns. Until it is lit neither quite reaches the bell.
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
  faded,
  lathed,
  limb,
  MATT,
  metalled,
  mixed,
  oval,
  POURED,
  sheet,
  shifted,
  sized,
  tipped,
  VARNISH,
  type Dye,
} from '../carve';
import { cut, each, mirrored, PAINT, PALE } from '../craft';
import { finished } from '../finishes';
import type { Colour } from '../pool';
import { hammer, part as within, type Toy } from '../toy';
import { shafts, type Toymaker } from './box';

const TAU = Math.PI * 2;

// ---- where everything is, for the one on the left ----

/** The bell: how high its mouth is, how high the pin it hangs from, and how far off the back of the well its middle is. */
const BELL = { mouth: -3.9, pin: 3.6, z: 4.5 } as const;
/** A soldier's hips, which he leans from; the pin through his shoulder; and how high he stands. */
const HIP = { x: -6.5, y: -2.9 },
  SHOULDER = { x: -5.5, y: -1, z: 5.75 },
  FLOOR = -4.9;
/** How long his hammer is and how far it is round with its head on the bell, how much further he lifts it, and how far he leans back. */
const REACH = 4.45,
  STRUCK = 0.88,
  LIFT = 0.66,
  LEAN = 0.13,
  /** How far a hammer is held off a bell that is not to be heard yet, as a share of that. */
  HELD_OFF = 0.13;
/** The crank on his shoulder: how long, and how far round from the hammer. */
const CRANK = 1,
  ROUND = -1.18;
/** The cam: where its middle is, how large it is where it is least, and the roller that goes on it. */
const CAM = { x: -4.52, y: -6.6, z: 5.7, least: 0.8, roller: 0.24 },
  STEPS = 3;
const ROD_Z = 6.15;
/** How high the end of his crank is, with the hammer so high. */
const pinAt = (high: number): Vec2 => {
  const lean = LEAN * high,
    c = Math.cos(lean),
    s = Math.sin(lean),
    [u, v] = [SHOULDER.x - HIP.x, SHOULDER.y - HIP.y],
    a = STRUCK + LIFT * high + lean + ROUND;
  return [HIP.x + u * c - v * s + CRANK * Math.cos(a), HIP.y + u * s + v * c + CRANK * Math.sin(a)];
};
const ROD = pinAt(0)[1] - (CAM.y + CAM.least + CAM.roller);

// ---- the colours ----

const BRONZE: Dye = [0.66, 0.35, 0.12],
  STONE: Dye = [0.42, 0.36, 0.29],
  COPPER_GREEN: Dye = [0.1, 0.34, 0.27],
  COATS: readonly [Dye, Dye] = [
    [0.7, 0.045, 0.03],
    [0.03, 0.27, 0.13],
  ],
  FLESH: Dye = [0.86, 0.52, 0.33],
  WHITE: Dye = [0.86, 0.82, 0.72],
  BLACK: Dye = [0.022, 0.02, 0.025];
/** The light on the sky, before it is lit and after; and the light behind the clock. */
const NIGHT: Colour = [0.19, 0.2, 0.27],
  EVE: Colour = [0.95, 0.76, 0.8],
  FACE: Colour = [1, 0.74, 0.4];

// ---- the bell ----

const bell = (): Mesh => {
  const y = BELL.mouth - BELL.pin,
    hoop = (r: number, up: number, thick: number) =>
      metalled(
        lathed(
          [
            [r - 0.05, up - thick],
            [r + thick * 0.7, up - thick * 0.5],
            [r + thick * 0.7, up + thick * 0.5],
            [r - 0.1, up + thick],
          ],
          1,
          48,
        ),
        DYE.gold,
        0.75,
      );
  return mergeMeshes([
    // up the inside of it, round its lip, and up the outside to its crown
    shifted(
      faded(
        metalled(
          lathed(
            [
              [2.2, 3],
              [2.9, 1.4],
              [3.6, 0.1],
              [3.8, 0],
              [4, 0.08],
              [4.03, 0.4],
              [3.78, 0.95],
              [3.3, 1.8],
              [2.9, 2.8],
              [2.62, 3.9],
              [2.48, 4.9],
              [2.3, 5.6],
              [1.95, 6.05],
              [1.35, 6.3],
              [0.6, 6.4],
              [0, 6.42],
            ],
            1,
            56,
          ),
          BRONZE,
          0.85,
        ),
        1,
        0,
        2.4,
        mixed(BRONZE, DYE.gold, 0.45),
        BRONZE,
        1,
      ),
      0,
      y,
    ),
    shifted(
      mergeMeshes([hoop(3.62, 1.15, 0.16), hoop(3.45, 1.5, 0.1), hoop(2.48, 4.7, 0.13), hoop(2.38, 5.15, 0.1)]),
      0,
      y,
    ),
    // what it hangs by: a loop on its crown
    metalled(
      limb(
        [
          [-0.75, y + 6.3, 0],
          [-0.7, -0.45, 0],
          [0, 0.05, 0],
          [0.7, -0.45, 0],
          [0.75, y + 6.3, 0],
        ],
        0.26,
        8,
      ),
      DYE.iron,
      1,
    ),
    // and its tongue
    metalled(shifted(ball(0.8, 0.75, 0.8, 16), 0, y - 0.15), DYE.iron, 0.9),
  ]);
};

// ---- the tower ----

/** The night behind it all, darker the higher it is. */
const sky = (): Mesh => {
  const mesh = lathed(
    Array.from({ length: 11 }, (_, i): Vec2 => {
      const r = 9.6 * (1 - i / 10);
      return [r, 0.1 + 4.4 * (r / 9.6) ** 6];
    }),
    2,
    56,
  );
  return faded(dyed(mesh, DYE.dusk), 1, -5, 6, [0.34, 0.17, 0.3], [0.025, 0.05, 0.17]);
};
const stars = (): Mesh =>
  each(26, (i) => {
    const a = i * 2.39996 + 0.4,
      r = 9 * Math.sqrt((i + 6) / 33),
      size = 0.18 + 0.27 * ((i * 0.618) % 1) ** 2;
    return shifted(
      tipped(
        finished(
          carved(
            Array.from({ length: 8 }, (_, k): Vec2 => {
              const at = (k / 8) * TAU,
                out = k % 2 ? size * 0.4 : size;
              return [out * Math.cos(at), out * Math.sin(at)];
            }),
            0,
            0.04,
            { edge: 0.02, swell: 0.02, steps: 1 },
          ),
          1,
          1,
          1,
        ),
        2,
        i,
      ),
      r * Math.cos(a),
      r * Math.sin(a),
      0.16 + 4.4 * (r / 9.6) ** 6,
    );
  });

/** What would go through the floor or the side of the well, where nothing of it is seen, is drawn in to that. */
const drawnIn = (mesh: Mesh, axis: 0 | 1 | 2, least: number): Mesh => {
  const { positions: p } = mesh;
  for (let i = axis; i < p.length; i += 3) p[i] = Math.max(p[i], least);
  return mesh;
};

/** The roof over the bell: a copper one that has gone green, swept up to a point, and ribbed. */
function roof(): Mesh {
  const line: readonly Vec2[] = [
      [5.9, 4.95],
      [5.75, 5.25],
      [4.6, 5.75],
      [3.5, 6.4],
      [2.55, 7],
      [1.6, 7.5],
      [0.7, 7.95],
      [0.25, 8.4],
    ],
    n = line.length - 1;
  return mergeMeshes([
    drawnIn(
      sheet(
        72,
        n,
        (u, v): Vec3 => {
          const i = Math.min(n - 1, Math.floor(Math.max(0, v) * n)),
            t = v * n - i,
            r = line[i][0] + (line[i + 1][0] - line[i][0]) * t,
            y = line[i][1] + (line[i + 1][1] - line[i][1]) * t,
            a = -u * TAU,
            rib = 1 + 0.045 * Math.max(0, Math.cos(18 * a)) ** 3;
          return [r * rib * Math.cos(a), y, 1.9 + 0.66 * r * rib * Math.sin(a)];
        },
        (u, v) =>
          mixed(
            darker(COPPER_GREEN, 0.7 + 0.5 * Math.max(0, Math.cos(18 * u * TAU)) ** 3),
            [0.24, 0.52, 0.42],
            v * 0.4,
          ),
        { rough: 1.4 },
      ),
      2,
      0,
    ),
    // the boards under it
    dyed(
      drawnIn(
        shifted(tipped(carved(oval(11.6, 7.7, 40), 0, 0.02, { edge: 0.01, swell: 0 }), 0, Math.PI / 2), 0, 5, 1.9),
        2,
        0,
      ),
      [0.07, 0.035, 0.02],
    ),
    metalled(shifted(ball(0.45, 0.5, 0.45, 14), 0, 8.45, 1.9), DYE.gold, 0.7),
  ]);
}
/** What holds up the roof and the bell: two posts and a beam, and the arm from that which the bell is hung on. */
const frame = (): Mesh =>
  dyed(
    mergeMeshes([
      ...[-3.75, 3.75].map((x) =>
        shifted(
          lathed(
            [
              [0.85, FLOOR],
              [0.85, FLOOR + 0.5],
              [0.55, FLOOR + 0.8],
              [0.5, 0],
              [0.5, 3.6],
              [0.8, 4],
              [0.8, 4.3],
            ],
            1,
            16,
          ),
          x,
          0,
          1.9,
        ),
      ),
      shifted(blocked(9.4, 0.95, 1.1, 1.7, 0.15), 0, 4.55),
      shifted(blocked(1.3, 0.95, 2, 3.4, 0.2), 0, 4.45),
    ]),
    darker(DYE.oak, 0.62),
  );

/** The clock under them: its middle, how large it is, and how low any of it is, since only the top of it is seen. */
const CLOCK = { y: -9.5, r: 3.2, z: 5.4, least: -10.4 };
/** A stone with its edges taken off, for what there are many of. */
const dressed = (w: number, h: number, z: number, tall: number): Mesh =>
  carved(
    [
      [-w / 2, -h / 2],
      [w / 2, -h / 2],
      [w / 2, h / 2],
      [-w / 2, h / 2],
    ],
    z,
    tall,
    { edge: 0.12, swell: 0, steps: 1 },
  );
/** The wall they stand on, in courses of dressed stone, with a ledge along the top of it. */
function wall(): Mesh {
  const stones: Mesh[] = [
    dyed(shifted(blocked(18.8, 0.8, 1, 4.6, 0.16), 0, FLOOR - 0.4), mixed(STONE, DYE.ivory, 0.2)),
    dyed(shifted(blocked(18, 0.4, 1, 4.3, 0.1), 0, FLOOR - 1), darker(STONE, 0.75)),
  ];
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * 2.6 + (row % 2 ? 1.3 : 0),
        y = FLOOR - 1.75 - row * 1.12;
      // none is made that the clock would hide, or the frame
      if (Math.hypot(Math.abs(x) + 1.25, y - 0.5) > 11 || Math.hypot(x, y - CLOCK.y) < 2.4) continue;
      stones.push(
        dyed(
          shifted(dressed(2.5, 1.04, 1, 3.9 + 0.08 * ((i * 0.618 + row * 0.38) % 1)), x, y),
          darker(STONE, 0.62 + 0.3 * ((i * 0.38 + row * 0.618) % 1)),
        ),
      );
    }
  return mergeMeshes(stones);
}
const clockFace = (): Mesh =>
  finished(
    drawnIn(
      shifted(
        lathed(
          [
            [CLOCK.r, 0],
            [CLOCK.r, 0.1],
            [0, 0.12],
          ],
          2,
          48,
        ),
        0,
        CLOCK.y,
        CLOCK.z,
      ),
      1,
      CLOCK.least,
    ),
    1,
    1,
    1,
  );
/** Its rim, its hours, and both its hands at twelve. */
const clockWork = (): Mesh => {
  const { y, r, z } = CLOCK,
    bar = (long: number, wide: number, x: number, up: number, lean = 0) =>
      shifted(tipped(blocked(wide, long, 0, 0.12, 0.04), 2, lean), x, up);
  // each by how far it is from twelve, and in the bars it is made of
  const hours: readonly (readonly [number, Mesh[]])[] = [
    [-1, [bar(0.8, 0.13, -0.18, 0, 0.45), bar(0.8, 0.13, -0.18, 0, -0.45), bar(0.8, 0.14, 0.3, 0)]],
    [
      0,
      [
        bar(0.8, 0.13, -0.34, 0, 0.45),
        bar(0.8, 0.13, -0.34, 0, -0.45),
        bar(0.8, 0.14, 0.12, 0),
        bar(0.8, 0.14, 0.4, 0),
      ],
    ],
    [1, [bar(0.8, 0.14, 0, 0)]],
    [2, [bar(0.8, 0.14, -0.15, 0), bar(0.8, 0.14, 0.15, 0)]],
    [-2, [bar(0.8, 0.13, 0, 0, 0.45), bar(0.8, 0.13, 0, 0, -0.45)]],
  ];
  return mergeMeshes([
    metalled(
      drawnIn(
        shifted(
          lathed(
            [
              [r + 0.45, 0],
              [r + 0.4, 0.35],
              [r + 0.15, 0.45],
              [r - 0.05, 0.3],
              [r - 0.1, 0.05],
            ],
            2,
            56,
          ),
          0,
          y,
          z,
        ),
        1,
        CLOCK.least,
      ),
      DYE.gold,
      0.75,
    ),
    dyed(
      shifted(
        carved(
          [
            [-0.13, -0.5],
            [0.13, -0.5],
            [0.13, 1.1],
            [0.36, 1.35],
            [0, 2.15],
            [-0.36, 1.35],
            [-0.13, 1.1],
          ],
          0,
          0.3,
          { edge: 0.06, swell: 0 },
        ),
        0,
        y,
        z + 0.12,
      ),
      DYE.ink,
    ),
    ...hours.map(([at, bars]) =>
      dyed(shifted(tipped(shifted(mergeMeshes(bars), 0, r - 0.72), 2, (-at * TAU) / 12), 0, y, z + 0.1), DYE.ink),
    ),
  ]);
};

// ---- a soldier ----

/** His boots and his legs, which stand still. */
const legs = (): Mesh =>
  mergeMeshes(
    [-0.55, 0.55].map((s) =>
      mergeMeshes([
        dyed(
          limb(
            [
              [HIP.x + s, HIP.y + 0.2, 4.4],
              [HIP.x + s, FLOOR + 0.9, 4.4],
            ],
            [0.55, 0.45],
            12,
          ),
          WHITE,
        ),
        dyed(
          limb(
            [
              [HIP.x + s, FLOOR + 1.1, 4.4],
              [HIP.x + s, FLOOR + 0.35, 4.4],
            ],
            [0.5, 0.48],
            12,
          ),
          BLACK,
        ),
        dyed(shifted(ball(0.52, 0.36, 0.8, 12), HIP.x + s, FLOOR + 0.34, 4.75), BLACK),
      ]),
    ),
  );
/** All of him that leans, from his hips: his coat, his other arm, his head and his hat. */
function body(coat: Dye): Mesh {
  const gold = (mesh: Mesh) => metalled(mesh, DYE.gold, 0.7),
    // how high his chin is over his hips
    chin = 2.85,
    head = mergeMeshes([
      shifted(
        dabbed(
          dabbed(dyed(ball(1.02, 1.08, 1, 18), FLESH), [0.6, -0.3, 0.8], 0.55, DYE.blush, 0.9),
          [-0.6, -0.3, 0.8],
          0.55,
          DYE.blush,
          0.9,
        ),
        0,
        0.85,
      ),
      dyed(shifted(ball(0.24, 0.24, 0.34, 10), 0, 0.72, 1.05), [0.8, 0.2, 0.12]),
      ...[-1, 1].flatMap((s) => [
        dyed(shifted(ball(0.25, 0.3, 0.16, 10), s * 0.4, 1.12, 0.86), DYE.ivory),
        dyed(shifted(ball(0.14, 0.19, 0.1, 8), s * 0.36, 1.1, 1), DYE.ink),
        // his whiskers are waxed, and turned up at their ends
        dyed(
          limb(
            [
              [0, 0.46, 1.05],
              [s * 0.5, 0.36, 1],
              [s * 0.95, 0.72, 0.72],
            ],
            [0.2, 0.19, 0.05],
            7,
          ),
          DYE.hair,
        ),
      ]),
      // his hat: a peak, a band, and a plume
      dyed(
        shifted(
          lathed(
            [
              [1.06, 0],
              [1.04, 0.3],
              [1.22, 1.75],
              [1.05, 1.85],
              [0, 1.9],
            ],
            1,
            22,
          ),
          0,
          1.45,
        ),
        BLACK,
      ),
      dyed(shifted(sized(ball(1, 1, 1, 14), 0.95, 0.1, 0.6), 0, 1.5, 0.8), BLACK),
      gold(
        shifted(
          lathed(
            [
              [1.08, 0],
              [1.14, 0.06],
              [1.14, 0.2],
              [1.08, 0.26],
            ],
            1,
            22,
          ),
          0,
          1.55,
        ),
      ),
      gold(shifted(ball(0.32, 0.36, 0.12, 10), 0, 2.5, 1.14)),
      dyed(shifted(ball(0.3, 0.55, 0.3, 10), 0, 3.6, 0.5), WHITE),
    ]);
  return mergeMeshes([
    sized(
      faded(
        dyed(
          lathed(
            [
              [1.35, -0.55],
              [1.4, -0.4],
              [1.2, 0.2],
              [1.05, 0.65],
              [1.25, 1.5],
              [1.2, 2.1],
              [0.85, 2.55],
              [0.45, 2.75],
            ],
            1,
            22,
          ),
          coat,
        ),
        1,
        -0.6,
        0.6,
        darker(coat, 0.55),
        coat,
      ),
      1,
      1,
      0.85,
    ),
    // a belt at his waist, one over his shoulder, and a collar
    dyed(
      sized(
        lathed(
          [
            [1.1, 0.42],
            [1.16, 0.5],
            [1.14, 0.8],
            [1.08, 0.86],
          ],
          1,
          22,
        ),
        1,
        1,
        0.88,
      ),
      WHITE,
    ),
    dyed(
      limb(
        [
          [-0.85, 2.35, 0.55],
          [-0.1, 1.6, 1.12],
          [0.75, 0.8, 0.85],
        ],
        0.17,
        6,
      ),
      WHITE,
    ),
    gold(shifted(ball(0.26, 0.26, 0.12, 10), 0, 0.64, 1)),
    gold(
      lathed(
        [
          [0.72, 2.5],
          [0.8, 2.6],
          [0.7, 2.85],
          [0.5, 2.88],
        ],
        1,
        18,
      ),
    ),
    // his other arm, with a fist on his hip
    dyed(
      limb(
        [
          [-1.05, 2.05, 0],
          [-1.75, 1.1, 0.3],
          [-1.15, 0.5, 0.75],
        ],
        [0.42, 0.4, 0.33],
        10,
      ),
      coat,
    ),
    dyed(shifted(ball(0.36, 0.36, 0.36, 10), -1.05, 0.42, 0.85), WHITE),
    gold(shifted(ball(0.58, 0.26, 0.58, 12), -0.98, 2.35, 0)),
    // he looks at the bell, and at whoever is looking at him
    shifted(tipped(head, 1, 0.5), 0, chin, 0),
  ]);
}
/** The arm that strikes, from the pin through its shoulder and along x: his sleeve, his hand, the hammer, and the crank it is lifted by. */
function arm(coat: Dye): Mesh {
  return mergeMeshes([
    dyed(
      limb(
        [
          [0, 0, 0],
          [1.6, 0, 0],
        ],
        [0.52, 0.4],
        12,
      ),
      coat,
    ),
    metalled(
      shifted(
        lathed(
          [
            [0.42, 0],
            [0.5, 0.06],
            [0.5, 0.3],
            [0.42, 0.36],
          ],
          0,
          14,
        ),
        1.45,
        0,
      ),
      DYE.gold,
    ),
    dyed(shifted(ball(0.45, 0.42, 0.42, 12), 2.05, 0), WHITE),
    metalled(shifted(ball(0.6, 0.6, 0.3, 14), 0, 0, 0.32), DYE.gold),
    dyed(
      limb(
        [
          [1.6, 0, 0],
          [REACH + 0.75, 0, 0],
        ],
        0.17,
        8,
      ),
      DYE.pine,
    ),
    // its head is across it, and it is the lower end of that which strikes
    metalled(
      shifted(
        lathed(
          [
            [0.5, -1],
            [0.72, -0.9],
            [0.72, -0.55],
            [0.58, -0.45],
            [0.58, 0.45],
            [0.72, 0.55],
            [0.72, 0.9],
            [0.5, 1],
            [0, 1],
          ],
          1,
          18,
        ),
        REACH,
        0,
      ),
      DYE.steel,
      0.95,
    ),
    metalled(
      shifted(
        lathed(
          [
            [0, 0],
            [0.5, 0],
          ],
          1,
          14,
        ),
        REACH,
        -1,
      ),
      DYE.steel,
      0.95,
    ),
    // the crank is on the front of the pin, clear of his sleeve
    metalled(
      limb(
        [
          [0, 0, 0.62],
          [CRANK * Math.cos(ROUND), CRANK * Math.sin(ROUND), 0.62],
        ],
        [0.24, 0.18],
        8,
      ),
      DYE.iron,
    ),
  ]);
}

// ---- what lifts it ----

/** The cam, which goes round to the left, all of one piece, or its three steps are taken for blades. It is as far out at each place as the rod is to be lifted when that has come to the top of it. */
const cam = (): Mesh => {
  const n = 90,
    lift = pinAt(1)[1] - pinAt(0)[1];
  return mergeMeshes([
    metalled(
      cut(
        Array.from({ length: n }, (_, i): Vec2 => {
          const beat = (i / n) * STEPS,
            a = TAU / 4 - (i / n) * TAU,
            r = CAM.least + lift * hammer(beat);
          return [r * Math.cos(a), r * Math.sin(a)];
        }),
        0,
        0.55,
      ),
      DYE.brass,
      0.75,
    ),
    metalled(
      shifted(
        lathed(
          [
            [0.5, 0],
            [0.44, 0.14],
            [0, 0.14],
          ],
          2,
          28,
        ),
        0,
        0,
        0.55,
      ),
      DYE.iron,
      1,
    ),
    metalled(
      shifted(
        lathed(
          [
            [0.24, 0],
            [0.24, 0.24],
            [0.14, 0.34],
            [0, 0.36],
          ],
          2,
          14,
        ),
        0,
        0,
        0.55,
      ),
      DYE.brass,
    ),
  ]);
};
/** The rod, from the pin at the end of his crank down to its roller. */
const rod = (): Mesh =>
  mergeMeshes([
    metalled(
      limb(
        [
          [0, 0, 0],
          [0, -ROD, 0],
        ],
        0.15,
        8,
      ),
      DYE.steel,
      0.8,
    ),
    metalled(shifted(ball(0.26, 0.26, 0.26, 10), 0, 0, 0.12), DYE.brass),
    metalled(
      shifted(
        lathed(
          [
            [CAM.roller, -0.3],
            [CAM.roller, 0.2],
            [0, 0.22],
          ],
          2,
          14,
        ),
        0,
        -ROD,
      ),
      DYE.brass,
    ),
  ]);

/** How far the bell is turned on its pin, so much of a beat after a blow: it shivers. */
const shiver = (at: number) => 0.055 * Math.exp(-9 * at) * Math.sin(110 * at);

export const draw: Toymaker = (box, last) => {
  const { set, part, show, shine } = box,
    drive = shafts(box, 0.9, 1.6);
  set(POURED, wall());
  set(VARNISH, roof(), frame(), clockWork(), legs(), mirrored(legs()));
  const night = part(sky(), MATT, 1, true),
    sparks = part(stars(), PAINT.lamp, 1, true),
    dial = part(clockFace(), PAINT.lamp, 1, true),
    ringer = part(bell(), VARNISH),
    // each thing of the one on the right is a mirror's picture of what is the other's
    both = (make: (i: number) => Mesh) => [part(make(0), VARNISH), part(mirrored(make(1)), VARNISH)] as const,
    bodies = both((i) => body(COATS[i])),
    arms = both((i) => arm(COATS[i])),
    cams = both(cam),
    rods = both(rod),
    light: [number, number, number] = [0, 0, 0];

  /** How many blows each has come to: of his own dial's, or every other one of the only dial's. */
  const blows = (toy: Toy, i: number) => (last ? toy.beat(i) : (toy.beat(0) + i) / 2);
  return (toy) => {
    drive(toy);
    let shaken = 0,
      rung = 0;
    for (let i = 0; i < 2; i++) {
      const side = i ? -1 : 1,
        beat = blows(toy, i),
        held = HELD_OFF * (1 - toy.lamps),
        high = held + (1 - held) * hammer(beat),
        lean = LEAN * high,
        c = Math.cos(lean),
        s = Math.sin(lean),
        u = SHOULDER.x - HIP.x,
        v = SHOULDER.y - HIP.y,
        x = HIP.x + u * c - v * s,
        y = HIP.y + u * s + v * c,
        a = STRUCK + LIFT * high + lean,
        at = within(beat);
      show(bodies[i], side * HIP.x, HIP.y, 4.4, side * lean);
      show(arms[i], side * x, y, SHOULDER.z, side * a);
      show(rods[i], side * (x + CRANK * Math.cos(a + ROUND)), y + CRANK * Math.sin(a + ROUND), ROD_Z);
      show(cams[i], side * CAM.x, CAM.y, CAM.z, (side * beat * TAU) / STEPS);
      shaken += side * shiver(at);
      rung = Math.max(rung, Math.exp(-5 * at));
    }
    show(ringer, 0, BELL.pin, BELL.z, shaken * toy.lamps);
    for (let k = 0; k < 3; k++) light[k] = NIGHT[k] + (EVE[k] - NIGHT[k]) * toy.lamps;
    shine(night, 0, 0, 0, 1, light, 1);
    // the stars are brighter for each blow
    shine(sparks, 0, 0, 0, 1, PALE, 0.12 + (1.8 + 2.2 * rung) * toy.lamps);
    shine(dial, 0, 0, 0, 1, FACE, 0.16 + 1.15 * toy.lamps);
  };
};
