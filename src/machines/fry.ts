/**
 * A cook with a row of pans. The spring's wheel takes the belt that they stand on
 * by, a pan to a beat. The blue cam lifts a rod whose end knocks a pan up by its
 * handle, and the cake in it is turned over in the air. The yellow one lifts a
 * rod behind the row, which tips a pot over it.
 *
 * Knocked too soon or too late, a cake is caught by its edge and comes down on
 * the cook. Tipped too soon or too late, the pot lets down on the belt between
 * two pans.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { off } from '../acts/act';
import { FLIES, HEAP, KNOCKS, POURS, type Fry } from '../acts/fry';
import { ball, blocked, carved, darker, DYE, dyed, faded, limb, MATT, metalled, mixed, rise, shifted, tipped, VARNISH, type Dye } from '../carve'; // prettier-ignore
import type { BillOf, Level, TrioPlan } from '../level';
import { cut } from '../sheet';
import { TRIO_BOX } from '../trio';
import { IRON, plank, spun, trimmed } from './bakery';
import { boardsOf, type Make, type Put, type Write } from './boards';
import type { Folk } from './folk';
import { along, drives, footing, hub, lampsOf, PITCH, rack, rider, TEETH, TOOTH, toothed, WHEEL } from './shafts';
import { player } from './troupe';

const TAU = Math.PI * 2,
  WIDE = TRIO_BOX.w + 1;

// ---- where things are, by the rig's own measure and from the middle of the box ----

/** The three shafts, by the level's own axles: the wheel that takes the belt by, the cam under where a pan is knocked, and the one that tips the pot. */
const SHAFT = -17,
  KNOCK = KNOCKS * PITCH,
  TIP = 19;
/** How large the two cams are where they lift nothing, and how far they lift. */
const LOW = 2.4,
  THROW = 3.2,
  ROLLER = 1.15;
/** The middle of the belt's teeth, and its top. */
const ROW = SHAFT + WHEEL,
  BELT = ROW + TOOTH / 2.9 + 1.1;
/** The middle of a pan, which leans out so that what is in it is seen; how large it is; and as far out as a cake in it is. */
const PAN = -3.9,
  PANZ = 6.2,
  LEAN = 0.96,
  PANR = 4.2;
/** The pot: what it turns on, and how far off that the rod has hold of it. */
const POT: Vec2 = [15.8, 7.4],
  ARM = TIP - POT[0];
/** The cook: where their feet are, how large they are, and where a cake comes down on them. */
const FEET = -7,
  GROWN = 1.5,
  Z = 2.25,
  CROWN: Vec2 = [0.1, 9.4];
/** The wall's top, where the hood begins. */
const HOOD = 17;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** How far up the rod that knocks is, so far through a beat, and the one that tips. */
export const knocked = (beats: number): number => 1 - rise(0.02, 0.2, off(beats));
export const tippedBy = (beats: number): number => 1 - rise(0.1, 0.34, off(beats));

/** A cam that lifts so many times to a turn. */
function cam(lifts: number, dye: Dye, by: (beats: number) => number): Mesh {
  const n = 40 * lifts;
  return mergeMeshes([
    dyed(
      carved(
        Array.from({ length: n }, (_, i): Vec2 => {
          const r = LOW + THROW * by((i / n) * lifts),
            a = Math.PI / 2 - (i / n) * TAU;
          return [r * Math.cos(a), r * Math.sin(a)];
        }),
        0,
        1.7,
        { edge: 0.4, swell: 0.2, steps: 2 },
      ),
      dye,
    ),
    shifted(hub(1.3, 0), 0, 0, 1.8),
  ]);
}

/** What is made in each kitchen: the two sides of a cake, before it is turned and after, and what goes on it. */
type Kitchen = BillOf<'fry'>;
const MADE: Readonly<Record<Kitchen, { raw: Dye; done: Dye; tall: number; who: Folk }>> = {
  pancakes: {
    raw: [0.96, 0.84, 0.56],
    done: [0.72, 0.33, 0.07],
    tall: 0.9,
    who: 'pig',
  },
  burgers: {
    raw: [0.8, 0.26, 0.22],
    done: [0.2, 0.075, 0.03],
    tall: 1.3,
    who: 'dog',
  },
};

