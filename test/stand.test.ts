/** Where a level's toy stands, and that nothing that could ever be on the plate comes over it or hides it. */
import { describe, expect, it } from 'vitest';
import { SIZES, type Level, type Point } from '../src/level';
import { LEVELS } from '../src/levels';
import { everyWheel, fromLine, largest, Room } from '../src/room';
import { lanes, LEAST_ROOM, MOST_ROOM, seen, stand } from '../src/stand';
import { allWheels, chainsOf, fits, runs, type Chain, type Part, type Piece } from '../src/train';
import { DIAL_R, DIAL_Z, hides, holeAt, onPlate, PLATE, THICK, TIER_Z, UNIT } from '../src/view';
import answers from '../src/answers.json';
import { LONG, small } from './helpers';

/** Those with a toy: a rig stands by `seat.ts`. */
const TOYED = LEVELS.filter((level) => level.toy);

const stood = (level: Level) => stand(level)!;
const inside = ({ x, y }: { x: number; y: number }, [px, py]: readonly [number, number]) => Math.hypot(x - px, y - py);

describe('where a toy stands', LONG, () => {
  it('is a place on every level that has one, with the room for it to be worth looking at and no more than it takes', () => {
    const rooms = TOYED.map((level) => stood(level).r);
    for (const r of rooms) {
      expect(r).toBeGreaterThanOrEqual(LEAST_ROOM);
      expect(r).toBeLessThanOrEqual(MOST_ROOM);
    }
    expect(Math.max(...rooms)).toBe(MOST_ROOM);
  });

  it('is nowhere on a level that sets nothing working, nor on a plate with no room', () => {
    expect(stand({ ...TOYED[0], toy: null })).toBe(null);
    // a hole to every second place there is, so that there is a wheel to come wherever it might stand
    const holes = Array.from({ length: 35 }, (_, i): [number, number] => [(i % 5) * 2, Math.floor(i / 5) * 2]);
    expect(stood({ ...small(1, 2), holes, middle: [4, 6], toy: 'bell' }).r).toBeLessThan(LEAST_ROOM);
  });

  it('is clear of every wheel there could be, right or wrong, and of all that one hides from the eye', () => {
    let tried = 0;
    for (const level of TOYED) {
      const at = stood(level);
      for (let hole = 0; hole < level.holes.length; hole++)
        for (const size of SIZES)
          for (const tier of [0, 1] as const) {
            const own = allWheels(level, []).some((p) => p.hole === hole && p.tier === tier && p.size === size);
            if (!own && fits(level, [], { hole, tier, size })) continue;
            tried++;
            const [x, y] = holeAt(level, hole),
              what = `${level.id}: a ${size} in ${hole}`;
            expect(inside(at, [x, y]) - size * UNIT - at.r, what).toBeGreaterThanOrEqual(1);
            // the top of it, as far up the plate as the eye sees it
            const up = hides(TIER_Z[tier] + THICK / 2);
            expect(inside(at, [x, y + up]) - size * UNIT - at.r, what).toBeGreaterThanOrEqual(0.5);
          }
      for (const { hole } of level.dials) {
        const [x, y] = holeAt(level, hole);
        expect(inside(at, [x, y + hides(DIAL_Z)]) - DIAL_R - at.r, `${level.id}: a dial`).toBeGreaterThanOrEqual(0.5);
      }
      for (const [x, y] of level.holes.map((_, i) => holeAt(level, i)))
        expect(inside(at, [x, y]) - at.r, `${level.id}: a hole`).toBeGreaterThan(4);
    }
    expect(tried).toBeGreaterThan(200);
  });

  it('is clear of every chain there could be, and so of the one that is in the answer', () => {
    let chained = 0;
    for (const level of TOYED) {
      const at = stood(level),
        all = lanes(level);
      expect(all.length > 0, level.id).toBe(level.chains > 0);
      for (const [from, to] of all) expect(fromLine([at.x, at.y], from, to) - at.r, level.id).toBeGreaterThanOrEqual(2);
      for (const answer of (answers as unknown as Record<string, Piece[][]>)[level.id])
        for (const chain of chainsOf(answer)) {
          const size = (hole: number) =>
            allWheels(level, answer).find((p) => p.hole === hole && p.tier === chain.tier)!.size;
          for (const [ax, ay, bx, by] of runs(level, chain, size(chain.from), size(chain.to))) {
            chained++;
            const up = hides(TIER_Z[chain.tier]),
              [x, y] = onPlate(level, ax, ay),
              [u, v] = onPlate(level, bx, by);
            expect(
              all.some(([p, q]) => Math.hypot(p[0] - x, p[1] - y - up, q[0] - u, q[1] - v - up) < 1e-6),
              `${level.id}: the answer's chain is one of them`,
            ).toBe(true);
          }
        }
    }
    expect(chained).toBe(12);
  });

  it('goes by every chain that could be put on, and by none that could not', () => {
    for (const level of LEVELS.filter((l) => l.chains)) {
      const own = allWheels(level, []);
      let could = 0;
      for (const tier of [0, 1] as const) {
        const wheels: Part[] = [
          ...own.filter((p) => p.tier === tier),
          ...level.holes.flatMap((_, hole) => SIZES.map((size) => ({ hole, tier, size }))),
        ];
        for (const a of wheels)
          for (const b of wheels) {
            if (a.hole >= b.hole) continue;
            const on: Piece[] = [];
            const goes = (p: Part) => {
              if (own.includes(p)) return true;
              if (fits(level, on, p)) return false;
              on.push(p);
              return true;
            };
            const chain: Chain = { tier, from: a.hole, to: b.hole };
            if (goes(a) && goes(b) && !fits(level, on, chain)) could++;
          }
      }
      expect(could, level.id).toBeGreaterThan(0);
      // it has two runs
      expect(lanes(level).length, level.id).toBe(could * 2);
    }
  });

  it('is on the plate, inside the lines round it', () => {
    for (const level of TOYED) {
      const { x, y, r } = stood(level);
      expect(PLATE.w / 2 - Math.abs(x - PLATE.x) - r, level.id).toBeGreaterThanOrEqual(5);
      expect(PLATE.h / 2 - Math.abs(y - PLATE.y) - r, level.id).toBeGreaterThanOrEqual(5);
    }
  });

  it('says nothing of the answer: a level that wants another speed has it in the same place', () => {
    for (const level of TOYED) {
      const other = { ...level, dials: level.dials.map((d) => ({ ...d, want: { n: -3, d: 5 } })) };
      expect(stand(other), level.id).toEqual(stand(level));
    }
  });
});

