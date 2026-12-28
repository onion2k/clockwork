/** A stepper as it turns: what is in its teeth goes by jumps, its teeth and the other's never pass through each other, and a dial that ticks. */
import type { Vec2 } from 'artshape-render/geom/types';
import { describe, expect, it } from 'vitest';
import { readLevel, SIZES, type Level, type Point, type Size } from '../src/level';
import { Motion, SPRING_SPEED } from '../src/motion';
import { follow, gripped, jumped, lineOf, STRETCH, TEETH } from '../src/phase';
import { seeded } from '../src/random';
import { MODULE, stepperOutline, toothOutline } from '../src/teeth';
import { allWheels, fits, meshes, speeds, wheelsOf, without, type Part, type Piece, type Tier } from '../src/train';
import { UNIT } from '../src/view';
import { chain, DT, on } from './helpers';

const TURN = Math.PI * 2;
const wrap = (a: number, period: number) => a - Math.round(a / period) * period;
const pitch = (size: number) => TURN / (TEETH * size);
const stepper = (hole: number): Part => ({ hole, tier: 1, size: 2, ticks: true });

const dial = (
  hole: number,
  n: number,
  d: number,
  beat?: readonly [number, number],
  tier: Tier = 1,
  size: Size = 1,
) => ({
  hole,
  want: { n, d },
  tier,
  size,
  ...(beat && { beat: { n: beat[0], d: beat[1] } }),
});
/**
 * The spring at the foot, a hole three above it where a 2 is turned by it at half the speed, one three above that, and one
 * out to the side of it.
 */
const HOLES: Point[] = [
  [0, 0],
  [0, 3],
  [0, 6],
  [3, 3],
  [3, 8],
  [0, 8],
];
const plate = (more: object = {}): Level =>
  readLevel({
    id: 'ticks',
    name: 'Ticks',
    holes: HOLES,
    dials: [dial(2, 1, 2 * 1, [1, 1])],
    middle: [1.5, 4],
    tray: { kind: 'parts', sizes: [1, 2, 2] },
    steps: 1,
    ...more,
  });
/** The 2 on the spring, and the stepper over it, whose teeth are in the dial's 1. */
const RUNS = [on(1, 0, 2), stepper(1)];

/** `seconds` of it, a sixtieth at a time. */
function go(motion: Motion, seconds: number, each?: () => void) {
  for (let f = 0; f < Math.round(seconds / DT); f++) {
    motion.step(DT);
    each?.();
  }
}

/** How far out of its place, in teeth, the wheel in a stepper's teeth stands. */
function out(motion: Motion, level: Level, s: Part, w: Part): number {
  const at = gripped(lineOf(level, s, w), motion.angle(s.hole, 1));
  return Math.abs(wrap(follow(level, s, at, w) - motion.angle(w.hole, 1), pitch(w.size))) / pitch(w.size);
}

describe('an angle that goes by jumps', () => {
  it('goes twice as fast for half of each beat and stands for the other, and comes to the same in the end', () => {
    const twice = { n: 2, d: 1 };
    expect(jumped(0, twice)).toBe(0);
    expect(jumped(TURN / 8, twice)).toBeCloseTo(TURN / 4, 12);
    expect(jumped(TURN / 4, twice)).toBeCloseTo(TURN / 2, 12);
    expect(jumped(TURN * 0.49, twice)).toBeCloseTo(TURN / 2, 12);
    expect(jumped(TURN / 2, twice)).toBeCloseTo(TURN / 2, 12);
    expect(jumped(TURN * 0.625, twice)).toBeCloseTo(TURN * 0.75, 12);
    for (const [n, d] of [
      [1, 1],
      [3, 1],
      [4, 3],
    ])
      for (const turns of [-8, -1, 1, 5])
        expect(jumped((turns * TURN * d) / n, { n, d })).toBeCloseTo((turns * TURN * d) / n, 9);
  });

  it('is half of it done a quarter of the way into a beat, however long a beat is', () => {
    for (const [n, d] of [
      [1, 1],
      [4, 3],
      [3, 2],
    ]) {
      const beat = (TURN * d) / n;
      for (const whole of [-2, 0, 3])
        expect(jumped((whole + 0.25) * beat, { n, d })).toBeCloseTo((whole + 0.5) * beat, 9);
    }
  });

  it('never goes back, whichever way it is taken', () => {
    let was = jumped(-9, { n: 3, d: 2 });
    for (let a = -9; a < 9; a += 0.01) {
      const is = jumped(a, { n: 3, d: 2 });
      expect(is).toBeGreaterThanOrEqual(was - 1e-12);
      expect(is - was).toBeLessThanOrEqual(0.02 + 1e-9);
      was = is;
    }
  });
});

