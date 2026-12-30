/**
 * Two rows of penguins and a hole in the ice that is as wide as one of them
 * in a rubber ring. The one last wheel's come along under the ice with a fish
 * and pop up through it, and the other's go in at it head first, as their rails
 * do. Two that come at once are stuck there, nose to nose. A walrus holds up
 * what each of them has done for it, and is not kind.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { FALLS, SITS, WAITS } from '../bridge';
import { ball, blocked, carved, darker, DYE, dyed, faded, limb, MATT, metalled, rise, shifted, sized, tipped, VARNISH, type Dye } from '../carve'; // prettier-ignore
import { each, mirrored } from '../craft';
import type { BridgePlan, Level } from '../level';
import { plank, spun, trimmed } from './bakery';
import { boardsOf, type Make, type Put, type Write } from './boards';
import { half } from './folk';
import { footing, lampsOf } from './shafts';
import { FOOT, rides, takes, WIDE } from './taken';

const TAU = Math.PI * 2;

// ---- where things are, by the rig's own measure and from the middle of the box ----

/** How high the ice is in the middle of it, how far off the back that is, and how much lower for each unit nearer us; how far off the back its front is, how thick it is there, and half as wide as the hole. */
const ICE = 6.6,
  MIDDLE = 4,
  RAKE = 0.6,
  FACE = 8.4,
  THICK = 1.6,
  HOLE = 4.6;
const floorAt = (z: number) => ICE + RAKE * (MIDDLE - z);
/** How far off the back each row is, and how high the middle of one is over its feet; and that of one in each row that is under the ice. */
const LANES = [5.8, 2.4] as const,
  STANDS = 3.8,
  DEEP = [-0.6, 0.7] as const;
/** How large one is, for how it is carved. */
const SMALL = 0.93;
/** How far to the side of the hole one leaves the ice, or is on it, and how far to the other it is on the level under that. */
const EDGE = 6,
  UNDER = 7.4;
/** How far from the middle one is last seen, on the ice and under it. */
const GONE = 23,
  SUNK = 21;
/** How long a rod is, from its roller up into whoever it has. */
const LONG = 18;
const DROPS = 12;

const COAT: Dye = [0.035, 0.04, 0.06],
  SHIRT: Dye = [0.88, 0.88, 0.86],
  BILL: Dye = [0.95, 0.52, 0.04],
  SNOW: Dye = [0.86, 0.94, 1],
  BERG: Dye = [0.42, 0.68, 0.82],
  SEA: Dye = [0.02, 0.25, 0.33],
  FOAM: Dye = [0.74, 0.88, 0.9],
  FISH: Dye = [0.95, 0.3, 0.26],
  WEED: Dye = [0.05, 0.24, 0.1],
  HIDE: Dye = [0.36, 0.2, 0.14],
  LOW: Dye = [0.96, 0.6, 0.42],
  SKY: Dye = [0.25, 0.36, 0.66];
/** What each row is taken by, and what it has on, which is as its own wheel's stone is. */
const HAS = [DYE.blue, DYE.gold] as const,
  WEARS = [DYE.blue, [0.96, 0.5, 0.02]] as const;

// ---- a penguin, about its own middle, in a bathing cap and a ring ----

/** A rubber ring about nought, in its own colour and white by turns. */
function ring(has: Dye): Mesh {
  const n = 8,
    r = 2.35;
  return each(n, (i) => {
    const at = (t: number): Vec3 => [r * Math.cos(((i + t) / n) * TAU), 0, r * Math.sin(((i + t) / n) * TAU)];
    return dyed(limb([at(0), at(0.5), at(1)], 0.78, 6), i % 2 ? DYE.ivory : has); // prettier-ignore
  });
}
const fish = (): Mesh =>
  mergeMeshes([
    dyed(ball(1.6, 0.8, 0.5, 9), FISH),
    dyed(shifted(ball(0.8, 0.5, 0.52, 7), -0.3, -0.25, 0.05), DYE.cream),
    dyed(shifted(ball(0.42, 1.05, 0.2, 6), -2.05, 0), darker(FISH, 0.7)), // prettier-ignore
    dyed(shifted(ball(0.2, 0.2, 0.16, 6), 0.95, 0.16, 0.42), DYE.ink),
  ]);
