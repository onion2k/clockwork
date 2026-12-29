/**
 * A heron, fishing at first light. The spring's cam works a crank at her
 * shoulder, which throws her neck down and draws it up again. The last wheel
 * takes a row of fish by under her, each on a stalk. Where they stand for her
 * she comes up with one; where they never wait she strikes behind it, and has
 * nothing but water to show.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { ball, carved, darker, DYE, dyed, faded, hewn, limb, MATT, rise, shifted, tipped, VARNISH, type Dye } from '../carve'; // prettier-ignore
import { each } from '../craft';
import { WAYS } from '../halts';
import type { HaltPlan, Level } from '../level';
import { cut } from '../sheet';
import { plank, spun } from './bakery';
import { boardsOf, type Make, type Put, type Write } from './boards';
import { half } from './folk';
import { along, cam, CAM, drives, footing, hub, lampsOf, lifted, LIFT, PITCH, rack, rider, TEETH, toothed, TOOTH, WHEEL } from './shafts'; // prettier-ignore

const WAY = WAYS.heron,
  { box: BOX } = WAY,
  WIDE = BOX.w + 1,
  TAU = Math.PI * 2,
  REACH = BOX.w / 2;

// ---- where things are, by the rig's own measure and from the middle of the box ----

/** Where she strikes, and where the two shafts are: by the level's own axles. */
const STRIKE = 7,
  [RED, BLUE, SHAFTS] = [-15.4, 11, -17];
/** The middle of the teeth under the stalks, the middle of a fish on one, and the top of the water. */
const ROW = SHAFTS + WHEEL,
  FISH = -1.6,
  WATER = 2.4;
/** Her shoulder, how far from it the rod is, and how far off the back of the well she is and strikes. */
const SHOULDER: Vec2 = [-9.4, 7.4],
  ARM = SHOULDER[0] - RED,
  [BACK, FRONT] = [4, 6.6];
/** The two halves of her neck, and her beak. */
const [LOWER, UPPER, BEAK] = [7.4, 9.4, 8.4];
/** Which way each of those goes with her neck up, and how much further round it is where she strikes. */
const [UP, DOWN]: readonly (readonly [number, number, number])[] = [
  [1.5, 0.42, 0.02],
  [0.74, -0.52, -1.36],
];

const FEATHER: Dye = [0.33, 0.35, 0.4],
  PALE: Dye = [0.78, 0.77, 0.75],
  GOLD: Dye = [0.95, 0.5, 0.05],
  ORANGE: Dye = [0.95, 0.27, 0.02],
  DAWN: Dye = [0.62, 0.3, 0.2],
  HIGH: Dye = [0.1, 0.13, 0.2],
  POND: Dye = [0.02, 0.09, 0.085],
  REED: Dye = [0.11, 0.2, 0.05];

/** Half of her neck, from its joint along to the right. */
const neck = (long: number, a: number, b: number): Mesh =>
  mergeMeshes([
    dyed(limb([[0, 0, 0], [long * 0.5, 0.25, 0], [long, 0, 0]], [a, (a + b) / 2, b], 14), PALE), // prettier-ignore
    dyed(shifted(ball(a, a, a, 14), 0, 0), PALE),
    dyed(shifted(ball(b, b, b, 14), long, 0), PALE),
  ]);
/** Her head, about its own middle and looking to the right: a black crest, and an eye that says how it went. */
function head(glad: boolean): Mesh {
  return mergeMeshes([
    dyed(ball(2.5, 2.2, 2, 18), PALE),
    dyed(shifted(ball(2.2, 1.1, 1.75, 14), -0.5, 1.35), DYE.ink),
    dyed(limb([[-1.4, 1.5, 0.4], [-4, 1.7, 0.3], [-6.2, 0.4, 0.2]], [0.7, 0.5, 0.1], 8), DYE.ink), // prettier-ignore
    ...[1, -1].map((s) => dyed(carvedBeak(s), s > 0 ? GOLD : darker(GOLD, 0.7))),
    dyed(shifted(ball(0.95, 1.05, 0.4, 12), 0.7, 0.35, 1.75), [0.96, 0.9, 0.62], { rough: 0.6 }),
    dyed(shifted(ball(0.5, 0.6, 0.3, 10), 0.95, glad ? 0.35 : 0.1, 2), DYE.ink, { rough: 0.3 }),
    dyed(limb(glad ? [[-0.3, 1.5, 1.9], [0.8, 1.8, 2], [1.8, 1.3, 1.8]] : [[-0.4, 1.7, 1.9], [1.9, 0.8, 1.9]], 0.24, 6), DYE.ink), // prettier-ignore
  ]);
}
/** Half of her beak: the upper or the lower. */
const carvedBeak = (s: number): Mesh =>
  shifted(carved((s > 0 ? [[1.4, 0], [BEAK + 1.6, 0], [1.4, 1.1]] : [[1.4, 0], [1.4, -0.8], [BEAK + 1, 0]]), -0.55, 1.1, { edge: 0.25, swell: 0.1, steps: 2 }), 0, s * 0.05); // prettier-ignore
