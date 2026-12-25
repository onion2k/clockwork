/** The rules of a train of wheels, each with a case that goes wrong if the rule is taken out. */
import { describe, expect, it } from 'vitest';
import { fraction, type Dial, type Level, type Point, type Size } from '../src/level';
import { seeded } from '../src/random';
import {
  axleOf,
  chainsOf,
  fits,
  fixed,
  GAP,
  handOf,
  isChain,
  meshes,
  ROOM_H,
  ROOM_W,
  runs,
  solved,
  speeds,
  stands,
  wheelsOf,
  type Chain,
  type Part,
  type Piece,
  type Tier,
} from '../src/train';

/** A plate with these holes, the spring's first. A test says where its middle is only where the room matters. */
const plate = (holes: Point[], dials: Dial[] = [], middle: Point = [2, 2]): Level => ({
  id: 'test',
  name: 'Test',
  holes,
  dials,
  middle,
  tray: { kind: 'parts', sizes: [1] },
  chains: 1,
  tells: '',
});

/** A dial on a 1 on the lower tier, unless a test says otherwise. */
const dial = (hole: number, n: number, d: number, tier: Tier = 0, size: Size = 1): Dial => ({
  hole,
  want: fraction(n, d),
  tier,
  size,
});
/** One with two wheels, the first on the lower tier and the second over it. */
const both = (hole: number, n: number, d: number, size: Size, over: Size): Dial => ({
  ...dial(hole, n, d, 0, size),
  over,
});
const on = (hole: number, size: Size, tier: Tier = 0): Part => ({ hole, size, tier });

/** Each part fits, one after another. */
function allFit(level: Level, parts: Part[]): void {
  parts.forEach((p, i) => expect(fits(level, parts.slice(0, i), p), `part ${i}`).toBe(null));
}

/** Four holes: 1 is the dial, on an upper 3, and 2 and 3 are free. */
const five = plate(
  [
    [0, 0],
    [3, 4],
    [3, 0],
    [0, 4],
  ],
  [dial(1, 1, 6, 1, 3)],
);
const fiveAnswer = [on(2, 2), on(2, 1, 1)];
/** The same holes with no dial, so that a wheel may go in any. */
const bareFive: Level = { ...five, dials: [] };

/** Four holes the other way about: the dial is at 0,4, in hole 1, on an upper 3. */
const six = plate(
  [
    [0, 0],
    [0, 4],
    [3, 0],
    [3, 4],
  ],
  [dial(1, 1, 3, 1, 3)],
  [1, 2],
);
const sixAnswer = [on(2, 2), on(2, 2, 1)];
const bareSix: Level = { ...six, dials: [] };

/** A spring and one other hole, this far off, with the middle half way so that both wheels have room. */
const pair = (x: number, y: number) =>
  plate(
    [
      [0, 0],
      [x, y],
    ],
    [],
    [x / 2, y / 2],
  );

/** A hole this far from the middle of the room, with the spring too far off to be in the way. */
const off = (x: number, y: number, middle: Point = [20, 20]) =>
  plate(
    [
      [0, 0],
      [20 + x, 20 + y],
    ],
    [],
    middle,
  );

describe('wheels that mesh', () => {
  const level = plate([
    [0, 0],
    [3, 0],
    [0, 3],
    [3, 4],
    [4, 4],
  ]);

  it('are on one tier, with their holes exactly the two sizes apart, along a row, a column or a 3-4-5', () => {
    expect(meshes(level, on(0, 1), on(1, 2))).toBe(true);
    expect(meshes(level, on(0, 1), on(2, 2))).toBe(true);
    expect(meshes(level, on(0, 2), on(3, 3))).toBe(true);
    expect(meshes(level, on(0, 2, 1), on(3, 3, 1))).toBe(true);
  });

  it('do not mesh from one tier to the other', () => {
    expect(meshes(level, on(0, 1), on(1, 2, 1))).toBe(false);
  });

  it('do not mesh a little nearer or further, nor along a slant that is not whole', () => {
    expect(meshes(level, on(0, 1), on(1, 1))).toBe(false);
    expect(meshes(level, on(0, 2), on(1, 2))).toBe(false);
    // 4,4 is 5.66 away
    expect(meshes(level, on(0, 3), on(4, 3))).toBe(false);
  });
});

