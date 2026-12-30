/** Two steppers as they turn (`plans/shifting.md`, the goats): each keeps a count of its own, and the spring's angle says where. */
import { describe, expect, it } from 'vitest';
import { Motion, SPRING_SPEED } from '../src/motion';
import { follow, gripped, lineOf, TEETH } from '../src/phase';
import { fits, speeds, type Part, type Piece } from '../src/train';
import { DT, on } from './helpers';
import { TURNS } from './plates';

const TURN = Math.PI * 2;
const wrap = (a: number, period: number) => a - Math.round(a / period) * period;
const stepper = (hole: number, faces?: 0 | 1): Part => ({
  hole,
  tier: 1,
  size: 2,
  ticks: true,
  ...(faces !== undefined && { faces }),
});

/** The spring at the foot, a 2 either side of it, and on each a stepper with a dial in its teeth. */
const PLATE = TURNS[0];
const [A, B] = [on(3, 0, 2), on(4, 0, 2)];
const runs = (a: 0 | 1, b: 0 | 1): Part[] => [A, B, stepper(3, a), stepper(4, b)];
const STEPPERS = [3, 4];

function go(motion: Motion, seconds: number, each?: () => void) {
  for (let f = 0; f < Math.round(seconds / DT); f++) {
    motion.step(DT);
    each?.();
  }
}

/** A motion with these put on one at a time, `between` seconds apart, and then run on until `end` seconds are gone. */
function built(pieces: readonly Part[], between = 0, end = 0): Motion {
  const motion = new Motion(PLATE);
  let gone = 0;
  pieces.forEach((_, i) => {
    motion.set(pieces.slice(0, i + 1));
    go(motion, between);
    gone += Math.round(between / DT) * DT;
  });
  go(motion, end - gone);
  return motion;
}

/** How far out of its place, in teeth, each dial's wheel is in the teeth of its stepper. */
const out = (motion: Motion): number[] =>
  STEPPERS.map((hole, i) => {
    const s = stepper(hole),
      w = PLATE.dials[i],
      at = gripped(lineOf(PLATE, s, w), motion.angle(hole, 1)),
      pitch = TURN / (TEETH * w.size);
    return Math.abs(wrap(follow(PLATE, s, at, w) - motion.angle(w.hole, w.tier), pitch)) / pitch;
  });

/** Whether this dial's wheel is in a jump, well clear of either end of one. */
const jumping = (motion: Motion, dial: number) =>
  motion.beatOf(dial) > 0.25 + 1e-6 && motion.beatOf(dial) < 0.75 - 1e-6;

describe('two steppers that face different ways', () => {
  it('are half a beat apart, so that one dial goes while the other stands, for an hour', () => {
    for (const motion of [built(runs(0, 1)), built(runs(1, 0))]) {
      let was = motion.dials.map((d) => d.hand);
      const moved = [0, 0];
      const watch = () => {
        const by = motion.dials.map((d, i) => d.hand - was[i]);
        was = motion.dials.map((d) => d.hand);
        // a frame that a jump ends or begins in moves both a little
        if (Math.abs(by[0]) > 1e-6 && Math.abs(by[1]) > 1e-6)
          expect(Math.min(...by.map(Math.abs))).toBeLessThan(Math.abs(SPRING_SPEED) * DT * 0.5 - 1e-9);
        by.forEach((a, i) => (moved[i] += a));
        expect(jumping(motion, 0) && jumping(motion, 1)).toBe(false);
        expect(Math.abs(wrap(motion.beatOf(0) - motion.beatOf(1), 1))).toBeCloseTo(0.5, 6);
        out(motion).forEach((o) => expect(o).toBeLessThan(1e-6));
      };
      go(motion, 30, watch);
      for (let i = 0; i < 60; i++) motion.step(60);
      was = motion.dials.map((d) => d.hand);
      go(motion, 30, watch);
      expect(Math.abs(moved[0])).toBeGreaterThan(1);
      // as far as one another, give or take the jump that one is ahead by
      expect(Math.abs(moved[1] - moved[0])).toBeLessThan(TURN / 4 + 1e-6);
    }
  });

  it('are together where they face the same way', () => {
    for (const faces of [0, 1] as const) {
      const motion = built(runs(faces, faces));
      go(motion, 20, () => {
        expect(motion.beatOf(0)).toBeCloseTo(motion.beatOf(1), 6);
        out(motion).forEach((o) => expect(o).toBeLessThan(1e-6));
      });
    }
  });

  it('face as their holes have it where nobody has turned them', () => {
    const plain = built([A, B, stepper(3), stepper(4)], 0, 3),
      said = built(runs(1, 0), 0, 3);
    for (const hole of STEPPERS) expect(plain.angle(hole, 1)).toBeCloseTo(said.angle(hole, 1), 9);
  });

  it('stand where the spring has them, whenever and in whatever order they were put on', () => {
    const [sa, sb] = [stepper(3, 0), stepper(4, 1)];
    const at = built([A, sa, B, sb], 0, 9);
    for (const [order, between] of [
      [[B, sb, A, sa], 0.7],
      [[A, B, sb, sa], 1.3],
      [[B, A, sa, sb], 0.31],
    ] as const) {
      const other = built(order, between, 9);
      expect(other.spring).toBeCloseTo(at.spring, 9);
      for (const hole of STEPPERS) expect(wrap(other.angle(hole, 1) - at.angle(hole, 1), Math.PI)).toBeCloseTo(0, 7);
      expect(other.beatOf(0)).toBeCloseTo(at.beatOf(0), 7);
      expect(other.beatOf(1)).toBeCloseTo(at.beatOf(1), 7);
      out(other).forEach((o) => expect(o).toBeLessThan(1e-6));
    }
  });

  it('say how many jumps each dial goes in', () => {
    const motion = built(runs(0, 1));
    expect([motion.jumpsOf(0), motion.jumpsOf(1)]).toEqual([1, 1]);
    expect([motion.reading(0), motion.reading(1)]).toEqual(['right', 'right']);
  });
});

