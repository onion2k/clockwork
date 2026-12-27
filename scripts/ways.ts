/**
 * Every way there is of reaching the blue wheel, right or wrong: which is what the levels gate asks of a level whose spring
 * waits, where nothing is to be found by trying, and a guess has to be able to fail (`plans/waits.md`).
 *
 * A way is a path from the spring's wheel: each next wheel in the teeth of the last, or on its shaft, or joined to it by the
 * level's one chain or belt, with no more of the tray than there is, and no piece in it that could be left out. The level's
 * own wheels are gone through like any other, and cost nothing. The turning goes along such a path, so every least train
 * that turns the blue wheel is one, and the solver's answers are those that turn it the way wanted.
 */
import { sameFraction, type Fraction, type Level, type Size, type Tier } from '../src/level';
import { chainsOf, fits, fixed, meshes, speeds, wheelsOf, SPRING, type Part, type Piece } from '../src/train';

export interface Way {
  readonly on: readonly Piece[];
  /** How fast the blue wheel goes by it, for the spring's one. */
  readonly turns: Fraction;
  /** Whether that is the speed that is wanted, and the way. */
  readonly right: boolean;
}

/** How many of this size, or in a budget of any, the tray still has beside what is on. */
function spare({ tray }: Level, on: readonly Piece[], size: Size): boolean {
  const wheels = wheelsOf(on);
  if (tray.kind === 'budget') return wheels.length < tray.cap;
  return wheels.filter((w) => w.size === size).length < tray.sizes.filter((s) => s === size).length;
}

/** Every way of reaching the blue wheel, that of the level's one dial, the shortest first. */
export function ways(level: Level): Way[] {
  const [dial] = level.dials;
  const own = fixed(level);
  const players: Part[] = level.holes.flatMap((_, hole) =>
    ([0, 1] as Tier[]).flatMap((tier) => ([1, 2, 3, 4] as Size[]).map((size) => ({ hole, tier, size }))),
  );
  const spot = ({ hole, tier }: Part) => hole * 2 + tier;
  /** How fast the blue wheel goes with these on, or null where it stands, or all is locked. */
  const blue = (on: readonly Piece[]): Fraction | null => {
    const turning = speeds(level, on);
    return turning === 'locked' ? null : turning[dial.hole];
  };
  const found = new Map<string, Way>();
  const kept = (on: readonly Piece[], turns: Fraction) => {
    // one whose pieces were reached round another way has one that could be left out
    if (on.some((_, i) => blue([...on.slice(0, i), ...on.slice(i + 1)]))) return;
    const key = on
      .map((p) => JSON.stringify(p))
      .sort()
      .join();
    found.set(key, { on, turns, right: sameFraction(turns, dial.want) });
  };
  const reach = (on: readonly Piece[], at: Part, been: ReadonlySet<number>) => {
    // a locked train stays locked, whatever is added to it
    if (speeds(level, on) === 'locked') return;
    const turns = blue(on);
    if (turns) kept(on, turns);
    else walk(on, at, new Set([...been, spot(at)]));
  };
  const walk = (on: readonly Piece[], at: Part, been: ReadonlySet<number>) => {
    for (const next of [...own, ...players]) {
      if (been.has(spot(next))) continue;
      const mine = !own.includes(next);
      if (mine && (!spare(level, on, next.size) || fits(level, on, next))) continue;
      const wheels = mine ? [...on, next] : on;
      if (meshes(level, at, next) || (next.hole === at.hole && next.tier !== at.tier)) reach(wheels, next, been);
      if (!level.chains || chainsOf(on).length || next.tier !== at.tier || next.hole === at.hole) continue;
      const chain = { tier: next.tier, from: Math.min(at.hole, next.hole), to: Math.max(at.hole, next.hole) };
      if (!fits(level, wheels, chain)) reach([...wheels, chain], next, been);
    }
  };
  walk([], SPRING, new Set([spot(SPRING)]));
  return [...found.values()].sort((a, b) => a.on.length - b.on.length);
}