describe('the speeds of a train', () => {
  const row = plate([
    [0, 0],
    [3, 0],
    [5, 0],
  ]);

  it('turns the spring at 1 with nothing placed, and nothing else', () => {
    expect(speeds(row, [])).toEqual([fraction(1, 1), null, null]);
  });

  it('turns a driven wheel the other way, at driver size over driven size', () => {
    expect(speeds(row, [on(1, 2)])).toEqual([fraction(1, 1), fraction(-1, 2), null]);
    // and the next turns it back: the 2 drives a 1 at twice its own speed
    const longer = plate([
      [0, 0],
      [3, 0],
      [6, 0],
    ]);
    expect(speeds(longer, [on(1, 2), on(2, 1)])).toEqual([fraction(1, 1), fraction(-1, 2), fraction(1, 1)]);
  });

  it('turns the two wheels of one axle together', () => {
    allFit(five, fiveAnswer);
    expect(speeds(five, fiveAnswer)).toEqual([fraction(1, 1), fraction(1, 6), fraction(-1, 2), null]);
  });

  it('turns a dial by the wheel that is under it from the start', () => {
    allFit(six, sixAnswer);
    expect(speeds(six, sixAnswer)).toEqual([fraction(1, 1), fraction(1, 3), fraction(-1, 2), null]);
  });

  it('leaves standing what the spring does not reach, meshing or not', () => {
    const level = plate([
      [0, 0],
      [10, 10],
      [13, 10],
    ]);
    expect(speeds(level, [on(1, 1), on(2, 2)])).toEqual([fraction(1, 1), null, null]);
  });

  it('locks where two routes give one axle different speeds', () => {
    // 2 at 3,0 and 3 at 0,4 both mesh with the spring, and with each other
    const both = [on(2, 2), on(1, 3)];
    allFit(bareSix, both);
    expect(speeds(bareSix, both)).toBe('locked');
    // and as much so where one of the two is a dial's own
    const own: Level = { ...six, dials: [dial(1, 1, 3, 0, 3)] };
    expect(speeds(own, [on(2, 2)])).toBe('locked');
  });

  it("cannot have a 2 at 3,4 and a 3 at 0,4 on one tier, a dial's or not: they hit", () => {
    expect(fits(bareSix, [on(2, 2), on(3, 2)], on(1, 3))).toBe('hits a wheel');
    expect(fits(bareSix, [on(2, 2), on(1, 3)], on(3, 2))).toBe('hits a wheel');
    expect(fits(six, [on(2, 2)], on(3, 2, 1))).toBe('hits a wheel');
    expect(fits(six, [on(2, 2)], on(3, 2))).toBe(null);
  });

  it('does not lock a square of wheels whose two routes agree', () => {
    const square = plate(
      [
        [0, 0],
        [2, 0],
        [2, 2],
        [0, 2],
      ],
      [],
      [1, 1],
    );
    const ring = [on(1, 1), on(2, 1), on(3, 1)];
    allFit(square, ring);
    expect(speeds(square, ring)).toEqual([fraction(1, 1), fraction(-1, 1), fraction(1, 1), fraction(-1, 1)]);
  });

  it('locks nothing with a clash the spring does not reach', () => {
    const level = plate([
      [0, 0],
      [10, 10],
      [13, 10],
      [10, 14],
    ]);
    expect(speeds(level, [on(1, 1), on(2, 2), on(3, 3)])).toEqual([fraction(1, 1), null, null, null]);
  });
});

describe('a solved level', () => {
  it('has its dial at the wanted speed', () => {
    expect(solved(five, fiveAnswer)).toBe(true);
    expect(solved(six, sixAnswer)).toBe(true);
  });

  it('is not one whose dial stands still, or turns at another speed', () => {
    expect(solved(five, [])).toBe(false);
    expect(solved(five, fiveAnswer.slice(0, 1))).toBe(false);
    expect(solved({ ...five, dials: [dial(1, -1, 6, 1, 3)] }, fiveAnswer)).toBe(false);
  });

  it('needs every dial, not just one', () => {
    // a 1 beyond the dial, on its tier, that the dial's own wheel turns
    const two = (n: number, d: number) => plate([...five.holes, [3, 8]], [...five.dials, dial(4, n, d, 1, 1)], [2, 4]);
    expect(solved(two(-1, 2), fiveAnswer)).toBe(true);
    expect(solved(two(1, 2), fiveAnswer)).toBe(false);
    // and one that nothing turns
    const still = plate([...five.holes, [10, 10]], [...five.dials, dial(4, 1, 1)]);
    expect(solved(still, fiveAnswer)).toBe(false);
  });

  it('is never a locked one', () => {
    const own: Level = { ...six, dials: [dial(1, -1, 3, 0, 3)] };
    expect(solved(own, [])).toBe(true);
    expect(solved(own, [on(2, 2)])).toBe(false);
  });

  it('may have spare wheels on it that turn nothing', () => {
    const level = plate([...five.holes, [10, 10]], [...five.dials]);
    expect(solved(level, [...fiveAnswer, on(4, 2)])).toBe(true);
  });
});