describe('the shafts that run to it', () => {
  it('go one from each dial to the toy, with a corner at the most, and over no other hole', () => {
    let corners = 0;
    for (const level of TOYED) {
      const { x, y, shafts } = stood(level);
      expect(shafts.length, level.id).toBe(level.dials.length);
      shafts.forEach((way, i) => {
        const { hole } = level.dials[i];
        expect(way[0]).toEqual(holeAt(level, hole));
        expect(way.at(-1)).toEqual([x, y]);
        expect([2, 3]).toContain(way.length);
        corners += way.length - 2;
        for (let k = 1; k < way.length; k++)
          level.holes.forEach((_, h) => {
            if (h !== hole)
              expect(fromLine(holeAt(level, h), way[k - 1], way[k]), `${level.id}: hole ${h}`).toBeGreaterThanOrEqual(
                5.6,
              );
          });
      });
    }
    expect(corners).toBeGreaterThan(0);
  });

  it('go straight where they can, and the shortest way about where they cannot', () => {
    for (const level of TOYED) {
      const { x, y, shafts } = stood(level);
      shafts.forEach((way, i) => {
        const from = holeAt(level, level.dials[i].hole),
          straight = Math.hypot(x - from[0], y - from[1]);
        const barred = level.holes.some(
          (_, h) => h !== level.dials[i].hole && fromLine(holeAt(level, h), from, [x, y]) < 5.6,
        );
        expect(way.length, level.id).toBe(barred ? 3 : 2);
        if (!barred) return;
        const long = Math.hypot(way[1][0] - from[0], way[1][1] - from[1]) + Math.hypot(way[1][0] - x, way[1][1] - y);
        expect(long / straight, `${level.id}: about`).toBeLessThan(1.5);
        // and no corner a few steps from it, that is on the plate and clear, makes it shorter
        const [cx, cy] = way[1],
          { hole } = level.dials[i],
          clear = (a: Point, b: Point) =>
            level.holes.every((_, h) => h === hole || fromLine(holeAt(level, h), a, b) >= 5.6);
        for (let dx = -60; dx <= 60; dx += 4)
          for (let dy = -60; dy <= 60; dy += 4) {
            const at: Point = [cx + dx, cy + dy];
            if (Math.abs(at[0] - PLATE.x) > PLATE.w / 2 - 8 || Math.abs(at[1] - PLATE.y) > PLATE.h / 2 - 8) continue;
            const by = Math.hypot(at[0] - from[0], at[1] - from[1]) + Math.hypot(at[0] - x, at[1] - y);
            if (by < long - 1e-9) expect(clear(from, at) && clear(at, [x, y]), `${level.id}: ${dx},${dy}`).toBe(false);
          }
      });
    }
  });
});

