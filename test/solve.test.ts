/** The solver: every train that solves a level, held to a brute force that tries every placing there is. */
import { describe, expect, it } from 'vitest';
import { fraction, readLevel, sameFraction, type Level, type Point, type Size } from '../src/level';
import { answers } from '../src/solve';
import {
  chainsOf,
  fits,
  handOf,
  isChain,
  solved,
  speeds,
  wheelsOf,
  type Chain,
  type Piece,
  type Part,
  type Tier,
} from '../src/train';
import { level as named } from './plates';

/** An answer as one line, whatever order its parts are in. */
const line = (pieces: readonly Piece[]) =>
  pieces
    .map((p) => (isChain(p) ? `chain.${p.tier}.${p.from}.${p.to}` : `${p.hole}.${p.tier}.${p.size}`))
    .sort()
    .join(' ');

/** What each dial reads with these parts on: a speed, stopped, or the whole train locked. */
function reads(level: Level, parts: readonly Piece[]) {
  const turning = speeds(level, parts);
  return turning === 'locked' ? 'locked' : level.dials.map((d) => handOf(level, turning, d));
}

/** Whether the tray holds these parts. */
function held(level: Level, pieces: readonly Piece[]): boolean {
  if (chainsOf(pieces).length > level.chains) return false;
  const parts = wheelsOf(pieces);
  if (level.tray.kind === 'budget') return parts.length <= level.tray.cap;
  const left = [...level.tray.sizes];
  return parts.every(({ size }) => {
    const i = left.indexOf(size);
    if (i < 0) return false;
    left.splice(i, 1);
    return true;
  });
}

const needed = (level: Level, parts: readonly Piece[]) =>
  parts.every((_, i) => {
    const without = reads(
      level,
      parts.filter((_, j) => j !== i),
    );
    const with_ = reads(level, parts);
    if (without === 'locked' || with_ === 'locked') return true;
    return without.some((speed, k) => !speed || !sameFraction(speed, with_[k]!));
  });

/** Every chain there could be on a plate, on either tier and between any two holes. */
const everyChain = (level: Level): Chain[] =>
  ([0, 1] as Tier[]).flatMap((tier) =>
    level.holes.flatMap((_, from) => level.holes.map((_, to) => ({ tier, from, to })).slice(from + 1)),
  );

/** Every slot of the plate, empty or each size in turn, then no chain or each: slow, and too plain to be wrong. */
function brute(level: Level, most: number): string[] {
  const slots = level.holes.flatMap((_, hole) => (hole ? ([0, 1] as Tier[]).map((tier) => ({ hole, tier })) : []));
  const out: string[] = [];
  const chains = everyChain(level);
  const judge = (pieces: Piece[]) => {
    if (solved(level, pieces) && needed(level, pieces)) out.push(line(pieces));
  };
  const fill = (at: number, parts: Part[]) => {
    if (at === slots.length) {
      judge(parts);
      for (const chain of chains)
        if (held(level, [...parts, chain]) && !fits(level, parts, chain)) judge([...parts, chain]);
      return;
    }
    fill(at + 1, parts);
    if (parts.length >= most) return;
    for (const size of [1, 2, 3, 4] as Size[]) {
      const part = { ...slots[at], size };
      if (held(level, [...parts, part]) && !fits(level, parts, part)) fill(at + 1, [...parts, part]);
    }
  };
  fill(0, []);
  return out.sort();
}

/** A budget on a plate small enough to try every placing on. */
const square: Level = {
  id: 'square',
  name: 'Square',
  holes: [
    [0, 0],
    [2, 2],
    [2, 0],
    [0, 2],
  ] as Point[],
  dials: [{ hole: 1, want: fraction(1, 1), tier: 0, size: 1 }],
  middle: [1, 1],
  tray: { kind: 'budget', par: 3, cap: 5 },
  chains: 0,
  tells: '',
};

