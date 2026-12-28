/** What a plate is dressed with, and that it is never in the way of the puzzle nor says anything of it. */
import { describe, expect, it } from 'vitest';
import { dress, KINDS, richness, type Fitting } from '../src/dress';
import { SIZES, type Level } from '../src/level';
import { LEVELS, PARTS, placing } from '../src/levels';
import { fromLine, PLAQUE } from '../src/room';
import { stand } from '../src/stand';
import { fits, fixed } from '../src/train';
import { holeAt, PLATE, UNIT } from '../src/view';
import { LONG, small } from './helpers';

const place = placing(PARTS),
  rich = (level: Level) => richness(place(level).number, place(level).of);
const apart = (a: { x: number; y: number }, [x, y]: readonly [number, number]) => Math.hypot(a.x - x, a.y - y);
/** Plates with their holes all to one side, so that there is room by turns at every edge, the foot and its plaque with them. */
const BARE = (
  [
    [0, 3.5],
    [0, -3.5],
    [2.5, 0],
    [-2.5, 0],
  ] as const
).flatMap(([x, y]) =>
  ['a', 'b', 'c'].map((name): Level => {
    const level = small(1, 2, [], `${name}${x}${y}`);
    return { ...level, middle: [level.middle[0] + x, level.middle[1] + y] };
  }),
);
/** The levels that are dressed: a rig has its plate to itself. */
const SOME = LEVELS.filter((level) => !level.rig);
/** Twice what the last level has, for a plate as full as it can be. */
const FULL = 2;
/** Every fitting of these levels as they are played, and of the bare plates as full as they can be. */
const each = (check: (level: Level, fitting: Fitting, all: Fitting[]) => void, levels: readonly Level[] = SOME) => {
  for (const level of [...levels, ...BARE]) {
    const all = dress(level, LEVELS.includes(level) ? rich(level) : FULL);
    for (const f of all) check(level, f, all);
  }
};

