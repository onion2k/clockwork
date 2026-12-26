/**
 * Two bears with a saw between them. One gives as the other pulls, or the saw
 * bends up between them as both give, or neither can move it as both pull.
 */
import { Act, rise, type Cue, type Kind } from './act';

/** How much further apart than the saw is long the two can lean, before it holds them; and how near in time they have to be for it to cut. */
export const TAUT = 0.06;
const TRUE = 0.12;
/** How much of the way through the log it goes for the whole of one pull. */
const CUTS = 0.08;

export class Bears extends Act {
  /** How far through the log the saw is, and how long ago a slice fell off the end of it. */
  cut = 0;
  fell = Infinity;
  /** Which of them the saw holds, where they both pull. */
  private held: 0 | 1 = 1;

  /** How far each leans in to the log. */
  step({ red, blue, dt, whole, half, heard, calm }: Cue) {
    const was = this.red,
      // how far the saw is from reaching from the one to the other
      short = 1 - TAUT - red - blue;
    this.fell += dt;
    if (short > 0) {
      // the one that comes to it last
      if (!this.stuck) this.held = red > blue ? 0 : 1;
      this.knock();
    } else this.stuck = false;
    this.red = this.stuck && !this.held ? red + short : red;
    this.blue = this.stuck && this.held ? blue + short : blue;
    this.rang = heard && (whole || half);
    if (Math.abs(red + blue - 1) > TRUE) return;
    this.cut += CUTS * Math.abs(this.red - was);
    if (this.cut < 1) return;
    this.cut = 0;
    if (!calm) this.fell = 0;
  }

  amiss() {
    if (!(this.cut >= 0 && this.cut < 1)) return [`the saw is ${this.cut} of the way through the log`];
    return this.red + this.blue < 1 - TAUT - 1e-9 ? ['the bears have pulled the saw longer than it is'] : [];
  }
}

/** A long lean in and a shorter pull back, so that it is another thing backwards. */
const lean = (u: number) => rise(0.04, 0.6, u) - rise(0.64, 0.96, u);

export const BEARS: Kind = {
  beat: 0,
  worst: [0, 0.62],
  // the one is cut to be up where the other is down
  lift: (half, u) => (half ? 1 - lean(u) : lean(u)),
  act: () => new Bears(),
};
