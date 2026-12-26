/**
 * The scene turned about by a finger that has hold of nothing, for a look
 * round what is on the plate and into what is under it: a little way to
 * either side and up and down, and back by itself as soon as it is let go.
 * So a puzzle is always played from where it was laid out to be seen from,
 * and there is nothing to be put straight again.
 *
 * It says only how far round it is. The hands say what the finger does, and
 * `main.ts` moves the eye by it.
 */

const DEGREE = Math.PI / 180;
/** The furthest the eye goes to either side, and up or down from where it stands, in radians. */
export const SIDE = 25 * DEGREE,
  UP = 15 * DEGREE;
/** How far a finger's going all the way over the lesser side of the screen would turn it, if it were not harder the further it goes. */
const RATE = 42 * DEGREE;
/** How quickly it goes back, and by when it is there. */
const SWING = 9;
export const BACK_IN = 1.1;
/** How near is there. */
const THERE = 0.0004;

/** Harder to turn the further it is gone, so that a limit is come up to and never run into; and the other way about. */
const eased = (raw: number, most: number) => most * Math.tanh(raw / most);
const uneased = (is: number, most: number) => most * Math.atanh(Math.max(-0.999, Math.min(0.999, is / most)));
const within = (v: number, most: number) => Math.max(-most, Math.min(most, v));

export class Orbit {
  /** Less motion was asked for: let go, it is back at once. */
  calm = false;
  /** How far round to the right the eye has gone, and how far down toward the foot of the plate, in radians. */
  side = 0;
  up = 0;
  /** Where it was taken hold of, as it would be with nothing to make it harder; and how fast it is going back. */
  private held = false;
  private side0 = 0;
  private up0 = 0;
  private sideward = 0;
  private upward = 0;

  /** Whether it is where the plate is played from, and staying there. */
  get still(): boolean {
    return !this.held && this.side === 0 && this.up === 0;
  }

  /** `turn` is how far the finger has gone since it took hold, in shares of the lesser side of the screen. */
  step(dt: number, turn: { readonly x: number; readonly y: number } | null) {
    if (turn) {
      if (!this.held) {
        this.side0 = uneased(this.side, SIDE);
        this.up0 = uneased(this.up, UP);
        this.sideward = this.upward = 0;
        this.held = true;
      }
      // what faces the eye goes with the finger, so the eye goes the other way
      this.side = eased(this.side0 - turn.x * RATE, SIDE);
      this.up = eased(this.up0 - turn.y * RATE, UP);
      return;
    }
    this.held = false;
    if (this.side === 0 && this.up === 0) return;
    // a spring that is just stiff enough not to go past, worked out and not added up, so that a late frame is no matter
    const gone = Math.exp(-SWING * dt),
      a = this.sideward + SWING * this.side,
      b = this.upward + SWING * this.up;
    this.side = (this.side + a * dt) * gone;
    this.up = (this.up + b * dt) * gone;
    this.sideward = (this.sideward - SWING * a * dt) * gone;
    this.upward = (this.upward - SWING * b * dt) * gone;
    if (this.calm || Math.hypot(this.side, this.up) < THERE) this.side = this.up = this.sideward = this.upward = 0;
  }

  /** Put where it is wanted, for a picture to be taken from there: it stays while nothing is stepped. */
  put(side: number, up: number) {
    this.side = within(side, SIDE);
    this.up = within(up, UP);
    this.sideward = this.upward = 0;
  }
}
