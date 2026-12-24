/** The way from any plate to an answer, a part at a time. */
import { describe, expect, it } from 'vitest';
import { steps, type Step } from '../src/hint';
import { readLevel, type Level, type Size } from '../src/level';
import { LEVELS } from '../src/levels';
import { answers as solve } from '../src/solve';
import { fits, solved, wheelsOf, type Part, type Tier } from '../src/train';
import { checkInvariants } from '../src/invariants';
import { newGame, on } from './helpers';

const level = (id: string) => LEVELS.find((l) => l.id === id)!;
const ANSWERS = new Map(LEVELS.map((l) => [l.id, solve(l).map(wheelsOf)]));

function room(l: Level, placed: readonly Part[], part: Part): boolean {
  const { tray } = l;
  if (tray.kind === 'budget') return placed.length < tray.cap;
  return placed.filter((p) => p.size === part.size).length < tray.sizes.filter((s) => s === part.size).length;
}
const same = (a: Part, b: Part) => a.hole === b.hole && a.tier === b.tier && a.size === b.size;

/** One step done, if the game would allow it. */
function apply(l: Level, placed: Part[], step: Step): Part[] {
  if (step.do === 'add') {
    expect(fits(l, placed, step.part), `${l.id}: ${JSON.stringify([placed, step])}`).toBe(null);
    expect(room(l, placed, step.part), `${l.id}: no room`).toBe(true);
    return [...placed, step.part];
  }
  const at = placed.findIndex((p) => same(p, step.part));
  expect(at, `${l.id}: lifting what is not there`).toBeGreaterThanOrEqual(0);
  return placed.filter((_, k) => k !== at);
}

/** Every plate of one or two parts. */
function plates(l: Level): Part[][] {
  const all: Part[] = [];
  for (let hole = 0; hole < l.holes.length; hole++)
    for (const tier of [0, 1] as Tier[])
      for (const size of [1, 2, 3, 4] as Size[]) if (!fits(l, [], { hole, tier, size })) all.push({ hole, tier, size });
  const out: Part[][] = [];
  for (const a of all) {
    if (!room(l, [], a)) continue;
    out.push([a]);
    for (const b of all) if (!fits(l, [a], b) && room(l, [a], b)) out.push([a, b]);
  }
  return out;
}

