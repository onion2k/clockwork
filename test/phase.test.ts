/** Where the teeth stand: that a meshing wheel's can sit in its driver's gaps, and whether a loop's all can. */
import { describe, expect, it } from 'vitest';
import type { Level, Point, Size } from '../src/level';
import { follow, linesUp, TEETH } from '../src/phase';
import type { Part, Tier } from '../src/train';

const plate = (holes: Point[]): Level => ({
  id: 'test',
  name: 'Test',
  holes,
  dials: [],
  middle: [0, 0],
  tray: { kind: 'parts', sizes: [1] },
  chains: 0,
  steps: 0,
  crossed: false,
  rusted: [],
  tells: '',
  toy: null,
  rig: null,
  waits: false,
});
const on = (hole: number, size: Size, tier: Tier = 0): Part => ({ hole, size, tier });
const TURN = Math.PI * 2;
/** How far an angle is from a tooth of a wheel of this size at this phase, in teeth. */
const offTooth = (angle: number, phase: number, size: Size) => {
  const teeth = ((angle - phase) / TURN) * TEETH * size;
  return Math.abs(teeth - Math.round(teeth));
};

describe('a driven wheel', () => {
  it('has a gap where its driver has a tooth, and turns with it the other way', () => {
    const level = plate([
      [0, 0],
      [3, 4],
    ]);
    const driver = on(0, 3);
    const driven = on(1, 2);
    const a = Math.atan2(4, 3);
    // the driver's tooth is on the line between the two, so there is a gap, half a tooth off, on the other
    const phase = follow(level, driver, a, driven);
    expect(offTooth(a + Math.PI, phase, 2)).toBeCloseTo(0.5, 9);
    // turned on by a third of a tooth, the driven wheel goes back by the same third
    const tooth = TURN / (TEETH * 3);
    const turned = follow(level, driver, a + tooth / 3, driven);
    expect(turned - phase).toBeCloseTo(-TURN / (TEETH * 2) / 3, 9);
  });

  it('comes back to where it was, followed there and back', () => {
    const level = plate([
      [1, 1],
      [4, 1],
    ]);
    const there = follow(level, on(0, 1), 0.3, on(1, 2));
    expect(offTooth(follow(level, on(1, 2), there, on(0, 1)), 0.3, 1)).toBeCloseTo(0, 9);
  });
});

/** The spring far off, out of the way of a loop made of holes 1 to 4. */
const loop = (...holes: Point[]) => plate([[40, 40], ...holes]);
const round = (sizes: Size[], tier: Tier = 0) => sizes.map((size, i) => on(i + 1, size, tier));

describe('a loop', () => {
  it('lines up where it is a square of 1s, the spring one of them', () => {
    const level = plate([
      [0, 0],
      [2, 0],
      [2, 2],
      [0, 2],
    ]);
    expect(linesUp(level, [on(1, 1), on(2, 1), on(3, 1)])).toBe(true);
  });

  it('lines up where it is 1, 2, 1, 2 on a square of side 3', () => {
    expect(linesUp(loop([0, 0], [3, 0], [3, 3], [0, 3]), round([1, 2, 1, 2]))).toBe(true);
  });

  it('does not where it is a rhombus of 2, 3, 2, 3, out by 0.227 of a tooth', () => {
    const level = loop([0, 0], [3, 4], [6, 0], [3, -4]);
    const wheels = round([2, 3, 2, 3]);
    expect(linesUp(level, wheels)).toBe(false);
    expect(linesUp(level, round([2, 3, 2, 3], 1))).toBe(false);
    let phase = 0;
    for (let i = 0; i < 4; i++) phase = follow(level, wheels[i], phase, wheels[(i + 1) % 4]);
    expect(offTooth(phase, 0, 2)).toBeCloseTo(0.227, 3);
  });

  it('is three wheels of an odd loop, which line up if the first is started at the right angle', () => {
    // level 6's locked train: the spring, a 2 and a 3 on a 3-4-5
    const level = plate([
      [0, 0],
      [3, 0],
      [0, 4],
    ]);
    expect(linesUp(level, [on(1, 2), on(2, 3)])).toBe(true);
    // and whichever order they are listed in, away from the spring
    const away = loop([0, 0], [3, 0], [0, 4]);
    expect(linesUp(away, [on(1, 1), on(2, 2), on(3, 3)])).toBe(true);
    expect(linesUp(away, [on(3, 3), on(1, 1), on(2, 2)])).toBe(true);
  });

  it('is two odd loops meshed together, which line up only where both can be started alike', () => {
    // each half is a 3-4-5 of 1, 2 and 3, and each would line up alone: what differs is where the second one lies
    const first: Point[] = [
      [0, 0],
      [3, 0],
      [0, 4],
    ];
    const wheels = round([1, 2, 3, 1, 2, 3]);
    expect(linesUp(loop(...first, [-2, 0], [-2, -3], [-6, 0]), wheels)).toBe(true);
    expect(linesUp(loop(...first, [-2, 0], [-5, 0], [-2, -4]), wheels)).toBe(false);
  });

  it('is not made by wheels on two tiers, which are set against each other on their axles', () => {
    const level = loop([0, 0], [3, 4], [6, 0], [3, -4]);
    expect(linesUp(level, [on(1, 2), on(2, 3), on(3, 2), on(4, 3, 1)])).toBe(true);
  });

  it('is checked wherever it is, after a train that lines up', () => {
    const level = plate([
      [40, 40],
      [0, 0],
      [3, 4],
      [6, 0],
      [3, -4],
      [42, 40],
    ]);
    expect(linesUp(level, [on(5, 1), ...round([2, 3, 2, 3])])).toBe(false);
  });
});
