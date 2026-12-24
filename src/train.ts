/**
 * The rules of a train of wheels: what fits on a plate, what turns and how
 * fast, and whether that solves the level. Lengths are in wheel sizes, so a
 * wheel of size n has a radius of n. Holes and sizes are whole numbers, so
 * distances are compared squared, and speeds are fractions: nothing here is
 * ever nearly equal.
 *
 * A solver calls these many thousands of times, and the page while a part is
 * dragged.
 */
import { fraction, inRoom, sameFraction, type Fraction, type Level, type Size } from './level';

export { ROOM_H, ROOM_W } from './level';

/** How near a wheel may come to another wheel, or to an axle, without meshing. */
export const GAP = 0.25;

/** 0 is the lower. */
export type Tier = 0 | 1;

export interface Part {
  readonly hole: number;
  readonly tier: Tier;
  readonly size: Size;
}

export type Refusal =
  'no hole' | 'the spring' | 'taken' | 'off the plate' | 'hits a wheel' | 'covers an axle' | 'axle blocked';

/** The spring's own wheel. It is fixed, so it is never among the parts placed. */
const SPRING: Part = { hole: 0, tier: 0, size: 1 };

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

/** Why `part` cannot go on, with `placed` already there; null where it can. */
export function fits(level: Level, placed: readonly Part[], part: Part): Refusal | null {
  const { hole, tier, size } = part;
  if (!Number.isInteger(hole) || hole < 0 || hole >= level.holes.length) return 'no hole';
  if (hole === SPRING.hole) return 'the spring';
  if (placed.some((p) => p.hole === hole && p.tier === tier)) return 'taken';
  if (!inRoom(level.middle, level.holes[hole], size)) return 'off the plate';
  const wheels = [SPRING, ...placed];
  if (wheels.some((w) => w.tier === tier && !meshes(level, part, w) && within(level, hole, w.hole, size + w.size)))
    return 'hits a wheel';
  for (let k = 0; k < level.holes.length; k++)
    if (k !== hole && within(level, hole, k, size) && reaches(level, wheels, k, tier)) return 'covers an axle';
  // Every axle stands in the lower tier, so a new one may not come up through a wheel there. Only an upper part can
  // be refused by this: a lower one that near a lower wheel has already been found to hit it.
  if (wheels.some((w) => w.tier === 0 && w.hole !== hole && within(level, hole, w.hole, w.size))) return 'axle blocked';
  return null;
}

/** The speed of the axle in every hole, null where it stands still; 'locked' where two routes disagree. */
export function speeds(level: Level, placed: readonly Part[]): readonly (Fraction | null)[] | 'locked' {
  const wheels = [SPRING, ...placed];
  const turning: (Fraction | null)[] = level.holes.map(() => null);
  turning[SPRING.hole] = fraction(1, 1);
  // Outward from the spring, so that a clash among wheels it never reaches locks nothing. The list grows while it
  // is walked, and each hole goes on it once, when its axle is first turned.
  const reached = [SPRING.hole];
  for (const hole of reached) {
    const from = turning[hole]!;
    for (const driver of wheels) {
      if (driver.hole !== hole) continue;
      for (const driven of wheels) {
        if (!meshes(level, driver, driven)) continue;
        const speed = fraction(-from.n * driver.size, from.d * driven.size);
        const already = turning[driven.hole];
        if (!already) {
          turning[driven.hole] = speed;
          reached.push(driven.hole);
        } else if (!sameFraction(already, speed)) return 'locked';
      }
    }
  }
  return turning;
}

/** Every dial at its speed, and nothing locked. Wheels that turn nothing are no matter. */
export function solved(level: Level, placed: readonly Part[]): boolean {
  const turning = speeds(level, placed);
  if (turning === 'locked') return false;
  return level.dials.every(({ hole, want }) => {
    const speed = turning[hole];
    return speed !== null && sameFraction(speed, want);
  });
}
