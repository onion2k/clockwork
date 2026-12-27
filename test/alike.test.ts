/** How much of one finished train lies over another. */
import { describe, expect, it } from 'vitest';
import { alike, finished, type Thing } from '../scripts/alike';
import type { Level } from '../src/level';

const wheel = (x: number, y: number, size = 1): Thing => ({ x, y, is: `wheel ${size}` });
const L = [wheel(0, 0), wheel(2, 0), wheel(4, 0), wheel(4, 3, 2)];
const moved = (train: readonly Thing[], by: number) => train.map((t) => ({ ...t, x: t.x + by, y: t.y - by }));

describe('how alike two trains are', () => {
  it('is all of them for the same one, wherever on its plate it is', () => {
    expect(alike(L, L)).toBe(1);
    expect(alike(L, moved(L, 1.5))).toBe(1);
  });

  it('is the share of all there is on the two that lies on the same place, and is the same size', () => {
    expect(alike(L, [...L.slice(0, 3), wheel(4, 3, 1)])).toBeCloseTo(3 / 5);
    expect(alike(L, L.slice(0, 2))).toBeCloseTo(2 / 4);
    expect(alike(L, [wheel(0, 0, 3)])).toBe(0);
    expect(alike(L, [...L.slice(0, 3), wheel(4, 3.5, 2)])).toBeCloseTo(3 / 5);
  });

  it('counts nothing twice', () => {
    expect(alike([wheel(0, 0), wheel(0, 0)], [wheel(0, 0)])).toBeCloseTo(1 / 2);
    expect(alike([wheel(0, 0)], [wheel(0, 0), wheel(0, 0)])).toBeCloseTo(1 / 2);
  });

  it('is the same whichever is asked of the other', () => {
    const other = [wheel(0, 0), wheel(4, 0), wheel(4, 3, 2), wheel(6, 3)];
    expect(alike(L, other)).toBe(alike(other, L));
  });

  it('goes by how they lie, and only where it is asked to by any way they could be turned or mirrored', () => {
    const quarter = L.map(({ x, y, is }) => ({ x: -y, y: x, is })),
      mirrored = L.map(({ x, y, is }) => ({ x: -x, y, is }));
    for (const other of [quarter, mirrored]) {
      expect(alike(L, other)).toBeLessThan(1);
      expect(alike(L, other, true)).toBe(1);
    }
  });
});

describe('how alike two trains are, asked only where they are more than so much alike', () => {
  /** A few things on a small plate, from a number, so that some pairs have much in common and some nothing. */
  const train = (n: number): Thing[] =>
    Array.from({ length: 3 + (n % 5) }, (_, i) => wheel((n * 7 + i * 3) % 5, (n + i * i) % 4, 1 + ((n + i) % 2)));
  const trains = [L, moved(L, 2), L.slice(0, 2), ...Array.from({ length: 24 }, (_, n) => train(n))];

  it.each([0.2, 0.5, 0.75])('is the same figure where it is over %s, and nothing where it is not', (above) => {
    let over = 0,
      under = 0;
    for (const turned of [false, true])
      for (const one of trains)
        for (const other of trains) {
          const all = alike(one, other, turned);
          expect(alike(one, other, turned, above)).toBe(all > above ? all : 0);
          if (all > above) over++;
          else if (all > 0) under++;
        }
    // there is something of each to have been told apart
    expect(Math.min(over, under)).toBeGreaterThan(0);
  });
});

describe('a finished train', () => {
  const level = {
    holes: [
      [0, 0],
      [6, 0],
      [2, 0],
      [4, 0],
      [4, 3],
    ],
    dials: [{ hole: 1, tier: 0, size: 2 }],
    rusted: [{ hole: 2, tier: 1, size: 3 }],
    crossed: false,
  } as unknown as Level;

  it('is every wheel there is on it, whoever’s, by its place and size, and the loop by its middle', () => {
    const answer = [{ hole: 3, tier: 0, size: 1 } as const, { tier: 0, from: 0, to: 4 } as const];
    expect(finished(level, answer)).toEqual([
      { x: 0, y: 0, is: 'wheel 1' },
      { x: 6, y: 0, is: 'wheel 2' },
      { x: 2, y: 0, is: 'wheel 3' },
      { x: 4, y: 0, is: 'wheel 1' },
      { x: 2, y: 1.5, is: 'chain' },
    ]);
    expect(finished({ ...level, crossed: true }, answer).at(-1)!.is).toBe('belt');
  });

  it('is the same picture read from either end', () => {
    const [spring, dial] = [
      {
        ...level,
        rusted: [],
        holes: [
          [0, 0],
          [3, 0],
          [1, 2],
        ] as const,
      },
      {
        ...level,
        rusted: [],
        holes: [
          [3, 0],
          [0, 0],
          [1, 2],
        ] as const,
      },
    ].map((l) =>
      finished({ ...l, dials: [{ hole: 1, tier: 0, size: 1 }] } as unknown as Level, [{ hole: 2, tier: 0, size: 2 }]),
    );
    expect(alike(spring, dial)).toBe(1);
  });
});
