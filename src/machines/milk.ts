/**
 * The milk round. The spring's cam lifts a rod, and the lever at the top of
 * that opens a tap under a cow for so long. The last wheel takes bottles by
 * under it. Where they stand for the tap each is filled to the neck; where they
 * never wait the milk runs down between them and over the belt.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, SURFACE_VERTEX, type Mesh } from 'artshape-render/mesh/types';
import {
  ball,
  blocked,
  carved,
  darker,
  DYE,
  dyed,
  GRAIN,
  limb,
  MATT,
  metalled,
  mixed,
  rise,
  sheet,
  shifted,
  tipped,
  VARNISH,
  type Dye,
} from '../carve';
import { cropped, each, through } from '../craft';
import { WAYS, type Mark } from '../halts';
import type { Finish } from '../finishes';
import type { HaltPlan, Level } from '../level';
import { plank, spun, trimmed } from './bakery';
import { boardsOf, type Make, type Put, type Write } from './boards';
import {
  along,
  cam,
  CAM,
  drives,
  footing,
  hub,
  lampsOf,
  lifted,
  LIFT,
  PITCH,
  rack,
  rider,
  seenOf,
  toothed,
  TEETH,
  TOOTH,
  WHEEL,
} from './shafts';

const WAY = WAYS.milk,
  { box: BOX } = WAY,
  WIDE = BOX.w + 1,
  TAU = Math.PI * 2,
  /** How far out the belt is seen to go. */
  REACH = BOX.w / 2;

// ---- where things are, by the rig's own measure and from the middle of the box ----

/** Where the tap is, and where the two shafts are: by the level's own axles. */
const TAP = 0,
  [RED, BLUE, SHAFTS] = [-15, 11, -17];
/** The middle of the belt's teeth, the top of it, the foot of the tap, and what the cow stands on. */
const ROW = SHAFTS + WHEEL,
  BELT = ROW + 2.3,
  SPOUT = 4.8,
  SHELF = 8.6;
/** How far off the back of the well the bottles are. */
const MID = 5.4;
/** The lever: what it turns on, and how far off that each end of it is. */
const PIVOT = [-8.6, 6.6] as const,
  ARMS = [RED - PIVOT[0], TAP - PIVOT[0]] as const;

/** A bottle: how far out it is, so far up, and how high the milk goes in it: to where it begins to narrow, and to the neck. */
const GLASS: readonly Vec2[] = [
    [3.3, 0],
    [3.65, 0.4],
    [3.65, 5.6],
    [3.3, 6.8],
    [2.2, 8.2],
    [1.75, 9],
    [1.75, 10.2],
    [2.05, 10.5],
  ],
  STRAIGHT = 5.4,
  NECK = 2.9;
/** How far off the middle of a bottle milk still goes in it, in bottles. */
const MOUTH = 1.75 / PITCH;

const MILK: Dye = [0.96, 0.93, 0.84],
  COAT: Dye = [0.86, 0.83, 0.76],
  PATCH: Dye = [0.035, 0.03, 0.032],
  PINK: Dye = [0.82, 0.38, 0.32],
  TILE: Dye = [0.045, 0.13, 0.135],
  HORN: Dye = [0.72, 0.55, 0.3];
/** Glass throws no shadow on what is in it. */
const CLEAR: Finish = { ...VARNISH, solid: false };

