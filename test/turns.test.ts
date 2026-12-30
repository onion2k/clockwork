/**
 * Two wheels that tick and have to take turns (`plans/shifting.md`, the goats): what a level says of it, what fits, what
 * turns, and what solves it. How they turn is held by `turns-motion.test.ts`, and the game's side by `turns-game.test.ts`.
 */
import { describe, expect, it } from 'vitest';
import { homeAgain, luck, needless, unmet } from '../scripts/levels';
import { deadEnd, learnt } from '../src/gold';
import { steps } from '../src/hint';
import { readLevel, type Level, type Size, type Tier } from '../src/level';
import { asSaved, fromSaved, memoryStore, Progress, type SavedPiece } from '../src/progress';
import { seeded } from '../src/random';
import { answers } from '../src/solve';
import {
  allRight,
  facesOf,
  fits,
  isChain,
  same,
  solved,
  speeds,
  wanted,
  without,
  type Part,
  type Piece,
} from '../src/train';
import { chain, on } from './helpers';
import { TURNS } from './plates';

const stepper = (hole: number, faces?: 0 | 1): Part => ({
  hole,
  tier: 1,
  size: 2,
  ticks: true,
  ...(faces !== undefined && { faces }),
});
const [FOUR, BELT, CHAIN] = TURNS;
/** The only answer of the simplest: a 2 either side of the spring, and a stepper on each. */
const ANSWER = [on(3, 0, 2), on(4, 0, 2), stepper(3), stepper(4)];

const raw = (more: object = {}, dials: object[] = []) => ({
  id: 'two',
  name: 'Two',
  holes: FOUR.holes,
  dials: dials.length ? dials : FOUR.dials,
  middle: [2, 0],
  tray: { kind: 'parts', sizes: [2, 2] },
  steps: 2,
  ...more,
});

describe('a level with two steppers', () => {
  it('has two dials that tick alike', () => {
    expect(readLevel(raw()).steps).toBe(2);
    const [a, b] = FOUR.dials;
    expect(() => readLevel(raw({}, [a]))).toThrow(/^level two: it has two steppers, and not two dials to take turns$/);
    expect(() => readLevel(raw({}, [a, b, { ...b, hole: 3 }]))).toThrow(/not two dials/);
    expect(() => readLevel(raw({}, [a, { hole: 2, want: b.want, tier: 1, size: 2 }]))).toThrow(
      /a dial that does not tick/,
    );
    expect(() => readLevel(raw({}, [a, { ...b, beat: { n: 2, d: 1 } }]))).toThrow(/tick at two beats/);
  });

  it('has no spring that waits, and no speed back', () => {
    expect(() => readLevel(raw({ waits: true }))).toThrow(/spring waits/);
    const [a, b] = FOUR.dials;
    expect(() => readLevel(raw({}, [{ ...a, back: { n: -1, d: 4 } }, b]))).toThrow(/speed back/);
  });
});

describe('what fits beside two', () => {
  /** A 2 under each, and between the two holes above them a third, a wheel in which would be in the teeth of both. */
  const near: Level = {
    ...FOUR,
    holes: [
      [3, 0],
      [0, 3],
      [0, -3],
      [0, 0],
      [3, 3],
      [0, -1],
    ],
    dials: [],
    middle: [1, 0],
    tray: { kind: 'parts', sizes: [2, 2, 1, 1] },
  };
  const under = [on(1, 0, 2), on(2, 0, 2)],
    between = on(3, 1, 1);

  it('is no wheel in the teeth of both, whichever goes on last', () => {
    expect(fits(near, [...under, stepper(1), stepper(2)], between)).toBe('two steppers');
    expect(fits(near, [...under, stepper(1), between], stepper(2))).toBe('two steppers');
    expect(fits(near, [...under, stepper(1)], between)).toBe(null);
    // one that has its wheel already says that, of a second that is in the teeth of no other stepper
    expect(fits(near, [...under, stepper(1), between], on(4, 1, 1))).toBe('stepper full');
  });

  it('is no stepper in the teeth of the other', () => {
    expect(fits(near, [on(1, 0, 2), on(5, 0, 2), stepper(1)], stepper(5))).toBe('two steppers');
  });
});