describe('a stepper turned to face the other way', () => {
  it('goes round a quarter at once, and the wheel in its teeth gives by half a tooth at the most', () => {
    for (let i = 0; i < 24; i++) {
      const motion = built(runs(0, 1), 0, i * 0.29);
      const was = [3, 4].map((h) => motion.angle(h, 1)),
        wheels = PLATE.dials.map((d) => motion.angle(d.hole, d.tier)),
        hands = motion.dials.map((d) => d.hand),
        beat = motion.beatOf(0);
      motion.set(runs(1, 1));
      expect(Math.abs(wrap(motion.angle(3, 1) - was[0], Math.PI))).toBeCloseTo(Math.PI / 2, 9);
      expect(motion.angle(4, 1)).toBeCloseTo(was[1], 9);
      expect(Math.abs(wrap(motion.beatOf(0) - beat, 1))).toBeCloseTo(0.5, 9);
      PLATE.dials.forEach((d, k) => {
        const pitch = TURN / (TEETH * d.size);
        expect(Math.abs(motion.angle(d.hole, d.tier) - wheels[k])).toBeLessThan(pitch / 2 + 1e-9);
      });
      expect(motion.dials.map((d) => d.hand)).toEqual(hands);
      out(motion).forEach((o) => expect(o).toBeLessThan(1e-6));
    }
  });
});

describe('everything that keeps one stepper keeps both', () => {
  const same = (a: Motion, b: Motion) => {
    for (const hole of STEPPERS) expect(wrap(a.angle(hole, 1) - b.angle(hole, 1), Math.PI)).toBeCloseTo(0, 7);
    a.dials.forEach((d, i) => expect(d.hand).toBeCloseTo(b.dials[i].hand, 7));
    PLATE.dials.forEach((d) => expect(a.angle(d.hole, d.tier)).toBeCloseTo(b.angle(d.hole, d.tier), 7));
  };

  it('is put back as it was by a snapshot, after either has been taken off', () => {
    for (const off of [3, 4]) {
      const [a, b] = [built(runs(0, 1), 0, 1.7), built(runs(0, 1), 0, 1.7)];
      const was = a.snapshot();
      a.set(runs(0, 1).filter((p) => p.hole !== off));
      for (const m of [a, b]) go(m, 2.3);
      a.restore(was);
      for (let i = 0; i < 30; i++) {
        same(a, b);
        for (const m of [a, b]) go(m, 0.11);
      }
    }
  });

  it('keeps the other going where the wheel under one is lifted', () => {
    const motion = built(runs(0, 1), 0, 2),
      whole = built(runs(0, 1), 0, 2);
    motion.set([B, stepper(4, 1)]);
    expect([motion.jumpsOf(0), motion.jumpsOf(1)]).toEqual([0, 1]);
    const at = motion.angle(1, 1);
    for (const m of [motion, whole]) go(m, 5);
    expect(motion.angle(1, 1)).toBe(at);
    expect(wrap(motion.angle(4, 1) - whole.angle(4, 1), Math.PI)).toBeCloseTo(0, 7);
    expect(motion.beatOf(1)).toBeCloseTo(whole.beatOf(1), 7);
    expect(motion.dials[1].hand).toBeCloseTo(whole.dials[1].hand, 7);
  });

  it('stands both while the train is locked, and has both in their teeth after', () => {
    // a ring of three round the spring's wheel, clear of the rest
    const level = { ...PLATE, holes: [...PLATE.holes, [3, 0], [0, 4]] as typeof PLATE.holes };
    const lock = [on(5, 0, 2), on(6, 0, 3)] as Piece[];
    const motion = new Motion(level);
    motion.set(runs(0, 1));
    go(motion, 1.1);
    const was = [3, 4].map((h) => motion.angle(h, 1));
    motion.set([...runs(0, 1), ...lock]);
    expect(motion.locked).toBe(true);
    go(motion, 2);
    [3, 4].forEach((h, i) => expect(motion.angle(h, 1)).toBeCloseTo(was[i], 9));
    motion.set(runs(0, 1));
    go(motion, 1, () => out(motion).forEach((o) => expect(o).toBeLessThan(1e-6)));
  });

  it('stands each stepper that nothing turns by the wheel in its own teeth', () => {
    // nothing under either but a wheel the spring does not reach
    const idle = [on(3, 0, 1), on(4, 0, 1), stepper(3, 0), stepper(4, 1)];
    expect(speeds(PLATE, idle)).not.toBe('locked');
    const motion = built(idle);
    out(motion).forEach((o) => expect(o).toBeLessThan(1e-6));
    expect(fits(PLATE, idle.slice(0, 2), idle[2])).toBe(null);
  });
});

