/**
 * Two rows of robins and a chick with one mouth. Each last wheel takes a row
 * along a bough, with a worm to every one of them, and each goes up over the
 * nest as its rail does and off above whoever is waiting at the other side.
 * Two that come at once have their heads together over it: they are down on
 * the bough and seeing stars, both worms are gone, and the chick has had none.
 */
import type { Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { FALLS, SITS } from '../bridge';
import { ball, darker, DYE, dyed, faded, limb, MATT, rise, shifted, sized, tipped, VARNISH, type Dye } from '../carve'; // prettier-ignore
import { cut, each, mirrored } from '../craft';
import type { BridgePlan, Level } from '../level';
import { plank, spun, trimmed } from './bakery';
import { boardsOf, type Make, type Put, type Write } from './boards';
import { footing, lampsOf } from './shafts';
import { FOOT, rides, takes, WIDE } from './taken';

const TAU = Math.PI * 2;

// ---- where things are, by the rig's own measure and from the middle of the box ----

/** How high the top of the bough is, and the middle of a robin that is on it, and of one that is over the nest. */
const BOUGH = 4.2,
  PERCH = 7,
  OVER = 15.9;
/** How far off the back each row is, behind the nest. The one that goes off is over the one that waits, so they need not be far apart. */
const LANES = [3.4, 1.9] as const;
/** How large one is, for how it is carved. */
const SMALL = 0.9;
/** How far short of the middle one leaves the bough, and is as high as it goes. */
const LEAVES = 12.4,
  THERE = 3.6;
/** How far from the middle one of them is last seen, behind the leaves. */
const GONE = 21.2;
/** How long a rod is, from its roller up into whoever it has. */
const LONG = 23.6;
/** How high the rim of the nest is, and where the chick is in it. */
const RIM = 6.4,
  CHICK = { y: 9, z: 4.8, large: 1.14 };
const STARS = 6,
  TEARS = 8;
/** How high one is that has come so far, by where the middle is. */
const heightOf = (come: number) => PERCH + (OVER - PERCH) * rise(-LEAVES, -THERE, come);

const BARK: Dye = [0.2, 0.105, 0.055],
  STRAW: Dye = [0.5, 0.31, 0.12],
  BACK: Dye = [0.2, 0.105, 0.05],
  BREAST: Dye = [0.86, 0.25, 0.035],
  BELLY: Dye = [0.82, 0.76, 0.66],
  WORM: Dye = [0.74, 0.3, 0.34],
  DOWN: Dye = [0.62, 0.6, 0.62],
  BILL: Dye = [0.95, 0.6, 0.06],
  GULLET: Dye = [0.5, 0.05, 0.03],
  LEAF: Dye = [0.1, 0.27, 0.05],
  PETAL: Dye = [0.9, 0.62, 0.66],
  LOW: Dye = [0.95, 0.88, 0.6],
  SKY: Dye = [0.32, 0.72, 0.84];
/** What each row is taken by, and what it has on, which is as its own wheel's stone is. */
const HAS = [DYE.blue, DYE.gold] as const,
  WEARS = [DYE.blue, [0.96, 0.5, 0.02]] as const;

// ---- a robin, who looks to the right and is about its own middle ----

const eye = (x: number, y: number, z: number, r: number): Mesh[] => [
  dyed(shifted(ball(r, r * 1.1, r * 0.6, 10), x, y, z), [0.95, 0.94, 0.9], { rough: 0.6 }),
  dyed(shifted(ball(r * 0.58, r * 0.68, r * 0.45, 8), x + r * 0.22, y, z + r * 0.42), DYE.ink, { rough: 0.3 }),
];
/** A knitted hat, with what it is turned up at and a bob to it, on nought. */
const hat = (has: Dye): Mesh =>
  mergeMeshes([
    dyed(spun(1, 14, [1.75, 0, 1.6, 0.9, 1.05, 1.75, 0, 2.05]), has),
    dyed(spun(1, 14, [1.6, -0.35, 2, -0.2, 2, 0.45, 1.6, 0.55]), darker(has, 1.5)),
    dyed(shifted(ball(0.75, 0.75, 0.75, 10), 0, 2.4), DYE.cream),
  ]);
const robin = (has: Dye): Mesh =>
  mergeMeshes([
    dyed(limb([[-3.1, -0.1, 0], [-1.2, 0.1, 0], [1.2, 0.3, 0], [2.4, 1, 0]], [1.2, 2.25, 2.25, 1.5], 14), BACK), // prettier-ignore
    dyed(shifted(ball(2.1, 1.7, 1.75, 11), -0.4, -0.75), BELLY),
    dyed(shifted(ball(1.75, 1.75, 1.95, 12), 1.35, -0.05), BREAST),
    // a jersey, which is how it is told whose it is from across a room
    dyed(shifted(tipped(spun(0, 16, [2.2, -1.3, 2.45, -1, 2.5, 0.2, 2.2, 0.6]), 2, 0.1), -0.7, 0.05), has),
    dyed(limb([[-2.8, 0.1, 0], [-4.4, 0.6, 0], [-5.6, 1.1, 0]], [0.85, 0.6, 0.75], 7), darker(BACK, 0.7)), // prettier-ignore
    // its head, and as much of that as is the colour of its breast
    dyed(shifted(ball(1.95, 1.85, 1.85, 13), 2.7, 2.4), BACK),
    dyed(shifted(ball(1.45, 1.4, 1.72, 14), 3.25, 2), BREAST),
    dyed(limb([[4.3, 2.2, 0], [5.4, 2, 0]], [0.55, 0.12], 7), DYE.ink), // prettier-ignore
    ...eye(3.4, 2.85, 1.35, 0.62),
    shifted(tipped(hat(has), 2, 0.22), 2.4, 3.5),
    // its legs, which are together in the air and on the bough
    ...[-0.75, 0.75].map((z) => dyed(limb([[-0.2, -2, z], [0, -3, z], [0.7, -3.2, z]], 0.2, 5), darker(BILL, 0.55))), // prettier-ignore
  ]);
/** One of its wings, from where it is joined on, out toward us. */
const wing = (has: Dye): Mesh =>
  mergeMeshes([
    dyed(shifted(tipped(ball(1.5, 0.3, 2, 9), 1, 0.25), -0.4, 0, 1.6), darker(BACK, 1.35)),
    dyed(shifted(ball(0.95, 0.36, 0.8, 8), 0.1, 0.05, 0.6), has),
  ]);
/** One that has had its head knocked: sat on the bough, with its feet out to us, its hat over one eye and its wings down. */
const dazed = (has: Dye, way: number): Mesh =>
  mergeMeshes([
    dyed(ball(2.4, 2.6, 2, 13), BACK),
    dyed(shifted(ball(1.7, 1.9, 1, 14), 0, -0.4, 1.35), BELLY),
    dyed(shifted(ball(1.75, 1.2, 1.2, 14), 0, 1.1, 1.2), BREAST),
    dyed(spun(1, 16, [2.35, -1.1, 2.6, -0.8, 2.55, 0.4, 2.2, 0.7]), has),
    ...[-1, 1].flatMap((s) => [
      dyed(shifted(tipped(ball(0.7, 1.9, 0.9, 10), 2, s * 0.5), s * 2.7, -0.6, 0.3), darker(BACK, 1.35)),
      dyed(limb([[s * 0.9, -2, 1.2], [s * 1.5, -2.3, 2.6], [s * 1.8, -1.6, 2.9]], 0.24, 5), darker(BILL, 0.7)), // prettier-ignore
    ]),
    tipped(
      mergeMeshes([
        dyed(shifted(ball(2.05, 1.9, 1.85, 13), 0, 3.6), BACK),
        dyed(shifted(ball(1.6, 1.4, 0.9, 14), 0, 3.2, 1.2), BREAST),
        dyed(shifted(tipped(spun(2, 8, [0.5, 0, 0, 1.2]), 0, 0.2), 0, 3, 1.9), DYE.ink),
        // it does not see straight: a cross to each eye
        ...[-1, 1].flatMap((s) => [
          dyed(shifted(ball(0.72, 0.78, 0.35, 10), s * 0.85, 4, 1.75), [0.95, 0.94, 0.9]),
          ...[-1, 1].map((k) => dyed(limb([[s * 0.85 - 0.4, 4 - k * 0.42, 2.15], [s * 0.85 + 0.4, 4 + k * 0.42, 2.15]], 0.14, 5), DYE.ink)), // prettier-ignore
        ]),
        shifted(tipped(hat(has), 2, way * -0.5), way * 0.7, 5),
      ]),
      2,
      way * 0.2,
    ),
  ]);
/** What it has brought, which hangs from nought. */
const worm = (): Mesh =>
  dyed(limb([[-0.9, -0.8, 0], [-0.3, 0.1, 0], [0.5, -0.3, 0], [0.2, -1.4, 0], [0.8, -2.2, 0], [0.5, -3, 0]], [0.3, 0.42, 0.44, 0.44, 0.4, 0.22], 7), WORM); // prettier-ignore

// ---- the chick, who is about the middle of its head ----

const FED = 0,
  WANTS = 1,
  BAWLS = 2;
type State = typeof FED | typeof WANTS | typeof BAWLS;
/** Its bill, open: a cup with a yellow lip, up out of nought, that is seen down into. */
const gape = (r: number): Mesh =>
  mergeMeshes([
    dyed(shifted(ball(r * 0.4, 0.3, r * 0.42, 9), 0, 0.42, r * 0.3), DYE.blush),
    dyed(spun(1, 18, [r * 0.45, -1.3, r * 0.95, 0.5, r, 0.9, r * 0.8, 0.95]), BILL),
    dyed(spun(1, 18, [r * 0.86, 0.95, r * 0.6, 0.35, 0, 0.2]), GULLET),
  ]);
function chick(state: State): Mesh {
  // which way it looks: up at what is coming, or out at everybody
  const back = state === WANTS ? 0.95 : state === BAWLS ? 1.05 : 0;
  return mergeMeshes([
    dyed(shifted(ball(3.4, 2.9, 2.6, 14), 0, -1.6, -0.2), darker(DOWN, 0.85)),
    dyed(ball(3.1, 2.8, 2.5, 18), DOWN),
    // down that nothing will flatten
    ...[-1, 0, 1].map((s) => dyed(limb([[s * 0.8, 2.3, -0.4], [s * 1.5, 3.7, -0.6], [s * 2.2, 4.1, -0.6]], [0.4, 0.28, 0.08], 6), DOWN)), // prettier-ignore
    ...[-1, 1].flatMap((s) => [
      // a wing that is not much of one: out where it wants something, and in where it has had it
      dyed(shifted(tipped(ball(0.7, 1.7, 0.8, 10), 2, s * (state === FED ? 0.35 : 1.9)), s * (state === FED ? 3 : 3.7), state === FED ? -2 : -0.9, 0.4), darker(DOWN, 0.7)), // prettier-ignore
      ...(state === WANTS
        ? eye(s * 2.35, 1.5, 1.35, 0.66)
        : // shut, up in the middle where it is glad and tight where it is not
          [dyed(limb(state === FED ? [[s * 2.1, 0.5, 2], [s * 1.5, 1.15, 2.3], [s * 0.85, 0.6, 2.45]] : [[s * 2.7, 1.5, 1.7], [s * 1.8, 1, 2.2], [s * 2.7, 0.55, 1.8]], 0.2, 6), DYE.ink)]), // prettier-ignore
    ]),
    ...(state === FED
      ? [
          // a wide bill that is shut on it, both cheeks full, and the end of it
          dyed(shifted(ball(1.9, 0.62, 1.1, 14), 0, -0.75, 2.2), BILL),
          dyed(limb([[-1.7, -0.5, 2.7], [0, -0.95, 3.35], [1.7, -0.5, 2.7]], 0.13, 5), DYE.walnut), // prettier-ignore
          ...[-1, 1].map((s) => dyed(shifted(ball(0.95, 0.8, 0.8, 10), s * 2, -0.9, 1.7), darker(DYE.blush, 1.1))),
          dyed(limb([[0.6, -0.9, 3.1], [1, -1.7, 3.4], [0.6, -2.3, 3.3]], [0.36, 0.34, 0.18], 6), WORM), // prettier-ignore
        ]
      : [
          shifted(
            tipped(gape(state === BAWLS ? 2.5 : 2.2), 0, back),
            0,
            state === BAWLS ? -0.4 : 0.85,
            state === BAWLS ? 2.7 : 2.3,
          ),
        ]),
  ]);
}

// ---- the tree ----

/** What it is woven of: a bowl, and straws round it that do not all lie flat. */
const nest = (): Mesh[] => [
  dyed(shifted(sized(spun(1, 22, [2, 1.8, 4.8, 2.6, 6.2, 4.3, 6.7, RIM - 0.3, 6.1, RIM, 5.1, RIM - 0.6, 3, 4.4]), 1, 1, 0.62), 0, 0, 5.4), darker(STRAW, 0.55)), // prettier-ignore
  each(18, (i) => {
    const a = -0.35 + ((i * 0.618) % 1) * (Math.PI + 0.2),
      y = 2.6 + 3.6 * ((i + 0.5) / 18),
      r = 4.3 + 2.5 * Math.sqrt((y - 2.2) / 4.2),
      at = (b: number, up: number): Vec3 => [r * Math.cos(b), y + up, 5.4 + 0.62 * r * Math.sin(b)],
      lean = 0.7 * (((i * 0.37) % 1) - 0.5);
    return dyed(limb([at(a, -lean), at(a + 0.3, 0.15), at(a + 0.6, lean)], [0.12, 0.28, 0.1], 4), darker(STRAW, 0.7 + 0.7 * ((i * 0.71) % 1))); // prettier-ignore
  }),
];
const blossom = (x: number, y: number, z: number, r: number): Mesh =>
  mergeMeshes([
    ...Array.from({ length: 5 }, (_, i) => {
      const a = (i / 5) * TAU + x;
      return dyed(shifted(ball(r * 0.55, r * 0.55, 0.2, 6), x + r * 0.6 * Math.cos(a), y + r * 0.6 * Math.sin(a), z), PETAL); // prettier-ignore
    }),
    dyed(shifted(ball(r * 0.34, r * 0.34, 0.3, 5), x, y, z + 0.15), BILL),
  ]);
/** The bough, and what goes up from it at the back. */
const bough = (): Mesh[] => [
  dyed(limb([[-26.5, 3.4, 2.6], [-17, 2.7, 3], [-8, 2.4, 3.2], [0, 2.4, 3.2], [9, 2.4, 3.2], [18, 2.8, 3], [26.5, 3.2, 2.6]], [1.9, 1.75, 1.8, 2, 1.75, 1.6, 1.5], 8), BARK), // prettier-ignore
  // where the light is on the top of it, which is where they stand
  dyed(limb([[-26, 4.9, 2.9], [-17, 4.15, 3.3], [-8, 3.9, 3.5], [0, 4, 3.5], [9, 3.8, 3.5], [18, 4.1, 3.3], [26, 4.4, 2.9]], 0.42, 5), darker(BARK, 1.8)), // prettier-ignore
  dyed(limb([[-19, 4, 2.4], [-17.4, 10, 1.4], [-19.6, 15.5, 1], [-17.6, 23, 0.8]], [1.1, 0.8, 0.6, 0.4], 8), darker(BARK, 0.8)), // prettier-ignore
  dyed(limb([[-18, 11.4, 1.3], [-14, 14.6, 1], [-11.4, 19.4, 0.8]], [0.55, 0.4, 0.2], 6), darker(BARK, 0.8)), // prettier-ignore
  dyed(limb([[20, 4, 2.4], [18.4, 9, 1.4], [20, 14.5, 1], [17, 23, 0.8]], [1, 0.75, 0.55, 0.35], 8), darker(BARK, 0.8)), // prettier-ignore
  dyed(limb([[19.4, 12.6, 1.1], [14.6, 15.4, 0.9], [12.4, 20.6, 0.8]], [0.5, 0.36, 0.18], 6), darker(BARK, 0.8)), // prettier-ignore
  ...([[-11.2, 19.6, 1.2], [-14.6, 15.6, 1], [-17, 20.6, 1.1], [12.3, 20.4, 1.2], [15, 15.8, 1], [17.6, 19.4, 1.1], [-15.2, 11.6, 0.9], [16, 11, 0.9]] as const).map(([x, y, r]) => blossom(x, y, 1.2, r)), // prettier-ignore
];
/** The leaves at either end, which they come out from behind and go in behind. */
const leaves = (s: 1 | -1): Mesh =>
  mergeMeshes([
    each(22, (i) => {
      const u = (i * 0.618) % 1,
        v = (i + 0.5) / 22,
        lean = ((i * 0.37) % 1) * 2 - 1;
      return dyed(shifted(tipped(ball(2.6, 1.35, 0.6, 7), 2, lean), s * (19.2 + 5 * u), 2.2 + 20 * v, 9.3 + 0.4 * u), darker(LEAF, 0.6 + 1.5 * ((i * 0.71) % 1))); // prettier-ignore
    }),
    ...(
      [
        [20.4, 6.4],
        [21.8, 13.6],
        [20, 19.4],
      ] as const
    ).map(([x, y]) => blossom(s * x, y, 10, 1.15)),
  ]);
/** The bank under it, that the rods come up from behind: grass, with daisies in it. */
const bank = (): Mesh[] => [
  faded(plank(0, (1.6 + FOOT) / 2, WIDE, 1.6 - FOOT, 7.2, 1.2), 1, FOOT, 1.6, darker(LEAF, 0.35), darker(LEAF, 1.5)),
  each(30, (i) => {
    const x = -25 + i * 1.72,
      lean = 0.9 * (((i * 0.618) % 1) - 0.5),
      high = 1.4 + 1.3 * ((i * 0.37) % 1);
    return dyed(cut([[x - 0.75, 0.6], [x + 0.75, 0.6], [x + lean, 1.2 + high]], 7.9 + 0.3 * (i % 2), 0.3), darker(LEAF, 1 + 0.9 * ((i * 0.71) % 1))); // prettier-ignore
  }),
  each(9, (i) => {
    const x = -22.4 + i * 5.6,
      y = -2.4 + 2.6 * ((i * 0.618) % 1);
    return mergeMeshes([
      ...Array.from({ length: 6 }, (_, k) => dyed(shifted(ball(0.42, 0.42, 0.16, 4), x + 0.62 * Math.cos((k * TAU) / 6), y + 0.62 * Math.sin((k * TAU) / 6), 8.5), DYE.ivory)), // prettier-ignore
      dyed(shifted(ball(0.36, 0.36, 0.26, 5), x, y, 8.6), BILL),
    ]);
  }),
];
/** What anybody sees who has had a knock. */
const star = (): Mesh =>
  dyed(cut(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU + Math.PI / 2, r = i % 2 ? 0.42 : 1; return [r * Math.cos(a), r * Math.sin(a)]; }), 0, 0.3), DYE.gold, { glow: 0.5 }); // prettier-ignore

