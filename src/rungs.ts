/**
 * What a slower machine gives up so that the train still turns smoothly, and
 * when. Each rung draws less than the one above it: first no soft dark in the
 * corners and nothing in the air, which are hardly missed, and then fewer
 * pixels than the screen has, which are.
 *
 * It takes two things to go down one: frames shown late, and a GPU that is
 * slow over them. Neither is enough alone. A phone saving its battery shows
 * thirty a second whatever they cost; and a phone's word that a frame is done
 * waits for its screen, and comes late whatever was drawn.
 *
 * What was given up and made nothing quicker is taken back, once, and that is
 * the end of it: whatever is slow, it is not the picture.
 */
export interface Rung {
  /** The most of the screen's own pixels drawn to each of its points. */
  readonly scale: number;
  /** Whether the soft dark where things meet is drawn. */
  readonly occlusion: boolean;
  /** Whether there is steam and dust in the air. */
  readonly air: boolean;
}

/**
 * Never as few as one pixel to a point. That is a smear on a phone's screen, and saves little: most of what a frame
 * costs down there is the same however many pixels it has.
 */
export const RUNGS: readonly Rung[] = [
  { scale: 2, occlusion: true, air: true },
  { scale: 2, occlusion: false, air: false },
  { scale: 1.5, occlusion: false, air: false },
];

/** The longest there may be between one frame shown and the next, over a run of them, in milliseconds: fifty a second. */
export const LATE_MS = 20;
/** The longest the GPU may take over a frame, in milliseconds: a sixtieth of a second, less a little for the rest. */
export const SLOW_MS = 13;
/** How many frames are looked at together, and how many are let go by first, at the start and after each change. */
export const FRAMES = 90,
  SETTLE = 30;
/** The most one frame counts for, in milliseconds, so that a long wait says nothing of the rest. */
export const HELD = 50;
/** How much longer than another a rung's frames may be and still be called no slower. */
const ALIKE = 1.1;

export class Ladder {
  private at = 0;
  /** The highest rung it may go back up to: the last that was quick enough, or the first of all. */
  private from = 0;
  /** What it was between one frame and the next at each rung, the last time it was too long. */
  private readonly gaps = new Float64Array(RUNGS.length);
  private settled = false;
  private frames = 0;
  private time = 0;
  private asked = 0;
  private slow = 0;

  get rung(): Rung {
    return RUNGS[this.at];
  }

  /** A frame that took the GPU `ms`, or so it says. */
  took(ms: number) {
    this.asked++;
    if (ms > SLOW_MS) this.slow++;
  }

  /** A frame shown `ms` after the one before; whether that has changed the rung. */
  shown(ms: number): boolean {
    this.frames++;
    if (this.frames <= SETTLE) {
      this.time = this.asked = this.slow = 0;
      return false;
    }
    this.time += Math.min(ms, HELD);
    if (this.frames < SETTLE + FRAMES) return false;
    const gap = this.time / FRAMES,
      late = gap > LATE_MS && this.slow > this.asked / 2;
    // the next run follows on from this one
    this.frames = SETTLE;
    this.time = this.asked = this.slow = 0;
    if (!late) this.from = this.at;
    if (!late || this.settled) return false;
    this.gaps[this.at] = gap;
    this.frames = 0;
    const was = this.at;
    if (this.at < RUNGS.length - 1) this.at++;
    else {
      // there is nothing left to give up: back to the most that can be drawn as quickly as this
      while (this.gaps[this.from] > gap * ALIKE) this.from++;
      this.at = this.from;
      this.settled = true;
    }
    return this.at !== was;
  }
}
