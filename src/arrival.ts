/**
 * The light that runs through a train when it comes right: out from the
 * spring, along each wheel and the chain as the turning goes, to the dials,
 * where it stays. Here is only when it is where; the picture draws it.
 */
import type { Level } from './level';
import { allWheels, chained, chainsOf, meshes, SPRING, springOf, type Piece } from './train';

/** How long the light takes to come to the last of the dials, how long a wheel has it, and how long a dial's takes to settle. */
export const ARRIVE = 0.7;
const PASS = 0.25,
  SETTLE = 0.35;
/** How much wider than it ends the light round a dial begins. */
const WIDE = 0.4;

/**
 * When the light comes to each hole, in seconds after the train came right; never, where nothing there turns. It goes
 * by the shortest way along the train, and as fast as brings it to the last dial in the same time on every level.
 */
export function arrivals(level: Level, placed: readonly Piece[]): number[] {
  const wheels = allWheels(level, placed),
    chains = chainsOf(placed);
  // where the spring's wheel changes over the light goes out from it on both tiers, or what turns only in the other half
  // would never be come to
  if (level.over) wheels.push(springOf(level.over));
  const far = level.holes.map(() => Infinity);
  far[SPRING.hole] = 0;
  // over and over until nothing is nearer: a train has a handful of wheels, and this is done once when it is solved
  for (let nearer = true; nearer;) {
    nearer = false;
    for (const a of wheels)
      for (const b of wheels) {
        if (!meshes(level, a, b) && !chained(chains, a, b)) continue;
        const [ax, ay] = level.holes[a.hole],
          [bx, by] = level.holes[b.hole];
        const way = far[a.hole] + Math.hypot(bx - ax, by - ay);
        if (way < far[b.hole]) {
          far[b.hole] = way;
          nearer = true;
        }
      }
  }
  const last = Math.max(...level.dials.map((d) => far[d.hole]));
  return far.map((f) => (f / last) * ARRIVE);
}

/** Whether the light that came at `at` is still on a wheel. */
export const passing = (since: number, at: number) => since >= at && since < at + PASS;

/** How wide the light round a dial is, as a share of how it stays: none until it comes, and then drawing in. */
export function settling(since: number, at: number): number {
  if (at === Infinity || since < at) return 0;
  const left = 1 - Math.min(1, (since - at) / SETTLE);
  return 1 + WIDE * left * left;
}
