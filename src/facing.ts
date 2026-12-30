/**
 * How a wheel that ticks is seen to be turned to the other half of the beat, on
 * a level with two of them. In the game it is there at once. In the picture it
 * is lifted off its axle, goes a quarter round and drops on again, so that a
 * tap is seen to have done something, and to what.
 */

const HALF = Math.PI;
/** How long that takes, in seconds. */
export const TURNS_IN = 0.28;

export class Facing {
  /** By its hole: how far round each was drawn last, how far that was from where it is, and how long ago it was turned. */
  private readonly was: Float64Array;
  private readonly off: Float64Array;
  private readonly since: Float64Array;

  constructor(holes: number) {
    this.was = new Float64Array(holes);
    this.off = new Float64Array(holes);
    this.since = new Float64Array(holes).fill(Infinity);
  }

  /** Another level is open, on which none is on its way round. */
  opened() {
    this.since.fill(Infinity);
  }

  /** The one in this hole has been turned, and is now this far round. Its two stretches of teeth are alike, so half round is no turn at all. */
  faced(hole: number, angle: number) {
    const out = this.was[hole] - angle;
    this.off[hole] = out - Math.round(out / HALF) * HALF;
    this.since[hole] = 0;
  }

  /** `calm` for a player who has asked for less motion, for whom it is there at once. */
  step(dt: number, calm: boolean) {
    for (let i = 0; i < this.since.length; i++) this.since[i] = calm ? Infinity : this.since[i] + dt;
  }

  /** How far through its turn it is, from nought to one. */
  private through(hole: number): number {
    const t = Math.min(1, this.since[hole] / TURNS_IN);
    return t * t * (3 - 2 * t);
  }
  /** How far round to draw it, where it is really this far. */
  angle(hole: number, angle: number): number {
    this.was[hole] = angle;
    return angle + this.off[hole] * (1 - this.through(hole));
  }
  /** How far it is lifted, from nought to one. */
  up(hole: number): number {
    const t = this.through(hole);
    return 4 * t * (1 - t);
  }
}
