/**
 * Where the teeth of a wheel stand. A wheel of size n has 16n teeth, and its
 * phase is the angle, counter-clockwise from +x, that one of them is centred
 * on. The picture sets every wheel by these, and the levels gate uses them to
 * see that no plate can be laid whose teeth would have to pass through each
 * other.
 */
import type { Fraction, Level, Size } from './level';
import { allWheels, meshes, type Part } from './train';

/** Teeth to each size. */
export const TEETH = 16;

/** How far out, in teeth, is still the same place: well under the 0.227 of the nearest loop that does not close. */
const CLOSE = 0.01;

const TURN = Math.PI * 2;

/** Which way it is from the one of these to the other, as an angle. */
export function lineOf(level: Level, from: Part, to: Part): number {
  const [ax, ay] = level.holes[from.hole];
  const [bx, by] = level.holes[to.hole];
  return Math.atan2(by - ay, bx - ax);
}

/** The phase that puts `driven`'s teeth in the gaps of `driver`'s, which stands at `phase`. */
export function follow(level: Level, driver: Part, phase: number, driven: Part): number {
  const a = lineOf(level, driver, driven);
  return a + Math.PI + ((a - phase) * TEETH * driver.size - Math.PI) / (TEETH * driven.size);
}

/** How far round a stepper goes with its teeth in the next wheel's, and then with none there, by turns. */
export const STRETCH = TURN / 4;
/** How many jumps it gives that to a turn of its own, having two stretches of teeth. */
const TWICE: Fraction = { n: 2, d: 1 };

/**
 * An angle that goes steadily, as it is of a thing that ticks `beat` times to each turn of it: twice as fast for the
 * first half of a beat, and then not at all, so that the two are as far on at the end of every one.
 */
export function jumped(angle: number, { n, d }: Fraction): number {
  const beat = (TURN * d) / n,
    into = angle / beat,
    whole = Math.floor(into);
  return beat * (whole + Math.min(1, 2 * (into - whole)));
}

/**
 * How far round a stepper is as the wheel in its teeth has it, which lies along `line` from it: its own angle, less all
 * that it has gone with no tooth there. A stretch has hold from an eighth of a turn before that line to an eighth after,
 * which is eight teeth, so that the wheel is left with a gap toward it each time and the next stretch finds it there. It
 * is for `follow`, which asks for no more than where a tooth would be.
 */
export const gripped = (line: number, angle: number) =>
  line - STRETCH / 2 + jumped(angle - line + STRETCH / 2, TWICE) / 2;

/** An angle as a count of the teeth of a wheel this size, and back. */
const inTeeth = (angle: number, size: Size) => (angle / TURN) * TEETH * size;
const asAngle = (teeth: number, size: Size) => (teeth / (TEETH * size)) * TURN;

/** How far a figure is from a whole number of periods. */
const off = (value: number, period: number) => Math.abs(value - Math.round(value / period) * period);

/**
 * Whether every pair of meshing wheels on the plate can have its teeth in the
 * other's gaps at once. Wheels of different tiers never mesh, so two on one
 * axle are turned against each other as they are fitted. The first wheel of
 * each group that mesh is set at an unknown x teeth, and every other in the
 * group then stands at k + sx teeth, with s one or minus one: a driven wheel
 * goes back by as many teeth as its driver goes on. Where a mesh closes a
 * loop the two figures for a wheel have to agree. Round an even number of
 * meshes x drops out, and they agree or they do not. Round an odd number it
 * stays, and says what x has to be, to half a tooth, which every odd loop of
 * the group then has to say alike.
 */
export function linesUp(level: Level, placed: readonly Part[]): boolean {
  const wheels = allWheels(level, placed);
  const set = new Map<Part, { k: number; s: 1 | -1 }>();
  return wheels.every((first) => {
    if (set.has(first)) return true;
    set.set(first, { k: 0, s: 1 });
    let x: number | null = null;
    // the list grows while it is walked, and each wheel goes on it once
    const group = [first];
    for (const driver of group) {
      const from = set.get(driver)!;
      for (const driven of wheels) {
        if (!meshes(level, driver, driven)) continue;
        // where the driven wheel stands with x at nothing; its sx is the driver's turned about
        const k = inTeeth(follow(level, driver, asAngle(from.k, driver.size), driven), driven.size);
        const s = from.s === 1 ? -1 : 1;
        const already = set.get(driven);
        if (!already) {
          set.set(driven, { k, s });
          group.push(driven);
        } else if (already.s === s) {
          if (off(k - already.k, 1) > CLOSE) return false;
        } else {
          // k + sx = already.k - sx, so x is s(already.k - k) / 2, give or take half a tooth
          const needs: number = (s * (already.k - k)) / 2;
          if (x !== null && off(needs - x, 0.5) > CLOSE) return false;
          x = needs;
        }
      }
    }
    return true;
  });
}
