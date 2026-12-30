/**
 * Three on swings. The spring's goes from one side to the other in a beat, and
 * has a hand out at each end of it; the blue one comes in to take it at our
 * left, and the yellow one at our right. Each of the two is a hand taken or a
 * hand missed by itself, whatever the other is doing.
 *
 * A star is struck where two hands meet. One who comes in when nobody is there
 * has a star that is broken, and drops it.
 */
import type { TrioAct, TrioCue } from '../trio';
import { Attending, spare } from './attending';

/** How far through the spring's beat it is at the end where each of the two takes its hand. */
export const ENDS: readonly [number, number] = [0, 0.5];
/** How long a star is there for, in seconds, and the most there are at once. */
export const SHINES = 0.95;
const STARS = 8;

export interface Star {
  /** Whose hand it was at, or -1 where there is none. */
  of: number;
  age: number;
  fine: boolean;
}

export class Swings extends Attending implements TrioAct {
  readonly stars: readonly Star[] = Array.from({ length: STARS }, () => ({
    of: -1,
    age: 0,
    fine: false,
  }));
  /** How long it is since the spring's put a hand out to each of the others and there was nobody there, in seconds. */
  readonly missed: [number, number] = [Infinity, Infinity];
  private was = 0;

  step(cue: TrioCue) {
    const { a, struck, goes, fine, dt } = cue;
    this.attend(cue);
    for (const star of this.stars) if (star.of >= 0 && (star.age += dt) >= SHINES) star.of = -1;
    for (let i = 0; i < 2; i++) {
      this.missed[i] += dt;
      // one that sits still is waiting, and has let nobody down
      if (goes[i] && !fine[i] && Math.floor(a - ENDS[i]) !== Math.floor(this.was - ENDS[i])) this.missed[i] = 0;
      if (!struck[i]) continue;
      const star = spare(this.stars, ({ of }) => of < 0);
      star.of = i;
      star.age = 0;
      star.fine = struck[i] > 0;
    }
    this.was = a;
  }

  amiss(): string[] {
    const out = this.astray();
    for (const { of, age } of this.stars)
      if (of >= 0 && !(age >= 0 && age < SHINES)) out.push(`a star is ${age} seconds old`);
    return out;
  }
}
