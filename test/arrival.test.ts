/** When the light of a solved train comes to each hole: along the train from the spring, and to the last dial in one time. */
import { describe, expect, it } from 'vitest';
import { ARRIVE, arrivals, passing, settling } from '../src/arrival';
import { readLevel } from '../src/level';
import { Game } from '../src/game';
import { LEVELS } from '../src/levels';
import { Progress, memoryStore } from '../src/progress';
import { chain, on } from './helpers';
import { level } from './plates';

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
    const { axles: at, dials } = arrivals(row, [on(2, 0, 1)]);
    expect(at[0]).toBe(0);
    expect(at[2]).toBeCloseTo(ARRIVE / 2, 9);
    expect(at[1]).toBeCloseTo(ARRIVE, 9);
    expect(dials).toEqual([at[1]]);
  });

  it('goes by how far apart the holes are, wherever on the plate they stand', () => {
    const up = readLevel({ ...row, holes: row.holes.map(([x, y]) => [x + 5, y + 3]), middle: [8, 4] });
    const placed = [on(2, 0, 1)];
    expect(arrivals(up, placed)).toEqual(arrivals(row, placed));
  });

  it('is never where nothing turns', () => {
    const { axles: at } = arrivals(row, [on(2, 0, 1), on(3, 1, 1)]);
    expect(at[3]).toBe(Infinity);
  });

  it('goes along a chain, and up an axle in no time', () => {
    // from the spring to the next, up its axle, and along the chain to the last, which is twice as far again
    const placed = [on(2, 0, 1), on(2, 1, 1), on(3, 1, 1), chain(2, 3, 1)];
    const { axles: at } = arrivals(row, placed);
    expect(at[2]).toBeCloseTo(ARRIVE / 2, 9);
    expect(at[3]).toBeCloseTo((ARRIVE * 6) / 4, 9);
  });

  it('comes to a dial with two wheels with the later of them, and to each of them in its own time', () => {
    const apart = level('pulled-apart');
    const upper = [on(2, 0, 1), on(2, 1, 1), chain(1, 2, 1)];
    // the lower is seven along, by a 2 at the corner; the upper is two to the stack, and from there by the chain
    const by = 2 + Math.hypot(2, 3);
    const near = (n: number) => expect.closeTo(n, 9) as number;
    const { axles, dials } = arrivals(apart, [on(3, 0, 2), ...upper]);
    expect(axles).toEqual([0, 7, 2, 3, by].map((way) => near((way / 7) * ARRIVE)));
    expect(dials).toEqual([near(ARRIVE)]);
    // and where only one of them turns, with that one, and never to the other
    const one = arrivals(apart, upper);
    expect(one.axles[1]).toBe(Infinity);
    expect(one.axles[4]).toBeCloseTo(ARRIVE, 9);
    expect(one.dials).toEqual([near(ARRIVE)]);
    const other = arrivals(apart, [on(3, 0, 2)]);
    expect(other.axles[4]).toBe(Infinity);
    expect(other.axles[1]).toBeCloseTo(ARRIVE, 9);
    expect(other.dials).toEqual([near(ARRIVE)]);
  });

  it('has as many axles to come to as there are holes, where no dial has two wheels', () => {
    for (const l of LEVELS)
      expect(arrivals(l, []).axles, l.id).toHaveLength(l.holes.length + l.dials.filter((d) => d.over).length);
  });

  it('comes to the last dial of every level in the same time, and to every hole of its answer', () => {
    for (const { id } of LEVELS) {
      const game = new Game(new Progress(memoryStore()));
      game.open(id);
      const [answer] = game.answers[id]!;
      const { axles: at, dials } = arrivals(game.level, answer);
      expect(Math.max(...dials), id).toBeCloseTo(ARRIVE, 9);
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