describe('what two turn', () => {
  it('is told apart, and locks where it meets', () => {
    const turning = speeds(FOUR, ANSWER);
    if (turning === 'locked') throw new Error('locked');
    expect([turning[1]?.by, turning[2]?.by]).toEqual([3, 4]);
    // the two dials' holes, and a wheel and a chain that join what one turns to what the other does, at the same speed
    const joined: Level = { ...FOUR, chains: 1 };
    expect(speeds(joined, [...ANSWER, chain(1, 2, 1)])).toBe('locked');
    // as one stepper's two routes to a wheel do not
    expect(speeds({ ...joined, steps: 1 }, [on(3, 0, 2), stepper(3)])).not.toBe('locked');
  });

  it('says nothing of whose it is on a level with one', () => {
    const turning = speeds({ ...FOUR, steps: 1 }, ANSWER.slice(0, 3));
    if (turning === 'locked') throw new Error('locked');
    expect(turning[1]).not.toHaveProperty('by');
  });
});

describe('what solves it', () => {
  it('is every dial right and the two taking turns', () => {
    for (const [a, b] of [
      [0, 1],
      [1, 0],
    ] as const) {
      const placed = [on(3, 0, 2), on(4, 0, 2), stepper(3, a), stepper(4, b)];
      expect([allRight(FOUR, placed), solved(FOUR, placed)]).toEqual([true, true]);
    }
    for (const faces of [0, 1] as const) {
      const placed = [on(3, 0, 2), on(4, 0, 2), stepper(3, faces), stepper(4, faces)];
      expect([allRight(FOUR, placed), solved(FOUR, placed)]).toEqual([true, false]);
    }
    // as their holes have them, three and four go different ways
    expect([facesOf(stepper(3)), facesOf(stepper(4)), solved(FOUR, ANSWER)]).toEqual([1, 0, true]);
    expect(allRight(FOUR, ANSWER.slice(0, 3))).toBe(false);
  });

  it('is not one stepper for both dials, which no tap would part', () => {
    // the dials in each other's line: a chain round them, both turned by the one stepper
    const one: Level = { ...FOUR, chains: 1 };
    const placed = [on(3, 0, 2), stepper(3), chain(1, 2, 1)];
    const turning = speeds(one, placed);
    if (turning === 'locked') throw new Error('locked');
    expect([turning[1]?.by, turning[2]?.by]).toEqual([3, 3]);
    expect([allRight(one, placed), solved(one, placed)]).toEqual([false, false]);
    expect(wanted(one, placed).never).toBe(true);
    expect(deadEnd(one, placed)).toBe(true);
  });

  it('is not never where the two have a stepper each', () => {
    expect(wanted(FOUR, ANSWER).never).toBe(false);
  });
});

const line = (pieces: readonly Piece[]) =>
  pieces
    .map((p) => (isChain(p) ? `chain.${p.tier}.${p.from}.${p.to}` : `${p.hole}.${p.tier}.${p.size}.${!!p.ticks}`))
    .sort()
    .join(' ');

/** Whether the tray holds these. */
function held(level: Level, pieces: readonly Piece[]): boolean {
  if (pieces.filter(isChain).length > level.chains) return false;
  const wheels = pieces.filter((p): p is Part => !isChain(p));
  if (wheels.filter((w) => w.ticks).length > level.steps) return false;
  const left = level.tray.kind === 'parts' ? [...level.tray.sizes] : [];
  return wheels
    .filter((w) => !w.ticks)
    .every(({ size }) => {
      const i = left.indexOf(size);
      if (i < 0) return false;
      left.splice(i, 1);
      return true;
    });
}

/** Every set of pieces that fits, kept if it is right with nothing in it that could be left out. */
function every(level: Level): string[] {
  const all: Piece[] = [];
  for (const tier of [0, 1] as Tier[])
    level.holes.forEach((_, hole) => {
      for (const size of [1, 2, 3, 4] as Size[]) all.push({ hole, tier, size });
    });
  level.holes.forEach((_, hole) => all.push(stepper(hole)));
  if (level.chains)
    for (const tier of [0, 1] as Tier[])
      level.holes.forEach((_, from) =>
        level.holes.forEach((_, to) => {
          if (from < to) all.push(chain(from, to, tier));
        }),
      );
  const found: string[] = [];
  // in this order a set is made once, and every piece goes on after what it needs
  const grow = (placed: Piece[], next: number) => {
    if (speeds(level, placed) === 'locked') return;
    if (allRight(level, placed) && placed.every((p) => !allRight(level, without(placed, p)))) found.push(line(placed));
    for (let i = next; i < all.length; i++) {
      const piece = all[i];
      if (held(level, [...placed, piece]) && !fits(level, placed, piece)) grow([...placed, piece], i + 1);
    }
  };
  grow([], 0);
  return found.sort();
}