describe('a dial with two wheels', () => {
  // off one stack at 0,4: a 1 over the dial's upper 3, and by way of the 1 between them, its lower 1
  const level = plate(
    [
      [2, 4],
      [0, 0],
      [0, 4],
      [0, 2],
    ],
    [both(1, -1, 3, 1, 3)],
    [1, 2],
  );
  const low = [on(2, 1), on(3, 1)],
    high = [on(2, 1), on(2, 1, 1)];
  const hand = (at: Level, pieces: readonly Piece[]) => {
    const turning = speeds(at, pieces);
    return turning === 'locked' ? turning : handOf(at, turning, at.dials[0]);
  };

  it('has both of them from the start, and they are the level’s', () => {
    expect(fixed(level)).toEqual([{ hole: 0, tier: 0, size: 1 }, level.dials[0], { hole: 1, tier: 1, size: 3 }]);
    for (const tier of [0, 1] as const) expect(fits(level, [], on(1, 1, tier))).toBe('the dial');
  });

  it('turns them apart: the upper has an axle of its own, after the holes', () => {
    const [still, one] = [null, fraction(1, 1)];
    expect(speeds(level, [])).toEqual([one, still, still, still, still]);
    expect(speeds(level, low)).toEqual([one, fraction(-1, 1), fraction(-1, 1), one, still]);
    expect(speeds(level, high)).toEqual([one, still, fraction(-1, 1), still, fraction(1, 3)]);
    // with one wheel it has the one axle, whichever tier that is on
    expect(speeds({ ...level, dials: [dial(1, 1, 1, 1, 3)] }, high)).toEqual([
      one,
      fraction(1, 3),
      fraction(-1, 1),
      still,
    ]);
  });

  it('counts the holes of the dials before it that have two, and only those', () => {
    const three = plate(
      [
        [0, 0],
        [9, 0],
        [18, 0],
        [27, 0],
        [30, 0],
      ],
      [both(3, 1, 1, 1, 2), dial(2, 1, 1, 1), both(1, 1, 1, 1, 2)],
    );
    expect(speeds(three, [])).toHaveLength(7);
    // an upper 1 beside the first of them is turned by nothing, and turns nothing
    expect(speeds(three, [on(4, 1, 1)])).toEqual([fraction(1, 1), null, null, null, null, null, null]);
  });

  it('has a hand at half the sum of their speeds, each with its way round', () => {
    expect(hand(level, [...low, on(2, 1, 1)])).toEqual(fraction(-1, 3));
    // both the one way: off a 2 with a 1 on it, a lower 2 and an upper 3
    const along = plate(
      [
        [0, 4],
        [3, 0],
        [3, 4],
      ],
      [both(1, 1, 3, 2, 3)],
    );
    expect(hand(along, [on(2, 2), on(2, 1, 1)])).toEqual(fraction(1, 3));
  });

  it('has one that stands still count as nothing, and stands itself where both do', () => {
    expect(hand(level, low)).toEqual(fraction(-1, 2));
    expect(hand(level, high)).toEqual(fraction(1, 6));
    expect(hand(level, [])).toBe(null);
  });

  it('has an axle to its upper wheel after the holes, and a second such dial the next', () => {
    const pair = plate(
      [
        [3, 3],
        [0, 0],
        [6, 6],
        [6, 0],
      ],
      [both(1, 1, 1, 2, 1), { hole: 3, want: fraction(1, 1), tier: 1, size: 1 }, both(2, 1, 1, 2, 1)],
    );
    const at = (hole: number) => ([0, 1] as const).map((tier) => axleOf(pair, { hole, tier }));
    expect([0, 1, 2, 3].map(at)).toEqual([
      [0, 0],
      [1, 4],
      [2, 5],
      [3, 3],
    ]);
    expect(speeds(pair, [])).toHaveLength(6);
  });

  it('has a hand that stands where they go equal and opposite ways', () => {
    // the stack at 0,4 is a 1 with a 2 on it: the 2 turns the dial's upper 2 back, and the 1 turns its lower 1 on
    const even = plate(
      [
        [4, 4],
        [0, 0],
        [0, 4],
        [0, 2],
        [2, 4],
      ],
      [both(1, 1, 1, 1, 2)],
    );
    const placed = [on(4, 1), on(2, 1), on(3, 1), on(2, 2, 1)];
    allFit(even, placed);
    expect(speeds(even, placed)).toEqual([1, 1, 1, -1, -1, -1].map((n) => fraction(n, 1)));
    expect(hand(even, placed)).toBe(null);
    expect(solved(even, placed)).toBe(false);
  });

  it('is solved by its hand, and not by either wheel', () => {
    const answer = [...low, on(2, 1, 1)];
    const wanting = (n: number, d: number): Level => ({ ...level, dials: [both(1, n, d, 1, 3)] });
    expect(solved(level, answer)).toBe(true);
    for (const [n, d] of [
      [-1, 1],
      [1, 3],
      [1, 6],
      [-1, 2],
    ])
      expect(solved(wanting(n, d), answer), `${n}/${d}`).toBe(false);
    // a wheel that stands still is as good as any other, where the half of one is what is wanted
    expect(solved(wanting(-1, 2), low)).toBe(true);
    expect(solved(level, low)).toBe(false);
  });

  it('locks nothing by turning its two at different speeds, which one axle could not', () => {
    const answer = [...low, on(2, 1, 1)];
    expect(speeds(level, answer)).not.toBe('locked');
    expect(speeds({ ...level, dials: [] }, [...answer, on(1, 1), on(1, 3, 1)])).toBe('locked');
  });

  it('is locked where two ways to one of them disagree, however free the other is', () => {
    // the spring's, a 2 and the dial's lower 3 are all in each other's teeth
    const own: Level = { ...six, dials: [both(1, -1, 6, 3, 1)] };
    expect(solved(own, [])).toBe(true);
    expect(speeds(own, [on(2, 2)])).toBe('locked');
    expect(solved(own, [on(2, 2)])).toBe(false);
  });

  it('cannot have wheels that would not stand, the upper no more than the lower', () => {
    expect(stands(level)).toBe(null);
    // an upper 3 two from the spring covers its axle, and a lower 3 there runs into its wheel
    const near = (size: Size, over: Size) =>
      plate(
        [
          [0, 0],
          [0, 3],
        ],
        [both(1, 1, 1, size, over)],
      );
    expect(stands(near(1, 2))).toBe(null);
    expect(stands(near(1, 3))).toBe('covers an axle');
    expect(stands(near(3, 1))).toBe('hits a wheel');
  });

  it('may have a chain round either, as any dial’s wheel may', () => {
    const at = plate(
      [
        [0, 0],
        [0, 6],
        [4, 0],
        [4, 6],
      ],
      [both(1, 1, 1, 2, 1)],
    );
    expect(fits(at, [], { tier: 0, from: 0, to: 1 })).toBe(null);
    const placed: Piece[] = [on(3, 1, 1), { tier: 1, from: 1, to: 3 }];
    expect(fits(at, [placed[0]], placed[1])).toBe(null);
    expect(hand(at, [{ tier: 0, from: 0, to: 1 }])).toEqual(fraction(1, 4));
  });
});

