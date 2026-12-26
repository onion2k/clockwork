/**
 * A clockwork mouse that runs on the top of a great cheese, in a larder.
 *
 * It is a wheel between two others. The cheese stands on its edge on an axle, and has a hoop of pegs on its back: the
 * red shaft's lantern takes round the pegs in the face of a red wheel, and the pegs in the rim of that take round the
 * cheese's. Behind it is a great blue hoop about the same middle, with its pegs inward, that the blue shaft turns the
 * other way by the same means. The mouse is where the two would meet. Its feet are on the cheese; and on the spindle of
 * its works, that goes in at its far side and comes out at the near one with a key on it, is a small wheel in the pegs of
 * the hoop. So the cheese takes it back and the hoop takes it on, and it stays on the top only while the two go evenly by.
 *
 * An iron arm on the cheese's axle carries the spindle, and swings with it till it is stopped by a pad at either side.
 * There is a joint in the spindle, so that the mouse may bob as it runs, and go heels over head as it is stopped.
 */
import { circleOutline } from 'artshape-render/geom/outline';
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { extrude } from 'artshape-render/mesh/extrude';
import { mergeMeshes, SURFACE_VERTEX, type Mesh } from 'artshape-render/mesh/types';
import { CARRIED, STRIDES, TUMBLES, type Mouse } from '../acts/mouse';
import {
  ball,
  blocked,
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
  sized,
  tipped,
  VARNISH,
  type Dye,
  type Gloss,
} from '../carve';
import { cut, each, PAINT } from '../craft';
import { finished } from '../finishes';
import { AXLES } from '../level';
import type { Colour } from '../pool';
import { STAGE } from '../stage';
import { floorAt, shaft, type Boards, type Play } from './boards';

const TAU = Math.PI * 2;

// ---- where it all is ----

/** The cheese: how high its middle is, how far out its rind, where it begins and ends off the back of the well, and how round its edge is. */
const CHEESE = { y: -4, r: 8.8, back: 5.1, face: 9.4, edge: 0.8 };
/** How many bars a lantern has, and how many pegs there are in the face of the wheel it turns; they are a unit apart. */
const BARS = 10,
  FACED = 8,
  CAGE = BARS / TAU,
  CROWN = FACED / TAU;
/** How thick a wheel is, how far the pegs stand out of its face, and how thick those in its rim are. */
const THICK = 1,
  OUT = 0.85,
  PEG = 0.25;
/** What each lantern turns, and what that turns: how many pegs there are in the rims of the two, how far out those of the greater meet the other's, and how far off the back they are. */
const RED = { pegs: 12, to: 36, r: 9.6, z: 4.2 },
  BLUE = { pegs: 14, to: 63, r: 15, z: 2 };
const RED_R = (RED.r * RED.pegs) / RED.to,
  BLUE_R = (BLUE.r * BLUE.pegs) / BLUE.to;
/** How much of a turn the cheese goes for one of the red shaft, and the hoop for one of the blue. */
export const ROLLS = (BARS / FACED) * (RED.pegs / RED.to),
  GOES = (BARS / FACED) * (BLUE.pegs / BLUE.to);
/** How far down the side the mouse goes, which is as far as the cheese would take it for what the act says it does. */
export const LEAN = (TAU * ROLLS) / CARRIED;
/** Where the two wheels stand: the red one outside the cheese's pegs, and the blue one inside the hoop's. */
const RED_X = AXLES.mouse[0][0] * 10,
  RED_Y = CHEESE.y + Math.sqrt((RED.r + RED_R) ** 2 - RED_X ** 2),
  BLUE_X = AXLES.mouse[1][0] * 10,
  BLUE_Y = CHEESE.y + Math.sqrt((BLUE.r - BLUE_R) ** 2 - BLUE_X ** 2);
/** Which way each lies from the cheese's middle: a peg of the greater is there as the shafts begin, and a gap of the less. */
const TO_RED = Math.atan2(RED_Y - CHEESE.y, RED_X),
  TO_BLUE = Math.atan2(BLUE_Y - CHEESE.y, BLUE_X);
/** The small wheel on the mouse's spindle: how many pegs it has, how far out they meet the hoop's, and how many times it goes for once of that. */
const SMALL = 9,
  SMALL_R = (BLUE.r * SMALL) / BLUE.to,
  GEARED = BLUE.to / SMALL;
/** How many felloes the hoop is made of, and how far round it each goes. */
const FELLOES = 9,
  FELLOE = TAU / FELLOES;
/** What is no higher on the hoop than this, from its middle and by how far out it is, is under the floor. */
const UNDER = (floorAt(BLUE.z + 1.1) - CHEESE.y) / 16.9;
/** How far out the spindle is, and so the middle of the mouse; and how far off the back that is. */
const PIN = BLUE.r - SMALL_R,
  MID = 7.1;

// ---- ways of making it ----

/** Painted by where each part of it is. */
function painted(mesh: Mesh, how: (x: number, y: number, z: number) => Dye, gloss: Gloss = {}): Mesh {
  const s = dyed(mesh, DYE.ivory, gloss).surface!,
    { positions: p } = mesh;
  for (let v = 0; v < p.length / 3; v++) {
    const dye = how(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]);
    for (let i = 0; i < 3; i++) s[v * SURFACE_VERTEX + i] = dye[i] * 2;
  }
  return mesh;
}