/** All of her but her neck and what is on that, about her shoulder. */
function body(): Mesh {
  const leg = (x: number, z: number) =>
    mergeMeshes([
      dyed(limb([[x, -4, z], [x - 0.9, -7, z], [x + 0.2, -10.2, z]], [0.6, 0.42, 0.4], 8), darker(GOLD, 0.75)), // prettier-ignore
      dyed(shifted(ball(0.7, 0.7, 0.6, 8), x - 0.9, -7, z), darker(GOLD, 0.75)),
      ...[-0.5, 0.5, 1.7].map((k) => dyed(limb([[x + 0.2, -10.2, z], [x + 0.2 + k, -10.5, z + 1 - Math.abs(k) * 0.3]], 0.3, 6), darker(GOLD, 0.75))), // prettier-ignore
    ]);
  return mergeMeshes([
    leg(-2.6, -0.6),
    leg(0.4, 0.8),
    dyed(shifted(tipped(ball(6.6, 3.7, 2.6, 22), 2, 0.3), -2.2, -1.2, -0.6), FEATHER),
    dyed(shifted(ball(2.8, 3, 2.3, 16), 0.2, -0.6, -0.4), mixedPale()),
    // a wing that is folded, with the ends of its feathers over each other
    ...[0, 1, 2].map((i) => dyed(shifted(tipped(ball(5 - i * 0.6, 2.2 - i * 0.35, 0.8, 16), 2, 0.38), -3.4 - i * 0.9, -0.9 - i * 0.8, 1.2 + i * 0.35), darker(FEATHER, 0.8 - i * 0.2))), // prettier-ignore
    dyed(shifted(tipped(ball(3, 0.8, 0.9, 10), 2, 0.42), -8.2, -3.9, -0.4), DYE.ink),
  ]);
}
const mixedPale = (): Dye => [0.6, 0.6, 0.6];
/** What her neck is thrown by: an arm from the rod to her shoulder. */
const crank = (): Mesh =>
  mergeMeshes([
    dyed(carved([[-ARM - 0.7, -0.6], [0.6, -1.1], [1.1, 0], [0.6, 1.1], [-ARM - 0.7, 0.6]], 0, 1.1, { edge: 0.35, swell: 0.1, steps: 2 }), DYE.red), // prettier-ignore
    shifted(hub(0.7, 1.1), -ARM, 0),
    shifted(hub(1.1, 1.1), 0, 0),
  ]);

/** A fish, looking the way it goes. */
const fish = (): Mesh =>
  mergeMeshes([
    dyed(ball(4, 2.4, 1.5, 20), ORANGE),
    dyed(shifted(ball(2.6, 1.2, 1.35, 14), 0.6, -0.9, 0.2), [0.98, 0.6, 0.16]),
    dyed(shifted(carved([[0.4, 0], [-2.6, 2.6], [-2.1, 0], [-2.6, -2.6]], -0.4, 0.8, { edge: 0.25, swell: 0.1, steps: 2 }), -3.6, 0), darker(ORANGE, 0.75)), // prettier-ignore
    dyed(shifted(carved([[1.6, 0], [-1.4, 0], [-1.6, 1.6]], -0.3, 0.6, { edge: 0.2, swell: 0.1, steps: 2 }), 0.2, 2), darker(ORANGE, 0.75)), // prettier-ignore
    dyed(shifted(ball(0.85, 0.95, 0.35, 12), 2.1, 0.6, 1.1), [0.96, 0.95, 0.9], { rough: 0.6 }),
    dyed(shifted(ball(0.45, 0.55, 0.3, 8), 2.4, 0.6, 1.35), DYE.ink, { rough: 0.3 }),
    ...[-0.6, -1.9].map((x) => dyed(limb([[x, 1.3, 1.25], [x - 0.5, 0.1, 1.5], [x, -1, 1.35]], 0.14, 5), darker(ORANGE, 0.6))), // prettier-ignore
  ]);