describe('what fits', () => {
  it('has a room 8.2 by 10.6 and a gap of a quarter', () => {
    expect([ROOM_W, ROOM_H, GAP]).toEqual([8.2, 10.6, 0.25]);
  });

  it('needs a hole that is there', () => {
    for (const hole of [-1, 4, 1.5]) expect(fits(five, [], on(hole, 1))).toBe('no hole');
  });

  it('stacks nothing on the spring', () => {
    expect(fits(five, [], on(0, 1))).toBe('the spring');
    expect(fits(five, [], on(0, 1, 1))).toBe('the spring');
  });

  it('puts nothing on a dial, on the tier its wheel is on or the other', () => {
    for (const tier of [0, 1] as const)
      for (const size of [1, 2, 3, 4] as const) expect(fits(five, [], on(1, size, tier))).toBe('the dial');
    // the same hole with no dial on it takes a wheel
    expect(fits(bareFive, [], on(1, 1))).toBe(null);
  });

  it("goes by a dial's wheel as by any other: none runs into it, and its axle comes up through none", () => {
    // the upper 3 at 3,4 is 3 from the hole at 0,4, and 4 from the one at 3,0
    expect(fits(five, [], on(3, 1, 1))).toBe('hits a wheel');
    expect(fits(bareFive, [], on(3, 1, 1))).toBe(null);
    expect(fits(five, [], on(3, 1))).toBe(null);
    expect(fits(five, [], on(2, 1, 1))).toBe(null);
    // on the lower tier it is over the hole at 0,4 but for the gap
    const low: Level = { ...five, dials: [dial(1, 1, 6, 0, 3)] };
    expect(fits(low, [], on(3, 1, 1))).toBe('axle blocked');
  });

  it('holds one wheel on each of two tiers of an axle', () => {
    expect(fits(five, [on(2, 2)], on(2, 1))).toBe('taken');
    expect(fits(five, [on(2, 2, 1)], on(2, 1, 1))).toBe('taken');
    expect(fits(five, [on(2, 2)], on(2, 1, 1))).toBe(null);
    expect(fits(five, [on(2, 1, 1)], on(2, 2))).toBe(null);
  });

  it("keeps every wheel inside the plate's room, on all four sides", () => {
    for (const [x, y, fitsAt] of [
      [2, 0, 2],
      [-2, 0, 2],
      [0, 3, 2],
      [0, -3, 2],
    ] as const) {
      expect(fits(off(x, y), [], on(1, fitsAt))).toBe(null);
      expect(fits(off(x, y), [], on(1, 3))).toBe('off the plate');
    }
  });

  it('lets a wheel reach right to the edge of the room', () => {
    // 22 - 19.9 + 2 is 4.1, half the width, though in binary it comes out a shade over
    expect(fits(off(2, 0, [19.9, 20]), [], on(1, 2))).toBe(null);
  });

  it("finds level 5's 3 at 0,4 off the plate, before it is over the dial's axle", () => {
    // from a middle of 2,2 it reaches to x = -3, and the room ends at -2.1
    expect(fits(five, [], on(3, 3))).toBe('off the plate');
    // moved where the 3 has room, it is the dial's empty axle, exactly 3 off, that refuses it
    expect(fits({ ...five, middle: [1, 2] }, [], on(3, 3))).toBe('covers an axle');
  });

  it('refuses wheels that overlap on a tier', () => {
    expect(fits(pair(2, 2), [], on(1, 3))).toBe('hits a wheel');
    expect(fits(bareFive, [on(2, 2)], on(1, 3))).toBe('hits a wheel');
    expect(fits(bareFive, [on(2, 2, 1)], on(1, 3, 1))).toBe('hits a wheel');
  });

  it('lets wheels overlap from one tier to the other', () => {
    // 2 at 3,4 and 3 at 0,4 are 3 apart, on different tiers
    expect(fits(bareSix, [on(3, 2)], on(1, 3, 1))).toBe(null);
  });

  // Holes and sizes are whole numbers, so two wheels are never a quarter apart exactly: the square of what that
  // would take, (a + b + 1/4) squared, is never whole. These are the nearest there are on each side of it.
  it('refuses wheels that miss by under the gap, and takes those that miss by more', () => {
    const holes: Point[] = [
      [0, 0],
      [5, 5],
      [8, 8],
      [7, 10],
    ];
    const level = plate(holes, [], [6.5, 8]);
    // 3,3 apart is 4.2426: a 2 and a 2 miss by 0.2426
    expect(fits(level, [on(1, 2)], on(2, 2))).toBe('hits a wheel');
    // 2,5 apart is 5.385: a 2 and a 3 miss by 0.385
    expect(fits(level, [on(1, 2)], on(3, 3))).toBe(null);
  });

  it("covers no dial's axle on either tier, whichever its wheel is on", () => {
    const level = (tier: Tier) =>
      plate(
        [
          [0, 0],
          [4, 3],
          [4, 0],
        ],
        [dial(2, 1, 1, tier)],
        [4, 3],
      );
    // where the two are on one tier, it is the wheel that it runs into first
    expect(fits(level(1), [], on(1, 3))).toBe('covers an axle');
    expect(fits(level(0), [], on(1, 3, 1))).toBe('covers an axle');
    expect(fits(level(0), [], on(1, 3))).toBe('hits a wheel');
    expect(fits({ ...level(1), dials: [] }, [], on(1, 3))).toBe(null);
  });

  it("covers the spring's axle on neither tier", () => {
    expect(fits(pair(2, 0), [], on(1, 2, 1))).toBe('covers an axle');
  });

  it('comes no nearer an axle than the gap', () => {
    const at = (x: number, y: number) =>
      plate(
        [
          [0, 0],
          [6, 6],
          [6 + x, 6 + y],
        ],
        [dial(2, 1, 1, 1)],
        [7, 7],
      );
    // 3,1 off is 3.16: a 3 misses the axle by 0.16. 3,2 off is 3.6
    expect(fits(at(3, 1), [], on(1, 3))).toBe('covers an axle');
    expect(fits(at(3, 2), [], on(1, 3))).toBe(null);
  });

  // two free holes three apart, well away from the spring
  const free = plate(
    [
      [0, 0],
      [10, 10],
      [13, 10],
    ],
    [],
    [11, 10],
  );

  it('covers an empty free hole, which has no axle', () => {
    expect(fits(free, [], on(1, 3))).toBe(null);
    expect(fits(free, [], on(1, 3, 1))).toBe(null);
  });

  it('passes over a free axle that holds only a lower wheel', () => {
    expect(fits(free, [on(2, 1)], on(1, 3, 1))).toBe(null);
  });

  it('cannot cover a free axle that reaches up to an upper wheel, even from the lower tier', () => {
    expect(fits(free, [on(2, 1, 1)], on(1, 3))).toBe('covers an axle');
    expect(fits(free, [on(2, 1, 1)], on(1, 2))).toBe(null);
  });

  it('cannot bring its own axle up through a lower wheel, or within the gap of one', () => {
    // the upper wheel is small and clear of everything, and its axle comes up through the lower 3, 3 away
    expect(fits(free, [on(2, 3)], on(1, 1, 1))).toBe('axle blocked');
    expect(fits(free, [on(2, 2)], on(1, 1, 1))).toBe(null);
    // 3.16 away, and the 3 misses the axle by only 0.16
    const near = plate(
      [
        [0, 0],
        [10, 10],
        [13, 11],
      ],
      [],
      [10, 10],
    );
    expect(fits(near, [on(2, 3)], on(1, 1, 1))).toBe('axle blocked');
  });

  it('sends no axle up from a lower wheel, so an upper one may already be over it', () => {
    expect(fits(free, [on(2, 3, 1)], on(1, 1))).toBe(null);
  });
});

