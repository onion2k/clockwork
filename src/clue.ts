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
 *
 * A wheel that is joined to one of those has one too, for as long as nothing
 * turns it: how it would have to go for the other to come right. So a train
 * can be built from either end, and what is wanted in the gap between is seen
 * on both sides of it. Without that nothing on the plate says anything until
 * the last wheel goes on.
 *
 * A garden that has nothing but its stones to say how to rake it has none of them at all.
 */
import { sameFraction, type Dial, type Fraction, type Guide } from './level';
import type { Wants } from './train';

/** How long they are bright, in seconds from the level's opening, and how long over dimming. */
export const BRIGHT_FOR = 2.5,
  DIMS_OVER = 0.8;
/** How bright one is from then on. */
export const FAINT = 0.25;
/** How long that of a wheel just joined is bright: it is one to look at, and the player is looking there. */
export const JOINED_FOR = 1.2;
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

/** The most wheels of a level that have to come right, and the most holes there are. */
const MOST_WANTED = 3;
export const MOST_HOLES = 9;

export class Clues {
  /** How bright each last wheel's arrow is, from nothing to one, by its place in the level; and the spring's. */
  readonly each: number[] = Array<number>(MOST_WANTED).fill(0);
  spring = 0;
  /** How fast each of those should go for the spring's one, backwards where that is under nothing: which way its arrow goes, and how long it is. */
  readonly goals: number[] = Array<number>(MOST_WANTED).fill(0);
  /**
   * By its hole, how bright that of each wheel joined to them is; how fast it is asked to go for the spring's one,
   * backwards where that is under nothing; and which of them asks it. One going out says to the last what it said.
   */
  readonly joined: number[] = Array<number>(MOST_HOLES).fill(0);
  readonly asked: number[] = Array<number>(MOST_HOLES).fill(0);
  /** How often it is asked to tick, where it is: an arrow round one that is goes by jumps. */
  readonly beats: (Fraction | undefined)[] = Array<Fraction | undefined>(MOST_HOLES).fill(undefined);
  readonly by: number[] = Array<number>(MOST_HOLES).fill(-1);
  /** When each began to be asked, by the clock that the brightness of all of them goes by. */
  private readonly from: number[] = Array<number>(MOST_HOLES).fill(0);
  private readonly own: boolean[] = Array<boolean>(MOST_HOLES).fill(false);
  private since = 0;
  /** Whether the level that is open is to have none. */
  private none?: boolean;
  /** Whether its spring waits, so that only the spring's and the last wheel's say anything, and stay bright. */
  private waits?: boolean;

  /**
   * Another level is open, with its last wheels in these holes, and guided by this: whatever was said of the last one is not
   * said of this.
   */
  opened(holes: readonly number[], guide?: Guide, waits = false) {
    this.none = guide === 'stones';
    this.waits = waits;
    this.since = this.spring = 0;
    this.each.fill(0);
    this.joined.fill(0);
    this.asked.fill(0);
    this.own.fill(false);
    for (const hole of holes) this.own[hole] = true;
  }

  /** What is wanted of the last wheels, which is a level's as it opens. */
  wants(dials: readonly Pick<Dial, 'want'>[]) {
    dials.forEach(({ want }, i) => (this.goals[i] = want.n / want.d));
  }

  /** Something else is wanted of them now, the spring's wheel having changed over: they are as bright for it as when the level was opened. */
  turned(dials: readonly Pick<Dial, 'want'>[]) {
    this.wants(dials);
    this.since = 0;
    this.from.fill(0);
  }

  /** `right` is how many of the first there are, and whether each goes as it should; `wants` what is asked of the rest. */
  step(dt: number, right: readonly boolean[], wants: Wants) {
    // all of them were put out as it opened
    if (this.none) return;
    this.since += dt;
    const by = dt / CHANGES_OVER;
    this.spring = 0;
    for (let i = 0; i < right.length; i++) {
      // where the spring waits there is nothing to watch but these, and they are not dimmed
      this.each[i] = toward(this.each[i], right[i] ? 0 : this.waits ? 1 : brightness(this.since), by);
      // the spring's is there to be told by, and so for as long as there is one to tell
      this.spring = Math.max(this.spring, this.each[i]);
    }
    // what a joined wheel would be asked would do the working out for the player
    if (this.waits) return;
    for (let hole = 0; hole < wants.speeds.length; hole++) {
      const want = this.own[hole] ? null : wants.speeds[hole];
      if (want) {
        const speed = want.n / want.d;
        // what was on the plate as the level opened is as bright as the rest, for as long
        if (speed !== this.asked[hole] || !alike(want.beat, this.beats[hole]))
          this.from[hole] = Math.max(0, this.since - (BRIGHT_FOR - JOINED_FOR));
        this.asked[hole] = speed;
        this.beats[hole] = want.beat;
        this.by[hole] = wants.of[hole];
      }
      this.joined[hole] = toward(this.joined[hole], want ? brightness(this.since - this.from[hole]) : 0, by);
      if (!this.joined[hole]) this.asked[hole] = 0;
    }
  }
}

/** Whether these are the same beat, or neither is any. */
const alike = (a?: Fraction, b?: Fraction) => (a && b ? sameFraction(a, b) : a === b);

const toward = (is: number, to: number, by: number) => (is < to ? Math.min(to, is + by) : Math.max(to, is - by));