/** A wooden peg, standing up from nought. */
const BOXWOOD: Dye = [0.7, 0.46, 0.21];
const peg = (long: number, r = PEG): Mesh =>
  dyed(lathed([[r, 0], [r, long * 0.8], [r * 0.55, long], [0, long]], 1, 5), BOXWOOD, { rough: 1.3 }); // prettier-ignore
/** Pegs in a rim, one of them pointing `at`, out from `r`. */
const rimmed = (n: number, r: number, long: number, z: number, at: number): Mesh =>
  each(n, (i) => tipped(shifted(peg(long), 0, r, z), 2, at + (i / n) * TAU - Math.PI / 2));

/** A wheel with pegs in its rim, one gap of them `at`, and pegs in its face for a lantern to take. */
function wheel(r: number, n: number, at: number, dye: Dye): Mesh {
  const rim = r - 0.45,
    sunk = THICK - 0.25,
    deep = darker(dye, 0.45);
  return mergeMeshes([
    painted(
      lathed(
        [
          [rim - 0.1, 0],
          [rim, 0.12],
          [rim, THICK - 0.12],
          [rim - 0.1, THICK],
          [rim - 0.5, THICK],
          [rim - 0.62, sunk],
          [CROWN + 0.6, sunk],
          [CROWN + 0.5, THICK],
          [0, THICK],
        ],
        2,
        24,
      ),
      (x, y, z) => {
        const far = Math.hypot(x, y);
        return z < THICK - 0.1 && far < rim - 0.55 && far > CROWN + 0.52 ? deep : dye;
      },
    ),
    rimmed(n, rim - 0.1, 1, THICK / 2, at + Math.PI / n),
    each(FACED, (i) => {
      const a = Math.PI / 2 + (i / FACED) * TAU;
      return shifted(tipped(peg(OUT, 0.17), 0, Math.PI / 2), CROWN * Math.cos(a), CROWN * Math.sin(a), THICK);
    }),
    metalled(shifted(ball(0.5, 0.5, 0.35, 10), 0, 0, THICK), DYE.brass, 0.9),
  ]);
}
/** A shaft with a lantern on it: two boards, and between them bars that take the pegs of a wheel behind it, at `y`. */
function lantern(y: number, dye: Dye): Mesh {
  const wide = CAGE + 0.32,
    board = (at: number) =>
      dyed(
        lathed(
          [
            [0, at],
            [wide - 0.1, at],
            [wide, at + 0.08],
            [wide, at + 0.3],
            [wide - 0.1, at + 0.38],
            [0, at + 0.38],
          ],
          1,
          16,
        ),
        dye,
      );
  return mergeMeshes([
    shaft(y - 0.7, dye),
    board(y - 0.95),
    board(y + 0.57),
    each(BARS, (i) => {
      const a = Math.PI + ((i + 0.5) / BARS) * TAU,
        bar = dyed(lathed([[0.15, 0], [0.15, 1.2]], 1, 6), BOXWOOD, { rough: 1.3 }); // prettier-ignore
      return shifted(bar, CAGE * Math.sin(a), y - 0.6, CAGE * Math.cos(a));
    }),
    metalled(shifted(lathed([[0.5, 0], [0.5, 0.15], [0.3, 0.32], [0, 0.36]], 1, 12), 0, y + 0.95), DYE.brass, 0.9), // prettier-ignore
  ]);
}

/** How far off the back a shaft is, for the bars behind it to go through the pegs of a wheel that is `z` off it. */
const before = (z: number) => z + THICK + OUT / 2 + CAGE;
export const stands = [before(RED.z), before(BLUE.z)] as const;
export const rods = (): readonly [Mesh, Mesh] => [lantern(RED_Y + CROWN, DYE.red), lantern(BLUE_Y + CROWN, DYE.blue)];

// ---- the cheese and the hoop ----

const WAX: Dye = [0.5, 0.035, 0.025],
  CURD: Dye = [0.95, 0.62, 0.17],
  RIPE: Dye = [0.8, 0.4, 0.07],
  DARK: Dye = [0.3, 0.1, 0.012];
