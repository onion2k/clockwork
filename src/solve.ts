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
 * to, or round a dial's, which is there already, while that stands still. One
 * put between two axles that both turn already gives neither anything new,
 * then or later, and could always be left out of an answer.
 */
import type { Level, Size } from './level';
import {
  allWheels,
  axleOf,
  fits,
  fixed,
  meshes,
  solved,
  speeds,
  type Chain,
  type Part,
  type Piece,
  type Tier,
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
 * An answer lists its wheels and then its chain, and so goes on in the order it is listed.
 */
export function answers(level: Level, most?: number): Piece[][] {
  const whole = level.tray.kind === 'budget' ? level.tray.cap : level.tray.sizes.length;
  const limit = Math.min(most ?? whole, whole);
  const own = fixed(level);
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
    if (solved(level, pieces)) {
      // Taking pieces out only ever stops wheels: it gives none another speed. A dial's hand stops with its wheel, and
      // one between two wheels is right with both turning or with one of them, and never with either set of them and
      // with fewer. So a piece is needed where the level is no longer solved without it, whatever else is left out.
      // And whatever is added to a solved train is not needed, or spoils it, so it is grown no further. A chain left
      // short of a wheel turns nothing, so a wheel taken out takes its chain with it.
      if (pieces.every((_, i) => !solved(level, [...pieces.slice(0, i), ...pieces.slice(i + 1)]))) found.push(train);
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
    // the wheels that turn, a dial's among them once it does: what goes on next is turned by one of these
    const on = allWheels(level, pieces).filter((w) => turning[axleOf(level, w)]);
    if (!chain && level.chains)
      for (const still of own)
        if (!turning[axleOf(level, still)])
          for (const w of on) {
            const to = link(still.tier, w.hole, still.hole);
            if (!fits(level, placed, to)) go(chosen, to);
          }
    if (chosen.length >= limit) return;
    candidates.forEach((part, i) => {
      if (placed.filter((p) => p.size === part.size).length >= left[part.size]) return;
      if (chosen.some((j) => clash[j][i])) return;
      const add = (along: Chain | null) =>
        go(
          [...chosen, i].sort((a, b) => a - b),
          along,
        );
      // the matrix has settled the wheels, so only a chain already on is left to ask about
      if (!(chain && fits(level, pieces, part)) && (turning[part.hole] || on.some((w) => meshes(level, w, part))))
        add(chain);
      if (chain || !level.chains) return;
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
