/**
 * The solver: every train that solves a level, with nothing in it that could
 * be left out. The levels gate counts them, and a hint is one of them.
 *
 * It builds outward from the spring, a part at a time, since a wheel nothing
 * turns is never needed. That misses no answer for being built in the wrong
 * order. Everything `fits` refuses is either about one part alone or about two
 * of them, and it refuses those two whichever goes on first: a set of parts
 * goes on in any order or in none. And every wheel of an answer is turned by
 * the spring, so there is an order in which each goes onto an axle already
 * turning, or meshes with a wheel on one.
 */
import type { Level, Size } from './level';
import { fits, meshes, solved, speeds, type Part, type Tier } from './train';

/** The spring's wheel, which the first part placed has to mesh with. */
const SPRING: Part = { hole: 0, tier: 0, size: 1 };

/** How many of each size there are to place; a budget has a slot for any size, so its only limit is the total. */
function stock({ tray }: Level): Record<Size, number> {
  const of = (size: Size) => (tray.kind === 'budget' ? tray.cap : tray.sizes.filter((s) => s === size).length);
  return { 1: of(1), 2: of(2), 3: of(3), 4: of(4) };
}

/** Every train of at most `most` parts from the level's tray that solves it, with no part in it that is not needed. */
export function answers(level: Level, most?: number): Part[][] {
  const whole = level.tray.kind === 'budget' ? level.tray.cap : level.tray.sizes.length;
  const limit = Math.min(most ?? whole, whole);
  const left = stock(level);

  // every part that could go on an empty plate, in the order the parts of an answer are given in; whether the tray
  // has one to spare is asked as each goes on
  const candidates: Part[] = [];
  for (let hole = 1; hole < level.holes.length; hole++)
    for (const tier of [0, 1] as Tier[])
      for (const size of [1, 2, 3, 4] as Size[])
        if (!fits(level, [], { hole, tier, size })) candidates.push({ hole, tier, size });
  // which pairs cannot both be on, worked out once: it is all there is to know of whether a set fits
  const clash = candidates.map((a) => candidates.map((b) => fits(level, [a], b) !== null));

  const found: number[][] = [];
  const seen = new Set<string>();
  const grow = (chosen: readonly number[]): void => {
    const placed = chosen.map((i) => candidates[i]);
    const turning = speeds(level, placed);
    // a locked train stays locked, whatever is added to it
    if (turning === 'locked') return;
    if (solved(level, placed)) {
      // Taking a part out can stop a dial but cannot give it another speed, so a part is needed where the level is
      // no longer solved without it. Whatever is added to a solved train is not needed, so it is grown no further.
      if (placed.every((_, i) => !solved(level, [...placed.slice(0, i), ...placed.slice(i + 1)])))
        found.push([...chosen]);
      return;
    }
    if (chosen.length >= limit) return;
    candidates.forEach((part, i) => {
      if (placed.filter((p) => p.size === part.size).length >= left[part.size]) return;
      if (chosen.some((j) => clash[j][i])) return;
      if (!turning[part.hole] && ![SPRING, ...placed].some((w) => meshes(level, w, part))) return;
      const next = [...chosen, i].sort((a, b) => a - b);
      // one set of parts is reached by many orders, and is looked at once
      const key = next.join();
      if (seen.has(key)) return;
      seen.add(key);
      grow(next);
    });
  };
  grow([]);

  // fewest parts first, then by the parts themselves: the candidates are in order, so their numbers will do
  found.sort((a, b) => {
    const differ = a.findIndex((i, k) => i !== b[k]);
    return a.length - b.length || a[differ] - b[differ];
  });
  return found.map((set) => set.map((i) => candidates[i]));
}