/** The holes in its face: which way each is, how far out, and how large. */
const HOLES: readonly Vec3[] = [
  [0.2, 5.5, 1.7],
  [0.72, 2.9, 0.8],
  [0.95, 6.4, 0.95],
  [1.55, 4.7, 1.45],
  [2.15, 6.5, 0.75],
  [2.35, 3.7, 0.6],
  [2.75, 6, 1.35],
  [3.45, 3.6, 1.15],
  [3.6, 6.5, 0.6],
  [4.2, 5.4, 1.75],
  [4.85, 3.1, 0.65],
  [5.05, 6.5, 0.9],
  [5.6, 4.3, 1.1],
  [5.85, 6.9, 0.55],
];
/** Its face and its front edges, with its sides and its back thrown away, which are never seen. */
function fronted(mesh: Mesh): Mesh {
  const { indices: t, normals: n } = mesh,
    kept: number[] = [];
  for (let i = 0; i < t.length; i += 3)
    if (n[t[i] * 3 + 2] + n[t[i + 1] * 3 + 2] + n[t[i + 2] * 3 + 2] > 0.05) kept.push(t[i], t[i + 1], t[i + 2]);
  return Object.assign(mesh, { indices: Uint32Array.from(kept) });
}
/** The face of the cheese with the holes cut through it, and a bowl behind each. */
function curd(): Mesh {
  const wide = CHEESE.r - CHEESE.edge,
    round = (r: number) => (r > 1 ? 22 : 14),
    // a small one has not as many steps to its side
    bowl: readonly Vec2[] = [
      [0.95, 0.3],
      [0.72, 0.62],
      [0, 0.85],
    ],
    at = HOLES.map(([a, far, r]): Vec3 => [far * Math.cos(a), far * Math.sin(a), r]);
  return mergeMeshes([
    painted(
      fronted(
        extrude({
          outline: circleOutline(wide, 60),
          holes: at.map(([x, y, r]) =>
            circleOutline(r, round(r))
              .map(([u, v]): Vec2 => [u + x, v + y])
              .reverse(),
          ),
          thickness: 0.5,
          bevel: 0.14,
          maxCapEdge: 3,
        }),
      ),
      // riper to the rind, and a little so in patches
      (x, y) => mixed(CURD, RIPE, rise(4.5, wide, Math.hypot(x, y)) * 0.6 + 0.12 * Math.sin(x * 1.3 + y * 0.8)),
      { rough: 1.5 },
    ),
    ...at.map(([x, y, r]) =>
      shifted(
        painted(
          lathed([[r + 0.1, 0.13], ...bowl.slice(r > 1 ? 0 : 1).map(([u, v]): Vec2 => [r * u, -r * v])], 2, round(r)),
          (u, v, z) => mixed(RIPE, DARK, (-z / r) * 0.8 + 0.25 * ((v - u) / r)),
          { rough: 1.6 },
        ),
        x,
        y,
      ),
    ),
  ]);
}
/** The whole of it, about its axle, with the hoop on its back that its pegs are in. */
function cheese(): Mesh {
  const { r, back, face, edge } = CHEESE,
    round = Array.from({ length: 5 }, (_, i): Vec2 => {
      const a = (i / 4) * (Math.PI / 2);
      return [r - edge + edge * Math.cos(a), face - edge + edge * Math.sin(a)];
    }),
    { z } = RED;
  return mergeMeshes([
    dyed(lathed([[r, back - 0.1], ...round, [r - edge - 0.1, face - 0.15]], 2, 60), WAX, { rough: 1.2 }),
    shifted(curd(), 0, 0, face - 0.3),
    dyed(lathed([[r + 0.15, z], [r + 0.25, z + 0.1], [r + 0.25, z + 0.9], [r - 0.1, z + 1]], 2, 48), DYE.red), // prettier-ignore
    rimmed(RED.to, r + 0.1, 1.2, z + THICK / 2, TO_RED),
    metalled(
      shifted(lathed([[1.5, 0], [1.5, 0.2], [1.3, 0.35], [0.75, 0.4], [0.6, 0.85], [0, 0.95]], 2, 18), 0, 0, face - 0.1), // prettier-ignore
      DYE.brass,
      1,
    ),
  ]);
}
/** The first of so many like parts of a thing turned on a lathe, and nothing of the others. */
function wedge({ positions, normals, uvs, indices }: Mesh, parts: number): Mesh {
  const kept: number[] = [];
  for (let t = 0; t < indices.length; t += 3) {
    let x = 0,
      y = 0;
    for (let k = t; k < t + 3; k++) {
      x += positions[indices[k] * 3];
      y += positions[indices[k] * 3 + 1];
    }
    const far = Math.atan2(y, x);
    if (far > 0 && far < TAU / parts) kept.push(indices[t], indices[t + 1], indices[t + 2]);
  }
  const used = [...new Set(kept)],
    now = new Map(used.map((v, i) => [v, i])),
    of = (from: Float32Array, n: number) =>
      Float32Array.from(used.flatMap((v) => [...from.subarray(v * n, v * n + n)]));
  return finished(
    {
      positions: of(positions, 3),
      normals: of(normals, 3),
      uvs: of(uvs, 2),
      indices: Uint32Array.from(kept, (v) => now.get(v)!),
    },
    1,
    1,
  );
}
/**
 * One of the felloes that the great hoop is made of, end to end, from its iron on round: it has its share of the pegs. The
 * hoop is put on by these, so that what is far under the floor is left out: it would hang down past the edge of the plate.
 */
const felloe = (): Mesh =>
  mergeMeshes([
    dyed(
      wedge(
        lathed([[16.85, 0.1], [16.85, 0.86], [16.74, 0.98], [16.6, 1], [15.75, 1], [15.61, 0.98], [15.5, 0.86], [15.5, 0.1]], 2, BLUE.to), // prettier-ignore
        FELLOES,
      ),
      darker(DYE.blue, 0.75),
      { rough: 1.5 },
    ),
    dyed(
      tipped(cut([[-0.4, 15.42], [0.4, 15.42], [0.4, 16.93], [-0.4, 16.93]], 0, 1.09), 2, -TAU / 4), // prettier-ignore
      DYE.soot,
      { rough: 2 },
    ),
    ...Array.from({ length: BLUE.to / FELLOES }, (_, i) =>
      tipped(shifted(tipped(peg(1.05), 2, Math.PI), 0, 15.6, THICK / 2), 2, ((i + 0.5) / BLUE.to) * TAU - TAU / 4),
    ),
  ]);