/** A pan, lying flat about the middle of what is in it, with its handle towards us and hanging, so that it is seen and is no nearer than the pan. */
const pan = (): Mesh =>
  mergeMeshes([
    dyed(spun(1, 30, [0, -0.75, PANR - 0.7, -0.75, PANR, 0.45, PANR - 0.25, 0.5, PANR - 0.95, -0.45, 0, -0.45]), IRON, { rough: 0.7 }), // prettier-ignore
    dyed(limb([[0, 0, PANR - 0.4], [0, -0.7, PANR + 0.5]], 0.42, 8), IRON), // prettier-ignore
    dyed(limb([[0, -0.6, PANR + 0.4], [0, -2.4, PANR + 1.7]], [0.6, 0.72], 10), DYE.red), // prettier-ignore
  ]);
/** A cake, whose two sides are not the same: the one that is up is done or is not. */
const cake = ({ raw, done, tall }: { raw: Dye; done: Dye; tall: number }): Mesh => {
  const r = 3.1,
    h = tall / 2,
    side = (s: 1 | -1, dye: Dye) =>
      dyed(spun(1, 26, s > 0 ? [r, 0, r - 0.15, h * 0.7, r - 0.6, h, 0, h] : [0, -h, r - 0.6, -h, r - 0.15, -h * 0.7, r, 0]), dye); // prettier-ignore
  return mergeMeshes([
    side(1, raw),
    side(-1, done),
    // it is darker toward the middle of the side that is done, and has bubbles on the one that is not
    dyed(spun(1, 22, [0, -h - 0.04, r - 1.1, -h - 0.04, r - 1, -h + 0.05]), darker(done, 0.72)),
    ...Array.from({ length: 5 }, (_, i) => dyed(shifted(ball(0.28, 0.08, 0.28, 7), 1.7 * Math.cos(i * 1.3), h, 1.7 * Math.sin(i * 1.3)), darker(raw, 0.72))), // prettier-ignore
  ]);
};
/** What is on a cake, or in a pan with none: honey and a pat of butter, or mustard to and fro. */
const topping = (of: Kitchen): Mesh =>
  of === 'pancakes'
    ? mergeMeshes([
        dyed(shifted(ball(2.1, 0.32, 1.9, 20), 0, 0.1), DYE.yellow, { rough: 0.3 }),
        ...[0.3, 1.5, 2.4, 3.9, 5.2].map((a) => dyed(limb([[1.6 * Math.cos(a), 0.2, 1.5 * Math.sin(a)], [2.9 * Math.cos(a), 0.1, 2.8 * Math.sin(a)], [3.25 * Math.cos(a), -0.5, 3.15 * Math.sin(a)]], [0.5, 0.42, 0.36], 7), DYE.yellow, { rough: 0.3 })), // prettier-ignore
        dyed(shifted(tipped(blocked(1.5, 1.5, 0, 0.7, 0.2), 0, -Math.PI / 2), 0.1, 0.35, 0.1), DYE.ivory),
      ])
    : dyed(limb([[-2.3, 0.2, -1.3], [-1.2, 0.2, 1.6], [-0.4, 0.2, -1.8], [0.6, 0.2, 1.8], [1.3, 0.2, -1.5], [2.3, 0.2, 1.1]], 0.5, 8), DYE.yellow, { rough: 0.4 }); // prettier-ignore
/** What has been let down on the belt, and runs down the front of it. */
const spilt = (): Mesh =>
  dyed(
    mergeMeshes([
      shifted(ball(2.5, 0.7, 2, 18), 0, 0.2),
      ...([[-1.6, 1.4], [-0.5, 2.7], [0.6, 1.9], [1.6, 2.5]] as const).flatMap(([x, long]) => [limb([[x, 0.1, 1.2], [x, -0.2, 2.1], [x, -long, 2.2]], [0.5, 0.5, 0.42], 8), shifted(ball(0.55, 0.62, 0.5, 9), x, -long, 2.2)]), // prettier-ignore
    ]),
    DYE.yellow,
    { rough: 0.35 },
  );
