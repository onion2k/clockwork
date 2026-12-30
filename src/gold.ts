/**
 * What is known to be right. A player who asks is told, before anything else,
 * which of what is on the plate to keep: those turn gold, and stay so. Nobody
 * who has not asked is told anything, however wrong it goes.
 *
 * It came by itself once, at every dead end. That was as often as not on just
 * the plates that had something to work out, and gave two fifths of the answer
 * away ten seconds in.
 */
import { has, nearest } from './hint';
import type { Piece } from './train';

/** The answers that have every one of these pieces in them. */
export const holding = (answers: readonly (readonly Piece[])[], pieces: readonly Piece[]) =>
  answers.filter((answer) => pieces.every((p) => has(answer, p)));

/**
 * All that is known to be right once a plate has been asked about, on it or off it, with what was `known` before. It is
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
