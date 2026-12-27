/**
 * The kind a level is expected to be, by what its answer is made of. The rule was found in the sixty that were played
 * first (`plans/twenty.md`), where the pretend player's figure did not say which were hard and these did. It gives a
 * kind and no figure, for levels of one kind could not be put in order.
 */
import type { Level } from '../src/level';
import { chainsOf, fixed, type Piece } from '../src/train';
import type { Grade } from '../src/trial/content';

export type { Grade };

/** How many free holes a plate has at the least to be called roomy: the sixty had three or four. */
export const ROOMY = 5;

/**
 * A rusted wheel is a clue, for it shows where part of the answer goes, and so is asked first. A chain or a belt round
 * the spring's own wheel is the hardest found: nothing turns, and so nothing is told, until it is on.
 */
export function gradeOf(level: Level, answer: readonly Piece[]): Grade {
  if (level.rusted.length) return 'gentle';
  const chains = chainsOf(answer);
  if (!chains.length) return 'wheels';
  // the spring's hole is the first
  return chains.some(({ from, to }) => from === 0 || to === 0) ? 'hard' : 'middling';
}

/** The holes that none of the level's own wheels is on, which are what a player has to think about. */
export const freeHoles = (level: Pick<Level, 'holes' | 'dials' | 'rusted'>): number =>
  // `fixed` asks for a whole level and reads no more than these of it
  level.holes.length - new Set(fixed(level as Level).map((w) => w.hole)).size;
