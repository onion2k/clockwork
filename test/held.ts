/**
 * What every level with a toy, a rig, a stage or a tray is held to, whichever list it is in: the game's own levels have it
 * from the tests of each, and the puzzles for the days from `days-held.test.ts`.
 */
import { expect } from 'vitest';
import { PAINT } from '../src/craft';
import { Toy } from '../src/toy';
import { Toys } from '../src/toys';
import type { Pool } from '../src/pool';
import { stand, type Stand } from '../src/stand';
import { lanes } from '../src/stand';
import { FRAME, HIGH, PLATE_THICK, TOY_ASLANT, toyScale, WIDE, deep, ROOM } from '../src/well';
import {
  DIAL_R,
  DIAL_Z,
  EASEL,
  eyeFor,
  hides,
  holeAt,
  onPlate,
  PLATE,
  seenAt,
  THICK,
  TIER_Z,
  TILT,
  TRAY,
  UNIT,
} from '../src/view';
import { fromLine } from '../src/room';
import { allWheels, chainsOf, fits, runs, type Piece } from '../src/train';
import { SIZES, type Level, type Point, type StagePlan } from '../src/level';
import { reach, type Seat } from '../src/seat';
import { beyond } from '../src/window';
import { Stage } from '../src/stage';
import type { Motion } from '../src/motion';
import { Rig } from '../src/rig';
import { Rigs } from '../src/rigs';
import { planTray } from '../src/tray';
import { isDrawn } from '../src/level';
import { SPRING, told } from './staging';

/** Where a level's rig stands. */
export const stood = (level: Level) => stand(level)!;
export const inside = ({ x, y }: { x: number; y: number }, [px, py]: readonly [number, number]) =>
  Math.hypot(x - px, y - py);

type Seats = (level: Level) => Seat | null;
/** What of a toy is drawn before the toy itself, which stands still: its well and the frame round that. */
const ROUND_IT = 2;
/** How many triangles a toy may take, its well and all, and how many things to draw: as many as a rig. */
const MOST = 32_000,
  THINGS = 46;

/** The level's toy, its dials so far round and its lamps so bright. */
export const toyOf = (level: Level, over: number, lit: boolean) => {
  const toy = new Toy();
  toy.opened(level);
  toy.step(
    level.dials.map((_, i) => ({ hand: over * (i ? -1.7 : 1) })),
    lit ? 9 : -1,
  );
  return toy;
};
/** Goes over every point of everything that is drawn, by the toy's own measure. Where it stands is told and not asked, since that is long to work out. */
export function points(
  { x, y, r }: Stand,
  pools: readonly Pool[],
  each: (r: number, z: number, pool: Pool, x: number, y: number) => void,
) {
  const k = toyScale(r);
  for (const pool of pools) {
    const p = pool.mesh.positions;
    for (let n = 0; n < pool.count; n++) {
      const m = pool.matrices.subarray(n * 16, n * 16 + 16);
      const at = (i: number, a: number) => m[a] * p[i] + m[4 + a] * p[i + 1] + m[8 + a] * p[i + 2] + m[12 + a];
      for (let i = 0; i < p.length; i += 3) {
        const [u, v] = [(at(i, 0) - x) / k, (at(i, 1) - y) / k];
        each(Math.hypot(u, v - TOY_ASLANT), at(i, 2) / k + WIDE, pool, u, v);
      }
    }
  }
}

/** Points along a line, a unit apart. */
export const along = ([ax, ay]: Point, [bx, by]: Point): Point[] => {
  const n = Math.ceil(Math.hypot(bx - ax, by - ay));
  return Array.from({ length: n + 1 }, (_, i): Point => [ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n]);
};
/** Every opening there is in a level's plate, as how far a point is outside it, by what it is. */
export const openings = (level: Level, seat: Seats): [string, (p: Point) => number][] => {
  const { window, ports, eyes } = seat(level)!;
  return [
    ['window', (p) => beyond(window, ...p)],
    ...ports.map((port, i): [string, (p: Point) => number] => [
      i ? 'port of the last wheel' : 'port of the spring',
      (p) => fromLine(p, port!.from, port!.to) - port!.r,
    ]),
    ...eyes.map((eye, i): [string, (p: Point) => number] => [
      `opening over the ${i ? 'last wheel' : 'spring'}'s roller`,
      (p) => fromLine(p, eye.from, eye.to) - eye.r,
    ]),
  ];
};

