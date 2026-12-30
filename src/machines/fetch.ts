/**
 * The dog and his stick, in a meadow. A mouse at home throws it, and is glad to
 * have it back. What he runs on, and the gate he pushes, are in `errand.ts`.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { ball, blocked, carved, dabbed, darker, DYE, dyed, faded, limb, MATT, metalled, rise, shifted, tipped, type Dye } from '../carve'; // prettier-ignore
import { AWAY, HOME } from '../fetch';
import { plank, spun } from './bakery';
import type { Make } from './boards';
import { errand, ground, placeOf, TAU, turner, WIDE, type Drawn } from './errand';
import { body, head, HEAD } from './folk';
import { lampsOf } from './shafts';

/** How large he is against what he is made by. */
const GROWN = 1.2;
/** How high the turf is so far off the back of the well: it goes up to there, so that it is seen. */
const turf = (z: number) => 2.6 * (1 - z / 4);

// ---- the dog, who looks to the right and stands on nought ----

const COAT: Dye = [0.66, 0.36, 0.11],
  BIB: Dye = [0.93, 0.8, 0.58],
  EAR: Dye = [0.27, 0.115, 0.035],
  COLLAR: Dye = [0.07, 0.42, 0.2],
  BARK: Dye = [0.3, 0.12, 0.045];
/** Where his hind legs are joined to him and how high that is, how far on the others are, his neck and his tail. */
const HIND = -3.9,
  HIP = 4.7,
  FORE = 7.2,
  NECK = [8.4, 2.5] as const,
  TAIL = [-1.7, 1.3] as const;

/** His body, from where his hind legs are joined to it. */
const trunk = (): Mesh =>
  mergeMeshes([
    dabbed(dyed(limb([[-0.6, 0.5, 0], [2.6, 0.75, 0], [6.6, 0.9, 0]], [2.05, 1.95, 2.5], 16), COAT), [3.4, -1.7, 0], 3.2, BIB, 0.9), // prettier-ignore
    dyed(shifted(ball(1.7, 2, 1.7, 14), 7.6, 0.6), BIB),
  ]);
const skull = (): Mesh =>
  mergeMeshes([
    // the neck, and what is round it
    dyed(limb([[-1.6, -2.4, 0], [0.3, 0.4, 0]], [1.75, 1.5], 14), COAT), // prettier-ignore
    dyed(shifted(tipped(tipped(spun(2, 20, [1.95, -0.45, 2.1, 0, 1.95, 0.45]), 1, Math.PI / 2), 2, 0.98), -0.75, -1.1), COLLAR), // prettier-ignore
    metalled(shifted(ball(0.5, 0.5, 0.5, 10), 0.75, -2.3, 0.9), DYE.gold, 0.7),
    dyed(shifted(ball(2.6, 2.4, 2.3, 20), 0.9, 1.3), COAT),
    dyed(limb([[2, 0.7, 0], [4.6, 0.45, 0]], [1.45, 1.05], 14), BIB), // prettier-ignore
    dyed(shifted(ball(0.75, 0.65, 0.75, 12), 5.6, 1.1), DYE.ink, { rough: 0.35 }),
    ...[-1, 1].flatMap((s) => [
      dyed(shifted(ball(0.62, 0.72, 0.4, 12), 2.3, 2.2, s * 1.75), [0.95, 0.94, 0.9], { rough: 0.6 }),
      dyed(shifted(ball(0.4, 0.48, 0.3, 10), 2.5, 2.2, s * 2), DYE.ink, { rough: 0.3 }),
      // his ears hang, and are what he is told by
      dyed(shifted(tipped(ball(1.05, 2.3, 0.6, 14), 2, 0.22), -0.5, 0.75, s * 2.25), EAR),
    ]),
  ]);