describe('the answers', () => {
  it.each(['four-holes', 'locked', 'two-on-one', 'turn-back'])('are those a brute force finds, on %s', (id) => {
    const level = named(id);
    const found = answers(level).map(line).sort();
    expect(found).toEqual(brute(level, 6));
    expect(found.length).toBeGreaterThan(0);
  });

  it('are those a brute force finds on a budget, a stack and a loop among them', () => {
    const found = answers(square).map(line).sort();
    expect(found).toEqual(brute(square, 5));
    expect(found.length).toBeGreaterThan(1);
  });

  it('have a stack in them where the level needs one', () => {
    const answer = wheelsOf(answers(named('four-holes'))[0]);
    expect(answer.map((p) => p.hole).length).toBeGreaterThan(new Set(answer.map((p) => p.hole)).size);
  });

  it('never hold a part that is not needed', () => {
    for (const level of [square, named('your-own-way'), named('twice-the-speed')])
      for (const answer of answers(level, 6)) expect(needed(level, answer), line(answer)).toBe(true);
  });

  it('never overdraw the tray', () => {
    for (const level of [named('twice-the-speed'), named('nothing-obvious'), named('turn-back')])
      for (const answer of answers(level)) expect(held(level, answer), line(answer)).toBe(true);
  });

  it('have no more parts than the most asked for, and never more than the cap', () => {
    expect(answers(square, 0)).toEqual([]);
    expect(answers(named('your-own-way'), 3).every((a) => a.length <= 3)).toBe(true);
    expect(answers(named('your-own-way'), 3).length).toBeGreaterThan(0);
    const tight: Level = { ...named('your-own-way'), tray: { kind: 'budget', par: 1, cap: 1 } };
    expect(answers(tight)).toEqual([]);
    expect(answers(tight, 5)).toEqual([]);
  });

  it('come once each, fewest parts first, each in a fixed order, the same every time', () => {
    const level = named('your-own-way');
    const found = answers(level).map(wheelsOf);
    expect(new Set(found.map(line)).size).toBe(found.length);
    const lengths = found.map((a) => a.length);
    expect(lengths).toEqual([...lengths].sort((a, b) => a - b));
    const key = (p: Part) => (p.hole * 2 + p.tier) * 10 + p.size;
    for (const a of found) expect(a.map(key)).toEqual(a.map(key).sort((x, y) => x - y));
    for (let i = 1; i < found.length; i++) {
      if (found[i].length !== found[i - 1].length) continue;
      const first = found[i].findIndex((p, k) => key(p) !== key(found[i - 1][k]));
      expect(key(found[i][first])).toBeGreaterThan(key(found[i - 1][first]));
    }
    expect(answers(level)).toEqual(found);
  });

  it('come once each where they can be put on in more orders than one', () => {
    // two dials on two sides of the spring, with a hole to each: either wheel may go on first
    const fork: Level = {
      ...square,
      holes: [
        [0, 0],
        [4, 0],
        [0, 4],
        [2, 0],
        [0, 2],
      ],
      dials: [1, 2].map((hole) => ({ hole, want: fraction(1, 1), tier: 0, size: 1 })),
    };
    expect(answers(fork, 2).map(line)).toEqual(['3.0.1 4.0.1']);
  });

  it('of one length are in the order of their parts, not the order they were come upon', () => {
    // the first wheel of the first is not one the spring turns by itself, and so it is come upon after the second
    const level: Level = {
      ...square,
      holes: [
        [0, 0],
        [4, 0],
        [0, 2],
        [2, 2],
        [2, 0],
        [4, 2],
      ],
      dials: [{ hole: 5, want: fraction(-1, 1), tier: 0, size: 1 }],
      middle: [2, 1],
    };
    expect(answers(level).map(line)).toEqual(['1.0.1 4.0.1', '2.0.1 3.0.1', '3.0.1 4.0.1']);
  });

  it('keep to the most asked for on a tray of parts too', () => {
    expect(answers(named('four-holes'), 1)).toEqual([]);
    expect(answers(named('four-holes'), 2)).toHaveLength(1);
  });

  it('offer no part that would be off the plate', () => {
    // moved across, the room ends short of the 2 that solves the first level
    const level: Level = { ...named('first-turn'), middle: [0, 0] };
    expect(answers(named('first-turn'))).toHaveLength(1);
    expect(answers(level)).toEqual([]);
  });
});

type Wheel = [hole: number, tier: Tier, size: Size];
type Link = [tier: Tier, from: number, to: number];
type Want = [n: number, d: number, tier: Tier, size: Size];