type Air = 'glad' | 'cross';
/** One that goes to the right, and is turned to us a little, so that both its eyes are to be seen: it is not as deep as it is wide, for there is another row behind it. */
function penguin(has: Dye, air: Air, brings: boolean): Mesh {
  const turned = (mesh: Mesh, by: number) => tipped(mesh, 1, by);
  const face: Mesh[] = [
    dyed(ball(1.95, 1.85, 1.85, 14), COAT),
    ...[-1, 1].flatMap((s) => [
      dyed(shifted(ball(0.95, 1.1, 0.6, 9), s * 0.8, -0.1, 1.35), SHIRT),
      dyed(shifted(ball(0.36, 0.46, 0.25, 8), s * 0.72, 0.12, 1.9), DYE.ink, { rough: 0.3 }),
      dyed(shifted(ball(0.12, 0.13, 0.1, 5), s * 0.62, 0.3, 2.12), SHIRT, { glow: 0.3 }),
      ...(air === 'cross' ? [dyed(limb([[s * 1.45, 1.15, 1.75], [s * 0.3, 0.62, 2.2]], 0.2, 5), DYE.ink)] : []), // prettier-ignore
    ]),
    dyed(limb([[0, -0.5, 1.7], [0, -0.62, 2.5], [0, -0.85, 3.3]], [0.62, 0.45, 0.12], 8), BILL), // prettier-ignore
    // its cap, which is how it is told whose it is from across a room
    dyed(shifted(tipped(spun(1, 14, [2.12, 0, 2.1, 0.55, 1.6, 1.4, 0.8, 1.85, 0, 1.95]), 0, -0.18), 0, 0.35), has, { rough: 0.5 }), // prettier-ignore
    dyed(shifted(tipped(spun(1, 14, [2, -0.25, 2.24, -0.1, 2.22, 0.18, 2, 0.25]), 0, -0.18), 0, 0.35), DYE.ivory),
  ];
  return sized(
    mergeMeshes([
      dyed(ball(2.25, 3.3, 2.15, 14), COAT),
      turned(dyed(shifted(ball(1.7, 2.75, 1.2, 12), 0, -0.3, 1.2), SHIRT), 0.7),
      dyed(shifted(ball(0.7, 1.1, 0.5, 6), -2, -2.6, -0.4), COAT),
      shifted(turned(mergeMeshes(face), 0.62), 0.3, 4),
      shifted(tipped(ring(has), 2, 0.05), 0, -0.9),
      // what it has brought hangs from its bill by the head
      ...(brings ? [shifted(sized(tipped(fish(), 2, 1.25), 1.25), 2.9, 1.7, 3.2)] : []),
      // its feet, and what it has for arms
      ...[-1, 1].map((s) => turned(dyed(shifted(ball(0.95, 0.34, 1.25, 9), s * 1.05, -3.65, 0.9), BILL), 0.7)),
      ...[-1, 1].map((s) => turned(dyed(limb([[s * 1.8, 1.7, 0.2], [s * 3, 0.6, 0.5], [s * 3.5, -0.4, 0.4]], [0.5, 0.62, 0.22], 8), darker(COAT, 1.6)), 0.5)), // prettier-ignore
    ]),
    1,
    1,
    0.74,
  );
}

// ---- the walrus ----

