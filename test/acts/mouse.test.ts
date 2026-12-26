/** A clockwork mouse on a cheese. */
import { describe, expect, it } from 'vitest';
import type { Cue } from '../../src/acts/act';
import { CARRIED, CLINGS, Mouse, SLIPS, STRIDES, TUMBLES } from '../../src/acts/mouse';
import type { StagePlan } from '../../src/level';
import { GOES, LEAN, ROLLS } from '../../src/machines/mouse';
import { Stage } from '../../src/stage';
import { level, played, poses, SPRING, told, TURN } from '../staging';

const STEP = 1 / 60;
const all = (speed: number, seconds?: number) =>
  poses(
    'mouse',
    speed,
    ({ a, b, jolted, act }) => {
      const { at, ran, fell, end } = act as Mouse;
      return { a, b, jolted, at, ran, fell, end };
    },
    seconds,
  );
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
/** A mouse that has been told of nothing but where the two are as it is found. */
const found = () => {
  const mouse = new Mouse();
  mouse.step(cue({ dt: 0 }));
  return mouse;
};
/** Told of so many steps, in each of which the spring goes on by so much of a beat and the last wheel by so much. */
function run(mouse: Mouse, steps: number, da: number, db: number, more: Partial<Cue> = {}, from = { a: 0, b: 0 }) {
  for (let i = 0; i < steps; i++) mouse.step(cue({ a: (from.a += da), b: (from.b += db), ...more }));
  return from;
}

