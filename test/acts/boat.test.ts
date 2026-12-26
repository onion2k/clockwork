/** A rowing boat with an oar to each of the two. */
import { describe, expect, it } from 'vitest';
import type { Cue } from '../../src/acts/act';
import { Boat, BOAT, MOST, pull, run } from '../../src/acts/boat';
import { played, poses } from '../staging';

const STEP = 1 / 60;
const cue = (more: Partial<Cue>): Cue => ({
  a: 0,
  b: 0,
  red: 0,
  blue: 0,
  dt: STEP,
  whole: false,
  half: false,
  right: false,
  heard: false,
  calm: false,
  ...more,
});
/** A boat of nobody's but the test's, with its oars found here. */
function afloat(a = 0, b = 0): Boat {
  const boat = new Boat();
  boat.step(cue({ a, b, dt: 0 }));
  return boat;
}
const knocked = (boat: Boat) => boat.jolted;
/** Its two oars taken from the one place to the other in so many steps; and how often it was heard to run on something. */
function row(boat: Boat, from: readonly [number, number], to: readonly [number, number], steps: number, more = {}) {
  let knocks = 0;
  for (let i = 1; i <= steps; i++) {
    const at = (k: 0 | 1) => from[k] + ((to[k] - from[k]) * i) / steps;
    boat.jolted = false;
    boat.step(cue({ a: at(0), b: at(1), ...more }));
    if (knocked(boat)) knocks++;
  }
  return knocks;
}
/** One that has just run on the rock to its left, with the last wheel's oar, and that alone, half way through its pull. */
function aground(more = {}): Boat {
  const boat = afloat();
  for (let i = 1; !boat.jolted; i++) {
    expect(i).toBeLessThan(400);
    boat.step(cue({ b: i / 1000, ...more }));
  }
  return boat;
}

describe('an oar', () => {
  it('pulls for the half of its turn that it is in the water, the hardest half way, and not at all for the other', () => {
    expect(pull(0.25)).toBeCloseTo(1, 9);
    expect(pull(1 / 12)).toBeCloseTo(0.5, 9);
    expect(pull(5 / 12)).toBeCloseTo(0.5, 9);
    for (const u of [0.5, 0.6, 0.75, 0.9]) expect(pull(u)).toBeCloseTo(0, 9);
  });

  it('takes its water on by one stroke in each turn, and back by one where it goes backwards', () => {
    for (const from of [-2.3, 0, 0.02, 0.2, 0.45, 0.7])
      for (const n of [-3, 1, 4]) expect(run(from + n) - run(from)).toBeCloseTo(n, 9);
    expect(run(0)).toBe(0);
  });

  it('takes that along as fast as the blade goes, or lets it glide by at under a third of the most of that', () => {
    const fast = (u: number) => (run(u + 1e-5) - run(u - 1e-5)) / 2e-5,
      most = fast(0.25);
    for (const u of [0.1, 0.2, 0.3, 0.4]) expect(fast(u) / most).toBeCloseTo(pull(u), 5);
    // it is gliding still as the blade goes in, and again before that is out
    for (const u of [0.02, 0.04, 0.46, 0.48, 0.55, 0.75, 0.98]) expect(fast(u) / most).toBeCloseTo(0.3, 5);
    // with no jump from the one to the other
    for (let u = -1; u < 2; u += 0.001) {
      expect(run(u + 0.001)).toBeGreaterThan(run(u));
      expect(run(u + 0.001) - run(u)).toBeLessThan(0.0021);
    }
  });
});