/** A cake that has come down on somebody, and hangs over their brow. */
const flopped = ({ raw, done }: { raw: Dye; done: Dye }): Mesh => {
  // it is thickest at its edge, which hangs lower in some places than in others
  const over = shifted(ball(4.3, 2.3, 4, 30), 0, 0);
  for (let i = 0; i < over.positions.length; i += 3) {
    const [x, y, z] = [over.positions[i], over.positions[i + 1], over.positions[i + 2]],
      a = Math.atan2(z, x);
    if (y < 0) over.positions[i + 1] = y * 0.35 - (0.5 + 0.45 * Math.sin(a * 5 + 1)) * (Math.hypot(x, z) / 4.3);
  }
  return mergeMeshes([dyed(over, mixed(raw, done, 0.55)), dyed(shifted(ball(2.9, 0.9, 2.6, 20), 0, 1.62), done)]);
};

/** The pot on what it turns on, with its lip to our left, and the arm that the rod has hold of; or a bottle with a long nose. */
function pot(of: Kitchen): Mesh {
  const arm = [
    dyed(limb([[0, 0, -2.6], [ARM, 0, -2.6]], [0.6, 0.5], 8), DYE.yellow), // prettier-ignore
    metalled(shifted(spun(2, 14, [0.9, -3.2, 0.9, -1, 0, -1]), 0, 0), DYE.brass),
  ];
  if (of === 'burgers')
    return mergeMeshes([
      ...arm,
      ...[
        dyed(spun(1, 20, [0, -3.4, 2.3, -3.4, 2.5, -3, 2.5, 1.6, 1.9, 2.6, 0, 2.6]), DYE.yellow),
        dyed(spun(1, 16, [2, 2.4, 1.9, 3.2, 1.1, 3.5, 0.35, 5.6, 0, 5.6]), DYE.red.map((v) => v * 0) as unknown as Dye),
        dyed(shifted(blocked(2.8, 2.6, 1.9, 0.9, 0.3), 0, -0.8), DYE.cream),
      ].map((mesh) => shifted(tipped(mesh, 2, 0.55), -0.9, 0.3)),
    ]);
  return mergeMeshes([
    ...arm,
    dyed(spun(1, 28, [0, -3, 1.9, -3, 3, -1.9, 3.3, 0, 2.7, 1.8, 2.1, 2.4, 2.4, 3, 2.1, 3.1, 1.8, 2.4, 0, 2.2]), DYE.yellow), // prettier-ignore
    // a lip to pour by, and a bee on the front of it
    dyed(limb([[-1.7, 2.3, 0], [-2.9, 3.2, 0]], [0.8, 0.55], 10), DYE.yellow), // prettier-ignore
    dyed(shifted(ball(1.15, 0.8, 0.5, 14), 0, -0.2, 3), DYE.ink),
    ...[-0.35, 0.35].map((x) => dyed(shifted(ball(0.2, 0.76, 0.5, 8), x, -0.2, 3.1), DYE.yellow)),
    ...[-0.4, 0.4].map((x) => dyed(shifted(tipped(ball(0.4, 0.75, 0.2, 8), 2, -x), x, 0.8, 3), DYE.ivory)),
  ]);
}
/** Where the lip of it is, on what it turns on, when it stands. */
const LIPS: Readonly<Record<Kitchen, Vec2>> = {
  pancakes: [-3.1, 3.1],
  burgers: [-3.9, 5],
};

/** A cook's hat, and the front of their apron. */
const toque = (): Mesh =>
  dyed(
    mergeMeshes([
      shifted(spun(1, 20, [2.1, 0, 2.15, 1.5, 0, 1.5]), 0, 1.7, 0.2),
      ...[0, 1, 2, 3, 4].map((i) =>
        shifted(ball(1.35, 1.2, 1.2, 10), 1.35 * Math.cos((i / 5) * TAU), 3.8, 0.2 + 1.1 * Math.sin((i / 5) * TAU)),
      ),
      shifted(ball(1.8, 1.2, 1.6, 12), 0, 4.3, 0.2),
    ]),
    DYE.ivory,
  );