const chain = (from: number, to: number, tier: Tier = 0): Chain => ({ tier, from, to });

/** Holes in a column above the spring and one well off to the side, which holds nothing until a test puts it there. */
const column = plate(
  [
    [0, 0],
    [0, 5],
    [3, 2],
    [0, 9],
  ],
  [],
  [1, 3],
);

describe('pieces', () => {
  it('are told apart, each kind kept in order and in a new list', () => {
    const pieces: Piece[] = [on(1, 2), chain(0, 1), on(2, 1)];
    expect(pieces.map(isChain)).toEqual([false, true, false]);
    expect(wheelsOf(pieces)).toEqual([on(1, 2), on(2, 1)]);
    expect(chainsOf(pieces)).toEqual([chain(0, 1)]);
    const wheels = [on(1, 2)];
    expect(wheelsOf(wheels)).not.toBe(wheels);
  });
});

describe('the runs of a chain', () => {
  it('are the two outer tangents, from the lower hole to the higher, in wheel sizes', () => {
    const [left, right] = runs(column, chain(0, 1), 1, 1);
    [-1, 0, -1, 5].forEach((v, i) => expect(left[i]).toBeCloseTo(v));
    [1, 0, 1, 5].forEach((v, i) => expect(right[i]).toBeCloseTo(v));
  });

  it('touch each wheel square to the run, where the sizes differ', () => {
    for (const [a, b] of [
      [1, 4],
      [4, 1],
      [2, 3],
    ] as const) {
      const level = plate([
        [1, 2],
        [4, 6],
      ]);
      for (const [ax, ay, bx, by] of runs(level, chain(0, 1), a, b)) {
        expect(Math.hypot(ax - 1, ay - 2)).toBeCloseTo(a);
        expect(Math.hypot(bx - 4, by - 6)).toBeCloseTo(b);
        expect((ax - 1) * (bx - ax) + (ay - 2) * (by - ay)).toBeCloseTo(0);
        expect((bx - 4) * (bx - ax) + (by - 6) * (by - ay)).toBeCloseTo(0);
      }
      const [first, second] = runs(level, chain(0, 1), a, b);
      expect(first).not.toEqual(second);
    }
  });

  // Speeds are exact, and these are not: a distance to a run is a square root. It is only compared with the gap, so
  // it is enough that no plate that can be made stands within rounding of the line. This looks at every pair of
  // holes and sizes that fit in the room together with a third hole, for a wheel of every size and for its axle.
  it('never pass so near the gap that rounding could decide it', () => {
    let nearest = 1;
    for (let x = 0; x <= 6; x++)
      for (let y = 0; y <= 8; y++) {
        if (x * x + y * y < 4) continue;
        const level = plate([
          [0, 0],
          [x, y],
        ]);
        for (const a of [1, 2, 3, 4] as Size[])
          for (const b of [1, 2, 3, 4] as Size[]) {
            if (x * x + y * y <= (a - b) ** 2) continue;
            const lanes = runs(level, chain(0, 1), a, b);
            for (let px = -6; px <= 6; px++)
              for (let py = -8; py <= 8; py++) {
                if (px * px + py * py < 4 || (px - x) ** 2 + (py - y) ** 2 < 4) continue;
                const wide = Math.max(a, x + b, px + 1) - Math.min(-a, x - b, px - 1);
                const tall = Math.max(a, y + b, py + 1) - Math.min(-a, y - b, py - 1);
                if (wide > ROOM_W || tall > ROOM_H) continue;
                for (const [ax, ay, bx, by] of lanes) {
                  const [dx, dy] = [bx - ax, by - ay];
                  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
                  const off = Math.hypot(px - ax - t * dx, py - ay - t * dy);
                  for (let s = 0; s <= 4; s++) nearest = Math.min(nearest, Math.abs(off - s - GAP));
                }
              }
          }
      }
    expect(nearest).toBeGreaterThan(8e-6);
    expect(nearest).toBeLessThan(9e-6);
  });
});

