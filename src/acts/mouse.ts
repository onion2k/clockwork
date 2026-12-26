/**
 * A clockwork mouse on a cheese. The spring rolls the cheese round under it,
 * and the last wheel works its legs. Together it runs and stays on the top;
 * too slow, and it is carried off backwards, and too fast it runs off the front.
 *
 * It is the wheel between two others: the cheese takes it back and what the
 * last wheel turns takes it on, and where it is on the cheese is what the one
 * has over the other. So its feet need never slide, wherever it goes, and the
 * two shafts say where that is and not a hand that is hidden.
 */
import { Act, frac, rise, type Cue, type Kind } from './act';

/** How far along the cheese it goes for a beat that the one has over the other, where 1 is as far as it can. */
export const SLIPS = 1.5;
/** And how far the cheese would take it in a beat if it only stood there: its legs are gone round by its being taken, and hold it back by the rest. */
export const CARRIED = 3.75;
/** How many strides it has for a turn of what works its legs, where it stays where it is. */
export const STRIDES = 5;
/** How soon it is back on the top once the two keep time. */
const RETURNS = 2.2;
/** How long it is held against what stops it, still running; and how long it then is in going heels over head back to the top. */
export const CLINGS = 1,
  TUMBLES = 0.9;
/** Where it is found: part of the way down the back, so that one whose works stand still is seen to be wrong. */
const FOUND = -0.5;

export class Mouse extends Act {
  /** Where it is, from -1 where the cheese has carried it off the back to 1 at the front. */
  at = FOUND;
  /** How many strides it has gone. */
  ran = 0;
  /** How long ago it was thrown, and from which end. */
  fell = Infinity;
  end: -1 | 1 = -1;
  /** How long it has been held against what stops it, and whether it has been told anything yet. */
  private held = 0;
  private begun = false;
  private a = 0;
  private b = 0;

  /** How far round the wheel under the cheese is, and what works the mouse. */
  step({ a, b, dt, whole, right, heard, calm }: Cue) {
    this.red = frac(a);
    this.blue = frac(b);
    this.rang = heard && whole;
    if (dt) this.go(a - this.a, b - this.b, dt, right, calm);
    this.a = a;
    this.b = b;
  }

  /** The cheese has gone on by `under` of a beat, and its works by `on`. */
  private go(under: number, on: number, dt: number, right: boolean, calm: boolean) {
    // a plate that was found right has it on the top from the first
    if (!this.begun && right) this.at = 0;
    this.begun = true;
    const was = this.at;
    this.fell += dt;
    if (this.fell < TUMBLES) this.at = this.end * (1 - rise(0, TUMBLES, this.fell));
    else {
      this.at += SLIPS * Math.max(-0.2, Math.min(0.2, on - under));
      if (right) this.at *= Math.exp(-RETURNS * dt);
      if (Math.abs(this.at) >= 1) this.stop(dt, calm);
      else {
        this.held = 0;
        if (Math.abs(this.at) < 0.8) this.stuck = false;
      }
    }
    this.ran += STRIDES * (under + (this.at - was) / CARRIED);
  }

  /** It is as far as it can go, and is thrown from there once it has been held long enough. */
  private stop(dt: number, calm: boolean) {
    this.at = this.end = this.at < 0 ? -1 : 1;
    this.knock();
    this.held += dt;
    if (calm || this.held <= CLINGS) return;
    this.fell = 0;
  }

  amiss() {
    return Math.abs(this.at) <= 1 ? [] : [`the mouse is ${this.at} of the way along the cheese`];
  }
}

export const MOUSE: Kind = { beat: 0, worst: [0, 0.5], act: () => new Mouse() };