/** The cut edge of a toy’s window is lined all the way round. */
export function toysLined(TOYED: readonly Level[]) {
  for (const level of TOYED) {
    const place = stand(level)!,
      { pools } = new Toys().still(level, place),
      { x, y, r } = place,
      { mesh, matrices } = pools[0],
      round = new Set<number>();
    for (let i = 0; i < mesh.positions.length; i += 3) {
      const at = (a: number) =>
        [0, 1, 2].reduce((all, n) => all + matrices[n * 4 + a] * mesh.positions[i + n], matrices[12 + a]);
      // the opening goes a quarter past the window, and what lines it is between the two
      const out = Math.hypot(at(0) - x, at(1) - y) - (r - FRAME);
      if (at(2) <= -PLATE_THICK && out > 0 && out < 0.25)
        round.add(Math.round((Math.atan2(at(1) - y, at(0) - x) / Math.PI) * 18));
    }
    expect(round.size, level.id).toBeGreaterThanOrEqual(36);
  }
}

/** No lamp of a toy is behind the cut edge of the plate. */
export function toysLampsSeen(TOYED: readonly Level[]) {
  const toys = new Toys(),
    cut: string[] = [];
  for (const level of TOYED) {
    const at = stand(level)!;
    toys.still(level, at);
    const k = toyScale(at.r),
      lamps = toys.pools.filter((pool) => pool.finish === PAINT.lamp);
    let most = 0;
    for (let i = 0; i < 24; i++) {
      for (const pool of toys.pools) pool.count = 0;
      toys.write(toyOf(level, i * 0.37 - 2, true));
      // where each is seen as the eye goes by the foot of that edge, which is up the plate from here for what is deeper
      points(at, lamps, (_r, z, _a, x, y) => {
        const under = WIDE - z - PLATE_THICK / k;
        if (under > 0) most = Math.max(most, Math.hypot(x, y - under * Math.tan(TILT)) - WIDE);
      });
    }
    if (most > 0.1) cut.push(`${level.id}: ${most.toFixed(2)} of a lamp`);
  }
  expect(cut).toEqual([]);
}

/** A toy is all in its own well. */
export function toysInTheirWells(TOYED: readonly Level[]) {
  const toys = new Toys();
  for (const level of TOYED) {
    const at = stand(level)!,
      { pools } = toys.still(level, at),
      // the shafts on the plate, and the light down them, are the plate's
      [threads, ...moving] = toys.pools,
      shafts = pools.length - (at.shafts.some((way) => way.length > 2) ? 2 : 1);
    let far = 0,
      high = 0,
      low = 0;
    const measure = (r: number, z: number) => {
      far = Math.max(far, r);
      high = Math.max(high, z);
      low = Math.min(low, z);
    };
    points(at, pools.slice(ROUND_IT, shafts), measure);
    for (let i = 0; i < 24; i++) {
      for (const pool of toys.pools) pool.count = 0;
      toys.write(toyOf(level, i * 0.37 - 2, i % 2 === 0));
      expect(threads.count > 0, level.id).toBe(i % 2 === 0);
      points(at, moving, measure);
    }
    // it goes on a little under the plate past the edge of its window, and under the floor where it is let into that
    expect(far, `${level.id}: how far out`).toBeLessThan(WIDE + 1.2);
    expect(high, `${level.id}: how high`).toBeLessThan(HIGH + 0.3);
    expect(low, `${level.id}: how low`).toBeGreaterThan(-1.2);
    // and there is something of it: it fills its window, and stands up off the floor
    expect(far, `${level.id}: how far out`).toBeGreaterThan(7);
    expect(high, `${level.id}: how high`).toBeGreaterThan(5);
  }
}

/** A toy is few enough triangles and things to draw. */
export function toysFewEnough(TOYED: readonly Level[]) {
  const toys = new Toys();
  for (const level of TOYED) {
    const { pools } = toys.still(level, stand(level));
    for (const pool of toys.pools) pool.count = 0;
    toys.write(toyOf(level, 1, true));
    const all = [...pools, ...toys.pools];
    expect(
      all.reduce((n, pool) => n + (pool.count * pool.mesh.indices.length) / 3, 0),
      level.id,
    ).toBeLessThan(MOST);
    expect(all.length, level.id).toBeLessThan(THINGS);
  }
}

