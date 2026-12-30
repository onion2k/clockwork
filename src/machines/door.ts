/**
 * Two rows of waiters and a swing door that lets one through. Each last wheel
 * has a chain to a toothed wheel under the floor, which takes a bar along, and
 * every waiter of its row is on a rod that stands up from that: the blue
 * wheel's are cats, who come out of the kitchen with somebody's dinner, and
 * the yellow one's are pigs, who go in with what is to be washed. Two that
 * meet have the door in the face from either side: what they had goes up, and
 * comes down on their heads, and whoever was to have had it looks on.
 */
import type { Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { FALLS, GORGE, SITS, WAITS } from '../bridge';
import { ball, blocked, darker, DYE, dyed, faded, limb, MATT, metalled, rise, shifted, sized, tipped, VARNISH, type Dye } from '../carve'; // prettier-ignore
import { each } from '../craft';
import { barsOf, HERD, type BridgePlan, type Level } from '../level';
import { flame, IRON, plank, spun, trimmed } from './bakery';
import { boardsOf, type Make, type Put, type Write } from './boards';
import { figure, head, type Folk } from './folk';
import { along, footing, lampsOf, PITCH, rack, TOOTH, toothed } from './shafts';

const WIDE = GORGE.w + 1,
  REACH = GORGE.w / 2,
  TAU = Math.PI * 2,
  TEETH = Math.round((TAU * HERD.wheel) / TOOTH);

// ---- where things are, by the rig's own measure and from the middle of the box ----

/** How high the floor is in the middle of it, how far off the back that is, and how much lower for each unit nearer us; and the way each row has along it. */
const PATH = 4.2,
  MIDDLE = 4.4,
  RAKE = 0.65,
  LANES = [5.9, 2.9] as const;
/** The foot of the floor's front, how far off the back that is, and each of the two bars. */
const FOOT = -4.4,
  FACE = 8.2,
  BARS = [7, 8.6] as const;
/** How far from the middle one of them is last seen, behind the curtain by then or the cupboard; how far before it one has its plate, and how far out that goes. */
const GONE = 23.6,
  HELD = 3.5,
  DISH = 2.4;
const floorAt = (z: number) => PATH + RAKE * (MIDDLE - z);
/** The door: where it hangs from, off the back, how long and how high it is, and how far round it goes for whoever is through it. */
const HINGE = 1.4,
  LEAF = { long: 7, high: 12.4 },
  SWUNG = 1.25;
/** How long a waiter's legs are, and how far to either side of its middle. */
const HIPS = 2.6,
  LEGS = 1.2;
/** How many plates go up. */
const PLATES = 6;

const GREEN: Dye = [0.03, 0.24, 0.13],
  CHINA: Dye = [0.88, 0.86, 0.8],
  TILE: Dye = [0.62, 0.66, 0.6],
  PAPER: Dye = [0.33, 0.1, 0.17],
  CURTAIN: Dye = [0.1, 0.22, 0.2],
  SAUCE: Dye = [0.62, 0.13, 0.03],
  PASTA: Dye = [0.9, 0.62, 0.2],
  LINEN: Dye = [0.86, 0.82, 0.74];
/** Who is in each row, and what it has on, which is as its own wheel's stone is. */
const ROWS: readonly { readonly who: Folk; readonly fur: Dye; readonly has: Dye }[] = [
  { who: 'cat', fur: [0.075, 0.075, 0.092], has: DYE.blue },
  { who: 'pig', fur: [0.86, 0.42, 0.36], has: DYE.gold },
];
type Waiter = (typeof ROWS)[number];
/** What is between its legs and its head: a waistcoat with brass buttons, and a white front to it. */
const torso = (has: Dye): Mesh =>
  mergeMeshes([
    dyed(shifted(ball(2.3, 2.7, 1.9, 20), 0, 2.9), has),
    dyed(shifted(ball(1.25, 1.9, 0.7, 14), 0, 3.4, 1.42), LINEN),
    ...[1.7, 2.8].map((y) => dyed(shifted(ball(0.3, 0.3, 0.25, 8), 0, y, 1.95), DYE.brass)),
    ...[-1, 1].map((s) => dyed(shifted(ball(0.8, 0.5, 0.35, 8), s * 0.7, 4.9, 2.1), darker(has, 0.35))),
  ]);
/** Its head, and what a cat has that is seen from across a room: whiskers, and a white nose and chin. */
const face = ({ who, fur }: Waiter, mood: 'glad' | 'sorry'): Mesh =>
  who === 'cat'
    ? mergeMeshes([
        head(who, mood, fur),
        ...[-1, 1].map((s) => dyed(shifted(ball(1, 0.85, 0.7, 12), s * 0.62, -1.02, 2.28), LINEN)),
        ...[-1, 1].flatMap((s) => [0, 1].map((k) => dyed(limb([[s * 1.3, -0.9 - 0.35 * k, 2.6], [s * 3.9, -0.5 - 0.9 * k, 2.1]], [0.13, 0.05], 5), LINEN))), // prettier-ignore
        ...[-1, 1].map((s) =>
          dyed(shifted(tipped(ball(0.6, 1.1, 0.3, 5), 2, s * -0.35), s * 2, 2.5, 0.45), [0.6, 0.28, 0.27]),
        ),
      ])
    : head(who, mood, fur);

// ---- a waiter, who looks at us over a shoulder and stands on its legs ----

/** All of one but its legs: turned a little the way it goes, for its face to be seen, with an arm up under what it has. */
function waiter(row: Waiter, way: number): Mesh {
  const { fur, has } = row;
  const turned = (mesh: Mesh, by: number) => tipped(mesh, 1, way * by);
  return mergeMeshes([
    turned(torso(has), 0.75),
    turned(shifted(face(row, 'glad'), 0, 7.4), 0.55),
    // a tail behind it: a long one that is up, or a curl
    ...(row.who === 'cat'
      ? [dyed(limb([[way * -1.6, 1.6, -0.6], [way * -3.6, 1.4, -0.8], [way * -4.3, 3.4, -0.8], [way * -3.7, 5, -0.8]], [0.5, 0.48, 0.45, 0.3], 9), fur)] // prettier-ignore
      : [dyed(limb([[way * -2, 1.8, 0], [way * -3, 2.2, 0.4], [way * -2.7, 3, 0], [way * -3.4, 3.1, -0.3]], 0.28, 7), darker(fur, 0.85))]), // prettier-ignore
    // the arm that is up, before it, and the glove that is flat under the plate
    dyed(limb([[way * 1.2, 4.2, 1.4], [way * 2.9, 3.9, 2], [way * HELD, 6, 1.8]], [0.85, 0.72, 0.55], 8), darker(has, 0.85)), // prettier-ignore
    dyed(shifted(ball(0.95, 0.45, 0.85, 10), way * HELD, 6.6, 1.8), LINEN),
    // and a cloth over the other
    dyed(shifted(blocked(1.5, 3, 0, 0.5, 0.2), way * -1.7, 2.6, 1.9), LINEN),
  ]);
}
const leg = (far: boolean): Mesh =>
  mergeMeshes([
    dyed(limb([[0, 0.4, 0], [0, -1.2, 0], [0, -2.1, 0]], [0.85, 0.7, 0.6], 9), darker(DYE.ink, far ? 1 : 2.4)), // prettier-ignore
    dyed(shifted(ball(1.1, 0.5, 0.8, 10), 0.35, -2.3), DYE.ink, { rough: 0.4 }),
  ]);
const dish = (r = DISH, around = 16): Mesh =>
  dyed(spun(1, around, [0, 0, r * 0.55, 0, r, 0.5, r, 0.7, r * 0.5, 0.3, 0, 0.3]), CHINA, { rough: 0.45 });
/** A dinner: a heap of spaghetti with a ball on the top of it. */
const heap = (): Mesh =>
  mergeMeshes([
    dyed(ball(1.95, 1.35, 1.9, 12), PASTA),
    each(7, (i) => {
      const a = (i / 7) * TAU,
        r = 1.7;
      return dyed(limb([[r * Math.cos(a), 0.1, r * Math.sin(a)], [r * 0.8 * Math.cos(a + 0.7), 0.95, r * 0.8 * Math.sin(a + 0.7)], [0.5 * Math.cos(a + 1.5), 1.35, 0.5 * Math.sin(a + 1.5)]], 0.32, 5), darker(PASTA, 0.82 + 0.3 * (i % 2))); // prettier-ignore
    }),
    dyed(shifted(ball(1.15, 0.55, 1.1, 12), 0, 1.2), SAUCE),
    dyed(shifted(ball(0.75, 0.7, 0.75, 12), 0.1, 1.85), [0.23, 0.085, 0.035]),
  ]);
/** What comes back: plates in a pile, none of them quite over the one under it, and a bone on the top. */
const pile = (): Mesh =>
  mergeMeshes([
    ...Array.from({ length: 5 }, (_, i) =>
      shifted(dish(2.3, 14), 0.35 * Math.sin(i * 2.2), i * 0.75, 0.2 * Math.cos(i * 3)),
    ),
    dyed(limb([[-1.4, 4.2, 0], [0, 4.35, 0], [1.4, 4.2, 0]], 0.3, 7), DYE.ivory), // prettier-ignore
    ...[-1, 1].flatMap((s) =>
      [-1, 1].map((k) => dyed(shifted(ball(0.42, 0.42, 0.42, 8), s * 1.6, 4.25 + k * 0.34), DYE.ivory)),
    ),
  ]);

/** One that has had the door in its face: sat on the floor, with its feet out to us and what was on the plate over its head. */
function floored(row: Waiter, way: number): Mesh {
  const { has } = row,
    cat = row.who === 'cat';
  return mergeMeshes([
    ...[-1, 1].flatMap((s) => [
      dyed(limb([[s * 1.2, 0.9, 0.8], [s * 2, 0.8, 2.4], [s * 2.3, 0.75, 3.4]], [0.95, 0.8, 0.7], 9), darker(DYE.ink, 2.4)), // prettier-ignore
      dyed(shifted(ball(0.85, 1.15, 0.6, 10), s * 2.4, 1.2, 3.9), DYE.ink, { rough: 0.4 }),
      // its hands are down on either side of it
      dyed(limb([[s * 1.8, 3.9, 0.4], [s * 3.3, 2.7, 0.8], [s * 3.5, 1, 1.1]], [0.85, 0.72, 0.55], 9), darker(has, 0.85)), // prettier-ignore
      dyed(shifted(ball(0.8, 0.6, 0.8, 9), s * 3.5, 0.6, 1.2), LINEN),
    ]),
    torso(has),
    shifted(tipped(face(row, 'sorry'), 2, way * 0.16), 0, 7.2),
    ...(cat
      ? [
          // the spaghetti, and what of it hangs down over its ears
          shifted(tipped(heap(), 2, way * 0.2), 0, 9.3, 0.4),
          each(8, (i) => {
            const s = i % 2 ? 1 : -1,
              x = s * (1.4 + 0.42 * (i >> 1)),
              long = 2.6 + 1.5 * ((i * 0.618) % 1);
            const path: Vec3[] = [[x * 0.7, 9.8, 1.5], [x * 1.05, 9, 2.4], [x * 1.1, 9 - long, 2.6 - 0.2 * (i >> 1)]]; // prettier-ignore
            return dyed(limb(path, 0.27, 5), darker(PASTA, 0.85 + 0.25 * (i % 3)));
          }),
        ]
      : [shifted(tipped(dish(3), 2, way * 0.35), 0, 9.6, 0.3), shifted(tipped(dish(2.6), 2, way * -0.25), way * -0.4, 10.3, 0.3)]), // prettier-ignore
  ]);
}

// ---- the two rooms ----

/** The kitchen, on the left: tiles, a shelf of pans, and a stove with something on it. */
function kitchen(): Mesh[] {
  const x = -REACH / 2 - 0.5;
  return [
    faded(plank(x, 13, REACH + 1, 24, 0, 0.1), 1, 3, 23, darker(TILE, 0.75), TILE),
    each(24, (i) => dyed(plank(-25 + (i % 8) * 3.2 + (i >> 3) * 0.02, 15.4 + (i >> 3) * 2.6, 3, 2.4, 0.1, 0.16), darker(TILE, 1.15 + 0.12 * ((i * 0.618) % 1)))), // prettier-ignore
    // the stove
    dyed(shifted(blocked(10.4, 8.4, 0.2, 1.6, 0.4), -17.6, 9.4), IRON),
    dyed(shifted(blocked(6.4, 3.6, 1.7, 0.4, 0.3), -17.6, 8.4), darker(IRON, 0.5)),
    ...[-1, 0, 1].map((k) => metalled(shifted(ball(0.42, 0.42, 0.4, 9), -17.6 + k * 2.6, 12.1, 2), DYE.brass)),
    dyed(shifted(blocked(11, 0.8, 0.2, 2.4, 0.2), -17.6, 13.8), darker(DYE.steel, 0.5)),
    // the pot on it
    metalled(shifted(spun(1, 20, [0, 0, 2.5, 0, 2.6, 0.4, 2.6, 3.4, 2.8, 3.6, 0, 3.7]), -19, 14.2, 1.7), DYE.copper),
    metalled(shifted(spun(1, 20, [0, 0, 1.9, 0, 2.2, 1.5, 0, 1.5]), -14.2, 14.2, 1.7), DYE.steel),
    metalled(limb([[-12.2, 15.3, 1.7], [-10.4, 15.7, 1.7], [-9.2, 15.8, 1.7]], 0.3, 7), DYE.steel), // prettier-ignore
    // and what hangs over it
    dyed(shifted(blocked(17, 0.5, 0.2, 0.9, 0.15), -13.6, 21.2), DYE.iron),
    ...[-20.4, -16.8, -13.4, -10, -7].flatMap((at, i) => [
      metalled(limb([[at, 21.4, 1.1], [at, 19.6, 1.1], [at, 18.6, 1]], 0.2, 6), DYE.steel), // prettier-ignore
      i % 2
        ? metalled(shifted(ball(0.75, 0.75, 0.55, 12), at, 18, 0.9), DYE.steel)
        : metalled(shifted(spun(2, 18, [0, 0, 1.2, 0, 1.6, 0.8, 1.45, 0.8, 1.05, 0.25, 0, 0.25]), at, 17.4, 0.5), DYE.copper), // prettier-ignore
    ]),
  ];
}
/** The room that is dined in, on the right: a paper with a stripe, a dado, a picture, and a table with somebody at it. */
function dining(): Mesh[] {
  const x = REACH / 2 + 0.5;
  return [
    faded(plank(x, 13, REACH + 1, 24, 0, 0.1), 1, 3, 23, darker(PAPER, 0.7), PAPER),
    each(6, (i) => dyed(plank(3.4 + i * 4.2, 14, 1.5, 20, 0.1, 0.08), darker(PAPER, 1.7))),
    dyed(plank(x, 7.6, REACH + 1, 5.2, 0.1, 0.35), DYE.walnut),
    dyed(plank(x, 10.4, REACH + 1, 0.6, 0.1, 0.7), DYE.oak),
    metalled(shifted(blocked(6.4, 5, 0.2, 0.5, 0.3), 7.4, 16.6), DYE.brass),
    dyed(plank(7.4, 16.6, 5, 3.6, 0.6, 0.2), [0.2, 0.36, 0.42]),
    dyed(shifted(ball(1.2, 0.7, 0.2, 10), 7.4, 16.3, 0.8), [0.8, 0.5, 0.2]),
  ];
}
/** The floor of both: boards on the one side and squares on the other, and its front, which the bars go under. */
function floors(): Mesh[] {
  const deep = FACE / Math.cos(Math.atan(RAKE)),
    slope = (mesh: Mesh, x: number) => shifted(tipped(mesh, 0, -Math.atan2(1, RAKE)), x, floorAt(FACE / 2), FACE / 2);
  const half = WIDE / 2;
  return [
    slope(dyed(blocked(half, deep, -0.5, 0.5, 0.05), [0.42, 0.42, 0.4]), -half / 2),
    slope(
      each(20, (i) => dyed(plank(-half / 2 + 1.35 + (((i >> 2) * 5.3 + ((i & 1) ^ 0) * 2.65) % half), -deep / 2 + 1.25 + (i % 4) * 2.4, 2.6, 2.35, 0, 0.06), [0.09, 0.1, 0.1])), // prettier-ignore
      -half / 2,
    ),
    slope(dyed(blocked(half, deep, -0.5, 0.5, 0.05), darker(DYE.oak, 0.8)), half / 2),
    slope(each(4, (i) => dyed(plank(0, -deep / 2 + 1.4 + i * 2.45, half, 0.16, 0, 0.05), darker(DYE.oak, 0.35))), half / 2), // prettier-ignore
    ...LANES.map((z) => shifted(dyed(plank(0, 0, WIDE, 0.7, 0, 0.12), DYE.ink), 0, floorAt(z) + 0.1, z + 0.35)),
    faded(plank(0, (floorAt(FACE) + FOOT) / 2, WIDE, floorAt(FACE) - FOOT, FACE - 1, 1), 1, FOOT, 1.6, darker(DYE.walnut, 0.4), DYE.walnut), // prettier-ignore
    dyed(plank(0, floorAt(FACE) - 0.3, WIDE, 0.7, FACE - 0.4, 0.8), DYE.oak),
    ...Array.from({ length: 6 }, (_, i) => dyed(shifted(blocked(7.4, 3.2, FACE - 0.1, 0.3, 0.25), -21.5 + i * 8.6, -1.6), darker(DYE.walnut, 1.5))), // prettier-ignore
  ];
}
/** What they come out from behind and go in behind: a cupboard at the kitchen's end, and a curtain at the other, which hangs in folds and is caught up by a cord. */
const ends = (): Mesh[] => [
  dyed(shifted(blocked(5.4, 21, 9.4, 1.2, 0.3), -25.4, 13, -0.6), darker(DYE.pine, 0.8)),
  ...[8.2, 17.4].map((y) => dyed(shifted(blocked(3.6, y > 9 ? 9.4 : 7, 10.5, 0.35, 0.25), -25.2, y, -0.6), DYE.pine)),
  dyed(shifted(ball(0.5, 0.5, 0.5, 9), -23.9, 12.2, 10.1), DYE.brass),
  ...Array.from({ length: 5 }, (_, i) => {
    const x = 22.9 + i * 1.15;
    return dyed(limb([[x, 23, 9.3], [x + 0.2, 14.5, 9.4], [x + 0.9 + 0.1 * i, 9.6, 9.5], [x + 0.2, 6.6, 9.5], [x - 0.2, 2.6, 9.4]], [0.95, 0.95, 0.7, 0.9, 1.05], 8), i % 2 ? CURTAIN : darker(CURTAIN, 0.72)); // prettier-ignore
  }),
  dyed(limb([[23.2, 9.4, 10.2], [25.6, 9.8, 10.3], [28, 10.4, 10.2]], 0.34, 6), DYE.brass), // prettier-ignore
];
/** The wall between them, which is cut through where we look at it: a post at the back that the door hangs from, and what is over it. */
const between = (): Mesh[] => [
  dyed(shifted(blocked(1.8, 21, 0, HINGE, 0.2), 0, 13), DYE.ivory),
  dyed(shifted(blocked(2, 3.6, HINGE, 6, 0.3), 0, 20.8), DYE.walnut),
];
/** The door, from its hinge on nought out toward us, and as high as it is: green cloth with brass nails, a round window, and brass where it is pushed. */
function leaf(): Mesh {
  const { long, high } = LEAF,
    face = (s: number) => {
      const out = (mesh: Mesh) => shifted(tipped(mesh, 1, (s * Math.PI) / 2), s * 0.4, 0, 0);
      const at = (z: number) => -s * z;
      return [
        dyed(out(shifted(spun(2, 20, [1.1, 0, 1.75, 0, 1.75, 0.3, 1.45, 0.45, 1.1, 0.2]), at(long / 2), high * 0.74)), DYE.brass), // prettier-ignore
        dyed(out(shifted(ball(1.2, 1.2, 0.12, 16), at(long / 2), high * 0.74)), [0.62, 0.74, 0.72]),
        dyed(out(plank(at(long / 2), 1.2, long - 0.9, 1.7, 0, 0.16)), DYE.brass),
        dyed(out(plank(at(long - 1.2), high * 0.42, 1.1, 3, 0, 0.18)), DYE.brass),
      ];
    };
  return mergeMeshes([
    dyed(shifted(tipped(blocked(long, high, -0.4, 0.8, 0.12), 1, Math.PI / 2), 0, high / 2, long / 2), GREEN),
    ...face(1),
    ...face(-1),
  ]);
}

/** Whoever is waiting for dinner, at a table with a cloth on it: a big one, in a napkin. */
const table = (): Mesh[] => [
  dyed(shifted(spun(1, 24, [0, -3.4, 4.7, -3.4, 4.4, -0.3, 3.7, 0, 0, 0]), 0, 0), LINEN),
  dyed(shifted(dish(1.5), 0, 0.05, 1.7), CHINA),
  metalled(shifted(spun(1, 10, [0, 0, 0.7, 0, 0.25, 0.4, 0.2, 1.7, 0, 1.7]), 3, 0, 0.6), DYE.brass),
  dyed(shifted(ball(0.32, 0.85, 0.32, 8), 3, 2.1, 0.6), LINEN),
];
const DINER = { x: 17.9, y: floorAt(1) + 3.8, z: 1.75, large: 1.22 } as const;

export function drawDoor(level: Level, plan: BridgePlan, put: Put, pool: Make): Write {
  const boards = boardsOf(level, { ...plan, flip: false }, put, pool),
    { set, actor, show, pose } = boards,
    bars = barsOf(plan);

  // ---- what stands still ----

  set(
    MATT,
    ...[...kitchen(), ...dining(), ...floors(), ...between(), ...ends()].map((mesh) => trimmed(mesh)),
    // it is against the wall, and so not as deep as it is wide
    ...table().map((mesh) => shifted(sized(mesh, 1, 1, 0.6), DINER.x, DINER.y, DINER.z + 1.35)),
  );
  set(VARNISH, ...footing(FOOT - 0.4, WIDE, GORGE.foot));
  const light = lampsOf(boards, 5, (i) => [-15 + i * 7.5, 22.2, 8.9], 0.7);

  // ---- what moves ----

  const rows = ROWS.map((row, i) => {
    const way = plan.ways[i],
      { bar } = bars[i],
      z = BARS[i],
      lane = LANES[i],
      path = floorAt(lane),
      teeth = rack(z, 1.5, row.has),
      long = path + 1.7 - bar;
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
      rods: actor(
        mergeMeshes([
          dyed(shifted(spun(1, 12, [0.62, 0, 0.62, long, 0, long]), 0, bar, lane), row.has),
          dyed(plank(0, bar + (plan.over[i] ? -1.4 : 1.4), 2.6, 1.1, lane - 0.3, z - lane + 0.5), row.has),
        ]),
        VARNISH,
        3,
      ),
      waiters: actor(trimmed(waiter(row, way)), MATT, 3),
      legs: [false, true].map((far) => actor(trimmed(leg(far)), MATT, 3)),
      loads: actor(trimmed(i ? pile() : mergeMeshes([dish(), shifted(heap(), 0, 0.5)])), MATT, 3),
      floored: actor(trimmed(floored(row, way)), MATT),
    };
  });
  const door = actor(leaf(), MATT),
    plates = actor(dish(1.9), MATT, PLATES),
    fires = actor(flame(), MATT, 2),
    diners = (['glad', 'startled', 'sorry'] as const).map((mood) => actor(trimmed(figure('badger', mood)), MATT)),
    forks = actor(mergeMeshes([metalled(limb([[0, -1.6, 0], [0, 1.2, 0]], 0.2, 6), DYE.steel), metalled(shifted(blocked(1, 1.3, -0.12, 0.25, 0.1), 0, 1.8), DYE.steel)]), VARNISH, 2); // prettier-ignore

  return ({ bridge, lamps, calm }) => {
    const { fell, clock, inStep, well, made } = bridge!,
      down = fell.since < SITS;
    // how far round the door is: with whoever is in it, and after them with a swing or two
    let swung = 0;
    rows.forEach(({ way, z, lane, path, bar, axle, over, teeth, wheel, rods, waiters, legs, loads }, i) => {
      const row = bridge!.rows[i],
        gone = way * row.gone * HERD.apart,
        x0 = -way * HERD.aside,
        up = over ? -1 : 1;
      along(REACH, 0, gone / PITCH, (x) => show(teeth, x, bar), TOOTH);
      show(wheel, x0, axle, z, up * (Math.PI / 2 - (gone - x0) / HERD.wheel) + TAU / (2 * TEETH));

      for (let n = row.first - 1; n <= row.first + 1; n++) {
        const x = gone - way * n * HERD.apart;
        if (Math.abs(x) > REACH + 2) continue;
        show(rods, x, 0);
        if (row.isWet(n)) continue;
        // it is pushed as they come to it, and swings back behind them
        const past = way * x;
        if (past > -5.4 && past < 12) {
          const push = rise(-5.4, 0.5, past),
            back = Math.max(0, past - 2.5) / 9.5;
          swung += way * SWUNG * push * (back ? Math.cos(back * 7.5) * (1 - back) : 1);
        }
        if (Math.abs(x) > GONE) continue;
        const stride = TAU * 4 * (row.gone - n + WAITS),
          y = path + HIPS + 0.4 * Math.abs(Math.sin(stride)),
          lean = way * -0.04 * Math.sin(stride);
        pose(waiters, x, y, lane, 0, 0, lean);
        pose(loads, x + way * HELD, y + 7, lane + 1.8, 0, 0, way * 0.07 * Math.sin(stride));
        legs.forEach((pool, far) => {
          show(pool, x + way * (far ? 0.3 : -0.3), y - 0.3, lane + (far ? -LEGS : LEGS), way * 0.6 * Math.sin(stride + far * Math.PI)); // prettier-ignore
        });
      }
    });

    // ---- two that have met ----

    if (down) {
      const t = calm ? 1 : Math.min(1, fell.since / FALLS),
        goes = rise(SITS - 0.8, SITS, fell.since);
      // it is hit from both sides, and shakes
      swung = calm ? 0 : 0.35 * Math.sin(fell.since * 26) * Math.exp(-fell.since * 2.6);
      rows.forEach(({ way, floored: sat }, i) => {
        const x = -way * (3.4 + 2.4 * t * (2 - t) + 18.4 * goes * goes),
          y = floorAt(6.4) + 3.4 * t * (1 - t);
        pose(sat, x, y, 6.2, 0, 0, way * (0.5 * (1 - t) + 0.03 * Math.sin(clock * 3 + i * 2)), 1 - 0.3 * goes ** 3); // prettier-ignore
      });
      for (let k = 0; k < PLATES && !calm; k++) {
        const s = k % 2 ? 1 : -1,
          j = k >> 1,
          late = (fell.since - 0.11 * j) / (1 + 0.12 * j);
        if (late <= 0 || late >= 1) continue;
        // up and out to three places on either side, over and over, and down again behind them
        pose(plates, s * (2 + 3.6 * j + (1 + 4 * j) * late), 12.5 + (30 - 7 * j) * late * (1 - late) - 7 * late, 7.8 - 0.8 * j, 1.1 + s * 5 * late, 0, s * (0.5 + 4 * late)); // prettier-ignore
      }
    }
    pose(door, 0, floorAt(HINGE + LEAF.long) - 0.1 + 1.2, HINGE, 0, swung);

    // ---- who it is all for ----

    const mood = down ? (fell.since < 1.3 ? 1 : 2) : made && !well ? 2 : 0,
      bob = calm || !inStep ? 0 : 0.25 * Math.abs(Math.sin(clock * 3.2));
    pose(diners[mood], DINER.x, DINER.y - 2.4 + bob, DINER.z, mood === 1 ? 0.06 : 0, -0.15, 0, DINER.large);
    if (!mood) for (const s of [-1, 1]) show(forks, DINER.x + s * 5.2, DINER.y + 7 + bob, DINER.z + 1, 0, DINER.large);
    for (const k of [0, 1]) show(fires, -19 + k * 4.8, 14, 1.9, 0, 0.32 + 0.05 * Math.sin(clock * 9 + k * 2));
    light(lamps);
  };
}