describe('a rowing boat', () => {
  it('goes straight ahead where the two pull together, and the water by it on both sides alike', () => {
    let was = NaN,
      strokes = 0;
    const s = played('boat', 1, 60, ({ act, a, b, jolted }, t) => {
      const { turn, ran, on } = act as Boat;
      if (t < 15) return;
      if (Number.isNaN(was)) [was, strokes] = [on, a];
      expect(jolted).toBe(false);
      expect(Math.abs(turn)).toBeLessThan(0.02);
      expect(ran[0]).toBeCloseTo(run(a), 9);
      expect(ran[1]).toBeCloseTo(run(b), 9);
      expect(on).toBeCloseTo((ran[0] + ran[1]) / 2, 9);
      expect(ran[1] - Math.round(b - a)).toBeCloseTo(ran[0], 2);
    });
    // as far on as the oars have gone round, but for some of the last of them
    expect(s.a - strokes).toBeGreaterThan(5);
    expect(Math.abs((s.act as Boat).on - was - (s.a - strokes))).toBeLessThan(0.4);
  });

  it('is crooked for the most of the time at a wrong speed, and runs into something again and again', () => {
    for (const speed of [0, 0.5, 1.5, 2, -1]) {
      const all = poses('boat', speed, ({ act, jolted }) => ({ turn: Math.abs((act as Boat).turn), jolted }), 90),
        crooked = all.filter(({ turn }) => turn > MOST / 2).length / all.length;
      expect(crooked, `at ${speed}`).toBeGreaterThan(0.6);
      expect(all.filter(({ jolted }) => jolted).length, `at ${speed}`).toBeGreaterThan(5);
      expect(Math.max(...all.map(({ turn }) => turn)), `at ${speed}`).toBe(MOST);
    }
  });

  it('swings away from the oar that pulls: to the left for the last wheel, and to the right for the spring', () => {
    const left = afloat(),
      right = afloat();
    row(left, [0, 0], [0, 0.1], 100);
    row(right, [0, 0], [0.1, 0], 100);
    // so far for a tenth of a turn, and the spring's has it come a little straighter as it goes
    expect(left.turn).toBeCloseTo((3.2 * (1 - Math.cos(0.2 * Math.PI))) / (2 * Math.PI), 2);
    expect(right.turn).toBeLessThan(-0.07);
    expect(right.turn).toBeGreaterThan(-left.turn);
    // and it is not moved by one that is out of the water, or by the two at once
    const still = afloat(0, 0.5);
    row(still, [0, 0.5], [0, 1], 100);
    expect(still.turn).toBeCloseTo(0, 9);
    row(still, [0, 1], [0.4, 1.4], 100);
    expect(still.turn).toBeCloseTo(0, 9);
    // an oar that goes backwards pushes it the other way
    const pushed = afloat(0, 0.25);
    row(pushed, [0, 0.25], [0, 0.15], 100);
    expect(pushed.turn).toBeLessThan(-0.1);
  });

  it('comes straight by itself, by a little for each beat of the spring', () => {
    const boat = afloat();
    row(boat, [0, 0], [0, 0.15], 100);
    const was = boat.turn;
    // both of them out of the water, and only the spring's on the move
    row(boat, [0.5, 0.15], [0.5, 0.15], 1, { dt: 0 });
    row(boat, [0.5, 0.15], [1, 0.15], 500);
    expect(boat.turn / was).toBeCloseTo(Math.exp(-0.1 / 2), 3);
  });

  it('comes straight in a second or two once the two are in step, and not before', () => {
    const boat = afloat();
    row(boat, [0, 0], [0, 0.15], 100);
    const was = boat.turn;
    row(boat, [0, 0.15], [0, 0.15], 60);
    expect(boat.turn).toBeCloseTo(was, 9);
    row(boat, [0, 0.15], [0, 0.15], 60, { right: true });
    expect(boat.turn / was).toBeCloseTo(Math.exp(-1.8), 6);
  });

  it('is not thrown round by an oar that is brought on all at once', () => {
    const on = afloat(0, -0.55),
      back = afloat(0, 0.75);
    on.step(cue({ b: 0.25 }));
    expect(on.turn).toBeCloseTo(3.2 * 0.15, 9);
    back.step(cue({ b: 0.25 }));
    expect(back.turn).toBeCloseTo(-3.2 * 0.15, 9);
    const one = afloat(-0.55, 0);
    one.step(cue({ a: 0.25 }));
    expect(one.turn).toBeCloseTo(-3.2 * 0.15, 9);
  });

  it('is found straight, wherever its oars are, and does not swing in no time', () => {
    const boat = new Boat();
    boat.step(cue({ a: 3.25, b: 7.75 }));
    expect(boat.turn).toBe(0);
    boat.step(cue({ a: 3.35, b: 7.75, dt: 0 }));
    expect(boat.turn).toBe(0);
    // and goes on from there
    boat.step(cue({ a: 3.36, b: 7.75 }));
    expect(boat.turn).toBeCloseTo(-3.2 * 0.01 * Math.sin(2 * Math.PI * 0.36), 9);
  });
});

