/**
 * What says how a wheel should go before anything is there to turn it: an
 * arrow round it, going the way it should and as fast, and one round the
 * spring's to be told by. The tail of each is as long as the wheel is fast,
 * so that the one can be read off the other without waiting to see them go
 * round.
 *
 * They are bright as a level opens, for as long as it takes to look at both,
 * and faint from then on, being there for whoever forgets. One whose wheel
 * has come right has nothing left to say, and goes out.
 */

/** How long they are bright, in seconds from the level's opening, and how long over dimming. */
export const BRIGHT_FOR = 2.5,
  DIMS_OVER = 0.8;
/** How bright one is from then on. */
export const FAINT = 0.25;
/** How long one takes to go out, or to come back: from nothing to the whole of it, in seconds. */
export const CHANGES_OVER = 0.5;

/** How far round the tail goes behind a wheel that turns as fast as the spring, in radians; and the least and the most. */
const SWEEP = (105 * Math.PI) / 180,
  LEAST = (24 * Math.PI) / 180,
  MOST = (320 * Math.PI) / 180;
/** The length of the tail behind a wheel that goes at `speed` for the spring's one, whichever way that is. */
export const tailOf = (speed: number) => Math.min(MOST, Math.max(LEAST, SWEEP * Math.abs(speed)));

/** How bright they are so long after the level opened, where there is still something to say. */
export const brightness = (seconds: number) =>
  1 - (1 - FAINT) * Math.min(1, Math.max(0, (seconds - BRIGHT_FOR) / DIMS_OVER));

/** Light is not seen as it is measured: a quarter as bright to the eye is a good deal less than a quarter of the light. */
const EYE = 1.9;
/** How bright the far end of a tail is, for its point's one. */
export const ENDS = 0.4;
/**
 * The light there is in an arrow that is so bright, so far along its tail from nought to one. It is a thing and is not
 * seen through, so that one with hardly any light is not a faint line but a black one: going out, it keeps the light it
 * had when it was faint, and is made thinner.
 */
export const lightOf = (bright: number, along: number) => Math.max(bright, FAINT) ** EYE * (1 - (1 - ENDS) * along);
export const thickOf = (bright: number) => Math.min(1, bright / FAINT);

/** The most wheels of a level that have to come right. */
const MOST_WANTED = 3;

export class Clues {
  /** How bright each last wheel's arrow is, from nothing to one, by its place in the level; and the spring's. */
  readonly each: number[] = Array<number>(MOST_WANTED).fill(0);
  spring = 0;
  private since = 0;

  /** Another level is open: whatever was said of the last one is not said of this. */
  opened() {
    this.since = this.spring = 0;
    this.each.fill(0);
  }

  /** `right` is how many of the first there are, and whether each goes as it should. */
  step(dt: number, right: readonly boolean[]) {
    this.since += dt;
    const most = brightness(this.since),
      by = dt / CHANGES_OVER;
    this.spring = 0;
    for (let i = 0; i < right.length; i++) {
      const to = right[i] ? 0 : most,
        is = this.each[i];
      this.each[i] = is < to ? Math.min(to, is + by) : Math.max(to, is - by);
      // the spring's is there to be told by, and so for as long as there is one to tell
      this.spring = Math.max(this.spring, this.each[i]);
    }
  }
}