/** A toy is clear of every wheel there could be; how many there were is told. */
export function toysClearOfWheels(TOYED: readonly Level[]) {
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
  return tried;
}

/** A toy is clear of every chain there could be; how many runs the answers’ chains have is told. */
export function toysClearOfChains(
  TOYED: readonly Level[],
  answers: Readonly<Record<string, readonly (readonly Piece[])[]>>,
) {
  let chained = 0;
  for (const level of TOYED) {
    const at = stood(level),
      all = lanes(level);
    expect(all.length > 0, level.id).toBe(level.chains > 0);
    for (const [from, to] of all) expect(fromLine([at.x, at.y], from, to) - at.r, level.id).toBeGreaterThanOrEqual(2);
    for (const answer of answers[level.id])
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
  return chained;
}

/** A toy is inside the lines round its plate. */
export function toysOnThePlate(TOYED: readonly Level[]) {
  for (const level of TOYED) {
    const { x, y, r } = stood(level);
    expect(PLATE.w / 2 - Math.abs(x - PLATE.x) - r, level.id).toBeGreaterThanOrEqual(5);
    expect(PLATE.h / 2 - Math.abs(y - PLATE.y) - r, level.id).toBeGreaterThanOrEqual(5);
  }
}

/** A shaft runs from each dial to the toy, over no other hole; how many corners there are is told. */
export function toysShafts(TOYED: readonly Level[]) {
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
  return corners;
}

/** A rig is seen past every wheel there could be; how many there were is told. */
export function rigsSeen(RIGGED: readonly Level[], seat: Seats) {
  let tried = 0;
  for (const level of RIGGED) {
    const its = allWheels(level, []);
    for (const [name, out] of openings(level, seat))
      for (let hole = 0; hole < level.holes.length; hole++)
        for (const size of SIZES)
          for (const tier of [0, 1] as const) {
            const own = its.some((p) => p.hole === hole && p.tier === tier && p.size === size);
            if (!own && fits(level, [], { hole, tier, size })) continue;
            const [x, y] = holeAt(level, hole),
              up = hides(TIER_Z[tier] + THICK / 2);
            tried++;
            const what = `${level.id}: a ${size} in ${hole}, and the ${name}`;
            // the room is gone over a unit at a time, and read between; and the frame is outside what it is round
            expect(out([x, y]) - size * UNIT, what).toBeGreaterThanOrEqual(0.4);
            expect(out([x, y + up]) - size * UNIT, what).toBeGreaterThanOrEqual(-0.5);
          }
  }
  return tried;
}

/** No hole is near what is open for a rig. */
export function rigsClearOfHoles(RIGGED: readonly Level[], seat: Seats) {
  for (const level of RIGGED)
    for (const [name, out] of openings(level, seat))
      level.holes.forEach((_, hole) =>
        expect(out(holeAt(level, hole)), `${level.id}: the ${name} and hole ${hole}`).toBeGreaterThan(4.3),
      );
}

/** Nothing of a rig is under where a chain could be laid. */
export function rigsClearOfChains(RIGGED: readonly Level[], seat: Seats) {
  for (const level of RIGGED) {
    const [[, out]] = openings(level, seat);
    for (const [from, to] of lanes(level))
      for (const p of along(from, to)) expect(out(p), level.id).toBeGreaterThan(1.4);
  }
}

/** A rig is inside the lines round its plate, and is not most of it. */
export function rigsOnThePlate(RIGGED: readonly Level[], seat: Seats) {
  for (const level of RIGGED) {
    const { x, y, w, h } = reach(seat(level)!);
    expect(PLATE.w / 2 - Math.abs(x - PLATE.x) - w / 2, level.id).toBeGreaterThanOrEqual(4.9);
    expect(PLATE.h / 2 - Math.abs(y - PLATE.y) - h / 2, level.id).toBeGreaterThanOrEqual(4.9);
    // and is worth looking at, and is not most of the plate: that is the player's
    expect(w * h, level.id).toBeGreaterThan(400);
    // but a drawing is what the level is, and has a little more
    expect(w * h, level.id).toBeLessThan((isDrawn(level.rig!) ? 0.36 : 0.32) * PLATE.w * PLATE.h);
  }
}

/** A stage has nothing go wrong, and is heard, at the pace its level turns it. */
export function stagesRun(staged: readonly Level[]) {
  // the sweets were once geared to go twice as fast as they can slide, so that the last of each run went on the floor with all of it right
  for (const at of staged) {
    const stage = new Stage(at.rig as StagePlan, at),
      { n, d } = at.dials[0].want;
    let wrong = 0,
      rang = 0;
    for (let t = 0; t < 40; t += 1 / 60) {
      stage.step(told({ gone: SPRING / 60, speed: n / d, right: true, lit: t > 4 }));
      if (t <= 4) continue;
      wrong += stage.jolted ? 1 : 0;
      rang += stage.rang ? 1 : 0;
    }
    expect(wrong, at.id).toBe(0);
    expect(rang, at.id).toBeGreaterThan(5);
  }
}

/** What lies in each tray lies where it can be had. */
export function traysFit(levels: readonly Level[]) {
  for (const level of levels) {
    const { cells, cups, step, chain, lost } = planTray(level);
    if (lost) {
      expect(Math.abs(lost.x - TRAY.x) + lost.r, level.id).toBeLessThan(TRAY.w / 2 - 4.5);
      expect(Math.abs(lost.y - TRAY.y) + lost.r, level.id).toBeLessThan(TRAY.h / 2 - 4.5);
      for (const c of cells)
        if (c.size !== lost.size)
          expect(Math.hypot(lost.x - c.x, lost.y - c.y), level.id).toBeGreaterThan(c.r + lost.r);
    }
    const wide = TRAY.w / 2 - 4.5,
      tall = TRAY.h / 2 - 4.5;
    for (const { x, y, r } of [...cells, ...(step ? [step] : [])]) {
      expect(Math.abs(x - TRAY.x) + r, level.id).toBeLessThan(wide);
      expect(Math.abs(y - TRAY.y) + r, level.id).toBeLessThan(tall);
    }
    // the chain lies in a loop of a 1 and a half either side of its middle
    if (chain) {
      expect(Math.abs(chain.x - TRAY.x) + 13 * chain.scale, level.id).toBeLessThan(wide);
      expect(Math.abs(chain.y - TRAY.y) + 11.5 * chain.scale, level.id).toBeLessThan(tall);
    }
    for (const [i, { x, y }] of cups.entries()) {
      expect(Math.abs(x - TRAY.x) + 1.6, level.id).toBeLessThan(wide);
      for (const o of cups.slice(i + 1)) expect(Math.hypot(x - o.x, y - o.y), level.id).toBeGreaterThan(3.4);
      for (const c of cells) expect(Math.hypot(x - c.x, y - c.y), level.id).toBeGreaterThan(c.r + 1.6);
    }
  }
}

/** A finger has 44 pixels to each thing in a tray, on a phone. */
export function traysFingered(levels: readonly Level[]) {
  const eye = eyeFor(390, 844);
  for (const level of levels) {
    const { cells, step, chain, cellW } = planTray(level);
    const xs = [...cells, ...(step ? [step] : []), ...(chain ? [chain] : [])].map(
      ({ x, y }) => seenAt(eye, x, y)[0] * 390,
    );
    for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1], level.id).toBeGreaterThan(44);
    // and no two of them share a place
    const at = [...cells, ...(step ? [step] : []), ...(chain ? [chain] : [])].map((c) => c.x);
    for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1], level.id).toBeCloseTo(cellW, 9);
  }
}

