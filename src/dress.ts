/**
 * What a level's plate is dressed with, and where: glass with works behind
 * it, a gauge, a sight glass, a lever and gems. None of it is part of the
 * puzzle, so none stands where a wheel could ever go. That is worked out from
 * what fits on the bare plate, right or wrong, and never from the answers: a
 * bare place on the plate tells nobody anything.
 *
 * The same level is always dressed the same, by its name.
 */
import { SIZES, type Level, type Point } from './level';
import { seeded } from './random';
import { fits, fixed, type Tier } from './train';
import { holeAt, PLATE, UNIT } from './view';

export type Kind = 'window' | 'gauge' | 'glass' | 'lever' | 'gem';

/** Something let into the plate: its middle, how far out it reaches, and what chance gave it to be told from others by. */
export interface Fitting {
  readonly kind: Kind;
  readonly x: number;
  readonly y: number;
  readonly r: number;
  /** From 0 to 1. */
  readonly chance: number;
}

/** The least room each kind has to have, the most it takes, and how many of it a plate has at the most. */
export const KINDS: Readonly<Record<Kind, { readonly least: number; readonly most: number; readonly count: number }>> =
  {
    window: { least: 8, most: 13.5, count: 2 },
    glass: { least: 7.5, most: 11, count: 1 },
    gauge: { least: 5.6, most: 8, count: 1 },
    lever: { least: 6, most: 8, count: 1 },
    gem: { least: 3, most: 3, count: 3 },
  };
const ORDER = Object.keys(KINDS) as Kind[];

/** How far a fitting keeps from a wheel's teeth and from another, and from the lines let into the plate's border. */
const APART = 1.5,
  BORDER = 5.5;
/** How far round a hole its bush reaches. */
const BUSH = 4.5;
/**
 * The plaque, at the middle of the plate's foot, and how tall the number on it is. The lowest wheel there can be comes
 * over the plaque's top edge and stops short of the number.
 */
export const PLAQUE = { x: PLATE.x, y: PLATE.y - PLATE.h / 2 + 3.8, w: 20, h: 5.4, figure: 2.4 } as const;
/** What is at every corner, from the corner screw: the screw, and the two scrolls beside it. */
const CORNER = { x: PLATE.w / 2 - 9, y: PLATE.h / 2 - 9 } as const;
const SCROLLS: readonly (readonly [number, number, number])[] = [
  [0, 0, 3.5],
  [-8.4, 0, 4],
  [0, -8.4, 4],
];

type Disc = readonly [x: number, y: number, r: number];

/** Every round of the plate a wheel could ever cover, and the holes' own. */
function reach(level: Level): Disc[] {
  const discs: Disc[] = level.holes.map((_, i) => [...at(level, i), BUSH]);
  const covers = (hole: number, size: number) => discs.push([...at(level, hole), size * UNIT + APART]);
  for (const { hole, size } of fixed(level)) covers(hole, size);
  for (let hole = 0; hole < level.holes.length; hole++)
    for (const size of SIZES)
      if (([0, 1] as Tier[]).some((tier) => !fits(level, [], { hole, tier, size }))) covers(hole, size);
  return discs;
}
const at = (level: Level, hole: number): Point => holeAt(level, hole);

/** A number to begin from that is a word's own. */
const seedOf = (word: string) => [...word].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);

/**
 * What the level's plate is dressed with. `rich` is from 0, where there is little, to 1: a new player's first plates are
 * plain, so that there is nothing on them to wonder at but the puzzle.
 */
export function dress(level: Level, rich: number): Fitting[] {
  const random = seeded(seedOf(level.id));
  // how much room there is round each point of the plate, gone over a unit at a time
  const across = Math.floor(PLATE.w - 2 * BORDER),
    up = Math.floor(PLATE.h - 2 * BORDER),
    left = PLATE.x - across / 2,
    foot = PLATE.y - up / 2;
  const room = new Float32Array((across + 1) * (up + 1));
  const over = (each: (x: number, y: number, was: number) => number) => {
    for (let j = 0, k = 0; j <= up; j++)
      for (let i = 0; i <= across; i++, k++) room[k] = each(left + i, foot + j, room[k]);
  };
  const taken = reach(level);
  over((x, y) => {
    const fromX = Math.abs(x - PLATE.x),
      fromY = Math.abs(y - PLATE.y);
    let most = Math.min(PLATE.w / 2 - BORDER - fromX, PLATE.h / 2 - BORDER - fromY);
    for (const [dx, dy, r] of SCROLLS)
      most = Math.min(most, Math.hypot(fromX - CORNER.x - dx, fromY - CORNER.y - dy) - r);
    // as far as the plaque's box, which is as wide as the scrolls leave
    const outX = Math.max(0, fromX - PLAQUE.w / 2),
      outY = Math.max(0, y - PLAQUE.y - PLAQUE.h / 2);
    most = Math.min(most, Math.hypot(outX, outY) - APART);
    for (const [a, b, r] of taken) most = Math.min(most, Math.hypot(x - a, y - b) - r);
    return most;
  });

  const all: Fitting[] = [],
    more: Record<Kind, number> = { window: 0, glass: 0, gauge: 0, lever: 0, gem: 0 };
  for (const kind of ORDER) more[kind] = KINDS[kind].count;
  const most = 2 + Math.round(rich * 4);
  while (all.length < most) {
    let best = 0;
    for (let k = 1; k < room.length; k++) if (room[k] > room[best]) best = k;
    const wide = room[best];
    const can = ORDER.filter((kind) => more[kind] > 0 && KINDS[kind].least <= wide);
    if (!can.length) break;
    // a gem is for where nothing larger will go, and the first thing on a plate that has the room is glass
    const larger = can.filter((kind) => kind !== 'gem');
    const from = !all.length && can.includes('window') ? (['window'] as Kind[]) : larger.length ? larger : can;
    const kind = from[Math.floor(random() * from.length)];
    more[kind]--;
    const r = Math.min(wide, KINDS[kind].most),
      x = left + (best % (across + 1)),
      y = foot + Math.floor(best / (across + 1));
    all.push({ kind, x, y, r, chance: random() });
    over((a, b, was) => Math.min(was, Math.hypot(a - x, b - y) - r - APART));
  }
  return all;
}
