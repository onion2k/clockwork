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
  JOINED_FOR,
  lightOf,
  tailOf,
  thickOf,
} from '../src/clue';
import { fraction, type Fraction } from '../src/level';
import type { Wants } from '../src/train';

const DT = 1 / 60;
/** Those of a level just opened, and a way to go on so many seconds with its wheels right or not. */
function opened(dials: number[] = [1]) {
  const clues = new Clues();
  clues.opened(dials);
  const go = (seconds: number, ...right: boolean[]) => ask(seconds, NOTHING, ...right);
  /** The same with something asked of the wheels that are joined to them. */
  const ask = (seconds: number, wants: Wants, ...right: boolean[]) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) clues.step(DT, right, wants);
  };
  return { clues, go, ask };
}
const NOTHING: Wants = { speeds: [null, null, null, null], of: [-1, -1, -1, -1], never: false };
/** The first dial, in hole 1, asks this of the wheels in holes 2 and 3. */
const asks = (two: Fraction | null, three: Fraction | null = null): Wants => ({
  speeds: [null, fraction(1, 1), two, three],
  of: [-1, 0, two ? 0 : -1, three ? 0 : -1],
  never: false,
});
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
  it('are bright again where the spring’s wheel changes over, which asks something else of the same wheels', () => {
    const { clues, ask } = opened(),
      wants = asks(fraction(-1, 2));
    ask(BRIGHT_FOR + DIMS_OVER + 1, wants, false);
    expect([clues.each[0], clues.spring, clues.joined[2]].map((b) => b.toFixed(3))).toEqual(
      Array(3).fill(FAINT.toFixed(3)),
    );
    clues.wants([{ want: fraction(-1, 2) }]);
    expect(clues.goals[0]).toBe(-0.5);
    clues.turned([{ want: fraction(1, 3) }]);
    expect(clues.goals[0]).toBeCloseTo(1 / 3);
    // the one that was right one way goes the wrong way now, and comes up from nothing
    ask(CHANGES_OVER + DT, asks(fraction(1, 2)), false);
    expect([clues.each[0], clues.spring, clues.joined[2]]).toEqual([1, 1, 1]);
    ask(BRIGHT_FOR + DIMS_OVER, asks(fraction(1, 2)), false);
    expect(clues.each[0]).toBeCloseTo(FAINT);
  });

  it('begin again when another level is opened', () => {
    const { clues, go } = opened();
    go(10, false, false);
    clues.opened([1, 2]);
    expect(clues.each).toEqual([0, 0, 0]);
    expect(clues.spring).toBe(0);
    go(1, false);
    expect(clues.each).toEqual([1, 0, 0]);
  });
});