describe('steps', () => {
  it('leads from every plate of one or two parts to solved, every step allowed', () => {
    for (const l of LEVELS) {
      const found = ANSWERS.get(l.id)!;
      for (const start of plates(l)) {
        let placed = start;
        for (const step of steps(l, placed, found)) placed = apply(l, placed, step);
        expect(solved(l, placed), `${l.id} from ${JSON.stringify(start)}`).toBe(true);
      }
    }
  });

  it('does so too when asked again after each step, in no more steps than the plate and the longest answer', () => {
    for (const l of LEVELS) {
      const found = ANSWERS.get(l.id)!;
      const longest = Math.max(...found.map((a) => a.length));
      for (const start of plates(l)) {
        let placed = start,
          n = 0;
        while (!solved(l, placed)) {
          const next = steps(l, placed, found)[0];
          expect(next, `${l.id} from ${JSON.stringify(start)}`).toBeDefined();
          placed = apply(l, placed, next);
          expect(++n).toBeLessThanOrEqual(start.length + longest);
        }
      }
    }
  });

  it('is empty when the plate is solved, spares and all', () => {
    const l = level('first-turn');
    expect(steps(l, [on(1, 0, 2)], ANSWERS.get(l.id)!)).toEqual([]);
    const two = level('your-own-way');
    const best = ANSWERS.get(two.id)![0];
    const spare = [1, 2, 3, 4].flatMap((hole) =>
      ([0, 1] as Tier[]).flatMap((tier) => ([1, 2] as Size[]).map((size) => on(hole, tier, size))),
    );
    const extra = spare.find((p) => !fits(two, best, p) && solved(two, [...best, p]))!;
    expect(steps(two, [...best, extra], ANSWERS.get(two.id)!)).toEqual([]);
  });

  it('adds outward from the spring', () => {
    const l = level('four-holes');
    expect(steps(l, [], ANSWERS.get(l.id)!)).toEqual([
      { do: 'add', part: on(2, 0, 2) },
      { do: 'add', part: on(2, 1, 1) },
      { do: 'add', part: on(1, 1, 3) },
    ]);
  });

  it('lifts what is in the way, leaves a harmless spare alone, and never a part of the answer', () => {
    const l = level('your-own-way');
    // a wheel that is only spare, put on first, and then a wrong one where the answer's first goes
    const placed = [on(4, 1, 1), on(1, 0, 1)];
    const way = steps(l, placed, ANSWERS.get(l.id)!);
    expect(way.filter((s) => s.do === 'lift')).toEqual([{ do: 'lift', part: on(1, 0, 1) }]);
    let now = placed;
    for (const step of way) now = apply(l, now, step);
    expect(solved(l, now)).toBe(true);
  });

  it('lifts a wheel that has taken what the tray has only one of', () => {
    const l = level('four-holes');
    const way = steps(l, [on(3, 0, 1)], ANSWERS.get(l.id)!);
    expect(way.filter((s) => s.do === 'lift')).toEqual([{ do: 'lift', part: on(3, 0, 1) }]);
  });

  it('lifts the one that has taken what the tray is short of, before a spare of another size', () => {
    const l = readLevel({
      id: 'short',
      name: 'Short',
      holes: [
        [0, 0],
        [2, 0],
        [0, 4],
        [2, 4],
      ],
      dials: [{ hole: 1, want: { n: -1, d: 1 } }],
      middle: [1, 2],
      tray: { kind: 'parts', sizes: [1, 2] },
    });
    expect(steps(l, [on(2, 0, 2), on(3, 1, 1)], [[on(1, 0, 1)]])).toEqual([
      { do: 'lift', part: on(3, 1, 1) },
      { do: 'add', part: on(1, 0, 1) },
    ]);
  });

  it('lifts before it adds where the plate is at its cap', () => {
    const l = readLevel({
      id: 'full',
      name: 'Full',
      holes: [
        [0, 0],
        [2, 0],
        [0, 4],
      ],
      dials: [{ hole: 1, want: { n: -1, d: 1 } }],
      middle: [1, 2],
      tray: { kind: 'budget', par: 1, cap: 1 },
    });
    expect(steps(l, [on(2, 0, 1)], [[on(1, 0, 1)]])).toEqual([
      { do: 'lift', part: on(2, 0, 1) },
      { do: 'add', part: on(1, 0, 1) },
    ]);
  });

  it('lifts what clashes before what only takes up the cap, and leaves that spare where it is', () => {
    const l = readLevel({
      id: 'capped',
      name: 'Capped',
      holes: [
        [0, 0],
        [2, 0],
        [0, 4],
        [4, 0],
      ],
      dials: [{ hole: 1, want: { n: -1, d: 1 } }],
      middle: [2, 2],
      tray: { kind: 'budget', par: 2, cap: 2 },
    });
    // the first wheel harms nothing, and the second is where the answer's would hit it
    expect(steps(l, [on(2, 0, 1), on(3, 0, 2)], [[on(1, 0, 1)]])).toEqual([
      { do: 'lift', part: on(3, 0, 2) },
      { do: 'add', part: on(1, 0, 1) },
    ]);
  });

  it('does not take a shorter answer that shares less', () => {
    const l = level('your-own-way');
    const long = [on(1, 0, 3), on(2, 0, 1), on(3, 0, 1)];
    expect(steps(l, [on(1, 0, 3)], [long, [on(4, 0, 1)]])[0]).toEqual({ do: 'add', part: on(2, 0, 1) });
  });

  it('takes the answer with the most on the plate, then the fewest left to add, then the first', () => {
    const l = level('your-own-way');
    const [a, b] = [on(1, 0, 3), on(2, 0, 1)];
    const c = on(3, 0, 1),
      d = on(3, 1, 1);
    const long = [on(2, 1, 1), a, b, d],
      short = [a, b, c];
    // both share two parts with the plate: the shorter wins though it comes second
    expect(steps(l, [a, b], [long, short])[0]).toEqual({ do: 'add', part: c });
    // the one that shares more wins though it is longer
    expect(steps(l, [a, b, d], [short, long])[0]).toEqual({ do: 'add', part: on(2, 1, 1) });
    // even, the first
    expect(steps(l, [], [[c], [d]])[0]).toEqual({ do: 'add', part: c });
  });
});

describe('doing only what the hints say', () => {
  it('solves every level from an empty plate, each wheel dropped by hand on its hole', () => {
    for (const l of LEVELS) {
      const { game } = newGame();
      game.open(l.id);
      for (let n = 0; !game.solved; n++) {
        expect(n, `${l.id}: still not solved`).toBeLessThan(12);
        const step = game.hint()!;
        expect(step.do, l.id).toBe('add');
        const { hole, tier, size } = step.part;
        expect(game.take(size), l.id).toBe(null);
        expect(game.drop(hole), l.id).toBe(null);
        expect(game.placed.at(-1), `${l.id}: it went elsewhere`).toEqual({ hole, tier, size });
      }
      expect(checkInvariants(game)).toEqual([]);
    }
  });
});