/** The arm that carries the mouse's spindle, up from the cheese's axle; and the small wheel that is on that. */
const arm = (): Mesh =>
  dyed(
    mergeMeshes([
      shifted(blocked(0.9, PIN, 0, 0.55, 0.12), 0, PIN / 2),
      shifted(
        lathed(
          [
            [0, 0],
            [0.85, 0],
            [0.95, 0.15],
            [0.95, 0.6],
            [0.85, 0.75],
            [0, 0.75],
          ],
          2,
          16,
        ),
        0,
        PIN,
      ),
    ]),
    DYE.iron,
    { rough: 1.4 },
  );
const small = (): Mesh => {
  const rim = SMALL_R - 0.45;
  return mergeMeshes([
    dyed(lathed([[0, 0], [rim - 0.1, 0], [rim, 0.12], [rim, 0.88], [rim - 0.1, 1], [0.6, 1], [0.6, 1.4]], 2, 18), DYE.blue), // prettier-ignore
    rimmed(SMALL, rim - 0.1, 0.9, THICK / 2, 0),
  ]);
};

// ---- the mouse, that looks to the left, about the middle of it ----

const FUR: Dye = [0.5, 0.36, 0.25],
  BACK: Dye = [0.2, 0.13, 0.085],
  BELLY: Dye = [0.9, 0.82, 0.68],
  PINK: Dye = [0.8, 0.36, 0.3];
/** Where its neck is, and where its tail. */
const NECK: Vec2 = [-2.9, 0.15],
  RUMP: Vec2 = [4.5, -0.3];
/** Its body: an egg, fuller behind, and bent, so that its back is highest over its works. */
function body(): Mesh {
  const egg = sized(
    lathed(
      Array.from({ length: 17 }, (_, i): Vec2 => {
        const t = i / 16;
        return [i % 16 ? 2.8 * Math.sin(Math.PI * t ** 1.22) ** 0.7 : 0, -4 + 8.8 * t];
      }),
      0,
      24,
    ),
    1,
    1,
    0.88,
  );
  const { positions: p } = egg;
  for (let i = 0; i < p.length; i += 3) p[i + 1] -= 0.04 * (p[i] - 0.9) ** 2;
  return mergeMeshes([
    painted(egg, (_, y) => mixed(BELLY, mixed(FUR, BACK, rise(0.2, 2.6, y)), rise(-1.5, -0.1, y))),
    // the plate that its key goes in at
    metalled(shifted(lathed([[1.25, -0.3], [1.25, 0], [1.1, 0.14], [0, 0.18]], 2, 20), 0, 0, 2.42), DYE.brass, 1), // prettier-ignore
  ]);
}
/** Its head, about its neck. */
function head(): Mesh {
  const skull = sized(
    shifted(
      tipped(
        lathed(
          [
            [0, -5.75],
            [0.55, -5.65],
            [0.85, -5.1],
            [1.15, -4.4],
            [1.65, -3.5],
            [2.15, -2.5],
            [2.4, -1.5],
            [2.35, -0.6],
            [1.8, 0.3],
            [0, 0.8],
          ],
          0,
          22,
        ),
        2,
        0.1,
      ),
      0,
      0.6,
    ),
    1,
    1,
    0.9,
  );
  return mergeMeshes([
    dabbed(
      painted(skull, (x, y) => mixed(BELLY, mixed(FUR, BACK, rise(0.9, 3, y)), rise(-0.9, 0.5, y - x * 0.12))),
      [-3.2, -0.5, 1.7],
      1.3,
      PINK,
      0.5,
    ),
    dyed(shifted(ball(0.62, 0.55, 0.6, 12), -5.75, 0.15), PINK, { rough: 0.7 }),
    dyed(shifted(ball(0.78, 0.9, 0.4, 16), -2.9, 1.3, 1.62), DYE.ink, { rough: 0.3 }),
    dyed(shifted(ball(0.26, 0.28, 0.16, 8), -3.15, 1.65, 1.92), [1, 1, 1], { glow: 0.3 }),
    // its mouth, and two teeth that are one
    dyed(limb([[-5.1, -0.55, 0.66], [-4.5, -0.86, 0.96], [-3.8, -0.72, 1.36]], 0.11, 5), DYE.hair), // prettier-ignore
    dyed(shifted(blocked(0.5, 0.62, 0, 0.3, 0.1), -5.05, -0.85, 0.2), DYE.ivory, { rough: 0.8 }),
    ...[
      [-0.7, 1.5],
      [-1.9, 0.5],
      [-1.7, -0.9],
    ].map(([x, y]) =>
      dyed(
        limb([[-4.85, 0.1, 0.8], [-4.85 + x * 0.55, 0.1 + y * 0.6, 2], [-4.85 + x, y - 0.15, 3]], 0.075, 3), // prettier-ignore
        [0.95, 0.9, 0.8],
      ),
    ),
  ]);
}
/** An ear: a dish on its edge, its root at nought and its hollow to us. */
const ear = (): Mesh =>
  shifted(
    mergeMeshes([
      dyed(lathed([[1.2, -0.25], [1.75, 0.1], [1.85, 0.35], [1.7, 0.5], [1.5, 0.36]], 2, 22), FUR), // prettier-ignore
      dyed(
        lathed(
          [
            [1.6, 0.4],
            [1.2, 0.08],
            [0, -0.05],
          ],
          2,
          22,
        ),
        PINK,
        { rough: 1.6 },
      ),
    ]),
    0,
    1.5,
  );
