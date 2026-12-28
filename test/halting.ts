/** A machine that has to stop, by itself: a stroke so often a turn, over a row whose wheel goes at a speed and in so many jumps. */
import { expect } from 'vitest';
import { Halt, type Thing } from '../src/halts';
import { ROUND, type HaltKind, type HaltPlan } from '../src/level';
import { SPRING_SPEED } from '../src/motion';
import { jumped } from '../src/phase';
import { told, TURN } from './staging';

/** All that is in the row, from the end that it comes from on. */
export const lying = (halt: Halt) => halt.things.filter(({ live }) => live).sort((a, b) => a.past - b.past);
export const marksOf = ({ mark, marks }: Thing) => mark.slice(0, marks);
export const long = (one: Thing) => Math.max(0, ...marksOf(one).map(({ from, to }) => to - from));

export class Bench {
  readonly halt: Halt;
  private spring = 0;
  rang = 0;
  constructor(strokes: number, want = 1, kind: HaltKind = 'stamp') {
    this.halt = new Halt({ kind, spring: [12, 12], last: [12, 12], beats: [strokes, ROUND[kind]] } as unknown as HaltPlan, { n: want }); // prettier-ignore
  }
  /** On for so many turns of the spring, a sixtieth of a second at a time unless it is told; `late` is how far through a beat it began. */
  run(
    turns: number,
    speed: number,
    jumps: number,
    more: Parameters<typeof told>[0] & { each?: (s: Halt) => void } = {},
  ) {
    const { dt = 1 / 60, each, ...rest } = more,
      gone = -SPRING_SPEED * dt,
      /** How far the wheel is by now, for the spring's angle: it jumps from a quarter of the way through each beat. */
      at = (angle: number) => (jumps ? jumped(angle - TURN / jumps / 4, { n: jumps, d: 1 }) * speed : angle * speed);
    for (let t = 0; t < (turns * TURN) / gone; t++) {
      const was = this.spring;
      this.spring += gone;
      const into = (this.spring / TURN) * jumps;
      this.halt.step(
        told({ gone, speed, turned: at(this.spring) - at(was), jumps, beat: into - Math.floor(into), dt, ...rest }),
      );
      this.rang += this.halt.rang ? 1 : 0;
      expect(this.halt.amiss()).toEqual([]);
      each?.(this.halt);
    }
    return this.halt;
  }
}