describe('a boat that runs on a rock', () => {
  it('is told of once, swings no further, and is sent back a third of the way to straight, and is crooked still', () => {
    const boat = aground();
    expect(boat.turn).toBe(MOST);
    // it goes back by itself, soon at first
    const after = (steps: number) => {
      const knocks = row(boat, [0, 0], [0, 0], steps, { b: 0 });
      expect(knocks).toBe(0);
      return boat.turn;
    };
    boat.step(cue({ b: 0, dt: 0 }));
    expect(after(14)).toBeCloseTo(MOST - 0.1, 2);
    expect(after(240)).toBeCloseTo(MOST - 0.205, 2);
    expect(after(240)).toBeGreaterThan(MOST / 2);
  });

  it('is sent back from the one to the right as it is from the one to the left', () => {
    const boat = afloat();
    for (let i = 1; !boat.jolted; i++) {
      expect(i).toBeLessThan(400);
      boat.step(cue({ a: i / 1000 }));
    }
    expect(boat.turn).toBe(-MOST);
    boat.step(cue({ a: 0, dt: 0 }));
    row(boat, [0, 0], [0, 0], 30);
    expect(boat.turn).toBeGreaterThan(-MOST + 0.1);
    expect(boat.turn).toBeLessThan(-MOST / 2);
  });

  it('is heard to run on it again only once it has come away', () => {
    /** So far off the rock by the spring's beats alone, with the last wheel's oar half way through its pull, and put on it again. */
    const again = (away: number) => {
      const boat = aground({ calm: true });
      boat.step(cue({ a: 0.5, b: 0.25, dt: 0, calm: true }));
      for (let i = 0; boat.turn > away * MOST; i++) {
        expect(i).toBeLessThan(2000);
        boat.step(cue({ a: 0.5 + (i % 500) / 1000, b: 0.25, calm: true }));
      }
      boat.jolted = false;
      boat.step(cue({ a: 0.5, b: 0.25, dt: 0, calm: true }));
      const knocks = row(boat, [0.5, 0.25], [0.5, 0.45], 100, { calm: true });
      expect(boat.turn).toBeCloseTo(MOST, 2);
      return knocks;
    };
    expect(again(0.85)).toBe(0);
    expect(again(0.77)).toBe(1);
  });

  it('is not thrown back from it with less motion asked for, but lies against it', () => {
    const boat = aground({ calm: true });
    expect(boat.turn).toBe(MOST);
    row(boat, [0, 0.3], [0, 0.3], 120, { calm: true });
    expect(boat.turn).toBeCloseTo(MOST, 9);
  });
});

describe('what is told of a boat', () => {
  it('is how far round each of its oars is, whichever way they go', () => {
    const boat = afloat(2.25, -1.75);
    expect(boat.red).toBeCloseTo(0.25, 9);
    expect(boat.blue).toBeCloseTo(0.25, 9);
    boat.step(cue({ a: 2.5, b: -1.9 }));
    expect(boat.red).toBeCloseTo(0.5, 9);
    expect(boat.blue).toBeCloseTo(0.1, 9);
  });

  it('is each stroke that is to be heard, as it is begun', () => {
    const rang = (more: Partial<Cue>) => {
      const boat = afloat();
      boat.step(cue(more));
      return boat.rang;
    };
    expect(rang({ heard: true, whole: true })).toBe(true);
    expect(rang({ heard: true, half: true })).toBe(false);
    expect(rang({ whole: true })).toBe(false);
  });

  it('is what is wrong with it, where it has swung too far or is nowhere, and nothing where it has not', () => {
    const boat = new Boat();
    for (const turn of [0, MOST, -MOST]) {
      boat.turn = turn;
      expect(boat.amiss()).toEqual([]);
    }
    for (const turn of [MOST + 0.01, -MOST - 0.01, NaN]) {
      boat.turn = turn;
      expect(boat.amiss()).toHaveLength(1);
      expect(boat.amiss()[0]).toContain('has swung');
    }
    boat.turn = 0;
    for (const on of [NaN, Infinity]) {
      boat.on = on;
      expect(boat.amiss()).toEqual(['the boat is nowhere']);
    }
  });

  it('is that its oars begin together, and are the most at odds half a turn apart', () => {
    expect(BOAT.beat).toBe(0);
    expect(BOAT.worst).toEqual([0, 0.5]);
    expect(BOAT.act()).toBeInstanceOf(Boat);
  });
});
