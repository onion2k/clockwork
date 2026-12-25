/** When the light of a solved train comes to each hole: along the train from the spring, and to the last dial in one time. */
import { describe, expect, it } from 'vitest';
import { ARRIVE, arrivals, passing, settling } from '../src/arrival';
import { readLevel } from '../src/level';
import { Game } from '../src/game';
import { LEVELS } from '../src/levels';
import { Progress, memoryStore } from '../src/progress';
import { chain, on } from './helpers';

const row = readLevel({
  id: 'row',
  name: 'Row',
  holes: [
    [0, 0],
    [2, 2],
    [2, 0],
    [6, 0],
  ],
  dials: [{ hole: 1, want: { n: 1, d: 1 }, tier: 0, size: 1 }],
  middle: [3, 1],
  tray: { kind: 'budget', par: 4, cap: 8 },
  chains: 1,
});

describe('when the light comes to a hole', () => {
  it('is by how far it has come along the train, and not by how near the spring it is', () => {
    const at = arrivals(row, [on(2, 0, 1)]);
    expect(at[0]).toBe(0);
    expect(at[2]).toBeCloseTo(ARRIVE / 2, 9);
    expect(at[1]).toBeCloseTo(ARRIVE, 9);
  });

  it('goes by how far apart the holes are, wherever on the plate they stand', () => {
    const up = readLevel({ ...row, holes: row.holes.map(([x, y]) => [x + 5, y + 3]), middle: [8, 4] });
    const placed = [on(2, 0, 1)];
    expect(arrivals(up, placed)).toEqual(arrivals(row, placed));
  });

  it('is never where nothing turns', () => {
    const at = arrivals(row, [on(2, 0, 1), on(3, 1, 1)]);
    expect(at[3]).toBe(Infinity);
  });

  it('goes along a chain, and up an axle in no time', () => {
    // from the spring to the next, up its axle, and along the chain to the last, which is twice as far again
    const placed = [on(2, 0, 1), on(2, 1, 1), on(3, 1, 1), chain(2, 3, 1)];
    const at = arrivals(row, placed);
    expect(at[2]).toBeCloseTo(ARRIVE / 2, 9);
    expect(at[3]).toBeCloseTo((ARRIVE * 6) / 4, 9);
  });

  it('comes to the last dial of every level in the same time, and to every hole of its answer', () => {
    for (const { id } of LEVELS) {
      const game = new Game(new Progress(memoryStore()));
      game.open(id);
      const [answer] = game.answers[id]!;
      const at = arrivals(game.level, answer);
      expect(Math.max(...game.level.dials.map((d) => at[d.hole])), id).toBeCloseTo(ARRIVE, 9);
      for (const p of answer) if ('hole' in p) expect(at[p.hole], id).toBeLessThan(Infinity);
    }
  });
});

describe('the light on a wheel and on a dial', () => {
  it('is on a wheel from when it comes until it has gone by', () => {
    expect([0.29, 0.3, 0.4, 0.54, 0.56].map((t) => passing(t, 0.3))).toEqual([false, true, true, true, false]);
    expect(passing(Infinity, 0.3)).toBe(false);
    expect(passing(Infinity, Infinity)).toBe(false);
  });

  it('comes in to a dial from outside it, and stays', () => {
    expect(settling(0.69, 0.7)).toBe(0);
    expect(settling(0.7, 0.7)).toBeGreaterThan(1.3);
    expect(settling(0.8, 0.7)).toBeGreaterThan(1);
    expect(settling(0.8, 0.7)).toBeLessThan(settling(0.75, 0.7));
    expect(settling(1.2, 0.7)).toBe(1);
    // solved before it was opened, or with less motion asked for: there from the start
    expect(settling(Infinity, 0.7)).toBe(1);
    expect(settling(Infinity, Infinity)).toBe(0);
  });
});
