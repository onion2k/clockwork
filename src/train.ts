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
  /**
   * Set on a stepper, and left off every other wheel: half its teeth are gone, so what it turns goes a jump at a time. It
   * is always a 2 on the upper tier.
   */
  readonly ticks?: true;
  /**
   * Which half of the beat a stepper goes in, on a level with two, and left off everywhere else. It is the player's to
   * turn, and no answer has it.
   */
  readonly faces?: 0 | 1;
}

/** Which half a stepper goes in: as it was turned, or where nobody has turned it, as its hole has it. */
export const facesOf = ({ hole, faces }: Part): 0 | 1 => faces ?? (hole % 2 ? 1 : 0);

/** How an axle goes: its speed, and where it ticks, how many jumps it makes to a turn of the spring. */
export interface Turning extends Fraction {
  readonly beat?: Fraction;
  /** The hole of the stepper that it ticks by, on a level with two, where what each turns may never meet. */
  readonly by?: number;
}

/**
 * Joins the wheels in two holes on one tier, so that they turn the same way, or on a level whose chain is a belt that
 * crosses, opposite ways. `from` is the lower-numbered hole.
 */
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
  return a.hole === b.hole && a.tier === b.tier && a.size === b.size && a.ticks === b.ticks;
}

/** What is left when a piece is taken off: a wheel takes the chain that is on it, and the stepper that is on top of it. */
export function without(pieces: readonly Piece[], off: Piece): Piece[] {
  const loose = (p: Piece) =>
    !isChain(off) &&
    (isChain(p)
      ? p.tier === off.tier && (p.from === off.hole || p.to === off.hole)
      : !!p.ticks && off.tier === 0 && p.hole === off.hole);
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
  | 'rusted'
  | 'no wheels'
  | 'in the teeth'
  | 'in the way'
  | 'no such wheel'
  | 'stepper low'
  | 'nothing under'
  | 'no chain on a stepper'
  | 'stepper full'
  | 'two steppers'
  | 'the spring turns over';

/** The spring's own wheel. It is fixed, so it is never among the parts placed. */
export const SPRING: Part = { hole: 0, tier: 0, size: 1 };

/** The same wheel where it is on the upper tier, as it is half the time on a level where it changes over. */
export const SPRING_UP: Part = { hole: 0, tier: 1, size: 1 };
/** The spring's wheel as it is on this level, or on this half of one. */
export const springOf = (level: Level): Part => (level.up ? SPRING_UP : SPRING);

/** The wheels that are the level's and not the player's: the spring's, the one under each dial, and those rusted on. */
export const fixed = (level: Level): Part[] => [springOf(level), ...level.dials, ...level.rusted];

/** Every wheel there is with these pieces on: the level's own first, and then what was put on, in its order. */
export const allWheels = (level: Level, placed: readonly Piece[]): Part[] => [...fixed(level), ...wheelsOf(placed)];

/**
 * Every wheel whose place has to be kept: all of those on the plate, and where the spring's wheel changes over, that wheel
 * on its other tier too, since it will be there. So what fits is the same whichever half is asked.
 */
function standing(level: Level, placed: readonly Piece[]): Part[] {
  const wheels = allWheels(level, placed);
  if (level.over) wheels.push(springOf(level.over));
  return wheels;
}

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
 * and a dial's stand through both, wheels or no wheels; any other's goes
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
 * The two straight runs of a chain round wheels of these sizes: the outer tangents of the two circles, or for a belt
 * that crosses the inner.
 *
 * These take square roots, which speeds could not bear, since two that should agree might not. A run is only ever
 * asked whether something is nearer it than the gap, and that could go wrong only where a plate stands within
 * rounding of the line. Some whole numbers do stand exactly on it, but with two holes under 2 apart, or wheels that
 * no one room holds. On plates that can be made the nearest is 0.0000083 off, which a test looks for. For a belt
 * there are such plates: round two 1s that are 8 apart, it passes a hole between them at the gap exactly. That is
 * room enough, and `HAIR` is what makes sure of it.
 */
export function runs(level: Level, chain: Chain, fromSize: Size, toSize: Size): readonly [Run, Run] {
  const [ax, ay] = level.holes[chain.from];
  const [bx, by] = level.holes[chain.to];
  const long = Math.hypot(bx - ax, by - ay);
  const ux = (bx - ax) / long;
  const uy = (by - ay) / long;
  // how far the normal to a run leans along the line of the holes: not at all where the wheels are one size
  const far = level.crossed ? -toSize : toSize;
  const lean = (fromSize - far) / long;
  const square = Math.sqrt(1 - lean * lean);
  const run = (side: 1 | -1): Run => {
    const nx = lean * ux - side * square * uy;
    const ny = lean * uy + side * square * ux;
    return [ax + fromSize * nx, ay + fromSize * ny, bx + far * nx, by + far * ny];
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

/** Less than any plate is off the line, and more than rounding is. */
const HAIR = 1e-9;

/** Whether either run of a chain comes within the gap of a circle of this radius at this hole; 0 is an axle. */
function crosses(level: Level, lanes: readonly Run[], hole: number, reach: number): boolean {
  return lanes.some((run) => away(level.holes[hole], run) < reach + GAP - HAIR);
}

/** The wheel in this hole on this tier, where there is one. */
const wheelAt = (wheels: readonly Part[], hole: number, tier: Tier) =>
  wheels.find((w) => w.hole === hole && w.tier === tier);

/** Why `chain` cannot go on, with `placed` already there; null where it can. */
function chainFits(level: Level, placed: readonly Piece[], chain: Chain): Refusal | null {
  const { tier, from, to } = chain;
  const there = (hole: number) => Number.isInteger(hole) && hole >= 0 && hole < level.holes.length;
  if (![0, 1].includes(tier) || !there(from) || !there(to) || from >= to) return 'no hole';
  // a chain holds a wheel to its tier, and this one leaves it
  if (level.over && from === SPRING.hole) return 'the spring turns over';
  const wheels = standing(level, placed);
  const a = wheelAt(wheels, from, tier);
  const b = wheelAt(wheels, to, tier);
  if (!a || !b) return 'no wheels';
  if (chainsOf(placed).some((c) => c.tier === tier && [c.from, c.to].some((h) => h === from || h === to)))
    return 'taken';
  if (a.ticks || b.ticks) return 'no chain on a stepper';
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

/**
 * Why this wheel would crowd a stepper's teeth, as a wheel in them or as the stepper itself. One wheel is all a stepper
 * may have in them: two would swing it to and fro, and nothing on the plate is shown to do what it would not. And with two
 * steppers, no wheel is in the teeth of both, which would be told to stand and to go at once; nor are the two in each
 * other's, where one would have teeth at it and nothing to turn it by them.
 */
function crowds(level: Level, wheels: readonly Part[], part: Part): Refusal | null {
  const inTeeth = (stepper: Part) => wheels.filter((w) => meshes(level, w, stepper)).length;
  const steppers = wheels.filter((w) => w.ticks);
  if (part.ticks) {
    const shared = wheels.some((w) => meshes(level, w, part) && (w.ticks || steppers.some((s) => meshes(level, w, s))));
    if (shared) return 'two steppers';
    return inTeeth(part) > 1 ? 'stepper full' : null;
  }
  const holding = steppers.filter((s) => meshes(level, part, s));
  if (holding.length > 1) return 'two steppers';
  return holding.some((s) => inTeeth(s) > 0) ? 'stepper full' : null;
}

/** Why `piece` cannot go on, with `placed` already there; null where it can. */
export function fits(level: Level, placed: readonly Piece[], piece: Piece): Refusal | null {
  if (isChain(piece)) return chainFits(level, placed, piece);
  const { hole, tier, size, ticks } = piece;
  if (!Number.isInteger(hole) || hole < 0 || hole >= level.holes.length) return 'no hole';
  if (ticks && size !== 2) return 'no such wheel';
  if (ticks && tier !== 1) return 'stepper low';
  if (hole === SPRING.hole) return 'the spring';
  if (level.dials.some((d) => d.hole === hole)) return 'the dial';
  const wheels = standing(level, placed);
  if (wheelAt(wheels, hole, tier)) return 'taken';
  // one that is rusted on does not come off to let a wheel go on under it
  if (level.rusted.some((r) => r.hole === hole && r.tier > tier)) return 'rusted';
  if (!inRoom(level.middle, level.holes[hole], size)) return 'off the plate';
  const why = among(level, wheels, piece) ?? againstChains(level, wheels, placed, piece);
  if (why) return why;
  const crowded = crowds(level, wheels, piece);
  if (crowded) return crowded;
  // asked last, so that whatever else is in a stepper's way is said of it before it has its wheel, as a hint needs
  return ticks && !wheelAt(wheels, hole, 0) ? 'nothing under' : null;
}

/** What is wrong with where a level has put a dial's wheel, or a rusted one, among the rest of its own; null where they all stand. */
export function stands(level: Level): Refusal | null {
  const all = standing(level, []);
  for (const wheel of fixed(level).slice(1)) {
    const why = among(
      level,
      all.filter((w) => w !== wheel),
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

/** Whether two beats are the same, where none is the same only as none. */
const sameBeat = (a: Fraction | null | undefined, b: Fraction | null | undefined) =>
  a && b ? sameFraction(a, b) : !a && !b;

/** Whether a dial is right: at its speed, and at its beat. */
export function dialRight({ want, beat }: Dial, turning: Turning | null): boolean {
  return turning !== null && sameFraction(turning, want) && sameBeat(turning.beat, beat);
}

/** Whether these are ticking by two different steppers, which what goes steadily, or is only asked for, never is. */
const apart = (a: number | undefined, b: number | undefined) => a !== undefined && b !== undefined && a !== b;

/**
 * Outward from the holes in `reached`, whose axles have their speeds in `turning`, to all that they turn or that would
 * turn them, which is the same thing: a wheel in another's teeth is as sure of its speed from either side. False where
 * two routes disagree. The list grows while it is walked, and each hole goes on it once, when its axle is first given a
 * speed.
 *
 * A stepper is the exception, since its teeth run out: only its axle turns it, and going forward a wheel in its teeth is
 * passed by. Going `back` from a wheel that is asked to tick, the axle is asked for what would do it, and the rule forward
 * from there says whether that is what was asked. One asked to go steadily passes it by as going forward does: the stepper
 * may stand while something else turns that wheel, so nothing is asked of its axle.
 */
function spread(
  level: Level,
  placed: readonly Piece[],
  turning: (Turning | null)[],
  reached: number[],
  back = false,
): boolean {
  // sorted in one pass, and a chain asked about only where there is one: a hint comes here hundreds of times
  const wheels = fixed(level);
  const chains: Chain[] = [];
  // with two steppers, what ticks is told by whose it is, so that what each turns cannot meet
  const two = level.steps === 2;
  for (const p of placed)
    if (isChain(p)) chains.push(p);
    else wheels.push(p);
  for (const hole of reached) {
    const from = turning[hole]!;
    for (const driver of wheels) {
      if (driver.hole !== hole) continue;
      // a stepper on an axle that ticks could only be ticking of its own doing
      if (driver.ticks && from.beat) return false;
      for (const driven of wheels) {
        const meshed = meshes(level, driver, driven);
        if (!meshed && !(chains.length && chained(chains, driver, driven))) continue;
        if (driven.ticks && !(back && from.beat)) continue;
        // teeth turn a wheel the other way, and so does a belt that crosses; a chain turns it the same way
        const n = meshed || level.crossed ? -from.n : from.n;
        let speed: Turning;
        if (driven.ticks) {
          // twice what a whole wheel would need, steadily, and then it ticks twice to each of its own turns
          speed = fraction(n * driver.size * 2, from.d * driven.size);
        } else if (driver.ticks) {
          // half the teeth are there, so half as far as a whole wheel would take it, in two jumps to a turn
          speed = {
            ...fraction(n * (driver.size / 2), from.d * driven.size),
            beat: fraction(Math.abs(from.n) * 2, from.d),
            ...(two && { by: driver.hole }),
          };
        } else {
          speed = fraction(n * driver.size, from.d * driven.size);
          if (from.beat) speed = { ...speed, beat: from.beat, ...(from.by !== undefined && { by: from.by }) };
        }
        const already = turning[driven.hole];
        if (!already) {
          turning[driven.hole] = speed;
          reached.push(driven.hole);
        } else if (!sameFraction(already, speed) || !sameBeat(already.beat, speed.beat) || apart(already.by, speed.by))
          return false;
      }
    }
  }
  return true;
}

/** How the axle in every hole goes, null where it stands still; 'locked' where two routes disagree. */
export function speeds(level: Level, placed: readonly Piece[]): readonly (Turning | null)[] | 'locked' {
  const turning: (Turning | null)[] = level.holes.map(() => null);
  turning[SPRING.hole] = fraction(1, 1);
  // from the spring, so that a clash among wheels it never reaches locks nothing
  return spread(level, placed, turning, [SPRING.hole]) ? turning : 'locked';
}

/** What the dials ask of the wheels they are joined to, which the spring does not turn yet. */
export interface Wants {
  /** How the axle in each hole has to turn for its dial to come right; null where nothing is asked of it. */
  readonly speeds: readonly (Turning | null)[];
  /** Which dial asks it, by its place in the level; -1 where none does. */
  readonly of: readonly number[];
  /** Some are joined so that they can never all come right, whatever turns them. */
  readonly never: boolean;
}

/**
 * The rules worked backwards, from each dial at the speed it should have. What the spring turns is asked nothing: it can
 * be seen to go, and its dial to be right or wrong. Nor is anything that two dials ask two things of, or that is in a
 * ring that would lock by itself: there is no way for it to turn that would do.
 */
export function wanted(level: Level, placed: readonly Piece[]): Wants {
  const asked: (Turning | null)[] = level.holes.map(() => null),
    of = level.holes.map(() => -1);
  let never = false;
  // Without a stepper, what the spring turns is found by the walk back coming to the spring. With one the walk can stop
  // short of it, at a stepper it passes by or a beat that will not do, so the spring's own train is asked for as well.
  const goes = level.steps ? speeds(level, placed) : 'locked';
  // with two steppers, two dials that one of them turns jump together whatever is tapped or put on
  if (level.steps === 2 && goes !== 'locked') {
    const [a, b] = level.dials.map(({ hole }) => goes[hole]?.by);
    never = a !== undefined && a === b;
  }
  level.dials.forEach((dial, i) => {
    // joined to one before it, which has asked already
    if (asked[dial.hole]) return;
    const turning: (Turning | null)[] = level.holes.map(() => null),
      reached = [dial.hole];
    turning[dial.hole] = dial.beat ? { ...dial.want, beat: dial.beat } : dial.want;
    const agreed =
      spread(level, placed, turning, reached, true) &&
      level.dials.every((d) => !turning[d.hole] || dialRight(d, turning[d.hole]));
    if (turning[SPRING.hole] || (goes !== 'locked' && goes[dial.hole])) return;
    if (!agreed) never = true;
    else
      for (const hole of reached) {
        asked[hole] = turning[hole];
        of[hole] = i;
      }
  });
  return { speeds: asked, of, never };
}

/**
 * Every dial at its speed and its beat, and nothing locked, on this level or this half of one; and on a level with two
 * steppers, each dial by one of its own, without which no tap would ever have them take turns.
 */
function goesRight(level: Level, placed: readonly Piece[]): boolean {
  const turning = speeds(level, placed);
  if (turning === 'locked' || !level.dials.every((dial) => dialRight(dial, turning[dial.hole]))) return false;
  return level.steps !== 2 || turning[level.dials[0].hole]!.by !== turning[level.dials[1].hole]!.by;
}

/**
 * That every dial goes as it is asked to. Where the spring's wheel changes over it has to do it both ways, so that either
 * half says the same. It is what an answer is, which says nothing of which half a stepper goes in.
 */
export function allRight(level: Level, placed: readonly Piece[]): boolean {
  return goesRight(level, placed) && (!level.over || goesRight(level.over, placed));
}

/**
 * That the plate does what the level asks. Wheels that turn nothing are no matter. With two steppers the two dials have to
 * take turns as well, and that is that they go in different halves of the beat: once both are right they beat alike, so
 * nothing else is needed for one to stand as the other goes.
 */
export function solved(level: Level, placed: readonly Piece[]): boolean {
  if (!allRight(level, placed)) return false;
  if (level.steps !== 2) return true;
  const [a, b] = wheelsOf(placed).filter((p) => p.ticks);
  return facesOf(a) !== facesOf(b);
}