/** A kitchen in the morning, with the sun at its window. */
function kitchen(): Mesh[] {
  const check = (x: number, w: number) =>
    Array.from({ length: 3 }, (_, i) => dyed(plank(x + (i - 1) * (w / 3), 9.4, w / 3 - 0.15, 11, 1.3, 0.25), i % 2 ? DYE.cream : [0.55, 0.2, 0.16])); // prettier-ignore
  return [
    faded(plank(0, 6, WIDE, 34, 0, 0.1), 1, -8, 16, [0.16, 0.24, 0.2], [0.34, 0.44, 0.35]),
    // the window
    dyed(shifted(blocked(13, 13.4, 0.3, 0.7, 0.3), -16, 9), DYE.ivory),
    faded(plank(-16, 9, 10.8, 11.2, 0.95, 0.15), 1, 3, 15, [0.98, 0.84, 0.5], [0.4, 0.66, 0.84]),
    dyed(shifted(ball(1.9, 1.9, 0.15, 20), -17.6, 8.2, 1.1), [1, 0.8, 0.35], {
      glow: 0.8,
    }),
    dyed(plank(-16, 9, 0.6, 11.4, 1.1, 0.4), DYE.ivory),
    dyed(plank(-16, 8.6, 11, 0.6, 1.1, 0.4), DYE.ivory),
    ...check(-21.4, 2.6),
    ...check(-10.6, 2.6),
    // tiles, and a shelf with plates on it
    ...Array.from({ length: 9 }, (_, i) => dyed(plank((i - 4) * 5.9, -2.6, 5.6, 5.2, 0.2, 0.25), i % 2 ? [0.5, 0.52, 0.42] : [0.42, 0.46, 0.38])), // prettier-ignore
    dyed(shifted(blocked(9.6, 0.7, 0.3, 2.4, 0.2), 9.6, 9.6), DYE.pine),
    ...[7, 10.6].map((x) => dyed(shifted(tipped(spun(2, 22, [1.6, 0, 1.85, 0.35, 1.8, 0.5, 1.1, 0.2, 0, 0.2]), 0, -0.1), x, 11.7, 1.1), [0.5, 0.62, 0.62])), // prettier-ignore
  ];
}
/** A stall on a beach as the sun goes down. */
function beach(): Mesh[] {
  return [
    faded(plank(0, 9, WIDE, 28, 0, 0.1), 1, 2, 18, [0.98, 0.55, 0.26], [0.3, 0.2, 0.42]),
    dyed(shifted(ball(4.2, 4.2, 0.15, 28), -13.6, 3.4, 0.15), [1, 0.78, 0.36], {
      glow: 0.9,
    }),
    faded(plank(0, -1.2, WIDE, 7.4, 0.3, 0.1), 1, -5, 2.4, [0.05, 0.22, 0.3], [0.2, 0.36, 0.42]),
    ...[-3.4, -1.4, 0.8].map((y, i) => dyed(plank(-13.6 + (i - 1) * 0.7, y, 7 - 1.6 * i, 0.35, 0.45, 0.1), [0.98, 0.66, 0.34], { glow: 0.3 })), // prettier-ignore
    dyed(shifted(ball(26, 3.4, 0.3, 28), 0, -7, 0.5), [0.62, 0.42, 0.2]),
    // a palm, on the side that nothing is thrown from
    dyed(limb([[9.4, -5, 0.9], [8.2, 2, 0.9], [8.8, 9.4, 0.9]], [0.75, 0.6, 0.5], 10), [0.16, 0.085, 0.05]), // prettier-ignore
    ...Array.from({ length: 7 }, (_, i) => {
      const a = -0.35 + (i / 6) * (Math.PI + 0.7),
        [c, s] = [Math.cos(a), Math.sin(a)];
      return dyed(limb([[8.8, 9.4, 1], [8.8 + 2.9 * c, 10.4 + 2.1 * s, 1], [8.8 + 5.4 * c, 8.6 + 2.2 * s, 1]] as Vec3[], [0.3, 0.75, 0.12], 6), [0.06, 0.17, 0.1]); // prettier-ignore
    }),
  ];
}
/** What the lamps are on: a copper hood over the pans, or the front of the stall's roof. */
function above(of: Kitchen): Mesh[] {
  if (of === 'pancakes')
    return [
      metalled(shifted(carved([[-26.4, 0], [26.4, 0], [26.4, 2.2], [22, 8], [-22, 8], [-26.4, 2.2]], 5, 3, { edge: 0.4, swell: 0.3, steps: 2 }), 0, HOOD), [0.72, 0.3, 0.13], 0.8), // prettier-ignore
      metalled(shifted(blocked(52.8, 0.9, 5.4, 3.2, 0.3), 0, HOOD + 0.5), DYE.brass, 0.8),
    ];
  const stripes = 11,
    w = WIDE / stripes;
  return Array.from({ length: stripes }, (_, i) => {
    const edge: Vec2[] = Array.from({ length: 9 }, (_, j) => {
      const a = Math.PI + (j / 8) * Math.PI;
      return [(w / 2) * Math.cos(a), HOOD + 0.6 + (w / 2) * 0.7 * Math.sin(a)];
    });
    return trimmed(shifted(dyed(cut([...edge, [w / 2, 24.4], [-w / 2, 24.4]], 6.4, 0.9, 0.12), i % 2 ? [0.08, 0.3, 0.28] : DYE.cream), (i - 5) * w, 0)); // prettier-ignore
  });
}