describe('what a plate is dressed with', LONG, () => {
  it('grows richer over the first of the levels alone, so that a longer game takes nothing from the plates there were', () => {
    // where there are no more than those it is over all of them
    expect([1, 11, 20].map((n) => richness(n, 20))).toEqual([0, 10 / 19, 1]);
    expect([1, 35, 69].map((n) => richness(n, 69))).toEqual([0, 0.5, 1]);
    // and where there are more, each of those is as it was, and all that come after are as rich as the last
    for (let n = 1; n <= 69; n++) expect(richness(n, 400), String(n)).toBe(richness(n, 69));
    expect([70, 132, 400].map((n) => richness(n, 400))).toEqual([1, 1, 1]);
    // one by itself is the last there is
    expect(richness(1, 1)).toBe(1);
  });

  it('is never where a wheel could be put, right or wrong, on either tier', () => {
    let tried = 0;
    each((level, f) => {
      for (let hole = 0; hole < level.holes.length; hole++)
        for (const size of SIZES)
          for (const tier of [0, 1] as const) {
            if (fits(level, [], { hole, tier, size })) continue;
            tried++;
            const gap = apart(f, holeAt(level, hole)) - size * UNIT - f.r;
            expect(gap, `${level.id}: a ${size} in ${hole} and the ${f.kind}`).toBeGreaterThanOrEqual(1);
          }
      // every level there is, since this one would be in the way of the puzzle
    }, LEVELS);
    expect(tried).toBeGreaterThan(300);
  });

  it('is clear of the level’s own wheels, and of every hole', () => {
    each((level, f) => {
      for (const { hole, size } of fixed(level))
        expect(apart(f, holeAt(level, hole)) - f.r - size * UNIT, `${level.id}: the ${f.kind}`).toBeGreaterThanOrEqual(
          1,
        );
      level.holes.forEach((_, hole) =>
        expect(apart(f, holeAt(level, hole)) - f.r, `${level.id}: the ${f.kind} and hole ${hole}`).toBeGreaterThan(4),
      );
    });
  });

  it('is inside the lines round the plate, and clear of its corners, its plaque and the rest of it', () => {
    each((level, f, all) => {
      const what = `${level.id}: the ${f.kind}`;
      expect(PLATE.w / 2 - Math.abs(f.x - PLATE.x) - f.r, what).toBeGreaterThanOrEqual(5);
      expect(PLATE.h / 2 - Math.abs(f.y - PLATE.y) - f.r, what).toBeGreaterThanOrEqual(5);
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          const x = PLATE.x + i * (PLATE.w / 2 - 9),
            y = PLATE.y + j * (PLATE.h / 2 - 9);
          // the screw, and the middle of the scroll to each side of it
          expect(apart(f, [x, y]) - f.r, what).toBeGreaterThan(3);
          expect(apart(f, [x - i * 8.4, y]) - f.r, what).toBeGreaterThan(3.5);
          expect(apart(f, [x, y - j * 8.4]) - f.r, what).toBeGreaterThan(3.5);
        }
      const outX = Math.max(0, Math.abs(f.x - PLAQUE.x) - PLAQUE.w / 2),
        outY = Math.max(0, f.y - PLAQUE.y - PLAQUE.h / 2);
      expect(Math.hypot(outX, outY) - f.r, what).toBeGreaterThan(1);
      for (const other of all)
        if (other !== f) expect(apart(f, [other.x, other.y]) - f.r - other.r, what).toBeGreaterThanOrEqual(1);
    });
  });

  it('is nothing at all on a level with a rig, where what is on the plate is the player’s and nothing else is', () => {
    const rigged = LEVELS.filter((level) => level.rig);
    expect(rigged.length).toBeGreaterThan(50);
    for (const level of rigged) expect(dress(level, FULL), level.id).toEqual([]);
  });

  it('leaves the level’s toy its room, and the shafts that run to it', () => {
    let near = Infinity;
    for (const level of LEVELS) {
      const at = stand(level);
      if (!at) continue;
      const { x, y, r, shafts } = at;
      for (const f of dress(level, FULL, at)) {
        expect(apart(f, [x, y]) - f.r - r, `${level.id}: the ${f.kind}`).toBeGreaterThanOrEqual(1);
        for (const shaft of shafts)
          for (let i = 1; i < shaft.length; i++) {
            const gap = fromLine([f.x, f.y], shaft[i - 1], shaft[i]) - f.r;
            expect(gap, `${level.id}: the ${f.kind} and a shaft`).toBeGreaterThanOrEqual(1.5);
            near = Math.min(near, gap);
          }
      }
    }
    // and comes as near as that lets it
    expect(near).toBeLessThan(2.5);
  });

  it('has the number on its plaque where no wheel comes', () => {
    const top = PLAQUE.y + PLAQUE.figure / 2;
    for (const level of LEVELS)
      for (let hole = 0; hole < level.holes.length; hole++)
        for (const size of SIZES) {
          if (fits(level, [], { hole, tier: 0, size }) && fits(level, [], { hole, tier: 1, size })) continue;
          const [x, y] = holeAt(level, hole),
            outX = Math.max(0, Math.abs(x - PLAQUE.x) - PLAQUE.w / 2);
          expect(Math.hypot(outX, y - top), `${level.id}: a ${size} in ${hole}`).toBeGreaterThanOrEqual(size * UNIT);
        }
  });

  it('is as large as its kind may be, and no more of a kind than there may be', () => {
    const seen = new Set<string>();
    each((level, f, all) => {
      seen.add(f.kind);
      const { least, most, count } = KINDS[f.kind];
      expect(f.r, `${level.id}: the ${f.kind}`).toBeGreaterThanOrEqual(least);
      expect(f.r, `${level.id}: the ${f.kind}`).toBeLessThanOrEqual(most);
      expect(all.filter((o) => o.kind === f.kind).length, `${level.id}: ${f.kind}s`).toBeLessThanOrEqual(count);
      expect(f.chance >= 0 && f.chance < 1).toBe(true);
    });
    expect([...seen].sort()).toEqual(Object.keys(KINDS).sort());
  });

  it('is little on the first plates and more on the last, and begins with glass where there is the room', () => {
    // by how far through the levels it is, and never more than four things
    const [level] = SOME,
      many = Array.from({ length: 21 }, (_, i) => dress(level, i / 20).length);
    expect(many.slice(0, 2)).toEqual([0, 0]);
    expect(many.at(-1)).toBe(4);
    expect(many.every((n, i) => n >= (many[i - 1] ?? 0))).toBe(true);
    for (const level of SOME) {
      // where its toy stands is long to work out, and is the same each time
      const at = stand(level),
        all = dress(level, 1, at),
        [first] = all;
      if (first.r >= KINDS.window.least) expect(first.kind, level.id).toBe('window');
      expect(dress(level, 0, at)).toEqual([]);
      expect(dress(level, 0.5, at)).toEqual(all.slice(0, 2));
    }
  });

  it('has a gem only where nothing larger will go: the room only ever gets less, so there is nothing after one but gems', () => {
    let gems = 0;
    each((level, f, all) => {
      if (f.kind !== 'gem') return;
      gems++;
      expect(new Set(all.slice(all.indexOf(f)).map((o) => o.kind)), level.id).toEqual(new Set(['gem']));
    });
    expect(gems).toBeGreaterThan(10);
  });

  it('comes close to the plaque where there is the room, and to every edge', () => {
    let [foot, side, top] = [Infinity, Infinity, Infinity];
    each((_, f) => {
      const outX = Math.max(0, Math.abs(f.x - PLAQUE.x) - PLAQUE.w / 2),
        outY = Math.max(0, f.y - PLAQUE.y - PLAQUE.h / 2);
      foot = Math.min(foot, Math.hypot(outX, outY) - f.r);
      side = Math.min(side, PLATE.w / 2 - Math.abs(f.x - PLATE.x) - f.r);
      top = Math.min(top, PLATE.h / 2 - f.y + PLATE.y - f.r);
    });
    expect(foot).toBeLessThan(3);
    expect(side).toBeLessThan(6);
    expect(top).toBeLessThan(6.5);
  });

  it('is the same every time, and another level’s is another', () => {
    for (const level of SOME) expect(dress(level, 0.5)).toEqual(dress(level, 0.5));
    const all = SOME.map((level) => dress(level, 1));
    expect(new Set(all.map((d) => JSON.stringify(d))).size).toBe(SOME.length);
    // and by more than where the room is: two plates cut alike and named apart are not dressed alike
    const alike = ['a', 'b', 'c', 'd', 'e'].map((id) =>
      dress(small(1, 2, [], id), 1)
        .map((f) => f.kind)
        .join(),
    );
    expect(new Set(alike).size).toBeGreaterThan(1);
  });

  it('says nothing of the answer: a plate that wants another speed is dressed the same', () => {
    expect(dress(small(1, 2), 1)).toEqual(dress(small(-3, 1), 1));
    expect(dress(small(1, 2), 1).length).toBeGreaterThan(2);
  });
});