export function drawNest(level: Level, plan: BridgePlan, put: Put, pool: Make): Write {
  const boards = boardsOf(level, { ...plan, flip: false }, put, pool),
    { set, actor, show, pose } = boards;

  // ---- what stands still ----

  set(
    MATT,
    faded(plank(0, 11, WIDE, 27, 0, 0.1), 1, 1, 19, LOW, SKY),
    // more of the orchard, a long way off
    each(9, (i) => dyed(shifted(ball(3.4 + (i % 3), 3 + ((i * 0.618) % 1) * 1.6, 0.3, 10), -25 + i * 6.3, 2.6 + (i % 2)), [0.4 + 0.05 * (i % 3), 0.52, 0.26])), // prettier-ignore
    ...[...nest(), ...bough(), ...bank(), leaves(-1), leaves(1)].map((mesh) => trimmed(mesh)),
  );
  set(VARNISH, ...footing(FOOT - 0.4, WIDE, -23.5));
  const light = lampsOf(boards, 5, (i) => [-15 + i * 7.5, 22.4, 1.2], 0.7);

  // ---- what moves ----

  const taken = takes(boards, plan, HAS),
    riding = rides(boards, taken.rows, HAS, LANES, LONG, (i, x) => heightOf(plan.ways[i] * x)),
    rows = WEARS.map((has, i) => {
      const way = plan.ways[i],
        about = (mesh: Mesh) => (way > 0 ? mesh : mirrored(mesh));
      return {
        way,
        lane: LANES[i],
        robins: actor(trimmed(about(robin(has))), MATT, 3),
        // the near one, and the far one
        wings: [actor(about(wing(has)), MATT, 3), actor(tipped(about(wing(has)), 1, Math.PI), MATT, 3)],
        dazed: actor(trimmed(dazed(has, way)), MATT),
      };
    }),
    worms = actor(worm(), MATT, 6),
    chicks = ([FED, WANTS, BAWLS] as const).map((state) => actor(trimmed(chick(state)), MATT)),
    stars = actor(star(), MATT, STARS + 1),
    tears = actor(dyed(ball(0.42, 0.6, 0.42, 7), [0.45, 0.75, 0.95], { glow: 0.2 }), MATT, TEARS + 1);

  return ({ bridge, lamps, calm }) => {
    const { fell, clock, well, made } = bridge!,
      down = fell.since < SITS;
    /** Whether the chick has a worm that it has not done with, and which way it is looking for the next. */
    let fed = 0,
      looks = 0;
    taken.write(bridge!, (i, n, x) => {
      const { way, lane, robins, wings } = rows[i],
        row = bridge!.rows[i],
        come = way * x;
      riding(i, x);
      if (row.isWet(n)) return;
      if (come > 0 && come < 19) fed = 1;
      if (come > -LEAVES && come <= 0) looks = -way * rise(-LEAVES, -LEAVES + 3, come);
      if (Math.abs(x) > GONE) return;
      // it hops along the bough to where it waits, and is in the air from there
      const flies = rise(-LEAVES - 0.2, -LEAVES + 2, come),
        hop = come < -13 ? 0.9 * Math.abs(Math.sin(((come + 13) / 3.3) * Math.PI)) : 0,
        climbs = flies * (1 - rise(-THERE - 3, 0, come)),
        lean = way * (0.38 * (1 - flies) + 0.55 * climbs - 0.06 * flies),
        y = heightOf(come) + hop,
        beat = calm ? 0.4 : Math.sin(clock * 24 + i),
        // folded down at its side, or going up and down over its back
        [near, far] = flies < 0.3 ? [1.15, -1.15] : [-0.55 + 0.75 * beat, 1.35 + 0.2 * beat];
      pose(robins, x, y, lane, 0, 0, lean, SMALL);
      const [cx, cy] = [SMALL * Math.cos(lean), SMALL * Math.sin(lean)];
      for (const [k, turn] of [near, far].entries())
        pose(wings[k], x - way * 0.4 * cx - 1.1 * cy, y + 1.1 * cx - way * 0.4 * cy, lane + (k ? -1.1 : 1.4), turn, 0, lean, SMALL); // prettier-ignore
      // and has its worm until it is over the nest
      if (come < -0.4) {
        const [u, v] = [way * 5.3, 2.1];
        pose(worms, x + u * cx - v * cy, y + v * cx + u * cy, lane + 0.4, 0, 0, 0.18 * Math.sin(clock * 7 + n) * (calm ? 0 : 1)); // prettier-ignore
      }
    });

    // ---- two that have met ----

    if (down) {
      const t = calm ? 1 : Math.min(1, fell.since / FALLS),
        goes = rise(SITS - 0.8, SITS, fell.since),
        // they come together, and then go back and down from it
        hit = 0.3,
        back = Math.max(0, (t - hit) / (1 - hit));
      rows.forEach(({ way, dazed: sat }, i) => {
        const from = t < hit ? 5.6 - (2.8 * t) / hit : 2.8 + 6.6 * back,
          x = -way * (from + 13 * goes * goes),
          y = t < hit ? OVER - 2 : OVER - 2 - (OVER - 2 - BOUGH - 2.7) * back * back,
          rocks = calm ? 0 : 0.07 * Math.sin(clock * 2.6 + i * 2) * (1 - goes);
        pose(sat, x, y, 6, 0, 0, way * 0.9 * (1 - back) * (t < hit ? 0 : 1) + rocks);
        if (goes || t < 1) return;
        // and what goes round and round over each of their heads
        for (let k = 0; k < STARS / 2; k++) {
          const a = (k / (STARS / 2)) * TAU + (calm ? 0 : clock * 3.4);
          show(stars, x + way * -0.9 + 3 * Math.cos(a), y + 7.4 + 0.7 * Math.sin(a), 7 + 1.2 * Math.sin(a), clock, 0.8);
        }
      });
      // both worms, which go past it on either side
      const falls = (fell.since - hit * FALLS) / 0.8;
      if (!calm && falls > 0 && falls < 1)
        for (const s of [-1, 1]) pose(worms, s * (0.8 + 6 * falls), 16.5 + 5 * falls - 22 * falls * falls, 6.8, 0, 0, s * 9 * falls); // prettier-ignore
    }

    // ---- whom it is all for ----

    const state = down ? BAWLS : fed ? FED : made && !well ? BAWLS : WANTS,
      shakes = calm ? 0 : state === BAWLS ? 0.09 * Math.sin(clock * 31) : state === FED ? 0.05 * Math.sin(clock * 11) : 0.05 * Math.sin(clock * 6); // prettier-ignore
    pose(chicks[state], 0, CHICK.y + (calm || state === FED ? 0 : 0.3 * Math.abs(Math.sin(clock * 6))), CHICK.z, 0, 0, state === WANTS ? 0.3 * looks + shakes : shakes, CHICK.large); // prettier-ignore
    if (state === BAWLS && !calm)
      for (let k = 0; k < TEARS; k++) {
        const s = k % 2 ? 1 : -1,
          t = (clock * 1.5 + k * 0.37) % 1;
        show(
          tears,
          s * (2.8 + 6 * t),
          CHICK.y + 1.2 + 9 * t - 13 * t * t,
          CHICK.z + 3.4,
          s * -(0.9 - 2 * t),
          1.1 - 0.4 * t,
        );
      }
    light(lamps);
  };
}
