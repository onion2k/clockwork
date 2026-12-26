/** The belt: a level's chain that crosses over itself between its two wheels, and so turns them opposite ways. */
import { describe, expect, it } from 'vitest';
import { newGame, on, chain, DT } from './helpers';
import { contentOf } from './plates';
import { followChain, layLinks, linksIn, loopLength, LINK, MOST_LINKS, type Joint } from '../src/chain';
import { readLevel, type Level, type Point, type Size } from '../src/level';
import { answers } from '../src/solve';
import { steps } from '../src/hint';
import { checkInvariants } from '../src/invariants';
import { TEETH } from '../src/phase';
import { fits, GAP, ROOM_H, ROOM_W, runs, solved, speeds } from '../src/train';
import { UNIT } from '../src/view';

const TURN = Math.PI * 2;
const SIZES: Size[] = [1, 2, 3, 4];
const wrap = (a: number, period: number) => a - Math.round(a / period) * period;

/** Two holes five apart with nothing between, one between them to the side, and the dial over the second. */
const raw = (more: object = {}) => ({
  id: 'belted',
  name: 'Belted',
  holes: [
    [0, 0],
    [5, 6],
    [5, 3],
    [1, 6],
    [3, 0],
  ] satisfies Point[],
  dials: [{ hole: 1, want: { n: 2, d: 1 }, tier: 1, size: 1 }],
  middle: [3, 3],
  tray: { kind: 'parts', sizes: [1, 2] },
  chains: 1,
  crossed: true,
  ...more,
});
const BELTED = readLevel(raw());
const CHAINED = readLevel(
  raw({ id: 'chained', crossed: false, dials: [{ ...raw().dials[0], want: { n: -2, d: 1 } }] }),
);

describe('a level whose chain is a belt', () => {
  it('says so, and is taken to have a chain where it does not', () => {
    expect(BELTED.crossed).toBe(true);
    expect(readLevel(raw({ crossed: undefined })).crossed).toBe(false);
  });
  it('is refused where there is nothing to cross, or it is neither one thing nor the other', () => {
    expect(() => readLevel(raw({ chains: 0 }))).toThrow(/level belted: .*belt/);
    expect(() => readLevel(raw({ crossed: 1 }))).toThrow(/level belted: .*belt/);
  });
});

describe('the rules of a belt', () => {
  it('are a chain’s, and it turns the other way', () => {
    const wheels = [on(2, 0, 1), on(2, 1, 2), chain(0, 2)];
    const said = (level: Level) => speeds(level, wheels).slice(0, 3);
    expect(said(BELTED)).toEqual([
      { n: 1, d: 1 },
      { n: 2, d: 1 },
      { n: -1, d: 1 },
    ]);
    expect(said(CHAINED)).toEqual([
      { n: 1, d: 1 },
      { n: -2, d: 1 },
      { n: 1, d: 1 },
    ]);
    expect(solved(BELTED, wheels)).toBe(true);
    expect(solved(CHAINED, wheels)).toBe(true);
    expect(solved(BELTED, wheels.slice(0, 2))).toBe(false);
  });

  it('are kept by its share where the wheels are of two sizes, whichever drives', () => {
    expect(speeds(BELTED, [on(2, 0, 2), chain(0, 2)])[2]).toEqual({ n: -1, d: 2 });
  });

  it('have its lane go from one side of the one wheel to the other side of the other, square to both', () => {
    for (const a of SIZES)
      for (const b of SIZES) {
        const level = {
          ...BELTED,
          holes: [
            [0, 0],
            [6, 8],
          ] satisfies Point[],
        };
        const lanes = runs(level, chain(0, 1), a, b);
        for (const [ax, ay, bx, by] of lanes) {
          expect(Math.hypot(ax, ay)).toBeCloseTo(a);
          expect(Math.hypot(bx - 6, by - 8)).toBeCloseTo(b);
          expect(ax * (bx - ax) + ay * (by - ay)).toBeCloseTo(0);
          expect((bx - 6) * (bx - ax) + (by - 8) * (by - ay)).toBeCloseTo(0);
          // on opposite sides of the line through the two
          expect(Math.sign(ax * 8 - ay * 6)).toBe(-Math.sign((bx - 6) * 8 - (by - 8) * 6));
        }
        expect(lanes[0]).not.toEqual(lanes[1]);
      }
  });

  it('let nothing stand where the two cross, as a wheel may between the runs of a chain', () => {
    const tall = (crossed: boolean) =>
      readLevel({
        ...raw({ crossed }),
        holes: [
          [0, 0],
          [0, 7],
          [0, 3],
          [4, 0],
        ],
        middle: [1, 4],
        dials: [{ hole: 3, want: { n: 1, d: 1 }, tier: 0, size: 1 }],
      });
    const big = on(1, 0, 2),
      between = on(2, 0, 1);
    expect(fits(tall(false), [big, between], chain(0, 1))).toBeNull();
    expect(fits(tall(true), [big], chain(0, 1))).toBeNull();
    expect(fits(tall(true), [big, between], chain(0, 1))).toBe('in the way');
    expect(fits(tall(true), [big, chain(0, 1)], between)).toBe('in the way');
  });

  it('never have a run so near the gap that rounding could decide it, but for some that are at it', () => {
    let nearest = 1,
      at = 0;
    for (let x = 0; x <= 6; x++)
      for (let y = 0; y <= 8; y++) {
        const level = {
          ...BELTED,
          holes: [
            [0, 0],
            [x, y],
          ] satisfies Point[],
        };
        for (const a of SIZES)
          for (const b of SIZES) {
            // two that touch, or nearly, have no belt between them
            if (x * x + y * y < (a + b + GAP) ** 2) continue;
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
                  for (let s = 0; s <= 4; s++) {
                    const from = Math.abs(off - s - GAP);
                    if (from < 1e-12) at++;
                    else nearest = Math.min(nearest, from);
                  }
                }
              }
          }
      }
    expect(nearest).toBeGreaterThan(1e-6);
    expect(at).toBe(4);
    // and those are let be, on whichever side of it the rounding falls
    const level = readLevel({
      ...raw(),
      holes: [
        [0, 0],
        [0, 8],
        [0, 3],
        [0, 5],
        [4, 0],
      ],
      middle: [1, 4],
      dials: [{ hole: 4, want: { n: 1, d: 1 }, tier: 0, size: 1 }],
    });
    for (const hole of [2, 3]) expect(fits(level, [on(1, 0, 1), on(hole, 1, 1)], chain(0, 1)), `${hole}`).toBeNull();
  });
});

