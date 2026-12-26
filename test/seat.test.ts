/** Where a level's rig stands: that nothing that could ever be on the plate comes over it, and that its chains are seen. */
import { describe, expect, it } from 'vitest';
import { AXLES, halves, readLevel, SIZES, STAGES, type Level, type Point, type RigPlan } from '../src/level';
import { LEVELS } from '../src/levels';
import { LINK } from '../src/chain';
import { CAKE, CakeBelt } from '../src/rig';
import { fromLine, Room } from '../src/room';
import { STAGE } from '../src/stage';
import { MODULE } from '../src/teeth';
import { amiss, reach, seat, shown, SHOWN, SIGNAL, type Box, type Round } from '../src/seat';
import { lanes, seen } from '../src/stand';
import { allWheels, fits } from '../src/train';
import { hides, holeAt, onPlate, PLATE, THICK, TIER_Z, UNIT } from '../src/view';
import { LONG } from './helpers';

const RIGGED = LEVELS.filter((level) => level.rig);
const HIGH = LEVELS.find((level) => level.id === 'high-wire')!;
const GAP = LEVELS.find((level) => level.id === 'the-gap')!;

/** How far a point is outside a round, or a box. */
const out = (o: Round | Box, [x, y]: Point) =>
  'r' in o
    ? Math.hypot(x - o.x, y - o.y) - o.r
    : Math.hypot(Math.max(0, Math.abs(x - o.x) - o.w / 2), Math.max(0, Math.abs(y - o.y) - o.h / 2));
/** Every solid thing of a level's rig, and the sweep of its hands. */
const solids = (level: Level): (Round | Box)[] => {
  const { rounds, boxes, sweep } = seat(level)!;
  return [...rounds, ...boxes, ...(sweep ? [sweep] : [])];
};
/** Points along a line, a tenth of a wheel's size apart. */
const along = ([ax, ay]: Point, [bx, by]: Point): Point[] => {
  const n = Math.ceil(Math.hypot(bx - ax, by - ay));
  return Array.from({ length: n + 1 }, (_, i): Point => [ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n]);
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
  it('is clear of every wheel there could be, right or wrong, and of all that one hides from the eye', () => {
    let tried = 0;
    for (const level of RIGGED) {
      const its = allWheels(level, []),
        standing = solids(level);
      for (let hole = 0; hole < level.holes.length; hole++)
        for (const size of SIZES)
          for (const tier of [0, 1] as const) {
            const own = its.some((p) => p.hole === hole && p.tier === tier && p.size === size);
            if (!own && fits(level, [], { hole, tier, size })) continue;
            const [x, y] = holeAt(level, hole),
              up = hides(TIER_Z[tier] + THICK / 2);
            for (const o of standing) {
              tried++;
              const what = `${level.id}: a ${size} in ${hole}`;
              // the room is gone over a unit at a time, and read between
              expect(out(o, [x, y]) - size * UNIT, what).toBeGreaterThanOrEqual(0.9);
              expect(out(o, [x, y + up]) - size * UNIT, what).toBeGreaterThanOrEqual(0.4);
            }
          }
    }
    expect(tried).toBeGreaterThan(200);
  });

  it('is clear of every chain there could be, and of every hole', () => {
    for (const level of RIGGED)
      for (const o of solids(level)) {
        for (const [from, to] of lanes(level))
          for (const p of along(from, to)) expect(out(o, p), level.id).toBeGreaterThan(1.4);
        level.holes.forEach((_, hole) => expect(out(o, holeAt(level, hole)), level.id).toBeGreaterThan(4));
      }
  });

  it('is on the plate, inside the lines round it', () => {
    for (const level of RIGGED) {
      const { x, y, w, h } = reach(seat(level)!);
      expect(PLATE.w / 2 - Math.abs(x - PLATE.x) - w / 2, level.id).toBeGreaterThanOrEqual(4.9);
      expect(PLATE.h / 2 - Math.abs(y - PLATE.y) - h / 2, level.id).toBeGreaterThanOrEqual(4.9);
      // and is worth looking at
      expect(w * h, level.id).toBeGreaterThan(700);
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
      expect(at.star).toEqual(onPlate(level, ...level.rig.star.at(-1)!.at));
    }
  });
});

