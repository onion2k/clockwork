/** Where a level's rig stands: that nothing that could ever be on the plate comes over it, and that its chains are seen. */
import { beforeEach, describe, expect, it } from 'vitest';
import {
  armOf,
  AXLES,
  BOARD,
  fineR,
  halves,
  holdOf,
  isCranked,
  isDrawn,
  leverOf,
  onEasel,
  pinionR,
  readLevel,
  SIZES,
  SLATE,
  STAGES,
  type Level,
  type Point,
  type DraughtsmanPlan,
  type RigPlan,
  type RollPlan,
  type SlatePlan,
} from '../src/level';
import { LEVELS } from '../src/levels';
import { LINK } from '../src/chain';
import { CAKE, CakeBelt } from '../src/rig';
import { fromLine } from '../src/room';
import { STAGE } from '../src/stage';
import { MODULE } from '../src/teeth';
import { amiss, apart, reach, seat as seatOf, SIGNAL, strands, type Port, type Seat } from '../src/seat';
import { lanes, seen } from '../src/stand';
import { allWheels, fits } from '../src/train';
import { hides, holeAt, PLATE, THICK, TIER_Z, TILT, UNIT } from '../src/view';
import { inWell } from '../src/well';
import { beyond, outside } from '../src/window';
import { LONG } from './helpers';
import { gone, GONE } from './plates';
import { IN_PLATE } from './drawn';
import { jams } from './jams';

/** Those that are let into the plate. What is on an easel beside it has tests of its own (`easel.test.ts`). */
const RIGGED = [...LEVELS.filter((level) => level.rig && !onEasel(level)), ...IN_PLATE],
  /** What the machines that draw are, which is less than what the others are: nothing of them stands by itself. */
  DRAWN = RIGGED.filter(({ rig }) => isDrawn(rig!)),
  BUILT = RIGGED.filter(({ rig }) => !isDrawn(rig!));
/**
 * Where a level's rig stands, worked out once to a test, and never once for all of them: the mutation gate runs for a fault
 * the tests that went through the line it is in, and one that is told what another worked out went through nothing.
 */
const seats = new Map<Level, Seat | null>();
beforeEach(() => {
  seats.clear();
});
const seat = (level: Level): Seat | null => {
  if (!seats.has(level)) seats.set(level, seatOf(level));
  return seats.get(level)!;
};
const HIGH = gone('high-wire');
const GAP = LEVELS.find((level) => level.id === 'the-gap')!;
const SMITHS = LEVELS.find((level) => level.id === 'up-and-over')!;

