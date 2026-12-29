/** The puppet theatre: a curtain that is up for each scene and down between two, and puppets who stay on their own side of the front wall. */
import { describe, expect, it } from 'vitest';
import { WAYS } from '../src/halts';
import { PLAYS } from '../src/level';
import { DEPTH, lifts, raised, TALL } from '../src/machines/theatre';
import { PUT_ON, WIDE, type Place } from '../src/machines/plays';
import { pose } from '../src/matrix';
import { Pool } from '../src/pool';

describe('the curtain', () => {
  it('is all the way up in the middle of a stroke, and down in the middle of the next jump', () => {
    for (const n of [0, 1, 7]) {
      expect(raised(n)).toBeCloseTo(1, 9);
      expect(raised(n + 0.5)).toBeCloseTo(0, 9);
    }
  });

  it('goes up and comes down with the crank, and is no higher at any time than the rod has it', () => {
    let was = raised(-0.5);
    for (let s = -0.49; s <= 0; s += 0.01) {
      expect(raised(s)).toBeGreaterThan(was);
      expect(raised(-s)).toBeCloseTo(raised(s), 9);
      was = raised(s);
    }
    expect(lifts(0) - lifts(0.5)).toBeGreaterThan(12);
  });

  it('is most of the way down before the scenes go on, and is up for as long as one is said to be seen', () => {
    // a jump begins a quarter of the way to the next stroke, and is half over at a half
    expect(raised(0.25)).toBeLessThan(0.3);
    expect(raised(0.35)).toBeLessThan(0.1);
    expect(raised(WAYS.theatre.down)).toBeGreaterThan(0.4);
  });
});

describe.each(PLAYS)('%s', (kind) => {
  const pools: Pool[] = [],
    play = PUT_ON[kind]((mesh, finish, most = 1) => {
      const pool = new Pool(mesh, finish, most);
      pools.push(pool);
      return pool;
    }),
    m = new Float32Array(16);
  /** How far each way anything goes that is in a scene, so far through: to a side of it, up from its floor, and out to the front. */
  const reach = (part: number, q: number, t: number, thrown: number) => {
    const most = { side: 0, up: -Infinity, out: -Infinity, drawn: 0 },
      used = new Map<Pool, number>();
    const at: Place = (pool, x, y, z = 0, a = 0, ay = 0, ax = 0, scale = 1) => {
      used.set(pool, (used.get(pool) ?? 0) + 1);
      expect([x, y, z, a, ay, ax, scale].every(Number.isFinite)).toBe(true);
      pose(m, 0, x, y, z, ax, ay, a, scale);
      const { positions: p } = pool.mesh;
      for (let v = 0; v < p.length; v += 3) {
        const [u, w, d] = [0, 1, 2].map((k) => m[k] * p[v] + m[4 + k] * p[v + 1] + m[8 + k] * p[v + 2] + m[12 + k]);
        most.side = Math.max(most.side, Math.abs(u));
        most.up = Math.max(most.up, w);
        most.out = Math.max(most.out, d);
      }
      most.drawn++;
    };
    play.scene(part, q, t, thrown, at);
    for (const [pool, n] of used) expect(n, 'more of one thing than there is room for').toBeLessThanOrEqual(pool.most);
    return most;
  };

  it('has something going on in every scene, and ends no two of them the same', () => {
    const ends = [0, 1, 2, 3].map((part) => {
      expect(reach(part, 0.5, 3, 0).drawn).toBeGreaterThan(4);
      const { side, up, out } = reach(part, 1, 3, 0);
      return [side, up, out].map((v) => v.toFixed(2)).join();
    });
    expect(new Set(ends).size).toBe(4);
    expect(play.skies).toHaveLength(4);
  });

  it('has none of it through the front wall while it goes by behind that, thrown over or as a scene was left', () => {
    for (let part = 0; part < 4; part++)
      for (let t = 0; t < 6; t += 0.37) {
        for (const q of [0, 0.3, 0.6, 1]) expect(reach(part, q, t, 1).out, `${part} thrown`).toBeLessThan(DEPTH);
        for (const q of [0, 1]) expect(reach(part, q, t, 0).out, `${part} at ${q}`).toBeLessThan(DEPTH);
      }
  });

  it('is all to be seen while it is played: under the curtain, and no further into the next scene than the post between them would hide', () => {
    // prettier-ignore
    for (let part = 0; part < 4; part++)
      for (let q = 0; q <= 1; q += 0.05) {
        const { side, up } = reach(part, q, q * 4, 0);
        expect(side, `${part} at ${q}`).toBeLessThan(WIDE / 2 + 2.6);
        expect(up, `${part} at ${q}`).toBeLessThan(TALL + 1.6);
      }
  });
});