/** Glass is not seen through, since nothing here can be: it is the back of a bottle, its two edges, and the light down the front of it. */
function bottle(): Mesh {
  const dark: Dye = [0.02, 0.05, 0.055],
    pale: Dye = [0.45, 0.62, 0.62],
    at = (v: number): Vec2 => {
      const i = Math.min(GLASS.length - 2, Math.floor(v * (GLASS.length - 1))),
        t = v * (GLASS.length - 1) - i;
      return [0, 1].map((k) => GLASS[i][k] + (GLASS[i + 1][k] - GLASS[i][k]) * t) as Vec2;
    };
  /** Part of the way round it, from one angle to another off the front. */
  const strip = (from: number, to: number, low: number, high: number, n: number, dye: (u: number) => Dye, glow = 0) =>
    sheet(
      n,
      (high - low) * (GLASS.length - 1),
      (u, v): Vec3 => {
        const [r, y] = at(low + (high - low) * v),
          a = from + (to - from) * u;
        return [r * Math.sin(a), y, r * Math.cos(a)];
      },
      dye,
      { glow },
    );
  const edge = Math.PI / 2;
  return mergeMeshes([
    strip(-edge, -edge - Math.PI, 0, 1, 12, (u) => mixed(dark, pale, Math.abs(2 * u - 1) ** 5)),
    ...[-1, 1].map(
      (side) =>
      dyed(limb(GLASS.map(([r, y]): Vec3 => [side * r, y, 0]), 0.17, 6), [0.62, 0.8, 0.8], { glow: 0.12 }), // prettier-ignore
    ),
    dyed(spun(1, 20, [2.05, 10.2, 2.3, 10.4, 2.3, 10.8, 2, 11, 1.7, 10.8]), [0.62, 0.8, 0.8], { glow: 0.1 }),
    dyed(spun(1, 20, [3.4, 0, 3.8, 0.12, 3.8, 0.4, 3.5, 0.5]), [0.5, 0.68, 0.68], { glow: 0.08 }),
  ]);
}
/** The light down the front of one, over whatever is in it. */
const sheen = (): Mesh =>
  mergeMeshes([
    dyed(
      limb(
        [
          [-2.1, 1.2, 3],
          [-2.1, 5.2, 3],
        ],
        0.24,
        6,
      ),
      DYE.ivory,
      { glow: 0.35 },
    ),
    dyed(
      limb(
        [
          [-1.25, 7.6, 2.1],
          [-1.05, 9.6, 1.5],
        ],
        0.17,
        6,
      ),
      DYE.ivory,
      { glow: 0.3 },
    ),
  ]);

/** Milk that has run over the belt and down the front of it, to one side of where it came down. */
function spill(side: 1 | -1): Mesh {
  const run: Vec2[] = [
    [-5.2, 0.4],
    [-3.6, 1.1],
    [0, 1.35],
    [3.6, 1.1],
    [5.2, 0.4],
    [5, -0.9],
    [4.2, -1.5],
    [3.9, -4.4],
    [3.2, -5.1],
    [2.5, -4.3],
    [2.2, -1.9],
    [1.1, -2],
    [0.7, -5.9],
    [-0.1, -6.8],
    [-0.9, -5.8],
    [-1.2, -2],
    [-2.3, -1.9],
    [-2.7, -3.5],
    [-3.4, -4],
    [-4, -3.2],
    [-4.3, -1.5],
    [-5, -1],
  ];
  return dyed(
    carved(cropped(through(run, 3), 0, side === 1 ? -1 : 1, 0), 0, 0.35, { edge: 0.32, swell: 0.25, steps: 2 }),
    MILK,
    { rough: 0.45 },
  );
}

/** One slat of the belt, about its middle: there are two to a bottle. */
const slat = (): Mesh =>
  mergeMeshes([
    dyed(shifted(blocked(PITCH / 2 - 0.12, 1.5, 1.4, 8, 0.3), 0, 1.5), DYE.blue),
    metalled(shifted(spun(2, 12, [0.42, 0, 0.36, 0.25, 0, 0.3]), 0, 1.5, 9.4), DYE.brass),
  ]);

