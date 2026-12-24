/** The path a chain takes round two wheels, and its links on it. */
import { describe, expect, it } from 'vitest';
import { followChain, layLinks, loopLength, LINK, linksIn, MOST_LINKS, type Joint } from '../src/chain';
import type { Point, Size } from '../src/level';
import { TEETH } from '../src/phase';
import { ROOM_H, ROOM_W } from '../src/train';
import { UNIT } from '../src/view';

const TURN = Math.PI * 2;
const SIZES: Size[] = [1, 2, 3, 4];
const wrap = (a: number, period: number) => a - Math.round(a / period) * period;

/** Every link of a loop, as they are laid. */
function laid(a: Point, sizeA: Size, b: Point, sizeB: Size, angle: number): Joint[] {
  const out: Joint[] = [];
  layLinks({ a, sizeA, b, sizeB, angle }, (x, y, along, inner) => out.push({ x, y, along, inner }));
  return out;
}

/** The ends of a link, which are its joints with the next and the last. */
const ends = ({ x, y, along }: Joint, long: number): [Point, Point] => {
  const dx = (Math.cos(along) * long) / 2,
    dy = (Math.sin(along) * long) / 2;
  return [
    [x - dx, y - dy],
    [x + dx, y + dy],
  ];
};

describe('the loop round two wheels', () => {
  it('is two half circles and two straight runs where the wheels are of a size', () => {
    expect(loopLength([0, 0], 1, [50, 0], 1)).toBeCloseTo(TURN * UNIT + 100, 9);
    expect(loopLength([0, 0], 3, [30, 40], 3)).toBeCloseTo(TURN * 3 * UNIT + 100, 9);
  });

  it('goes further round the bigger, and is as long whichever is named first', () => {
    // 30 apart across and 10 different in radius: the run is the other side of that triangle
    const run = Math.sqrt(50 ** 2 - 10 ** 2),
      over = Math.asin(10 / 50);
    const long = 2 * run + 2 * UNIT * (Math.PI + 2 * over) + UNIT * (Math.PI - 2 * over);
    expect(loopLength([0, 0], 2, [30, 40], 1)).toBeCloseTo(long, 9);
    expect(loopLength([30, 40], 1, [0, 0], 2)).toBeCloseTo(long, 9);
  });

  it('has an even number of links, each a tooth long to within a part in twenty-five', () => {
    for (const a of SIZES)
      for (const b of SIZES)
        for (let far = a + b + 0.25; far <= 10; far += 0.37) {
          const n = linksIn([0, 0], a, [far * UNIT, 0], b);
          expect(n % 2).toBe(0);
          expect(Math.abs(loopLength([0, 0], a, [far * UNIT, 0], b) / n / LINK - 1)).toBeLessThan(0.04);
        }
  });

  it('never has more links than there is room for, on any two holes the plate can have', () => {
    let most = 0;
    for (const a of SIZES)
      for (const b of SIZES) {
        const far = Math.hypot(ROOM_W - a - b, ROOM_H - a - b) * UNIT;
        most = Math.max(most, linksIn([0, 0], a, [far, 0], b));
      }
    expect(most).toBeGreaterThan(50);
    expect(most).toBeLessThanOrEqual(MOST_LINKS);
  });
});

