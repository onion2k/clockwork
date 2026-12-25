/**
 * What a slower machine gives up so that the train still turns smoothly, and
 * when. Each rung draws less than the one above it: first fewer pixels than
 * the screen has, then no soft dark in the corners and nothing in the air, then a pixel to a point.
 *
 * It is judged by how long the GPU takes over a frame and never by how often
 * one is shown. A phone saving its battery shows thirty a second whatever
 * they cost, and would be taken down the whole ladder for nothing.
 */
export interface Rung {
  /** The most of the screen's own pixels drawn to each of its points. */
  readonly scale: number;
  /** Whether the soft dark where things meet is drawn. */
  readonly occlusion: boolean;
  /** Whether there is steam and dust in the air. */
  readonly air: boolean;
}

export const RUNGS: readonly Rung[] = [
  { scale: 2, occlusion: true, air: true },
  { scale: 1.5, occlusion: true, air: true },
  { scale: 1.5, occlusion: false, air: false },
  { scale: 1, occlusion: false, air: false },
];

/** The longest the GPU may take over a frame, in milliseconds: a sixtieth of a second, less a little for the rest. */
export const SLOW_MS = 13;
/** How many readings are looked at together. */
export const READINGS = 15;

export class Ladder {
  private at = 0;
  private count = 0;
  private slow = 0;

  get rung(): Rung {
    return RUNGS[this.at];
  }

  /** A frame that took the GPU `ms`; whether that has taken the picture down a rung. */
  took(ms: number): boolean {
    this.count++;
    if (ms > SLOW_MS) this.slow++;
    if (this.count < READINGS) return false;
    // most of them, and not their mean: one long wait says nothing of the rest
    const down = this.slow > READINGS / 2 && this.at < RUNGS.length - 1;
    this.count = 0;
    this.slow = 0;
    if (down) this.at++;
    return down;
  }
}