/** Painted black wherever it is within so much of any of these. */
function patched(mesh: Mesh, spots: readonly (readonly [number, number, number, number])[]): Mesh {
  const { positions: p } = mesh,
    s = mesh.surface!;
  for (let v = 0; v < p.length / 3; v++)
    if (spots.some(([x, y, z, r]) => Math.hypot(p[v * 3] - x, p[v * 3 + 1] - y, p[v * 3 + 2] - z) < r))
      for (let i = 0; i < 3; i++) s[v * SURFACE_VERTEX + i] = PATCH[i] / 0.5;
  return mesh;
}
/** The cow but for her head and her tail, standing on nought with her middle on it. */
function cow(): Mesh {
  const leg = (x: number, z: number, dark: boolean) =>
    mergeMeshes([
      dyed(shifted(spun(1, 12, [1.05, 0.8, 1, 2.4, 1.3, 4.4, 0, 4.6]), x, 0, z), darker(COAT, dark ? 0.6 : 0.95)),
      dyed(shifted(spun(1, 12, [1.25, 0, 1.2, 0.9, 0, 1]), x, 0, z), PATCH),
    ]);
  const barrel = patched(shifted(dyed(ball(8.4, 4.4, 3.6, 48), COAT), 0, 7), [
    [1.2, 10.4, 2.4, 3.3],
    [-5, 6, 3, 2.7],
    [6.8, 7.4, 2, 2.6],
    [2.6, 5, 3.4, 1.5],
  ]);
  return mergeMeshes([
    leg(-4.6, -1.6, true),
    leg(5, -1.6, true),
    barrel,
    leg(-5.6, 1.7, false),
    leg(5.9, 1.7, false),
    dyed(shifted(ball(2.3, 1.7, 2, 16), 1.3, 3.4, 1), PINK),
    // the neck, that her head is on
    dyed(
      limb(
        [
          [-6, 8.2, 0.4],
          [-8, 9.8, 1],
        ],
        [2.9, 2.2],
        14,
      ),
      COAT,
    ),
  ]);
}
/** Her head, about the back of it: to the front, and a little to the left. */
const head = (): Mesh =>
  mergeMeshes([
    patched(dyed(ball(2.7, 3, 2.3, 26), COAT), [[1.4, 1, 1.6, 1.7]]),
    dyed(shifted(ball(2.5, 1.75, 1.7, 20), -0.35, -2.3, 1.3), PINK, { rough: 0.8 }),
    ...[-1, 1].map((side) => dyed(shifted(ball(0.36, 0.5, 0.25, 10), -0.35 + side * 0.95, -2, 2.9), [0.2, 0.05, 0.05])),
    dyed(
      limb(
        [
          [-1.4, -3, 2.55],
          [-0.35, -3.4, 2.7],
          [0.7, -3, 2.55],
        ],
        0.16,
        6,
      ),
      [0.2, 0.05, 0.05],
    ),
    ...[-1, 1].flatMap((side) => [
      dyed(
        limb(
          [
            [side * 1.5, 2.3, 0],
            [side * 2.5, 3.6, 0.2],
            [side * 2.2, 5, 0.5],
          ],
          [0.62, 0.48, 0.12],
          10,
        ),
        HORN,
      ),
      dyed(shifted(tipped(ball(1.9, 0.95, 0.6, 14), 2, side * -0.3), side * 3.9, 1.3, -0.2), side < 0 ? COAT : PATCH),
      dyed(shifted(ball(0.95, 1.1, 0.5, 14), side * 1.15, 0.5, 2), [0.95, 0.94, 0.9], { rough: 0.6 }),
    ]),
  ]);
const tail = (): Mesh =>
  mergeMeshes([
    dyed(
      limb(
        [
          [0, 0, 0],
          [1.6, 0.2, 0],
          [2.4, -2, 0.2],
          [2.3, -4.6, 0.3],
        ],
        [0.5, 0.42, 0.36, 0.3],
        8,
      ),
      COAT,
    ),
    dyed(shifted(ball(0.75, 1.4, 0.7, 12), 2.3, -5.6, 0.3), PATCH),
  ]);

/** The lever, about what it turns on, with an eye at the one end, and at the other the fork that works the tap. */
const lever = (): Mesh => {
  const [a, b] = ARMS;
  return mergeMeshes([
    dyed(
      carved(
        [[a - 1, 0.7], [a - 1, -0.7], [0, -1.4], [b + 1.9, -0.95], [b + 1.9, 0.95], [0, 1.4]], // prettier-ignore
        8,
        1.4,
        { edge: 0.4, swell: 0.2, steps: 2 },
      ),
      DYE.red,
    ),
    ...[a, 0, b].map((x) => shifted(hub(x ? 0.75 : 1.1, 9.4), x, 0)),
  ]);
};