describe('a mouse on a cheese', () => {
  it('runs back to the top once its legs go as the cheese does, never going further off, and stays there', () => {
    let was = Infinity;
    const right = all(1, 20);
    for (const { at } of right.slice(60)) {
      expect(Math.abs(at)).toBeLessThanOrEqual(was);
      was = Math.abs(at);
    }
    expect(Math.abs(right[59].at)).toBeGreaterThan(0.01);
    expect(right.slice(240).every(({ at }) => Math.abs(at) < 0.01)).toBe(true);
    // as soon as it is told: 2.2 times over in a second
    const mouse = found();
    mouse.at = 0.5;
    run(mouse, 1, 0.01, 0.01);
    expect(mouse.at).toBe(0.5);
    run(mouse, 30, 0.01, 0.01, { right: true }, { a: 0.01, b: 0.01 });
    expect(mouse.at).toBeCloseTo(0.5 * Math.exp(-2.2 / 2), 9);
  });

  it('is found part of the way down the back, or on the top at once where the plate was found right', () => {
    expect(found().at).toBe(-0.5);
    const slow = found();
    run(slow, 1, 0, 0);
    expect(slow.at).toBe(-0.5);
    const right = found();
    run(right, 1, 0.001, 0.001, { right: true });
    expect(right.at).toBe(0);
    // one that comes right afterwards has to get there
    run(slow, 1, 0.001, 0.001, { right: true });
    expect(slow.at).toBeLessThan(-0.4);
  });

  it('is carried off the back where its legs are too slow, still or backward, and runs off the front where they are too fast', () => {
    for (const speed of [0, 0.5, -1, 0.75]) {
      const at = all(speed).map((p) => p.at);
      expect(Math.min(...at), `at ${speed}`).toBe(-1);
      expect(Math.max(...at), `at ${speed}`).toBeLessThan(0.15);
    }
    for (const speed of [2, 1.5, 3]) {
      const at = all(speed).map((p) => p.at);
      expect(Math.max(...at), `at ${speed}`).toBe(1);
      expect(Math.min(...at.slice(300)), `at ${speed}`).toBeGreaterThan(-0.15);
    }
  });

  it('goes along by as much as the one has over the other, and by no more at once than a fifth of a beat of it', () => {
    const over = (da: number, db: number) => {
      const mouse = found();
      mouse.at = 0.1;
      run(mouse, 1, da, db);
      return mouse.at - 0.1;
    };
    expect(over(0.01, 0)).toBeCloseTo(-0.01 * SLIPS, 9);
    expect(over(0, 0.01)).toBeCloseTo(0.01 * SLIPS, 9);
    expect(over(0.03, -0.01)).toBeCloseTo(-0.04 * SLIPS, 9);
    expect(over(0.05, 0.05)).toBeCloseTo(0, 9);
    expect(over(0, 5)).toBeCloseTo(0.2 * SLIPS, 9);
    expect(over(0, -5)).toBeCloseTo(-0.2 * SLIPS, 9);
    // and nowhere in no time
    const mouse = found();
    mouse.step(cue({ a: 0.1, dt: 0 }));
    expect(mouse.at).toBe(-0.5);
  });

  it('never slides its feet: its strides are what has gone by under it, the cheese and its own way along that', () => {
    for (const speed of [0, 0.5, -1, 1, 2, 3]) {
      let was: { a: number; at: number; ran: number } | null = null;
      for (const now of all(speed, 30)) {
        if (was)
          expect(now.ran - was.ran, `at ${speed}`).toBeCloseTo(
            STRIDES * (now.a - was.a + (now.at - was.at) / CARRIED),
            9,
          );
        was = now;
      }
    }
    // so many to a turn once it is right; and one whose works stand still is dragged along by the other wheel, and still runs
    const steady = all(1, 40).slice(600),
      last = steady[steady.length - 1];
    expect((last.ran - steady[0].ran) / (last.a - steady[0].a)).toBeCloseTo(5, 6);
    const still = found();
    run(still, 10, 0.01, 0);
    expect(still.ran).toBeCloseTo(0.1 * STRIDES * (1 - SLIPS / CARRIED), 9);
    expect(SLIPS).toBeLessThan(CARRIED);
  });

  it('is driven by as many pegs as take it just as far as it is said to go', () => {
    // it is between the cheese and the hoop that turns its works the other way, and where it is still the two go evenly by:
    // so its feet are geared to what the hoop's pegs do as the cheese is to the hoop, and what is between goes by the rest
    const cheese = TURN * ROLLS,
      hoop = TURN * GOES;
    expect(LEAN * CARRIED).toBeCloseTo(cheese, 9);
    expect(LEAN * SLIPS).toBeCloseTo((cheese * hoop) / (cheese + hoop), 9);
  });

  it('comes against what stops it, is held there a while, and goes heels over head back to the top', () => {
    // long enough at the side to be seen in trouble there, and not so long in the air that it is what it does
    expect([CLINGS, TUMBLES]).toEqual([1, 0.9]);
    for (const [speed, end] of [
      [0, -1],
      [2, 1],
    ]) {
      let bumped = -1,
        falls = 0;
      let was = { fell: Infinity, at: 0 };
      for (const [i, now] of all(speed, 40).entries()) {
        if (now.jolted) {
          // told of as it gets there, and not again until it has been to the top
          expect(now.at).toBe(end);
          expect(bumped).toBe(-1);
          bumped = i;
        }
        if (now.fell < was.fell) {
          expect(now.fell).toBe(0);
          expect(now.end).toBe(end);
          expect(was.at).toBe(end);
          // the step it got there in counts
          const held = (i - bumped + 1) * STEP;
          expect(held).toBeGreaterThan(CLINGS - 1e-9);
          expect(held).toBeLessThan(CLINGS + 1.5 * STEP);
          bumped = -1;
          falls++;
        } else if (now.fell < TUMBLES) {
          // up from the side and over, with neither wheel to help it or stop it
          const t = now.fell / TUMBLES;
          expect(now.at).toBeCloseTo(end * (1 - t * t * (3 - 2 * t)), 9);
        } else if (was.fell < TUMBLES) expect(Math.abs(now.at)).toBeLessThan(0.02);
        was = now;
      }
      expect(falls).toBeGreaterThan(3);
    }
  });

  it('tells how long it is since it was thrown, and is never thrown where it is right', () => {
    let since = Infinity;
    played('mouse', 0, 30, ({ act }) => {
      const { fell } = act as Mouse;
      since = fell === 0 ? 0 : since + STEP;
      expect(fell).toBeCloseTo(since, 6);
    });
    expect(since).toBeLessThan(10);
    expect(all(1, 60).every(({ fell }) => fell === Infinity)).toBe(true);
  });

  it('has its knock told once, until it has been well away from what stopped it', () => {
    const mouse = found();
    mouse.at = -0.99;
    const from = run(mouse, 1, 0.1, 0);
    expect(mouse.jolted).toBe(true);
    mouse.jolted = false;
    // off it by a little and against it again
    run(mouse, 1, 0, 0.1, {}, from);
    expect(mouse.at).toBeCloseTo(-1 + 0.1 * SLIPS, 9);
    run(mouse, 1, 0.1, 0, {}, from);
    expect(mouse.at).toBe(-1);
    expect(mouse.jolted).toBe(false);
    // and by as much as takes it a fifth of the way
    run(mouse, 2, 0, 0.1, {}, from);
    run(mouse, 2, 0.1, 0, {}, from);
    expect(mouse.jolted).toBe(true);
  });

  it('is held afresh each time it is stopped', () => {
    const mouse = found();
    mouse.at = -0.99;
    const steps = Math.round(CLINGS / STEP) - 3,
      from = run(mouse, steps, 0.01, 0);
    expect(mouse.fell).toBe(Infinity);
    run(mouse, 1, 0, 0.1, {}, from);
    run(mouse, steps, 0.1, 0, {}, from);
    expect(mouse.fell).toBe(Infinity);
    run(mouse, 5, 0.1, 0, {}, from);
    expect(mouse.fell).toBeLessThan(0.1);
  });

  it('stays where it was stopped with less motion asked for, and is not thrown about', () => {
    const at = level('mouse', 1, 1),
      stage = new Stage(at.rig as StagePlan, at);
    const seen: number[] = [];
    let jolts = 0;
    for (let i = 0; i < 3000; i++) {
      stage.step(told({ gone: SPRING / 60, speed: 0.5, calm: true }));
      const { at: along, fell } = stage.act as Mouse;
      expect(fell).toBe(Infinity);
      jolts += stage.jolted ? 1 : 0;
      seen.push(along);
    }
    expect(jolts).toBe(1);
    expect(seen.slice(1200).every((v) => v === -1)).toBe(true);
    // and comes up from there as soon as it is right
    for (let i = 0; i < 300; i++) stage.step(told({ gone: SPRING / 60, speed: 1, right: true, calm: true }));
    expect(Math.abs((stage.act as Mouse).at)).toBeLessThan(0.01);
  });

  it('says how far through its turn each of the two shafts is, and is heard once for each turn while it is lit', () => {
    const mouse = found();
    mouse.step(cue({ a: 2.25, b: -0.25 }));
    expect([mouse.red, mouse.blue]).toEqual([0.25, 0.75]);
    expect(mouse.rang).toBe(false);
    for (const whole of [true, false])
      for (const heard of [true, false]) {
        mouse.step(cue({ a: 2.25, b: -0.25, whole, heard }));
        expect(mouse.rang).toBe(whole && heard);
      }
  });

  it('is amiss where it is off the cheese, or nowhere, and nowhere else', () => {
    const mouse = found();
    for (const at of [-1, -0.3, 0, 1]) expect(Object.assign(mouse, { at }).amiss()).toEqual([]);
    for (const at of [-1.01, 1.01, NaN])
      expect(Object.assign(mouse, { at }).amiss()).toEqual([`the mouse is ${at} of the way along the cheese`]);
  });
});
