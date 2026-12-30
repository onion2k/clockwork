/** The toys as they are made: each in its own well, all of it, whatever its dials do, and nothing made while it goes. */
import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/levels';
import { stand } from '../src/stand';
import { Toys } from '../src/toys';
import { FRAME } from '../src/well';
import { LONG } from './helpers';
import { toysFewEnough, toysInTheirWells, toysLampsSeen, toysLined } from './held';

const TOYED = LEVELS.filter((level) => level.toy);
describe('a toy as it is made', LONG, () => {
  it('has the cut edge of the plate lined all the way round and as deep as it goes, for the eye may be turned to it', () =>
    toysLined(TOYED));

  it('has no lamp that the cut edge of the plate is before, from where the plate is looked at', () =>
    toysLampsSeen(TOYED));

  it('is all in its own well, under the plate’s face and over the floor, wherever its dials have taken it', () =>
    toysInTheirWells(TOYED));

  it('is few enough triangles, and few enough things to draw, and none of its pools is asked for more than it holds', () =>
    toysFewEnough(TOYED));

  it('has a window that is the room it was given but for its frame, and is lit by the box of that', () => {
    const toys = new Toys();
    for (const level of TOYED) {
      const at = stand(level)!,
        { openings } = toys.still(level, at);
      expect(openings).toHaveLength(1);
      for (const [x, y] of openings[0]) {
        const out = Math.hypot(x - at.x, y - at.y);
        expect(out).toBeLessThan(at.r);
        expect(out).toBeGreaterThan(at.r - FRAME);
      }
      const { x, y, w, h } = toys.well!;
      expect([x, y]).toEqual([at.x, at.y]);
      expect(w).toBeCloseTo(2 * (at.r - FRAME), 9);
      expect(h).toBe(w);
    }
    expect(toys.still({ ...TOYED[0], toy: null }, null)).toEqual({ pools: [], openings: [] });
    expect(toys.well).toBe(null);
  });
});
