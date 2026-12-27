/**
 * Every way there is of reaching the blue wheel (`scripts/ways.ts`), which is what the levels gate asks of a level whose
 * spring waits: held here to the solver, and to what a way is.
 */
import { describe, expect, it } from 'vitest';
import { unfair } from '../scripts/levels';
import { ways } from '../scripts/ways';
import { fraction, readLevel, sameFraction, type Level, type Point, type Size } from '../src/level';
import { LEVELS } from '../src/levels';
import { answers } from '../src/solve';
import { isChain, solved, speeds, type Piece } from '../src/train';
import { LONG } from './helpers';
import { level, PLATES, waitingOn } from './plates';

const key = (on: readonly Piece[]) =>
  on
    .map((p) => (isChain(p) ? `c${p.tier}.${p.from}.${p.to}` : `${p.hole}.${p.tier}.${p.size}`))
    .sort()
    .join(' ');
const keys = (all: readonly (readonly Piece[])[]) => all.map(key).sort();
const turning = (l: Level, on: readonly Piece[]) => {
  const s = speeds(l, on);
  return s === 'locked' ? null : s[l.dials[0].hole];
};

describe('the ways of reaching the blue wheel', () => {
  const plate = waitingOn('turn-back', { chains: 1 });

  it('are each a train that turns it, with whether that is the way wanted, and no piece in it that is not needed', () => {
    const all = ways(plate);
    expect(all.length).toBeGreaterThan(1);
    expect(all.some((w) => w.right)).toBe(true);
    expect(all.some((w) => !w.right)).toBe(true);
    for (const { on, turns, right } of all) {
      expect(turning(plate, on)).toEqual(turns);
      expect(right).toBe(sameFraction(turns, plate.dials[0].want));
      for (let i = 0; i < on.length; i++)
        expect(turning(plate, [...on.slice(0, i), ...on.slice(i + 1)]) ?? null, key(on)).toBe(null);
    }
    expect(new Set(all.map(({ on }) => key(on))).size).toBe(all.length);
  });

  it('are on the right of it just what the solver answers, on every plate with one dial', LONG, () => {
    const one = [...PLATES, ...LEVELS.filter((l) => l.dials.length === 1).slice(0, 25)].filter(
      (l) => l.dials.length === 1,
    );
    expect(one.length).toBeGreaterThan(20);
    for (const l of one) {
      const all = ways(l);
      expect(keys(all.filter((w) => w.right).map((w) => w.on)), l.id).toEqual(keys(answers(l)));
      // and on the wrong side of it, what would be an answer were the other way wanted
      const [dial] = l.dials,
        other: Level = { ...l, dials: [{ ...dial, want: fraction(-dial.want.n, dial.want.d) }] };
      expect(keys(all.filter((w) => sameFraction(w.turns, other.dials[0].want)).map((w) => w.on)), l.id).toEqual(
        keys(answers(other)),
      );
      for (const { on, right } of all) expect(solved(l, on)).toBe(right);
    }
  });

  it('go through a wheel that is rusted on, and along a belt that crosses', () => {
    const rusted = readLevel({
      id: 'rusted-way',
      name: 'Rusted',
      holes: [
        [0, 0],
        [2, 4],
        [2, 0],
        [2, 2],
      ],
      dials: [{ hole: 1, want: { n: -1, d: 1 }, tier: 0, size: 1 }],
      rusted: [{ hole: 2, tier: 0, size: 1 }],
      middle: [1, 2],
      tray: { kind: 'parts', sizes: [1] },
    });
    expect(ways(rusted).map((w) => [key(w.on), w.right])).toEqual([['3.0.1', true]]);
    const belt = waitingOn('a-long-reach', { crossed: true });
    expect(ways(belt).map((w) => [w.on.length, w.right])).toEqual([[1, false]]);
    expect(ways(level('a-long-reach')).map((w) => [w.on.length, w.right])).toEqual([[1, true]]);
  });
});

describe('what the levels gate refuses of a level that waits', () => {
  /** A plate with its dial in hole 1, wanted at the spring's speed one way or the other, and a chain or a belt. */
  const made = (holes: Point[], way: number, sizes: Size[], crossed = false): Level =>
    readLevel({
      id: 'a-guess',
      name: 'A guess',
      holes,
      dials: [{ hole: 1, want: { n: way, d: 1 }, tier: 0, size: 1 }],
      middle: [3, 4],
      tray: { kind: 'parts', sizes },
      chains: 1,
      crossed,
      toy: 'bell',
      waits: true,
    });
  const FAIR = made(
    [
      [1, 6],
      [4, 6],
      [4, 8],
      [1, 3],
      [1, 0],
      [6, 6],
      [4, 3],
    ],
    1,
    [1, 1, 1, 1, 2],
  );
  const FEW = made(
    [
      [4, 7],
      [4, 3],
      [2, 3],
      [2, 1],
      [4, 5],
      [6, 3],
      [1, 7],
    ],
    1,
    [1, 1, 1, 1],
    true,
  );
  const SPEEDS = made(
    [
      [1, 6],
      [2, 1],
      [1, 4],
      [4, 6],
      [4, 4],
      [4, 1],
      [4, 8],
    ],
    1,
    [1, 1, 1, 2],
    true,
  );
  const MANY = made(
    [
      [0, 1],
      [5, 0],
      [2, 1],
      [2, 3],
      [5, 3],
      [5, 5],
      [0, 3],
    ],
    1,
    [1, 1, 2, 2],
    true,
  );
  const said = (l: Level) => unfair(l).join('\n');

  it('is nothing on a fair one, nor anything on a level that does not wait', () => {
    expect(unfair(FAIR)).toEqual([]);
    expect(unfair({ ...MANY, waits: false })).toEqual([]);
  });

  it('is a way that turns the blue wheel at another speed, either way round', () => {
    expect(said(SPEEDS)).toMatch(/^a-guess: a way turns the blue wheel at -?\d+\/\d+/m);
    expect(said(FAIR)).not.toContain('a way turns');
  });

  it('is more than one right way, and more than one answer', () => {
    expect(said(MANY)).toMatch(/^a-guess: \d+ ways turn the blue wheel as it should go, and 1 is to$/m);
    expect(said(MANY)).toMatch(/^a-guess: \d+ answers, and 1 is to$/m);
  });

  it('is more than a quarter of the ways being right', () => {
    expect(said(MANY)).toMatch(/^a-guess: \d+ of its \d+ ways are right, and a quarter is the most$/m);
  });

  it('is fewer than five ways', () => {
    expect(said(FEW)).toMatch(/^a-guess: \d+ ways of reaching the blue wheel, and 5 are the fewest$/m);
    expect(said(MANY)).not.toContain('the fewest');
  });
});
