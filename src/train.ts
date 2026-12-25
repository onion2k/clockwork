/**
 * The rules of a train of wheels and chains: what fits on a plate, what turns
 * and how fast, and whether that solves the level. Lengths are in wheel sizes,
 * so a wheel of size n has a radius of n. Holes and sizes are whole numbers, so
 * distances between holes are compared squared, and speeds are fractions:
 * nothing about wheels is ever nearly equal. The runs of a chain are the one
 * thing that is not whole, and `runs` says why that does no harm.
 *
 * A solver calls these many thousands of times, and the page while a part is
 * dragged.
 */
import { fraction, inRoom, sameFraction, type Dial, type Fraction, type Level, type Size, type Tier } from './level';

export { ROOM_H, ROOM_W, type Tier } from './level';

/** How near a wheel may come to another wheel, or to an axle, without meshing. */
export const GAP = 0.25;

export interface Part {
  readonly hole: number;
  readonly tier: Tier;
  readonly size: Size;
}

/** Joins the wheels in two holes on one tier, so that they turn the same way. `from` is the lower-numbered hole. */
export interface Chain {
  readonly tier: Tier;
  readonly from: number;
  readonly to: number;
}

/** Anything that goes on a plate. */
export type Piece = Part | Chain;

export const isChain = (piece: Piece): piece is Chain => 'from' in piece;

/** The wheels among these, in their order, in a list of their own. */
export function wheelsOf(pieces: readonly Piece[]): Part[] {
  return pieces.filter((p): p is Part => !isChain(p));
}

export function chainsOf(pieces: readonly Piece[]): Chain[] {
  return pieces.filter(isChain);
}

export function same(a: Piece, b: Piece): boolean {
  if (isChain(a) || isChain(b))
    return isChain(a) && isChain(b) && a.tier === b.tier && a.from === b.from && a.to === b.to;
  return a.hole === b.hole && a.tier === b.tier && a.size === b.size;
}

/** What is left when a piece is taken off: a wheel takes the chain that is on it. */
export function without(pieces: readonly Piece[], off: Piece): Piece[] {
  const loose = (p: Piece) =>
    isChain(p) && !isChain(off) && p.tier === off.tier && (p.from === off.hole || p.to === off.hole);
  return pieces.filter((p) => p !== off && !loose(p));
}

export type Refusal =
  | 'no hole'
  | 'the spring'
  | 'the dial'
  | 'taken'
  | 'off the plate'
  | 'hits a wheel'
  | 'covers an axle'
  | 'axle blocked'
  | 'no wheels'
  | 'in the teeth'
  | 'in the way';

/** The spring's own wheel. It is fixed, so it is never among the parts placed. */
export const SPRING: Part = { hole: 0, tier: 0, size: 1 };

/**
 * The wheels that are the level's and not the player's: the spring's, the one under each dial, and then the second of
 * each dial that has two.
 */
export function fixed(level: Level): Part[] {
  const own: Part[] = [SPRING, ...level.dials];
  for (const { hole, over } of level.dials) if (over) own.push({ hole, tier: 1, size: over });
  return own;
}

/** Every wheel there is with these pieces on: the level's own first, and then what was put on, in its order. */
export const allWheels = (level: Level, placed: readonly Piece[]): Part[] => [...fixed(level), ...wheelsOf(placed)];

/** The distance between two holes, squared, which is a whole number. */
function apart2(level: Level, a: number, b: number): number {
  const [ax, ay] = level.holes[a];
  const [bx, by] = level.holes[b];
  return (ax - bx) ** 2 + (ay - by) ** 2;
}

/** Whether two holes are nearer than `reach` and the gap together. */
function within(level: Level, a: number, b: number, reach: number): boolean {
  return apart2(level, a, b) < (reach + GAP) ** 2;
}

/** The wheels on one tier that mesh: their holes are exactly the two sizes apart. */
export function meshes(level: Level, a: Part, b: Part): boolean {
  return a.tier === b.tier && apart2(level, a.hole, b.hole) === (a.size + b.size) ** 2;
}

/**
 * Whether the axle in this hole comes up as far as this tier. The spring's
 * and a dial's stand through both, wheels or no wheels; a free hole's goes
 * only as high as its highest wheel.
 */
function reaches(level: Level, wheels: readonly Part[], hole: number, tier: Tier): boolean {
  return (
    hole === SPRING.hole ||
    level.dials.some((d) => d.hole === hole) ||
    wheels.some((w) => w.hole === hole && w.tier >= tier)
  );
}

/** One straight run of a chain, from its `from` end to its `to` end: [ax, ay, bx, by]. */
export type Run = readonly [ax: number, ay: number, bx: number, by: number];

/**
 * The two straight runs of a chain round wheels of these sizes: the outer tangents of the two circles.
 *
 * These take square roots, which speeds could not bear, since two that should agree might not. A run is only ever
 * asked whether something is nearer it than the gap, and that could go wrong only where a plate stands within
 * rounding of the line. Some whole numbers do stand exactly on it, but with two holes under 2 apart, or wheels that
 * no one room holds. On plates that can be made the nearest is 0.0000083 off, which a test looks for.
 */
