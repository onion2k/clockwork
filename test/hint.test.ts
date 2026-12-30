/** The way from any plate to an answer, a part at a time. */
import { describe, expect, it } from 'vitest';
import file from '../src/answers.json';
import type { Answers } from '../src/game';
import { steps, type Step } from '../src/hint';
import { readLevel, type Level, type Size } from '../src/level';
import { LEVELS } from '../src/levels';
import {
  chainsOf,
  facesOf,
  fits,
  isChain,
  same,
  solved,
  speeds,
  wheelsOf,
  without,
  type Piece,
  type Tier,
} from '../src/train';
import { checkInvariants } from '../src/invariants';
import { chain, LONG, newGame, on, small } from './helpers';
import { contentOf, level, PLATE_CONTENT, PLATES } from './plates';

/** The levels there are, and the tests' own plates. */
const EVERY: readonly Level[] = [...LEVELS, ...PLATES];
/** Every answer to one of them: a level's from the file, which the levels' own test holds to the solver, and a plate's found. */
const answersTo = ({ id }: Level) => ((file as unknown as Answers)[id] ?? PLATE_CONTENT.answers[id])!;

function room(l: Level, placed: readonly Piece[], part: Piece): boolean {
  const { tray } = l;
  if (isChain(part)) return chainsOf(placed).length < l.chains;
  if (part.ticks) return wheelsOf(placed).filter((p) => p.ticks).length < l.steps;
  const wheels = wheelsOf(placed).filter((p) => !p.ticks);
  if (tray.kind === 'budget') return wheels.length < tray.cap;
  return wheels.filter((p) => p.size === part.size).length < tray.sizes.filter((s) => s === part.size).length;
}

/** One step done, if the game would allow it; a wheel lifted takes its chain with it, and one that ticks is turned a quarter round. */
function apply(l: Level, placed: Piece[], step: Step): Piece[] {
  if (step.do === 'add') {
    expect(fits(l, placed, step.part), `${l.id}: ${JSON.stringify([placed, step])}`).toBe(null);
    expect(room(l, placed, step.part), `${l.id}: no room`).toBe(true);
    return [...placed, step.part];
  }
  const there = placed.find((p) => same(p, step.part));
  expect(there, `${l.id}: ${step.do} of what is not there`).toBeDefined();
  if (step.do === 'turn' && !isChain(there!))
    return placed.map((p) => (p === there ? { ...there, faces: facesOf(there) ? 0 : 1 } : p));
  return without(placed, there!);
}

/** Every plate of one or two wheels, with the chain round any two that will have it and without. */
function plates(l: Level): Piece[][] {
  const all: Piece[] = [];
  for (let hole = 0; hole < l.holes.length; hole++)
    for (const tier of [0, 1] as Tier[])
      for (const size of [1, 2, 3, 4] as Size[]) if (!fits(l, [], { hole, tier, size })) all.push({ hole, tier, size });
  const out: Piece[][] = [];
  for (const a of all) {
    if (!room(l, [], a)) continue;
    out.push([a]);
    for (const b of all) if (!fits(l, [a], b) && room(l, [a], b)) out.push([a, b]);
  }
  if (!l.chains) return out;
  const pairs = l.holes.flatMap((_, from) =>
    l.holes.flatMap((_, to) => ([0, 1] as Tier[]).map((tier) => ({ tier, from, to }))),
  );
  return out.flatMap((plate) => [plate, ...pairs.filter((c) => !fits(l, plate, c)).map((c) => [...plate, c])]);
}

