/**
 * The bear and the honey, in a wood. He goes out on the tips of his toes with a
 * pot that is empty, has it filled from under a hive, and runs home with all
 * that live there after him, to a cub with a spoon. What he runs on, and the
 * gate he pushes, are in `errand.ts`.
 */
import type { Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { ball, blocked, darker, DYE, dyed, faded, limb, MATT, mixed, rise, shifted, sized, tipped, type Dye } from '../carve'; // prettier-ignore
import { AWAY, HOME } from '../fetch';
import type { Pool } from '../pool';
import { plank, spun } from './bakery';
import { errand, FLOOR, ground, LANE, placeOf, TAU, WIDE, type Drawn } from './errand';
import { body, head, HEAD, type Mood } from './folk';
import { lampsOf } from './shafts';

/** How large he is against what he is made by. */
const GROWN = 1.1;
/** How far round he looks from us as he goes, which leaves most of his face to be seen. */
const ASIDE = 1.05;

// ---- the bear, who looks at us and stands on nought ----

const FUR: Dye = [0.42, 0.19, 0.07],
  TUM: Dye = [0.78, 0.52, 0.28],
  SCARF: Dye = [0.42, 0.13, 0.46],
  CLAY: Dye = [0.86, 0.8, 0.68],
  HONEY: Dye = [1, 0.62, 0.04];
/** Where his legs are joined to him, his neck, and the middle of the pot that he has in his arms. */
const HIP = 3.1,
  NECK = 8.9,
  POT: Vec3 = [0, 4.9, 3.5];

const trunk = (): Mesh =>
  mergeMeshes([
    dyed(shifted(ball(2.55, 3, 2.2, 20), 0, 4.6), FUR),
    dyed(shifted(ball(1.9, 2.3, 1.2, 16), 0, 4.4, 1.25), TUM),
    dyed(shifted(ball(0.7, 0.7, 0.7, 10), 0, 3, -2.2), FUR),
    dyed(shifted(ball(2.05, 0.75, 1.9, 18), 0, 7), SCARF),
    dyed(
      limb(
        [
          [-1.2, 6.9, -1.5],
          [-1.9, 6.2, -2.8],
          [-1.6, 5, -3.6],
        ],
        [0.6, 0.65, 0.5],
        8,
      ),
      SCARF,
    ),
    // his arms, round the pot
    ...[-1, 1].flatMap((s) => [
      dyed(limb([[s * 2, 6, 0.3], [s * 2.9, 4.9, 1.7], [s * 1.7, 4.4, 3.6]], [0.95, 0.85, 0.7], 10), FUR), // prettier-ignore
      dyed(shifted(ball(0.8, 0.75, 0.75, 10), s * 1.6, 4.4, 3.8), darker(FUR, 0.8)),
    ]),
    dyed(shifted(spun(1, 18, [0.9, -1.7, 1.5, -1.2, 1.75, 0, 1.4, 1.1, 1.2, 1.35, 1.6, 1.7, 1.3, 1.7, 1, 1.2, 0, 1]), ...POT), CLAY, { rough: 0.8 }), // prettier-ignore
  ]);
/** One of his legs, from where it is joined to him. */
const leg = (): Mesh =>
  mergeMeshes([
    dyed(limb([[0, 0.6, 0], [0, -1.2, 0.1], [0, -2.3, 0]], [1.25, 1.05, 0.85], 10), darker(FUR, 0.85)), // prettier-ignore
    dyed(shifted(ball(1, 0.6, 1.5, 12), 0, -2.5, 0.55), darker(FUR, 0.65)),
  ]);
/** What the pot is full of, on its own middle: it stands up over the edge, and has run down the front of it. */
const honey = (): Mesh =>
  mergeMeshes([
    dyed(shifted(ball(1.6, 1.05, 1.6, 16), 0, 1.7), HONEY, { rough: 0.35, glow: 0.12 }),
    ...[[-0.8, 0], [0.1, -0.9], [0.9, 0.2]].map(([x, y]) => dyed(limb([[x, 1.7, 1.35], [x, 0.8, 1.7], [x, y, 1.75]], [0.5, 0.4, 0.5], 8), HONEY, { rough: 0.35, glow: 0.12 })), // prettier-ignore
  ]);
const bee = (): Mesh =>
  mergeMeshes([
    dyed(ball(0.85, 0.62, 0.62, 10), [1, 0.66, 0.05], { glow: 0.25 }),
    ...[-0.12, 0.42].map((x) => dyed(shifted(ball(0.15, 0.62, 0.64, 10), x, 0), DYE.ink)),
    dyed(shifted(ball(0.36, 0.4, 0.4, 8), -0.75, 0), DYE.ink),
    ...[-1, 1].map((s) => dyed(shifted(tipped(ball(0.4, 0.85, 0.12, 8), 2, s * 0.5), 0.1 - s * 0.3, 0.85, 0.2), [0.9, 0.95, 1], { rough: 0.4, glow: 0.2 })), // prettier-ignore
  ]);

// ---- the wood ----

const STRAW: Dye = [0.82, 0.5, 0.13],
  GRASS: Dye = [0.24, 0.36, 0.08];
/** Where the hive hangs, which is over the pot as he comes to the end of his way, and how many live there. */
const HIVE: Vec3 = [AWAY + 5.4, 11.9, 6],
  BEES = 7;
const MOODS = ['glad', 'startled', 'sorry'] as const satisfies readonly Mood[];

export const drawBear: Drawn = (...told) => {
  const { boards, runs } = errand(...told),
    { set, actor, pose, stretch } = boards;

  // ---- what stands still ----

  const bush = (x: number, y: number, r: number, z: number, dye: Dye) => dyed(shifted(ball(r * 1.25, r, 0.9, 16), x, y, z), dye), // prettier-ignore
    far: Dye = [0.42, 0.5, 0.27];
  set(
    MATT,
    faded(plank(0, 7, WIDE, 24, 0, 0.1), 1, 3, 16, [0.96, 0.82, 0.46], [0.42, 0.58, 0.42]),
    // the trees at the back, paler the further they are
    ...[-17, -9.5, -3, 4.5, 11, 18].map((x, i) => dyed(limb([[x, -1, 0.3], [x + 0.5 * Math.sin(i * 3), 9, 0.3], [x, 18, 0.3]], [1.2 + (i % 2) * 0.7, 0.9 + (i % 2) * 0.5, 0.8], 8), mixed([0.5, 0.33, 0.17], far, i % 2 ? 0.25 : 0.6))), // prettier-ignore
    ...[-20, -13, -6, 1, 8, 15, 22].map((x, i) => bush(x, 2.6 + (i % 2), 2.3 + (i % 3) * 0.4, 0.8, i % 2 ? [0.2, 0.36, 0.1] : [0.28, 0.42, 0.12])), // prettier-ignore
    ...[-14, 0, 13].map((x, i) => bush(x, 16.8, 3.2, 0.9, [0.24 + i * 0.03, 0.4, 0.12])),
    shifted(tipped(dyed(blocked(WIDE, 4.6, -0.5, 0.5, 0.1), GRASS), 0, -Math.atan2(4, 2.6)), 0, 1.3, 2),
    ground(),
    // the tree that the hive hangs from
    dyed(
      limb(
        [
          [31.6, -1, 2],
          [31, 8, 2],
          [32, 18, 2],
        ],
        [2.6, 2, 2],
        14,
      ),
      DYE.oak,
    ),
    dyed(limb([[31.4, 14.4, 2.4], [27.5, 16.4, 4.4], [22.4, 16.2, 6]], [1.1, 0.8, 0.5], 10), DYE.oak), // prettier-ignore
    bush(30, 17.4, 3.4, 3.2, [0.2, 0.38, 0.08]),
    // the hive, of rounds of straw, with a way in
    dyed(
      limb(
        [
          [HIVE[0], 16.2, 6],
          [HIVE[0], 13.6, 6],
        ],
        0.22,
        6,
      ),
      darker(STRAW, 0.6),
    ),
    ...[2, 2.5, 2.65, 2.45, 1.9, 1.1].map((r, i) => dyed(shifted(ball(r, 0.62, r * 0.9, 18), HIVE[0], HIVE[1] - 2.2 + i * 0.86, 6), darker(STRAW, i % 2 ? 1.1 : 0.88))), // prettier-ignore
    dyed(shifted(ball(0.75, 0.7, 0.3, 12), HIVE[0] - 0.3, HIVE[1] - 1, 8.3), [0.09, 0.03, 0.01]),
    // home: a doorway in the foot of a tree
    dyed(
      sized(
        limb(
          [
            [-29.6, -1, 0],
            [-29.4, 8, 0],
            [-30, 18, 0],
          ],
          [5.6, 4.6, 4.8],
          18,
        ),
        1,
        1,
        0.45,
      ),
      darker(DYE.oak, 0.9),
    ),
    dyed(shifted(ball(4.4, 8.2, 0.6, 20), -28.6, 4.4, 4.3), [0.07, 0.03, 0.015]),
    dyed(limb([[-33.2, 0, 4.5], [-32.6, 8.6, 4.6], [-28.6, 12.8, 4.7], [-24.6, 8.6, 4.6], [-24, 0, 4.5]], 0.6, 8), DYE.oak), // prettier-ignore
  );
  const light = lampsOf(boards, 5, (i) => [-21 + i * 11.4, 10.8, 2.2], 0.7);

  // ---- what moves ----

  const trunks = actor(trunk(), MATT),
    heads = MOODS.map((mood) => actor(head('bear', mood, FUR), MATT)),
    legs = actor(leg(), MATT, 2),
    fills = actor(honey(), MATT),
    pours = actor(dyed(shifted(spun(1, 10, [0.5, 0, 0.32, 0.4, 0.32, 1, 0, 1]), 0, 0), HONEY, { rough: 0.35, glow: 0.12 }), MATT), // prettier-ignore
    bees = actor(bee(), MATT, BEES),
    spoon = mergeMeshes([
      dyed(
        limb(
          [
            [4.2, 5.4, 1.6],
            [4.6, 8.6, 1.8],
          ],
          [0.26, 0.26],
          6,
        ),
        DYE.cream,
      ),
      dyed(shifted(ball(0.85, 1.05, 0.5, 12), 4.7, 9.4, 1.8), DYE.cream),
    ]),
    cubs = (['glad', 'sorry'] as const).map((mood) => actor(mood === 'glad' ? mergeMeshes([body('bear', mood), spoon]) : body('bear', mood), MATT)), // prettier-ignore
    faces = (['glad', 'sorry', 'laughing'] as const).map((mood) => actor(head('bear', mood, [0.6, 0.32, 0.13]), MATT)),
    cub = HOME - 16.4;

  return ({ fetch, lamps, calm }) => {
    const { at, round, gone, sat, glad, clock, stick, flown, idle, since, stuck } = fetch!,
      x0 = placeOf(at),
      home = stick === 'mouth',
      // stopped or stuck with it, he has all of them round his ears
      caught = home ? Math.max(sat, stuck) : 0;
    runs(fetch!);

    // ---- the bear ----

    const yaw = ASIDE * (1 - 2 * round),
      c = Math.cos(yaw),
      n = Math.sin(yaw),
      stride = (gone / (home ? 13 : 9)) * TAU,
      gait = (1 - sat) * (idle === 0 ? 1 : 0),
      // he stretches up on his toes on his way out, and has his head down on his way home
      hop = gait * (home ? 1.1 * Math.abs(Math.sin(stride)) : 0.5 + 0.35 * Math.abs(Math.sin(stride))) - 2.3 * sat,
      lean = gait * (home ? 0.24 : -0.07),
      up = Math.cos(lean),
      on = Math.sin(lean),
      /** Something of his: where it is on him as he looks at us, and how far it is turned over forward. */
      part = (to: Pool, [x, y, z]: Vec3, turn: number, look = yaw) => {
        const [v, w] = [HIP + (y - HIP) * up - z * on, (y - HIP) * on + z * up];
        pose(to, x0 + (x * c + w * n) * GROWN, FLOOR + (v + hop) * GROWN, LANE - 1.6 + (w * c - x * n) * GROWN * 0.8, turn, look, 0, GROWN); // prettier-ignore
      };
    part(trunks, [0, 0, 0], lean);
    const mood = caught > 0.4 || !glad ? 2 : home && !(at <= 0) ? 1 : 0;
    part(heads[mood], [0, NECK, 0.2], lean * 0.4 + 0.05 * Math.sin(2 * stride) * gait, yaw * (0.8 + 0.1 * Math.sin(clock * 1.7) * (1 - gait))); // prettier-ignore
    for (const s of [-1, 1])
      part(legs, [s * 1.35, HIP, 0], (-s * Math.sin(stride) * (home ? 1 : 0.7) * gait) - 1.35 * sat); // prettier-ignore

    // ---- the pot: it is filled as he comes about under the hive ----

    const full = home ? (at >= 1 ? rise(0.1, 0.75, round) : 1) : stick === 'hand' && since < 0.3 ? 1 - since / 0.3 : 0;
    if (full > 0.02) part(fills, [POT[0], POT[1] - 1.2 * (1 - full), POT[2]], lean);
    if (home && at >= 1 && round > 0 && round < 0.5) stretch(pours, HIVE[0] - 1.6, 7.2, HIVE[2] + 1, 1, 3.6, 1);

    // ---- the cub ----

    const licks = since < 3.5,
      sorry = glad && stuck < 0.6 ? 0 : 1,
      nods = licks ? 0.12 * Math.sin(clock * 13) : 0.03 * Math.sin(clock * 2);
    pose(cubs[sorry], cub, 0.4, 5.4, 0, 0.45, 0, 0.92);
    pose(faces[licks ? 2 : sorry], cub + 0.2, 0.4 + HEAD * 0.92, 5.8, nods, 0.55, 0, 0.92);

    // ---- and those whose honey it was ----

    const back = stick === 'air' ? flown : stick === 'hand' && since < Infinity ? 0 : 1,
      out = home ? (at >= 1 ? rise(0.35, 1, round) : 1) : 1 - back,
      // behind him as he goes, and round his head where he does not
      after = (home ? x0 : HOME) + 7.6 * (1 - caught) + 1.5,
      mx = HIVE[0] + (after - HIVE[0]) * out,
      my = HIVE[1] + (9.6 + 1.6 * caught - HIVE[1]) * out;
    for (let i = 0; i < BEES; i++) {
      const a = calm ? i * 2.4 : clock * (3.1 + 0.35 * i) + i * 2.4,
        wide = 2.7 + 1.1 * out + 1.6 * caught;
      pose(
        bees,
        mx + wide * Math.cos(a),
        my + wide * 0.62 * Math.sin(1.7 * a + i),
        LANE + 3.2 + 0.7 * Math.sin(a + i),
        0,
        Math.sin(a) > 0 ? 0 : Math.PI,
        0.25 * Math.sin(5 * a),
        0.95,
      );
    }
    light(lamps);
  };
};
