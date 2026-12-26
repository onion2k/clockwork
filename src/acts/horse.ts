/**
 * A horse in two halves, each on a reel of cards that are flicked down one
 * after another, as they are in a pier-end peep show: its hindquarters on the
 * spring's and its head and shoulders on the last wheel's. Together the eye
 * sees one horse, that gallops up to a hedge and over it.
 */
import { Act, frac, rise, type Cue, type Kind } from './act';

/** How many cards there are on a reel, which is a beat of it; and how much of its time each is flicked down in. */
export const CARDS = 16;
const FLICKS = 0.3;

/** Which card is before the eye, so far through a beat; and how far down the next has come over it, from 0 to 1. */
export const card = (u: number) => Math.min(CARDS - 1, Math.floor(frac(u) * CARDS));
export const flick = (u: number) => rise(1 - FLICKS, 1, frac(frac(u) * CARDS));

export class Horse extends Act {
  /** How far round each reel is. */
  step({ a, b, whole, half, heard }: Cue) {
    this.red = frac(a);
    this.blue = frac(b);
    const one = card(a) === card(b);
    // what goes wrong is told of once to a gallop, since backwards the two may never come to be one
    if (one || whole) this.stuck = false;
    if (!one) this.knock();
    this.rang = heard && (whole || half);
  }
}

export const HORSE: Kind = { beat: 0, worst: [0, 0.5], act: () => new Horse() };
