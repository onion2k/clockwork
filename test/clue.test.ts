/** The arrows that say how a wheel should go, before there is anything to turn it. */
import { describe, expect, it } from 'vitest';
import {
  BRIGHT_FOR,
  brightness,
  CHANGES_OVER,
  Clues,
  DIMS_OVER,
  ENDS,
  FAINT,
  lightOf,
  tailOf,
  thickOf,
} from '../src/clue';

const DT = 1 / 60;
/** Those of a level just opened, and a way to go on so many seconds with its wheels right or not. */
function opened() {
  const clues = new Clues();
  clues.opened();
  const go = (seconds: number, ...right: boolean[]) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) clues.step(DT, right);
  };
  return { clues, go };
}
const degrees = (speed: number) => (tailOf(speed) * 180) / Math.PI;

describe('how long a tail is', () => {
  it('is twice as long for a wheel that is twice as fast, whichever way it goes', () => {
    expect(degrees(1)).toBeCloseTo(105);
    expect(degrees(2)).toBeCloseTo(210);
    expect(degrees(0.5)).toBeCloseTo(52.5);
    expect(tailOf(-2)).toBe(tailOf(2));
  });
  it('is never so short that there is none, nor so long that it meets its own point', () => {
    expect(degrees(0.1)).toBeCloseTo(24);
    expect(degrees(0.25)).toBeCloseTo(26.25);
    expect(degrees(3)).toBeCloseTo(315);
    expect(degrees(4)).toBeCloseTo(320);
  });
});

describe('how one is seen that is not there altogether', () => {
  const faintest = lightOf(FAINT, 0);
  it('is dimmer to the light than to the eye, and dimmer along its tail', () => {
    expect(lightOf(1, 0)).toBe(1);
    expect(lightOf(FAINT, 0)).toBeCloseTo(FAINT ** 1.9);
    expect(lightOf(1, 1)).toBeCloseTo(ENDS);
    expect(lightOf(1, 0.5)).toBeCloseTo((1 + ENDS) / 2);
  });
  it('is never darker for going out than when it is faint, or it would be a black line on the plate', () => {
    for (const bright of [0.2, 0.1, 0.01, 0]) expect(lightOf(bright, 0)).toBe(faintest);
  });
  it('grows thin instead, to nothing', () => {
    expect([1, 0.6, FAINT].map(thickOf)).toEqual([1, 1, 1]);
    expect(thickOf(FAINT / 2)).toBeCloseTo(0.5);
    expect(thickOf(0)).toBe(0);
  });
});

describe('the arrows', () => {
  it('are bright as a level opens, then dim, and are faint for as long as nothing is right', () => {
    expect(brightness(0)).toBe(1);
    expect(brightness(BRIGHT_FOR)).toBe(1);
    expect(brightness(BRIGHT_FOR + DIMS_OVER / 2)).toBeCloseTo((1 + FAINT) / 2);
    expect(brightness(BRIGHT_FOR + DIMS_OVER)).toBeCloseTo(FAINT);
    expect(brightness(600)).toBeCloseTo(FAINT);
  });
  it('come up, and are not there all at once', () => {
    const { clues, go } = opened();
    expect([clues.each[0], clues.spring]).toEqual([0, 0]);
    go(CHANGES_OVER / 2, false);
    expect(clues.each[0]).toBeCloseTo(0.5);
    expect(clues.spring).toBeCloseTo(0.5);
    go(CHANGES_OVER, false);
    expect([clues.each[0], clues.spring]).toEqual([1, 1]);
    go(BRIGHT_FOR + DIMS_OVER, false);
    expect(clues.each[0]).toBeCloseTo(FAINT);
    expect(clues.spring).toBeCloseTo(FAINT);
  });
  it('go out once the wheel is right, and come back faint when it is not', () => {
    const { clues, go } = opened();
    go(10, false);
    // a little at a time, as it came
    go((CHANGES_OVER * FAINT) / 2, true);
    expect(clues.each[0]).toBeGreaterThan(FAINT * 0.3);
    expect(clues.each[0]).toBeLessThan(FAINT * 0.7);
    go((CHANGES_OVER * FAINT) / 2 + DT, true);
    expect([clues.each[0], clues.spring]).toEqual([0, 0]);
    go(CHANGES_OVER, false);
    expect(clues.each[0]).toBeCloseTo(FAINT);
  });
  it('are each its own wheel’s, and the spring’s is there while either is', () => {
    const { clues, go } = opened();
    go(10, true, false);
    expect(clues.each[0]).toBe(0);
    expect(clues.each[1]).toBeCloseTo(FAINT);
    expect(clues.spring).toBeCloseTo(FAINT);
    go(1, true, true);
    expect(clues.spring).toBe(0);
  });
  it('are not lit at all on a level that is opened solved', () => {
    const { clues, go } = opened();
    go(1, true);
    expect([clues.each[0], clues.spring]).toEqual([0, 0]);
  });
  it('begin again when another level is opened', () => {
    const { clues, go } = opened();
    go(10, false, false);
    clues.opened();
    expect(clues.each).toEqual([0, 0, 0]);
    expect(clues.spring).toBe(0);
    go(1, false);
    expect(clues.each).toEqual([1, 0, 0]);
  });
});
