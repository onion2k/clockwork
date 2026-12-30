/**
 * What is known to be right. A player who has got as far as a plate can go,
 * and has it wrong, is told which of what is on it to keep: those turn gold,
 * and stay so. Before that nothing is said, so that there is still a puzzle.
 *
 * It was seen in play that starting again is what makes a level slow, and
 * that two in five of the pieces taken off had been right.
 */
import { has, nearest, room } from './hint';
import { SIZES, type Level } from './level';
import { allRight, dialRight, fits, solved, speeds, wanted, type Piece } from './train';

/** How long after the last piece is let go it is told, in seconds: what is wrong is seen to go wrong first. */
export const GOLD_AFTER = 0.5;

/** Whether anything that is left in the tray would still go on, wherever that is and whatever it would be good for. */
function more(level: Level, placed: readonly Piece[]): boolean {
  const holes = level.holes.length;
  if (level.steps && room(level, placed, { hole: 0, tier: 1, size: 2, ticks: true }))
    for (let hole = 1; hole < holes; hole++)
      if (!fits(level, placed, { hole, tier: 1, size: 2, ticks: true })) return true;
  for (const tier of [0, 1] as const) {
    for (const size of SIZES)
      if (room(level, placed, { hole: 0, tier, size }))
        for (let hole = 1; hole < holes; hole++) if (!fits(level, placed, { hole, tier, size })) return true;
    if (room(level, placed, { tier, from: 0, to: 1 }))
      for (let from = 0; from < holes; from++)
        for (let to = from + 1; to < holes; to++) if (!fits(level, placed, { tier, from, to })) return true;
  }
  return false;
}

/**
 * Whether a plate can go no further as it is: it is locked, or a dial goes wrong, or what is on is joined so that it can
 * never come right, or there is nothing left that would go on. Putting more on mends none of them, nor a plate on which
 * every dial is right and the two that are to take turns go at once: that wants a tap, and everything on it is kept.
 */
export function deadEnd(level: Level, placed: readonly Piece[]): boolean {
  if (!placed.length || solved(level, placed)) return false;
  if (level.steps === 2 && allRight(level, placed)) return true;
  const turning = speeds(level, placed);
  if (turning === 'locked') return true;
  const wrong = level.dials.some((dial) => turning[dial.hole] !== null && !dialRight(dial, turning[dial.hole]));
  return wrong || wanted(level, placed).never || !more(level, placed);
}

/** The answers that have every one of these pieces in them. */
export const holding = (answers: readonly (readonly Piece[])[], pieces: readonly Piece[]) =>
  answers.filter((answer) => pieces.every((p) => has(answer, p)));

/**
 * All that is known to be right once a plate has come to a dead end, on it or off it, with what was `known` before. It is
 * always part of one answer. Where a level has more than one, that is one with everything in it that is gold and still on,
 * so that a piece is never gold and then not: what has been taken off since is let go of, if the answer has not got it.
 */
export function learnt(
  placed: readonly Piece[],
  known: readonly Piece[],
  answers: readonly (readonly Piece[])[],
): readonly Piece[] {
  const still = known.filter((p) => has(placed, p));
  return nearest(placed, holding(answers, still)).filter((p) => has(placed, p) || has(known, p));
}