describe('what a chain goes on', () => {
  const two = [on(1, 1)];

  it('needs a tier and two holes that are there, the lower first', () => {
    for (const bad of [
      chain(0, 1, 2 as Tier),
      chain(-1, 1),
      chain(0, 4),
      chain(0.5, 1),
      chain(0, 1.5),
      chain(1, 1),
      chain(1, 0),
    ])
      expect(fits(column, two, bad), JSON.stringify(bad)).toBe('no hole');
  });

  it("needs a wheel in both holes on its tier, and the spring's is one", () => {
    expect(fits(column, two, chain(0, 1))).toBe(null);
    expect(fits(column, [], chain(0, 1))).toBe('no wheels');
    expect(fits(column, two, chain(1, 3))).toBe('no wheels');
    expect(fits(column, [on(3, 1)], chain(1, 3))).toBe('no wheels');
    expect(fits(column, two, chain(0, 1, 1))).toBe('no wheels');
    expect(fits(column, [on(1, 1), on(3, 1, 1)], chain(1, 3))).toBe('no wheels');
    expect(fits(column, [on(1, 1, 1), on(3, 1, 1)], chain(1, 3, 1))).toBe(null);
  });

  it('goes on no wheel that has a chain already', () => {
    const wheels = [on(1, 1), on(3, 1), on(2, 1, 1)];
    expect(fits(column, [...wheels, chain(0, 1)], chain(1, 3))).toBe('taken');
    expect(fits(column, [...wheels, chain(1, 3)], chain(0, 1))).toBe('taken');
    expect(fits(column, [...wheels, chain(0, 1)], chain(0, 3))).toBe('taken');
    expect(fits(column, [...wheels, chain(1, 3)], chain(1, 3))).toBe('taken');
    // the same holes on the other tier have other wheels
    const stacked = [on(1, 1), on(1, 1, 1), on(3, 1, 1), on(3, 1)];
    expect(fits(column, [...stacked, chain(1, 3)], chain(1, 3, 1))).toBe(null);
  });

  it('goes beside another that shares neither wheel', () => {
    const level = plate(
      [
        [0, 0],
        [0, 5],
        [6, 0],
        [6, 5],
      ],
      [],
      [3, 2],
    );
    expect(fits(level, [on(1, 1), on(2, 1), on(3, 1), chain(0, 1)], chain(2, 3))).toBe(null);
    expect(fits(level, [on(1, 1), on(2, 1), on(3, 1), chain(2, 3)], chain(0, 1))).toBe(null);
  });

  it('goes on no wheel that is in the teeth of another, at either end', () => {
    // 2 at 3,2 is 3.6 from the spring and from 0,5; 2 and 3 along the row and the column mesh
    const level = plate(
      [
        [0, 0],
        [3, 0],
        [0, 6],
        [3, 6],
      ],
      [],
      [1.5, 3],
    );
    // the spring and the 2 beside it
    expect(fits(level, [on(1, 2), on(2, 1)], chain(0, 2))).toBe('in the teeth');
    expect(fits(level, [on(1, 2), on(2, 1)], chain(1, 2))).toBe('in the teeth');
    // only the higher end is in the teeth, of a third wheel
    expect(fits(level, [on(2, 1), on(3, 2)], chain(0, 2))).toBe('in the teeth');
    expect(fits(level, [on(2, 1)], chain(0, 2))).toBe(null);
  });

  it('will not join two wheels that are in each other', () => {
    expect(fits(column, [on(2, 1)], chain(0, 2))).toBe(null);
    const near = plate(
      [
        [0, 0],
        [3, 0],
      ],
      [],
      [1.5, 0],
    );
    expect(fits(near, [on(1, 2)], chain(0, 1))).toBe('in the teeth');
  });

  // runs from 0,0 to 3,4 lie 1 either side of the line between them
  const slant = (x: number, y: number) =>
    plate(
      [
        [0, 0],
        [3, 4],
        [x, y],
      ],
      [dial(2, 1, 1, 1)],
    );

  it('needs its runs a gap clear of every axle that reaches its tier', () => {
    // 1,0 is 0.8 from the line, and so 0.2 from a run
    expect(fits(slant(1, 0), [on(1, 1)], chain(0, 1))).toBe('in the way');
    // 2,0 is 1.6 from the line, and so 0.6 from a run
    expect(fits(slant(2, 0), [on(1, 1)], chain(0, 1))).toBe(null);
  });

  /** A chain between two wheels of 2 either side of the middle of a plate, the spring far off to the side. */
  const long = (x: number, y: number) =>
    plate(
      [
        [10, 0],
        [0, -4],
        [0, 4],
        [x, y],
      ],
      [],
      [0, 0],
    );
  const ends = (tier: Tier = 0) => [on(1, 2, tier), on(2, 2, tier)];

  it('takes no account of a free hole that holds nothing', () => {
    expect(fits(long(2, 0), ends(), chain(1, 2))).toBe(null);
  });

  it('needs its runs a gap clear of every wheel on its tier', () => {
    // 3 off the line is 1 off a run, which a 1 reaches over
    expect(fits(long(3, 0), [...ends(), on(3, 1)], chain(1, 2))).toBe('in the way');
    expect(fits(long(4, 0), [...ends(), on(3, 1)], chain(1, 2))).toBe(null);
    expect(fits(long(3, 0), [...ends(), on(3, 1, 1)], chain(1, 2))).toBe(null);
    expect(fits(long(3, 0), [...ends(1), on(3, 1, 1)], chain(1, 2, 1))).toBe('in the way');
  });

  it('passes over a lower wheel, but not through an axle that comes up to it', () => {
    // the hole is right on a run
    expect(fits(long(2, 0), [...ends(1), on(3, 1)], chain(1, 2, 1))).toBe(null);
    expect(fits(long(2, 0), [...ends(1), on(3, 1, 1)], chain(1, 2, 1))).toBe('in the way');
    // and a lower chain is under an upper wheel's axle, which comes down through it
    expect(fits(long(2, 0), [...ends(), on(3, 1, 1)], chain(1, 2))).toBe('in the way');
  });

  it('lets a wheel stand between the runs, clear of both', () => {
    expect(fits(long(0, 0), [...ends(), on(3, 1)], chain(1, 2))).toBe(null);
  });

  it('measures to the run and not to the line it lies on', () => {
    // 1 off the line of a run, and 4 beyond where it ends
    expect(fits(long(3, 8), [...ends(), on(3, 1)], chain(1, 2))).toBe(null);
    expect(fits(long(3, -8), [...ends(), on(3, 1)], chain(1, 2))).toBe(null);
  });

  it("counts the spring's wheel as any other where it is not one of the two", () => {
    const beside = plate(
      [
        [0, 0],
        [2, -3],
        [2, 3],
      ],
      [],
      [1, 0],
    );
    // a run passes 1 from the spring's middle, which its wheel reaches and its axle does not
    expect(fits(beside, [on(1, 1), on(2, 1)], chain(1, 2))).toBe('in the way');
    expect(fits(beside, [on(1, 1, 1), on(2, 1, 1)], chain(1, 2, 1))).toBe(null);
  });
});