/** One of his legs, from where it is joined to him: `far` is one on the far side, which is darker. */
const leg = (far: boolean, hind: boolean): Mesh => {
  const dye = far ? darker(COAT, 0.55) : COAT;
  return mergeMeshes([
    dyed(limb(hind ? [[0.2, 0.5, 0], [0.5, -1.7, 0], [-0.5, -3, 0], [0, -4.1, 0]] : [[0, 0.6, 0], [0.1, -2, 0], [0, -4.1, 0]], hind ? [1.45, 0.95, 0.68, 0.66] : [1.05, 0.8, 0.68], 10), dye), // prettier-ignore
    dyed(shifted(ball(1.05, 0.62, 0.85, 12), 0.45, -4.12), far ? darker(BIB, 0.55) : BIB),
  ]);
};
const tail = (): Mesh => dyed(limb([[0.4, -0.6, 0], [-1.7, 0.6, 0], [-2.5, 3.2, 0]], [0.85, 0.7, 0.35], 10), COAT); // prettier-ignore
/** The stick, about its own middle. */
const stick = (): Mesh =>
  mergeMeshes([
    dyed(limb([[-4, -0.15, 0], [0, 0.12, 0], [4, 0, 0]], [0.8, 0.7, 0.62], 9), BARK), // prettier-ignore
    dyed(limb([[1.4, 0, 0], [2.4, 1.25, 0.1]], [0.45, 0.3], 7), BARK), // prettier-ignore
  ]);

// ---- the meadow ----

const SKY: Dye = [0.05, 0.27, 0.56],
  LOW: Dye = [0.62, 0.72, 0.62];
/** A hill: the line of it, from one side of the box to the other. */
const hill = (up: (x: number) => number, z: number, tall: number, dye: Dye): Mesh => {
  const n = 22,
    line = Array.from({ length: n + 1 }, (_, i): Vec2 => {
      const x = -WIDE / 2 + (i / n) * WIDE;
      return [x, up(x)];
    });
  return dyed(carved([...line, [WIDE / 2, -3], [-WIDE / 2, -3]], z, tall, { edge: 0.5, swell: 0, steps: 2 }), dye);
};