/** The most triangles there may be to one: a plate with all there is round it has the rest of what may be drawn. */
export const MOST_ON_A_BOARD = 40_000;

/**
 * A machine that stands on a board is drawn inside the board and its well, with no more triangles than that, and none of
 * its pools is asked for more than it holds; driven at each of these speeds, so many jumps to a turn, right or not.
 */
export function standsOnItsBoard(
  level: Level,
  goes: readonly (readonly [speed: number, jumps: number, right: boolean])[],
) {
  keepsToItsBoard(
    level,
    goes.map(([speed, jumps, right]) => (rig, spring, n) => {
      const beat = jumps ? ((-spring / (Math.PI * 2)) * jumps) % 1 : 0;
      rig.step(8 / 60, spring, speed, right ? n / 10 : -1, 0, speed * spring, jumps, beat);
      return [speed, 0];
    }),
  );
}
/** The same of three who keep time, driven by both last wheels, each of which is right by itself: as fast as it should go so many times over. */
export function threeStandOnTheirBoard(level: Level, goes: readonly (readonly [blue: number, yellow: number])[]) {
  const wants = level.dials.map(({ want }) => want.n / want.d);
  keepsToItsBoard(
    level,
    goes.map((share) => (rig, spring, n) => {
      const speeds = wants.map((want, i) => want * share[i]),
        right = share.map((of) => of === 1),
        motion = {
          spring,
          dials: wants.map(() => ({ hand: NaN })),
          beat: 0,
          turning: (i: number) => speeds[i],
          jumpsOf: () => 0,
          reading: (i: number) => (right[i] ? ('right' as const) : ('slow' as const)),
        };
      rig.watch(8 / 60, motion as unknown as Motion, right.every(Boolean) ? n / 10 : -1);
      return [speeds[0], speeds[1]];
    }),
  );
}

