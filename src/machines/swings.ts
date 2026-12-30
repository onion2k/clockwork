/**
 * Three on swings, who take each other's hands. Under the ring a crank for each
 * takes a slotted plate from side to side, and that rocks a pole on a pin in the
 * floor, whose other end pushes a swing: the spring's in the middle, which goes
 * all the way from one to the other, and the blue one and the yellow, which come
 * in to meet it at its two ends.
 *
 * Where two hands meet there is a star. One that comes in when nobody is there
 * has a star that is broken, and drops it.
 */
import type { Vec2 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { ENDS, SHINES, type Swings } from '../acts/swings';
import { off } from '../acts/act';
import { ball, blocked, darker, DYE, dyed, faded, limb, MATT, metalled, mixed, rise, shifted, VARNISH, carved, type Dye } from '../carve'; // prettier-ignore
import type { Finish } from '../finishes';
import type { BillOf, Level, TrioPlan } from '../level';
import type { Colour } from '../pool';
import { cut, disc } from '../sheet';
import { TRIO_BOX } from '../trio';
import { plank, spun, trimmed } from './bakery';
import { boardsOf, type Make, type Put, type Write } from './boards';
import type { Folk } from './folk';
import { footing, hub, lampsOf } from './shafts';
import { player } from './troupe';

const TAU = Math.PI * 2,
  WIDE = TRIO_BOX.w + 1;

// ---- where things are, by the rig's own measure and from the middle of the box ----

/** Where each hangs, the spring's first, and how far to each side of that it goes. */
const AT = [0, -17.6, 17.6] as const,
  GOES = [6.4, 3, 3] as const,
  /** Which side of that it is on as its beat begins: the spring's is at our left, and each of the others is as far in as it comes. */
  FROM = [-1, 1, -1] as const;
/** What they hang from, and how long the ropes are, how far apart, and how far under the seat somebody's feet are. */
const TOP = 19.4,
  ROPE = 22.4,
  APART = 4.1,
  UNDER = 1.6;
/** How large they are, how far off the back of the well, and how long their arms. */
const GROWN = 1.22,
  Z = 4,
  ARM = 5.2;
/** The floor, the pins in it that the poles rock on, and the shafts; and how high the pole is held to its swing. */
const FLOOR = -9.4,
  PIN = FLOOR - 0.9,
  SHAFT = -16.6,
  HELD = 1.6;
/** How far a crank's pin is from its middle, for its swing to go as far as it does. */
const THROW = GOES.map((far) => (far * (PIN - SHAFT)) / (HELD - PIN));
/** Where two hands meet, at our left and our right, over the floor. */
const MEET: readonly Vec2[] = [
  [-(GOES[0] + (-AT[1] - GOES[1])) / 2, 3.6],
  [(GOES[0] + (AT[2] - GOES[2])) / 2, 3.6],
];

const HUES: readonly Dye[] = [DYE.red, DYE.blue, DYE.yellow];
const GOLD: Colour = [1, 0.72, 0.16],
  ASH: Colour = [0.2, 0.19, 0.2];

/** A star; and half of one that has been broken, with the crack down its side. */
function star(broken: boolean): Mesh {
  const line: Vec2[] = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? 1 : 2.3,
      a = Math.PI / 2 - (i / 10) * TAU;
    return [r * Math.cos(a), r * Math.sin(a)];
  });
  const of: Vec2[] = broken ? [...line.slice(0, 6), [0.5, -0.4], [-0.35, 0.3], [0.4, 1.1]] : line;
  return dyed(carved(of, 0, 0.8, { edge: 0.25, swell: 0.3, steps: 2 }), [0.5, 0.5, 0.5], { glow: broken ? 0 : 0.7 });
}

/** The crank on a shaft: a round plate with a pin at its edge, which is on the x axis. */
const crank = (throws: number, dye: Dye): Mesh =>
  mergeMeshes([
    dyed(shifted(disc(throws + 1.5, 0, 1.2, 30), 0, 0), darker(dye, 0.75)),
    dyed(shifted(spun(2, 30, [throws + 1.1, 1.2, throws + 1.5, 1.45, throws + 1.5, 0]), 0, 0), dye),
    shifted(hub(1.2, 0), 0, 0, 1.2),
    metalled(shifted(spun(2, 14, [0.85, 0, 0.85, 2.2, 0.6, 2.5, 0, 2.5]), throws, 0, 1.2), DYE.steel, 0.6),
  ]);
