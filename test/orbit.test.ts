/** The scene turned about by a finger, a little way and no further, and back when it is let go. */
import { describe, expect, it } from 'vitest';
import { BACK_IN, Orbit, SIDE, UP } from '../src/orbit';

const DT = 1 / 60;
const go = (orbit: Orbit, seconds: number, turn: { x: number; y: number } | null) => {
  for (let i = 0; i < Math.round(seconds / DT); i++) orbit.step(DT, turn);
};

describe('the scene turned by a finger', () => {
  it('stands as it was laid out until one does', () => {
    const orbit = new Orbit();
    expect(orbit.still).toBe(true);
    go(orbit, 1, null);
    expect([orbit.side, orbit.up, orbit.still]).toEqual([0, 0, true]);
  });

  it('goes as the finger does, as if that had hold of what faces it', () => {
    const orbit = new Orbit();
    orbit.step(DT, { x: 0.2, y: 0 });
    // what is under it goes right, which is the eye gone round to the left
    expect(orbit.side).toBeLessThan(0);
    expect(orbit.up).toBeCloseTo(0, 12);
    orbit.step(DT, { x: 0, y: 0.2 });
    expect(orbit.side).toBeCloseTo(0, 12);
    // and down, which is the eye gone up over it
    expect(orbit.up).toBeLessThan(0);
    expect(orbit.still).toBe(false);
  });

  it('goes hardly less far than the finger to begin with, whichever way that goes', () => {
    // a hundredth of the screen is a hundredth of 42 degrees, near enough
    const a = (0.42 * Math.PI) / 180;
    for (const [x, y] of [
      [0.01, 0],
      [0, 0.01],
      [-0.01, 0.01],
    ]) {
      const orbit = new Orbit();
      orbit.step(DT, { x, y });
      expect(orbit.side).toBeCloseTo((-x / 0.01) * a, 5);
      expect(orbit.up).toBeCloseTo((-y / 0.01) * a, 5);
    }
  });

  it('goes the same way from where it was, however many frames it is over', () => {
    const once = new Orbit(),
      slowly = new Orbit();
    once.step(DT, { x: 0, y: 0 });
    once.step(DT, { x: 0.3, y: -0.2 });
    for (let i = 0; i <= 30; i++) slowly.step(DT, { x: (0.3 * i) / 30, y: (-0.2 * i) / 30 });
    expect(slowly.side).toBeCloseTo(once.side, 12);
    expect(slowly.up).toBeCloseTo(once.up, 12);
  });

  it('is harder to turn the further it has gone, and never goes past its limits', () => {
    const orbit = new Orbit();
    orbit.step(DT, { x: 0, y: 0 });
    let was = 0,
      step = Infinity;
    for (let x = 0.1; x < 3; x += 0.1) {
      orbit.step(DT, { x: -x, y: -x });
      expect(orbit.side - was).toBeGreaterThan(0);
      expect(orbit.side - was).toBeLessThan(step);
      step = orbit.side - was;
      was = orbit.side;
    }
    expect(orbit.side).toBeGreaterThan(SIDE * 0.95);
    expect(orbit.side).toBeLessThan(SIDE);
    expect(orbit.up).toBeGreaterThan(UP * 0.95);
    expect(orbit.up).toBeLessThan(UP);
    // the whole of a narrow screen is enough to see most of it
    const across = new Orbit();
    across.step(DT, { x: 0, y: 0 });
    across.step(DT, { x: -0.8, y: 0 });
    expect(across.side).toBeGreaterThan(SIDE * 0.75);
  });

  it('swings back when it is let go, without a jolt and without going past', () => {
    const orbit = new Orbit();
    orbit.step(DT, { x: 0, y: 0 });
    orbit.step(DT, { x: -1, y: 1 });
    const from = orbit.side;
    orbit.step(DT, null);
    // it sets off gently
    expect(from - orbit.side).toBeLessThan(from * 0.02);
    let was = orbit.side;
    for (let t = 0; t < BACK_IN; t += DT) {
      orbit.step(DT, null);
      expect(orbit.side).toBeLessThanOrEqual(was);
      expect(orbit.side).toBeGreaterThanOrEqual(0);
      expect(orbit.up).toBeLessThanOrEqual(0);
      was = orbit.side;
    }
    expect([orbit.side, orbit.up, orbit.still]).toEqual([0, 0, true]);
  });

  it('swings back up and down just as it does from side to side', () => {
    const over = new Orbit(),
      up = new Orbit();
    over.put(0.2, 0);
    up.put(0, 0.2);
    for (let t = 0; t < BACK_IN + 0.1; t += DT) {
      expect(up.still).toBe(over.still);
      expect(up.still).toBe(up.up === 0);
      over.step(DT, null);
      up.step(DT, null);
      expect(up.up).toBeCloseTo(over.side, 12);
      expect([over.up, up.side]).toEqual([0, 0]);
    }
    expect(up.still).toBe(true);
  });

  it('is back as soon in long frames as in short ones', () => {
    const at = (dt: number) => {
      const orbit = new Orbit();
      orbit.step(dt, { x: 0, y: 0 });
      orbit.step(dt, { x: -1, y: 0 });
      for (let t = 0; t < 0.2 - 1e-9; t += dt) orbit.step(dt, null);
      return orbit.side;
    };
    expect(at(1 / 20)).toBeCloseTo(at(1 / 120), 9);
  });

  it('is taken hold of on its way back, from where it has got to', () => {
    const orbit = new Orbit();
    orbit.step(DT, { x: 0, y: 0 });
    orbit.step(DT, { x: -1, y: -1 });
    go(orbit, 0.12, null);
    const { side, up } = orbit;
    expect(side).toBeGreaterThan(0);
    orbit.step(DT, { x: 0, y: 0 });
    expect(orbit.side).toBeCloseTo(side, 9);
    expect(orbit.up).toBeCloseTo(up, 9);
    orbit.step(DT, { x: -0.1, y: 0 });
    expect(orbit.side).toBeGreaterThan(side);
    // and let go again, it sets off gently from there
    const far = orbit.side;
    orbit.step(DT, null);
    expect(far - orbit.side).toBeLessThan(far * 0.03);
  });

  it('is back at once with less motion asked for, and still goes with the finger', () => {
    const orbit = new Orbit();
    orbit.calm = true;
    orbit.step(DT, { x: 0, y: 0 });
    orbit.step(DT, { x: -1, y: 0 });
    expect(orbit.side).toBeGreaterThan(0);
    orbit.step(DT, null);
    expect([orbit.side, orbit.up, orbit.still]).toEqual([0, 0, true]);
  });

  it('can be put where a picture wants it', () => {
    const orbit = new Orbit();
    orbit.put(0.2, -0.1);
    expect([orbit.side, orbit.up]).toEqual([0.2, -0.1]);
    orbit.put(9, -9);
    expect([orbit.side, orbit.up]).toEqual([SIDE, -UP]);
  });
});
