/** The toys as they are made: each in its own well, all of it, whatever its dials do, and nothing made while it goes. */
import { describe, expect, it } from 'vitest';
import type { Level } from '../src/level';
import { PAINT } from '../src/craft';
import { LEVELS } from '../src/levels';
import type { Pool } from '../src/pool';
import { stand, type Stand } from '../src/stand';
import { Toy } from '../src/toy';
import { Toys } from '../src/toys';
import { TILT } from '../src/view';
import { FRAME, HIGH, PLATE_THICK, TOY_ASLANT, toyScale, WIDE } from '../src/well';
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
/** Goes over every point of everything that is drawn, by the toy's own measure. Where it stands is told and not asked, since that is long to work out. */
function points(
  { x, y, r }: Stand,
  pools: readonly Pool[],
  each: (r: number, z: number, pool: Pool, x: number, y: number) => void,
) {
  const k = toyScale(r);
  for (const pool of pools) {
    const p = pool.mesh.positions;
    for (let n = 0; n < pool.count; n++) {
      const m = pool.matrices.subarray(n * 16, n * 16 + 16);
      const at = (i: number, a: number) => m[a] * p[i] + m[4 + a] * p[i + 1] + m[8 + a] * p[i + 2] + m[12 + a];
      for (let i = 0; i < p.length; i += 3) {
        const [u, v] = [(at(i, 0) - x) / k, (at(i, 1) - y) / k];
        each(Math.hypot(u, v - TOY_ASLANT), at(i, 2) / k + WIDE, pool, u, v);
      }
    }
  }
}

describe('a toy as it is made', LONG, () => {
  it('has the cut edge of the plate lined all the way round and as deep as it goes, for the eye may be turned to it', () => {
    for (const level of TOYED) {
      const place = stand(level)!,
        { pools } = new Toys().still(level, place),
        { x, y, r } = place,
        { mesh, matrices } = pools[0],
        round = new Set<number>();
      for (let i = 0; i < mesh.positions.length; i += 3) {
        const at = (a: number) =>
          [0, 1, 2].reduce((all, n) => all + matrices[n * 4 + a] * mesh.positions[i + n], matrices[12 + a]);
        // the opening goes a quarter past the window, and what lines it is between the two
        const out = Math.hypot(at(0) - x, at(1) - y) - (r - FRAME);
        if (at(2) <= -PLATE_THICK && out > 0 && out < 0.25)
          round.add(Math.round((Math.atan2(at(1) - y, at(0) - x) / Math.PI) * 18));
      }
      expect(round.size, level.id).toBeGreaterThanOrEqual(36);
    }
  });

  it('has no lamp that the cut edge of the plate is before, from where the plate is looked at', () => {
    const toys = new Toys(),
      cut: string[] = [];
    for (const level of TOYED) {
      const at = stand(level)!;
      toys.still(level, at);
      const k = toyScale(at.r),
        lamps = toys.pools.filter((pool) => pool.finish === PAINT.lamp);
      let most = 0;
      for (let i = 0; i < 24; i++) {
        for (const pool of toys.pools) pool.count = 0;
        toys.write(toyOf(level, i * 0.37 - 2, true));
        // where each is seen as the eye goes by the foot of that edge, which is up the plate from here for what is deeper
        points(at, lamps, (_r, z, _a, x, y) => {
          const under = WIDE - z - PLATE_THICK / k;
          if (under > 0) most = Math.max(most, Math.hypot(x, y - under * Math.tan(TILT)) - WIDE);
        });
      }
      if (most > 0.1) cut.push(`${level.id}: ${most.toFixed(2)} of a lamp`);
    }
    expect(cut).toEqual([]);
  });

  it('is all in its own well, under the plate’s face and over the floor, wherever its dials have taken it', () => {
    const toys = new Toys();
    for (const level of TOYED) {
      const at = stand(level)!,
        { pools } = toys.still(level, at),
        // the shafts on the plate, and the light down them, are the plate's
        [threads, ...moving] = toys.pools,
        shafts = pools.length - (at.shafts.some((way) => way.length > 2) ? 2 : 1);
      let far = 0,
        high = 0,
        low = 0;
      const measure = (r: number, z: number) => {
        far = Math.max(far, r);
        high = Math.max(high, z);
        low = Math.min(low, z);
      };
      points(at, pools.slice(ROUND_IT, shafts), measure);
      for (let i = 0; i < 24; i++) {
        for (const pool of toys.pools) pool.count = 0;
        toys.write(toyOf(level, i * 0.37 - 2, i % 2 === 0));
        expect(threads.count > 0, level.id).toBe(i % 2 === 0);
        points(at, moving, measure);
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
