/**
 * A sea serpent whose back is on a row of rods, every other one of them on the
 * spring's crankshaft and those between on the last wheel's. Together they
 * send one long wave down it.
 */
import { Act, frac, off, type Cue, type Kind } from './act';

/** How far out of step the two are when its back is broken, as a share of the most they can be, and when it is mended again. */
const BREAKS = 0.8,
  MENDS = 0.5;

export class Serpent extends Act {
  /** How far out of step the two halves of its back are, from 0 to 1. */
  kinked = 0;

  /** How far round each crankshaft is. */
  step({ a, b, whole, heard }: Cue) {
    this.red = frac(a);
    this.blue = frac(b);
    this.kinked = 2 * off(b - a);
    if (this.kinked > BREAKS) this.knock();
    else if (this.kinked < MENDS) this.stuck = false;
    this.rang = heard && whole;
  }

  amiss() {
    return this.kinked >= 0 && this.kinked <= 1 ? [] : [`the serpent is ${this.kinked} out of step with itself`];
  }
}

export const SERPENT: Kind = { beat: 0, worst: [0, 0.5], act: () => new Serpent() };