/** A step of a rig, with the spring so far round and so many steps after it was driven so; and how fast each last wheel goes for the spring's one. */
type Drives = (rig: Rig, spring: number, n: number) => readonly [last: number, other: number];
export function keepsToItsBoard(level: Level, goes: readonly Drives[]) {
  const rigs = new Rigs(),
    { pools: still } = rigs.still(level),
    scale = level.rig!.scale,
    rig = new Rig();
  rig.opened(level);
  const down = deep(level.rig!);
  const high = (pool: Pool) => {
    const { positions: p } = pool.mesh;
    let least = Infinity,
      most = -Infinity,
      wide = 0;
    for (let n = 0; n < pool.count; n++) {
      const m = pool.matrices.subarray(n * 16, n * 16 + 16);
      for (let v = 0; v < p.length; v += 3) {
        const z = m[2] * p[v] + m[6] * p[v + 1] + m[10] * p[v + 2] + m[14];
        least = Math.min(least, z);
        most = Math.max(most, z);
        // what is under the bench is hidden by that, and the rest has to be under the board
        if (z > -11) wide = Math.max(wide, Math.abs(m[0] * p[v] + m[4] * p[v + 1] + m[8] * p[v + 2] + m[12] - EASEL.x)); // prettier-ignore
      }
    }
    return [least, most, wide];
  };
  const held = (pool: Pool, what: string) => {
    if (!pool.count) return;
    const [least, most, wide] = high(pool);
    expect(wide, `${what} goes out to`).toBeLessThan(EASEL.w / 2);
    expect(most, `${what} goes up to`).toBeLessThanOrEqual(ROOM * scale - down + 1e-3);
    expect(least, `${what} goes down to`).toBeGreaterThan(-down - 2.5);
  };
  // the walls of the well itself, and the wire round it, are not the machine's
  still.filter((pool) => pool.down > 0).forEach((pool, i) => held(pool, `what stands ${i}`));
  const moving = rigs.pools.filter((pool) => pool.down > 0);
  let drawn = 0,
    fullest = 0;
  for (const drive of goes)
    for (let n = 0; n < 160; n++) {
      const spring = -(drawn / 60) * 0.9 * 8;
      const [last, other] = drive(rig, spring, n);
      drawn++;
      if (n % 8) continue;
      for (const pool of rigs.pools) pool.count = 0;
      rigs.write(rig, spring, spring * last, spring * other);
      fullest = Math.max(fullest, [...still, ...rigs.pools].reduce((sum, p) => sum + (p.count * p.mesh.indices.length) / 3, 0)); // prettier-ignore
      moving.forEach((pool, i) => {
        expect(pool.count, `what moves ${i}`).toBeLessThanOrEqual(pool.most);
        held(pool, `what moves ${i}`);
        expect(pool.most > 7 && pool.count === pool.most, `there may be no room for all of what moves ${i}`).toBe(false); // prettier-ignore
      });
    }
  expect(fullest).toBeLessThan(MOST_ON_A_BOARD);
}

/** How far a fitting is from where a wheel could be put, at the nearest, or infinity where none could be put anywhere. */
export function wheelGap(level: Level, away: (hole: readonly [number, number]) => number): number {
  let least = Infinity;
  for (let hole = 0; hole < level.holes.length; hole++)
    for (const size of SIZES)
      for (const tier of [0, 1] as const)
        if (!fits(level, [], { hole, tier, size })) least = Math.min(least, away(holeAt(level, hole)) - size * UNIT);
  return least;
}
