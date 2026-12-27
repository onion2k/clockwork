/** How the light round what is right comes and stays: when, how bright, and round which. */
import { describe, expect, it } from 'vitest';
import { GOLD_AFTER } from '../src/gold';
import { COMES_OVER, Gilding, GLOWS_FOR, SETTLES_OVER, STEADY } from '../src/gilding';
import type { Piece } from '../src/train';
import { chain, on } from './helpers';

const DT = 1 / 60;
const LOW = on(2, 0, 1),
  HIGH = on(2, 1, 3),
  CHAIN = chain(1, 4, 1);
const begun = (gold: readonly Piece[] = []) => {
  const gilding = new Gilding();
  gilding.opened(gold);
  const go = (seconds: number, of: readonly Piece[], calm = false) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) gilding.step(DT, of, calm);
  };
  return { gilding, go };
};

describe('the light round a piece that is right', () => {
  it('waits, comes, is bright for a moment and then is steady', () => {
    const { gilding, go } = begun();
    go(GOLD_AFTER - DT, [LOW]);
    expect(gilding.of(LOW)).toBe(0);
    go(COMES_OVER / 2 + DT, [LOW]);
    expect(gilding.of(LOW)).toBeGreaterThan(0.2);
    expect(gilding.of(LOW)).toBeLessThan(0.8);
    go(COMES_OVER / 2, [LOW]);
    expect(gilding.of(LOW)).toBeCloseTo(1);
    go(GLOWS_FOR - 2 * DT, [LOW]);
    expect(gilding.of(LOW)).toBeCloseTo(1);
    go(SETTLES_OVER / 2, [LOW]);
    expect(gilding.of(LOW)).toBeLessThan(0.95);
    expect(gilding.of(LOW)).toBeGreaterThan(STEADY + 0.05);
    go(SETTLES_OVER, [LOW]);
    expect(gilding.of(LOW)).toBeCloseTo(STEADY);
    go(60, [LOW]);
    expect(gilding.of(LOW)).toBeCloseTo(STEADY);
  });

  it('is of its own tier, and a chain’s of the chain', () => {
    const { gilding, go } = begun();
    go(9, [LOW]);
    expect([gilding.of(HIGH), gilding.of(CHAIN)]).toEqual([0, 0]);
    go(9, [HIGH, CHAIN]);
    expect(gilding.of(LOW)).toBe(0);
    expect(gilding.of(HIGH)).toBeCloseTo(STEADY);
    expect(gilding.of(CHAIN)).toBeCloseTo(STEADY);
  });

  it('is each hole’s own, on either tier', () => {
    const places = [1, 2, 3, 4, 5, 6, 7, 8].flatMap((hole) => [on(hole, 0, 1), on(hole, 1, 1)]);
    for (const piece of [...places, CHAIN]) {
      const { gilding, go } = begun();
      go(9, [piece]);
      expect([...places, CHAIN].filter((other) => gilding.of(other) > 0)).toEqual([piece]);
    }
  });

  it('is out as soon as the piece is off, and begins again with it put back', () => {
    const { gilding, go } = begun();
    go(9, [LOW]);
    go(DT, []);
    expect(gilding.of(LOW)).toBe(0);
    go(GOLD_AFTER - DT, [LOW]);
    expect(gilding.of(LOW)).toBe(0);
    go(COMES_OVER + 2 * DT, [LOW]);
    expect(gilding.of(LOW)).toBeCloseTo(1);
  });

  it('comes to one while another that was there before it is steady', () => {
    const { gilding, go } = begun();
    go(9, [LOW]);
    go(GOLD_AFTER + COMES_OVER + DT, [LOW, HIGH]);
    expect(gilding.of(LOW)).toBeCloseTo(STEADY);
    expect(gilding.of(HIGH)).toBeCloseTo(1);
  });

  it('is there from the first on a plate that is opened with it, and none of the last level’s is', () => {
    const { gilding, go } = begun([LOW]);
    go(DT, [LOW]);
    expect(gilding.of(LOW)).toBeCloseTo(STEADY);
    go(9, [LOW, HIGH]);
    gilding.opened([]);
    expect([gilding.of(LOW), gilding.of(HIGH)]).toEqual([0, 0]);
    go(DT, [LOW]);
    expect(gilding.of(LOW)).toBe(0);
  });

  it('is there at once, and steady, for one who has asked for less motion', () => {
    const { gilding, go } = begun();
    go(DT, [LOW], true);
    expect(gilding.of(LOW)).toBeCloseTo(STEADY);
  });
});
