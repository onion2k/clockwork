/**
 * A rowing boat with an oar worked by the spring and an oar worked by the last
 * wheel. Each oar pushes the water on its own side along with it, and nothing
 * else moves that. Where the one pulls as the other does the boat goes straight
 * ahead, and where one pulls and the other does not it swings round until it
 * runs into something, and is sent back.
 */
import { Act, frac, type Cue, type Kind } from './act';

const TURN = Math.PI * 2;
/** How far round the boat swings before it is stopped, in radians. */
export const MOST = 0.54;
/**
 * How hard an oar turns it; how soon it comes straight again by itself, for each beat; how soon it does once the two pull
 * together, for each second; how fast it is sent back by what stops it, and how soon it has done with
 * that. It is sent back a third of the way and no more, or a plate that is wrong has a boat that lies straight as often as not.
 */
const PULLS = 3.2,
  STEERS = 0.1,
  STRAIGHTENS = 1.8,
  BACK = 0.6,
  SPENT = 3;
/** The most of a beat that is pulled in one step: the last wheel's may be brought on by more, to where the two will meet. */
const LEAP = 0.15;
/** How fast the water goes on by while an oar is out of it, against how fast that takes it along at its hardest. */
const GLIDE = 0.3;

/** How hard an oar pulls, so far round: it is in the water for the half of its turn, and out of it for the other. */
export const pull = (u: number) => Math.max(0, Math.sin(TURN * u));

/** How far round an oar is as it overtakes the water that was gliding; and how far that has gone by the end of the turn. */
const TAKES = Math.asin(GLIDE) / TURN,
  WHOLE = GLIDE * (0.5 + 2 * TAKES) + (2 * Math.cos(TURN * TAKES)) / TURN;
/**
 * How far an oar has taken its own water in so many of its turns, where one of them takes it one stroke on: with the blade
 * while that goes the faster of the two, and gliding for the rest. It is the same water for the same turn of the oar, so that
 * the two sides are level wherever the oars are.
 */
export function run(turns: number): number {
  const u = frac(turns),
    held = Math.min(0.5 - TAKES, Math.max(TAKES, u)),
    gone = GLIDE * (u - held + TAKES) + (Math.cos(TURN * TAKES) - Math.cos(TURN * held)) / TURN;
  return Math.floor(turns) + gone / WHOLE;
}

export class Boat extends Act {
  /** How far round it has swung, to the left where the last wheel's oar pulls the harder. */
  turn = 0;
  /** How far the water has gone by on the spring's side and on the last wheel's, in strokes; and how far on the boat has gone, which is half way between. */
  readonly ran: [number, number] = [0, 0];
  on = 0;
  /** How fast it is going back from what stopped it. */
  private back = 0;
  private a = NaN;
  private b = NaN;

  /** How far round each oar is. */
  step({ a, b, dt, whole, right, heard, calm }: Cue) {
    this.red = frac(a);
    this.blue = frac(b);
    this.ran[0] = run(a);
    this.ran[1] = run(b);
    this.on = (this.ran[0] + this.ran[1]) / 2;
    this.rang = heard && whole;
    if (dt && !Number.isNaN(this.a)) {
      const one = pull(this.red) * Math.max(-LEAP, Math.min(LEAP, a - this.a)),
        two = pull(this.blue) * Math.max(-LEAP, Math.min(LEAP, b - this.b));
      this.turn += PULLS * (two - one) - STEERS * this.turn * Math.abs(a - this.a) + this.back * dt;
      if (right) this.turn *= Math.exp(-STRAIGHTENS * dt);
      this.back *= Math.exp(-SPENT * dt);
      if (Math.abs(this.turn) > MOST) {
        this.turn = Math.sign(this.turn) * MOST;
        if (!calm) this.back = -Math.sign(this.turn) * BACK;
        this.knock();
      } else if (Math.abs(this.turn) < 0.8 * MOST) this.stuck = false;
    }
    this.a = a;
    this.b = b;
  }

  amiss() {
    if (!Number.isFinite(this.on)) return ['the boat is nowhere'];
    return Math.abs(this.turn) <= MOST ? [] : [`the boat has swung ${this.turn} round`];
  }
}

export const BOAT: Kind = { beat: 0, worst: [0, 0.5], act: () => new Boat() };