const tail = (): Mesh =>
  dyed(
    limb(
      [
        [0, 0, 0],
        [1.4, -0.5, 0],
        [3, -0.3, 0],
        [4.3, 0.9, 0.2],
        [4.7, 2.5, 0.4],
        [4.2, 3.6, 0.5],
      ],
      [0.42, 0.34, 0.27, 0.22, 0.17, 0.1],
      8,
    ),
    [0.36, 0.16, 0.1],
    { rough: 1.4 },
  );

/** Its legs, the near fore one first: where each is hung on it, how far off the back, where it puts its foot, and when in a stride. */
const LEGS = [
  { u: -2, v: -0.6, z: MID + 1.5, foot: -2.9, when: 0, hind: false },
  { u: -2, v: -0.6, z: MID - 1.4, foot: -2.6, when: 0.5, hind: false },
  { u: 2.5, v: -0.5, z: MID + 1.5, foot: 2.5, when: 0.55, hind: true },
  { u: 2.5, v: -0.5, z: MID - 1.4, foot: 2.8, when: 0.05, hind: true },
];
/** How long the two parts of a leg are; how high the ankle is; how much of a stride a foot is down for, and how far it is lifted. */
const UPPER = 2.25,
  LOWER = 2.45,
  ANKLE = 0.42,
  DOWN = 0.55,
  LIFT = 1.1;
/** How far it goes along the rind in a stride. */
const STRIDE = (CHEESE.r * TAU * ROLLS) / STRIDES;
const upper = (hind: boolean): Mesh =>
  mergeMeshes([
    painted(
      hind
        ? mergeMeshes([
            shifted(ball(1.35, 1.75, 0.95, 16), 0, -0.45),
            limb([[0, -1.2, 0], [0, -UPPER, 0]], [0.8, 0.5], 9), // prettier-ignore
          ])
        : limb([[0, 0.1, 0], [0, -1, 0], [0, -UPPER, 0]], [1, 0.8, 0.46], 10), // prettier-ignore
      (_, y) => mixed(BELLY, FUR, rise(-UPPER, 0, y)),
    ),
    metalled(shifted(ball(0.3, 0.3, 0.2, 8), 0, 0, hind ? 0.88 : 0.96), DYE.brass, 0.9),
  ]);
const lower = (): Mesh => dyed(limb([[0, 0, 0], [0, -LOWER * 0.55, 0], [0, -LOWER, 0]], [0.5, 0.42, 0.38], 7), DYE.blue); // prettier-ignore
const paw = (): Mesh => dyed(limb([[0.35, 0.02, 0], [-0.4, -0.02, 0], [-1.2, -0.06, 0]], [0.4, 0.46, 0.4], 7), DYE.blue); // prettier-ignore

/** The key: a stem along its spindle, and two loops. */
const key = (): Mesh =>
  dyed(
    mergeMeshes([
      lathed([[0.36, -1], [0.36, 0.3], [0.55, 0.35], [0.55, 0.85], [0.35, 1], [0, 1]], 2, 12), // prettier-ignore
      ...[-1, 1].map((side) =>
        shifted(
          sized(
            lathed([[0.62, 0.2], [1.3, 0.2], [1.4, 0.35], [1.4, 0.65], [1.3, 0.8], [0.62, 0.8], [0.55, 0.65], [0.55, 0.35], [0.62, 0.2]], 2, 16), // prettier-ignore
            1,
            0.85,
          ),
          side * 1.55,
          0,
        ),
      ),
    ]),
    DYE.blue,
  );

// ---- the larder ----

/** How high the shelves are, to either side. */
const SHELF = 8.6;
const wall = (): Mesh =>
  mergeMeshes([
    sheet(
      16,
      8,
      (u, v) => [(u - 0.5) * (STAGE.w + 1), -1 + 21 * v, 0.1],
      (u, v) => {
        const far = Math.hypot((u - 0.5) * 1.5, v - 0.55);
        return mixed([0.115, 0.066, 0.04], [0.02, 0.017, 0.024], rise(0.05, 0.85, far));
      },
    ),
    // the seams between its boards
    each(9, (i) => {
      const x = (i - 4) * 4.7 + 0.5;
      return dyed(cut([[x - 0.07, -1], [x + 0.07, -1], [x + 0.07, 20], [x - 0.07, 20]], 0.1, 0.08), [0.012, 0.009, 0.01]); // prettier-ignore
    }),
  ]);
/** The dark that each wheel goes down into through the boards: from where to where, and how far off the back. */
const slots = (): Mesh =>
  mergeMeshes(
    [
      [-16.1, -8.6, RED.z],
      [8.6, 10.7, RED.z],
      [-17.3, -14, BLUE.z],
      [7.4, 17.3, BLUE.z],
    ].map(([from, to, z]) => {
      const [near, far] = [z - 0.15, z + THICK + 0.15];
      return sheet(
        1,
        1,
        (u, v) => {
          const at = far + (near - far) * v;
          return [from + (to - from) * u, floorAt(at) + 0.13, at];
        },
        () => DYE.ink,
        { rough: 2 },
      );
    }),
  );