/**
 * Plates with a chain, and the one answer each that a separate, rough solver found.
 * The holes are the spring's, then a dial's for each wanted speed, then the rest.
 */
function chainLevel(
  name: string,
  holes: Point[],
  wants: Want[],
  middle: Point,
  sizes: Size[],
  wheels: Wheel[],
  [tier, from, to]: Link,
) {
  const level = readLevel({
    id: name,
    name,
    holes,
    dials: wants.map(([n, d, tier, size], i) => ({ hole: i + 1, want: { n, d }, tier, size })),
    middle,
    tray: { kind: 'parts', sizes },
    chains: 1,
  });
  const answer: Piece[] = [...wheels.map(([hole, tier, size]) => ({ hole, tier, size })), { tier, from, to }];
  return { name, level, answer };
}

// prettier-ignore
const CHAINED = [
  chainLevel('a chain straight to the dial', [[0, 0], [0, 5]], [[1, 1, 0, 1]], [0, 2.5], [1], [], [0, 0, 1]),
  chainLevel('from the spring', [[2, 1], [5, 6], [2, 3], [5, 3]], [[-2, 1, 1, 1]], [3.5, 3.5], [1, 2], [[3, 0, 1], [3, 1, 2]], [0, 0, 3]),
  chainLevel('to the dial', [[1, 2], [1, 8], [1, 5], [4, 2]], [[-1, 4, 1, 2]], [2.5, 5], [1, 2], [[3, 0, 2], [3, 1, 1]], [1, 1, 3]),
  chainLevel('two dials', [[0, 7], [0, 4], [3, 4], [3, 7], [0, 1]], [[-1, 1, 1, 1], [1, 1, 0, 1]], [1.5, 4], [2, 2], [[3, 0, 2], [3, 1, 2]], [1, 1, 3]),
  chainLevel('round a dial', [[4, 4], [1, 1], [1, 4], [4, 1], [1, 7]], [[1, 2, 1, 2], [-1, 2, 0, 2]], [2.5, 4], [1, 1], [[4, 0, 1], [4, 1, 1]], [1, 1, 4]),
  chainLevel('between two stacks', [[7, 2], [3, 7], [1, 1], [6, 7], [5, 2], [3, 2]], [[2, 1, 0, 1]], [4, 4], [1, 2, 2, 3, 3], [[3, 0, 2], [3, 1, 1], [5, 0, 3], [5, 1, 3]], [1, 3, 5]),
  chainLevel('three times', [[0, 4], [4, 0], [1, 0], [0, 2], [4, 4], [6, 4]], [[3, 1, 0, 1]], [3, 2], [1, 2, 2, 3], [[2, 0, 2], [2, 1, 2], [4, 0, 1], [4, 1, 3]], [0, 0, 4]),
];

/** Each piece of an answer goes on in the order it is listed in. */
function goesOn(level: Level, answer: readonly Piece[]): void {
  answer.forEach((piece, i) => expect(fits(level, answer.slice(0, i), piece), line(answer)).toBe(null));
}

