/** The rules of a train of wheels, each with a case that goes wrong if the rule is taken out. */
import { describe, expect, it } from 'vitest';
import { fraction, type Dial, type Level, type Point, type Size } from '../src/level';
import { fits, GAP, meshes, ROOM_H, ROOM_W, solved, speeds, type Part, type Tier } from '../src/train';

/** A plate with these holes, the spring's first. A test says where its middle is only where the room matters. */
const plate = (holes: Point[], dials: Dial[] = [], middle: Point = [2, 2]): Level => ({
  id: 'test',
  name: 'Test',
  holes,
  dials,
  middle,
  tray: { kind: 'parts', sizes: [1] },
});

const dial = (hole: number, n: number, d: number): Dial => ({ hole, want: fraction(n, d) });
const on = (hole: number, size: Size, tier: Tier = 0): Part => ({ hole, size, tier });

/** Each part fits, one after another. */
function allFit(level: Level, parts: Part[]): void {
  parts.forEach((p, i) => expect(fits(level, parts.slice(0, i), p), `part ${i}`).toBe(null));
}

/** Level 5: holes 1 (the dial), 2 and 3 after the spring. */
const five = plate(
  [
    [0, 0],
    [3, 4],
    [3, 0],
    [0, 4],
  ],
  [dial(1, 1, 6)],
);
const fiveAnswer = [on(2, 2), on(2, 1, 1), on(1, 3, 1)];

/** Level 6: the dial is at 0,4, in hole 1. */
const six = plate(
  [
    [0, 0],
    [0, 4],
    [3, 0],
    [3, 4],
  ],
  [dial(1, 1, 3)],
  [1, 2],
);
const sixAnswer = [on(2, 2), on(2, 2, 1), on(1, 3, 1)];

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

  it("reads level 6's answer as a third", () => {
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
    allFit(six, both);
    expect(speeds(six, both)).toBe('locked');
  });

  it('cannot put all of level 6 on the lower tier: the 2 at 3,4 and the 3 at 0,4 hit', () => {
    expect(fits(six, [on(2, 2), on(3, 2)], on(1, 3))).toBe('hits a wheel');
    expect(fits(six, [on(2, 2), on(1, 3)], on(3, 2))).toBe('hits a wheel');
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
    expect(solved(five, fiveAnswer.slice(0, 2))).toBe(false);
    expect(solved({ ...five, dials: [dial(1, -1, 6)] }, fiveAnswer)).toBe(false);
  });

  it('needs every dial, not just one', () => {
    expect(solved({ ...five, dials: [dial(1, 1, 6), dial(2, -1, 2)] }, fiveAnswer)).toBe(true);
    expect(solved({ ...five, dials: [dial(1, 1, 6), dial(2, 1, 2)] }, fiveAnswer)).toBe(false);
    expect(solved({ ...five, dials: [dial(1, 1, 6), dial(3, 1, 1)] }, fiveAnswer)).toBe(false);
  });

  it('is never a locked one', () => {
    expect(solved(six, [on(2, 2), on(1, 3)])).toBe(false);
  });

  it('may have spare wheels on it that turn nothing', () => {
    const level = plate([...five.holes, [10, 10]], [...five.dials]);
    expect(solved(level, [...fiveAnswer, on(4, 2)])).toBe(true);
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
    expect(fits(five, [on(2, 2)], on(1, 3))).toBe('hits a wheel');
    expect(fits(five, [on(2, 2, 1)], on(1, 3, 1))).toBe('hits a wheel');
  });

  it('lets wheels overlap from one tier to the other', () => {
    // 2 at 3,4 and 3 at 0,4 are 3 apart, on different tiers
    expect(fits(six, [on(3, 2)], on(1, 3, 1))).toBe(null);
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

  it("covers no dial's axle on either tier, wheel or no wheel", () => {
    const level = plate(
      [
        [0, 0],
        [4, 3],
        [4, 0],
      ],
      [dial(2, 1, 1)],
      [4, 3],
    );
    expect(fits(level, [], on(1, 3))).toBe('covers an axle');
    expect(fits(level, [], on(1, 3, 1))).toBe('covers an axle');
    expect(fits({ ...level, dials: [] }, [], on(1, 3))).toBe(null);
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
        [dial(2, 1, 1)],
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
