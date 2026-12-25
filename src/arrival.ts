/**
 * The light that runs through a train when it comes right: out from the
 * spring, along each wheel and the chain as the turning goes, to the dials,
 * where it stays. Here is only when it is where; the picture draws it.
 */
import type { Level } from './level';
import { allWheels, axleOf, chained, chainsOf, meshes, SPRING, type Piece } from './train';

/** How long the light takes to come to the last of the dials, how long a wheel has it, and how long a dial's takes to settle. */
export const ARRIVE = 0.7;
const PASS = 0.25,
  SETTLE = 0.35;
/** How much wider than it ends the light round a dial begins. */
const WIDE = 0.4;

/** When the light comes to each axle, as `axleOf` numbers them, and to each dial; never, where nothing there turns. */
export interface Arrivals {
  readonly axles: readonly number[];
  readonly dials: readonly number[];
}

/**
 * When the light comes to where, in seconds after the train came right. It goes by the shortest way along the train, and
 * as fast as brings it to the last dial in the same time on every level. A dial with two wheels has it with the later
 * of those that turn.
 */
export function arrivals(level: Level, placed: readonly Piece[]): Arrivals {
  const wheels = allWheels(level, placed),
    chains = chainsOf(placed);
  const far = level.holes.map(() => Infinity);
  for (const dial of level.dials) if (dial.over) far.push(Infinity);
  far[SPRING.hole] = 0;
  // over and over until nothing is nearer: a train has a handful of wheels, and this is done once when it is solved
  for (let nearer = true; nearer;) {
    nearer = false;
    for (const a of wheels)
      for (const b of wheels) {
        if (!meshes(level, a, b) && !chained(chains, a, b)) continue;
        const [ax, ay] = level.holes[a.hole],
          [bx, by] = level.holes[b.hole];
        const way = far[axleOf(level, a)] + Math.hypot(bx - ax, by - ay);
        if (way < far[axleOf(level, b)]) {
          far[axleOf(level, b)] = way;
          nearer = true;
        }
      }
  }
  const dials = level.dials.map(({ hole, over }) => {
    const one = far[hole],
      other = over ? far[axleOf(level, { hole, tier: 1 })] : one;
    return one === Infinity || other === Infinity ? Math.min(one, other) : Math.max(one, other);
  });
  const last = Math.max(...dials);
  const when = (way: number) => (way / last) * ARRIVE;
  return { axles: far.map(when), dials: dials.map(when) };
}

/** Whether the light that came at `at` is still on a wheel. */
export const passing = (since: number, at: number) => since >= at && since < at + PASS;

/** How wide the light round a dial is, as a share of how it stays: none until it comes, and then drawing in. */
export function settling(since: number, at: number): number {
  if (at === Infinity || since < at) return 0;
  const left = 1 - Math.min(1, (since - at) / SETTLE);
  return 1 + WIDE * left * left;
}
