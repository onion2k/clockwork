/**
 * The solver: every train that solves a level, with nothing in it that could
 * be left out. The levels gate counts them, and a hint is one of them.
 *
 * It builds outward from the spring, a wheel at a time, since a wheel nothing
 * turns is never needed. That misses no answer for being built in the wrong
 * order. Everything `fits` refuses of a wheel is either about one piece alone
 * or about two of them, and it refuses those two whichever goes on first, so
 * wheels go on in any order or in none. A chain needs its two wheels and then
 * refuses in the same way, so a set of pieces that fits still fits with any of
 * them left out. And every wheel of an answer is turned by the spring, so
 * there is an order in which each goes onto an axle already turning, meshes
 * with a wheel on one, or comes with a chain from one.
 *
 * A chain is only ever put on together with the wheel it carries the turning
 * to, or round one of the level's own, which is there already, while that
 * stands still. One
 * put between two axles that both turn already gives neither anything new,
 * then or later, and could always be left out of an answer.
 *
 * With two steppers there is one thing more that is about three pieces, a wheel in the teeth of both, and it is asked of
 * `fits` in the same way, of every wheel once a stepper is on and of each stepper as it goes on. What each turns is its own,
 * and what meets further on is locked, which nothing added undoes. So the two go on as each one's axle comes to be turned, in
 * whichever order. A train is an answer where every dial is right and each by a stepper of its own: which half of the beat
 * each goes in is the player's to turn, and no answer says.
 *
 * A stepper misses no answer either. It needs the wheel under it as a chain needs its two. Only its axle turns it, so it
 * does nothing in an answer unless the spring turns that axle first, and it goes on once it does: what is in its teeth
 * then meshes with a wheel on a turning axle like any other. Without it nothing changes but that what it turned stops,
 * so taking a piece out still cannot give a dial another speed or beat. What it refuses besides is a second wheel in its
 * teeth, which is about three pieces and not two, so once it is on `fits` is asked of each wheel after it, as for a
 * chain. It goes on the empty plate's list as the plain 2 it is the size of, and is not counted against the tray's wheels.
 * The order of the answers needs no minding of it: a level's answers all have a stepper where a dial of it has a beat,
 * and none where none has.
 *
 * Where the spring's wheel changes over, an answer has to be right both ways, and a train that locks either way is dropped,
 * for it locks still whatever is added. Every wheel of an answer is turned in one half or the other, so there is an order in
 * which each goes on in the teeth of a wheel that is turned in either, the spring's being there on both tiers for that. A
 * chain needs nothing more: in that order it goes on with whichever of its two ends is come to last, as it does anywhere,
 * or round one of the level's own while that stands still in both.
 */
import type { Level, Size } from './level';
import {
  allRight,
  allWheels,
  fits,
  fixed,
  meshes,
  speeds,
  springOf,
  type Chain,
  type Part,
  type Piece,
  type Tier,
  type Turning,
} from './train';

/** How many of each size there are to place; a budget has a slot for any size, so its only limit is the total. */
function stock({ tray }: Level): Record<Size, number> {
  const of = (size: Size) => (tray.kind === 'budget' ? tray.cap : tray.sizes.filter((s) => s === size).length);
  return { 1: of(1), 2: of(2), 3: of(3), 4: of(4) };
}

/** A set of wheels, by their numbers among the candidates, and the chain on them where there is one. */
interface Train {
  readonly wheels: readonly number[];
  readonly chain: Chain | null;
}

/**
 * Every train of at most `most` wheels from the level's tray that solves it, with no piece in it that is not needed.
 * An answer lists its wheels and then its chain, and so goes on in the order it is listed. `told` is given how fast every
 * hole goes with each train that is looked at on the way, and what is in it, which is every one that turns and solves nothing yet, and each
 * that does solve it; and where the spring's wheel changes over, how fast they go with it on the upper tier as well.
 */
