/**
 * Two rows of goats and a bridge that holds one. Each last wheel has a chain to
 * a toothed wheel under the path, which takes a bar along, and every goat of
 * its row is on a rod that stands up from that: the blue wheel's are white, and
 * go one way, and the yellow one's are brown, and go the other. Two that meet
 * are off their rods and in the water, and sit there and look at us.
 */
import type { Vec2 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { FALLS, GORGE, SITS, WAITS } from '../bridge';
import { ball, blocked, carved, dabbed, darker, DYE, dyed, faded, limb, MATT, metalled, rise, shifted, tipped, VARNISH, type Dye } from '../carve'; // prettier-ignore
import { each, mirrored } from '../craft';
import { barsOf, HERD, type BridgePlan, type Level } from '../level';
import type { Pool } from '../pool';
import { cut } from '../sheet';
import { plank, spun, trimmed } from './bakery';
import { boardsOf, type Make, type Put, type Write } from './boards';
import { along, footing, lampsOf, PITCH, rack, TOOTH, toothed } from './shafts';

const WIDE = GORGE.w + 1,
  REACH = GORGE.w / 2,
  TAU = Math.PI * 2,
  TEETH = Math.round((TAU * HERD.wheel) / TOOTH);

// ---- where things are, by the rig's own measure and from the middle of the box ----

/**
 * How high the path is in the middle of it, how far off the back that is, and how much lower it is for each unit nearer us.
 * Each row has a way of its own along it, the first the nearer to us: there is room to go by on the banks, and on the bridge
 * there is none.
 */
const PATH = 4.2,
  MIDDLE = 4.4,
  RAKE = 0.65,
  LANES = [5.9, 2.9] as const;
/** Half as wide as the water is, and how high that is at the back and at the front; and the foot of the banks, which the bars are under. */
const GAP = 8.6,
  [BACK, FRONT] = [2.4, -3.3],
  FOOT = -4.4;
/** How far off the back the front of the banks is, and of each of the two bars, which their wheels are as far off as. */
const FACE = 8.2,
  BARS = [7, 8.6] as const;
/** How far from the middle one of them is last seen: it is behind the leaves by then. */
const GONE = 22.6;
/** How many drops there are to a splash. */
const DROPS = 14;
/** How high the path is so far off the back. */
const floorAt = (z: number) => PATH + RAKE * (MIDDLE - z);

const WHITE: Dye = [0.86, 0.83, 0.75],
  BROWN: Dye = [0.33, 0.155, 0.06],
  HORN: Dye = [0.42, 0.31, 0.17],
  HOOF: Dye = [0.055, 0.045, 0.04],
  PINK: Dye = [0.72, 0.36, 0.31],
  GRASS: Dye = [0.17, 0.36, 0.07],
  ROCK: Dye = [0.24, 0.2, 0.17],
  POOL: Dye = [0.03, 0.36, 0.34],
  FOAM: Dye = [0.72, 0.86, 0.84],
  LEAF: Dye = [0.05, 0.17, 0.045];
/** What each row is: its coat, and what it has on, which is as its own wheel's stone is. */
const ROWS: readonly { readonly coat: Dye; readonly has: Dye }[] = [
  { coat: WHITE, has: DYE.blue },
  { coat: BROWN, has: DYE.gold },
];

// ---- a goat, who looks to the right and stands on nought ----

/** Where its legs are joined to it: the hind ones and the fore ones, and how high. */
const [HIND, FORE, HIP] = [-3.2, 2.5, 4.4];

const goat = ({ coat, has }: (typeof ROWS)[number]): Mesh =>
  mergeMeshes([
    dabbed(dyed(limb([[-4.1, 5.9, 0], [-1, 6, 0], [2.9, 6.3, 0]], [1.75, 2.05, 1.95], 16), coat), [-0.5, 3.4, 0], 2.6, darker(coat, 0.6), 0.8), // prettier-ignore
    // what it has on its back, which is how it is told whose it is from across a room
    dyed(shifted(ball(2.3, 2.12, 2.35, 18), -0.7, 6.35), has),
    dyed(limb([[2.6, 7, 0], [4.3, 9.3, 0]], [1.6, 1.15], 12), coat), // prettier-ignore
    dyed(limb([[4.1, 10, 0], [5.4, 9.6, 0], [6.7, 8.8, 0]], [1.4, 1.15, 0.8], 12), coat), // prettier-ignore
    dyed(shifted(ball(0.55, 0.5, 0.75, 8), 7, 8.7), PINK),
    // a beard, a tail that is up, and a bell
    dyed(limb([[5.6, 8.4, 0], [5.3, 6.9, 0], [5, 6.2, 0]], [0.65, 0.45, 0.12], 8), darker(coat, 0.75)), // prettier-ignore
    dyed(limb([[-5.3, 6.7, 0], [-6, 8.2, 0], [-5.7, 9, 0]], [0.65, 0.6, 0.2], 8), coat), // prettier-ignore
    metalled(shifted(ball(0.65, 0.75, 0.6, 10), 4.3, 6.8, 1.5), DYE.brass),
    ...[-1, 1].flatMap((s) => [
      // its horns go up and back, which is most of what says that it is not a dog
      dyed(limb([[4.2, 10.9, s * 0.6], [3.5, 12.7, s * 0.9], [1.7, 13.3, s * 1.2], [0.4, 12.4, s * 1.4]], [0.62, 0.55, 0.42, 0.14], 9), HORN), // prettier-ignore
      dyed(limb([[3.9, 10.2, s * 1.1], [2.9, 9.8, s * 2.1], [2.2, 9.1, s * 2.5]], [0.45, 0.6, 0.2], 8), darker(coat, 0.8)), // prettier-ignore
      dyed(shifted(ball(0.45, 0.5, 0.3, 10), 5.2, 10.2, s * 1.05), [0.95, 0.94, 0.9], { rough: 0.6 }),
      dyed(shifted(ball(0.27, 0.34, 0.22, 8), 5.35, 10.2, s * 1.22), DYE.ink, { rough: 0.3 }),
    ]),
  ]);
/** One of its legs, from where it is joined on. */
const leg = ({ coat }: (typeof ROWS)[number], far: boolean): Mesh => {
  const k = far ? 0.55 : 1;
  return mergeMeshes([
    dyed(limb([[0, 0.9, 0], [0.15, -1.7, 0], [0, -3.6, 0]], [0.95, 0.6, 0.48], 9), darker(coat, k)), // prettier-ignore
    dyed(shifted(ball(0.68, 0.6, 0.6, 9), 0.1, -3.9), darker(HOOF, k)),
  ]);
};
/** What is seen of one in the water, which nought is the top of: it looks at us, cross and wet, with its ears hanging. */
const soaked = ({ coat, has }: (typeof ROWS)[number]): Mesh =>
  mergeMeshes([
    dyed(spun(1, 16, [0, 0, 2.55, 0, 2.5, 0.7, 2.05, 1.6, 1.5, 2.5]), darker(coat, 0.72)),
    dyed(shifted(tipped(spun(2, 18, [1.6, -0.6, 2.15, 0, 1.6, 0.6]), 0, Math.PI / 2), 0, 1.3), has),
    dyed(limb([[0, 4.9, 0], [0, 4, 0.7], [0, 2.9, 1.2]], [1.95, 1.7, 1.25], 14), darker(coat, 0.85)), // prettier-ignore
    dyed(shifted(ball(0.85, 0.55, 0.5, 10), 0, 2.5, 2.1), PINK),
    dyed(limb([[-0.7, 1.75, 2.1], [0, 2, 2.3], [0.7, 1.75, 2.1]], 0.17, 6), DYE.ink), // prettier-ignore
    // its hair is over its brow, and drips
    ...[-0.9, 0, 0.9].map((x) => dyed(limb([[x * 0.7, 6.6, 0.7], [x, 5.7, 1.9], [x * 1.1, 4.9, 1.9]], [0.6, 0.45, 0.12], 7), darker(coat, 0.55))), // prettier-ignore
    ...[-1, 1].flatMap((s) => [
      dyed(limb([[s * 1, 6.4, 0], [s * 2, 7.9, -0.2], [s * 3.1, 8.2, -0.2], [s * 3.6, 7.2, 0]], [0.6, 0.55, 0.4, 0.14], 9), HORN), // prettier-ignore
      dyed(limb([[s * 1.6, 5.1, 0], [s * 2.7, 4, 0.2], [s * 2.9, 2.6, 0.2]], [0.5, 0.7, 0.25], 8), darker(coat, 0.6)), // prettier-ignore
      dyed(shifted(ball(0.62, 0.62, 0.35, 10), s * 0.98, 4.35, 1.95), [0.95, 0.94, 0.9], { rough: 0.6 }),
      dyed(shifted(ball(0.33, 0.36, 0.25, 8), s * 0.8, 4.2, 2.22), DYE.ink, { rough: 0.3 }),
      dyed(limb([[s * 1.75, 5.25, 1.9], [s * 0.35, 4.7, 2.45]], 0.22, 6), DYE.ink), // prettier-ignore
    ]),
  ]);
/** The foam round somebody in it, and what is thrown up as they go in. */
const foam = (): Mesh =>
  mergeMeshes([
    dyed(ball(3.3, 0.5, 0.9, 16), darker(POOL, 1.5)),
    ...Array.from({ length: 9 }, (_, i) => {
      const u = i / 4 - 1;
      return dyed(shifted(ball(0.62, 0.4 + 0.16 * (i % 2), 0.45, 8), 3.2 * u, 0.24 - 0.45 * (1 - u * u), 0.75 * (1 - u * u)), FOAM); // prettier-ignore
    }),
  ]);
const drop = (): Mesh => dyed(ball(0.55, 0.75, 0.55, 8), FOAM, { glow: 0.2 });

// ---- the pass ----

const SKY: Dye = [0.07, 0.3, 0.56],
  LOW: Dye = [0.66, 0.74, 0.7];
/** A line of tops, behind it all, and the snow on each. */
function tops(at: readonly (readonly [x: number, y: number])[], z: number, dye: Dye): Mesh {
  const line: Vec2[] = [[-WIDE / 2, 3], ...at.map(([x, y]): Vec2 => [x, y]), [WIDE / 2, 3]];
  return mergeMeshes([
    dyed(carved(line, z, 0.6, { edge: 0.2, swell: 0, steps: 1 }), dye),
    ...at.flatMap(([x, y], i) => {
      if (!i || i === at.length - 1) return [];
      const [low, high] = [at[i - 1], at[i + 1]];
      if (y < low[1] || y < high[1]) return [];
      const down = (to: readonly [number, number], t: number): Vec2 => [x + (to[0] - x) * t, y + (to[1] - y) * t];
      return [dyed(cut([[x, y + 0.15], down(high, 0.42), [x + 0.5, y - 2.6], down(low, 0.38)], z + 0.6, 0.12, 0.04), [0.86, 0.9, 0.95])]; // prettier-ignore
    }),
  ]);
}
/** A bank, from the water's edge out to the end of the box: `s` is which side it is on. */
function bank(s: 1 | -1): Mesh {
  const long = WIDE / 2 - GAP,
    x = s * (GAP + long / 2),
    deep = FACE / Math.cos(Math.atan(RAKE)),
    top = floorAt(FACE / 2);
  return mergeMeshes([
    // the grass, which goes up to the back so that it is seen, and what they are stood up from through it
    shifted(tipped(dyed(blocked(long, deep, -0.5, 0.5, 0.1), GRASS), 0, -Math.atan2(1, RAKE) + 0), x, top, FACE / 2),
    ...LANES.map((z) => shifted(dyed(plank(0, 0, long, 0.7, 0, 0.12), HOOF), x, floorAt(z) + 0.1, z + 0.35)),
    // the rock under it, which is broken where it is seen from the front, and goes down to the water at the side
    faded(plank(x, (floorAt(FACE) + FOOT) / 2 - 0.2, long, floorAt(FACE) - FOOT, 0, FACE), 1, FOOT, 3, darker(ROCK, 0.4), ROCK), // prettier-ignore
    each(9, (i) => {
      const u = (i * 0.618) % 1,
        v = (i + 0.5) / 9,
        r = 1.5 + 0.8 * ((i * 0.37) % 1);
      return dyed(shifted(blocked(r * 1.7, r, 0, 0.5, 0.35), x + (u - 0.5) * (long - 3.4), FOOT + 0.9 + v * 5, FACE - 0.15), darker(ROCK, 0.75 + 0.7 * ((i * 0.71) % 1))); // prettier-ignore
    }),
  ]);
}
/** The leaves that they come out of and go in behind, at one end of it. */
const leaves = (s: 1 | -1): Mesh =>
  each(24, (i) => {
    const u = (i * 0.618) % 1,
      v = (i + 0.5) / 24,
      r = 2.3 + 0.7 * ((i * 0.37) % 1);
    return dyed(shifted(ball(r, r * 0.8, 0.8, 9), s * (19.6 + 6.3 * u + 1.1 * v * v), 2.4 + 13.6 * v, 9.7), darker(LEAF, 0.7 + 1.5 * v * (0.5 + ((i * 0.71) % 1)))); // prettier-ignore
  });
/** The planks of the bridge, with the way down the middle of it that the rods go by, and the ropes behind it. */
function planks(): Mesh[] {
  const n = 9,
    wide = (2 * GAP + 1.6) / n,
    sag = (x: number) => 0.5 * (1 - (x / GAP) ** 2);
  return [
    each(n, (i) => {
      const x = (i - (n - 1) / 2) * wide;
      return mergeMeshes(
        // in three, or there would be nowhere for a rod to go
        ([[1.4, 1.7], [4.4, 2.1], [7.2, 1.3]] as const).map(([z, long]) => shifted(tipped(dyed(blocked(wide - 0.28, long, -0.35, 0.7, 0.12), darker(DYE.oak, 0.85 + 0.3 * ((i * 0.37) % 1))), 0, -Math.atan2(1, RAKE)), x, floorAt(z) - sag(x), z)), // prettier-ignore
      );
    }),
    ...[-1, 1].flatMap((s) => [
      dyed(shifted(blocked(1.1, 6.6, 0.6, 1.1, 0.3), s * (GAP + 0.9), floorAt(1) + 2.4), DYE.walnut),
      dyed(shifted(blocked(1.1, 4.4, FACE - 0.6, 1.1, 0.3), s * (GAP + 0.9), floorAt(FACE) + 0.1), DYE.walnut),
    ]),
    ...[4.6, 2.6].map((y) => dyed(limb([[-GAP - 0.9, floorAt(1) + y, 1.2], [0, floorAt(1) + y - 1.5, 1.2], [GAP + 0.9, floorAt(1) + y, 1.2]], 0.26, 6), DYE.cream)), // prettier-ignore
  ];
}

export function drawBridge(level: Level, plan: BridgePlan, put: Put, pool: Make): Write {
  const boards = boardsOf(level, { ...plan, flip: false }, put, pool),
    { set, actor, show, pose, stretch } = boards,
    bars = barsOf(plan);

  // ---- what stands still ----

  set(
    MATT,
    faded(plank(0, 9, WIDE, 30, 0, 0.1), 1, 4, 19, LOW, SKY),
    tops([[-26, 11], [-20, 17], [-13.5, 9.6], [-7, 15.4], [-1, 8.4], [5.6, 18.4], [12.6, 9.2], [19, 15.6], [26, 10]], 0.1, [0.29, 0.38, 0.47]), // prettier-ignore
    tops([[-26, 8.4], [-17, 9.8], [-9, 6.4], [0, 8], [9, 6.2], [18, 10.4], [26, 7.4]].map(([x, y]) => [x, y - 0.6] as const), 0.8, [0.15, 0.3, 0.13]), // prettier-ignore
    trimmed(bank(-1)),
    trimmed(bank(1)),
    // the side of the pass behind the bridge, and the water in it, which is lower to the front so that it is seen
    faded(plank(0, 1.6, 2 * GAP + 1, 8, 0.2, 0.5), 1, 0.4, 5, darker(ROCK, 0.3), darker(ROCK, 0.85)),
    trimmed(faded(shifted(tipped(blocked(2 * GAP + 1, Math.hypot(FACE, BACK - FRONT), -0.4, 0.4, 0.05), 0, -Math.atan2(FACE, BACK - FRONT)), 0, (BACK + FRONT) / 2, FACE / 2 + 0.3), 1, FRONT, BACK, POOL, darker(POOL, 0.35))), // prettier-ignore
    each(7, (i) => dyed(shifted(ball(1.1 + 0.6 * ((i * 0.37) % 1), 0.14, 0.2, 8), ((i * 5.3) % 14) - 7, FRONT + 0.35 + ((i * 0.61) % 1) * 2.6, FACE - 0.4 - ((i * 0.61) % 1) * 5.4), FOAM)), // prettier-ignore
    faded(plank(0, (FRONT + FOOT) / 2 - 0.3, 2 * GAP + 1, FRONT - FOOT + 0.6, FACE - 1, 1.1), 1, FOOT, FRONT, darker(ROCK, 0.5), ROCK), // prettier-ignore
    trimmed(leaves(-1)),
    trimmed(leaves(1)),
  );
  set(VARNISH, ...planks().map((mesh) => trimmed(mesh)), ...footing(FOOT - 0.4, WIDE, GORGE.foot));
  const light = lampsOf(boards, 5, (i) => [-15 + i * 7.5, 20.9, 2.2], 0.8);

  // ---- what moves ----

  const rows = ROWS.map((row, i) => {
    const way = plan.ways[i],
      { bar } = bars[i],
      z = BARS[i],
      lane = LANES[i],
      path = floorAt(lane),
      about = (mesh: Mesh) => (way > 0 ? mesh : mirrored(mesh)),
      teeth = rack(z, 1.5, row.has),
      long = path + 5 - bar;
    return {
      way,
      z,
      lane,
      path,
      bar,
      axle: bars[i].wheel,
      over: plan.over[i],
      teeth: actor(plan.over[i] ? tipped(teeth, 2, Math.PI) : teeth, VARNISH, Math.ceil((2 * REACH) / TOOTH) + 2),
      wheel: actor(toothed(HERD.wheel, TEETH, row.has, 1.5), VARNISH),
      // it goes on up into whoever it has, and is made fast to the bar in front of it
      rods: actor(
        mergeMeshes([
          dyed(shifted(spun(1, 12, [0.62, 0, 0.62, long, 0, long]), 0, bar, lane), row.has),
          dyed(plank(0, bar + (plan.over[i] ? -1.4 : 1.4), 2.6, 1.1, lane - 0.3, z - lane + 0.5), row.has),
        ]),
        VARNISH,
        3,
      ),
      goats: actor(about(goat(row)), MATT, 3),
      legs: [false, true].map((far) => actor(about(leg(row, far)), MATT, 6)),
      soaked: actor(soaked(row), MATT),
    };
  });
  const round: Pool = actor(foam(), MATT, 2),
    drops = actor(drop(), MATT, DROPS + 1);

  return ({ bridge, lamps, calm }) => {
    const { fell, clock } = bridge!;
    rows.forEach(({ way, z, lane, path, bar, axle, over, teeth, wheel, rods, goats, legs }, i) => {
      const row = bridge!.rows[i],
        gone = way * row.gone * HERD.apart,
        x0 = -way * HERD.aside,
        up = over ? -1 : 1;
      along(REACH, 0, gone / PITCH, (x) => show(teeth, x, bar), TOOTH);
      // a tooth of the wheel's stands between every two of the bar's
      show(wheel, x0, axle, z, up * (Math.PI / 2 - (gone - x0) / HERD.wheel) + TAU / (2 * TEETH));

      for (let n = row.first - 1; n <= row.first + 1; n++) {
        const x = gone - way * n * HERD.apart;
        if (Math.abs(x) > REACH + 2) continue;
        show(rods, x, 0);
        if (row.isWet(n) || Math.abs(x) > GONE) continue;
        // so many steps to one that goes over, so that it stands on all four for each wait
        const stride = TAU * 5 * (row.gone - n + WAITS),
          y = path + 0.45 * Math.abs(Math.sin(stride));
        pose(goats, x, y, lane, 0, 0, way * 0.05 * Math.sin(stride));
        for (const [k, far, hip] of [[0, 0, HIND], [1, 0, FORE], [2, 1, HIND], [3, 1, FORE]] as const) // prettier-ignore
          show(legs[far], x + way * hip, y + HIP - (far ? 0 : 0.2), lane + (far ? -1.1 : 1.1), way * 0.55 * Math.sin(stride + (k === 0 || k === 3 ? 0 : Math.PI))); // prettier-ignore
      }
    });

    // ---- two that have met ----

    if (fell.since < SITS) {
      const t = calm ? 1 : Math.min(1, fell.since / FALLS),
        sinks = rise(SITS - 0.7, SITS, fell.since),
        middle = Math.max(-3.4, Math.min(3.4, plan.ways[0] * fell.at * HERD.apart)),
        still = fell.since > FALLS || calm;
      rows.forEach(({ way, soaked: wet }, i) => {
        // each is on the side that it came from
        const x = middle - way * (2 + 1.9 * t),
          top = FRONT + 0.75,
          y = top + (PATH + 3 - top) * (1 - t * t) + 7 * t * (1 - t),
          z = FACE - 0.7;
        // it goes under where it is, and what there is of it is never seen below the water
        if (sinks > 0.8) return;
        if (sinks) stretch(wet, x, y, z, 1, 1 - sinks, 1);
        else if (!still) pose(wet, x, y, z, 0, 0, way * 1.2 * (1 - t));
        else pose(wet, x, y + 0.12 * Math.sin(clock * 2.4 + i * 2), z, 0, 0, 0.05 * way * Math.sin(clock * 1.7 + i));
        if (still) show(round, x, top - 0.2, FACE + 1.3, 0, (1 + 0.05 * Math.sin(clock * 2.4 + i * 2)) * (1 - sinks));
      });
      // what they throw up, which is down again in half a second
      const thrown = (fell.since - FALLS * 0.85) / 0.6;
      if (!calm && thrown > 0 && thrown < 1)
        for (let i = 0; i < DROPS; i++) {
          const a = ((i + 0.5) / DROPS) * Math.PI,
            far = 5.5 + 3.5 * ((i * 0.618) % 1);
          show(drops, middle + Math.cos(a) * far * thrown * 1.5, FRONT + 1 + Math.sin(a) * far * 4 * thrown * (1 - thrown), FACE + 0.6, 0, 1.2 - 0.7 * thrown); // prettier-ignore
        }
    }
    light(lamps);
  };
}