describe('the room on a plate', () => {
  it('is measured from a line’s length, and not from the line it lies on', () => {
    expect(fromLine([1, 2], [0, 0], [4, 0])).toBe(2);
    expect(fromLine([-3, 4], [0, 0], [4, 0])).toBe(5);
    expect(fromLine([7, 4], [0, 0], [4, 0])).toBe(5);
    expect(fromLine([3, 4], [0, 0], [0, 0])).toBe(5);
    expect(fromLine([0, 2], [0, 0], [2, 2])).toBeCloseTo(Math.SQRT2, 9);
  });

  it('is less by whatever is kept off, and no more for it', () => {
    const room = new Room(small(1, 2)),
      at = room.widest(),
      [x, y] = room.at(at),
      was = Float32Array.from(room.free);
    room.keepOff([x + 3, y + 4], 2);
    expect(room.free[at]).toBeCloseTo(3, 5);
    room.keepOffLine([x - 9, y + 2], [x + 9, y + 2], 1);
    expect(room.free[at]).toBeCloseTo(1, 5);
    expect(room.free.every((f, k) => f <= was[k])).toBe(true);
    expect(room.widest()).not.toBe(at);
    expect(room.free[room.widest()]).toBe(Math.max(...room.free));
  });

  it('is read at any point between those it is reckoned at, and is less past the last of them by as far as that is', () => {
    const room = new Room(small(1, 2)),
      { free } = room,
      wide = Array.from(free).findIndex((_, k) => room.at(k)[1] > room.at(0)[1]),
      // the last that has another to its right and another over it
      last = free.length - wide - 2;
    for (const k of [0, 7, wide - 2, wide, 3 * wide + 20, last])
      expect(room.round(...room.at(k)), `${k}`).toBeCloseTo(free[k], 4);
    const k = 40 * wide + 30,
      [x, y] = room.at(k);
    const [a, b, c, d] = [free[k], free[k + 1], free[k + wide], free[k + wide + 1]];
    expect(Math.abs(a - b) + Math.abs(a - c)).toBeGreaterThan(0.5);
    expect(room.round(x + 0.25, y)).toBeCloseTo(0.75 * a + 0.25 * b, 5);
    expect(room.round(x, y + 0.25)).toBeCloseTo(0.75 * a + 0.25 * c, 5);
    expect(room.round(x + 0.5, y + 0.5)).toBeCloseTo((a + b + c + d) / 4, 5);
    const [[left, foot], [right, top]] = [room.at(0), room.at(last)];
    expect(room.round(left - 5, foot)).toBeCloseTo(free[0] - 5, 5);
    expect(room.round(left - 3, foot - 4)).toBeCloseTo(free[0] - 5, 5);
    expect(room.round(right + 6, top + 8)).toBeCloseTo(free[last] - 10, 5);
  });

  it('that is always seen is less by what is behind a dial, which a level with a rig has none of', () => {
    // over a dial whose wheel is a small one on the lower tier: nothing else there hides as much
    const level = small(1, 2),
      [{ hole }] = level.dials,
      [x, y] = holeAt(level, hole),
      top: Point = [x, y + hides(DIAL_Z) + DIAL_R],
      wheel = hides(TIER_Z[0] + THICK / 2) + UNIT;
    const { rig } = LEVELS.find((l) => l.rig)!,
      dialled = seen(level).round(...top),
      rigged = seen({ ...level, toy: null, rig }).round(...top);
    // each is kept off by the same again, so the dial hides more by as much as it stands out past the wheel
    expect(rigged - dialled).toBeCloseTo(hides(DIAL_Z) + DIAL_R - wheel, 0);
    expect(rigged).toBeGreaterThan(dialled + 1.5);
  });

  it('is kept off a box by how far it is from the nearest of it, side or corner, and within it', () => {
    const room = new Room(small(1, 2)),
      at = room.widest(),
      [x, y] = room.at(at),
      kept = (box: { x: number; y: number; w: number; h: number }, r: number) => {
        const one = new Room(small(1, 2));
        one.keepOffBox(box, r);
        return one.free[at];
      };
    expect(room.free[at]).toBeGreaterThan(5);
    // to the side of it, under it, and off its corner by a three and a four
    expect(kept({ x: x + 10, y, w: 14, h: 40 }, 1)).toBeCloseTo(2, 5);
    expect(kept({ x, y: y - 10, w: 40, h: 12 }, 1)).toBeCloseTo(3, 5);
    expect(kept({ x: x + 8, y: y - 9, w: 10, h: 10 }, 2)).toBeCloseTo(3, 5);
    // and nothing is left of what is inside it
    expect(kept({ x, y, w: 4, h: 4 }, 1.5)).toBeCloseTo(-1.5, 5);
    expect(kept({ x: x + 60, y, w: 4, h: 4 }, 1)).toBe(room.free[at]);
  });

  it('is reckoned from every wheel that fits by itself, and the level’s own', () => {
    const level = small(1, 2),
      all = everyWheel(level);
    expect(all).toContainEqual({ hole: 0, tier: 0, size: 1 });
    expect(all).toContainEqual({ hole: 1, tier: 0, size: 1 });
    for (const p of all.slice(1 + level.dials.length)) expect(fits(level, [], p)).toBe(null);
    expect(new Set(all.map((p) => JSON.stringify(p))).size).toBe(all.length);
  });

  it('goes over the largest wheel in each hole and tier, and no others', () => {
    for (const level of TOYED) {
      const all = everyWheel(level),
        most = largest(level),
        where = (p: Part) => `${p.hole} ${p.tier}`;
      expect(new Set(most.map(where)), level.id).toEqual(new Set(all.map(where)));
      expect(most.length, level.id).toBe(new Set(all.map(where)).size);
      for (const p of most)
        expect(p.size, level.id).toBe(Math.max(...all.filter((q) => where(q) === where(p)).map((q) => q.size)));
    }
  });
});