export const drawDog: Drawn = (...told) => {
  const { boards, runs } = errand(...told),
    { set, actor, pose } = boards;

  // ---- what stands still ----

  const GREEN: Dye = [0.13, 0.33, 0.07];
  set(
    MATT,
    faded(plank(0, 7, WIDE, 24, 0, 0.1), 1, 3, 15, LOW, SKY),
    dyed(shifted(ball(1.7, 1.7, 0.5, 16), 12, 11.4, 0.2), [1, 0.86, 0.45], { glow: 0.6 }),
    hill((x) => 6 + 1.9 * Math.sin(x / 8 + 1), 0.2, 0.9, [0.24, 0.42, 0.24]),
    hill((x) => 3.7 + 1.1 * Math.sin(x / 6.2 - 1.2), 1, 0.9, [0.16, 0.37, 0.12]),
    // the turf, which goes up to the back, and the earth under it
    shifted(tipped(dyed(blocked(WIDE, 4.6, -0.5, 0.5, 0.1), GREEN), 0, -Math.atan2(4, 2.6)), 0, turf(2), 2),
    ground(),
    // a fence, for him to be seen to go by
    ...Array.from({ length: 9 }, (_, i) => dyed(shifted(blocked(0.9, 4.6, 0, 0.6, 0.25), -21 + i * 6, 3.9, 2), DYE.cream)), // prettier-ignore
    ...[3.2, 5].map((y) => dyed(plank(3, y, 49, 0.6, 2.3, 0.4), DYE.cream)),
    // what the stick falls by
    dyed(limb([[30.6, 0, 1.6], [30.2, 7, 1.6], [30.9, 13, 1.6]], [1.7, 1.2, 1], 12), DYE.oak), // prettier-ignore
    ...([[28.6, 12.6, 3.8], [33, 11.4, 3.2], [31.4, 15, 3.4]] as const).map(([x, y, r]) => dyed(shifted(ball(r, r * 0.86, 1.8, 16), x, y, 2.4), [0.06, 0.2, 0.05])), // prettier-ignore
  );
  const light = lampsOf(boards, 5, (i) => [-21 + i * 12, 6.9, 2.4], 0.7);

  // ---- what moves ----

  const trunks = actor(trunk(), MATT),
    heads = actor(skull(), MATT),
    tails = actor(tail(), MATT),
    // the near ones, and the far ones: a hind one and a fore one of each
    legs = [actor(leg(false, true), MATT), actor(leg(false, false), MATT), actor(leg(true, true), MATT), actor(leg(true, false), MATT)], // prettier-ignore
    sticks = actor(stick(), MATT),
    bodies = (['glad', 'sorry'] as const).map((mood) => actor(body('mouse', mood), MATT)),
    faces = (['glad', 'sorry'] as const).map((mood) => actor(head('mouse', mood), MATT));

  const mouse = HOME - 16.2,
    HAND: Vec3 = [mouse + 4.8, 8.4, 6.4],
    put3 = turner(boards, GROWN);

  return ({ fetch, lamps }) => {
    const { at, round, gone, sat, glad, clock, stick: where, flown, idle } = fetch!,
      x0 = placeOf(at),
      going = idle === 0 ? 1 : 0;
    runs(fetch!);

    // ---- the dog ----

    const yaw = -Math.PI * round,
      stride = (gone / 11) * TAU,
      gait = (1 - sat) * going,
      hop = 0.5 * Math.abs(Math.sin(stride)) * gait,
      pitch = 0.5 * sat,
      hip = HIP + hop - 2.6 * sat,
      cos = Math.cos(pitch),
      sin = Math.sin(pitch);
    const on = (to: ReturnType<Make>, dx: number, dy: number, z: number, turn: number) => {
      put3(to, x0, HIND + dx * cos - dy * sin, hip + dx * sin + dy * cos, z, turn, yaw);
    };
    on(trunks, 0, 0, 0, pitch);
    const nod = 0.07 * Math.sin(2 * stride) * gait - (glad ? 0 : 0.3 * sat);
    on(heads, NECK[0] - 0.6 * sat, NECK[1], 0, nod);
    on(tails, TAIL[0], TAIL[1], 0, glad ? 0.42 * Math.sin(clock * 15) : 1.15);
    for (let i = 0; i < 4; i++) {
      const fore = i % 2 === 1,
        z = i < 2 ? 1.35 : -1.35,
        swing = 0.62 * Math.sin(stride + (fore ? Math.PI : 0) + (i < 2 ? 0 : 2.6)) * gait;
      if (fore) on(legs[i], FORE, -0.1, z, swing);
      else on(legs[i], 0, 0, z, swing + 1.35 * sat);
    }

    // ---- the stick, and who throws it ----

    const mood = glad ? 0 : 1,
      wave = where === 'hand' ? 0.12 * Math.sin(clock * 5) : 0,
      throwing = where === 'air' ? rise(0, 0.2, flown) * (1 - rise(0.3, 0.8, flown)) : 0;
    pose(bodies[mood], mouse, 0.4, 4.6, 0, 0.5, -0.25 * throwing, 1.08);
    pose(faces[mood], mouse + 0.5 + throwing, 0.4 + HEAD * 1.08, 5, 0, 0.6, wave - 0.2 * throwing, 1.08);
    if (where === 'mouth') {
      const dx = NECK[0] + 4.4,
        dy = NECK[1] - 0.55;
      // across his mouth as he comes about, as a dog has one, and not end on to us
      put3(
        sticks,
        x0,
        HIND + dx * cos - dy * sin,
        hip + dx * sin + dy * cos,
        1.5,
        nod,
        yaw,
        -Math.PI * Math.round(round),
      );
    } else if (where === 'hand') pose(sticks, HAND[0], HAND[1], HAND[2], 0, 0, 1.05 + wave);
    else {
      const t = where === 'air' ? flown : 1,
        from: Vec3 = HAND;
      pose(sticks, from[0] + (AWAY + 10 - from[0]) * t, from[1] + (1.4 - from[1]) * t + 4 * 1.6 * t * (1 - t), 6.4 + 1.6 * t, 0, 0, 1.05 - (1.05 + TAU * 1.5 - Math.PI) * t); // prettier-ignore
    }
    light(lamps);
  };
};