/** The plate that the pin is in the slot of, which it takes from side to side and not up and down. */
const yoke = (throws: number, dye: Dye): Mesh => {
  const tall = 2 * throws + 3;
  return mergeMeshes([
    ...[-1, 1].map((s) => dyed(shifted(blocked(0.85, tall, 0, 0.9, 0.2), s * 1.4, 0), dye)),
    ...[-1, 1].map((s) => dyed(shifted(blocked(3.6, 1, 0, 0.9, 0.2), 0, (s * tall) / 2), dye)),
  ]);
};
/** The pole, on nought where it rocks: so far down to the plate, and so far up to the seat. */
const pole = (dye: Dye): Mesh =>
  mergeMeshes([
    dyed(limb([[0, SHAFT - PIN - 1.4, 0], [0, 0, 0], [0, HELD - PIN + 1.6, 0]], [0.62, 0.95, 0.6], 12), dye), // prettier-ignore
    metalled(shifted(spun(2, 16, [1.5, -0.6, 1.5, 0.6, 1.1, 0.9, 0, 0.9]), 0, 0), DYE.brass),
  ]);
/** A swing, hung from nought. */
const swing = (dye: Dye): Mesh =>
  mergeMeshes([
    ...[-1, 1].map((s) => dyed(limb([[s * APART, 0, 0], [s * APART, -ROPE, 0]], 0.24, 6), [0.72, 0.58, 0.36])), // prettier-ignore
    dyed(shifted(blocked(2 * APART + 1.8, 0.95, -1.1, 2.4, 0.3), 0, -ROPE), dye),
  ]);

/** A pointed hat with a bobble on it; or a woollen one. */
const hat = (bill: BillOf<'swings'>, dye: Dye): Mesh =>
  bill === 'circus'
    ? mergeMeshes([
        dyed(shifted(spun(1, 18, [1.75, 0, 1.8, 0.35, 1.1, 1.9, 0.15, 3.9, 0, 3.9]), 0, 2.2, 0.4), dye),
        dyed(shifted(ball(0.75, undefined, undefined, 10), 0, 6.2, 0.4), DYE.ivory),
        ...[0, 1].map((i) => dyed(shifted(ball(0.36, undefined, 0.3, 8), 0, 3 + i * 1.2, 1.9 - i * 0.55), DYE.ivory)),
      ])
    : mergeMeshes([
        dyed(shifted(ball(2.5, 1.9, 2.1, 18), 0, 2, 0.1), dye),
        dyed(shifted(ball(0.8, undefined, undefined, 10), 0, 4.2, 0.1), DYE.ivory),
      ]);
/** A frill round the neck, as a clown's; or a scarf with an end that hangs. */
const collar = (bill: BillOf<'swings'>, dye: Dye): Mesh =>
  bill === 'circus'
    ? dyed(
        mergeMeshes(
          Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * TAU;
            return shifted(ball(0.75, 0.5, 0.75, 8), 2 * Math.cos(a), 4.9, 1.7 * Math.sin(a));
          }),
        ),
        DYE.ivory,
      )
    : mergeMeshes([
        dyed(shifted(ball(2.1, 0.6, 1.9, 16), 0, 4.8, 0.2), mixed(dye, DYE.ivory, 0.5)),
        dyed(shifted(blocked(0.95, 2.4, 1.7, 0.4, 0.15), 0.9, 3.5), mixed(dye, DYE.ivory, 0.5)),
      ]);

/** Who is on the swings in each, the spring's first. */
const WHO: Readonly<Record<BillOf<'swings'>, readonly [Folk, Folk, Folk]>> = {
  circus: ['cat', 'bear', 'rabbit'],
  orchard: ['mouse', 'panda', 'pig'],
};

