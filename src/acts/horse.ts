/**
 * A horse in two halves, each on a reel of cards that are flicked down one
 * after another, as they are in a pier-end peep show: its hindquarters on the
 * spring's and its head and shoulders on the last wheel's. Together the eye
 * sees one horse, that gallops up to a hedge and over it.
 *
 * What is on each card is drawn in `machines/horse.ts`. This is which of them
 * is before the eye, and on which of them there is a hoof to be heard.
 */
import { Act, frac, off, rise, type Cue, type Kind } from './act';

/** How many cards there are on a reel, which is a beat of it; and how much of its time each is flicked down in. */
export const CARDS = 16;
const FLICKS = 0.36;

/** Which card is before the eye, so far through a beat; and how far down it has come off the one behind it, from 0 to 1. */
export const card = (u: number) => Math.min(CARDS - 1, Math.floor(frac(u) * CARDS));
export const flick = (u: number) => rise(1 - FLICKS, 1, frac(frac(u) * CARDS));

/** The card on which the horse springs, off both its hind feet; and the one on which it is down again on its fore feet. */
export const SPRINGS = 6,
  LANDS = 11;

export class Horse extends Act {
  /** Which card each reel has before the eye, and how far down that has come. */
  readonly cards: [number, number] = [0, 0];
  readonly falls: [number, number] = [0, 0];
  /** How far the first had gone when it was last told. */
  private was = 0;

  /** How far round each reel is. */
  step({ a, b, whole, right, heard, calm }: Cue) {
    this.red = frac(a);
    this.blue = frac(b);
    this.cards[0] = card(a);
    this.cards[1] = card(b);
    // with less motion asked for a card is followed by the next, and nothing is seen to fall
    this.falls[0] = calm ? 0 : flick(a);
    this.falls[1] = calm ? 0 : flick(b);
    // what goes wrong is told of once to a gallop. The two are one horse while they are nearer than half a card, since what
    // is put right comes to be nearer and nearer and never quite the same; and nothing is wrong with two on their way to that
    if (whole) this.stuck = false;
    if (!right && off(a - b) * CARDS > 0.5) this.knock();
    this.rang = heard && (this.comes(a, SPRINGS) || this.comes(a, LANDS));
    this.was = a;
  }

  /** Whether the first has come to this card in this step. */
  private comes(a: number, at: number) {
    return Math.floor(a - at / CARDS) !== Math.floor(this.was - at / CARDS);
  }

  amiss() {
    const { cards, falls } = this;
    return [0, 1].flatMap((i) => [
      ...(cards[i] >= 0 && cards[i] < CARDS ? [] : [`there is no card ${cards[i]} on a reel of the horse`]),
      ...(falls[i] >= 0 && falls[i] <= 1 ? [] : [`a card of the horse is ${falls[i]} of the way down`]),
    ]);
  }
}

export const HORSE: Kind = { beat: 0, worst: [0, 0.5], act: () => new Horse() };