export function drawFry(level: Level, plan: TrioPlan, put: Put, pool: Make): Write {
  const boards = boardsOf(level, plan, put, pool),
    { set, actor, show, pose, stretch } = boards,
    of = plan.bill as Kitchen,
    made = MADE[of];

  // ---- what stands still ----

  set(MATT, ...(of === 'pancakes' ? kitchen() : beach()), ...footing(BELT - 1.9, WIDE, TRIO_BOX.foot));
  set(
    VARNISH,
    ...above(of),
    // what the pot is hung from
    dyed(limb([[POT[0], POT[1], 1.6], [POT[0], HOOD + 1, 1.6]], 0.55, 8), DYE.walnut), // prettier-ignore
  );
  const light = lampsOf(boards, 6, (i) => [(i - 2.5) * 8.15, HOOD + (of === 'pancakes' ? 3.4 : 3), 8.2], 0.85);

  // ---- what moves ----

  const wheel = actor(toothed(WHEEL, TEETH, DYE.red, 1.6, 4), VARNISH),
    racks = actor(rack(2.6, 3.4, DYE.red), VARNISH, 26),
    knocker = actor(cam(plan.parts[1].beats, DYE.blue, knocked), VARNISH),
    tipper = actor(cam(plan.parts[2].beats, DYE.yellow, tippedBy), VARNISH),
    boot = actor(mergeMeshes([rider(4, DYE.blue), dyed(shifted(spun(1, 20, [0, -0.6, 1.5, -0.6, 1.9, 0, 1.7, 0.7, 0, 1.1]), 0, 4.2, 1.7), DYE.blue)]), VARNISH), // prettier-ignore
    tall = POT[1] - (SHAFT + LOW + ROLLER) - THROW / 2,
    rod = actor(rider(tall, DYE.yellow), VARNISH),
    pots = actor(pot(of), VARNISH),
    pans = actor(pan(), VARNISH, 5),
    cakes = actor(cake(made), MATT, 9),
    toppings = actor(topping(of), VARNISH, 5),
    stream = actor(
      dyed(shifted(spun(1, 12, [0, 0, 1, 0, 1, 1, 0, 1]), 0, 0), DYE.yellow, {
        rough: 0.35,
      }),
      VARNISH,
    ),
    spills = actor(spilt(), VARNISH, 4),
    flops = actor(flopped(made), MATT, HEAP),
    cook = player(boards, made.who, { z: Z, grown: GROWN, long: 5.6, on: toque(), coat: DYE.ivory, moods: ['glad', 'sorry', 'startled'] }), // prettier-ignore
    ladle = actor(mergeMeshes([dyed(limb([[0, -1.6, 0], [0, 3.2, 0]], 0.3, 8), DYE.pine), metalled(shifted(blocked(2.2, 3, -0.2, 0.4, 0.15), 0, 4.4), DYE.steel, 0.7)]), VARNISH), // prettier-ignore
    ways = [Math.sign(level.dials[0].want.n), Math.sign(level.dials[1].want.n)];
  /** What is in a pan stands so far up from the middle of it, the way that it leans. */
  const [upY, upZ] = [Math.cos(LEAN), Math.sin(LEAN)];
  const [lipX, lipY] = LIPS[of];

  return ({ trio, lamps }) => {
    const { a, b, act } = trio!,
      fry = act as Fry,
      { heap, sat, look, since } = fry;

    // ---- the belt, and what works it ----

    show(wheel, 0, SHAFT, 0.8, drives(0, a));
    along(TRIO_BOX.w / 2 - 0.2, 0, a, (x) => show(racks, x, ROW), TOOTH);

    // ---- what knocks a pan up, and what tips the pot ----

    const up = THROW * knocked(b[0]),
      over = THROW * tippedBy(b[1]);
    show(knocker, KNOCK, SHAFT, 5, (-ways[0] * b[0] * TAU) / plan.parts[1].beats);
    show(boot, KNOCK, SHAFT + LOW + ROLLER + up, 5);
    show(tipper, TIP, SHAFT, 1.4, (-ways[1] * b[1] * TAU) / plan.parts[2].beats);
    show(rod, TIP, SHAFT + LOW + ROLLER + over, 1.4);
    const tip = Math.atan2(over - THROW / 2, ARM) + 0.35;
    show(pots, ...POT, 5, tip);
    const pouring = 1 - rise(0.05, 0.13, off(b[1])),
      [cos, sin] = [Math.cos(tip), Math.sin(tip)],
      from: number = POT[1] + sin * lipX + cos * lipY;

    // ---- the pans, and what is in them ----

    const jolt = rise(0, 0.05, fry.knocked) * (1 - rise(0.08, 0.34, fry.knocked));
    let under = BELT;
    for (let k = Math.floor(a) - 2; k <= Math.floor(a) + 3; k++) {
      const x = fry.place(k) * PITCH;
      if (Math.abs(x) > TRIO_BOX.w / 2 - 1) continue;
      const hit = k === fry.jolted ? jolt : 0,
        lean = LEAN - 0.5 * hit,
        y = PAN + 0.9 * hit,
        { cake: there, poured } = fry.pan(k);
      pose(pans, x, y, PANZ, lean, 0);
      if (there) pose(cakes, x, y + 0.1, PANZ + 0.1, there === 2 ? lean + Math.PI : lean, 0);
      if (poured) pose(toppings, x, y + (there ? 0.6 : -0.2) * upY, PANZ + (there ? 0.6 : -0.2) * upZ, lean, 0);
      if (Math.abs(fry.place(k) - POURS) < 0.2) under = PAN;
    }
    if (pouring > 0.02) {
      const x = POT[0] + cos * lipX - sin * lipY;
      stretch(stream, x, under, 7, 0.62 * pouring, from - under, 0.62 * pouring);
    }
    for (const { at, age } of fry.spills) if (!Number.isNaN(at)) stretch(spills, (a - at) * PITCH, BELT, 4.6, 1.2 * rise(0, 0.15, age), 1.3, 1.1); // prettier-ignore
    for (const { of: k, age, fine, from: at } of fry.air) {
      if (k < 0) continue;
      const t = age / FLIES,
        x = at * PITCH;
      if (fine) pose(cakes, lerp(x, fry.place(k) * PITCH, t), PAN + 4 * 13.5 * t * (1 - t), PANZ + 1.5 * t * (1 - t), LEAN - t * 3 * Math.PI, 0); // prettier-ignore
      else pose(cakes, lerp(x, CROWN[0], t), lerp(PAN, CROWN[1] + heap, t) + 4 * 7 * t * (1 - t), lerp(PANZ, 6, t), LEAN - t * 4.7 * Math.PI, 0); // prettier-ignore
    }

    // ---- the cook ----

    const glad = 0.5 + 0.5 * Math.cos(a * TAU),
      mood = heap ? (sat < 0.7 ? 2 : 1) : Math.min(since[0], since[1]) < 1.2 ? 1 : 0;
    cook.stands(0, FEET, mood, look * 0.7);
    if (mood) for (const s of [-1, 1] as const) cook.hand(s, s * 5, 9 + 0.4 * Math.sin(a * TAU * 2));
    else {
      cook.hand(-1, -5.6, lerp(6, 8.6, glad));
      cook.hand(1, 5.6, lerp(6, 8.6, glad));
      show(ladle, 5.6, FEET + lerp(6, 8.6, glad), 5.4, lerp(-0.7, -0.15, glad));
    }
    for (let i = 0; i < heap; i++) {
      const s = i % 2 ? 1 : -1;
      pose(flops, CROWN[0] + s * 0.35, CROWN[1] + i * 1.5 + (i === heap - 1 ? 0.8 * (1 - rise(0, 0.2, sat)) : 0), Z + 1.2, 0.42, 0, s * 0.12); // prettier-ignore
    }
    light(lamps);
  };
}