const shelves = (): Mesh[] =>
  [-1, 1].flatMap((side) => [
    dyed(shifted(blocked(10.4, 0.6, 0.2, 1.75, 0.12), side * 15.6, SHELF - 0.3), darker(DYE.oak, 0.45), { rough: 1.6 }),
    dyed(shifted(blocked(0.5, 1.5, 0.2, 1.2, 0.12), side * 12.6, SHELF - 1.2), darker(DYE.oak, 0.35), { rough: 1.6 }),
  ]);
/** Something turned and stood on a shelf, and not as deep as it is wide. */
const stood = (profile: Vec2[], x: number, dye: Dye, z = 1.05, around = 14): Mesh =>
  shifted(dyed(sized(lathed(profile, 1, around), 1, 1, 0.55), dye, { rough: 1.2 }), x, SHELF, z);
/** A jar with a cloth tied over its mouth. */
const jar = (x: number, r: number, tall: number, dye: Dye, cloth: Dye): Mesh =>
  mergeMeshes([
    stood([[r * 0.8, 0], [r, 0.25], [r, tall * 0.7], [r * 0.72, tall * 0.86], [r * 0.72, tall]], x, dye), // prettier-ignore
    stood([[r * 0.95, tall * 0.8], [r * 0.82, tall * 0.98], [r * 0.6, tall * 1.08], [0, tall * 1.1]], x, cloth), // prettier-ignore
  ]);
/** A candle on the near end of its shelf: the end of its wick, and the flame that is put on it once all is well. */
const CANDLE: Vec3 = [-12.4, SHELF + 2.4, 1.1];
const candle = (): Mesh => {
  const [x] = CANDLE;
  return mergeMeshes([
    stood([[0.9, 0], [1.05, 0.25], [0.8, 0.3], [0.5, 0.2], [0.5, 0.6]], x, [0.3, 0.17, 0.06]), // prettier-ignore
    stood([[0.42, 0.2], [0.42, 1.9], [0.3, 2.05], [0, 2]], x, [0.5, 0.44, 0.33]), // prettier-ignore
    stood([[0.07, 2], [0.06, 2.4], [0, 2.45]], x, DYE.ink, 1.1, 5), // prettier-ignore
  ]);
};
const flame = (): Mesh =>
  finished(lathed([[0, -0.25], [0.3, 0], [0.42, 0.35], [0.28, 0.9], [0, 1.6]], 1, 10), 1, 1, 1); // prettier-ignore
const FLAME: Colour = [1, 0.62, 0.22];
/** What hangs under the shelves: onions on a string, and a ham. */
const hung = (): Mesh[] => [
  ...[-18.7, 18.2].map((x) => dyed(limb([[x, SHELF - 0.6, 1.2], [x, 5, 1.2]], 0.1, 4), DYE.walnut)), // prettier-ignore
  each(5, (i) =>
    dyed(
      shifted(
        sized(lathed([[0, 0], [0.62, 0.15], [0.9, 0.7], [0.62, 1.25], [0.16, 1.55], [0.1, 1.9]], 1, 10), 1, 1, 0.75), // prettier-ignore
        -18.7 + 0.6 * (i % 2 ? 1 : -1),
        5.8 - i * 1.05,
        1.1 + 0.1 * (i % 2),
      ),
      i % 2 ? [0.24, 0.1, 0.03] : [0.3, 0.15, 0.05],
      { rough: 1.1 },
    ),
  ),
  painted(
    shifted(
      sized(lathed([[0, 0], [0.9, 0.15], [1.65, 1], [1.7, 2], [1.1, 3.3], [0.45, 4.2], [0.5, 4.6], [0, 4.8]], 1, 14), 1, 1, 0.62), // prettier-ignore
      18.2,
      2,
      1.15,
    ),
    (x, y) => mixed([0.24, 0.07, 0.035], [0.3, 0.19, 0.1], rise(3, 6.4, y) + 0.3 * rise(18, 19.6, x)),
    { rough: 1.3 },
  ),
];
const GINGER: Dye = [0.33, 0.14, 0.045],
  /** Where the cat's head is on its paws; and its eyes, which open for as long as there is a mouse in trouble. */
  PURRS: Vec3 = [13.2, SHELF + 1.35, 1.2],
  EYES: Colour = [0.55, 0.95, 0.2];