/** How much of what is poured at a mark goes in the bottle that it is on, of one. */
const caught = ({ from, to }: Mark): number =>
  to - from < 1e-6
    ? Number(Math.abs(from) < MOUTH)
    : Math.max(0, Math.min(to, MOUTH) - Math.max(from, -MOUTH)) / (to - from);

export function drawMilk(level: Level, plan: HaltPlan, put: Put, pool: Make): Write {
  const boards = boardsOf(level, plan, put, pool),
    { set, actor, show, stretch } = boards;

  // ---- what stands still ----

  set(
    MATT,
    each(13 * 8, (i) => {
      const [x, y] = [(i % 13) * 4.3 - 25.8, Math.floor(i / 13) * 4.3 - 7.6],
        k = 0.8 + 0.4 * (((i * 7) % 5) / 5);
      return trimmed(dyed(plank(x, y, 4.12, 4.12, 0.05, 0.4), darker(TILE, k)), 0.5);
    }),
    ...footing(ROW - 1.4, WIDE, BOX.foot),
  );
  set(GRAIN, dyed(shifted(blocked(28, 1.5, 0.5, 9, 0.35), 1.5, SHELF - 0.75), DYE.oak));
  set(
    VARNISH,
    ...[-10.5, 13.5].map(
      (x) =>
      metalled(limb([[x, SHELF - 1.5, 7.4], [x, SHELF - 3.4, 6], [x, SHELF - 4.6, 0.6]], 0.5, 8), DYE.brass), // prettier-ignore
    ),
    // the tap: down from the udder through the shelf, with a brass foot to it
    metalled(shifted(spun(1, 18, [0.95, 0, 1.15, 0.25, 1.15, 0.9, 1.5, 1.2, 1.5, 2.4, 0, 2.6]), TAP, SPOUT, MID), DYE.brass, 0.7), // prettier-ignore
    dyed(shifted(blocked(2.4, 3.4, 3.2, 2.2, 0.4), PIVOT[0], PIVOT[1] + 0.6), DYE.walnut),
    // a churn, with its lid on
    metalled(shifted(spun(1, 26, [3, 0, 3.2, 0.3, 3.2, 6, 2.9, 6.8, 1.9, 8.2, 1.9, 9.4, 2.4, 9.6, 2.4, 10.2, 1, 10.8, 0, 10.9]), 18.4, -1.8, 2.8), DYE.steel, 0.7), // prettier-ignore
    metalled(shifted(spun(1, 26, [3.2, 0, 3.45, 0.1, 3.45, 0.7, 3.2, 0.8]), 18.4, 2.6, 2.8), DYE.steel, 0.6),
  );
  set(GRAIN, dyed(shifted(blocked(10, 1.2, 0.5, 6.4, 0.3), 18.6, -2.4), DYE.oak));
  const light = lampsOf(boards, 5, (i) => [-4 + i * 4, 21, 1.6]);

  // ---- what moves ----

  const slats = actor(slat(), VARNISH, 11),
    racks = actor(rack(3.6, 3.4), VARNISH, 24),
    wheel = actor(toothed(WHEEL, TEETH, DYE.blue, 2.2), VARNISH),
    cams = actor(cam(WAY), VARNISH),
    riders = actor(rider(PIVOT[1] - SHAFTS - CAM - LIFT + 0.6), VARNISH),
    levers = actor(lever(), VARNISH),
    bottles = actor(bottle(), CLEAR, 6),
    sheens = actor(sheen(), CLEAR, 6),
    // as high as it is told, up to where the bottle narrows; and what is over that
    columns = actor(dyed(spun(1, 22, [3.2, 0, 3.4, 0.06, 3.4, 1, 0, 1]), MILK, { rough: 0.7 }), CLEAR, 6),
    necks = actor(dyed(spun(1, 22, [3.4, 0, 3.1, 0.38, 2.05, 0.86, 1.6, 1, 0, 1]), MILK, { rough: 0.7 }), CLEAR, 6),
    streams = actor(dyed(spun(1, 12, [1, 0, 1, 1]), MILK, { rough: 0.6 }), CLEAR),
    spills = [actor(spill(-1), VARNISH, 14), actor(spill(1), VARNISH, 14)],
    cows = actor(cow(), MATT),
    heads = actor(head(), MATT),
    pupils = actor(dyed(ball(0.5, 0.62, 0.3, 12), DYE.ink, { rough: 0.3 }), VARNISH, 2),
    tails = actor(tail(), MATT);

  const board = (x: number) => show(slats, x, ROW),
    tooth = (x: number) => show(racks, x, ROW);

  return ({ halt, lamps }) => {
    const { a, b, up, aside, things } = halt!,
      stroke = a - Math.round(a),
      /** How much of a stroke's milk has come by now, where the tap is open. */
      open = aside === 0 && Math.abs(stroke) < WAY.down,
      poured = open ? (stroke + WAY.down) / (2 * WAY.down) : 1;
    along(REACH, TAP + PITCH / 4, b, board, PITCH / 2);
    along(REACH, TAP, b, tooth, TOOTH);
    show(wheel, BLUE, SHAFTS, 4.2, drives(BLUE - TAP, b));

    // ---- the spring's half ----

    const press = 1 - up;
    show(cams, RED, SHAFTS, 4.4, -stroke * TAU);
    show(riders, RED, SHAFTS + CAM + LIFT * Math.min(press, lifted(WAY, a)) + 1.15, 6.4);
    show(levers, PIVOT[0], PIVOT[1], 0, Math.asin(((press - 0.5) * LIFT) / ARMS[0]) * 0.55);

    // ---- the bottles, and what is in them ----

    let level = BELT,
      sad = false;
    for (const one of things) {
      if (!one.live) continue;
      const x = TAP + one.past * PITCH;
      // as soon as there is no more than its side to be seen it is gone, or it would come out past the edge of the board
      if (Math.abs(x) > REACH + 2.8) continue;
      const now = open && Math.abs(one.past) <= WAY.on;
      let full = 0;
      show(bottles, x, BELT, MID);
      for (let i = 0; i < one.marks; i++) {
        const mark = one.mark[i],
          came = mark.times - 1 + (now ? poured : 1),
          share = caught(mark);
        full += came * share;
        const lost = came * (1 - share) + Math.max(0, full - 1);
        if (lost > 0.05 && i < 2) {
          const k = Math.min(1, 0.35 + lost),
            at = x + ((mark.from + mark.to) / 2) * PITCH;
          if (seenOf(-1, at, REACH)) stretch(spills[0], at, BELT, 9.5, k, k, 1);
          if (seenOf(1, at, REACH)) stretch(spills[1], at, BELT, 9.5, k, k, 1);
        }
        sad ||= lost > 0.3 && one.past < 1.5;
      }
      const tall = Math.min(1, full) * (STRAIGHT + NECK),
        low = Math.min(tall, STRAIGHT);
      if (low > 0.02) stretch(columns, x, BELT + 0.25, MID, 1, low, 1);
      if (tall > STRAIGHT) stretch(necks, x, BELT + 0.25 + STRAIGHT, MID, 1, tall - STRAIGHT, 1);
      show(sheens, x, BELT, MID);
      if (now && Math.abs(one.past) < MOUTH) level = BELT + tall;
    }
    if (open) {
      const wide = 0.75 * rise(0, 0.12, poured) * rise(1, 0.88, poured);
      stretch(streams, TAP, level, MID, wide, SPOUT + 0.3 - level, wide);
    }

    // ---- the cow ----

    show(cows, 0.8, SHELF, 4.6);
    const nod = (sad ? 0.16 : 0) + 0.05 * Math.sin(stroke * TAU),
      [hx, hy] = [0.8 - 9.6, SHELF + 10.4 - (sad ? 1 : 0)],
      [c, s] = [Math.cos(nod), Math.sin(nod)];
    show(heads, hx, hy, 6.4, nod);
    for (const side of [-1, 1]) {
      // she looks at what is being poured, and down at what has been spilt
      const [u, v] = [side * 1.15 + 0.25, sad ? 0.05 : 0.4];
      show(pupils, hx + u * c - v * s, hy + u * s + v * c, 8.75);
    }
    show(tails, 0.8 + 8, SHELF + 8.8, 4.4, 0.12 * Math.sin(a * TAU));
    light(lamps);
  };
}
