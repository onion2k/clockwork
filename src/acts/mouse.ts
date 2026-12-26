/**
 * A clockwork mouse on a cheese. The spring rolls the cheese round under it,
 * and the last wheel works its legs. Together it runs and stays on the top;
 * too slow, and it is carried off backwards, and too fast it runs off the front.
 */
import { Act, frac, type Cue, type Kind } from './act';

/** How far along the cheese it goes for a beat that the one has over the other, where 1 is as far as it can. */
const SLIPS = 1.6;
/** How soon it is back on the top once the two keep time, how fast it is thrown back by what stops it, and how soon it has its feet again. */
const RETURNS = 2.2,
  THROWN = 2.8,
  STEADIES = 2;
/** How many strides it has for a turn of what works its legs. */
export const STRIDES = 3;
/** How long it is head over heels for. */
export const TUMBLES = 0.7;

export class Mouse extends Act {
  /** Where it is, from -1 where the cheese has carried it off the back to 1 at the front. */
  at = 0;
  /** How long ago it was knocked over. */
  fell = Infinity;
  private flung = 0;
  private a = NaN;
  private b = NaN;

  /** How far round the wheel under the cheese is, and what works the mouse. */
  step({ a, b, dt, whole, right, heard, calm }: Cue) {
    this.red = frac(a);
    this.blue = frac(b);
    this.rang = heard && whole;
    this.fell += dt;
    if (dt && !Number.isNaN(this.a)) {
      const over = b - this.b - (a - this.a);
      this.at += SLIPS * Math.max(-0.2, Math.min(0.2, over)) + this.flung * dt;
      if (right) this.at *= Math.exp(-RETURNS * dt);
      this.flung *= Math.exp(-STEADIES * dt);
      if (Math.abs(this.at) >= 1) {
        this.at = Math.sign(this.at);
        this.flung = -this.at * THROWN;
        if (!calm) this.fell = 0;
        this.knock();
      } else if (Math.abs(this.at) < 0.8) this.stuck = false;
    }
    this.a = a;
    this.b = b;
  }

  amiss() {
    return Math.abs(this.at) <= 1 ? [] : [`the mouse is ${this.at} of the way along the cheese`];
  }
}

export const MOUSE: Kind = { beat: 0, worst: [0, 0.5], act: () => new Mouse() };
