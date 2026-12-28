/**
 * What a level's plate is dressed with, and where: glass with works behind
 * it, a gauge, a sight glass, a lever and gems. None of it is part of the
 * puzzle, so none stands where a wheel could ever go. That is worked out from
 * what fits on the bare plate, right or wrong, and never from the answers: a
 * bare place on the plate tells nobody anything.
 *
 * A level with a rig has none of it: there everything on the plate is the
 * player's and everything under it the machine's, and a wheel behind glass
 * that is neither would be one more thing to wonder about.
 *
 * The same level is always dressed the same, by its name.
 */
import type { Level } from './level';
import { seeded } from './random';
import { APART, Room } from './room';
import { SHAFT_APART, stand, type Stand } from './stand';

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
/** How many there are on the last plate of all. */
const MOST = 4;

/** How many levels it is before a plate is as rich as it gets, where a game or a part of it is that long. */
const GROWN = 69;

/** How richly the `number`th plate of `of` is dressed. What comes after so many of them takes nothing from those before it. */
export const richness = (number: number, of: number): number =>
  of > 1 ? Math.min(1, (number - 1) / (Math.min(of, GROWN) - 1)) : 1;

/** A number to begin from that is a word's own. */
const seedOf = (word: string) => [...word].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);

/**
 * What the level's plate is dressed with, beside its toy, which has the first of the room. `rich` is from 0, where there
 * is nothing, to 1: a new player's first plates are plain, so that there is nothing on them to wonder at but the puzzle.
 */
export function dress(level: Level, rich: number, toy: Stand | null = stand(level)): Fitting[] {
  if (level.rig) return [];
  const random = seeded(seedOf(level.id)),
    room = new Room(level);
  if (toy) {
    room.keepOff([toy.x, toy.y], toy.r + APART);
    for (const shaft of toy.shafts)
      shaft.slice(1).forEach((to, i) => {
        room.keepOffLine(shaft[i], to, SHAFT_APART);
      });
  }

  const all: Fitting[] = [],
    more: Record<Kind, number> = { window: 0, glass: 0, gauge: 0, lever: 0, gem: 0 };
  for (const kind of ORDER) more[kind] = KINDS[kind].count;
  const most = Math.round(rich * MOST);
  while (all.length < most) {
    const best = room.widest(),
      wide = room.free[best];
    const can = ORDER.filter((kind) => more[kind] > 0 && KINDS[kind].least <= wide);
    if (!can.length) break;
    // a gem is for where nothing larger will go, and the first thing on a plate that has the room is glass
    const larger = can.filter((kind) => kind !== 'gem');
    const from = !all.length && can.includes('window') ? (['window'] as Kind[]) : larger.length ? larger : can;
    const kind = from[Math.floor(random() * from.length)];
    more[kind]--;
    const r = Math.min(wide, KINDS[kind].most),
      [x, y] = room.at(best);
    all.push({ kind, x, y, r, chance: random() });
    room.keepOff([x, y], r + APART);
  }
  return all;
}