describe('what of a rig is where', () => {
  const near = ([x, y]: Point, [u, v]: Point) => {
    expect(x).toBeCloseTo(u, 9);
    expect(y).toBeCloseTo(v, 9);
  };

  it('is each wheel that stands on the plate, as large as its teeth make it, and each chain from hole to axle', () => {
    for (const level of RIGGED) {
      const { rounds, under, scale } = seat(level)!,
        rig = level.rig!,
        runs = halves(rig);
      let k = 0;
      runs.forEach((run, half) => {
        const [chain, ...teeth] = run,
          { from, to, teeth: n } = under[half];
        near(from, holeAt(level, half ? level.dials[0].hole : 0));
        near(to, onPlate(level, ...chain.at));
        expect(n).toEqual([chain.from, chain.to]);
        expect(under[half].half).toBe(half);
        teeth.forEach((step, i) => {
          for (const [at, size] of [
            [run[i].at, step.from],
            [step.at, step.to],
          ] as const) {
            const o = rounds[k++];
            near([o.x, o.y], onPlate(level, ...at));
            // a tooth is a sixteenth of a wheel of size 1, and stands out from it by a module
            expect(o.r).toBeCloseTo((size / 16) * UNIT * scale + MODULE * scale, 9);
          }
        });
      });
      // and besides them the hub of the hands, or the two signals
      expect(rounds.length - k).toBe(rig.kind === 'cakes' ? 1 : rig.kind === 'trains' ? 2 : 0);
      expect(under).toHaveLength(2);
    }
  });

  it('is a signal in the notch to each side of two rings, clear of the teeth of both and no further off than that', () => {
    for (const level of RIGGED) {
      const { signals, rounds, scale } = seat(level)!,
        { rig } = level;
      if (rig?.kind !== 'trains') {
        expect(signals).toEqual([]);
        continue;
      }
      const [red, blue] = [rig.red, rig.blue].map((run) => onPlate(level, ...run.at(-1)!.at)),
        out = (rig.red.at(-1)!.to / 16) * UNIT * scale + (MODULE + SIGNAL) * scale;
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
    for (const level of RIGGED) {
      const at = seat(level)!,
        { cakes, boxes, sweep, scale, rounds } = at,
        { rig } = level;
      if (rig?.kind !== 'cakes' || !cakes) {
        expect([cakes, sweep]).toEqual([null, null]);
        expect(boxes, level.id).toHaveLength(rig?.kind === 'trains' ? 0 : 1);
        continue;
      }
      const [x, y] = onPlate(level, ...rig.belt.at(-1)!.at),
        long = rig.long * LINK * scale,
        wheel = (rig.sprocket / 16) * UNIT * scale;
      expect([cakes.start, cakes.end].sort((a, b) => a - b)[0]).toBeCloseTo(Math.min(x, x + long), 9);
      expect([cakes.start, cakes.end].sort((a, b) => a - b)[1]).toBeCloseTo(Math.max(x, x + long), 9);
      // the top of the chain round it is what the cakes stand on
      expect(cakes.top).toBeCloseTo(y + wheel + 1.5 * scale, 9);
      expect(cakes.reach).toBeCloseTo(((rig.hands * rig.apart) / 16) * UNIT * scale, 9);
      expect(sweep).toMatchObject({ x: cakes.star[0], y: cakes.star[1] });
      expect(sweep!.r).toBeCloseTo(cakes.reach + 1.4 * CAKE.cherry * scale, 9);
      expect(rounds.at(-1)).toEqual({ x: cakes.star[0], y: cakes.star[1], r: 2.2 * scale });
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
      // and all of the belt, with what stands on it
      const out = wheel + 1.5 * scale;
      expect(belt.x).toBeCloseTo(x + long / 2, 9);
      expect(belt.w).toBeCloseTo(Math.abs(long) + 2 * out, 9);
      expect(belt.y - belt.h / 2).toBeCloseTo(y - out, 9);
      expect(belt.y + belt.h / 2).toBeCloseTo(cakes.top + (CAKE.tall + 2 * CAKE.cherry) * scale, 9);
    }
  });

  it('is a stage as large as its scale makes it, with a cam to each half, and the other way about where it is flipped', () => {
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
          [x, y] = onPlate(level, 4, 3);
        expect([rounds, signals]).toEqual([[], []]);
        expect(boxes).toEqual([{ x, y, w: STAGE.w * 0.8, h: STAGE.h * 0.8 }]);
        under.forEach(({ to, half }) => {
          const [ax, ay] = AXLES[kind][half];
          near(to, [x + (flip ? -1 : 1) * ax * 8, y + ay * 8]);
          // inside the box, with room for the largest cam there is: see `stages.ts`
          expect(Math.abs(to[0] - x)).toBeLessThan((STAGE.w / 2 - 5.8) * 0.8);
          expect(to[1] - y).toBeGreaterThan((-STAGE.h / 2 + 5.8) * 0.8);
        });
      }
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

  it('is all within the box that it is said to fill, which is no larger than it is', () => {
    for (const level of RIGGED) {
      const { x, y, w, h } = reach(seat(level)!),
        edges = solids(level).map((o) =>
          'r' in o
            ? [o.x - o.r, o.x + o.r, o.y - o.r, o.y + o.r]
            : [o.x - o.w / 2, o.x + o.w / 2, o.y - o.h / 2, o.y + o.h / 2],
        );
      expect(x - w / 2).toBeCloseTo(Math.min(...edges.map((e) => e[0])), 9);
      expect(x + w / 2).toBeCloseTo(Math.max(...edges.map((e) => e[1])), 9);
      expect(y - h / 2).toBeCloseTo(Math.min(...edges.map((e) => e[2])), 9);
      expect(y + h / 2).toBeCloseTo(Math.max(...edges.map((e) => e[3])), 9);
    }
  });
});

describe('the ports that its chains are seen through', LONG, () => {
  it('are there for some of every chain, whatever is on the plate', () => {
    for (const level of RIGGED) {
      const at = seat(level)!,
        room = seen(level, false);
      expect(at.under.map((u) => u.half).sort()).toEqual([0, 1]);
      for (const chain of at.under) expect(shown(at, chain, room), level.id).toBeGreaterThanOrEqual(SHOWN);
    }
  });

  it('lie along the chain, a little nearer the eye, and are as wide as it is there', () => {
    // what is eight under the plate is seen so much further up it than it is
    const nearer = 7.95 * Math.tan((17 * Math.PI) / 180);
    for (const level of RIGGED) {
      const { ports, under, scale } = seat(level)!;
      for (const { from, to, r } of ports) {
        const ends = [from, to].map((at, end) =>
          under.findIndex(({ from: a, to: b, teeth }) => {
            const [dx, dy] = [b[0] - a[0], b[1] - a[1]],
              up = at[1] + nearer - a[1],
              t = ((at[0] - a[0]) * dx + up * dy) / (dx * dx + dy * dy),
              off = Math.hypot(at[0] - a[0] - t * dx, up - t * dy),
              wide = ((teeth[0] + (teeth[1] - teeth[0]) * t) / 16) * UNIT * scale + 2.1 * scale;
            return off < 1e-6 && t > -1e-9 && t < 1 + 1e-9 && Math.abs(wide - r[end]) < 1e-6;
          }),
        );
        expect(ends[0], level.id).toBeGreaterThanOrEqual(0);
        expect(ends[1], level.id).toBe(ends[0]);
        // one shorter than this would be a hole and not a view
        expect(Math.hypot(to[0] - from[0], to[1] - from[1]), level.id).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('are as long as they may be: another half unit either way and one would be too near something', () => {
    for (const level of RIGGED) {
      const { ports, rounds, boxes, under } = seat(level)!,
        room = new Room(level, []);
      ports.forEach(({ from, to, r }, k) => {
        const long = Math.hypot(to[0] - from[0], to[1] - from[1]),
          [ux, uy] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
        for (const [end, way, wide] of [
          [from, -0.6, r[0]],
          [to, 0.6, r[1]],
        ] as const) {
          const p: Point = [end[0] + ux * way, end[1] + uy * way];
          const least = Math.min(
            room.round(...p) - wide,
            ...[...rounds, ...boxes].map((o) => out(o, p) - wide - 1.6),
            ...ports.filter((_, i) => i !== k).map((o) => fromLine(p, o.from, o.to) - wide - Math.max(...o.r) - 3),
          );
          // or it is the end of the chain
          const last = under.some((u) => [u.from, u.to].some((a) => Math.hypot(a[0] - end[0], a[1] - end[1]) < 3));
          if (!last) expect(least, `${level.id}: port ${k}`).toBeLessThan(0.3);
        }
      });
    }
  });

  it('show so much of a chain and no more, and none of one that something could be over', () => {
    for (const level of RIGGED) {
      const at = seat(level)!,
        bare = new Room(level, []);
      for (const chain of at.under) {
        const always = shown(at, chain, seen(level, false)),
          now = shown(at, chain, bare),
          long = Math.hypot(chain.to[0] - chain.from[0], chain.to[1] - chain.from[1]);
        expect(now).toBeGreaterThanOrEqual(always);
        expect(now).toBeLessThan(long + 1);
        expect(shown({ ...at, ports: [] }, chain, bare)).toBe(0);
        // no more than the ports are long, with the round of each at either end
        expect(now).toBeLessThan(
          at.ports.reduce((n, { from, to, r }) => n + Math.hypot(to[0] - from[0], to[1] - from[1]) + r[0] + r[1], 0),
        );
      }
    }
    expect(shown(seat(GAP)!, seat(GAP)!.under[0], seen(GAP, false))).toBeCloseTo(15.5, 0);
    expect(shown(seat(HIGH)!, seat(HIGH)!.under[1], seen(HIGH, false))).toBeCloseTo(31.9, 0);
  });

  it('are clear of one another, of every hole and of all that stands on the plate, and inside its lines', () => {
    for (const level of RIGGED) {
      const { ports, rounds, boxes } = seat(level)!;
      ports.forEach(({ from, to, r }, i) => {
        const [r0, r1] = r,
          line = along(from, to);
        line.forEach((p, k) => {
          const wide = r0 + ((r1 - r0) * k) / (line.length - 1);
          for (const o of [...rounds, ...boxes]) expect(out(o, p) - wide, level.id).toBeGreaterThan(1.4);
          level.holes.forEach((_, hole) => {
            const [x, y] = holeAt(level, hole);
            // the bush round it, and the slope that a port is let in with
            expect(Math.hypot(p[0] - x, p[1] - y) - wide, `${level.id}: ${i} and hole ${hole}`).toBeGreaterThan(4.1);
          });
          expect(PLATE.w / 2 - Math.abs(p[0] - PLATE.x) - wide, level.id).toBeGreaterThan(4.5);
          expect(PLATE.h / 2 - Math.abs(p[1] - PLATE.y) - wide, level.id).toBeGreaterThan(4.5);
          // two that met would leave no plate between them, and there would be no cutting either
          for (const other of ports.slice(0, i))
            for (const q of along(other.from, other.to))
              expect(Math.hypot(p[0] - q[0], p[1] - q[1]) - wide - Math.max(...other.r), level.id).toBeGreaterThan(2.4);
        });
      });
    }
  });
});

describe('what is wrong with where one stands', LONG, () => {
  it('is nothing on any level there is', () => {
    for (const level of RIGGED) expect(amiss(level), level.id).toEqual([]);
  });

  it('is said of anything that comes over the edge of any part of it, from whichever side, by which part it is', () => {
    // one of each kind of rig
    for (const level of [GAP, HIGH]) {
      const { rounds, boxes, sweep } = seat(level)!;
      const room = seen(level),
        hidden = seen(level, false),
        free = Float32Array.from(room.free);
      const with_ = (at: Point) => {
        room.free.set(free);
        room.keepOff(at, 1.2);
        return amiss(level, room, hidden);
      };
      const round = ({ x, y, r }: Round, what: string) => {
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2 + 0.1;
          expect(with_([x + r * Math.cos(a), y + r * Math.sin(a)]).join(), `${level.id}, ${k}`).toContain(what);
        }
      };
      rounds.forEach((o, i) => {
        round(o, `the wheel ${i} of the rig is`);
      });
      if (sweep) round(sweep, 'the sweep of the hands is');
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
    const [, by, at, up] = /^the wheel 0 of the rig is (\d\.\d) short of room at (-?\d+),(-?\d+)$/.exec(said)!;
    expect(Number(by)).toBeGreaterThan(2);
    expect(Number(by)).toBeLessThanOrEqual(3);
    expect(Math.hypot(Number(at) - x - r, Number(up) - y)).toBeLessThan(2.5);
  });

  it('is said of one that is over a hole, or off the plate', () => {
    expect(amiss(slid(HIGH, 0, 3)).join()).toMatch(/wheel \d of the rig is \d+\.\d short of room/);
    expect(amiss(slid(HIGH, 6, 0)).join()).toMatch(/wheel \d of the rig is \d+\.\d short of room/);
    expect(amiss(slid(GAP, 0, 4)).join()).toMatch(/box \d of the rig is .*sweep of the hands is/);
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
    expect(amiss(near).join()).toMatch(/only 0\.0 of the chain from the spring is always seen/);
    expect(amiss(near).join()).not.toMatch(/chain from the last wheel/);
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

  it('is said of two wheels that are in one another and do not mesh', () => {
    const { rig } = HIGH;
    if (rig?.kind !== 'trains') throw new Error('no trains');
    const [chain, ring] = rig.blue,
      crossed: Level = {
        ...HIGH,
        rig: { ...rig, blue: [{ ...chain, at: [chain.at[0] - 1, chain.at[1] - 0.2] as Point }, ring] },
      };
    expect(amiss(crossed).join()).toMatch(/wheels \d and \d of the rig are \d+\.\d into each other/);
  });
});
