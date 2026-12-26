/**
 * What is looked at, on a level whose drawing is on an easel beside its plate
 * and whose screen has room for only one of the two: the plate, the easel, or
 * the way between. The page's button turns it from the one to the other. It
 * goes over by itself when the plate has come right, for the drawing to be
 * seen finished, and comes back when anything is done to the plate.
 *
 * It says only how far over it is. The camera and the page are told by
 * `main.ts`, and it knows nothing of either.
 */

/** How long the way over takes, in seconds. */
export const TAKES = 0.65;
/** How long after the plate came right it goes over by itself: the light has run through the train by then. */
export const SHOWN_AFTER = 1.1;
/** How long another level's easel is looked at before its plate is, where the last one's was: what is to be drawn is painted on it. */
export const STAYS = 1;
/** How far over it may still be for the plate to be taken hold of: it is as good as there. */
const THERE = 0.12;

export class Gaze {
  /** Less motion was asked for: it is there at once. */
  calm = false;
  /** Whether it is the easel that is looked at, or on its way to being. */
  away = false;
  /** Whether there is an easel at all, and whether the two are seen together. */
  private easel = false;
  private both = false;
  /** How much of the way is gone, from 0 to 1, and how long it is still to stay. */
  private gone = 0;
  private stays = 0;
  /** Whether the plate has been wrong since it was opened or last shown to be right. */
  private wrong = false;

  /** Whether there is somewhere else to look, and so a button for it. */
  get apart(): boolean {
    return this.easel && !this.both;
  }
  /** How far over it is: 0 is the plate and 1 the easel. It sets off gently, and gets there so. */
  get over(): number {
    const { gone } = this;
    return gone * gone * (3 - 2 * gone);
  }
  /** Whether the plate is there for a finger to take hold of what is on it. */
  get there(): boolean {
    return !this.away && this.over < THERE;
  }

  /** Another level is open, with an easel or none. */
  opened(easel: boolean) {
    this.easel = easel;
    this.away = this.wrong = false;
    if (!easel || this.calm) this.gone = 0;
    // from wherever it is, and never at a jump: on to the easel if that was the most of what was seen, or back
    this.stays = this.gone > 0.5 ? STAYS : 0;
  }
  /** The screen shows the two together, or does not. */
  together(both: boolean) {
    this.both = both;
    if (!both) return;
    this.away = false;
    this.gone = this.stays = 0;
  }

  /** From the one to the other. */
  turn() {
    if (!this.apart) return;
    this.away = !this.away;
    this.stays = 0;
  }
  /** Something is done to the plate. */
  back() {
    this.away = false;
    this.stays = 0;
  }

  /** `solvedFor` is how long the plate has stood right, in seconds: less than nought where it is not. */
  step(dt: number, solvedFor: number) {
    if (solvedFor < 0) this.wrong = true;
    else if (this.wrong && solvedFor >= SHOWN_AFTER) {
      this.wrong = false;
      if (this.apart) this.away = true;
    }
    const to = this.away || this.stays > 0,
      by = this.calm ? 1 : dt / TAKES;
    this.stays -= dt;
    this.gone = Math.min(1, Math.max(0, this.gone + (to ? by : -by)));
  }
}
