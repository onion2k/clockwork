/**
 * Where on its plate a level's toy stands, and how the shafts run to it from
 * the dials that drive it. It is worked out from what fits and never from the
 * answers, as what a plate is dressed with is: where no wheel or chain can
 * ever go, and where none can ever hide it from the eye.
 */
import { SIZES, type Level, type Point } from './level';
import { APART, fromLine, largest, Room } from './room';
import { fits, fixed, runs, type Chain, type Part, type Tier } from './train';
import { DIAL_R, DIAL_Z, hides, holeAt, onPlate, PLATE, THICK, TIER_Z, UNIT } from './view';

export interface Stand {
  readonly x: number;
  readonly y: number;
  /** How far out its frame reaches. */
  readonly r: number;
  /** The way each dial's shaft runs, from the dial's hole to the middle of the toy: straight, or with one corner. */
  readonly shafts: readonly (readonly Point[])[];
}

/** The most room a toy takes, and the least a level has to have for it to be worth looking at. */
export const MOST_ROOM = 17,
  LEAST_ROOM = 9;
/** How far a shaft keeps from a hole that is not its own, and from what the plate is dressed with. */
const CLEAR = 5.6;
export const SHAFT_APART = 2;
/** How far apart the corners are that are tried for a shaft, and how many places are tried for a toy before it is given up. */
const STEP = 4,
  TRIED = 600;

/** How far to each side of its run a chain reaches, and something over. */
const CHAIN_WIDE = 2.5;

/** Every run of every chain there could be, right or wrong, on the wheels it goes round and no others, as it is seen: from where, to where. */
export function lanes(level: Level): (readonly [Point, Point])[] {
  const out: (readonly [Point, Point])[] = [],
    own = fixed(level);
  if (!level.chains) return out;
  /** Every wheel that could be in a hole on this tier: the level's own, where it has one there. Over a rusted one there can be another. */
  const could = (hole: number, tier: Tier): Part[] => {
    const mine = own.find((p) => p.hole === hole && p.tier === tier);
    if (mine) return [mine];
    return SIZES.map((size) => ({ hole, tier, size })).filter((p) => !fits(level, [], p));
  };
  for (const tier of [0, 1] as Tier[])
    for (let from = 0; from < level.holes.length; from++)
      for (let to = from + 1; to < level.holes.length; to++)
        for (const a of could(from, tier))
          for (const b of could(to, tier)) {
            const put = [a, b].filter((p) => !own.includes(p)),
              chain: Chain = { tier, from, to };
            if ((put.length === 2 && fits(level, [a], b)) || fits(level, put, chain)) continue;
            for (const [ax, ay, bx, by] of runs(level, chain, a.size, b.size)) {
              const [x, y] = onPlate(level, ax, ay),
                [u, v] = onPlate(level, bx, by),
                up = hides(TIER_Z[tier]);
              out.push([
                [x, y + up],
                [u, v + up],
              ]);
            }
          }
  return out;
}

/** The shortest way for a shaft to run between them, clear of every other hole; null where there is none with one corner. */
function way(level: Level, hole: number, to: Point): Point[] | null {
  const from = holeAt(level, hole);
  const clear = (a: Point, b: Point) =>
    level.holes.every((_, i) => i === hole || fromLine(holeAt(level, i), a, b) >= CLEAR);
  if (clear(from, to)) return [from, to];
  let best: Point[] | null = null,
    least = Infinity;
  for (let x = PLATE.x - PLATE.w / 2 + 8; x <= PLATE.x + PLATE.w / 2 - 8; x += STEP)
    for (let y = PLATE.y - PLATE.h / 2 + 8; y <= PLATE.y + PLATE.h / 2 - 8; y += STEP) {
      const long = Math.hypot(x - from[0], y - from[1]) + Math.hypot(x - to[0], y - to[1]);
      if (long < least && clear(from, [x, y]) && clear([x, y], to)) [best, least] = [[from, [x, y], to], long];
    }
  return best;
}

/**
 * The room on a level's plate that is always seen: clear of every wheel there could be and of what it hides, and of every
 * chain too, unless only what is hidden is asked about: a chain is seen past.
 */
export function seen(level: Level, chains = true): Room {
  const room = new Room(level);
  // the eye looks up the plate from its foot, so what stands high hides what is behind it
  for (const { hole, tier, size } of largest(level)) {
    const [x, y] = holeAt(level, hole);
    room.keepOff([x, y + hides(TIER_Z[tier] + THICK / 2)], size * UNIT + APART / 2);
  }
  // a level with a rig has no dial that is seen
  if (!level.rig)
    for (const { hole } of level.dials) {
      const [x, y] = holeAt(level, hole);
      room.keepOff([x, y + hides(DIAL_Z)], DIAL_R + APART / 2);
    }
  if (chains) for (const [from, to] of lanes(level)) room.keepOffLine(from, to, CHAIN_WIDE);
  return room;
}

/** Where there is the most room that is always seen and every dial's shaft can come to; null for a level with no toy, or no such place. */
export function stand(level: Level): Stand | null {
  if (!level.toy) return null;
  const room = seen(level);
  for (let i = 0; i < TRIED; i++) {
    const k = room.widest(),
      at = room.at(k),
      shafts = level.dials.map(({ hole }) => way(level, hole, at));
    if (shafts.every((s) => s !== null)) return { x: at[0], y: at[1], r: Math.min(room.free[k], MOST_ROOM), shafts };
    // no way to it: the next widest
    room.free[k] = -Infinity;
  }
  return null;
}