describe('the solver', () => {
  it('finds each test plate’s one answer, with two steppers in it', () => {
    for (const level of TURNS) {
      const found = answers(level);
      expect(found, level.id).toHaveLength(1);
      expect(
        found[0].filter((p) => !isChain(p) && p.ticks),
        level.id,
      ).toHaveLength(2);
      expect(found[0].some((p) => 'faces' in p)).toBe(false);
      expect(allRight(level, found[0]), level.id).toBe(true);
    }
    expect(answers(FOUR)).toEqual([ANSWER]);
    expect(TURNS.filter((l) => l.chains).map((l) => l.crossed)).toEqual([true, false]);
    // two different speeds, which beat alike
    expect(BELT.dials.map((d) => `${d.want.n}/${d.want.d}`)).toEqual(['-1/4', '1/2']);
  });

  it('misses none that trying every train finds, and finds each once', { timeout: 120_000 }, () => {
    for (const level of TURNS) {
      const found = answers(level).map(line).sort();
      expect(found, level.id).toEqual(every(level));
    }
  });

  it('and on plates of more holes than their answers want, with more in the tray', { timeout: 180_000 }, () => {
    const spare: Level[] = [
      { ...FOUR, id: 'spare-four', tray: { kind: 'parts', sizes: [1, 2, 2, 2] }, chains: 1 },
      {
        ...FOUR,
        id: 'spare-holes',
        holes: [...FOUR.holes, [3, 0], [-3, 0]],
        tray: { kind: 'parts', sizes: [1, 1, 2, 2] },
      },
    ];
    for (const level of spare) {
      const found = answers(level).map(line).sort();
      expect(found.length, level.id).toBeGreaterThan(0);
      expect(new Set(found).size).toBe(found.length);
      expect(found, level.id).toEqual(every(level));
    }
  });
});

describe('a hint', () => {
  it('is the turn of the stepper in the higher hole, where that is all that is left', () => {
    const placed = [on(3, 0, 2), on(4, 0, 2), stepper(4, 1), stepper(3, 1)];
    expect(steps(FOUR, placed, [ANSWER])).toEqual([{ do: 'turn', part: stepper(4, 1) }]);
    expect(steps(FOUR, ANSWER, [ANSWER])).toEqual([]);
  });

  it('comes after the pieces, from a plate where one already goes the other way', () => {
    const placed = [on(3, 0, 2), stepper(3, 0)];
    const out = steps(FOUR, placed, [ANSWER]);
    expect(out.map((s) => s.do)).toEqual(['add', 'add', 'turn']);
  });

  it('takes off first a wheel that is in the teeth of either stepper, where the answer’s wheel is to be', () => {
    // the dials out of the way, so that what is in the teeth of the second stepper is the player's to put there
    const level: Level = {
      ...FOUR,
      holes: [
        [0, 0],
        [9, 9],
        [9, -9],
        [0, 3],
        [0, -3],
        [-3, -3],
        [3, -3],
        [3, 0],
      ],
      dials: FOUR.dials.map((d) => ({ ...d })),
      middle: [0, 0],
      tray: { kind: 'parts', sizes: [2, 2, 1, 1, 1] },
    };
    const answer = [on(3, 0, 2), on(4, 0, 2), on(5, 1, 1), stepper(3), stepper(4)];
    const stray = on(6, 1, 1),
      idle = on(7, 0, 1);
    const placed = [idle, on(4, 0, 2), stepper(4), stray];
    placed.forEach((piece, i) => expect(fits(level, placed.slice(0, i), piece), JSON.stringify(piece)).toBe(null));
    expect(steps(level, placed, [answer]).find((s) => s.do === 'lift')).toEqual({ do: 'lift', part: stray });
  });
});

describe('a dead end', () => {
  const both = [on(3, 0, 2), on(4, 0, 2), stepper(3, 0), stepper(4, 0)];

  it('is every dial right and both going at once, with all that is in the answer right', () => {
    expect(deadEnd(FOUR, both)).toBe(true);
    expect(learnt(both, [], [ANSWER]).filter((p) => both.some((q) => same(p, q)))).toHaveLength(4);
    expect(deadEnd(FOUR, ANSWER)).toBe(false);
    expect(deadEnd(FOUR, both.slice(0, 3))).toBe(false);
  });
});