describe('steps', LONG, () => {
  it('leads from every plate of one or two wheels, chained or not, to solved, every step allowed', () => {
    for (const l of EVERY) {
      const found = answersTo(l);
      for (const start of plates(l)) {
        let placed = start;
        for (const step of steps(l, placed, found)) placed = apply(l, placed, step);
        expect(solved(l, placed), `${l.id} from ${JSON.stringify(start)}`).toBe(true);
      }
    }
  });

  it('does so too when asked again after each step, in no more steps than the plate and the longest answer', () => {
    // a third of the levels, since each step is asked for from the beginning
    for (const l of EVERY.filter((_, i) => i % 3 === 0)) {
      const found = answersTo(l);
      const longest = Math.max(...found.map((a) => a.length));
      for (const start of plates(l)) {
        let placed = start,
          n = 0;
        while (!solved(l, placed)) {
          const next = steps(l, placed, found)[0];
          expect(next, `${l.id} from ${JSON.stringify(start)}`).toBeDefined();
          placed = apply(l, placed, next);
          // and one more, where there are two to take turns and one has to be turned for it
          expect(++n).toBeLessThanOrEqual(start.length + longest + (l.steps === 2 ? 1 : 0));
        }
      }
    }
  });

  it('is empty when the plate is solved, spares and all', () => {
    const l = level('first-turn');
    expect(steps(l, [on(1, 0, 2)], answersTo(l))).toEqual([]);
    const two = level('your-own-way');
    const best = answersTo(two)[0];
    const spare = [1, 2, 3, 4].flatMap((hole) =>
      ([0, 1] as Tier[]).flatMap((tier) => ([1, 2] as Size[]).map((size) => on(hole, tier, size))),
    );
    const extra = spare.find((p) => !fits(two, best, p) && solved(two, [...best, p]))!;
    expect(steps(two, [...best, extra], answersTo(two))).toEqual([]);
  });

  it('adds outward from the spring', () => {
    const l = level('four-holes');
    expect(steps(l, [], answersTo(l))).toEqual([
      { do: 'add', part: on(2, 0, 2) },
      { do: 'add', part: on(2, 1, 1) },
    ]);
    // whichever the answer has first
    expect(steps(l, [], [[on(2, 1, 1), on(2, 0, 2)]])[0]).toEqual({ do: 'add', part: on(2, 0, 2) });
  });

  it('adds what turns before what would lock the train as it is', () => {
    const l = level('locked');
    const placed = [on(2, 0, 2)];
    expect(speeds(l, [...placed, on(1, 0, 3)])).toBe('locked');
    expect(steps(l, placed, [[on(1, 0, 3), on(2, 1, 2)]])[0]).toEqual({ do: 'add', part: on(2, 1, 2) });
  });

  it('lifts what is in the way, leaves a harmless spare alone, and never a part of the answer', () => {
    const l = small(-1, 1, [[-2, 0], [3, -2]]); // prettier-ignore
    // a wheel that is only spare, put on first, and then one that the answer's would run into
    const placed = [on(3, 0, 1), on(4, 0, 2)];
    const way = steps(l, placed, [[on(1, 0, 1)]]);
    expect(way.filter((s) => s.do === 'lift')).toEqual([{ do: 'lift', part: on(4, 0, 2) }]);
    let now: Piece[] = placed;
    for (const step of way) now = apply(l, now, step);
    expect(solved(l, now)).toBe(true);
  });

  it('lifts a wheel that has taken what the tray has only one of', () => {
    const l = level('four-holes');
    const way = steps(l, [on(3, 0, 1)], answersTo(l));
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
        [2, -2],
      ],
      dials: [{ hole: 4, want: { n: 1, d: 1 }, tier: 0, size: 1 }],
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
        [2, -2],
      ],
      dials: [{ hole: 3, want: { n: 1, d: 1 }, tier: 0, size: 1 }],
      middle: [1, 2],
      tray: { kind: 'budget', par: 1, cap: 1 },
    });
    expect(steps(l, [on(2, 0, 1)], [[on(1, 0, 1)]])).toEqual([
      { do: 'lift', part: on(2, 0, 1) },
      { do: 'add', part: on(1, 0, 1) },
    ]);
  });

  it('lifts what clashes before what only takes up the cap, and leaves that spare where it is', () => {
    const l: Level = { ...small(-1, 1, [[-2, 0], [3, -2]]), tray: { kind: 'budget', par: 2, cap: 2 } }; // prettier-ignore
    // the first wheel harms nothing, and the second is where the answer's would hit it
    expect(steps(l, [on(3, 0, 1), on(4, 0, 2)], [[on(1, 0, 1)]])).toEqual([
      { do: 'lift', part: on(4, 0, 2) },
      { do: 'add', part: on(1, 0, 1) },
    ]);
  });

  it('does not take a shorter answer that shares less', () => {
    const l = level('your-own-way');
    const long = [on(2, 0, 1), on(2, 1, 1), on(3, 0, 1)];
    expect(steps(l, [on(2, 0, 1)], [long, [on(4, 0, 1)]])[0]).toEqual({ do: 'add', part: on(2, 1, 1) });
  });

  it('takes the answer with the most on the plate, then the fewest left to add, then the first', () => {
    const l = level('your-own-way');
    const [a, b] = [on(4, 1, 1), on(2, 0, 1)];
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

describe('steps with a chain', () => {
  const l = level('upstairs');
  const way = (placed: Piece[]) => steps(l, placed, answersTo(l));

  it('puts it on when both its wheels are there', () => {
    expect(way([]).map((s) => isChain(s.part))).toEqual([false, false, true]);
    expect(way([on(3, 0, 2), on(3, 1, 1)])).toEqual([{ do: 'add', part: chain(1, 3, 1) }]);
  });

  it('does not put it round a wheel of the wrong size, which would only come off again with it', () => {
    const placed = [on(3, 1, 2)];
    expect(fits(l, placed, chain(1, 3, 1))).toBe(null);
    const all = way(placed);
    expect(all.filter((s) => isChain(s.part))).toEqual([{ do: 'add', part: chain(1, 3, 1) }]);
    expect(isChain(all.at(-1)!.part)).toBe(true);
  });

  it('is not kept waiting by a wrong wheel on the other tier of a hole it goes to', () => {
    const one = readLevel({
      id: 'over',
      name: 'Over',
      holes: [
        [0, 0],
        [0, 6],
        [3, 6],
      ],
      dials: [{ hole: 2, want: { n: -2, d: 1 }, tier: 1, size: 1 }],
      middle: [1.5, 3],
      tray: { kind: 'parts', sizes: [1, 1, 2] },
      chains: 1,
    });
    const answer = [on(1, 0, 1), on(1, 1, 2), chain(0, 1)];
    expect(solved(one, answer)).toBe(true);
    expect(steps(one, [on(1, 0, 1), on(1, 1, 1)], [answer])).toEqual([
      { do: 'add', part: chain(0, 1) },
      { do: 'lift', part: on(1, 1, 1) },
      { do: 'add', part: on(1, 1, 2) },
    ]);
  });

  it('takes it off alone where it is round the wrong two, and leaves them where they are', () => {
    const one = readLevel({
      id: 'three',
      name: 'Three',
      holes: [
        [0, 0],
        [0, 4],
        [4, 4],
      ],
      dials: [{ hole: 1, want: { n: 1, d: 1 }, tier: 0, size: 1 }],
      middle: [2, 2],
      tray: { kind: 'parts', sizes: [1, 1] },
      chains: 1,
    });
    const answer = [chain(0, 1)];
    for (const wrong of [chain(0, 2), chain(1, 2)])
      expect(steps(one, [on(2, 0, 1), wrong], [answer])).toEqual([
        { do: 'lift', part: wrong },
        { do: 'add', part: chain(0, 1) },
      ]);
  });

  it('lifts a chain that keeps a wheel off, and before a wheel that is only spare', () => {
    const one = readLevel({
      id: 'chained',
      name: 'Chained',
      holes: [
        [0, 0],
        [0, 6],
        [2, 0],
        [4, 6],
        [4, 0],
      ],
      dials: [{ hole: 4, want: { n: 1, d: 1 }, tier: 0, size: 1 }],
      middle: [2, 3],
      tray: { kind: 'parts', sizes: [1, 1, 1] },
      chains: 1,
    });
    // the chain holds the spring's wheel, so that nothing may be put in its teeth
    expect(steps(one, [on(3, 1, 1), on(1, 0, 1), chain(0, 1)], [[on(2, 0, 1)]])).toEqual([
      { do: 'lift', part: chain(0, 1) },
      { do: 'add', part: on(2, 0, 1) },
    ]);
  });
});

describe('what a hint lifts, of several that are spare', () => {
  /**
   * A chain up the left from the spring to a hole whose upper wheel turns the dial, with a hole its run passes, one
   * out of the way, and one that is hard by the hole at the top.
   */
  const made = (sizes: Size[], d: number) =>
    readLevel({
      id: 'left',
      name: 'Left',
      holes: [
        [0, 0],
        [0, 7],
        [2, 3],
        [4, 1],
        [2, 6],
        [0, 4],
      ],
      dials: [{ hole: 5, want: { n: -1, d }, tier: 1, size: 2 }],
      middle: [2, 4],
      tray: { kind: 'parts', sizes },
      chains: 1,
    });

  /** Every piece goes on after those before it, so that the plate is one a player could make. */
  const plate = (l: Level, ...pieces: Piece[]) => {
    pieces.forEach((p, i) => expect(fits(l, pieces.slice(0, i), p)).toBe(null));
    return pieces;
  };

  it('is the wheel in the way of the chain, and not one put on before it that is in the way of nothing', () => {
    const l = made([1, 1, 1, 1], 2);
    const placed = plate(l, on(3, 0, 1), on(1, 0, 1), on(1, 1, 1), on(2, 0, 1));
    expect(fits(l, placed, chain(0, 1))).toBe('in the way');
    expect(steps(l, placed, [[on(1, 0, 1), on(1, 1, 1), chain(0, 1)]])).toEqual([
      { do: 'lift', part: on(2, 0, 1) },
      { do: 'add', part: chain(0, 1) },
    ]);
  });

  it('is the one in the way of the chain’s own wheel, while the chain itself still waits for that', () => {
    const l = made([1, 1, 1], 2);
    const placed = plate(l, on(3, 0, 1), on(1, 1, 1), on(4, 0, 1));
    expect(fits(l, placed.slice(0, 2), on(1, 0, 1))).toBe(null);
    expect(fits(l, placed, on(1, 0, 1))).not.toBe(null);
    expect(steps(l, placed, [[on(1, 0, 1), on(1, 1, 1), chain(0, 1)]])).toEqual([
      { do: 'lift', part: on(4, 0, 1) },
      { do: 'add', part: on(1, 0, 1) },
      { do: 'add', part: chain(0, 1) },
    ]);
  });

  it('is the one that has the size the tray is short of, while the chain waits', () => {
    const l = made([1, 1, 2], 4);
    const placed = plate(l, on(3, 0, 1), on(1, 1, 1), on(3, 1, 2));
    expect(fits(l, placed, on(1, 0, 2))).toBe(null);
    expect(steps(l, placed, [[on(1, 0, 2), on(1, 1, 1), chain(0, 1)]]).slice(0, 2)).toEqual([
      { do: 'lift', part: on(3, 1, 2) },
      { do: 'add', part: on(1, 0, 2) },
    ]);
  });
});

describe('doing only what the hints say', () => {
  it('solves every level from an empty plate, each wheel dropped by hand on its hole', () => {
    for (const l of EVERY) {
      const { game } = newGame(null, contentOf([l]));
      for (let n = 0; !game.solved; n++) {
        expect(n, `${l.id}: still not solved`).toBeLessThan(12);
        const step = game.hint()!;
        const { part } = step;
        if (step.do === 'turn' && !isChain(part)) {
          expect(game.face(part.hole), l.id).toBe(true);
          continue;
        }
        expect(step.do, l.id).toBe('add');
        expect(game.take(isChain(part) ? 'chain' : part.ticks ? 'step' : part.size), l.id).toBe(null);
        expect(game.drop(isChain(part) ? part : part.hole), l.id).toBe(null);
        expect(same(game.placed.at(-1)!, part), `${l.id}: it went elsewhere`).toBe(true);
      }
      expect(checkInvariants(game)).toEqual([]);
    }
  });
});