const walrus = (kind: boolean): Mesh =>
  mergeMeshes([
    dyed(shifted(ball(5.6, 4, 3.2, 18), 0, 3), HIDE),
    dyed(shifted(ball(3.6, 3, 1.2, 14), 0, 2.6, 2.3), darker(HIDE, 1.5)),
    ...[-1, 1].map((s) => dyed(shifted(tipped(ball(2.3, 0.6, 1.3, 10), 2, s * -0.25), s * 4.9, 0.7, 1.8), darker(HIDE, 0.8))), // prettier-ignore
    dyed(shifted(ball(3.3, 3, 2.8, 16), 0, 8.2, 0.6), HIDE),
    ...[-1, 1].flatMap((s) => [
      dyed(limb([[s * 0.95, 6.9, 3.2], [s * 1.15, 5, 3.6], [s * 0.95, 3.4, 3.4]], [0.52, 0.42, 0.12], 8), DYE.ivory), // prettier-ignore
      dyed(shifted(ball(1.5, 1.2, 1.1, 11), s * 1.2, 7.1, 2.9), darker(HIDE, 1.9)),
      ...[0, 1, 2].map((k) => dyed(limb([[s * 1.8, 7.3 - 0.3 * k, 3.7], [s * 3.6, 7.2 - 0.75 * k, 3.6]], [0.12, 0.05], 4), DYE.cream)), // prettier-ignore
      dyed(shifted(ball(0.46, 0.56, 0.3, 9), s * 1.25, 9.1, 2.85), DYE.ink, { rough: 0.3 }),
      dyed(shifted(ball(0.14, 0.15, 0.1, 6), s * 1.15, 9.3, 3.12), SHIRT, { glow: 0.3 }),
      dyed(limb(kind ? [[s * 2, 10, 2.4], [s * 1.3, 10.5, 2.4], [s * 0.7, 10.2, 2.6]] : [[s * 2.1, 10.3, 2.4], [s * 0.6, 9.6, 2.8]], 0.26, 6), darker(HIDE, 0.35)), // prettier-ignore
    ]),
    dyed(shifted(ball(0.75, 0.5, 0.45, 10), 0, 7.9, 3.7), DYE.ink),
    // the hat of somebody who has been asked to do this, and what he blows
    dyed(shifted(spun(1, 16, [2.9, 0, 2.9, 0.4, 1.9, 0.5, 1.8, 1.7, 1.5, 2, 0, 2]), 0, 10.4, 0.4), DYE.cream),
    dyed(shifted(spun(1, 16, [1.98, 0.45, 1.93, 1.1, 1.8, 1.15]), 0, 10.4, 0.4), DYE.walnut),
  ]);
/** What he holds up: a ten, or nothing at all. */
function card(kind: boolean): Mesh {
  const nought = (x: number) =>
    dyed(limb(Array.from({ length: 13 }, (_, i): Vec3 => [x + 0.95 * Math.cos((i / 12) * TAU), 1.45 * Math.sin((i / 12) * TAU), 0.55]), 0.3, 6), DYE.ink); // prettier-ignore
  return mergeMeshes([
    dyed(limb([[0, -7, 0], [0, -2, 0]], 0.32, 7), DYE.pine), // prettier-ignore
    dyed(shifted(ball(0.95, 0.8, 0.8, 10), 0, -6, 0.2), darker(HIDE, 0.8)),
    dyed(blocked(6.2, 4.9, 0, 0.4, 0.4), kind ? DYE.ivory : [0.86, 0.72, 0.66]),
    ...(kind ? [nought(1.25), dyed(limb([[-1.9, 0.8, 0.55], [-1.2, 1.5, 0.55], [-1.2, -1.5, 0.55]], 0.3, 6), DYE.ink)] : [nought(0)]), // prettier-ignore
  ]);
}

// ---- the ice, and what is under it ----

/** Bergs along the sea behind it all. */
const bergs = (): Mesh[] =>
  (
    [
      [-22, 5, 15.5],
      [-10, 4.4, 13],
      [3, 5.6, 16.4],
      [14.5, 3.6, 12.6],
      [23, 5, 15],
    ] as const
  ).map(([x, w, y], i) => {
    // prettier-ignore
    const line: Vec2[] = [[x - w, 9], [x - 0.7 * w, y - 2.6], [x - 0.2 * w, y], [x + 0.3 * w, y - 1.2], [x + 0.6 * w, y - 3], [x + w, 9]]; // prettier-ignore
    return faded(carved(line, 0.1, 0.3, { edge: 0.2, swell: 0, steps: 1 }), 1, 9, y, darker(BERG, 0.75), i % 2 ? SNOW : darker(SNOW, 0.85)); // prettier-ignore
  });