describe('how far round a stepper is as the wheel in its teeth has it', () => {
  it('is its own angle while a stretch has hold, along whatever line that wheel lies, and no further till the next has', () => {
    for (const line of [0, 0.7, -2]) {
      const half = STRETCH / 2;
      for (const x of [-half, -0.2, 0, 0.3, half]) expect(gripped(line, line + x)).toBeCloseTo(line + x, 9);
      for (const x of [half, 1, STRETCH, 3 * half]) expect(gripped(line, line + x)).toBeCloseTo(line + half, 9);
      expect(gripped(line, line + 2 * STRETCH + 0.2)).toBeCloseTo(line + STRETCH + 0.2, 9);
    }
  });
});

describe('the teeth of a stepper', () => {
  const inside = ([x, y]: Vec2, line: readonly Vec2[]): boolean => {
    let within = false;
    for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
      const [a, b] = line[i],
        [c, d] = line[j];
      if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) within = !within;
    }
    return within;
  };
  const toEdge = ([x, y]: Vec2, line: readonly Vec2[]): number => {
    let least = Infinity;
    for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
      const [ax, ay] = line[j],
        dx = line[i][0] - ax,
        dy = line[i][1] - ay;
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
      least = Math.min(least, Math.hypot(x - ax - u * dx, y - ay - u * dy));
    }
    return least;
  };
  /** The outline set down at `x`, and turned; of it only what is near enough the other wheel to be in it. */
  const set = (line: readonly Vec2[], x: number, angle: number): Vec2[] =>
    line.map(([a, b]) => [x + a * Math.cos(angle) - b * Math.sin(angle), a * Math.sin(angle) + b * Math.cos(angle)]);
  /** The deepest either of these goes into the other. */
  const into = (a: readonly Vec2[], b: readonly Vec2[], near: number) =>
    Math.max(
      0,
      ...a
        .filter(([x]) => x > near - 3 * MODULE && inside([x, a.find((p) => p[0] === x)![1]], b))
        .map((p) => toEdge(p, b)),
      ...b.filter(([x, y]) => x < near + 3 * MODULE && inside([x, y], a)).map((p) => toEdge(p, a)),
    );

  it('are two stretches of five, opposite each other, with nothing between them that a tooth could reach', () => {
    const tips = stepperOutline().filter(([x, y]) => Math.hypot(x, y) > 2 * UNIT + MODULE * 0.99);
    // each tooth has two corners at its tip
    expect(tips).toHaveLength(2 * 2 * 5);
    for (const [x, y] of tips) {
      const off = Math.abs(wrap(Math.atan2(y, x), Math.PI));
      expect(off).toBeLessThan(2.5 * pitch(2));
    }
    for (const [x, y] of stepperOutline())
      if (Math.abs(wrap(Math.atan2(y, x), Math.PI)) > STRETCH / 2)
        expect(Math.hypot(x, y)).toBeLessThan(2 * UNIT - 2 * MODULE);
  });

  it('are each in its own place, where a whole wheel would have them, on a rim that goes once round and never back', () => {
    const line = stepperOutline(),
      way = line.map(([x, y]) => Math.atan2(y, x)),
      far = line.map(([x, y]) => Math.hypot(x, y));
    // five teeth of ten points, a root at either end of them, and fifteen along what is cut back, twice
    expect(line).toHaveLength(2 * (5 * 10 + 2 + 15));
    let round = 0;
    for (let i = 0; i < line.length; i++) {
      const on = wrap(way[(i + 1) % line.length] - way[i], TURN);
      // the foot of a tooth goes straight out
      expect(on, `${i}`).toBeGreaterThan(-1e-9);
      round += on;
    }
    expect(round).toBeCloseTo(TURN, 9);
    // the points of a tooth's tip are the same way off the middle of it, on either side
    const tips = way.filter((_, i) => far[i] > 2 * UNIT + MODULE * 0.99);
    for (let tooth = 0; tooth < 10; tooth++)
      expect(wrap((tips[2 * tooth] + tips[2 * tooth + 1]) / 2 - ((tooth % 5) - 2) * pitch(2), Math.PI)).toBeCloseTo(
        0,
        9,
      );
    // the root ends a little past the last tooth, and what is cut back is the middle of the rest, evenly gone along
    for (const half of [0, 67]) {
      const end = 2.85 * pitch(2);
      expect(wrap(way[half] + end, Math.PI)).toBeCloseTo(0, 9);
      expect(wrap(way[half + 51] - end, Math.PI)).toBeCloseTo(0, 9);
      for (let i = 0; i < 15; i++) {
        const from = end + 0.12;
        expect(wrap(way[half + 52 + i] - from - ((Math.PI - 2 * from) * i) / 14, Math.PI)).toBeCloseTo(0, 9);
        expect(far[half + 52 + i]).toBeCloseTo(9, 9);
      }
    }
  });

  it.each(SIZES)('are never in those of a %i, through a whole turn, either way round', (size) => {
    const near = 2 * UNIT,
      far = (2 + size) * UNIT;
    let worst = 0;
    // the other is along x, so that is the line between them; half a turn is all there is, the two stretches being alike
    for (let i = 0; i <= 160; i++) {
      const at = (i / 160) * Math.PI,
        held = gripped(0, at);
      // as `follow` has it, for a wheel straight along
      const other = Math.PI + (-held * TEETH * 2 - Math.PI) / (TEETH * size);
      worst = Math.max(worst, into(set(stepperOutline(), 0, at), set(toothOutline(size), far, other), near));
    }
    expect(worst).toBe(0);
  });

  it.each(SIZES)(
    'are clear of a %i that something else turns, wherever in its gap that is, but for a tooth at either end',
    (size) => {
      const far = (2 + size) * UNIT;
      let worst = 0;
      for (const off of [0.625, 0.8, 1, 1.2, 1.375])
        for (let i = 0; i < 12; i++)
          worst = Math.max(
            worst,
            into(
              set(stepperOutline(), 0, off * STRETCH),
              set(toothOutline(size), far, (i / 12) * pitch(size)),
              2 * UNIT,
            ),
          );
      expect(worst).toBe(0);
    },
  );
});