describe('the arrows of the wheels that are joined to one', () => {
  const back = fraction(-1, 2);

  it('are bright for a moment as a wheel is joined, and then as faint as the rest', () => {
    const { clues, go, ask } = opened();
    go(10, false);
    expect(clues.joined.every((light) => light === 0)).toBe(true);
    ask(CHANGES_OVER, asks(back), false);
    expect(clues.joined[2]).toBeCloseTo(1);
    expect([clues.asked[2], clues.by[2]]).toEqual([-0.5, 0]);
    ask(JOINED_FOR - CHANGES_OVER - 2 * DT, asks(back), false);
    expect(clues.joined[2]).toBeCloseTo(1);
    ask(DIMS_OVER + 3 * DT, asks(back), false);
    expect(clues.joined[2]).toBeCloseTo(FAINT);
    // what was there already is not made bright again by another that is joined on beyond it
    ask(CHANGES_OVER, asks(back, fraction(1, 4)), false);
    expect(clues.joined[2]).toBeCloseTo(FAINT);
    expect(clues.joined[3]).toBeCloseTo(1);
  });

  it('are as bright as the rest for as long, where they are there when the level opens', () => {
    const { clues, ask } = opened();
    ask(BRIGHT_FOR, asks(back), false);
    expect([clues.each[0], clues.joined[2]]).toEqual([1, 1]);
    ask(DIMS_OVER + DT, asks(back), false);
    expect(clues.joined[2]).toBeCloseTo(FAINT);
  });

  it('are not said twice of the wheel of a dial, which has its own', () => {
    const { clues, ask } = opened([1]);
    ask(1, asks(back), false);
    expect(clues.joined[1]).toBe(0);
    expect(clues.each[0]).toBe(1);
  });

  it('go out once nothing is asked, saying to the last what they said', () => {
    const { clues, ask, go } = opened();
    ask(10, asks(back), false);
    go((CHANGES_OVER * FAINT) / 2, true);
    expect(clues.joined[2]).toBeGreaterThan(0);
    expect(clues.joined[2]).toBeLessThan(FAINT * 0.7);
    expect([clues.asked[2], clues.by[2]]).toEqual([-0.5, 0]);
    go(CHANGES_OVER, true);
    expect([clues.joined[2], clues.asked[2]]).toEqual([0, 0]);
    // and one joined again after that is as good as new
    ask(CHANGES_OVER, asks(back), false);
    expect(clues.joined[2]).toBeCloseTo(1);
  });

  it('are bright again where something else is asked of the same wheel', () => {
    const { clues, ask } = opened();
    ask(10, asks(back), false);
    ask(CHANGES_OVER, asks(fraction(2, 1)), false);
    expect(clues.joined[2]).toBeCloseTo(1);
    expect(clues.asked[2]).toBe(2);
  });

  it('say how often the wheel is to tick, and are bright again where it is that that is asked otherwise', () => {
    const { clues, ask } = opened();
    const ticks = (n: number) => asks({ ...back, beat: fraction(n, 1) } as Fraction);
    ask(10, asks(back), false);
    expect([clues.beats[2], clues.joined[2]]).toEqual([undefined, FAINT]);
    ask(CHANGES_OVER, ticks(1), false);
    expect([clues.beats[2], clues.asked[2]]).toEqual([fraction(1, 1), -0.5]);
    expect(clues.joined[2]).toBeCloseTo(1);
    // the same beat told again is nothing new, and another is
    ask(10, ticks(1), false);
    expect(clues.joined[2]).toBeCloseTo(FAINT);
    ask(CHANGES_OVER, ticks(1), false);
    expect(clues.joined[2]).toBeCloseTo(FAINT);
    ask(CHANGES_OVER, ticks(2), false);
    expect(clues.joined[2]).toBeCloseTo(1);
    ask(10, ticks(2), false);
    ask(CHANGES_OVER, asks(back), false);
    expect([clues.beats[2], clues.joined[2]]).toEqual([undefined, 1]);
  });

  it('are gone with the level they were on', () => {
    const { clues, ask } = opened();
    ask(1, asks(back, back), false);
    clues.opened([1]);
    expect([...clues.joined, ...clues.asked].every((n) => n === 0)).toBe(true);
  });
});

describe('a garden that has nothing but its stones to say how to rake it', () => {
  const back = fraction(-1, 2);

  it('lights no arrow: not the last wheel’s, the spring’s, nor that of any wheel joined to them', () => {
    const { clues, ask } = opened();
    clues.opened([1], 'stones');
    for (const seconds of [DT, CHANGES_OVER, BRIGHT_FOR, 10]) {
      ask(seconds, asks(back, back), false);
      expect([...clues.each, clues.spring, ...clues.joined, ...clues.asked].every((n) => n === 0)).toBe(true);
    }
  });

  it('is so only of that level: the next is told as any is, and one with arrows and no pattern is too', () => {
    const { clues, ask } = opened();
    clues.opened([1], 'stones');
    ask(1, asks(back), false);
    for (const guide of ['arrows', 'pressed', undefined] as const) {
      clues.opened([1], guide);
      ask(1, asks(back), false);
      expect([clues.each[0], clues.spring], `${guide}`).toEqual([1, 1]);
      expect(clues.joined[2], `${guide}`).toBeGreaterThan(0.9);
    }
  });

  it('puts out at once what was lit on the level before', () => {
    const { clues, ask } = opened();
    ask(1, asks(back), false);
    clues.opened([1], 'stones');
    expect([...clues.each, clues.spring, ...clues.joined].every((n) => n === 0)).toBe(true);
  });
});