/** The ice on one side of the hole: its top, which goes up to the back so that it is seen, and its front, which is cut. */
function floe(s: 1 | -1): Mesh[] {
  const long = WIDE / 2 - HOLE,
    x = s * (HOLE + long / 2),
    deep = FACE / Math.cos(Math.atan(RAKE)),
    top = floorAt(FACE);
  return [
    shifted(tipped(dyed(blocked(long, deep, -0.5, 0.5, 0.15), SNOW), 0, -Math.atan2(1, RAKE)), x, floorAt(FACE / 2), FACE / 2), // prettier-ignore
    faded(plank(x, top - THICK / 2, long, THICK, FACE - 1.2, 1.2), 1, top - THICK, top, darker(BERG, 0.7), SNOW),
    // where it has broken, at the hole, and what hangs down from it
    dyed(shifted(blocked(1.3, THICK + 0.5, FACE - 0.9, 1.1, 0.4), s * (HOLE + 0.5), top - THICK / 2 + 0.1), SNOW),
    ...Array.from({ length: 7 }, (_, i) => {
      const at = s * (HOLE + 1.4 + i * 3.1),
        hangs = 0.7 + 1.1 * ((i * 0.618) % 1);
      return dyed(limb([[at, top - THICK + 0.3, FACE - 0.6], [at + 0.1, top - THICK - hangs, FACE - 0.6]], [0.5, 0.08], 6), BERG); // prettier-ignore
    }),
    // the way that each row goes along it
    ...LANES.map((z) => shifted(dyed(plank(0, 0, long, 0.5, 0, 0.1), BERG), x, floorAt(z) + 0.05, z + 0.3)),
  ];
}
/** The sea, the bed of it, and what is at home there. */
const sea = (): Mesh[] => [
  faded(plank(0, 1, WIDE, 13, 0.1, 0.3), 1, FOOT, 7, darker(SEA, 0.45), darker(SEA, 2.1)),
  // the ice behind the hole, down to the water
  faded(plank(0, 7.1, 2 * HOLE + 1, 3.8, 0.3, 0.5), 1, 5.2, 9, BERG, SNOW),
  dyed(shifted(blocked(WIDE, 1.1, 0.4, 7.6, 0.4), 0, FOOT + 0.05), [0.5, 0.4, 0.24]),
  ...[-9, 2.5, 11].map((x, i) => dyed(shifted(ball(1.1 + 0.3 * i, 0.6, 0.7, 10), x, FOOT + 0.8, 7.4 - i), DYE.stone)),
];
/** What there is at the end where they come from, or go to, under the ice: rocks, with weed on them. */
const rocks = (): Mesh =>
  mergeMeshes([
    each(9, (i) => dyed(shifted(ball(2.3 - 0.12 * i, 1.9 - 0.1 * i, 1.1, 10), 25.4 - 5.4 * ((i * 0.618) % 1), FOOT + 0.6 + 0.72 * i, 8.4), darker(DYE.stone, 0.6 + 0.5 * ((i * 0.37) % 1)))), // prettier-ignore
    each(7, (i) => {
      const x = 18.6 + i * 1.15,
        high = 4 + 2.6 * ((i * 0.618) % 1);
      return dyed(limb([[x, FOOT, 9.4], [x + 0.7, FOOT + high * 0.35, 9.5], [x - 0.4, FOOT + high * 0.7, 9.5], [x + 0.5, FOOT + high, 9.5]], [0.5, 0.42, 0.34, 0.1], 6), darker(WEED, 1 + 1.4 * ((i * 0.37) % 1))); // prettier-ignore
    }),
  ]);
/** And on it: as much as is to be seen of a house of snow, that they are at home in. */
const house = (): Mesh => {
  const y = floorAt(8) - 0.4,
    r = 7.4,
    at = (a: number, up: number): Vec3 => [-(r + 0.05) * Math.cos(a) * Math.cos(up), 9.6 * Math.sin(up), 2 * Math.cos(up) * Math.sin(a)]; // prettier-ignore
  return shifted(
    half(
      mergeMeshes([
        dyed(
          sized(spun(1, 26, [r, 0, r * 0.95, 3, r * 0.79, 5.9, r * 0.53, 8.15, r * 0.25, 9.3, 0, 9.6]), 1, 1, 2 / r),
          SNOW,
        ),
        // the blocks of it
        ...[0.32, 0.7, 1.05].map((up) =>
          dyed(
            limb(
              [0.1, 0.5, 0.9, 1.3, 1.57].map((a) => at(a, up)),
              0.12,
              4,
            ),
            BERG,
          ),
        ),
        ...[[0.45, 0, 0.32], [1, 0, 0.32], [0.75, 0.32, 0.7], [1.3, 0.32, 0.7], [0.6, 0.7, 1.05]].map(([a, from, to]) => dyed(limb([at(a, from), at(a, to)], 0.12, 4), BERG)), // prettier-ignore
      ]),
      -1,
    ),
    26,
    y,
    8.2,
  );
};