/** Points along a line, a unit apart. */
const along = ([ax, ay]: Point, [bx, by]: Point): Point[] => {
  const n = Math.ceil(Math.hypot(bx - ax, by - ay));
  return Array.from({ length: n + 1 }, (_, i): Point => [ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n]);
};
/** Every opening there is in a level's plate, as how far a point is outside it, by what it is. */
const openings = (level: Level): [string, (p: Point) => number][] => {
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

/** The level with its rig slid so far over the plate, by the level's own measure. */
function slid(level: Level, dx: number, dy: number): Level {
  const move = (run: RigPlan extends infer P ? (P extends { red: infer R } ? R : never) : never) =>
    run.map((step) => ({ ...step, at: [step.at[0] + dx, step.at[1] + dy] as Point }));
  const { rig } = level;
  return {
    ...level,
    rig:
      rig!.kind === 'cakes'
        ? { ...rig!, belt: move(rig!.belt), star: move(rig!.star) }
        : rig!.kind === 'trains'
          ? { ...rig!, red: move(rig!.red), blue: move(rig!.blue) }
          : { ...rig!, at: [rig!.at[0] + dx, rig!.at[1] + dy] },
  };
}

describe('where a rig stands', LONG, () => {
  it('is seen past every wheel there could be, right or wrong, and not behind one either', () => {
    let tried = 0;
    for (const level of RIGGED) {
      const its = allWheels(level, []);
      for (const [name, out] of openings(level))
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
    expect(tried).toBeGreaterThan(900);
  });

  it('has every hole of the plate well clear of what is open, so that nothing is taken for one', () => {
    for (const level of RIGGED)
      for (const [name, out] of openings(level))
        level.holes.forEach((_, hole) =>
          expect(out(holeAt(level, hole)), `${level.id}: the ${name} and hole ${hole}`).toBeGreaterThan(4.3),
        );
  });

  it('has none of itself under where a chain could be laid', () => {
    for (const level of RIGGED) {
      const [[, out]] = openings(level);
      for (const [from, to] of lanes(level))
        for (const p of along(from, to)) expect(out(p), level.id).toBeGreaterThan(1.4);
    }
  });

  it('is on the plate, inside the lines round it', () => {
    for (const level of RIGGED) {
      const { x, y, w, h } = reach(seat(level)!);
      expect(PLATE.w / 2 - Math.abs(x - PLATE.x) - w / 2, level.id).toBeGreaterThanOrEqual(4.9);
      expect(PLATE.h / 2 - Math.abs(y - PLATE.y) - h / 2, level.id).toBeGreaterThanOrEqual(4.9);
      // and is worth looking at, and is not most of the plate: that is the player's
      expect(w * h, level.id).toBeGreaterThan(400);
      // but a drawing is what the level is, and has a little more
      expect(w * h, level.id).toBeLessThan((isDrawn(level.rig!) ? 0.36 : 0.32) * PLATE.w * PLATE.h);
    }
  });

  it('is nowhere on a level that has none', () => {
    const none = LEVELS.find((level) => !level.rig)!;
    expect(seat(none)).toBe(null);
    expect(amiss(none)).toEqual([]);
  });

  it('has its cakes go the way its belt does, and its hands over the belt', () => {
    for (const level of RIGGED) {
      const at = seat(level)!.cakes;
      if (!at || level.rig?.kind !== 'cakes') continue;
      expect(at.way, level.id).toBe(new CakeBelt(level.rig).way);
      expect(at.way * (at.end - at.start), level.id).toBeGreaterThan(0);
      expect(at.star).toEqual(inWell(level, level.rig.star.at(-1)!.at));
    }
  });
});

describe('what of a rig is where', () => {
  const near = ([x, y]: Point, [u, v]: Point) => {
    expect(x).toBeCloseTo(u, 9);
    expect(y).toBeCloseTo(v, 9);
  };

  it('is each chain under the plate, from the hole that drives it to the axle it comes to', () => {
    for (const level of RIGGED) {
      const { under, scale } = seat(level)!;
      expect(under).toHaveLength(1 + level.dials.length);
      halves(level.rig!).forEach(([chain], half) => {
        const { from, to, teeth, half: its } = under[half];
        near(from, holeAt(level, half ? level.dials[half - 1].hole : 0));
        near(to, inWell(level, chain.at));
        expect(teeth).toEqual([chain.from, chain.to]);
        expect(its).toBe(half);
      });
      expect(scale).toBe(level.rig!.scale);
    }
  });

  it('is the two rings of the trains by their lawns, whose teeth are out past them, and nothing else that turns', () => {
    for (const level of BUILT) {
      const { rounds, scale } = seat(level)!,
        { rig } = level;
      expect(rounds).toHaveLength(rig?.kind === 'trains' ? 4 : rig?.kind === 'cakes' ? 1 : 0);
      if (rig?.kind !== 'trains') continue;
      [rig.red, rig.blue].forEach((run, i) => {
        const ring = run.at(-1)!,
          o = rounds[i];
        near([o.x, o.y], inWell(level, ring.at));
        // a tooth is a sixteenth of a wheel of size 1, and this is to the middle of one
        expect(o.r).toBeCloseTo((ring.to / 16) * UNIT * scale - 1.35 * MODULE * scale, 9);
      });
    }
  });

  it('is a signal in the notch to each side of two rings, clear of both and no further off than that', () => {
    for (const level of RIGGED) {
      const { signals, rounds, scale } = seat(level)!,
        { rig } = level;
      if (rig?.kind !== 'trains') {
        expect(signals).toEqual([]);
        continue;
      }
      const [red, blue] = [rig.red, rig.blue].map((run) => inWell(level, run.at(-1)!.at)),
        out = rounds[0].r + SIGNAL * scale;
      expect(signals).toHaveLength(2);
      for (const [x, y] of signals) {
        for (const at of [red, blue]) expect(Math.hypot(x - at[0], y - at[1])).toBeCloseTo(out, 9);
        expect(rounds).toContainEqual({ x, y, r: SIGNAL * scale });
      }
      // the first is to the side of the crossing that is the first there is: clockwise of the way to the blue ring
      const side = ([x, y]: Point) => (blue[0] - red[0]) * (y - red[1]) - (blue[1] - red[1]) * (x - red[0]);
      expect(side(signals[0])).toBeLessThan(0);
      expect(side(signals[1])).toBeGreaterThan(0);
    }
  });

  it('is a belt with an oven where the cakes come on, a crate where they go off, and the hands over it between', () => {
    for (const level of BUILT) {
      const at = seat(level)!,
        { cakes, boxes, scale, rounds } = at,
        { rig } = level;
      if (rig?.kind !== 'cakes' || !cakes) {
        expect(cakes).toBe(null);
        expect(boxes, level.id).toHaveLength(rig?.kind === 'trains' ? 0 : 1);
        continue;
      }
      const [x, y] = inWell(level, rig.belt.at(-1)!.at),
        long = rig.long * LINK * scale,
        wheel = (rig.sprocket / 16) * UNIT * scale;
      expect([cakes.start, cakes.end].sort((a, b) => a - b)[0]).toBeCloseTo(Math.min(x, x + long), 9);
      expect([cakes.start, cakes.end].sort((a, b) => a - b)[1]).toBeCloseTo(Math.max(x, x + long), 9);
      // the top of the chain round it is what the cakes stand on
      expect(cakes.top).toBeCloseTo(y + wheel + 1.5 * scale, 9);
      expect(cakes.reach).toBeCloseTo(((rig.hands * rig.apart) / 16) * UNIT * scale, 9);
      // as far out as the hands come, with a cherry in each
      expect(rounds).toEqual([{ x: cakes.star[0], y: cakes.star[1], r: cakes.reach + 1.4 * CAKE.cherry * scale }]);
      const [oven, crate, spout, belt] = boxes;
      expect([oven, crate, spout]).toEqual([cakes.oven, cakes.crate, cakes.spout]);
      // a cake comes out from inside the one and goes in at the other: each is over its end, and leans outward
      const cake = CAKE.wide * scale;
      for (const [box, end, way] of [
        [oven, cakes.start, -cakes.way],
        [crate, cakes.end, cakes.way],
      ] as const) {
        expect((box.x - end) * way).toBeCloseTo(cake * 0.2, 9);
        expect(box.w).toBeCloseTo(cake * 1.15, 9);
        expect(box.y - box.h / 2).toBeCloseTo(cakes.top, 9);
        // over the top of a cake, its cherry and all
        expect(box.h).toBeGreaterThan((CAKE.tall + 2 * CAKE.cherry) * scale);
        expect(box.h).toBeLessThan((CAKE.tall + 4 * CAKE.cherry) * scale);
      }
      // the cherries are on the side that the hands come down
      expect((spout.x - cakes.star[0]) * -cakes.way).toBeCloseTo(cakes.reach + 2.6 * scale, 9);
      expect(spout.y - cakes.star[1]).toBeCloseTo(2.6 * scale, 9);
      expect([spout.w, spout.h]).toEqual([5.6 * scale, 5.2 * scale]);
      // and the upper run of the belt, with what stands on it: what it goes round is not seen
      const out = wheel + 1.5 * scale;
      expect(belt.x).toBeCloseTo(x + long / 2, 9);
      expect(belt.w).toBeCloseTo(Math.abs(long) + 2 * out, 9);
      expect(belt.y + belt.h / 2).toBeCloseTo(cakes.top + (CAKE.tall + 2 * CAKE.cherry) * scale, 9);
      expect(belt.y - belt.h / 2).toBeCloseTo(cakes.top - 3.3 * scale, 9);
      expect(belt.y - belt.h / 2).toBeGreaterThan(y);
    }
  });

  it('is a stage as large as its scale makes it, from its floor up, with an axle under it for each half, and the other way about where it is flipped', () => {
    for (const kind of STAGES)
      for (const flip of [false, true]) {
        const level = readLevel({
          id: kind,
          name: kind,
          holes: [
            [0, 0],
            [0, 6],
            [0, 3],
          ],
          dials: [{ hole: 1, want: { n: 1, d: 1 }, tier: 0, size: 1 }],
          middle: [2, 3],
          tray: { kind: 'parts', sizes: [1] },
          rig: { kind, scale: 0.8, at: [4, 3], flip, spring: [12, 6], last: [12, 6], beats: [1, 1] },
        });
        const { boxes, rounds, under, signals } = seat(level)!,
          [x, y] = inWell(level, [4, 3]),
          [box] = boxes;
        expect([rounds, signals]).toEqual([[], []]);
        expect(boxes).toHaveLength(1);
        expect([box.x, box.w]).toEqual([x, STAGE.w * 0.8]);
        expect(box.y + box.h / 2).toBeCloseTo(y + STAGE.top * 0.8, 9);
        expect(box.y - box.h / 2).toBeCloseTo(y + STAGE.foot * 0.8, 9);
        // its window is its frame: inside that all round, by as much
        for (const p of seat(level)!.window) {
          expect(Math.abs(p[0] - box.x)).toBeLessThanOrEqual(box.w / 2 - 0.8 * 0.8 + 1e-9);
          expect(Math.abs(p[1] - box.y)).toBeLessThanOrEqual(box.h / 2 - 0.8 * 0.8 + 1e-9);
        }
        under.forEach(({ to, half }) => {
          const [ax, ay] = AXLES[kind][half as 0 | 1];
          near(to, [x + (flip ? -1 : 1) * ax * 8, y + ay * 8]);
          // under the floor, where it is not seen
          expect(to[1]).toBeLessThan(box.y - box.h / 2);
        });
      }
  });

  it('is a slate by its hoop and where that is taken hold of, or a cloth with the top of the pinion that has hold of it, and the chain to each crank’s arm', () => {
    const cranked = DRAWN.filter(({ rig }) => isCranked(rig!));
    expect(new Set(cranked.map(({ rig }) => rig!.kind))).toEqual(new Set(['slate', 'roll']));
    for (const level of cranked) {
      const { rig } = level;
      if (!isCranked(rig!)) throw new Error('nothing drawn');
      const { rounds, boxes, middles, under, scale, window } = seat(level)!,
        [x, y] = inWell(level, rig.at),
        [round] = rounds;
      expect(middles).toEqual([[x, y]]);
      expect(rounds).toHaveLength(rig.kind === 'slate' ? 2 : 1);
      if (rig.kind === 'slate') {
        expect(boxes).toEqual([]);
        near([round.x, round.y], [x, y]);
        expect(round.r).toBeCloseTo(SLATE.hoop * scale, 9);
        // the teeth at its edge are in the middle of the other, and enough of the wheel that has hold of them is seen
        const { [1]: hold } = rounds,
          [held, driven] = holdOf(rig).map(([u, v]): Point => [u * scale, v * scale]),
          teeth = fineR(rig.rim.teeth) * scale;
        expect(Math.hypot(hold.x - x, hold.y - y)).toBeCloseTo(SLATE.hoop * scale, 9);
        expect(Math.atan2(hold.y - y, hold.x - x)).toBeCloseTo(Math.atan2(held[1], held[0]), 9);
        const most = beyond(window, x + held[0], y + held[1]);
        expect(most, level.id).toBeLessThan(teeth - 2);
        expect(most, level.id).toBeGreaterThan(1);
        // and the spring's chain goes to the one of its wheels that it turns
        near(under[0].to, [x + driven[0], y + driven[1]]);
      } else {
        expect(boxes).toEqual([{ x, y, w: rig.wide * scale, h: rig.tall * scale }]);
        near([round.x, round.y], [x + rig.along * scale, y - (rig.tall / 2) * scale]);
        // its teeth are seen where they meet the cloth's, and its lower half is not
        expect(round.r).toBeGreaterThan(2 * MODULE * scale);
        expect(round.r).toBeLessThan(pinionR(rig) * scale);
      }
      expect(under).toHaveLength(1 + rig.cranks.length);
      rig.cranks.forEach((crank, i) => {
        // the end of the arm is under the edge of the plate, where its chain comes to it
        const [axle, post] = armOf(rig, crank),
          at = ([u, v]: Point): Point => [x + u * scale, y + v * scale];
        near(under[i + 1].to, at(post));
        expect(beyond(window, ...at(post)), level.id).toBeGreaterThan(0);
        expect(beyond(window, ...at(axle)), level.id).toBeLessThan(0);
      });
    }
  });

  describe('where it is a slate under two rods', () => {
    const level = DRAWN.find(({ rig }) => rig!.kind === 'draughtsman')!,
      plan = level.rig as DraughtsmanPlan,
      /** The same with something of its rig another way, and what is wrong with that. */
      wrong = (more: object) => amiss({ ...level, rig: { ...plan, ...more } });

    it('shows all of the slate, and as much more on two sides of it as the ends of the levers go to', () => {
      for (const [across, up] of [
        [1, 1],
        [-1, 1],
        [1, -1],
      ] as const) {
        const rig: DraughtsmanPlan = {
            ...plan,
            across: { ...plan.across, from: across },
            up: { ...plan.up, from: up },
          },
          { boxes, middles, rounds, under, scale: k } = seatOf({ ...level, rig })!,
          [x, y] = inWell(level, plan.at),
          [{ x: u, y: v, w, h }] = boxes;
        expect(middles).toEqual([[x, y]]);
        expect(rounds).toEqual([]);
        expect(boxes).toHaveLength(1);
        for (const [edge, side, half] of [
          [u + w / 2 - x, up === 1, BOARD.w / 2],
          [x - u + w / 2, up === -1, BOARD.w / 2],
          [v + h / 2 - y, across === 1, BOARD.h / 2],
          [y - v + h / 2, across === -1, BOARD.h / 2],
        ] as const)
          expect(edge).toBeCloseTo((half + (side ? BOARD.end : BOARD.frame)) * k, 9);
        // the chain to each comes to the axle of its cam
        under.forEach(({ to }, i) => {
          const [a, b] = leverOf(rig, i as 0 | 1).axle;
          near(to, [x + a * k, y + b * k]);
        });
      }
    });
    it('has an opening over each roller, along the way that it goes on its cam', () => {
      const { eyes, middles, scale: k } = seat(level)!,
        [[x, y]] = middles;
      expect(eyes).toHaveLength(2);
      eyes.forEach(({ from, to, r }, i) => {
        const at = leverOf(plan, i as 0 | 1),
          [u, v] = at.roller(0),
          // it is under the slate's face, and so is seen that much lower on the plate
          low = (6.4 - 4.3) * k * Math.tan(TILT);
        near(from, [x + u * k, y + v * k - low]);
        expect(r).toBeCloseTo(3.4 * k, 9);
        const [ax, ay] = [x + at.axle[0] * k, y + at.axle[1] * k - low],
          far = (p: Point) => Math.hypot(p[0] - ax, p[1] - ay);
        expect(far(from) - far(to)).toBeCloseTo(3.2 * k, 9);
        expect(Math.hypot(to[0] - from[0], to[1] - from[1])).toBeCloseTo(3.2 * k, 9);
        // the middle of the roller never goes out of it, wherever the picture has it
        for (const by of [-18, 18]) {
          const [a, b] = at.roller(by);
          expect(fromLine([x + a * k, y + b * k - low], from, to)).toBeLessThan(r);
        }
      });
      for (const other of RIGGED.filter((l) => l !== level).slice(0, 5)) expect(seat(other)!.eyes).toEqual([]);
    });
    it('has nothing wrong with it as it is, and is told of whatever could not be made', () => {
      const { across, up } = plan;
      expect(amiss(level)).toEqual([]);
      for (const [more, why] of [
        [{ up: { ...up, off: 6 } }, "the last wheel's cam is too sharp for its roller"],
        [{ up: { ...up, bent: 60 } }, "the last wheel's cam or its lever comes out from under the plate"],
        [{ across: { ...across, bent: 15 } }, "the spring's cam or its lever comes out from under the plate"],
        [{ up: { ...up, bent: 100, off: -23 } }, "the last wheel's cam is seen past the slate"],
        [{ up: { ...up, bent: 270 } }, "the last wheel's lever runs into an axle"],
        [{ across: { ...across, off: 6 } }, "the spring's lever runs into an axle"],
        [{ up: { ...up, bent: 240 } }, "the opening over the last wheel's roller is 0.1 short of room"],
        [{ up: { ...up, long: -50 } }, "the opening over the last wheel's roller runs into the slate's"],
      ] as const)
        expect(wrong(more), JSON.stringify(more)).toEqual([why]);
      expect(wrong({ up: { ...up, off: -6 } }).join()).toMatch(/the last wheel's cam pushes 4\d degrees off square/);
      expect(wrong({ across: { ...across, long: -85 } })).toContain('one cam runs into the other');
      expect(wrong({ across: { ...across, long: -50 } })).toContain("the last wheel's roller is seen on two cams");
    });
    // each has a thing or two that has only just the room, or only just has not: a search found the fewest that have it all
    it.each([
      [0.7, [3, 8.4], [1, -50, 9, 330, 17], [-1, -56, 15, 30, -23]],
      [0.8, [3.5, 9.2], [1, -56, 17, 310, -20], [-1, -54, 17, 30, -18]],
      [0.8, [3.2, 8.1], [1, -59, 17, 340, 19], [-1, -54, 12, 20, 19]],
      [0.7, [2.6, 6.1], [1, -50, 15, 290, -21], [-1, -50, 14, 80, 14]],
      [0.7, [2.1, 8.9], [-1, -61, 8, 280, 22], [-1, -62, 6, 250, 15.5]],
      [0.8, [3.7, 9.6], [1, 68, 5, 100, 14], [1, -72, 11, 80, -18]],
      [0.7, [2.5, 6.2], [1, 54, 8, 310, 22], [-1, -73, 17, 340, 23]],
      [0.92, [2, 6.3], [-1, 57, 13, 260, 12], [-1, -60, 4, 160, -11]],
      [0.7, [1.5, 9.8], [-1, 61, 16, 250, 20], [1, -60, 16, 280, -16]],
      [0.8, [1.5, 6.4], [1, -57, 15, 330, -22], [-1, -50, 17, 20, -11]],
      [0.7, [3, 7.2], [-1, -54, 17, 340, -24], [-1, -62, 6, 250, 15.5]],
      [0.7, [2.3, 8.8], [1, -61, 4, 110, 24], [-1, -50, 16, 340, 14]],
      [0.92, [2.6, 8.8], [1, -52, 17, 70, 14], [1, -51, 15, 310, -20]],
      [0.7, [3.7, 5.9], [1, -50, 7, 150, -14], [-1, -51, 14, 350, 24]],
      [0.7, [3.4, 8.9], [1, -50, 16, 10, -22], [-1, -51, 17, 340, -9]],
    ] as const)(
      'says what is in the way of what and nothing that is not, as it is measured the long way: scale %d at %j, %j and %j',
      (scale, at, a, b) => {
        const lever = ([from, long, short, bent, off]: readonly number[], chain: readonly number[]) => ({
            from,
            long,
            short,
            bent,
            off,
            chain,
          }),
          rig = { ...plan, scale, at, across: lever(a, plan.across.chain), up: lever(b, plan.up.chain) },
          other = readLevel({ ...level, rig }),
          room = seen(other),
          all = jams(other, room),
          told = new Set(amiss(other, room).map((s) => s.replace(/ is [\d.]+ short of room$/, ' is short of room')));
        // none is so near to its limit that the two ways to measure it could differ
        for (const { said, of, by } of all) expect(Math.abs(by), `${said}, ${of}`).toBeGreaterThan(0.1);
        const jammed = new Set(all.filter(({ by }) => by < 0).map(({ said }) => said));
        expect([...new Set(all.map(({ said }) => said))].filter((s) => told.has(s)).sort()).toEqual([...jammed].sort());
      },
    );
  });

  it('is as much smaller as its scale says, a cloth as anything else is', () => {
    const garland = IN_PLATE.find(({ id }) => id === 'garland')!,
      rig = garland.rig as RollPlan,
      k = 0.8,
      { rounds, boxes, scale } = seat({ ...garland, rig: { ...rig, scale: k } })!,
      [x, y] = inWell(garland, rig.at),
      [round] = rounds;
    expect(scale).toBe(k);
    expect(boxes).toEqual([{ x, y, w: rig.wide * k, h: rig.tall * k }]);
    near([round.x, round.y], [x + rig.along * k, y - (rig.tall / 2) * k]);
    expect(round.r).toBeCloseTo(5 * k, 9);
  });

  it('is a belt that goes the other way where the wheels that drive it turn it so, with the oven at the other end', () => {
    const { rig } = GAP;
    if (rig?.kind !== 'cakes') throw new Error('no cakes');
    const [first] = rig.belt,
      [x, y] = first.at,
      back: Level = {
        ...GAP,
        rig: { ...rig, belt: [first, { by: 'teeth', from: 8, to: 8, at: [x, y - 1.1] }] },
      };
    const [there, here] = [seat(GAP)!.cakes!, seat(back)!.cakes!];
    expect([there.way, here.way]).toEqual([1, -1]);
    expect(there.start).toBeLessThan(there.end);
    expect([here.start, here.end]).toEqual([there.end, there.start]);
    expect(here.oven.x).toBeGreaterThan(here.crate.x);
    expect(here.spout.x).toBeGreaterThan(here.star[0]);
    // and the same belt laid to the left of the wheel that drives it goes as it did, and stands to the left
    const left = seat({ ...GAP, rig: { ...rig, long: -rig.long } })!.cakes!;
    expect(left.way).toBe(1);
    expect(left.end).toBeCloseTo(there.start, 9);
    expect(left.start).toBeLessThan(left.end);
  });

  it('is all seen through one opening, which goes round it closely, and is all within the box it is said to fill', () => {
    for (const level of RIGGED) {
      const at = seat(level)!,
        { x, y, w, h } = reach(at),
        parts = [...at.rounds, ...at.boxes];
      for (const [u, v] of at.window) {
        expect(Math.abs(u - x)).toBeLessThanOrEqual(w / 2 + 1e-9);
        expect(Math.abs(v - y)).toBeLessThanOrEqual(h / 2 + 1e-9);
        // a notch between two parts is filled out by so much and no more
        expect(Math.min(...parts.map((o) => outside(o, u, v))), level.id).toBeLessThan(3.5 * at.scale + 1);
      }
      for (const o of at.rounds)
        for (let k = 0; k < 24; k++) {
          const a = (k / 24) * Math.PI * 2;
          expect(beyond(at.window, o.x + o.r * Math.cos(a), o.y + o.r * Math.sin(a)), level.id).toBeLessThan(0.1);
        }
    }
  });
});

describe('the ports that its chains are seen through', LONG, () => {
  const sized = (port: Port | null) => Math.hypot(port!.to[0] - port!.from[0], port!.to[1] - port!.from[1]);

  it('are one to each chain, small, and longer than they are wide, or they would be taken for a hole', () => {
    for (const level of RIGGED) {
      const { ports, window } = seat(level)!;
      expect(ports, level.id).toHaveLength(1 + level.dials.length);
      for (const port of ports) {
        const long = sized(port) + 2 * port!.r;
        expect(port!.r, level.id).toBe(2.5);
        expect(long / (2 * port!.r), level.id).toBeGreaterThanOrEqual(1.6 - 1e-9);
        expect(long, level.id).toBeLessThanOrEqual(12 + 1e-9);
        // smaller by far than the thing itself
        const { w, h } = reach({ ...seat(level)!, window });
        expect(long * 5, level.id).toBeLessThan((w * h) / 5);
      }
    }
  });

  it('lie along one run of the chain, where it is seen on the plate’s face and not where it is', () => {
    for (const level of RIGGED) {
      const { ports, under, scale } = seat(level)!;
      under.forEach((chain, half) => {
        const { from, to } = ports[half]!,
          // the spring's is the deeper, for the other to pass over it
          deep = (half ? 7 : 8.9) * Math.tan((17 * Math.PI) / 180);
        const on = strands(chain, scale).filter(([a, b]) => fromLine(from, a, b) < 1e-9 && fromLine(to, a, b) < 1e-9);
        expect(on, level.id).toHaveLength(1);
        // each run goes from the one wheel to the other, and just touches both
        strands(chain, scale).forEach(([a, b], side) => {
          const ends = [chain.from, chain.to].map(([x, y]): Point => [x, y - deep]),
            [ux, uy] = [
              (b[0] - a[0]) / Math.hypot(b[0] - a[0], b[1] - a[1]),
              (b[1] - a[1]) / Math.hypot(b[0] - a[0], b[1] - a[1]),
            ];
          [a, b].forEach((p, k) => {
            const [dx, dy] = [p[0] - ends[k][0], p[1] - ends[k][1]];
            expect(Math.hypot(dx, dy)).toBeCloseTo((chain.teeth[k] / 16) * UNIT * scale, 9);
            expect(dx * ux + dy * uy).toBeCloseTo(0, 9);
            expect(Math.sign(ux * dy - uy * dx)).toBe(side ? -1 : 1);
          });
        });
      });
    }
  });

  it('are clear of each other and of the window by some of the plate, and inside its lines', () => {
    for (const level of RIGGED) {
      const { ports, window } = seat(level)!,
        all = ports.map((port) => along(port!.from, port!.to));
      for (const p of all.flat()) {
        expect(beyond(window, ...p) - 2.5, level.id).toBeGreaterThan(2.4);
        expect(PLATE.w / 2 - Math.abs(p[0] - PLATE.x) - 2.5, level.id).toBeGreaterThan(4.9);
        expect(PLATE.h / 2 - Math.abs(p[1] - PLATE.y) - 2.5, level.id).toBeGreaterThan(4.9);
      }
      all.forEach((a, i) => {
        for (const p of a)
          for (const q of all.slice(i + 1).flat())
            expect(Math.hypot(p[0] - q[0], p[1] - q[1]) - 5, level.id).toBeGreaterThan(2.4);
      });
    }
  });

  it('are as near the rig as there is room for one that long: the next place nearer is too near something', () => {
    let nearer = 0;
    for (const level of RIGGED) {
      const { ports, eyes, under, scale, window } = seat(level)!,
        room = seen(level, false);
      ports.forEach((port, half) => {
        const { from, to } = port!,
          long = sized(port),
          [ux, uy] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long],
          next: Point = [to[0] + ux * 0.5, to[1] + uy * 0.5],
          others = ports.filter((_, i) => i !== half),
          end = strands(under[half], scale).some(([, b]) => Math.hypot(next[0] - b[0], next[1] - b[1]) < 0.5 + 1e-9);
        if (end) return;
        nearer++;
        const least = Math.min(
          room.round(...next) - 2.5,
          beyond(window, ...next) - 5,
          ...others.map((other) => fromLine(next, other!.from, other!.to) - 7.5),
          ...eyes.map((eye) => fromLine(next, eye.from, eye.to) - eye.r - 5),
        );
        expect(least, `${level.id}, ${half}`).toBeLessThan(1e-9);
      });
    }
    expect(nearer).toBeGreaterThan(30);
  });

  it('are cut whichever way about leaves the shorter the longer: each of these takes the other’s room, cut first', () => {
    const long = (id: string) =>
      seat([...RIGGED, ...GONE].find((l) => l.id === id)!)!.ports.map((port) => Math.round(sized(port) * 10));
    // the spring's first, and the last wheel's has none, or less than it might
    expect(long('odd-and-even')).toEqual([55, 70]);
    expect(long('cross-as-you-like')).toEqual([30, 55]);
    // and the last wheel's first
    expect(long('long-reach')).toEqual([70, 30]);
    expect(long('tight-line')).toEqual([70, 40]);
  });
});

describe('what is wrong with where one stands', LONG, () => {
  it('is nothing on any level there is', () => {
    for (const level of RIGGED) expect(amiss(level), level.id).toEqual([]);
  });

  it('is said of anything that comes over the edge of any part of it, from whichever side, by which part it is', () => {
    // one of each kind of rig
    for (const level of [GAP, HIGH, SMITHS]) {
      const { rounds, boxes } = seat(level)!;
      const room = seen(level),
        free = Float32Array.from(room.free);
      const with_ = (at: Point) => {
        room.free.set(free);
        room.keepOff(at, 1.2);
        return amiss(level, room);
      };
      rounds.forEach(({ x, y, r }, i) => {
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2 + 0.1;
          expect(with_([x + r * Math.cos(a), y + r * Math.sin(a)]).join(), `${level.id}, ${k}`).toContain(
            `the round ${i} of the rig is`,
          );
        }
      });
      boxes.forEach(({ x, y, w, h }, i) => {
        for (const t of [-0.4, 0.4])
          for (const at of [
            [x - w / 2, y + t * h],
            [x + w / 2, y + t * h],
            [x + t * w, y - h / 2],
            [x + t * w, y + h / 2],
          ] as Point[])
            expect(with_(at).join(), `${level.id}: box ${i}`).toContain(`the box ${i} of the rig is`);
      });
      // and of nothing that comes by it
      const { x, y, w, h } = reach(seat(level)!);
      expect(with_([x - w / 2 - 3, y])).toEqual([]);
      expect(with_([x, y - h / 2 - 3])).toEqual([]);
    }
  });

  it('is said with how far short of room it is, and where', () => {
    const [{ x, y, r }] = seat(HIGH)!.rounds,
      room = seen(HIGH);
    room.keepOff([x + r, y], 3);
    const [said] = amiss(HIGH, room);
    const [, by, at, up] = /^the round 0 of the rig is (\d\.\d) short of room at (-?\d+),(-?\d+)$/.exec(said)!;
    expect(Number(by)).toBeGreaterThan(2);
    expect(Number(by)).toBeLessThanOrEqual(3);
    expect(Math.hypot(Number(at) - x - r, Number(up) - y)).toBeLessThan(2.5);
  });

  it('is said of one that is over a hole, or off the plate', () => {
    expect(amiss(slid(HIGH, 0, 3)).join()).toMatch(/round \d of the rig is \d+\.\d short of room/);
    expect(amiss(slid(HIGH, 6, 0)).join()).toMatch(/round \d of the rig is \d+\.\d short of room/);
    expect(amiss(slid(GAP, 0, 4)).join()).toMatch(/round 0 of the rig is .*box \d of the rig is/);
  });

  it('is said of one that is not all seen, since something is in the way of the opening over it', () => {
    // its rings are half off the plate, and an opening is never cut there
    expect(amiss(slid(HIGH, 5, 0))).toContain('the opening over the rig leaves some of it out');
    expect(amiss(HIGH)).toEqual([]);
  });

  it('is said of one whose chains are not seen, by which it is', () => {
    const { rig } = HIGH;
    if (rig?.kind !== 'trains') throw new Error('no trains');
    // the first wheel of the red ones brought up to the spring, so that there is no length of chain
    const [first, ...rest] = rig.red;
    const near = {
      ...HIGH,
      rig: { ...rig, red: [{ ...first, at: [HIGH.holes[0][0], HIGH.holes[0][1] - 1.2] as Point }, ...rest] },
    };
    expect(amiss(near)).toEqual(['the chain from the spring is seen nowhere']);
    const [begin, ...on] = rig.blue,
      last = HIGH.holes[HIGH.dials[0].hole],
      other = { ...HIGH, rig: { ...rig, blue: [{ ...begin, at: [last[0], last[1] - 1.2] as Point }, ...on] } };
    expect(amiss(other)).toEqual(['the chain from the last wheel is seen nowhere']);
  });

  it('is said of hands that are too high over the cakes, or are not over the belt', () => {
    const { rig } = GAP;
    if (rig?.kind !== 'cakes') throw new Error('no cakes');
    const hands = (dx: number, dy: number): Level => ({
      ...GAP,
      rig: { ...rig, star: rig.star.map((s) => ({ ...s, at: [s.at[0] + dx, s.at[1] + dy] as Point })) },
    });
    expect(amiss(hands(0, 0))).toEqual([]);
    expect(amiss(hands(0, 0.1)).join()).toMatch(/the hands come \d\.\d\d over where the cherries go/);
    expect(amiss(hands(0, -0.1)).join()).toMatch(/the hands come -\d\.\d\d over/);
    expect(amiss(hands(-1.3, 0)).join()).toMatch(/the hands are not over the belt/);
  });
  it('says how far two lines are from each other, and that it is no way at all where one goes over the other', () => {
    const along = ([ax, ay]: Point, [bx, by]: Point, t: number): Point => [ax + (bx - ax) * t, ay + (by - ay) * t];
    // a cross, whose ends are all well away from it
    expect(apart([3, 1], [9, 8], [3, 7], [10, 2])).toBe(0);
    expect(apart([3, 7], [10, 2], [9, 8], [3, 1])).toBe(0);
    // each of them short of the other, or beside it
    expect(apart([0, 0], [4, 0], [2, 1], [2, 5])).toBeCloseTo(1, 9);
    expect(apart([2, 1], [2, 5], [0, 0], [4, 0])).toBeCloseTo(1, 9);
    expect(apart([1, 1], [2, 2], [5, 1], [1, 5])).toBeCloseTo(Math.SQRT2, 9);
    let crossed = 0;
    for (let i = 0; i < 120; i++) {
      const [a, b, c, d] = [0, 1, 2, 3].map((k): Point => [
        ((i + 3) * (7 * k + 5)) % 23,
        ((i + 11) * (5 * k + 3)) % 19,
      ]);
      // as near as any place on the one comes to the other
      const near = Math.min(...Array.from({ length: 401 }, (_, t) => fromLine(along(a, b, t / 400), c, d)));
      expect(apart(a, b, c, d), `${[a, b, c, d].join(' ')}`).toBeLessThanOrEqual(near + 1e-9);
      expect(apart(a, b, c, d), `${[a, b, c, d].join(' ')}`).toBeGreaterThan(near - 0.05);
      if (!apart(a, b, c, d)) crossed++;
    }
    expect(crossed).toBeGreaterThan(10);
  });
  it('says where a wheel that turns a slate comes out from under the plate, though it is the one that is not seen', () => {
    const flower = IN_PLATE.find(({ id }) => id === 'first-flower')!,
      turned = (toward: number, by: number | null) =>
        amiss(readLevel({ ...flower, rig: { ...flower.rig!, rim: { teeth: 24, toward, by } } })),
      OUT = 'a wheel that turns the slate comes out from under the plate';
    expect(turned(312, 240)).toEqual([]);
    expect(turned(180, 90)).toEqual([]);
    // over the plate's head, and then past its side; and with the one that is seen where it was and the other not
    for (const [toward, by] of [
      [72, 90],
      [0, 90],
      [180, 240],
      [180, 120],
    ])
      expect(turned(toward, by), `${toward} ${by}`).toEqual([OUT]);
    expect(turned(312, 0)).toEqual([OUT]);
    // past its foot as past its head, by its rim and not by its middle
    const [x, y] = (flower.rig as SlatePlan).at,
      lowered = (by: number) => amiss(readLevel({ ...flower, rig: { ...(flower.rig as SlatePlan), at: [x, y - by] } }));
    expect(lowered(1.5)).not.toContain(OUT);
    expect(lowered(2)).toContain(OUT);
  });
  it('says where a sponge is on the side of the chalk that wipes it as soon as it is drawn, whichever way the slate goes', () => {
    const flower = IN_PLATE.find(({ id }) => id === 'first-flower')!,
      plan = flower.rig as SlatePlan,
      wiped = (sponge: number, by: number | null) =>
        amiss(readLevel({ ...flower, rig: { ...plan, sponge, rim: { teeth: 24, toward: 312, by } } })),
      SOON = 'the sponge wipes the slate too soon after the chalk';
    const [{ toward }] = plan.cranks;
    expect(wiped(toward + 60, 240)).toEqual([]);
    expect(wiped(toward - 60, 240)).toEqual([SOON]);
    expect(wiped(toward + 120, 240)).toEqual([SOON]);
    expect(wiped(toward - 60, null)).toEqual([]);
    expect(wiped(toward + 60, null)).toEqual([SOON]);
    expect(wiped(toward - 60 - 720, null)).toEqual([]);
    // one chalk of two that is wiped too soon is enough
    const snow = IN_PLATE.find(({ id }) => id === 'snowflake')!,
      with2 = snow.rig as SlatePlan;
    expect(amiss(readLevel({ ...snow, rig: { ...with2, sponge: with2.sponge - 15 } }))).toEqual([SOON]);
  });
});