/** A big top from the inside: its stripes, which come down from the middle of it, a string of flags, and the edge of the ring. */
function tent(): Mesh[] {
  const stripes = 12,
    [high, low] = [24.6, FLOOR - 1],
    at = (i: number, y: number) => (i - stripes / 2) * lerp(4.4, 1.5, (y - low) / (high - low));
  return [
    dyed(plank(0, 7, WIDE, 34, 0, 0.1), [0.05, 0.02, 0.05]),
    ...Array.from({ length: stripes }, (_, i) =>
      trimmed(
        faded(
          cut([[at(i, low), low], [at(i + 1, low), low], [at(i + 1, high), high], [at(i, high), high]], 0.2, 0.3, 0.05), // prettier-ignore
          1,
          low,
          high,
          i % 2 ? [0.5, 0.4, 0.25] : [0.16, 0.045, 0.13],
          i % 2 ? [0.2, 0.14, 0.09] : [0.06, 0.015, 0.06],
        ),
        0.2,
      ),
    ),
    // the bar that all three hang from
    metalled(limb([[-26, TOP, 3.6], [26, TOP, 3.6]], 0.55, 10), DYE.brass, 0.7), // prettier-ignore
    ...Array.from({ length: 11 }, (_, i) => {
      const x = (i - 5) * 4.7;
      return dyed(shifted(cut([[-1.9, 1.7], [1.9, 1.7], [0, -1.9]], 0, 0.3, 0.08), x, 20.4, 5.2), [DYE.cream, [0.1, 0.3, 0.2], [0.35, 0.12, 0.3]][i % 3] as Dye); // prettier-ignore
    }),
    // the ring, in boxes with a star on each
    ...Array.from({ length: 9 }, (_, i) => dyed(shifted(blocked(5.7, 3, 7.4, 2.2, 0.35), (i - 4) * 5.88, FLOOR - 0.6), i % 2 ? [0.24, 0.07, 0.2] : DYE.cream)), // prettier-ignore
  ];
}
/** An orchard as the sun goes down, under the boughs of a tree that all three hang from. */
function orchard(): Mesh[] {
  const leaf = (x: number, y: number, r: number, z: number, by: number) =>
    dyed(shifted(ball(r, r * 0.8, 1.6, 12), x, y, z), darker([0.2, 0.34, 0.07], by));
  const hill = (x: number, w: number, h: number, z: number, dye: Dye) => trimmed(faded(shifted(ball(w, h, 0.2, 26), x, FLOOR - 1, z), 1, FLOOR, FLOOR + h, darker(dye, 0.55), dye), 0.2); // prettier-ignore
  return [
    faded(plank(0, 7, WIDE, 34, 0, 0.1), 1, -6, 16, [0.98, 0.6, 0.28], [0.3, 0.34, 0.5]),
    dyed(shifted(ball(3.4, 3.4, 0.2, 26), -10.5, 3.4, 0.2), [1, 0.86, 0.5], {
      glow: 0.7,
    }),
    hill(-15, 20, 10, 0.4, [0.3, 0.34, 0.12]),
    hill(17, 22, 8.5, 0.6, [0.24, 0.32, 0.1]),
    // the tree, and its boughs
    dyed(limb([[0.6, FLOOR + 2.4, 2.5], [0.2, 1, 1.5], [0.4, 9, 1.4], [-0.4, 19, 2]], [3.6, 2, 1.8, 1.9], 12), [0.13, 0.075, 0.04]), // prettier-ignore
    dyed(limb([[-26, TOP + 1, 3.6], [-14, TOP + 0.4, 3.6], [0, TOP + 0.2, 3.6], [13, TOP + 0.5, 3.6], [26, TOP + 0.8, 3.6]], [0.7, 1, 1.5, 1, 0.7], 10), [0.2, 0.115, 0.06]), // prettier-ignore
    ...Array.from({ length: 26 }, (_, i) => {
      const u = (i * 0.618) % 1,
        r = 2.6 + 1.2 * ((i * 0.37) % 1);
      return leaf((u - 0.5) * (WIDE - 2 * r), 21.6 + 1.6 * ((i * 0.755) % 1) - (i % 4 === 0 ? 1.8 : 0), r, 1.2 + (i % 5) * 1.1, 0.7 + 0.5 * ((i * 0.29) % 1)); // prettier-ignore
    }),
    ...[-16.6, -7.8, 8.6, 17.4].map((x, i) => dyed(shifted(ball(1.05, 1, 1, 12), x, 17.6 + (i % 2), 6), [0.62, 0.66, 0.1])), // prettier-ignore
    dyed(shifted(blocked(WIDE - 1, 2.6, 6.8, 2.6, 0.7), 0, FLOOR - 0.6), [0.17, 0.27, 0.06]),
    ...Array.from({ length: 24 }, (_, i) => dyed(limb([[(i - 11.5) * 2.1, FLOOR, 9], [(i - 11.5) * 2.1 + (i % 3) * 0.4 - 0.4, FLOOR + 1.5 + (i % 2) * 0.5, 9]], [0.4, 0.08], 5), [0.24, 0.36, 0.09])), // prettier-ignore
  ];
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function drawSwings(level: Level, plan: TrioPlan, put: Put, pool: Make): Write {
  const boards = boardsOf(level, plan, put, pool),
    { set, actor, show, shine } = boards,
    bill = plan.bill as BillOf<'swings'>;

  // ---- what stands still ----

  set(MATT, ...(bill === 'circus' ? tent() : orchard()), ...footing(FLOOR - 1.4, WIDE, TRIO_BOX.foot).map((mesh) => shifted(mesh, 0, 0, 0.4))); // prettier-ignore
  const light = lampsOf(boards, 6, (i) => (bill === 'circus' ? [(i - 2.5) * 8.6, FLOOR - 0.6, 9.7] : [(i - 2.5) * 8.4, 18.4 + (i % 2) * 0.9, 7.4]), 0.85); // prettier-ignore

  // ---- what moves ----

  const cranks = THROW.map((far, i) => actor(crank(far, HUES[i]), VARNISH)),
    yokes = THROW.map((far, i) => actor(yoke(far, HUES[i]), VARNISH)),
    poles = HUES.map((dye) => actor(pole(dye), VARNISH)),
    seats = HUES.map((dye) => actor(swing(darker(dye, 0.8)), VARNISH)),
    /** Which way round each goes as it goes on. */
    ways = [1, Math.sign(level.dials[0].want.n), Math.sign(level.dials[1].want.n)];
  const players = WHO[bill].map((who, i) => player(boards, who, { z: Z, grown: GROWN, long: ARM, on: hat(bill, HUES[i]), over: collar(bill, HUES[i]), coat: darker(HUES[i], 0.8), moods: ['glad', 'sorry', 'startled'] })); // prettier-ignore
  const plain: Finish = { ...MATT, albedo: [0.5, 0.5, 0.5] },
    whole = actor(star(false), plain, 8, true),
    half = actor(star(true), plain, 16, true);

  return ({ trio, lamps }) => {
    const { a, b, act, made } = trio!,
      { look, missed, stars, since } = act as Swings;
    for (let i = 0; i < 3; i++) {
      const beats = i ? b[i - 1] : a,
        far = FROM[i] * GOES[i] * Math.cos(beats * TAU),
        lean = Math.asin(far / ROPE),
        long = ROPE + UNDER * GROWN,
        x = AT[i] + long * Math.sin(lean),
        y = TOP - long * Math.cos(lean),
        pin = (-far * (PIN - SHAFT)) / (HELD - PIN),
        turn = (FROM[i] < 0 ? 0 : Math.PI) - ways[i] * beats * TAU;
      show(cranks[i], AT[i], SHAFT, 2, turn);
      show(yokes[i], AT[i] + pin, SHAFT, 4.4);
      show(poles[i], AT[i], PIN, 1.9, -Math.atan2(far, HELD - PIN));
      show(seats[i], AT[i], TOP, Z - 0.2, lean);

      const { stands, hand } = players[i],
        startled = !i && Math.min(...missed) < 0.8,
        wrong = i ? made[i - 1] < 0 && since[i - 1] < 1.6 : false;
      stands(x, y, startled ? 2 : wrong ? 1 : 0, i ? (i === 1 ? 0.35 : -0.35) : look * 0.5 + 0.35 * Math.sin(lean) * 3, 0, lean); // prettier-ignore
      for (const s of [-1, 1] as const) {
        // the hand that is toward another is put out as it comes to them, and the rest are on the ropes
        const side = i ? i - 1 : s < 0 ? 0 : 1,
          put = i && s !== (i === 1 ? 1 : -1) ? 0 : 1 - rise(0.07, 0.24, off(i ? beats : a - ENDS[side])),
          u = s * APART,
          v = 6.4 * GROWN,
          hx = Math.cos(lean) * u - Math.sin(lean) * v,
          hy = Math.sin(lean) * u + Math.cos(lean) * v;
        hand(s, lerp(hx, MEET[side][0] - x, put), lerp(hy, MEET[side][1] - y, put));
      }
    }
    for (const { of, age, fine } of stars) {
      if (of < 0) continue;
      const t = age / SHINES,
        [x, y] = MEET[of];
      if (fine) shine(whole, x, y + 1.2 + 4 * t, 9, 1.35 * rise(0, 0.14, t) * (1 - rise(0.7, 1, t)), GOLD, 1);
      else {
        const fall = t * t;
        for (const s of [-1, 1]) boards.shine(half, x + s * (0.5 + 1.3 * t), lerp(y + 1, FLOOR + 1.6, fall), 9 + 0.1 * s, (1 - rise(0.85, 1, t)) * (s < 0 ? 1.5 : 1.25), ASH, 1); // prettier-ignore
      }
    }
    light(lamps);
  };
}