export function runs(level: Level, chain: Chain, fromSize: Size, toSize: Size): readonly [Run, Run] {
  const [ax, ay] = level.holes[chain.from];
  const [bx, by] = level.holes[chain.to];
  const long = Math.hypot(bx - ax, by - ay);
  const ux = (bx - ax) / long;
  const uy = (by - ay) / long;
  // how far the normal to a run leans along the line of the holes: not at all where the wheels are one size
  const lean = (fromSize - toSize) / long;
  const square = Math.sqrt(1 - lean * lean);
  const run = (side: 1 | -1): Run => {
    const nx = lean * ux - side * square * uy;
    const ny = lean * uy + side * square * ux;
    return [ax + fromSize * nx, ay + fromSize * ny, bx + toSize * nx, by + toSize * ny];
  };
  return [run(1), run(-1)];
}

/** How far a point is from a run: from the length of it, and not from the line it lies on. */
function away([px, py]: readonly [number, number], [ax, ay, bx, by]: Run): number {
  const dx = bx - ax;
  const dy = by - ay;
  const along = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - ax - along * dx, py - ay - along * dy);
}

/** Whether either run of a chain comes within the gap of a circle of this radius at this hole; 0 is an axle. */
function crosses(level: Level, lanes: readonly Run[], hole: number, reach: number): boolean {
  return lanes.some((run) => away(level.holes[hole], run) < reach + GAP);
}

/** The wheel in this hole on this tier, where there is one. */
const wheelAt = (wheels: readonly Part[], hole: number, tier: Tier) =>
  wheels.find((w) => w.hole === hole && w.tier === tier);

/** Why `chain` cannot go on, with `placed` already there; null where it can. */
function chainFits(level: Level, placed: readonly Piece[], chain: Chain): Refusal | null {
  const { tier, from, to } = chain;
  const there = (hole: number) => Number.isInteger(hole) && hole >= 0 && hole < level.holes.length;
  if (![0, 1].includes(tier) || !there(from) || !there(to) || from >= to) return 'no hole';
  const wheels = allWheels(level, placed);
  const a = wheelAt(wheels, from, tier);
  const b = wheelAt(wheels, to, tier);
  if (!a || !b) return 'no wheels';
  if (chainsOf(placed).some((c) => c.tier === tier && [c.from, c.to].some((h) => h === from || h === to)))
    return 'taken';
  if (wheels.some((w) => meshes(level, w, a) || meshes(level, w, b))) return 'in the teeth';
  const lanes = runs(level, chain, a.size, b.size);
  const others = wheels.filter((w) => w.tier === tier && w !== a && w !== b);
  if (others.some((w) => crosses(level, lanes, w.hole, w.size))) return 'in the way';
  // the axles of the two joined holes need no leaving out: a run passes each at its wheel's size
  if (level.holes.some((_, k) => reaches(level, wheels, k, tier) && crosses(level, lanes, k, 0))) return 'in the way';
  return null;
}

/**
 * What a chain already on has against a wheel. It is what `chainFits` would have had against the chain had the wheel
 * been there first, so that the order the two go on in is no matter. A chain short of a wheel says nothing: it has
 * no runs, and comes off with the wheel.
 */
function againstChains(level: Level, wheels: readonly Part[], placed: readonly Piece[], part: Part): Refusal | null {
  for (const chain of placed) {
    if (!isChain(chain)) continue;
    const a = wheelAt(wheels, chain.from, chain.tier);
    const b = wheelAt(wheels, chain.to, chain.tier);
    if (!a || !b) continue;
    if (meshes(level, part, a) || meshes(level, part, b)) return 'in the teeth';
    // the wheel is in the way on its own tier, and its axle on every tier under it
    if (chain.tier > part.tier) continue;
    const reach = chain.tier === part.tier ? part.size : 0;
    if (crosses(level, runs(level, chain, a.size, b.size), part.hole, reach)) return 'in the way';
  }
  return null;
}

/** Why a wheel cannot stand among these others, on a plate that has them all; null where it can. */
function among(level: Level, wheels: readonly Part[], part: Part): Refusal | null {
  const { hole, tier, size } = part;
  if (wheels.some((w) => w.tier === tier && !meshes(level, part, w) && within(level, hole, w.hole, size + w.size)))
    return 'hits a wheel';
  for (let k = 0; k < level.holes.length; k++)
    if (k !== hole && within(level, hole, k, size) && reaches(level, wheels, k, tier)) return 'covers an axle';
  // Every axle stands in the lower tier, so a new one may not come up through a wheel there. Only an upper part can
  // be refused by this: a lower one that near a lower wheel has already been found to hit it.
  if (wheels.some((w) => w.tier === 0 && w.hole !== hole && within(level, hole, w.hole, w.size))) return 'axle blocked';
  return null;
}