describe('a stepper that nothing turns', () => {
  /** Where it stands by its hole's own half, and by the other; with nothing in its teeth, and with a wheel there that stands too. */
  const turned = (alone: boolean) => {
    const level = { ...PLATE, holes: PLATE.holes.map((h, i) => (i === 2 && alone ? ([h[0], 9] as const) : h)) },
      motion = new Motion(level),
      under = on(4, 0, 1);
    motion.set([under, stepper(4, 0)]);
    const was = motion.angle(4, 1);
    motion.set([under, stepper(4, 1)]);
    const now = motion.angle(4, 1);
    motion.set([under, stepper(4, 0)]);
    return [now - was, motion.angle(4, 1) - was];
  };
  it('is a quarter round when it is turned, with nothing in its teeth, and back where it was by the next', () => {
    const [by, back] = turned(true);
    expect(by).toBeCloseTo(TURN / 4, 9);
    expect(Math.abs(wrap(back, TURN / 2))).toBeLessThan(1e-9);
  });
  it('is an eighth round and more where a wheel that stands is in its teeth, which hold it to that', () => {
    const [by] = turned(false);
    expect(by).toBeGreaterThan(TURN / 8 - TURN / TEETH / 4);
  });
  it('is put on as it faces', () => {
    const at = ([0, 1] as const).map((faces) => {
      const motion = new Motion({ ...PLATE, holes: PLATE.holes.map((h, i) => (i === 2 ? ([h[0], 9] as const) : h)) });
      motion.set([on(4, 0, 1), stepper(4, faces)]);
      return motion.angle(4, 1);
    });
    expect(Math.abs(wrap(at[1] - at[0], TURN / 2))).toBeCloseTo(TURN / 4, 9);
  });
});

describe('a stepper that nothing turns, beside one that goes', () => {
  it('is stood by the wheel in its own teeth all the same', () => {
    const half: Part[] = [A, stepper(3, 0), on(4, 0, 1), stepper(4, 1)];
    // the second and its dial are moved down together, the hole under it out of reach of the spring
    const plate = { ...PLATE, holes: PLATE.holes.map((h, i) => (i === 2 || i === 4 ? ([h[0], -3.2] as const) : h)) };
    const turning = speeds(plate, half) as readonly unknown[];
    expect([turning[3] === null, turning[4] === null]).toEqual([false, true]);
    half.forEach((piece, i) => expect(fits(plate, half.slice(0, i), piece), JSON.stringify(piece)).toBe(null));
    const motion = new Motion(plate);
    motion.set(half);
    go(motion, 7);
    const s = stepper(4),
      w = plate.dials[1],
      at = gripped(lineOf(plate, s, w), motion.angle(4, 1));
    expect(
      Math.abs(wrap(follow(plate, s, at, w) - motion.angle(w.hole, w.tier), TURN / (TEETH * w.size))),
    ).toBeLessThan(1e-6);
  });
});

describe('the arrows of two that are to take turns', () => {
  it('jump by turns, before either dial is right', () => {
    const motion = new Motion(PLATE);
    const moved: [boolean, boolean][] = [];
    let was = motion.dials.map((d) => d.frame);
    go(motion, 20, () => {
      const by = motion.dials.map((d, i) => Math.abs(d.frame - was[i]));
      was = motion.dials.map((d) => d.frame);
      moved.push([by[0] > 1e-9, by[1] > 1e-9]);
    });
    const both = moved.filter(([a, b]) => a && b).length;
    expect(both).toBeLessThan(10);
    expect(moved.filter(([a]) => a).length).toBeGreaterThan(moved.length / 3);
    expect(moved.filter(([, b]) => b).length).toBeGreaterThan(moved.length / 3);
  });
});
