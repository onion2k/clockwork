/**
 * The working of the levels gate: that every level can be solved, that a
 * budget's par can be beaten, that no plate can be laid whose teeth do not
 * line up, and that neither the answers nor how often luck finds one has
 * moved without being written down. `levels-check.ts` is the command.
 *
 * Nothing here has a tolerance: the solver and the luck are the same every
 * time, so both are held exactly.
 */
import type { Level, Size } from '../src/level';
import { linesUp } from '../src/phase';
import { seeded, type Random } from '../src/random';
import { answers } from '../src/solve';
import { fits, solved, type Part, type Tier } from '../src/train';

/** `src/answers.json`: every answer to every level, by its id. */
export type Answers = Record<string, Part[][]>;
/** `scripts/levels-baseline.json`: the share of random tries that solve each level. */
export type Randoms = Record<string, number>;

export interface Figures {
  answers: Part[][];
  random: number;
}

/** What says whether a part goes on: the rules', and a test's own where it wants a plate the room would not hold. */
export type Fits = typeof fits;

/** How many times a level is tried at random: enough for the figure to mean something to a tenth of a percent or so. */
export const TRIES = 6000;

const SIZES: Size[] = [1, 2, 3, 4];

/** Whether the tray holds all of these at once. */
function held({ tray }: Level, parts: readonly Part[]): boolean {
  if (tray.kind === 'budget') return parts.length <= tray.cap;
  return SIZES.every((s) => parts.filter((p) => p.size === s).length <= tray.sizes.filter((t) => t === s).length);
}

/** Every part there is that fits on the empty plate, a size once however many of it the tray holds. */
function everyPart(level: Level, tiers: readonly Tier[] = [0, 1], goes: Fits = fits): Part[] {
  return level.holes.flatMap((_, hole) =>
    tiers.flatMap((tier) =>
      SIZES.map((size) => ({ hole, tier, size })).filter((p) => held(level, [p]) && !goes(level, [], p)),
    ),
  );
}

/**
 * How often someone who places parts blindly solves a level: any part from
 * what is left in the tray, anywhere it fits, until the level is solved or
 * nothing more will go on. A budget stops at its cap.
 */
export function luck(level: Level, tries = TRIES, random: Random = seeded(1)): number {
  const all = everyPart(level);
  // whether two parts can be on together does not depend on anything else, so it is asked once for each pair
  const goes = new Map(all.map((a) => [a, new Set(all.filter((b) => !fits(level, [a], b)))]));
  let hits = 0;
  for (let i = 0; i < tries; i++) {
    const placed: Part[] = [];
    let can = all;
    while (can.length) {
      const part = can[Math.floor(random() * can.length)];
      placed.push(part);
      if (solved(level, placed)) {
        hits++;
        break;
      }
      can = can.filter((p) => goes.get(part)!.has(p) && held(level, [...placed, p]));
    }
  }
  return hits / tries;
}

/**
 * A filling of one tier from the tray whose teeth cannot all line up, or null
 * where there is none. Each tier is enough by itself: whatever else is on the
 * plate, the wheels of one tier could have been laid without it.
 *
 * The room as it is holds no such loop: the smallest, a rhombus on two 3-4-5s,
 * is wider than it is. This is here for the day the room or the holes change.
 */
export function loopAgainst(level: Level, goes: Fits = fits): Part[] | null {
  for (const tier of [0, 1] as Tier[]) {
    const parts = everyPart(level, [tier], goes);
    const fill = (hole: number, placed: Part[]): Part[] | null => {
      if (hole === level.holes.length) return linesUp(level, placed) ? null : placed;
      let bad = fill(hole + 1, placed);
      for (const part of parts) {
        if (bad) break;
        if (part.hole !== hole || !held(level, [...placed, part]) || goes(level, placed, part)) continue;
        bad = fill(hole + 1, [...placed, part]);
      }
      return bad;
    };
    const bad = fill(1, []);
    if (bad) return bad;
  }
  return null;
}

export function work(level: Level): Figures {
  return { answers: answers(level), random: luck(level) };
}

const named = (level: Level, { hole, tier, size }: Part) =>
  `a ${size} at ${level.holes[hole].join(',')} ${tier ? 'upper' : 'lower'}`;

/** What is wrong with the levels themselves, whatever was written down before: none of these may be written over. */
export function faults(levels: readonly Level[], figures: readonly Figures[], goes: Fits = fits): string[] {
  return levels.flatMap((level, i) => {
    const out: string[] = [];
    const fail = (why: string) => out.push(`${level.id}: ${why}`);
    if (levels.findIndex((l) => l.id === level.id) !== i) fail('two levels share this id');
    // the answers come fewest parts first
    const best = figures[i].answers.at(0)?.length;
    if (best === undefined) fail('no answer');
    else if (level.tray.kind === 'budget' && level.tray.par < best + 1)
      fail(`par ${level.tray.par} is not at least one over the best, ${best}`);
    const loop = loopAgainst(level, goes);
    if (loop) fail(`the teeth cannot line up with ${loop.map((p) => named(level, p)).join(', ')}`);
    return out;
  });
}

export const percent = (share: number | undefined) =>
  share === undefined ? 'none' : `${Number((share * 100).toFixed(2))}%`;

/** A line for each figure that is not what was written down, saying what moved from what to what. */
export function changes(
  levels: readonly Level[],
  figures: readonly Figures[],
  was: Answers,
  randoms: Randoms,
): string[] {
  const out = levels.flatMap(({ id }, i) => {
    const lines: string[] = [];
    const now = figures[i];
    const before = was[id] as Part[][] | undefined;
    // compared part by part, so that how the file is laid out, or the order of a part's fields, is no change
    const text = (set: Part[][]) => JSON.stringify(set.map((a) => a.map((p) => [p.hole, p.tier, p.size])));
    if (!before || text(before) !== text(now.answers)) {
      const same = before?.length === now.answers.length ? ', and not the same ones' : '';
      lines.push(`${id}: answers ${before?.length ?? 'none'} -> ${now.answers.length}${same}`);
    }
    if (randoms[id] !== now.random) lines.push(`${id}: random ${percent(randoms[id])} -> ${percent(now.random)}`);
    return lines;
  });
  const gone = [...new Set([...Object.keys(was), ...Object.keys(randoms)])];
  for (const id of gone.filter((g) => !levels.some((l) => l.id === g)))
    out.push(`${id}: in the files, and no such level`);
  return out;
}