describe('what goes on with a chain there', () => {
  // the chain runs up from the spring to a 1 at 0,6, at 1 either side of the column
  const level = plate(
    [
      [0, 0],
      [0, 6],
      [3, 0],
      [2, 6],
      [3, 3],
      [1, 3],
    ],
    [],
    [1, 3],
  );
  const chained = [on(1, 1), chain(0, 1)];

  it('is no wheel in the teeth of a chained one, at either end', () => {
    // a 2 beside the spring, and a 1 beside the wheel at the far end
    expect(fits(level, chained, on(2, 2))).toBe('in the teeth');
    expect(fits(level, chained, on(3, 1))).toBe('in the teeth');
    expect(fits(level, [on(1, 1)], on(3, 1))).toBe(null);
    expect(fits(level, chained, on(3, 1, 1))).toBe(null);
  });

  it('is no wheel within a gap of a run on its tier', () => {
    // 3,3 is 2 from a run
    expect(fits(level, chained, on(4, 2))).toBe('in the way');
    expect(fits(level, chained, on(4, 1))).toBe(null);
    expect(fits(level, chained, on(4, 2, 1))).toBe(null);
  });

  it('is no wheel whose axle would come down through a run', () => {
    expect(fits(level, chained, on(5, 1, 1))).toBe('in the way');
    expect(fits(level, chained, on(5, 1))).toBe('in the way');
    // and a lower wheel sends no axle up to an upper chain
    const over = plate(
      [
        [-9, 0],
        [0, -4],
        [0, 4],
        [2, 0],
      ],
      [],
      [0, 0],
    );
    const aloft = [on(1, 2, 1), on(2, 2, 1), chain(1, 2, 1)];
    expect(fits(over, aloft, on(3, 1))).toBe(null);
    expect(fits(over, aloft, on(3, 1, 1))).toBe('in the way');
  });

  it('keeps to what was said before the chain was looked at', () => {
    expect(fits(level, chained, on(1, 1))).toBe('taken');
  });

  it('says nothing of a chain that has lost a wheel', () => {
    expect(fits(level, [chain(1, 2), on(1, 1)], on(5, 1))).toBe(null);
    expect(fits(level, [chain(1, 2), on(2, 1)], on(5, 1))).toBe(null);
  });
});