describe('what is in the teeth of a stepper', () => {
  it('goes as a whole wheel would take it for a quarter of the stepper’s turn, and stands for the next', () => {
    const level = plate(),
      motion = new Motion(level);
    motion.set(RUNS);
    const step: number[] = [];
    let was = motion.angle(2, 1);
    go(motion, TURN / 0.9, () => {
      step.push((motion.angle(2, 1) - was) / DT);
      was = motion.angle(2, 1);
    });
    // the stepper goes the other way from the spring at half its speed, and is twice as large as the 1 it turns
    const whole = SPRING_SPEED * 0.5 * 2;
    const moves = step.filter((v) => Math.abs(v - whole) < 1e-6).length,
      stands = step.filter((v) => v === 0 || Math.abs(v) < 1e-9).length;
    expect(moves + stands).toBeGreaterThanOrEqual(step.length - 4);
    expect(Math.abs(moves - stands)).toBeLessThanOrEqual(4);
  });

  it('goes half as far as a whole wheel would take it, and all that it turns with it', () => {
    const level = plate({ dials: [dial(4, 1, 2, [1, 1])] }),
      motion = new Motion(level);
    motion.set([...RUNS, on(2, 1, 1), on(5, 1, 1)]);
    const at = motion.angle(2, 1),
      after = motion.angle(5, 1);
    go(motion, (2 * TURN) / 0.9);
    // two turns of the spring are one of the stepper, which would take a 1 round twice, and takes it once
    expect(motion.angle(2, 1) - at).toBeCloseTo(-TURN, 1);
    expect(motion.angle(5, 1) - after).toBeCloseTo(TURN, 1);
  });

  it('is in its teeth at every moment, for an hour as much as for a second', () => {
    const level = plate(),
      motion = new Motion(level);
    motion.set(RUNS);
    const w = level.dials[0];
    go(motion, 20, () => expect(out(motion, level, stepper(1), w)).toBeLessThan(1e-6));
    for (let i = 0; i < 60; i++) motion.step(60);
    go(motion, 10, () => expect(out(motion, level, stepper(1), w)).toBeLessThan(1e-6));
  });

  it('does not leap when something is put on elsewhere, in a jump or in a wait', () => {
    const level = plate(),
      motion = new Motion(level);
    motion.set(RUNS);
    for (let i = 0; i < 40; i++) {
      go(motion, 0.31);
      const was = [motion.angle(1, 0), motion.angle(1, 1), motion.angle(2, 1), motion.dials[0].hand];
      motion.set(i % 2 ? RUNS : [...RUNS, on(4, 0, 1)]);
      const is = [motion.angle(1, 0), motion.angle(1, 1), motion.angle(2, 1), motion.dials[0].hand];
      is.forEach((a, k) => expect(a).toBeCloseTo(was[k], 9));
      go(motion, DT);
      expect(Math.abs(motion.angle(2, 1) - was[2])).toBeLessThan(0.05);
    }
  });

  it('is as it would have been where a wheel is picked up and put back', () => {
    const level = plate(),
      [a, b] = [new Motion(level), new Motion(level)];
    for (const m of [a, b]) {
      m.set(RUNS);
      go(m, 1.7);
    }
    const was = a.snapshot();
    a.set([on(1, 0, 2)]);
    for (const m of [a, b]) go(m, 2.3);
    expect(a.angle(2, 1)).not.toBeCloseTo(b.angle(2, 1), 2);
    a.restore(was);
    for (let i = 0; i < 100; i++) {
      expect(a.angle(1, 1)).toBeCloseTo(b.angle(1, 1), 9);
      expect(a.angle(2, 1)).toBeCloseTo(b.angle(2, 1), 9);
      expect(a.dials[0].hand).toBeCloseTo(b.dials[0].hand, 9);
      for (const m of [a, b]) go(m, 0.1);
    }
  });

  it('gives, where it is put beside a stepper that turns, and the stepper gives where it is the newcomer', () => {
    const level = plate({ dials: [dial(4, 1, 2, [1, 1])] });
    for (let i = 0; i < 24; i++) {
      const motion = new Motion(level);
      motion.set(RUNS);
      go(motion, i * 0.29);
      const at = motion.angle(1, 1);
      motion.set([...RUNS, on(2, 1, 1)]);
      expect(motion.angle(1, 1)).toBeCloseTo(at, 9);
      expect(out(motion, level, stepper(1), on(2, 1, 1))).toBeLessThan(1e-6);

      const other = new Motion(level);
      other.set([on(1, 0, 2), on(2, 1, 1)]);
      go(other, i * 0.29);
      const stood = other.angle(2, 1);
      other.set([on(1, 0, 2), on(2, 1, 1), stepper(1)]);
      expect(out(other, level, stepper(1), on(2, 1, 1))).toBeLessThan(1e-6);
      expect(Math.abs(wrap(other.angle(2, 1) - stood, pitch(1)))).toBeLessThan(pitch(1) / 2 + 1e-9);
    }
  });

  it('is in its teeth where nothing turns either, whichever of them went on first', () => {
    const level = plate({ dials: [dial(5, 1, 2, [1, 1], 0)] }),
      s = stepper(3),
      // a 1 at a hole that is three off to the side of the stepper's
      w = on(1, 1, 1);
    for (const order of [
      [on(3, 0, 1), s, w],
      [w, on(3, 0, 1), s],
    ]) {
      const motion = new Motion(level);
      order.forEach((_, i) => motion.set(order.slice(0, i + 1)));
      expect(speeds(level, order)).not.toBe('locked');
      expect(out(motion, level, s, w)).toBeLessThan(1e-6);
    }
  });

  it('is in its teeth on a level with one to put on whose dial asks for no beat', () => {
    const level = plate({ dials: [dial(2, 1, 2)] }),
      motion = new Motion(level);
    motion.set(RUNS);
    const was = motion.angle(2, 1);
    go(motion, 7, () => expect(out(motion, level, stepper(1), level.dials[0])).toBeLessThan(1e-6));
    expect(motion.angle(2, 1)).not.toBeCloseTo(was, 1);
  });

  /**
   * A stepper over a 2 that the spring turns, and a hole for a 3 off to the side of it and up, so that the line between
   * the two goes neither along nor up the plate.
   */
  const aslant = () =>
    plate({
      holes: [
        [0, 0],
        [0, 3],
        [4, 6],
        [0, 8],
      ],
      dials: [dial(3, 1, 2, [1, 1], 0)],
      middle: [2, 4],
      tray: { kind: 'parts', sizes: [2, 3] },
    });

  it('has the stepper turned to the nearest place that is in its teeth, where neither goes', () => {
    const slanted = aslant(),
      s = stepper(1),
      w = on(2, 1, 3),
      half = STRETCH / 2;
    let clipped = 0,
      stood = 0;
    for (let i = 0; i < 60; i++) {
      const motion = new Motion(slanted);
      motion.set([on(1, 0, 2), s]);
      go(motion, 0.23 * i);
      // what turned it is gone, and it stands where it was
      motion.set([on(1, 0, 1), s]);
      const line = lineOf(slanted, s, w),
        was = wrap(motion.angle(1, 1) - line, Math.PI);
      motion.set([on(1, 0, 1), s, w]);
      const is = wrap(motion.angle(1, 1) - line, Math.PI);
      expect(out(motion, slanted, s, w), `${i}`).toBeLessThan(1e-6);
      // every place in the stretch where a tooth is in a gap: the one that is nearest where it was, or the end of it
      const near = Math.max(-half, Math.min(half, was)),
        meets = follow(slanted, w, motion.angle(2, 1), s) - line,
        places = Array.from({ length: 41 }, (_, k) => wrap(meets, pitch(2)) + (k - 20) * pitch(2)).filter(
          (at) => Math.abs(at) <= half + 1e-9,
        ),
        best = Math.min(...places.map((at) => Math.abs(at - near)));
      if (Math.abs(is - was) < 1e-9) stood++;
      else {
        expect(Math.abs(is), `${i}`).toBeLessThanOrEqual(half + 1e-9);
        expect(Math.abs(is - near), `${i}`).toBeCloseTo(best, 9);
      }
      if (near !== was) clipped++;
    }
    expect(clipped).toBeGreaterThan(10);
    expect(stood).toBeLessThan(60);
  });

  /** A 2 on the spring at hole 1, and four away from it a hole that nothing on the lower tier need turn. */
  const wide = (more: object = {}) =>
    plate({
      holes: [
        [0, 0],
        [0, 3],
        [4, 3],
        [0, 6],
        [4, 6],
        [4, 0],
      ],
      dials: [dial(5, 1, 2, [1, 1], 0)],
      middle: [2, 3.5],
      ...more,
    });

  it('pushes a stepper round to its gap where something else turns it, and leaves it there', () => {
    const level = wide(),
      s = stepper(2),
      w = on(1, 1, 2),
      placed = [on(1, 0, 2), w, on(2, 0, 1), s],
      goes = speeds(level, placed);
    expect(meshes(level, s, w)).toBe(true);
    expect(goes[1]).not.toBeNull();
    expect(goes[2]).toBeNull();
    const motion = new Motion(level);
    motion.set(placed);
    const off = () => wrap(motion.angle(2, 1) - lineOf(level, s, w), Math.PI);
    expect(Math.abs(off())).toBeCloseTo(Math.PI / 2, 9);
    const at = motion.angle(2, 1);
    go(motion, 3);
    expect(motion.angle(2, 1)).toBe(at);
    // and one that is in its gap already is left as it is
    motion.set([...placed, on(4, 0, 1)]);
    expect(motion.angle(2, 1)).toBe(at);
  });

  it('leaves a stepper that stands where it is, if that is well into its gap, and else has it in the middle of that', () => {
    const level = wide(),
      s = stepper(2),
      w = on(1, 1, 2),
      clear = STRETCH / 2 + pitch(2);
    let left = 0,
      moved = 0;
    for (let i = 0; i < 60; i++) {
      const motion = new Motion(level);
      motion.set([on(1, 0, 2), on(2, 0, 2), s]);
      go(motion, 0.23 * i);
      const off = () => wrap(motion.angle(2, 1) - lineOf(level, s, w), Math.PI),
        was = off();
      // its axle is stood, and the wheel that goes on beside it is turned by the spring
      motion.set([on(1, 0, 2), on(2, 0, 1), s, w]);
      if (Math.abs(was) > clear) {
        left++;
        expect(wrap(off() - was, Math.PI), `${i}`).toBeCloseTo(0, 9);
      } else {
        moved++;
        expect(Math.abs(off()), `${i}`).toBeCloseTo(STRETCH, 9);
      }
    }
    expect(Math.min(left, moved)).toBeGreaterThan(10);
  });

  it('is in its teeth where a train that neither of them is in is locked', () => {
    // a 2 and a 3 on the spring's 1 and in each other's teeth, three in a ring, and the two that stand far off
    const level: Level = {
        ...plate(),
        holes: [
          [0, 0],
          [3, 0],
          [0, 4],
          [9, 0],
          [13, 3],
        ],
        dials: [],
      },
      apart = [on(3, 0, 1), stepper(3), on(4, 1, 3)],
      motion = new Motion(level);
    motion.set([on(1, 0, 2), on(2, 0, 3), ...apart]);
    expect(motion.locked).toBe(true);
    expect(out(motion, level, stepper(3), on(4, 1, 3))).toBeLessThan(1e-6);
    expect(Math.abs(wrap(motion.angle(3, 1) - lineOf(level, stepper(3), on(4, 1, 3)), Math.PI))).toBeLessThan(
      STRETCH / 2 + 1e-9,
    );
  });

  /** The stepper over a 1 that is turned from the spring's own by a 2, with its teeth in another 2. */
  const [first, over, s, w] = [on(1, 0, 2), on(3, 0, 1), stepper(3), on(4, 1, 2)];
  const both = (motion: Motion) => [motion.angle(3, 1), motion.angle(4, 1)];

  it('stands where it is, stepper and all, where what turned them is taken away', () => {
    for (let i = 0; i < 24; i++) {
      const motion = new Motion(wide());
      motion.set([first, over, s, w]);
      go(motion, 0.23 * i);
      const was = both(motion);
      motion.set([over, s, w]);
      both(motion).forEach((a, k) => expect(a).toBeCloseTo(was[k], 9));
      go(motion, 1);
      both(motion).forEach((a, k) => expect(a).toBeCloseTo(was[k], 9));
    }
  });

  it('stands where it is, stepper and all, where the train is locked', () => {
    // under the wheel in its teeth another goes steadily, turned from the 2 on the spring by one between them
    const locks = [on(2, 0, 2), on(4, 0, 1)];
    const placed = [first, over, s, w];
    const level = wide();
    expect(locks.reduce<readonly Piece[]>((on, p) => (fits(level, on, p) ? on : [...on, p]), placed)).toHaveLength(6);
    expect(speeds(level, [...placed, ...locks])).toBe('locked');
    for (let i = 0; i < 24; i++) {
      const motion = new Motion(level);
      motion.set(placed);
      go(motion, 0.23 * i);
      const was = both(motion);
      motion.set([...placed, ...locks]);
      expect(motion.locked).toBe(true);
      both(motion).forEach((a, k) => expect(a).toBeCloseTo(was[k], 9));
    }
  });

  it('stands where it is where the stepper is what locks the train, and the stepper is what gives', () => {
    const level = wide(),
      placed = [first, over, on(2, 0, 2), on(4, 0, 1), w];
    expect(speeds(level, placed)).not.toBe('locked');
    expect(fits(level, placed, s)).toBeNull();
    for (let i = 0; i < 24; i++) {
      const motion = new Motion(level);
      motion.set(placed);
      go(motion, 0.23 * i);
      const was = motion.angle(4, 1);
      motion.set([...placed, s]);
      expect(motion.locked).toBe(true);
      expect(motion.angle(4, 1)).toBeCloseTo(was, 9);
    }
  });

  it('is in place on every plate that can be put together, however it is put together and taken apart', () => {
    const level = wide({ chains: 1 }),
      random = seeded(7),
      to = (n: number) => Math.floor(random() * n);
    let turned = 0,
      stood = 0,
      passed = 0;
    const motion = new Motion(level);
    let placed: readonly Piece[] = [];
    for (let i = 0; i < 40000; i++) {
      const what = random();
      // mostly in the four holes that are four, three and four apart, where a 1 and a 2 go
      const hole = 1 + to(4);
      const one =
        what < 0.25
          ? stepper(hole)
          : what < 0.3
            ? chain(1, 3, to(2) as Tier)
            : on(hole, to(2) as Tier, (1 + to(2)) as Size);
      if (random() < 0.25 && placed.length) placed = without(placed, placed[to(placed.length)]);
      else if (!('ticks' in one && placed.some((p) => 'ticks' in p)) && !fits(level, placed, one))
        placed = [...placed, one];
      motion.set(placed);
      go(motion, random() * 0.4);
      const goes = speeds(level, placed);
      if (goes === 'locked') continue;
      const s = wheelsOf(placed).find((p) => p.ticks),
        w = s && allWheels(level, placed).find((p) => p !== s && meshes(level, s, p));
      if (!s || !w) continue;
      const off = Math.abs(wrap(motion.angle(s.hole, 1) - lineOf(level, s, w), Math.PI));
      if (goes[w.hole] && !goes[s.hole]) {
        passed++;
        expect(off).toBeGreaterThanOrEqual(STRETCH / 2 + pitch(2) - 1e-9);
      } else {
        if (goes[s.hole]) turned++;
        else stood++;
        expect(out(motion, level, s, w)).toBeLessThan(1e-6);
      }
    }
    // each of the three ways that they can stand has been met
    expect([turned, stood, passed].map((n) => n > 50)).toEqual([true, true, true]);
  });
});