/** How far round one is that has come so far, from upright and the way it goes: up out of the water, or in at it head first. */
const upTurn = (come: number) => (Math.PI / 2) * (1 - rise(-UNDER + 1, 1.5, come));
const downTurn = (come: number) => 2.5 * rise(-EDGE + 0.5, 1.2, come) - (2.5 - Math.PI / 2) * rise(1.2, UNDER, come);

export function drawIcehole(level: Level, plan: BridgePlan, put: Put, pool: Make): Write {
  const boards = boardsOf(level, { ...plan, flip: false }, put, pool),
    { set, actor, show, pose } = boards,
    /** Which side of the hole the ice is walked on, which is where the first row goes to. */
    side = plan.ways[0],
    sided = (mesh: Mesh) => (side > 0 ? mesh : mirrored(mesh));
  /** How high the middle of one is, so far to that side of the hole. */
  const heightOf = (i: number, x: number) => {
    const far = side * x,
      up = floorAt(LANES[i]) + STANDS;
    return DEEP[i] + (up - DEEP[i]) * rise(-UNDER, 3, far) + 2.2 * rise(-2.5, 2, far) * (1 - rise(2, EDGE + 0.6, far));
  };

  // ---- what stands still ----

  set(
    MATT,
    faded(plank(0, 15, WIDE, 19, 0, 0.1), 1, 9, 21, LOW, SKY),
    dyed(shifted(ball(2.6, 2.6, 0.2, 18), side * -4, 13), [1, 0.86, 0.56], { glow: 0.3 }),
    ...[...bergs(), ...sea(), ...floe(-1), ...floe(1), sided(house()), mirrored(sided(rocks()))].map((mesh) =>
      trimmed(mesh),
    ),
  );
  set(VARNISH, ...footing(FOOT - 0.4, WIDE, -23.5));
  const light = lampsOf(boards, 5, (i) => [-15 + i * 7.5, 22.4, 1.2], 0.7);

  // ---- what moves ----

  const taken = takes(boards, plan, HAS),
    riding = rides(boards, taken.rows, HAS, LANES, LONG, heightOf),
    rows = WEARS.map((has, i) => {
      const way = plan.ways[i],
        about = (mesh: Mesh) => (way > 0 ? mesh : mirrored(mesh));
      return {
        way,
        lane: LANES[i],
        penguins: actor(trimmed(about(penguin(has, 'glad', !i))), MATT, 3),
        stuck: actor(trimmed(about(penguin(has, 'cross', false))), MATT),
      };
    }),
    judges = [true, false].map((kind) => actor(trimmed(walrus(kind)), MATT)),
    cards = [true, false].map((kind) => actor(trimmed(card(kind)), MATT)),
    drops = actor(dyed(ball(0.5, 0.65, 0.5, 7), FOAM, { glow: 0.2 }), MATT, DROPS + 1),
    froth = actor(
      each(7, (i) => dyed(shifted(ball(0.75, 0.42 + 0.14 * (i % 2), 0.6, 8), (i - 3) * 1.15, 0), FOAM)),
      MATT,
    ),
    shoal = actor(trimmed(fish()), MATT, 4),
    bubbles = actor(metalled(ball(0.3, 0.3, 0.3, 7), DYE.steel), VARNISH, 8);

  return ({ bridge, lamps, calm }) => {
    const { fell, clock, inStep, well, made } = bridge!,
      down = fell.since < SITS;
    /** How far through a splash whoever is in the hole has got. */
    let splash = 0;
    taken.write(bridge!, (i, n, x) => {
      const { way, lane, penguins } = rows[i],
        row = bridge!.rows[i],
        come = way * x,
        up = way === side;
      riding(i, x);
      if (row.isWet(n)) return;
      if (come > -2 && come < 9) splash = (come + 2) / 11;
      // it is on the ice after the hole, or before it
      const walks = up ? rise(4, EDGE + 1, come) : 1 - rise(-EDGE - 1, -4, come);
      if (Math.abs(x) > (walks > 0.5 ? GONE : SUNK)) return;
      const stride = TAU * 5 * (row.gone - n + WAITS),
        turn = up ? upTurn(come) : downTurn(come),
        swims = calm ? 0 : 0.12 * Math.sin(clock * 5 + i * 2) * (1 - walks);
      pose(penguins, x, heightOf(i, x) + 0.3 * walks * Math.abs(Math.sin(stride)) + swims, lane, 0, 0, -way * turn + walks * 0.13 * Math.sin(stride), SMALL); // prettier-ignore
    });

    // ---- two that have met ----

    if (down) {
      const t = calm ? 1 : Math.min(1, fell.since / FALLS),
        goes = rise(SITS - 0.9, SITS, fell.since),
        level = floorAt(6.6);
      rows.forEach(({ way, stuck }, i) => {
        const up = way === side,
          // one comes up into it and the other down, and neither can go on or back
          from = up ? -1.2 : level + STANDS + 3.4,
          held = level - 0.2 + (up ? -0.35 : 0.35) + (calm ? 0 : 0.35 * Math.sin(clock * 9 + i * Math.PI)),
          y = from + (held - from) * t * t * (3 - 2 * t),
          x = -way * (5.6 - 3 * t + 0.1),
          rocks = calm ? 0 : 0.07 * Math.sin(clock * 9 + i * Math.PI);
        // until they let go of each other, and each goes off under the ice the way that it came
        pose(stuck, x - way * 18 * goes * goes, y - 7.2 * rise(0, 0.5, goes), 6.8, 0, 0, way * ((up ? -1.2 : 0.3) * (1 - t) + 0.06 + rocks + 1.4 * goes), SMALL * (1 - 0.25 * goes ** 3)); // prettier-ignore
      });
      splash = t < 1 ? 0.3 * t : fell.since - FALLS < 0.7 ? 0.3 + fell.since - FALLS : 0;
      show(froth, 0, level - 1.4, FACE + 0.6, 0, goes ? 1 - goes : t);
      // what was brought is all over the ice, and it is not dead
      if (t > 0.5 && goes < 0.5) for (const s of [-1, 1]) pose(shoal, s * 8, floorAt(7) + 1 + (calm ? 0 : 1.6 * Math.abs(Math.sin(clock * 6 + s))), 7.4, 0, 0, s * 0.4 + (calm ? 0 : 0.7 * Math.sin(clock * 12 + s))); // prettier-ignore
    }
    if (splash > 0 && !calm)
      for (let k = 0; k < DROPS; k++) {
        const s = k % 2 ? 1 : -1,
          far = 1 + 3 * ((k * 0.618) % 1),
          high = 6 + 10 * ((k * k * 0.29) % 1);
        show(drops, s * (1.2 + far * splash * 1.5), 6 + high * splash * (1 - splash) - 1.5 * splash, 7.6, 0, 1.15 - 0.6 * splash); // prettier-ignore
      }

    // ---- whoever is asked what he thought of it ----

    const kind = !made || (well && !down),
      x = side * -14.6,
      y = floorAt(4.6) - 0.1,
      heaves = calm ? 0 : 0.18 * Math.sin(clock * (kind ? 2.2 : 13)) * (kind || down ? 1 : 0);
    pose(judges[kind ? 0 : 1], x, y + (inStep ? Math.abs(heaves) : 0), 4.6, 0, 0, heaves * 0.12, 0.96);
    if (made && (inStep || !kind || well))
      pose(cards[kind ? 0 : 1], x - side * 6.6, y + 11 + 0.5 * heaves, 6.4, 0, 0, side * 0.1 + 0.3 * heaves);

    // ---- what is at home under it ----

    for (let k = 0; k < 2; k++) {
      const swims = calm ? 0 : clock * 0.5 + k * 2.6;
      pose(shoal, side * (14 + 3.2 * Math.sin(swims) - 2 * k), -1.4 - 1.7 * k + 0.4 * Math.sin(swims * 3), 1.6, 0, 0, 0, 0.8); // prettier-ignore
    }
    for (let k = 0; k < 6; k++) {
      const t = calm ? k / 6 : (clock * 0.35 + k * 0.29) % 1;
      show(bubbles, (k - 2.5) * 5.4 + 0.4 * Math.sin(t * 9 + k), FOOT + 1 + 5.6 * t, 6.8, 0, 0.6 + 0.7 * t);
    }
    light(lamps);
  };
}
