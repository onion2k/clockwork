/** Two seals who toss a ball to each other. */
import { Act, frac, off, rise, type Cue, type Kind } from './act';

/** How near the beat a seal has to be to meet the ball; and how a ball that is missed goes: along, down, and up again. */
const MEETS = 0.13,
  ROLLS = 0.5,
  FALLS = 6,
  BOUNCE = 0.5;

export class Seals extends Act {
  /** The ball: from -1 on the first seal's nose to 1 on the second's, and up from there; the floor is at -1. */
  readonly ball = { live: true, x: -1, y: 0 };
  /** How long ago it was missed, or less than nothing; and whether it is on its way back. */
  private missed = -1;
  private back = false;

  step({ a, b, red, blue, dt, whole, half, heard, calm }: Cue) {
    const { ball } = this;
    this.red = red;
    this.blue = blue;
    this.stuck = false;
    if (whole) {
      // one that has come back is sent off again, and so is the next, where it has not
      this.back = false;
      this.missed = -1;
      this.rang = heard;
    } else if (half && this.missed < 0) {
      if (off(b) < MEETS) {
        this.back = true;
        this.rang = heard;
      } else {
        this.missed = 0;
        this.knock();
      }
    }
    if (this.missed < 0) {
      const u = frac(a) * 2;
      ball.live = true;
      ball.x = this.back ? 1 - 2 * (u - 1) : 2 * u - 1;
      const t = u % 1;
      ball.y = 4 * t * (1 - t);
      return;
    }
    // it is missed as it comes down, and goes on down from there
    ball.live = !calm;
    this.missed += dt;
    const t = this.missed,
      lands = Math.sqrt(2 / FALLS),
      again = t - lands,
      up = FALLS * lands * BOUNCE;
    ball.x = 1 + ROLLS * t;
    ball.y = again < 0 ? (-FALLS * t * t) / 2 : Math.max(-1, -1 + up * again - (FALLS * again * again) / 2);
  }

  amiss() {
    return Number.isFinite(this.ball.x + this.ball.y) ? [] : ['the ball is nowhere'];
  }
}

export const SEALS: Kind = {
  beat: 0.5,
  worst: [0.5, 0.5],
  // a nose goes up to meet the ball, and is up at the whole beat
  lift: (_, u) => 1 - rise(0, 0.16, Math.min(u, 1 - u)),
  act: () => new Seals(),
};
