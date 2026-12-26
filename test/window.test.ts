/** The one opening that a number of things are seen through. */
import { describe, expect, it } from 'vitest';
import type { Point } from '../src/level';
import { around, beyond, outside, type Round } from '../src/window';

const anywhere = () => Infinity;
/** How much is inside a line, by its corners; more than nought where it goes counter-clockwise. */
const inside = (line: readonly Point[]) =>
  line.reduce((sum, [x, y], i) => {
    const [u, v] = line[(i + 1) % line.length];
    return sum + (x * v - u * y) / 2;
  }, 0);

describe('how far a point is outside a thing', () => {
  it('is from the edge of a round, and less than nought in it', () => {
    const o = { x: 3, y: -2, r: 5 };
    expect(outside(o, 11, 4)).toBeCloseTo(5, 9);
    expect(outside(o, 3, -2)).toBe(-5);
  });

  it('is from the nearest side of a box, or from the round of its corner, and less than nought in it', () => {
    const box = { x: 1, y: 2, w: 20, h: 10 };
    expect(outside(box, 15, 2)).toBeCloseTo(4, 9);
    expect(outside(box, 1, -6)).toBeCloseTo(3, 9);
    expect(outside(box, 1, 2)).toBeCloseTo(-5, 9);
    expect(outside(box, 9, 2)).toBeCloseTo(-2, 9);
    // the corner's round is 1.6: from its middle a three and a four away, and so outside it by the rest
    expect(outside(box, 11 - 1.6 + 3, 7 - 1.6 + 4)).toBeCloseTo(5 - 1.6, 9);
  });
});

describe('one opening round a number of things', () => {
  it('is so far out from a round all the way about it, and goes about it the way the plate does', () => {
    const line = around([{ x: 4.3, y: 7.7, r: 12 }], 2, 5, anywhere);
    expect(line.length).toBeGreaterThan(60);
    for (const [x, y] of line) expect(Math.hypot(x - 4.3, y - 7.7)).toBeCloseTo(14, 1);
    expect(inside(line)).toBeCloseTo(Math.PI * 14 * 14, -1);
    // each point of it is the next one's neighbour: none is left out, and none is gone back to
    line.forEach(([x, y], i) => {
      const [u, v] = line[(i + 1) % line.length];
      expect(Math.hypot(u - x, v - y)).toBeLessThan(Math.SQRT2 + 1e-9);
    });
  });

  it('is so far out from a box, whichever side it is on', () => {
    const line = around([{ x: -5, y: 3, w: 30, h: 14 }], 1, 5, anywhere);
    const [xs, ys] = [line.map(([x]) => x), line.map(([, y]) => y)];
    expect(Math.min(...xs)).toBeCloseTo(-21, 6);
    expect(Math.max(...xs)).toBeCloseTo(11, 6);
    expect(Math.min(...ys)).toBeCloseTo(-5, 6);
    expect(Math.max(...ys)).toBeCloseTo(11, 6);
  });

  it('goes from one thing to the next where they are near, and fills out the notch between them', () => {
    const two = (far: number): Round[] => [
      { x: 0, y: 0, r: 8 },
      { x: far, y: 0, r: 8 },
    ];
    const near = around(two(18), 1, 9, anywhere);
    expect(Math.max(...near.map(([x]) => x))).toBeCloseTo(27, 0);
    expect(Math.min(...near.map(([x]) => x))).toBeCloseTo(-9, 0);
    // half way there is room between them that is neither's, and the opening goes over it
    expect(beyond(near, 9, 0)).toBeLessThan(-1);
    // harder, there is less of it
    const hard = around(two(18), 1, 3, anywhere);
    expect(beyond(hard, 9, 3)).toBeGreaterThan(beyond(near, 9, 3));
  });

  it('is round the greater of two that are too far apart for one: the other is left out, and is found to be', () => {
    const line = around(
      [
        { x: 0, y: 0, r: 6 },
        { x: 50, y: 0, r: 9 },
      ],
      1,
      4,
      anywhere,
    );
    expect(beyond(line, 50, 0)).toBeLessThan(-9);
    expect(beyond(line, 0, 0)).toBeGreaterThan(30);
  });

  it('is never where the plate is wanted for something else, and stops where that begins', () => {
    const line = around([{ x: 0, y: 0, r: 12 }], 2, 5, (x) => 7 - x);
    expect(Math.max(...line.map(([x]) => x))).toBeCloseTo(7, 6);
    expect(Math.min(...line.map(([x]) => x))).toBeCloseTo(-14, 1);
  });

  it('is one line where two parts of it come to the same corner of the mesh', () => {
    // across a square from corner to corner, either way about
    for (const side of [1, -1]) {
      const line = around(
        [
          { x: 0, y: 0, r: 5 },
          { x: 7.4, y: 7.4 * side, r: 5 },
        ],
        0.2,
        0.5,
        anywhere,
      );
      expect(inside(line)).toBeGreaterThan(70);
      expect(new Set(line.map(String)).size).toBe(line.length);
    }
  });
});

describe('how far a point is outside a line', () => {
  const square: Point[] = [
    [0, 0],
    [10, 0],
    [10, 10],
    [0, 10],
  ];
  it('is to its nearest side or corner, and less than nought within it', () => {
    expect(beyond(square, 14, 5)).toBeCloseTo(4, 9);
    expect(beyond(square, 13, 14)).toBeCloseTo(5, 9);
    expect(beyond(square, 5, 3)).toBeCloseTo(-3, 9);
    expect(beyond(square, -2, 5)).toBeCloseTo(2, 9);
    expect(beyond(square, 5, -2)).toBeCloseTo(2, 9);
    expect(beyond(square, 9, 5)).toBeCloseTo(-1, 9);
  });

  it('is the same whichever way about the line goes, and in a notch of one', () => {
    const notched: Point[] = [...square.slice(0, 3), [5, 4], [0, 10]];
    expect(beyond(notched, 5, 6)).toBeGreaterThan(0);
    expect(beyond(notched, 5, 3)).toBeCloseTo(-1, 9);
    expect(beyond([...square].reverse(), 5, 3)).toBeCloseTo(-3, 9);
  });
});
