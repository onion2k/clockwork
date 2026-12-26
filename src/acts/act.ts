/**
 * What is done on a stage by its two players, the spring's and the last
 * wheel's, apart from any picture of it. Each kind is a file of its own beside
 * this one, and knows nothing of the others. When the beats come, and where
 * the two are brought to, is `stage.ts`; what is seen of it is in `machines`.
 */

/** What an act is told in each step. */
export interface Cue {
  /** How many beats each of the two has gone through; the second's may go back. */
  readonly a: number;
  readonly b: number;
  /** How far the rod of each is lifted, from 0 to 1. */
  readonly red: number;
  readonly blue: number;
  readonly dt: number;
  /** Whether the first has begun another beat in this step, and whether it has come half way through one. */
  readonly whole: boolean;
  readonly half: boolean;
  /** Whether the two are in step, or are on their way to it. */
  readonly right: boolean;
  /** Whether what goes as it should is to be heard, and whether less motion was asked for, when nothing shakes, flies or tumbles. */
  readonly heard: boolean;
  readonly calm: boolean;
}

export abstract class Act {
  /** How far through their parts the two are seen to be, from 0 to 1. */
  red = 0;
  blue = 0;
  /** Whether something was knocked in this step, and whether something went as it should, and is to be heard. */
  jolted = false;
  rang = false;
  /** Whether the two are in each other's way now, so that it is told once. */
  protected stuck = false;

  /** Goes on to where the two have come to. */
  abstract step(cue: Cue): void;

  /** What is wrong with it that never should be, whatever the two do. */
  amiss(): string[] {
    return [];
  }

  protected knock() {
    if (this.stuck) return;
    this.stuck = this.jolted = true;
  }
}

/** One kind of stage: how its two keep time, and what they do. */
export interface Kind {
  /** How far through its part the second is as the first begins its own, where the two are in step. */
  readonly beat: number;
  /** And where the two are most in each other's way: how far through the first is then, and the second. */
  readonly worst: readonly [number, number];
  /**
   * How far each rod is lifted so far through a beat, from 0 to 1, by what is under the stage. There is none where what
   * comes up through the floor is turned and not lifted.
   */
  readonly lift?: (half: 0 | 1, u: number) => number;
  readonly act: () => Act;
}

export const frac = (v: number) => v - Math.floor(v);
/** How far a figure is from the nearest whole one. */
export const off = (v: number) => Math.abs(v - Math.round(v));
export const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** From nought at `a` to one at `b`, and level at both. */
export const rise = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
