/**
 * A rowing boat with an oar worked by the spring and an oar worked by the last
 * wheel. Where the one pulls as the other does it goes straight ahead, and
 * where one pulls harder it swings round until it runs into something.
 */
import { Act, frac, type Cue, type Kind } from './act';

const TURN = Math.PI * 2;
/** How far round the boat swings before it is stopped, in radians. */
export const MOST = 0.55;
/** How hard an oar turns it, and how soon it comes straight again by itself, for each beat; how soon it does once the two pull together, for each second; and how hard it is sent back by what stops it. */
const PULLS = 2.6,
  STEERS = 0.45,
  STRAIGHTENS = 1.8,
  BACK = 1.2;
/** How far it goes on for a stroke of both. */
const GOES = 0.5;

/** How hard an oar pulls, so far round: it is in the water for the half of its turn, and out of it for the other. */
export const pull = (u: number) => Math.max(0, Math.sin(TURN * u));

export class Boat extends Act {
  /** How far round it has swung, to the left where the last wheel's oar pulls the harder; and how far on it has gone. */
  turn = 0;
  on = 0;
  /** How fast it is going back from what stopped it. */
  private back = 0;
  private a = NaN;
  private b = NaN;

  /** How far round each oar is. */
  step({ a, b, dt, whole, right, heard, calm }: Cue) {
    this.red = frac(a);
    this.blue = frac(b);
    this.rang = heard && whole;
    if (dt && !Number.isNaN(this.a)) {
      const one = pull(this.red) * Math.max(-0.2, Math.min(0.2, a - this.a)),
        two = pull(this.blue) * Math.max(-0.2, Math.min(0.2, b - this.b));
      this.on += GOES * (one + two);
      this.turn += PULLS * (two - one) - STEERS * this.turn * Math.abs(a - this.a) + this.back * dt;
      if (right) this.turn *= Math.exp(-STRAIGHTENS * dt);
      this.back *= Math.exp(-3 * dt);
      if (Math.abs(this.turn) > MOST) {
        this.turn = Math.sign(this.turn) * MOST;
        if (!calm) this.back = -Math.sign(this.turn) * BACK;
        this.knock();
      } else if (Math.abs(this.turn) < 0.8 * MOST) this.stuck = false;
    }
    this.a = a;
    this.b = b;
  }

  amiss() {
    if (!Number.isFinite(this.on)) return ['the boat is nowhere'];
    return Math.abs(this.turn) <= MOST ? [] : [`the boat has swung ${this.turn} round`];
  }
}

export const BOAT: Kind = { beat: 0, worst: [0, 0.5], act: () => new Boat() };