describe('a dial that ticks', () => {
  const reads = (want: ReturnType<typeof dial>) => {
    const motion = new Motion(plate({ dials: [want] }));
    motion.set(RUNS);
    return motion.reading(0);
  };

  it('is right at its speed and its beat, and else what is wrong with it is said, the speed first', () => {
    expect(reads(dial(2, 1, 2, [1, 1]))).toBe('right');
    expect(reads(dial(2, 1, 2))).toBe('ticking');
    expect(reads(dial(2, 1, 2, [2, 1]))).toBe('seldom');
    expect(reads(dial(2, -1, 2, [1, 1]))).toBe('backwards');
    expect(reads(dial(2, 1, 1, [1, 1]))).toBe('slow');
    expect(reads(dial(2, 1, 4, [2, 1]))).toBe('fast');
  });

  it('reads steady where nothing makes it tick', () => {
    const level = plate({ dials: [dial(2, 1, 1, [1, 1])] }),
      motion = new Motion(level);
    motion.set([on(1, 0, 2), on(1, 1, 2)]);
    expect(motion.reading(0)).toBe('steady');
  });

  it('reads that it ticks too often', () => {
    // a 1 on the spring's axle's far side turns twice as fast as a 2 would
    const level = plate({
        holes: [
          [0, 0],
          [0, 2],
          [0, 5],
          [3, 2],
          [3, 8],
          [0, 8],
        ],
        dials: [dial(2, 1, 1, [1, 1])],
      }),
      motion = new Motion(level);
    motion.set([on(1, 0, 1), stepper(1)]);
    expect(motion.reading(0)).toBe('often');
    // twice to a turn of the spring is too often for three to two of them as well
    const three = new Motion({ ...level, dials: [dial(2, 1, 1, [3, 2])] });
    three.set([on(1, 0, 1), stepper(1)]);
    expect(three.reading(0)).toBe('often');
  });

  it('has a frame that goes steadily where none is asked for, as fast as the hand should', () => {
    const motion = new Motion(plate({ dials: [dial(2, 1, 4)] }));
    go(motion, 2);
    expect(motion.dials[0].frame).toBeCloseTo((SPRING_SPEED * 2) / 4, 9);
  });

  it('has a frame that goes by jumps as well, so many to a turn of the spring, whether or not anything turns the dial', () => {
    const level = plate({ dials: [dial(2, 1, 2, [2, 1])] }),
      motion = new Motion(level);
    let stood = 0,
      jumps = 0,
      moving = false,
      was = motion.dials[0].frame;
    const began = was,
      frames = Math.round(TURN / 0.9 / DT);
    go(motion, TURN / 0.9, () => {
      const is = motion.dials[0].frame,
        now = Math.abs(is - was) > 1e-9;
      if (now && !moving) jumps++;
      if (!now) stood++;
      moving = now;
      was = is;
    });
    expect(jumps).toBe(2);
    expect(Math.abs(stood - frames / 2)).toBeLessThan(5);
    expect(motion.dials[0].frame - began).toBeCloseTo(-TURN / 2, 1);
  });

  it('has a frame that is on the hand within a second and a half of coming right, and jumps with it after', () => {
    for (let i = 0; i < 12; i++) {
      const motion = new Motion(plate());
      go(motion, i * 0.61);
      motion.set(RUNS);
      const [d] = motion.dials;
      go(motion, 1.5);
      go(motion, 10, () => expect(d.frame).toBe(d.hand));
    }
  });

  it('has a frame that goes as far as the hand does on its way to it, and a share of what is between them', () => {
    // the dial is chained on to what is in the teeth already, so that it may come right in the middle of a jump
    const level = plate({ dials: [dial(4, 1, 2, [1, 1])], chains: 1 }),
      train = [...RUNS, on(2, 1, 1)];
    let [going, standing] = [0, 0];
    for (let i = 0; i < 24; i++) {
      const motion = new Motion(level);
      motion.set(train);
      go(motion, i * 0.31);
      motion.set([...train, chain(2, 4, 1)]);
      expect(motion.reading(0)).toBe('right');
      const [d] = motion.dials;
      for (let f = 0; f < 6; f++) {
        const { hand, frame } = d,
          apart = wrap(hand - frame, TURN);
        motion.step(DT);
        if (Math.abs(apart) < 0.01) continue;
        if (Math.abs(d.hand - hand) > 0.001) going++;
        else standing++;
        expect(d.frame - frame).toBeCloseTo(d.hand - hand + apart * (1 - Math.exp(-8 * DT)), 9);
      }
    }
    expect(Math.min(going, standing)).toBeGreaterThan(10);
  });

  it('is put on the hand at once with less motion asked for', () => {
    const motion = new Motion(plate());
    motion.calm = true;
    go(motion, 1);
    motion.set(RUNS);
    motion.step(DT);
    expect(motion.dials[0].frame).toBe(motion.dials[0].hand);
  });

  it('is told how far it is through its beat, which goes up from the middle of one wait to the middle of the next whichever way the stepper turns', () => {
    const loops = plate({ dials: [dial(2, -1, 1, [2, 1])], chains: 1 });
    for (const [level, placed, jumps] of [
      [plate(), RUNS, 1],
      [loops, [on(1, 0, 1), chain(0, 1), stepper(1)], 2],
    ] as const) {
      const motion = new Motion(level);
      motion.set(placed);
      expect(motion.jumpsOf(0)).toBeCloseTo(jumps, 9);
      let was = motion.beat,
        hand = motion.dials[0].hand,
        [stood, went] = [0, 1];
      go(motion, 20, () => {
        const { beat } = motion,
          on = beat - was - Math.floor(beat - was),
          moved = Math.abs(motion.dials[0].hand - hand);
        expect(on).toBeCloseTo((SPRING_SPEED * -DT * jumps) / TURN, 6);
        // a frame may be half in the jump and half out of it
        if (beat > 0.28 && beat < 0.72) went = Math.min(went, moved);
        else if (beat < 0.22 || beat > 0.78) stood = Math.max(stood, moved);
        [was, hand] = [beat, motion.dials[0].hand];
      });
      expect(stood).toBeLessThan(1e-9);
      expect(went).toBeGreaterThan(0.005);
    }
  });

  it('has its hand where its wheel takes it', () => {
    const motion = new Motion(plate());
    motion.set(RUNS);
    const [d] = motion.dials,
      off = d.hand - motion.angle(2, 1);
    go(motion, 9, () => expect(d.hand - motion.angle(2, 1)).toBeCloseTo(off, 9));
  });
});
