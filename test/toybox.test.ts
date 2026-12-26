/** The toys as they are made: each in its own well, all of it, whatever its dials do, and nothing made while it goes. */
import { describe, expect, it } from 'vitest';
import type { Level } from '../src/level';
import { LEVELS } from '../src/levels';
import type { Pool } from '../src/pool';
import { stand } from '../src/stand';
import { Toy } from '../src/toy';
import { Toys } from '../src/toys';
import { FRAME, HIGH, TOY_ASLANT, toyScale, WIDE } from '../src/well';
import { LONG } from './helpers';

const TOYED = LEVELS.filter((level) => level.toy);
/** What of a toy is drawn before the toy itself, which stands still: its well and the frame round that. */
const ROUND_IT = 2;
/** How many triangles a toy may take, its well and all, and how many things to draw: as many as a rig. */
const MOST = 32_000,
  THINGS = 46;

/** The level's toy, its dials so far round and its lamps so bright. */
const toyOf = (level: Level, over: number, lit: boolean) => {
  const toy = new Toy();
  toy.opened(level);
  toy.step(
    level.dials.map((_, i) => ({ hand: over * (i ? -1.7 : 1) })),
    lit ? 9 : -1,
  );
  return toy;
};
/** Goes over every point of everything that is drawn, by the toy's own measure. */
function points(level: Level, pools: readonly Pool[], each: (r: number, z: number, pool: Pool) => void) {
  const { x, y, r } = stand(level)!,
    k = toyScale(r);
  for (const pool of pools) {
    const p = pool.mesh.positions;
    for (let n = 0; n < pool.count; n++) {
      const m = pool.matrices.subarray(n * 16, n * 16 + 16);
      const at = (i: number, a: number) => m[a] * p[i] + m[4 + a] * p[i + 1] + m[8 + a] * p[i + 2] + m[12 + a];
      for (let i = 0; i < p.length; i += 3)
        each(Math.hypot((at(i, 0) - x) / k, (at(i, 1) - y) / k - TOY_ASLANT), at(i, 2) / k + WIDE, pool);
    }
  }
}

describe('a toy as it is made', LONG, () => {
  it('is all in its own well, under the plate’s face and over the floor, wherever its dials have taken it', () => {
    const toys = new Toys();
    for (const level of TOYED) {
      const { pools } = toys.still(level, stand(level)),
        // the shafts on the plate, and the light down them, are the plate's
        [threads, ...moving] = toys.pools,
        shafts = pools.length - (stand(level)!.shafts.some((way) => way.length > 2) ? 2 : 1);
      let far = 0,
        high = 0,
        low = 0;
      const measure = (r: number, z: number) => {
        far = Math.max(far, r);
        high = Math.max(high, z);
        low = Math.min(low, z);
      };
      points(level, pools.slice(ROUND_IT, shafts), measure);
      for (let i = 0; i < 24; i++) {
        for (const pool of toys.pools) pool.count = 0;
        toys.write(toyOf(level, i * 0.37 - 2, i % 2 === 0));
        expect(threads.count > 0, level.id).toBe(i % 2 === 0);
        points(level, moving, measure);
      }
      // it goes on a little under the plate past the edge of its window, and under the floor where it is let into that
      expect(far, `${level.id}: how far out`).toBeLessThan(WIDE + 1.2);
      expect(high, `${level.id}: how high`).toBeLessThan(HIGH + 0.3);
      expect(low, `${level.id}: how low`).toBeGreaterThan(-1.2);
      // and there is something of it: it fills its window, and stands up off the floor
      expect(far, `${level.id}: how far out`).toBeGreaterThan(7);
      expect(high, `${level.id}: how high`).toBeGreaterThan(5);
    }
  });

  it('is few enough triangles, and few enough things to draw, and none of its pools is asked for more than it holds', () => {
    const toys = new Toys();
    for (const level of TOYED) {
      const { pools } = toys.still(level, stand(level));
      for (const pool of toys.pools) pool.count = 0;
      toys.write(toyOf(level, 1, true));
      const all = [...pools, ...toys.pools];
      expect(
        all.reduce((n, pool) => n + (pool.count * pool.mesh.indices.length) / 3, 0),
        level.id,
      ).toBeLessThan(MOST);
      expect(all.length, level.id).toBeLessThan(THINGS);
    }
  });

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
