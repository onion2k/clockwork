/** What hangs in the air: always the same at the same moment, and never more than there is room for. */
import { describe, expect, it } from 'vitest';
import { air, FLOATS, MOST } from '../src/steam';
import { Works } from '../src/works';
import { PLATE, TIER_Z } from '../src/view';

const at = (vented: number, time = 3): Works => Object.assign(new Works(), { vented, time });
const seen = (works: Works) => {
  const out = new Float32Array(MOST * FLOATS).fill(-1);
  const n = air(out, works);
  return Array.from({ length: n }, (_, i) => {
    const [x, y, z, size, r, g, b, alpha] = out.subarray(i * FLOATS, (i + 1) * FLOATS);
    return { x, y, z, size, r, g, b, alpha };
  });
};
/** The steam alone, which is cooler and larger than the dust. */
const steam = (works: Works) => seen(works).filter((p) => p.r < 0.5);
const dust = (works: Works) => seen(works).filter((p) => p.r > 0.5);
const mean = (of: number[]) => of.reduce((a, b) => a + b, 0) / of.length;

describe('what hangs in the air', () => {
  it('is dust alone until steam is let out, and again once it has gone', () => {
    const still = seen(at(Infinity));
    expect(still.length).toBeGreaterThan(10);
    expect(steam(at(Infinity))).toEqual([]);
    expect(steam(at(0))).toEqual([]);
    expect(steam(at(0.3)).length).toBeGreaterThan(8);
    expect(steam(at(1)).length).toBeGreaterThan(steam(at(0.3)).length);
    expect(steam(at(3))).toEqual([]);
    expect(seen(at(3))).toEqual(still);
  });

  it('never wants more room than there is, and is all of it numbers that can be drawn', () => {
    for (let t = 0; t < 3; t += 1 / 60) {
      const all = seen(at(t, t * 40));
      expect(all.length).toBeLessThanOrEqual(MOST);
      for (const p of all) {
        expect(Object.values(p).every(Number.isFinite)).toBe(true);
        expect(p.alpha).toBeGreaterThanOrEqual(0);
        expect(p.alpha).toBeLessThan(0.4);
        expect(p.size).toBeGreaterThan(0);
      }
    }
  });

  it('comes out of the pipes and goes away from the plate, spreading and thinning as it goes', () => {
    const early = steam(at(0.1)),
      late = steam(at(1.6));
    for (const p of early) expect(Math.abs(p.x - PLATE.x) > 46 || p.y > PLATE.y + PLATE.h / 2).toBe(true);
    expect(mean(late.map((p) => p.size))).toBeGreaterThan(2 * mean(early.map((p) => p.size)));
    expect(mean(late.map((p) => p.alpha))).toBeLessThan(0.3 * mean(early.map((p) => p.alpha)));
    expect(mean(late.map((p) => p.y))).toBeGreaterThan(mean(early.map((p) => p.y)));
    // as much to one side as the other, and out toward the eye from where the pipes lie
    expect(Math.abs(mean(late.map((p) => p.x)))).toBeLessThan(6);
    expect(mean(late.map((p) => p.z))).toBeGreaterThan(mean(early.map((p) => p.z)) + 2);
    for (const p of [...early, ...late]) expect(p.z).toBeLessThan(TIER_Z[0]);
  });

  it('goes on the way it set off, slower and slower, and spreads to both sides of it', () => {
    // the first puff out of each of the four jets, which is the largest there is of each
    const firsts = (vented: number) => {
      const all = steam(at(vented)),
        each = all.length / 4;
      return [0, 1, 2, 3].map((jet) => all[jet * each]);
    };
    const [a, b, c] = [firsts(0.04), firsts(0.34), firsts(0.64)];
    for (let jet = 0; jet < 4; jet++) {
      const way = jet % 2 ? 1 : -1,
        [one, two, three] = [a, b, c].map((of) => of[jet]);
      expect(way * (two.x - one.x)).toBeGreaterThan(2);
      expect(way * (three.x - two.x)).toBeGreaterThan(0.5);
      expect(way * (three.x - two.x)).toBeLessThan(way * (two.x - one.x));
      expect(three.y).toBeGreaterThan(two.y);
      expect(two.y).toBeGreaterThan(one.y);
      expect(three.size).toBeGreaterThan(two.size);
    }
    // a cloud and not a line: what came out of one jet is wide across
    const all = steam(at(1)),
      cloud = all.slice(0, all.length / 4);
    const from = Math.max(...cloud.map((p) => p.x)) - Math.min(...cloud.map((p) => p.x));
    expect(from).toBeGreaterThan(4);
    expect(from).toBeLessThan(20);
  });

  it('has its motes over the wheels and under the eye, each its own size, coming and going in the light', () => {
    const some = [0, 1, 2, 3, 5, 8, 13].flatMap((time) => dust(at(Infinity, time)));
    for (const { z, size, alpha, r, g, b } of some) {
      expect(z >= 20 && z <= 42).toBe(true);
      expect(size >= 0.32 && size <= 0.72).toBe(true);
      expect(alpha).toBeLessThanOrEqual(0.16);
      expect([r, g, b].map((c) => c.toFixed(2))).toEqual(['0.60', '0.46', '0.30']);
    }
    const spread = (of: number[]) => Math.max(...of) - Math.min(...of);
    expect(spread(some.map((p) => p.z))).toBeGreaterThan(15);
    expect(spread(some.map((p) => p.size))).toBeGreaterThan(0.25);
    expect(mean(some.map((p) => p.alpha))).toBeGreaterThan(0.05);
    expect(mean(some.map((p) => p.alpha))).toBeLessThan(0.11);
    const now = dust(at(Infinity, 0));
    expect(spread(now.map((p) => p.x))).toBeGreaterThan(80);
    expect(spread(now.map((p) => p.y))).toBeGreaterThan(100);
    expect(spread(now.map((p) => p.alpha))).toBeGreaterThan(0.1);
  });

  it('has its dust drift slowly, and stay where the plate and the tray are', () => {
    const [one, other] = [seen(at(Infinity, 10)), seen(at(Infinity, 11))];
    one.forEach((p, i) => {
      const far = Math.hypot(p.x - other[i].x, p.y - other[i].y);
      expect(far).toBeGreaterThan(0);
      expect(far).toBeLessThan(2.5);
      expect(Math.abs(p.x)).toBeLessThan(62);
      expect(p.y > -70 && p.y < 90).toBe(true);
    });
  });

  it('is nothing at all where less motion is asked for', () => {
    expect(seen(Object.assign(at(0.5), { calm: true }))).toEqual([]);
  });
});