export function answers(
  level: Level,
  most?: number,
  told?: (turning: readonly (Turning | null)[], on: readonly Piece[], up?: readonly (Turning | null)[]) => void,
): Piece[][] {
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
  // which pairs cannot both be on, worked out once: it is all there is to know of whether a set fits, but for what is
  // asked again as a chain or a stepper goes on
  const shapes: Part[] = [...candidates];
  // a stepper would be refused for having nothing under it, so it is taken for what it is the shape of
  if (level.steps)
    for (let hole = 1; hole < level.holes.length; hole++) {
      const shape: Part = { hole, tier: 1, size: 2 };
      if (fits(level, [], shape)) continue;
      candidates.push({ ...shape, ticks: true });
      shapes.push(shape);
    }
  const clash = shapes.map((a) => shapes.map((b) => fits(level, [a], b) !== null));

  const piecesOf = ({ wheels, chain }: Train): Piece[] => {
    const placed: Piece[] = wheels.map((i) => candidates[i]);
    return chain ? [...placed, chain] : placed;
  };

  const found: Train[] = [];
  const seen = new Set<string>();
  const grow = (train: Train): void => {
    const { wheels: chosen, chain } = train;
    const placed = chosen.map((i) => candidates[i]);
    const pieces = piecesOf(train);
    const turning = speeds(level, pieces);
    // a locked train stays locked, whatever is added to it
    if (turning === 'locked') return;
    // how it goes the other way, where there is one: a level is listed with the spring's wheel down, so that is up
    const other = level.over ? speeds(level.over, pieces) : null;
    if (other === 'locked') return;
    const turns = (hole: number) => !!(turning[hole] || other?.[hole]);
    if (other) told?.(turning, pieces, other);
    else told?.(turning, pieces);
    if (allRight(level, pieces)) {
      // Taking a piece out can stop a dial but cannot give it another speed, so a piece is needed where the level is
      // no longer solved without it. Whatever is added to a solved train is not needed, so it is grown no further.
      // A chain left short of a wheel turns nothing, so a wheel taken out takes its chain with it.
      if (pieces.every((_, i) => !allRight(level, [...pieces.slice(0, i), ...pieces.slice(i + 1)]))) found.push(train);
      return;
    }
    /** Looked at once, whichever of the many orders a set of pieces is reached by. */
    const go = (wheels: readonly number[], link: Chain | null) => {
      const key = `${wheels.join()}${JSON.stringify(link)}`;
      if (seen.has(key)) return;
      seen.add(key);
      grow({ wheels, chain: link });
    };
    const link = (tier: Tier, a: number, b: number): Chain => ({ tier, from: Math.min(a, b), to: Math.max(a, b) });
    // the wheels that turn, the level's own among them once they do: what goes on next is turned by one of these
    const wheels = allWheels(level, pieces);
    if (level.over) wheels.push(springOf(level.over));
    const on = wheels.filter((w) => turns(w.hole));
    if (!chain && level.chains)
      for (const { hole, tier } of fixed(level))
        if (!turns(hole))
          for (const w of on) {
            const to = link(tier, w.hole, hole);
            if (!fits(level, placed, to)) go(chosen, to);
          }
    const ticking = level.steps > 0 ? placed.filter((p) => p.ticks).length : 0,
      stepped = ticking > 0;
    const full = chosen.length - ticking >= limit;
    if (full && !level.steps) return;
    candidates.forEach((part, i) => {
      if (part.ticks) {
        // there are only so many to a level, and one does nothing on an axle that stands
        if (ticking >= level.steps || !turns(part.hole)) return;
      } else if (full || placed.filter((p) => p.size === part.size && !p.ticks).length >= left[part.size]) return;
      if (chosen.some((j) => clash[j][i])) return;
      const add = (along: Chain | null) =>
        go(
          [...chosen, i].sort((a, b) => a - b),
          along,
        );
      // the matrix has settled the wheels, so only a chain or a stepper already on is left to ask about, and whether a
      // stepper has what it needs
      const refused = (chain || stepped || part.ticks) && fits(level, pieces, part);
      if (!refused && (turns(part.hole) || on.some((w) => meshes(level, w, part)))) add(chain);
      if (chain || !level.chains || part.ticks || (stepped && refused)) return;
      for (const { hole } of on) {
        const to = link(part.tier, hole, part.hole);
        if (!fits(level, [...placed, part], to)) add(to);
      }
    });
  };
  grow({ wheels: [], chain: null });

  // Fewest wheels first, then by the wheels themselves: the candidates are in order, so their numbers will do. A
  // train with a chain never has the wheels of one without, which would be solved already and leave the chain not
  // needed. Two that differ only in their chain compare as nothing and stay in the order they were come upon.
  found.sort(({ wheels: a }, { wheels: b }) => {
    const differ = a.findIndex((i, k) => i !== b[k]);
    return a.length - b.length || a[differ] - b[differ];
  });
  return found.map(piecesOf);
}