/** A cat, asleep along the shelf with its tail over the edge. */
function cat(): Mesh {
  const [x, y, z] = PURRS,
    dull: Gloss = { rough: 1.7 },
    fur = (mesh: Mesh) =>
      painted(
        mesh,
        (u, v) => {
          const stripe = Math.sin(u * 3.6 + v * 0.6) > 0.45 ? 0.5 : 1;
          return darker(GINGER, (0.45 + 0.55 * rise(SHELF, SHELF + 2.8, v)) * stripe);
        },
        dull,
      );
  return mergeMeshes([
    fur(shifted(ball(3.4, 1.8, 0.7, 20), x + 3.4, SHELF + 1.35, 1.05)),
    dyed(shifted(ball(1.65, 1.4, 0.7, 16), x, y, z), darker(GINGER, 0.95), dull),
    dyed(shifted(ball(0.6, 0.42, 0.25, 8), x, y - 0.55, z + 0.62), [0.42, 0.27, 0.15], dull),
    // its eyes, shut
    ...[-0.62, 0.62].map(
      (u) =>
      dyed(limb([[x + u - 0.35, y + 0.22, z + 0.66], [x + u, y + 0.08, z + 0.7], [x + u + 0.35, y + 0.22, z + 0.66]], 0.07, 3), DYE.ink), // prettier-ignore
    ),
    ...[-0.95, 0.95].map(
      (u) =>
      dyed(shifted(lathed([[0.62, 0], [0.4, 0.55], [0, 1.15]], 1, 6), x + u, y + 0.85, z), darker(GINGER, 0.75), dull), // prettier-ignore
    ),
    fur(
      limb(
        [
          [x + 6, SHELF + 0.7, 1.2],
          [x + 6.7, SHELF + 0.1, 1.6],
          [x + 6.6, SHELF - 1.6, 1.6],
          [x + 6, SHELF - 3, 1.5],
        ],
        [0.5, 0.45, 0.4, 0.3],
        6,
      ),
    ),
  ]);
}
/** What stops the arm at either side: a pad of leather on an iron finger, that comes up from behind the cheese. */
const stops = (): Mesh[] =>
  [-1, 1].flatMap((side) => {
    const at = (r: number, further: number): Vec3 => {
      const a = side * (LEAN + further);
      return [r * Math.sin(a), CHEESE.y + r * Math.cos(a), 3.65];
    };
    return [
      dyed(limb([at(8, 0.14), at(11.4, 0.14)], 0.3, 6), DYE.iron, { rough: 1.4 }),
      dyed(limb([at(11.2, 0.15), at(11.2, 0.09)], 0.48, 7), [0.13, 0.055, 0.025], { rough: 1.7 }),
    ];
  });