/** Why `piece` cannot go on, with `placed` already there; null where it can. */
export function fits(level: Level, placed: readonly Piece[], piece: Piece): Refusal | null {
  if (isChain(piece)) return chainFits(level, placed, piece);
  const { hole, tier, size } = piece;
  if (!Number.isInteger(hole) || hole < 0 || hole >= level.holes.length) return 'no hole';
  if (hole === SPRING.hole) return 'the spring';
  if (level.dials.some((d) => d.hole === hole)) return 'the dial';
  const wheels = allWheels(level, placed);
  if (wheelAt(wheels, hole, tier)) return 'taken';
  if (!inRoom(level.middle, level.holes[hole], size)) return 'off the plate';
  return among(level, wheels, piece) ?? againstChains(level, wheels, placed, piece);
}

/** What is wrong with where a level has put a wheel of its own, among the rest of them; null where they all stand. */
export function stands(level: Level): Refusal | null {
  const own = fixed(level);
  for (const wheel of own) {
    const why = among(
      level,
      own.filter((w) => w !== wheel),
      wheel,
    );
    if (why) return why;
  }
  return null;
}

/** Whether one chain is round these two wheels. */
export function chained(chains: readonly Chain[], a: Part, b: Part): boolean {
  return (
    a.tier === b.tier &&
    chains.some(
      (c) => c.tier === a.tier && ((c.from === a.hole && c.to === b.hole) || (c.from === b.hole && c.to === a.hole)),
    )
  );
}

/** How fast every axle turns, null where it stands still: the holes', in their order, and then as `axleOf` has them. */
export type Turning = readonly (Fraction | null)[];

/**
 * The axle a wheel is on. There is one to a hole, which the wheels on both its tiers turn with, but for a dial with two
 * wheels: its lower is on the hole's, and its upper on one of its own, which come after the holes' in the dials' order.
 */
export function axleOf(level: Level, { hole, tier }: { readonly hole: number; readonly tier: Tier }): number {
  if (!tier) return hole;
  let own = level.holes.length;
  for (const dial of level.dials) {
    if (!dial.over) continue;
    if (dial.hole === hole) return own;
    own++;
  }
  return hole;
}

/**
 * How fast a dial's hand goes, null where it stands: with its wheel, or where it has two, at half the sum of their
 * speeds. One of the two that stands still counts as nothing, and two that go equal and opposite ways leave it standing.
 */
export function handOf(level: Level, turning: Turning, dial: Dial): Fraction | null {
  const one = turning[dial.hole];
  if (!dial.over) return one;
  const other = turning[axleOf(level, { hole: dial.hole, tier: 1 })];
  if (!one || !other) {
    const alone = one ?? other;
    return alone && fraction(alone.n, alone.d * 2);
  }
  const both = fraction(one.n * other.d + other.n * one.d, 2 * one.d * other.d);
  return both.n ? both : null;
}

/** The speed of every axle; 'locked' where two routes to one disagree. */
export function speeds(level: Level, placed: readonly Piece[]): Turning | 'locked' {
  // sorted in one pass, and a chain asked about only where there is one: a hint comes here hundreds of times
  const wheels = fixed(level);
  const split = wheels.length - level.dials.length - 1;
  const chains: Chain[] = [];
  for (const p of placed)
    if (isChain(p)) chains.push(p);
    else wheels.push(p);
  const turning: (Fraction | null)[] = level.holes.map(() => null);
  // one more for each dial that has two, and which axle a wheel is on asked only where that is not simply its hole's
  for (let i = 0; i < split; i++) turning.push(null);
  turning[SPRING.hole] = fraction(1, 1);
  // Outward from the spring, so that a clash among wheels it never reaches locks nothing. The list grows while it
  // is walked, and each axle goes on it once, when it is first turned.
  const reached = [SPRING.hole];
  for (const axle of reached) {
    const from = turning[axle]!;
    for (const driver of wheels) {
      if ((split ? axleOf(level, driver) : driver.hole) !== axle) continue;
      for (const driven of wheels) {
        const meshed = meshes(level, driver, driven);
        if (!meshed && !(chains.length && chained(chains, driver, driven))) continue;
        // teeth turn a wheel the other way, and a chain the same way
        const speed = fraction((meshed ? -from.n : from.n) * driver.size, from.d * driven.size);
        const at = split ? axleOf(level, driven) : driven.hole;
        const already = turning[at];
        if (!already) {
          turning[at] = speed;
          reached.push(at);
        } else if (!sameFraction(already, speed)) return 'locked';
      }
    }
  }
  return turning;
}

/** Every dial at its speed, and nothing locked. Wheels that turn nothing are no matter. */
export function solved(level: Level, placed: readonly Piece[]): boolean {
  const turning = speeds(level, placed);
  if (turning === 'locked') return false;
  return level.dials.every((dial) => {
    const speed = handOf(level, turning, dial);
    return speed !== null && sameFraction(speed, dial.want);
  });
}
