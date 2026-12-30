/**
 * The mole and his carrot, under somebody's garden. He goes out along his
 * tunnel to where the last of the row has come through the roof of it, pulls
 * that down by its root, and brings it home to a rabbit, who has it eaten
 * before he is back for the next. What he runs on, and the gate he pushes, are
 * in `errand.ts`.
 */
import type { Vec2 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { ball, dabbed, darker, DYE, dyed, faded, hewn, limb, MATT, metalled, rise, shifted, tipped, type Dye } from '../carve'; // prettier-ignore
import { AWAY, HOME } from '../fetch';
import { cut } from '../sheet';
import { plank, spun } from './bakery';
import type { Make } from './boards';
import { errand, FLOOR, ground, LANE, placeOf, TAU, turner, WIDE, type Drawn } from './errand';
import { body, head, HEAD } from './folk';
import { lampsOf } from './shafts';

/** How large he is against what he is made by. */
const GROWN = 1.08;

// ---- the mole, who looks to the right and stands on nought ----

const FUR: Dye = [0.33, 0.27, 0.38],
  CHEST: Dye = [0.62, 0.52, 0.56],
  PINK: Dye = [0.92, 0.44, 0.36],
  CLAW: Dye = [0.95, 0.88, 0.74],
  HAT: Dye = [0.95, 0.6, 0.05];
/** Where his hind legs are joined to him and how high that is, how far on his hands are, and his neck. */
const HIND = -4,
  HIP = 2.6,
  FORE = [6.6, 0.1] as const,
  NECK = [7.8, 1.9] as const;

const trunk = (): Mesh =>
  mergeMeshes([
    dabbed(dyed(limb([[-0.7, 0.9, 0], [2.6, 1.7, 0], [6.2, 1.5, 0], [8, 1.5, 0]], [2.25, 3.5, 3.2, 2.2], 18), FUR), [4.4, -1.5, 0], 3.4, CHEST, 0.9), // prettier-ignore
    dyed(
      limb(
        [
          [-2.6, 0.6, 0],
          [-3.3, 1.6, 0],
          [-3.4, 2, 0],
        ],
        [0.5, 0.42, 0.24],
        8,
      ),
      PINK,
    ),
  ]);
const skull = (): Mesh =>
  mergeMeshes([
    dyed(shifted(ball(2.5, 2.3, 2.4, 18), 0.6, 0.6), FUR),
    dyed(limb([[1.4, 0.5, 0], [3.6, 0, 0], [4.9, -0.2, 0]], [2, 1.25, 0.8], 14), FUR), // prettier-ignore
    dyed(shifted(ball(0.95, 0.9, 1, 12), 5.6, -0.2), PINK, { rough: 0.5 }),
    ...[-1, 1].flatMap((s) => [
      dyed(shifted(ball(0.5, 0.58, 0.35, 10), 2.3, 1.15, s * 1.75), [0.95, 0.94, 0.9], { rough: 0.6 }),
      dyed(shifted(ball(0.34, 0.4, 0.26, 8), 2.45, 1.15, s * 1.98), DYE.ink, { rough: 0.3 }),
    ]),
    // a miner's hat, and the lamp on it that he is told by
    dyed(shifted(ball(2.2, 1.8, 2.15, 18), -0.3, 2.6), HAT, { rough: 0.7 }),
    dyed(shifted(tipped(ball(2.9, 0.4, 2.6, 18), 2, 0.12), -0.1, 2.5), darker(HAT, 0.8), { rough: 0.7 }),
    metalled(shifted(tipped(spun(2, 14, [0.95, 0, 0.95, 0.9, 0.6, 1.1, 0, 1.1]), 1, Math.PI / 2), 1.6, 3.5), DYE.brass),
    dyed(shifted(ball(0.35, 0.8, 0.8, 12), 2.75, 3.5), [1, 0.86, 0.5], { glow: 1.2 }),
  ]);
/** One of his hands, which are spades, from where the arm is joined to him: `far` is the one on the far side, which is darker. */
const hand = (far: boolean): Mesh => {
  const k = far ? 0.5 : 1;
  return mergeMeshes([
    dyed(limb([[0, 0.4, 0], [0.5, -0.9, 0]], [1.25, 0.9], 10), darker(FUR, k)), // prettier-ignore
    dyed(shifted(ball(1.35, 1.5, 0.75, 14), 0.9, -2), darker(PINK, k)),
    ...[-0.8, 0, 0.8].map((x) => dyed(limb([[0.9 + x, -2.7, 0], [1.2 + x * 1.4, -3.7, 0]], [0.34, 0.12], 6), darker(CLAW, k))), // prettier-ignore
  ]);
};
const foot = (far: boolean): Mesh =>
  mergeMeshes([
    dyed(shifted(ball(1.3, 1.5, 1, 12), 0, -0.4), darker(FUR, far ? 0.5 : 1)),
    dyed(shifted(ball(1.5, 0.6, 0.85, 12), 0.7, -2), darker(PINK, far ? 0.5 : 1)),
  ]);

// ---- the garden over him ----

const LEAF: Dye = [0.16, 0.45, 0.06],
  ORANGE: Dye = [0.95, 0.27, 0.02];
/** A carrot about its own middle, with its root to the right and its leaves to the left. */
const carrot = (): Mesh =>
  mergeMeshes([
    dyed(limb([[-2.7, 0, 0], [-1, 0, 0], [1.6, 0.05, 0], [4.2, -0.1, 0]], [1.35, 1.6, 1.05, 0.2], 14), ORANGE, { rough: 0.8 }), // prettier-ignore
    // the rings on it
    ...[-1.7, 0, 1.5].map((x) => dyed(shifted(tipped(ball(0.16, 0.9, 0.35, 8), 2, 0.1), x, 0.5, 1.15 - Math.abs(x) * 0.18), darker(ORANGE, 0.55))), // prettier-ignore
    ...[-0.5, -0.2, 0.12, 0.42].map((a, i) => dyed(limb([[-3.6, 0, 0], [-5, a * 2.2, (i % 2) * 0.4], [-6.3, a * 5, (i % 2) * 0.7]], [0.42, 0.62, 0.22], 7), i % 2 ? LEAF : darker(LEAF, 1.5))), // prettier-ignore
  ]);
/** How high the grass is there, and the roof of his tunnel: both go up over his home. */
const SOIL = 11.6,
  hill = (x: number) => rise(-19, -26, x),
  grass = (x: number) => SOIL + 3.2 * hill(x) + 0.25 * Math.sin(x / 3.1),
  roof = (x: number) => 9.7 + 4 * hill(x) + 0.35 * Math.sin(x / 2.3 + 1);
/** All between two lines of it, from one side to the other. */
const strip = (low: (x: number) => number, high: (x: number) => number, z: number, tall: number): Mesh => {
  const n = 44,
    line = (up: (x: number) => number) =>
      Array.from({ length: n + 1 }, (_, i): Vec2 => {
        const x = (i / n - 0.5) * WIDE;
        return [x, up(x)];
      });
  return cut([...line(low), ...line(high).reverse()], z, tall, 0.12);
};
/** Where the one he is out for comes through, and how large the rest of the row are, which are not ready. */
const RIPE = AWAY + 3.6,
  SMALL = 0.62,
  /** How far its middle is from where he has it by the leaves, and how far it hangs down from there. */
  HOLDS = 3.6,
  DROOPS = 0.5,
  /** How many clods come down on him. */
  CLODS = 7;

export const drawMole: Drawn = (...told) => {
  const { boards, runs } = errand(...told),
    { set, actor, pose, show } = boards;

  // ---- what stands still ----

  const BROWN: Dye = [0.27, 0.13, 0.055],
    DARK: Dye = [0.1, 0.046, 0.022],
    stone = (x: number, y: number, r: number, i: number) =>
      dyed(shifted(hewn(ball(r * 1.3, r, 0.6, 8), i), x, y, 1.2), darker(DYE.stone, 0.7));
  set(
    MATT,
    faded(plank(0, 14, WIDE, 10, 0, 0.1), 1, 11, 17, [0.62, 0.74, 0.7], [0.1, 0.36, 0.62]),
    // the back of the tunnel, lighter along the middle where he goes by
    faded(strip(() => -6, (x) => grass(x) - 0.4, 0.15, 0.5), 1, 1, 12, [0.4, 0.21, 0.09], DARK), // prettier-ignore
    ...[[-15, 5.2, 0.8], [-3.5, 3.4, 1.1], [6, 6.4, 0.7], [12.6, 3.6, 0.9], [29, 5, 1.2]].map(([x, y, r], i) => stone(x, y, r, i)), // prettier-ignore
    // what is over it, sawn through, with its grass on
    faded(
      strip(roof, (x) => grass(x) - 0.5, 0.6, 2),
      1,
      9,
      12,
      darker(BROWN, 0.75),
      BROWN,
    ),
    dyed(
      strip((x) => grass(x) - 0.7, grass, 0.6, 2.5),
      [0.2, 0.42, 0.07],
    ),
    ...Array.from({ length: 30 }, (_, i) => {
      const x = -32 + i * 2.2 + Math.sin(i * 7);
      return dyed(limb([[x, grass(x) - 0.4, 2.4], [x + 0.4 * Math.sin(i * 3), grass(x) + 0.9, 2.6]], [0.3, 0.08], 5), i % 3 ? [0.2, 0.46, 0.07] : [0.3, 0.55, 0.1]); // prettier-ignore
    }),
    // the rest of the row
    ...[-13.5, -5.5, 2.5, 10.5].map((x, i) => {
      const it = tipped(carrot(), 2, -Math.PI / 2 + 0.06 * Math.sin(i * 5));
      const p = it.positions;
      for (let k = 0; k < p.length; k++) p[k] *= SMALL;
      return shifted(it, x, SOIL - 1.7, 2.2);
    }),
    ground(),
    // what the rabbit has at home: a shelf, and what is on it
    dyed(plank(-28.4, 11.8, 7, 0.6, 0.6, 2.4), DYE.oak),
    ...[-30.4, -28.2, -26.4].map((x, i) => dyed(shifted(spun(1, 12, [0.9, 0, 1, 1.3, 0.7, 1.7, 0, 1.7]), x, 12.1, 2), [DYE.cream, [0.5, 0.3, 0.1] as Dye, [0.35, 0.42, 0.2] as Dye][i])), // prettier-ignore
  );
  const light = lampsOf(boards, 5, (i) => [-21 + i * 12, 8.6, 2.8], 0.7);

  // ---- what moves ----

  const trunks = actor(trunk(), MATT),
    heads = actor(skull(), MATT),
    // the near ones and the far ones: a hand of each, and a foot
    hands = [actor(hand(false), MATT), actor(hand(true), MATT)],
    feet = [actor(foot(false), MATT), actor(foot(true), MATT)],
    carrots = actor(carrot(), MATT, 2),
    clods = actor(dyed(hewn(ball(0.95, 0.85, 0.85, 8), 3), [0.13, 0.055, 0.022]), MATT, CLODS),
    heaps = actor(dyed(hewn(ball(2.9, 1.5, 2.1, 12), 5), [0.15, 0.065, 0.027]), MATT),
    bodies = (['glad', 'sorry'] as const).map((mood) => actor(body('rabbit', mood), MATT)),
    faces = (['glad', 'sorry'] as const).map((mood) => actor(head('rabbit', mood), MATT)),
    put3 = turner(boards, GROWN),
    rabbit = HOME - 16.4;

  return ({ fetch, lamps, calm }) => {
    const { at, round, gone, sat, glad, clock, stick, flown, idle, since, stuck } = fetch!,
      x0 = placeOf(at);
    runs(fetch!);

    // ---- the mole ----

    // he comes about with his face to us, since there is nothing to him from behind
    const yaw = -Math.PI * round,
      stride = (gone / 8.5) * TAU,
      gait = (1 - sat) * (idle === 0 ? 1 : 0),
      bob = 0.35 * Math.sin(2 * stride) * gait,
      // he sits up to come about, or there would be nothing of him to be seen but his front
      rears = Math.sin(Math.PI * round),
      pitch = 0.3 * sat + 0.05 * Math.sin(stride) * gait + 0.5 * rears,
      hip = HIP + bob - 0.4 * rears,
      cos = Math.cos(pitch),
      sin = Math.sin(pitch),
      on = (to: ReturnType<Make>, dx: number, dy: number, z: number, turn: number) => {
        put3(to, x0, HIND + dx * cos - dy * sin, hip + dx * sin + dy * cos, z, turn, yaw);
      },
      // he pulls with his head up, and hangs it where he has got nowhere
      pulls = stick === 'mouth' ? rise(0, 0.3, round) * (1 - rise(0.3, 0.7, round)) : 0,
      nod = 0.1 * Math.sin(2 * stride + 1) * gait + 0.5 * pulls - (glad ? 0 : 0.28 * sat);
    on(trunks, 0, 0, 0, pitch);
    on(heads, NECK[0] + 2.8 * rears, NECK[1] + 1.5 * rears, 0, nod - 0.12 * rears);
    for (let i = 0; i < 2; i++) {
      const z = (i ? -1 : 1) * (2.3 + 0.7 * rears),
        swing = Math.sin(stride + i * Math.PI) * gait;
      // his hands go round as he goes, for that is how he digs
      on(hands[i], FORE[0] + 0.7 * swing + 5.6 * rears, FORE[1] + 0.6 * Math.max(0, Math.cos(stride + i * Math.PI)) * gait, z, 0.75 * swing + pitch); // prettier-ignore
      on(feet[i], 0, 0, z * 0.75, -0.6 * swing);
    }

    // ---- the carrot ----

    const nose = (NECK[0] + 5 + HIND) * GROWN,
      hung = SOIL - 1.6;
    if (stick === 'mouth') {
      // down out of the roof, and into his mouth by its leaves as he comes about
      const c = Math.cos(yaw),
        t = at >= 1 ? rise(0.12, 0.62, round) : 1,
        turn = -Math.PI / 2 - (Math.PI / 2 - DROOPS) * t + 0.4 * nod * t,
        ax = x0 + nose * c + HOLDS * Math.cos(turn),
        ay = FLOOR + (hip + NECK[1] - 0.4) * GROWN + 6 * nod * t + HOLDS * Math.sin(turn),
        az = LANE + 2.6 + 0.7 * Math.abs(Math.sin(yaw));
      pose(carrots, RIPE + (ax - RIPE) * t, hung + (ay - hung) * t, 2.4 + (az - 2.4) * t, 0, 0, turn);
    } else {
      // the next has come up by the time he is there, and is let down a little further as it grows
      const grown = stick === 'hand' ? 0 : stick === 'air' ? flown : 1;
      if (grown > 0.02) pose(carrots, RIPE, SOIL + 0.4 - 2 * grown, 2.4, 0, 0, -Math.PI / 2, grown);
    }

    // ---- the rabbit, and what is left of the last one ----

    const left = 1 - rise(0.5, 3.2, since),
      eats = left > 0 && left < 1,
      sorry = glad && stuck < 0.6 ? 0 : 1,
      chew = eats ? 0.09 * Math.sin(clock * 22) : 0.04 * Math.sin(clock * 2.4);
    pose(bodies[sorry], rabbit, 0.4, 4.6, 0, 0.5, 0, 1.08);
    pose(faces[sorry], rabbit + 0.4, 0.4 + HEAD * 1.08, 5, chew, 0.6, 0, 1.08);
    if (left > 0 && since < Infinity) {
      const t = rise(0, 0.35, since),
        from = HOME - nose - HOLDS * Math.cos(DROOPS);
      pose(carrots, from + (rabbit + 4.6 - from) * t, 4 + 2.6 * t, LANE + 2.6, 0, 0, DROOPS - Math.PI - (0.9 + DROOPS) * t, 0.35 + 0.65 * left); // prettier-ignore
    }

    // ---- what comes down on one who digs and gets no further ----

    // it stays on the hat of one who has sat down with it out there
    const buried = Math.max(stuck, stick === 'mouth' && at >= 1 ? sat : 0);
    if (buried > 0.05) {
      const top = FLOOR + (hip + NECK[1] + 4.4) * GROWN,
        hat = x0 + (NECK[0] + HIND + 0.2) * GROWN * Math.cos(yaw);
      show(heaps, hat, top, LANE + 0.4, 0, buried);
      for (let i = 0; i < CLODS && stuck > 0.05 && !calm; i++) {
        const t = (clock * 1.3 + i * 0.37) % 1,
          side = Math.sin(i * 4.1) * 5.4;
        pose(clods, hat + side * (0.5 + 0.7 * t), 10.6 - 9.6 * t * t, LANE + 3.2 + 0.7 * Math.sin(i * 2.3), clock * 5 + i, i, 0, (0.5 + 0.5 * stuck) * (0.7 + 0.35 * Math.sin(i * 9))); // prettier-ignore
      }
    }
    light(lamps);
  };
};
