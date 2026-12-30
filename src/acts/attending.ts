/**
 * What there is to all three who keep time, whatever they do: one of them looks
 * round at whoever was wrong, and they are heard once, as they come right.
 */
import type { TrioCue } from '../trio';

/** How long one looks at whoever was wrong, and how soon it turns to them. */
const LOOKS = 1.1,
  TURNS = 9;

export class Attending {
  /** Which way the one between the others is looking: from -1 at the first of them to 1 at the second. */
  look = 0;
  /** How long it is since each did something out of time, in seconds. */
  readonly since: [number, number] = [Infinity, Infinity];
  /** Whether all three have just come to a beat together for the first time. */
  rang = false;
  private heard = false;

  protected attend({ struck, beat, heard, right, atOnce, dt, calm }: TrioCue) {
    for (let i = 0; i < 2; i++) this.since[i] = struck[i] < 0 ? 0 : this.since[i] + dt;
    const [one, two] = this.since,
      to = Math.min(one, two) > LOOKS ? 0 : one < two ? -1 : 1;
    this.look += (to - this.look) * (calm ? 1 : 1 - Math.exp(-TURNS * dt));
    this.rang = false;
    if (!right) this.heard = false;
    // those that were found right have nothing to be heard for
    if (atOnce) this.heard = true;
    // once, as the first beat comes that all three are on
    if (heard && beat && !this.heard) this.heard = this.rang = true;
  }

  protected astray(): string[] {
    return this.look >= -1.001 && this.look <= 1.001 ? [] : [`one of them looks ${this.look} of the way round`];
  }
}

/** The first of these that is free; or where none is, the one that was put to use the longest ago. */
export function spare<T extends { age: number }>(of: readonly T[], free: (one: T) => boolean): T {
  return of.find(free) ?? of.reduce((a, b) => (b.age > a.age ? b : a));
}