describe('the answers with a chain', () => {
  it.each(CHAINED)('are the one the rough solver found, on $name', ({ level, answer }) => {
    const found = answers(level);
    expect(found.map(line)).toEqual([line(answer)]);
    // the wheels first, by hole and tier, and then the chain
    expect(found[0]).toEqual(answer);
    goesOn(level, found[0]);
    expect(solved(level, found[0])).toBe(true);
  });

  it.each(CHAINED)('are none without the chain, on $name', ({ level }) => {
    expect(answers({ ...level, chains: 0 })).toEqual([]);
  });

  it.each(CHAINED.slice(0, 4))('are those a brute force finds, on $name', ({ level }) => {
    expect(answers(level).map(line).sort()).toEqual(brute(level, 6));
  });

  it('are those a brute force finds on a budget, with and without the chain in them', () => {
    const level: Level = {
      ...square,
      holes: [
        [0, 0],
        [-2, -2],
        [-2, 0],
        [-2, 2],
        [0, 2],
      ],
      dials: [{ hole: 1, want: fraction(1, 1), tier: 1, size: 1 }],
      middle: [0, 0],
      tray: { kind: 'budget', par: 3, cap: 4 },
      chains: 1,
    };
    const found = answers(level);
    expect(found.map(line).sort()).toEqual(brute(level, 4));
    const chained = found.filter((a) => a.some(isChain));
    expect(chained.length).toBeGreaterThan(1);
    expect(chained.length).toBeLessThan(found.length);
    for (const a of found) {
      goesOn(level, a);
      expect(needed(level, a), line(a)).toBe(true);
      expect(a.filter(isChain).length).toBeLessThanOrEqual(1);
    }
    // fewest wheels first, whatever chains there are, then by the wheels
    const key = (a: Piece[]) => [wheelsOf(a).length, ...wheelsOf(a).map((p) => (p.hole * 2 + p.tier) * 10 + p.size)];
    const before = (a: number[], b: number[]) => {
      const i = a.findIndex((v, k) => v !== b[k]);
      return i >= 0 && a[i] < b[i];
    };
    for (let i = 1; i < found.length; i++)
      expect(before(key(found[i - 1]), key(found[i])), `${line(found[i - 1])} then ${line(found[i])}`).toBe(true);
    expect(answers(level)).toEqual(found);
  });

  it('count wheels only against the most asked for, and against the cap', () => {
    const [{ level }, reach] = CHAINED;
    expect(answers(level, 0)).toHaveLength(1);
    expect(answers({ ...reach.level, tray: { kind: 'budget', par: 2, cap: 2 } })).toHaveLength(1);
    expect(answers(reach.level, 1)).toEqual([]);
    expect(answers(reach.level, 2)).toHaveLength(1);
  });

  it('hold no chain where the level has none', () => {
    for (const level of [square, named('four-holes')]) expect(answers(level).flatMap(chainsOf)).toEqual([]);
  });
});

describe('the answers with a dial that has two wheels', () => {
  const NAMES = ['halfway', 'against', 'pulled-apart', 'one-alone'];
  // prettier-ignore
  const FOUND: Record<string, string> = {
    halfway: line([{ hole: 2, tier: 0, size: 2 }, { hole: 2, tier: 1, size: 1 }]),
    against: line([{ hole: 2, tier: 0, size: 1 }, { hole: 2, tier: 1, size: 1 }, { hole: 3, tier: 0, size: 1 }]),
    'pulled-apart': line([{ hole: 2, tier: 0, size: 1 }, { hole: 2, tier: 1, size: 1 }, { hole: 3, tier: 0, size: 2 }, { tier: 1, from: 1, to: 2 }]),
    'one-alone': line([{ hole: 2, tier: 0, size: 1 }, { hole: 2, tier: 1, size: 2 }, { hole: 3, tier: 0, size: 1 }]),
  };

  it.each(NAMES)('are the one the rough solver found, on %s, and what a brute force finds', (name) => {
    const level = named(name);
    const found = answers(level);
    expect(found.map(line)).toEqual([FOUND[name]]);
    goesOn(level, found[0]);
    expect(brute(level, 4)).toEqual([FOUND[name]]);
  });

  it('are those a brute force finds on a budget, by one of its wheels, by the other and by both', () => {
    const base = named('against');
    const turned = (answer: readonly Piece[]) => {
      const turning = speeds(level, answer);
      return turning === 'locked' ? '' : `${turning[1] ? 'lower' : ''}${turning[4] ? 'upper' : ''}`;
    };
    // whichever is asked for, so that each way of coming by a speed is there
    const ways = new Set<string>();
    const level: Level = { ...base, tray: { kind: 'budget', par: 3, cap: 4 }, chains: 1 };
    // prettier-ignore
    for (const [n, d] of [[-1, 3], [-1, 2], [1, 6], [1, 2]]) {
      const wanting: Level = { ...level, dials: [{ ...base.dials[0], want: fraction(n, d) }] };
      const found = answers(wanting);
      expect(found.map(line).sort(), `${n}/${d}`).toEqual(brute(wanting, 4));
      for (const a of found) {
        goesOn(wanting, a);
        expect(needed(wanting, a), line(a)).toBe(true);
        ways.add(turned(a));
      }
    }
    expect([...ways].sort()).toEqual(['lower', 'lowerupper', 'upper']);
  });
});
