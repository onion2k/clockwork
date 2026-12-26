/**
 * Two bears with a saw between them. One gives as the other pulls, or the saw
 * bends up between them as both give, or neither can move it as both pull.
 *
 * It lies in the cut it has made only while they keep time. As they fall out of
 * it, it springs out on to the top of the log, where it is seen, and nothing is
 * cut. A slice that has come off leaves the saw at the foot of the log: as it
 * has fallen clear the saw is lifted out, the log is moved on by as much, and a
 * new cut is begun.
 */
import { Act, rise, type Cue, type Kind } from './act';

/** How much further apart than the saw is long the two can lean, before it holds them; and how much nearer than that it is still straight enough to cut. */
export const TAUT = 0.06;
const TRUE = 0.12;
/** How much of the way through the log it goes for the whole of one pull; and how far with less motion asked for, when nothing falls. */
const CUTS = 0.17,
  HALF = 0.5;
/** How long the saw is left at the foot of the log, for the slice to fall clear of it; how soon it is out, or down in a cut again; and how near is there. */
const CLEARS = 0.4,
  GOES = 7,
  THERE = 0.01;
/** How long the log takes to be moved on, and how soon dust comes, and is gone. */
const FEEDS = 0.7,
  DUSTS = 8;

export class Bears extends Act {
  /** How far through the log it has been cut, and how far down it the saw is: as far, or on its way there, or on the top. */
  cut = 0;
  low = 0;
  /** How long ago a slice fell off the end of it, and how much of a slice's thickness it has been moved on since. */
  fell = Infinity;
  fed = 1;
  /** How much dust is coming off it. */
  dust = 0;
  /** Which of them the saw holds, where they both pull; and whether it is in the wood. */
  private held: 0 | 1 = 1;
  private bites = false;

  /** How far each leans in to the log. */
  step({ red, blue, dt, right, whole, half, heard, calm }: Cue) {
    const was = this.red,
      // how far the saw is from reaching from the one to the other
      short = 1 - TAUT - red - blue;
    if (short > 0) {
      // the one that comes to it last
      if (!this.stuck) this.held = red > blue ? 0 : 1;
      this.knock();
    } else this.stuck = false;
    this.red = this.stuck && !this.held ? red + short : red;
    this.blue = this.stuck && this.held ? blue + short : blue;
    this.rang = heard && (whole || half);

    this.fell += dt;
    if (calm) {
      this.fell = Infinity;
      this.fed = 1;
      this.low = Math.min(this.low, this.cut);
    }
    // two that go by each other in time on a plate that is wrong are not taken to be sawing
    const timed = right && this.fed === 1 && !this.stuck && red + blue <= 1 + TRUE,
      to = timed ? this.cut : 0;
    if (!timed) this.bites = false;
    if (!this.bites && this.fell > CLEARS) {
      this.low += (to - this.low) * (1 - Math.exp(-GOES * dt));
      if (Math.abs(to - this.low) < THERE) {
        this.low = to;
        this.bites = timed;
      }
    }
    if (!this.low) this.fed = Math.min(1, this.fed + dt / FEEDS);

    const cuts = this.bites && !(calm && this.cut >= HALF) ? CUTS * Math.abs(this.red - was) : 0;
    this.dust = calm ? 0 : (cuts ? 1 : 0) + (this.dust - (cuts ? 1 : 0)) * Math.exp(-DUSTS * dt);
    if (!cuts) return;
    this.low = this.cut += cuts;
    if (this.cut < 1) return;
    // the saw is at the foot of it still
    this.cut = this.fell = this.fed = 0;
    this.low = 1;
  }

  amiss() {
    const { cut, low, fed } = this,
      out: string[] = [];
    if (!(cut >= 0 && cut < 1)) out.push(`the saw is ${cut} of the way through the log`);
    else if (fed === 1 && !(low >= 0 && low <= cut)) out.push('the saw is in the log where nothing has been cut');
    if (fed < 0 || fed > 1 || (fed > 0 && fed < 1 && low)) out.push('the log is moved on with the saw in it');
    if (this.red + this.blue < 1 - TAUT - 1e-9) out.push('the bears have pulled the saw longer than it is');
    return out;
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