describe('the loop of a belt', () => {
  const cases: [Point, Size, Point, Size][] = [
    [[0, 0], 1, [50, 0], 1],
    [[5, -3], 3, [5, 40], 1],
    [[-10, 20], 2, [40, -20], 4],
    [[30, 40], 1, [0, 0], 2],
  ];
  const laid = (a: Point, sizeA: Size, b: Point, sizeB: Size, angle: number) => {
    const out: (Joint & { over: number })[] = [];
    layLinks({ a, sizeA, b, sizeB, angle, crossed: true }, (x, y, along, inner, over) =>
      out.push({ x, y, along, inner, over }),
    );
    return out;
  };

  it('is two runs, and more than half of each wheel by the lean of them', () => {
    const run = Math.sqrt(50 ** 2 - (3 * UNIT) ** 2),
      over = Math.asin((3 * UNIT) / 50);
    const long = 2 * run + 3 * UNIT * (Math.PI + 2 * over);
    expect(loopLength([0, 0], 2, [30, 40], 1, true)).toBeCloseTo(long, 9);
    expect(loopLength([30, 40], 1, [0, 0], 2, true)).toBeCloseTo(long, 9);
  });

  it('joins end to end all the way round, on the wheels or between them, and has no more in it than there is room for', () => {
    for (const [a, sa, b, sb] of cases)
      for (const angle of [0, 0.1, 2.7, -31.4]) {
        const links = laid(a, sa, b, sb, angle),
          long = loopLength(a, sa, b, sb, true) / links.length;
        expect(links.length).toBe(linksIn(a, sa, b, sb, true));
        expect(links.length % 2).toBe(0);
        links.forEach(({ x, y, along }, i) => {
          const next = links[(i + 1) % links.length],
            half = long / 2;
          expect(
            Math.hypot(
              x + half * Math.cos(along) - next.x + half * Math.cos(next.along),
              y + half * Math.sin(along) - next.y + half * Math.sin(next.along),
            ),
          ).toBeLessThan(0.03);
          expect(Math.hypot(x - a[0], y - a[1])).toBeGreaterThan(sa * UNIT - 0.25);
          expect(Math.hypot(x - b[0], y - b[1])).toBeGreaterThan(sb * UNIT - 0.25);
        });
      }
    let most = 0;
    for (const a of SIZES)
      for (const b of SIZES) {
        const far = Math.hypot(ROOM_W - a - b, ROOM_H - a - b);
        if (far >= a + b + GAP) most = Math.max(most, linksIn([0, 0], a, [far * UNIT, 0], b, true));
      }
    expect(most).toBeGreaterThan(70);
    expect(most).toBeLessThanOrEqual(MOST_LINKS);
  });

  it('goes one way round the first wheel and the other way round the second', () => {
    for (const [a, sa, b, sb] of cases) {
      const links = laid(a, sa, b, sb, 0.4);
      const turn = (middle: Point, size: Size) =>
        links
          .filter(({ x, y }) => Math.hypot(x - middle[0], y - middle[1]) < size * UNIT + 0.1)
          .map(({ x, y, along }) => Math.sign((x - middle[0]) * Math.sin(along) - (y - middle[1]) * Math.cos(along)));
      expect(new Set(turn(a, sa))).toEqual(new Set([1]));
      expect(new Set(turn(b, sb))).toEqual(new Set([-1]));
    }
  });

  it('has the one run lifted over the other where they cross, and lies flat on the wheels', () => {
    for (const [a, sa, b, sb] of cases)
      for (const angle of [0, 0.05, 0.1]) {
        const links = laid(a, sa, b, sb, angle);
        const far = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
        // where the two runs cross: between the wheels, by their sizes
        const t = sa / (sa + sb),
          cross: Point = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        const near = links.filter(({ x, y }) => Math.hypot(x - cross[0], y - cross[1]) < 0.75 * LINK);
        expect(near.length).toBeGreaterThanOrEqual(2);
        expect(Math.max(...near.map((l) => l.over))).toBeGreaterThan(0.45);
        expect(Math.min(...near.map((l) => l.over))).toBeLessThan(-0.45);
        for (const { x, y, over } of links) {
          expect(Math.abs(over)).toBeLessThanOrEqual(1);
          const along = ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / far;
          if (along < 0 || along > 1) expect(over).toBe(0);
        }
      }
    // a chain's never is
    layLinks({ a: [0, 0], sizeA: 1, b: [50, 0], sizeB: 1, angle: 0 }, (_x, _y, _along, _inner, over) =>
      expect(over).toBe(0),
    );
  });

  it('puts the teeth of the second wheel by the first’s, and turns it the other way', () => {
    for (const [a, sa, b, sb] of cases)
      for (const angle of [0, 0.03, 1, -7.7]) {
        const links = laid(a, sa, b, sb, angle),
          half = loopLength(a, sa, b, sb, true) / links.length / 2,
          other = followChain(a, sa, angle, b, sb, true),
          past = Math.atan2(b[1] - a[1], b[0] - a[0]),
          tooth = TURN / (TEETH * sb);
        let least = Infinity,
          off = 0;
        for (const { x, y, along } of links) {
          const dir = Math.atan2(y - half * Math.sin(along) - b[1], x - half * Math.cos(along) - b[0]),
            from = Math.abs(wrap(dir - past, TURN));
          if (from < least) [least, off] = [from, wrap(dir - other - tooth / 2, tooth) / tooth];
        }
        expect(Math.abs(off)).toBeLessThan(0.05);
        expect(followChain(a, sa, angle + 0.3, b, sb, true) - other).toBeCloseTo((-0.3 * sa) / sb, 9);
      }
  });
});

describe('a level with a belt, played', () => {
  it('is solved by it, and a hint puts it on', () => {
    const all = answers(BELTED);
    expect(all).toContainEqual([on(2, 0, 1), on(2, 1, 2), chain(0, 2)]);
    for (const answer of all) expect(solved(BELTED, answer)).toBe(true);
    expect(steps(BELTED, [on(2, 0, 1), on(2, 1, 2)], all)).toEqual([{ do: 'add', part: chain(0, 2) }]);
  });

  it('turns its wheels opposite ways with their teeth in it, and is saved and read again as any chain is', () => {
    const { game, store } = newGame(null, contentOf([BELTED]));
    for (const piece of [on(2, 0, 1), on(2, 1, 2), chain(0, 2)]) expect(game.place(piece)).toBeNull();
    const was = [game.motion.spring, game.motion.angle(2, 0)];
    for (let i = 0; i < 60; i++) game.step(DT);
    expect(game.motion.angle(2, 0) - was[1]).toBeCloseTo(-(game.motion.spring - was[0]), 9);
    expect(checkInvariants(game)).toEqual([]);
    expect(game.solved).toBe(true);
    game.persist();
    expect(newGame(store.json, contentOf([BELTED])).game.placed).toEqual(game.placed);
  });
});