export function play({ set, actor, show, pose, shine }: Boards): Play {
  set(
    MATT,
    wall(),
    slots(),
    ...shelves(),
    cat(),
    candle(),
    ...hung(),
    jar(-18.6, 1.35, 3.6, [0.2, 0.09, 0.02], [0.2, 0.16, 0.11]),
    jar(-15.7, 1.15, 2.7, [0.06, 0.09, 0.04], [0.22, 0.15, 0.09]),
    ...stops(),
  );
  const cheeses = actor(cheese(), VARNISH),
    felloes = actor(felloe(), VARNISH, FELLOES),
    reds = actor(wheel(RED_R, RED.pegs, TO_RED + Math.PI, DYE.red), VARNISH),
    blues = actor(wheel(BLUE_R, BLUE.pegs, TO_BLUE, DYE.blue), VARNISH),
    smalls = actor(small(), VARNISH),
    arms = actor(arm(), VARNISH),
    spindles = actor(dyed(lathed([[0.4, 0], [0.4, 4.5]], 2, 10), DYE.blue), VARNISH), // prettier-ignore
    bodies = actor(body(), VARNISH),
    heads = actor(head(), VARNISH),
    ears = actor(ear(), VARNISH, 2),
    tails = actor(tail(), VARNISH),
    fore = actor(upper(false), VARNISH, 2),
    hind = actor(upper(true), VARNISH, 2),
    shins = actor(lower(), VARNISH, 4),
    paws = actor(paw(), VARNISH, 4),
    keys = actor(key(), VARNISH),
    flames = actor(flame(), PAINT.lamp, 1, true),
    eyes = actor(finished(ball(0.36, 0.3, 0.12, 8), 1, 1, 1), PAINT.lamp, 2, true);

  /** Where the middle of the mouse is, and how it leans, for its parts to be put on it. */
  let x = 0,
    y = 0,
    cos = 1,
    sin = 0;
  const alongX = (u: number, v: number) => x + u * cos - v * sin,
    alongY = (u: number, v: number) => y + u * sin + v * cos;

  return ({ act }, light, red, blue) => {
    const { at, ran, fell, end } = act as Mouse,
      over = Math.min(1, fell / TUMBLES),
      /** How far it is up in the air, and how much trouble it is in, on whichever side. */
      air = Math.sin(Math.PI * over) ** 0.6,
      off = Math.abs(at) * (1 - air),
      lean = LEAN * at,
      round = TAU * GOES * blue,
      // a gap of the small wheel is wherever there is a peg of the hoop
      spun = Math.PI / 2 - Math.PI / SMALL - GEARED * (Math.PI / 2 - TO_BLUE) + GEARED * (round - lean) + lean;

    if (light > 0.02) shine(flames, CANDLE[0], CANDLE[1], CANDLE[2], 0.4 + 0.75 * light, FLAME, 2.4 * light);
    if (off > 0.45)
      for (let i = -1; i < 2; i += 2)
        shine(eyes, PURRS[0] + 0.62 * i, PURRS[1] + 0.2, PURRS[2] + 0.66, rise(0.45, 0.8, off), EYES, 0.9);

    show(cheeses, 0, CHEESE.y, 0, -TAU * ROLLS * red);
    show(reds, RED_X, RED_Y, RED.z, (TAU * red * BARS) / FACED);
    for (let i = 0; i < FELLOES; i++) {
      // a peg of it is where it meets the blue wheel as the shafts begin
      const from = round + TO_BLUE - TAU / BLUE.to / 2 + i * FELLOE;
      if (Math.max(Math.sin(from - 0.03), Math.sin(from + FELLOE + 0.03)) > UNDER)
        show(felloes, 0, CHEESE.y, BLUE.z, from);
    }
    show(blues, BLUE_X, BLUE_Y, BLUE.z, (TAU * blue * BARS) / FACED);
    const pinX = -PIN * Math.sin(lean),
      pinY = CHEESE.y + PIN * Math.cos(lean);
    show(arms, 0, CHEESE.y, 3.35, lean);
    show(smalls, pinX, pinY, BLUE.z, spun);

    // low down on its legs where it is in trouble, and up off them as it is thrown
    const high =
        PIN +
        0.1 * Math.sin(2 * TAU * ran) * (1 - air) -
        0.5 * off * off +
        (2.4 + (end < 0 ? 2.6 : 1) * Math.abs(at)) * air,
      // its nose is up whichever way it is going, to hold on or to hold back
      turn = lean - 0.18 * off - end * TAU * rise(0, 1, over);
    x = -high * Math.sin(lean);
    y = CHEESE.y + high * Math.cos(lean);
    cos = Math.cos(turn);
    sin = Math.sin(turn);
    const dx = x - pinX,
      dy = y - pinY,
      dz = MID - 3.6;
    pose(spindles, pinX, pinY, 3.6, -Math.asin(dy / Math.hypot(dx, dy, dz)), Math.atan2(dx, dz));
    show(bodies, x, y, MID, turn);
    show(keys, x, y, 9.9, spun);
    show(
      tails,
      alongX(RUMP[0], RUMP[1]),
      alongY(RUMP[0], RUMP[1]),
      MID,
      turn + 0.12 * Math.sin(TAU * ran) + 0.5 * off + 1.5 * air,
    );
    // forward over it with its chin tucked in, or backward with its nose up: either way clear of the rind
    const nod =
        turn +
        0.05 * Math.sin(2 * TAU * ran + 1) -
        (at > 0 ? 0.55 : 0) * off +
        air * (end < 0 ? 2.4 * (1 - over) : -1.5 - 0.4 * over),
      neckX = alongX(NECK[0], NECK[1]),
      neckY = alongY(NECK[0], NECK[1]),
      c = Math.cos(nod),
      s = Math.sin(nod);
    show(heads, neckX, neckY, MID, nod);
    for (let i = 0; i < 2; i++) {
      const u = i ? -1.9 : -0.5,
        v = i ? 2.2 : 2;
      // they are laid back where it is frightened, and flat as it goes over, clear of the rind
      pose(
        ears,
        neckX + u * c - v * s,
        neckY + u * s + v * c,
        MID + (i ? -1.1 : 0.7),
        0,
        -0.35,
        nod - 0.2 - 0.5 * off - (end < 0 ? 1.1 : 0.2) * air,
      );
    }

    for (let i = 0; i < LEGS.length; i++) {
      const { u, v, z, foot, when, hind: rear } = LEGS[i],
        p = ran + when - Math.floor(ran + when),
        q = Math.max(0, (p - DOWN) / (1 - DOWN)),
        // back along with the rind while it is down, and forward over it; and further apart the more trouble it is in
        along = p < DOWN ? STRIDE * (p - DOWN / 2) : STRIDE * DOWN * (0.5 - q * q * (3 - 2 * q)),
        away = lean - (foot + (rear ? 0.7 : -0.7) * off + along) / CHEESE.r,
        far = CHEESE.r + ANKLE + LIFT * Math.sin(Math.PI * q),
        hipX = alongX(u, v),
        hipY = alongY(u, v),
        // in the air they are drawn up under it
        tuck = Math.min(1, 1.6 * air),
        toX = -far * Math.sin(away) * (1 - tuck) + alongX(u * 0.9, v - 2.4) * tuck - hipX,
        toY = (CHEESE.y + far * Math.cos(away)) * (1 - tuck) + alongY(u * 0.9, v - 2.4) * tuck - hipY,
        reach = Math.min(UPPER + LOWER - 0.03, Math.hypot(toX, toY)),
        bend = Math.acos((UPPER * UPPER + reach * reach - LOWER * LOWER) / (2 * UPPER * reach)),
        // an elbow points to the tail, and a knee to the nose
        thigh = Math.atan2(toY, toX) + (rear ? -bend : bend),
        kneeX = hipX + UPPER * Math.cos(thigh),
        kneeY = hipY + UPPER * Math.sin(thigh),
        shin = Math.atan2(hipY + toY - kneeY, hipX + toX - kneeX);
      show(rear ? hind : fore, hipX, hipY, z, thigh + Math.PI / 2);
      show(shins, kneeX, kneeY, z, shin + Math.PI / 2);
      show(
        paws,
        kneeX + LOWER * Math.cos(shin),
        kneeY + LOWER * Math.sin(shin),
        z,
        away + (over < 0.5 ? turn - away : turn + end * TAU - away) * tuck + 0.5 * Math.sin(Math.PI * q),
      );
    }
  };
}
