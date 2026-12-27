/**
 * How brightly each piece that is known to be right is lit (`gold.ts`). It
 * comes a moment after the piece that brought the plate to a dead end is let
 * go, so that the train is seen to go wrong first; it is bright for as long
 * as it takes to look round the plate, and then steady and quieter, being
 * there to be kept to and not to be looked at.
 */
import { MOST_HOLES } from './clue';
import { GOLD_AFTER } from './gold';
import { isChain, type Piece } from './train';

/** How long it takes to come, how long it is bright, and how long it is over settling, in seconds. */
export const COMES_OVER = 0.3,
  GLOWS_FOR = 1.2,
  SETTLES_OVER = 0.8;
/** How bright one is from then on. */
export const STEADY = 0.6;

/** When there is nothing more to come of one. */
const SETTLED = GOLD_AFTER + COMES_OVER + GLOWS_FOR + SETTLES_OVER;

/** How bright one is so long after it was known to be right. */
function brightness(seconds: number): number {
  const since = seconds - GOLD_AFTER;
  if (since < COMES_OVER) return Math.max(0, since / COMES_OVER);
  const settling = Math.min(1, Math.max(0, (since - COMES_OVER - GLOWS_FOR) / SETTLES_OVER));
  return 1 - (1 - STEADY) * settling;
}

/** Two to a hole, one for each tier, and the last for the chain, of which there is one at the most. */
const CHAIN = MOST_HOLES * 2;
const placeOf = (piece: Piece) => (isChain(piece) ? CHAIN : piece.hole * 2 + piece.tier);

export class Gilding {
  /** How long the piece in each place has been gold, in seconds, and nothing where there is none that is. */
  private readonly age = new Float64Array(CHAIN + 1);
  private readonly now = new Uint8Array(CHAIN + 1);

  /** Another level is open: what is gold on it as it opens has been so all along. */
  opened(gold: readonly Piece[]) {
    this.age.fill(0);
    for (const piece of gold) this.age[placeOf(piece)] = SETTLED;
  }

  /** `calm` for a player who has asked for less motion, for whom it is there at once. */
  step(dt: number, gold: readonly Piece[], calm: boolean) {
    this.now.fill(0);
    for (const piece of gold) this.now[placeOf(piece)] = 1;
    for (let i = 0; i < this.age.length; i++)
      this.age[i] = !this.now[i] ? 0 : calm ? SETTLED : Math.min(SETTLED, this.age[i] + dt);
  }

  /** How bright this one is, from nothing to one. */
  of(piece: Piece): number {
    return brightness(this.age[placeOf(piece)]);
  }
}