describe('the links', () => {
  const cases: [Point, Size, Point, Size][] = [
    [[0, 0], 1, [50, 0], 1],
    [[5, -3], 3, [5, 40], 1],
    [[-10, 20], 2, [30, -10], 4],
    [[30, 40], 1, [0, 0], 2],
  ];

  it('join end to end all the way round, inner and outer by turns', () => {
    for (const [a, sa, b, sb] of cases)
      for (const angle of [0, 0.1, 2.7, -31.4]) {
        const links = laid(a, sa, b, sb, angle);
        expect(links.length).toBe(linksIn(a, sa, b, sb));
        const long = loopLength(a, sa, b, sb) / links.length;
        links.forEach((link, i) => {
          const next = links[(i + 1) % links.length];
          expect(next.inner).toBe(!link.inner);
          const [, end] = ends(link, long),
            [start] = ends(next, long);
          // a link is drawn as long as its share of the path, and round a wheel its joints are a hair nearer than that
          expect(Math.hypot(end[0] - start[0], end[1] - start[1])).toBeLessThan(0.03);
        });
      }
  });

  it('lie on the pitch circle of a wheel or on a run, and go round counter-clockwise', () => {
    for (const [a, sa, b, sb] of cases) {
      const links = laid(a, sa, b, sb, 0.4);
      let area = 0;
      links.forEach(({ x, y }, i) => {
        const next = links[(i + 1) % links.length];
        area += (x * next.y - next.x * y) / 2;
        // a link's middle is inside the circle its ends are on by a fifth of a unit at the most
        expect(Math.hypot(x - a[0], y - a[1])).toBeGreaterThan(sa * UNIT - 0.25);
        expect(Math.hypot(x - b[0], y - b[1])).toBeGreaterThan(sb * UNIT - 0.25);
      });
      expect(area).toBeGreaterThan(0);
    }
  });

  it('go on by one for each tooth the wheel turns, and never change which they are on the way', () => {
    const [a, sa, b, sb] = cases[1];
    const tooth = TURN / (TEETH * sa);
    const n = linksIn(a, sa, b, sb);
    let was = laid(a, sa, b, sb, 0.2);
    for (let k = 1; k <= 10 * n; k++) {
      const now = laid(a, sa, b, sb, 0.2 + (k / 10) * tooth);
      // a tenth of a link is as far as any has gone
      now.forEach(({ x, y, inner }, i) => {
        expect(inner).toBe(was[i].inner);
        expect(Math.hypot(x - was[i].x, y - was[i].y)).toBeLessThan((LINK * 1.05) / 10);
      });
      was = now;
    }
    // and by as many teeth as there are links, it is where it began
    const first = laid(a, sa, b, sb, 0.2);
    was.forEach(({ x, y }, i) => expect(Math.hypot(x - first[i].x, y - first[i].y)).toBeLessThan(1e-6));
  });
});

describe('a chained wheel', () => {
  /** How far, in teeth, the joint nearest the far side of a wheel is from the middle of a gap between its teeth. */
  function outOfGap(links: Joint[], long: number, at: Point, away: number, size: Size, angle: number): number {
    const joints = links.map((l) => ends(l, long)[0]);
    const tooth = TURN / (TEETH * size);
    let least = Infinity,
      off = 0;
    for (const [x, y] of joints) {
      const dir = Math.atan2(y - at[1], x - at[0]);
      const from = Math.abs(wrap(dir - away, TURN));
      if (from < least) [least, off] = [from, wrap(dir - angle - tooth / 2, tooth) / tooth];
    }
    return Math.abs(off);
  }

  it('has a joint of the chain in a gap between its teeth, at the middle of where the chain lies on it', () => {
    for (const [a, sa, b, sb] of [
      [[0, 0], 1, [50, 0], 1],
      [[5, -3], 3, [5, 40], 1],
      [[-10, 20], 2, [30, -10], 4],
      [[30, 40], 1, [0, 0], 2],
    ] as [Point, Size, Point, Size][])
      for (const angle of [0, 0.03, 1, -7.7]) {
        const links = laid(a, sa, b, sb, angle);
        const long = loopLength(a, sa, b, sb) / links.length;
        const toA = Math.atan2(a[1] - b[1], a[0] - b[0]);
        expect(outOfGap(links, long, a, toA, sa, angle)).toBeLessThan(0.05);
        const other = followChain(a, sa, angle, b, sb);
        expect(outOfGap(links, long, b, toA + Math.PI, sb, other)).toBeLessThan(0.05);
      }
  });

  it('is turned the same way as the other, by its share', () => {
    const at = (angle: number) => followChain([0, 0], 1, angle, [0, 60], 3);
    expect(at(0.9) - at(0)).toBeCloseTo(0.3, 12);
    const back = followChain([0, 60], 3, at(0.9), [0, 0], 1);
    expect(wrap(back - 0.9, TURN / TEETH)).toBeCloseTo(0, 9);
  });
});
