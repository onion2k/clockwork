/** A frog that is thrown up as a rope comes by under it. */
import { Act, frac, rise, type Cue, type Kind } from './act';

const TURN = Math.PI * 2;
/** How much of its beat a frog is in the air for. */
const HOP = 0.5;
const hop = (u: number) => (u < HOP ? (4 * u * (HOP - u)) / HOP ** 2 : 0);
/** How high it has to be for the rope to go under it, and how long one that is knocked down lies, and takes to get up. */
const CLEAR = 0.5,
  LIES = 0.5,
  RISES = 0.35;

export class Frog extends Act {
  /** How far over it lies. */
  down = 0;
  /** How long ago it was knocked down. */
  private fell = Infinity;

  step({ a, b, dt, whole, heard, calm }: Cue) {
    const high = hop(frac(b));
    this.fell += dt;
    // the rope goes round, and is seen by how far
    this.red = frac(a);
    this.stuck = false;
    if (whole) {
      if (high < CLEAR) {
        this.knock();
        if (!calm) this.fell = 0;
      } else this.rang = heard;
    }
    this.down = this.fell < LIES ? 1 : 1 - rise(LIES, LIES + RISES, this.fell);
    this.blue = this.down > 0 ? 0 : high;
  }

  amiss() {
    if (!(this.down >= 0 && this.down <= 1)) return [`the frog is ${this.down} of the way over`];
    return this.down > 0 && this.blue > 0 ? ['a frog that is knocked down is in the air'] : [];
  }
}

export const FROG: Kind = {
  beat: 0.25,
  worst: [0, 0.75],
  // the rope goes round by a crank, and is lowest at the whole beat; and what throws the frog
  lift: (half, u) => (half ? rise(0, 0.06, u) - rise(0.08, 0.2, u) : 0.5 - 0.5 * Math.cos(TURN * u)),
  act: () => new Frog(),
};