/** What each stands on, from the row up to it. */
const stalk = (): Mesh => {
  const tall = FISH - ROW - 1.4;
  return mergeMeshes([
    dyed(shifted(spun(1, 12, [1.5, 0, 1.2, 0.7, 0.45, 1, 0.45, tall, 0.9, tall + 0.2, 0.7, tall + 0.7, 0, tall + 0.7]), 0, ROW + 1.6, FRONT), DYE.blue), // prettier-ignore
  ]);
};

/** A reed or two, and the head of one. */
const reeds = (x: number, foot: number, tall: number, lean: number, z: number): Mesh =>
  mergeMeshes([
    dyed(limb([[x, foot, z], [x + lean * 0.4, foot + tall * 0.55, z], [x + lean, foot + tall, z]], [0.34, 0.28, 0.2], 6), REED), // prettier-ignore
    dyed(shifted(ball(0.62, 1.7, 0.6, 10), x + lean, foot + tall, z), DYE.walnut),
    dyed(limb([[x + 0.6, foot, z], [x + 1.4 + lean, foot + tall * 0.4, z], [x + 3 + lean, foot + tall * 0.62, z]], [0.5, 0.45, 0.05], 6), darker(REED, 1.3)), // prettier-ignore
  ]);

export function drawHeron(level: Level, plan: HaltPlan, put: Put, pool: Make): Write {
  const boards = boardsOf(level, plan, put, pool),
    { set, actor, show } = boards;

  // ---- what stands still ----

  const hill = (y: number, tall: number, k: number, z: number, dye: Dye): Mesh => {
    const line: Vec2[] = [
      ...Array.from({ length: 25 }, (_, i): Vec2 => {
        const x = REACH + 0.5 - (i / 24) * WIDE;
        return [x, y + tall * (0.5 + 0.5 * Math.sin(x * k + k * 40))];
      }),
      [-REACH - 0.5, -3],
      [REACH + 0.5, -3],
    ];
    return dyed(cut(line, z, 0.2, 0.05), dye);
  };
  set(
    MATT,
    faded(plank(0, 11, WIDE, 28, 0, 0.1), 1, 2, 22, DAWN, HIGH),
    dyed(shifted(cut(Array.from({ length: 28 }, (_, i): Vec2 => [3.4 * Math.cos((i / 28) * TAU), 3.4 * Math.sin((i / 28) * TAU)]), 0.12, 0.1, 0.02), 14.5, 9), [0.98, 0.72, 0.34], { glow: 0.7 }), // prettier-ignore
    hill(4.2, 3.6, 0.21, 0.3, [0.15, 0.13, 0.17]),
    hill(2.6, 2.2, 0.37, 0.5, [0.06, 0.09, 0.09]),
    // the water, with the light on it, and what is under that
    faded(plank(0, (WATER + ROW) / 2, WIDE, WATER - ROW, 0.6, 0.4), 1, ROW, WATER, darker(POND, 0.5), darker(POND, 2.1)), // prettier-ignore
    each(16, (i) => dyed(plank(-21 + ((i * 17.3) % 43), WATER - 0.5 - ((i * 0.618) % 1) ** 2 * 6, 2 + (i % 3) * 1.4, 0.22, 1, 0.06), [0.5, 0.52, 0.42], { glow: 0.12 })), // prettier-ignore
    ...footing(ROW - 1.4, WIDE, BOX.foot),
    dyed(shifted(hewn(ball(7.6, 4.6, 1.5, 18), 3, 0.86, 0.22), -10.6, -6.8, 1.7), DYE.stone),
    dyed(shifted(ball(4.2, 0.9, 1.2, 12), -13, -2.6, 1.9), DYE.moss),
    reeds(-20.6, -4, 15, -0.6, 2),
    reeds(-18.4, -4, 11, 0.8, 1.6),
    reeds(20.4, -4, 13, 0.7, 2),
    reeds(18.2, -4, 9.4, -0.8, 1.6),
  );
  const light = lampsOf(boards, 5, (i) => [i < 3 ? -20 + i * 3.4 : 17.2 + (i - 3) * 3.4, 20.8, 1.4], 0.75);

  // ---- what moves ----

  const she = actor(shifted(body(), 0, 0), MATT),
    lower = actor(neck(LOWER, 1.7, 1.35), MATT),
    upper = actor(neck(UPPER, 1.35, 1.1), MATT),
    heads = [true, false].map((glad) => actor(head(glad), MATT)),
    cranks = actor(crank(), VARNISH),
    stalks = actor(stalk(), VARNISH, 6),
    // in two, or the tail of one would go with its head at the side of the box
    shoal = ([-1, 1] as const).map((side) => actor(half(fish(), side), VARNISH, 6)),
    drops = actor(dyed(ball(0.45, 0.6, 0.45, 8), [0.72, 0.82, 0.8], { rough: 0.3 }), VARNISH, 3),
    racks = actor(rack(3.8, 3.2), VARNISH, 24),
    wheel = actor(toothed(WHEEL, TEETH, DYE.blue, 2.2), VARNISH),
    cams = actor(cam(WAY), VARNISH),
    riders = actor(rider(SHOULDER[1] - SHAFTS - CAM - LIFT / 2 - 1.15), VARNISH);

  /** A fish, or as much of one as is not past the side of the box. */
  const swims = (x: number, y: number, z: number, lean: number, size = 1) => {
    for (const side of [-1, 1] as const)
      if (x * side < REACH && x * side > -REACH - (side < 0 ? 6.4 : 4.2))
        show(shoal[side < 0 ? 0 : 1], x, y, z, lean, size);
  };

  return ({ halt, lamps }) => {
    const { a, b, up, things, last, inStep, good, served, coming } = halt!,
      stroke = a - Math.round(a),
      out = Math.min(1 - up, lifted(WAY, a));
    along(REACH, STRIKE, b, (x) => show(racks, x, ROW), TOOTH);
    show(wheel, BLUE, SHAFTS, 4.2, drives(BLUE - STRIKE, b));

    // ---- the spring's half, up to her shoulder ----

    show(cams, RED, SHAFTS, 4.4, -stroke * TAU);
    show(riders, RED, SHAFTS + CAM + LIFT * out + 1.15, 1.4);
    const thrown = Math.asin(((out - 0.5) * LIFT) / ARM);
    show(cranks, SHOULDER[0], SHOULDER[1], 6.6, -thrown);

    // ---- she herself ----

    // her neck goes round with the crank, and the rest of it as far again and further
    const most = Math.asin(LIFT / 2 / ARM),
      k = 0.5 + thrown / (2 * most),
      [p, q, r] = UP.map((from, i) => from + (DOWN[i] - from) * k),
      z = BACK + (FRONT - BACK) * k,
      elbow: Vec2 = [SHOULDER[0] + LOWER * Math.cos(p), SHOULDER[1] + LOWER * Math.sin(p)],
      [hx, hy]: Vec2 = [elbow[0] + UPPER * Math.cos(q), elbow[1] + UPPER * Math.sin(q)],
      tip = (far: number): Vec3 => [hx + far * Math.cos(r), hy + far * Math.sin(r), z];
    show(she, SHOULDER[0], SHOULDER[1], BACK - 0.4);
    show(lower, SHOULDER[0], SHOULDER[1], BACK, p);
    show(upper, elbow[0], elbow[1], BACK + 0.3, q);
    const glad = inStep || good || !last.marks;
    show(heads[glad ? 0 : 1], hx, hy, z, r);

    // ---- the fish, and the one that she has ----

    let holds = coming < 1 ? 1 - rise(0.75, 0.98, coming) : 0;
    for (const { live, past, who } of things) {
      if (!live) continue;
      const x = STRIKE + past * PITCH;
      if (Math.abs(x) < REACH + 1.4) show(stalks, x, 0);
      if (who === served && stroke > 0) holds = 1;
      else if (who < 0 || who === served) swims(x, FISH + 0.25 * Math.sin(a * TAU + past), FRONT + 0.4, 0.05 * Math.sin(a * TAU * 2 + past * 2)); // prettier-ignore
    }
    if (holds) {
      const [x, y] = tip(BEAK - 0.6 - 5 * (1 - holds));
      swims(x, y, z + 0.6, r + Math.PI / 2 + 0.2 * Math.sin(a * TAU * 5), holds);
    } else if (!glad && stroke > 0.06) {
      const [x, y] = tip(BEAK + 1.4);
      for (let i = 0; i < 3; i++) {
        const t = (stroke - 0.06) * 3.4 - i * 0.4;
        if (t > 0 && t < 1) show(drops, x, y - (y - WATER) * t * t, z, 0, 1 - 0.4 * t);
      }
    }
    light(lamps);
  };
}