describe('the save', () => {
  it('keeps which way a stepper faces, and reads the old shape and a wrong one as no way said', () => {
    expect(asSaved(stepper(3, 0))).toEqual(['step', 3, 0]);
    expect(asSaved(stepper(3))).toEqual(['step', 3]);
    expect(fromSaved(['step', 3, 0])).toEqual(stepper(3, 0));
    expect(fromSaved(['step', 3])).toEqual(stepper(3));
    expect(fromSaved(['step', 3, 7] as unknown as SavedPiece)).toEqual(stepper(3));
    const plates = {
      a: [
        ['step', 3, 1],
        ['step', 4, 'x'],
      ],
    };
    expect(new Progress(memoryStore(JSON.stringify({ plates }))).save.plates.a).toEqual(plates.a);
  });
});

describe('a longer train past each stepper', () => {
  it('is found, though its last wheel goes on with both steppers there and is no more than the tray holds', () => {
    const far = readLevel({
      id: 'far',
      name: 'Far',
      holes: [
        [0, 0],
        [3, 1],
        [-3, -1],
        [0, 3],
        [0, -3],
        [3, 3],
        [-3, -3],
      ],
      middle: [0, 0],
      dials: [1, 2].map((hole) => ({ hole, tier: 1, size: 1, want: { n: -1, d: 2 }, beat: { n: 1, d: 1 } })),
      tray: { kind: 'parts', sizes: [2, 2, 1, 1] },
      steps: 2,
    });
    const answer = [on(3, 0, 2), on(4, 0, 2), on(5, 1, 1), on(6, 1, 1), stepper(3), stepper(4)];
    const sorted = (pieces: readonly object[]) => pieces.map((p) => JSON.stringify(p)).sort();
    expect(answers(far).map(sorted)).toContainEqual(sorted(answer));
  });
});

describe('the levels gate', () => {
  it('passes a plate where a whole wheel can be tried for either dial, and seen never to wait', () => {
    for (const level of TURNS) expect(needless(level), level.id).toEqual([]);
    expect(homeAgain(TURNS)).toEqual([]);
  });

  it('refuses one where whole wheels only turn a dial the wrong way, or cannot reach it, naming the dial', () => {
    const said = (at: string) =>
      `odd: no train of whole wheels turns the dial at ${at} the way it should go, so that nothing shows why it should wait`;
    // the first of the two asked to go the other way, which on this plate only what ticks could be thought to do
    const [first, second] = FOUR.dials;
    expect(needless(readLevel(raw({ id: 'odd' }, [{ ...first, want: { n: -1, d: 4 } }, second])))).toEqual([
      said('4,3'),
    ]);
    // and a tray with one wheel, which has either dial turned by what ticks on it, and by nothing whole
    expect(needless(readLevel(raw({ id: 'odd', tray: { kind: 'parts', sizes: [2] } })))).toEqual([
      said('4,3'),
      said('4,-3'),
    ]);
  });

  it('refuses one where whole wheels never have both going at once, but for the one that says how it is played', () => {
    const [, belt] = TURNS;
    expect(unmet(belt)).toEqual([]);
    // two whole wheels are all that this one has, and they are what the steppers go on
    const why = 'no train of whole wheels has both its dials going at once, so that nobody is seen to meet';
    expect(unmet({ ...FOUR, tells: '' })).toEqual([`${FOUR.id}: ${why}`]);
    expect(unmet({ ...FOUR, tells: 'Take turns' })).toEqual([]);
    // and a level that has nothing to take turns is asked nothing
    expect(unmet({ ...FOUR, steps: 0, tells: '' })).toEqual([]);
  });

  it('puts on up to two at random, and counts every dial right as solved', () => {
    const share = luck(FOUR, 2000, seeded(3));
    expect(share).toBeGreaterThan(0);
    expect(share).toBeLessThan(1);
  });
});

describe('the belt and chain plates', () => {
  it('are solved by their answers where the two face apart', () => {
    for (const level of [BELT, CHAIN]) {
      const [answer] = answers(level);
      const faced = (a: 0 | 1, b: 0 | 1) => {
        let n = 0;
        return answer.map((p) => (!isChain(p) && p.ticks ? { ...p, faces: n++ ? b : a } : p));
      };
      expect([solved(level, faced(0, 1)), solved(level, faced(1, 1))], level.id).toEqual([true, false]);
    }
  });
});