describe('the speeds of a chain', () => {
  it('turns the wheel it reaches the same way, at driver size over driven size', () => {
    expect(speeds(column, [on(1, 1), chain(0, 1)])[1]).toEqual(fraction(1, 1));
    expect(speeds(column, [on(1, 2), chain(0, 1)])[1]).toEqual(fraction(1, 2));
  });

  it('turns from the higher hole to the lower as well', () => {
    // the 2 at 3,0 is turned by the spring, and the chain carries its axle up to 0,5
    const level = plate([
      [0, 0],
      [0, 5],
      [3, 0],
    ]);
    const placed = [on(2, 2), on(2, 1, 1), on(1, 1, 1), chain(1, 2, 1)];
    expect(speeds(level, placed)).toEqual([fraction(1, 1), fraction(-1, 2), fraction(-1, 2)]);
  });

  it('turns nothing on the other tier, or without both its wheels', () => {
    expect(speeds(column, [on(1, 1, 1), chain(0, 1)])).toEqual([fraction(1, 1), null, null, null]);
    expect(speeds(column, [on(1, 1), chain(0, 1, 1)])).toEqual([fraction(1, 1), null, null, null]);
    expect(speeds(column, [on(3, 1), chain(1, 3)])).toEqual([fraction(1, 1), null, null, null]);
  });

  // 1 and 2 are a 3-4-5 from nothing: two along from the spring and two up; the dial is two the other way
  const ring = plate(
    [
      [0, 0],
      [2, 0],
      [0, 2],
      [-2, 0],
    ],
    [dial(3, -1, 1)],
    [1, 1],
  );
  const loop = (upper: Size): Piece[] => [on(1, 1), on(2, 1), on(1, upper, 1), on(2, 1, 1), chain(1, 2, 1)];

  it('closes a ring where the speeds agree, and locks it where they do not', () => {
    expect(speeds(ring, loop(1))).toEqual([fraction(1, 1), fraction(-1, 1), fraction(-1, 1), fraction(-1, 1)]);
    expect(speeds(ring, loop(2))).toBe('locked');
    expect(solved(ring, loop(1))).toBe(true);
    expect(solved(ring, loop(2))).toBe(false);
  });

  it('solves a level that nothing else would', () => {
    const level = { ...column, dials: [dial(1, 1, 1)] };
    expect(solved(level, [])).toBe(false);
    // straight from the spring's wheel to the dial's, with nothing put on for it
    expect(fits(level, [], chain(0, 1))).toBe(null);
    expect(solved(level, [chain(0, 1)])).toBe(true);
  });
});

describe("where a level puts its dials' wheels", () => {
  const two = (x: number, y: number, tier: Tier, size: Size, other: Tier = 0) =>
    plate(
      [
        [0, 0],
        [4, 4],
        [4 + x, 4 + y],
      ],
      [dial(1, 1, 1, other, 2), dial(2, 1, 1, tier, size)],
      [4, 4],
    );

  it('is well where they all stand, in each other or clear', () => {
    expect(stands(five)).toBe(null);
    expect(stands(plate([[0, 0]]))).toBe(null);
    expect(stands(two(0, 4, 0, 2))).toBe(null);
    expect(stands(two(0, 4, 1, 1))).toBe(null);
  });

  it('is not where one runs into another, or is over the axle of another or the spring', () => {
    expect(stands(two(0, 3, 0, 2))).toBe('hits a wheel');
    expect(stands(two(0, 2, 1, 1))).toBe('covers an axle');
    expect(stands(two(0, 3, 1, 3))).toBe('covers an axle');
    expect(stands(plate([[0, 0], [2, 0]], [dial(1, 1, 1, 1, 2)]))).toBe('covers an axle'); // prettier-ignore
  });
});

describe('the order pieces go on in', () => {
  const sizes = [1, 2, 3, 4] as Size[];
  const tiers = [0, 1] as Tier[];

  /** Six holes at random, none nearer another than 2. */
  function anyPlate(random: () => number): Level {
    const holes: Point[] = [[0, 0]];
    while (holes.length < 6) {
      const x = Math.floor(random() * 7) - 3;
      const y = Math.floor(random() * 9) - 4;
      if (holes.every(([a, b]) => (a - x) ** 2 + (b - y) ** 2 >= 4)) holes.push([x, y]);
    }
    return plate(holes, [dial(1, 1, 1)], [0, 0]);
  }

  /** Pieces put on one after another while any will, each one picked at random from those that fit. */
  function anySet(level: Level, random: () => number, chainsLast: boolean): Piece[] {
    const wheels: Part[] = level.holes.flatMap((_, hole) =>
      tiers.flatMap((tier) => sizes.map((size) => ({ hole, tier, size }))),
    );
    const chains: Chain[] = tiers.flatMap((tier) =>
      level.holes.flatMap((_, from) => level.holes.map((_, to) => chain(from, to, tier)).slice(from + 1)),
    );
    const placed: Piece[] = [];
    for (;;) {
      const open = (of: Piece[]) => of.filter((p) => !fits(level, placed, p));
      const w = open(wheels);
      const c = open(chains);
      const can = chainsLast ? (w.length ? w : c) : [...w, ...c];
      if (!can.length) return placed;
      // a chain can go on seldom enough that it is taken when it can, or few sets would have one
      placed.push(
        !chainsLast && c.length ? c[Math.floor(random() * c.length)] : can[Math.floor(random() * can.length)],
      );
    }
  }

  it.each([false, true])('does not matter, save that a chain needs its wheels first (chains last: %s)', (last) => {
    const random = seeded(7);
    let chains = 0;
    for (let i = 0; i < 400; i++) {
      const level = anyPlate(random);
      const set = anySet(level, random, last);
      for (const [k, piece] of set.entries()) {
        // a chain goes with either of its wheels, as it does when one is lifted
        const others = set.filter(
          (p, j) =>
            j !== k && !(!isChain(piece) && isChain(p) && p.tier === piece.tier && [p.from, p.to].includes(piece.hole)),
        );
        expect(fits(level, others, piece), JSON.stringify([level.holes, set, piece])).toBe(null);
      }
      chains += chainsOf(set).length;
    }
    // or the above said little of chains
    expect(chains).toBeGreaterThan(100);
  });
});
