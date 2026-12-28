/** The stamp: what a level with one has to have, and what is seen on the biscuits for whatever is put on the plate. */
import { describe, expect, it } from 'vitest';
import { rigWants, readLevel, type HaltPlan, type Level } from '../src/level';
import { drawStamp } from '../src/machines/stamp';
import { jumped } from '../src/phase';
import { Pool } from '../src/pool';
import { Rig } from '../src/rig';
import { BISCUIT, Halt, isClean, MARKS, STAR, type Thing } from '../src/halts';
import type { Piece } from '../src/train';
import { SPRING_SPEED } from '../src/motion';
import { newGame } from './helpers';
import { contentOf } from './plates';
import { ROOM } from '../src/well';
import { words } from '../src/words';
import { told, TURN } from './staging';

const RIG = { kind: 'stamp', scale: 1, at: [3, 1], flip: false, spring: [12, 12], last: [12, 12], beats: [1, 2] };
/** The spring at the foot, a hole three above it for a 2, and the blue wheel three above that. */
const plate = (more: object = {}): Level =>
  readLevel({
    id: 'stamped',
    name: 'Stamped',
    holes: [
      [0, 0],
      [0, 6],
      [0, 3],
    ],
    dials: [{ hole: 1, want: { n: 1, d: 2 }, tier: 1, size: 1, beat: { n: 1, d: 1 } }],
    middle: [2, 3],
    tray: { kind: 'parts', sizes: [2, 2] },
    steps: 1,
    rig: RIG,
    ...more,
  });
const dial = (n: number, d: number, beat: number | null) => [
  { hole: 1, want: { n, d }, tier: 1, size: 1, ...(beat && { beat: { n: beat, d: 1 } }) },
];

describe('a level with a stamp', () => {
  it('is read, with the speed at which there is a biscuit to each stroke', () => {
    const { rig } = plate();
    expect(rig).toMatchObject(RIG);
    expect(rigWants(rig as HaltPlan)).toEqual({ n: 1, d: 2 });
    // two strokes to a turn, and a wheel that goes the other way for a machine that is made the other way about
    expect(plate({ dials: dial(1, 1, 2), rig: { ...RIG, beats: [2, 2] } }).rig).toBeTruthy();
    expect(plate({ dials: dial(1, 1, 2), rig: { ...RIG, spring: [12, 6] } }).rig).toBeTruthy();
    expect(plate({ dials: dial(-1, 4, 1), rig: { ...RIG, last: [12, 6], flip: true } }).rig).toBeTruthy();
  });

  it('is refused by name where its belt would not stop for each stroke, or goes the wrong way', () => {
    const bad = (more: object, why: RegExp) => {
      expect(() => plate(more), JSON.stringify(more)).toThrow(why);
    };
    bad(
      { steps: 0, dials: dial(1, 2, null) },
      /^level stamped: it has a stamp, and no stepper for it to be stopped by/,
    );
    bad({ dials: dial(1, 2, null) }, /comes down 1\/1 times .* stops at no times/);
    bad({ dials: dial(1, 2, 2) }, /comes down 1\/1 times .* stops 2\/1 times/);
    bad({ dials: dial(1, 1, 1) }, /wants 1\/2 .* 1\/1/);
    bad({ rig: { ...RIG, flip: true } }, /is a stamp that goes backwards/);
    bad({ dials: dial(-1, 2, 1) }, /is a stamp that goes backwards/);
    bad({ rig: { ...RIG, beats: [1, 1], last: [24, 12] } }, /1 to a turn of its last axle, and a stamp is made for 2/);
    bad({ rig: { ...RIG, at: [1] } }, /nowhere/);
    bad({ rig: { ...RIG, spring: [5, 5] } }, /teeth/);
  });

  it('is the one sort of rig that a level with a stepper may have', () => {
    const rig = { ...RIG, kind: 'smiths', last: [12, 6], beats: [1, 1] };
    expect(() => plate({ rig })).toThrow(/^level stamped: it has a stepper, and a rig that has to go steadily$/);
    expect(plate({ rig, steps: 0, dials: dial(1, 2, null) }).rig?.kind).toBe('smiths');
  });
});

/** All there is on the belt, from the oven on. */
const lying = (stamp: Halt) => stamp.things.filter(({ live }) => live).sort((a, b) => a.past - b.past);
const marksOf = ({ mark, marks }: Thing) => mark.slice(0, marks);
const long = (one: Thing) => Math.max(0, ...marksOf(one).map(({ from, to }) => to - from));

/** A stamp that is let go so often a turn, over a belt whose wheel goes at a speed and in so many jumps. */
class Bench {
  readonly stamp: Halt;
  private spring = 0;
  rang = 0;
  constructor(strokes: number, want = 1) {
    this.stamp = new Halt({ ...RIG, flip: want < 0, beats: [strokes, 2] } as unknown as HaltPlan, { n: want });
  }
  /** On for so many turns of the spring, a sixtieth of a second at a time unless it is told; `late` is how far through a beat it began. */
  run(
    turns: number,
    speed: number,
    jumps: number,
    more: Parameters<typeof told>[0] & { each?: (s: Halt) => void } = {},
  ) {
    const { dt = 1 / 60, each, ...rest } = more,
      gone = -SPRING_SPEED * dt,
      /** How far the wheel is by now, for the spring's angle: it jumps from a quarter of the way through each beat. */
      at = (angle: number) => (jumps ? jumped(angle - TURN / jumps / 4, { n: jumps, d: 1 }) * speed : angle * speed);
    for (let t = 0; t < (turns * TURN) / gone; t++) {
      const was = this.spring;
      this.spring += gone;
      const into = (this.spring / TURN) * jumps;
      this.stamp.step(
        told({ gone, speed, turned: at(this.spring) - at(was), jumps, beat: into - Math.floor(into), dt, ...rest }),
      );
      this.rang += this.stamp.rang ? 1 : 0;
      expect(this.stamp.amiss()).toEqual([]);
      each?.(this.stamp);
    }
    return this.stamp;
  }
}

describe('what is seen on the biscuits', () => {
  it('is one clean star on each, for as long as it goes, where the belt waits for every stroke', () => {
    for (const strokes of [1, 2, 3])
      for (const want of [1, -1]) {
        const bench = new Bench(strokes, want);
        // a biscuit to each jump, and two of them to a turn of the drum
        const speed = (want * strokes) / 2;
        bench.run(3, speed, strokes, { right: true });
        let seen = 0;
        bench.run(10, speed, strokes, {
          right: true,
          each: (stamp) => {
            for (const one of lying(stamp)) {
              if (one.past < 0.5) continue;
              seen++;
              expect(one.marks).toBe(1);
              expect(isClean(one.mark[0])).toBe(true);
            }
          },
        });
        expect(seen).toBeGreaterThan(1000);
        expect(
          lying(bench.stamp)
            .filter(({ past }) => past < -0.5)
            .every(({ marks }) => marks === 0),
        ).toBe(true);
      }
  });

  it('is one clean star on each however late a frame is, for the belt still stands while the stamp is down', () => {
    for (const strokes of [1, 2])
      for (const want of [1, -1])
        for (const late of [0.1, 0.3, 0.52]) {
          const bench = new Bench(strokes, want),
            speed = (want * strokes) / 2;
          bench.run(4, speed, strokes, { right: true });
          for (let n = 0; n < 40; n++) {
            bench.run(0.13, speed, strokes, { right: true });
            const { things } = bench.run(1e-9, speed, strokes, { right: true, dt: late });
            for (const { live, marks, mark } of things)
              if (live && marks) expect(isClean(mark[0]), `${strokes} ${want} ${late}`).toBe(true);
          }
        }
  });

  it('is a smear wherever the belt never waits, as long as it went while the stamp was down', () => {
    for (const [speed, least] of [
      [1, 0.29],
      [0.5, 0.19],
      [2, 0.29],
      [-1, 0.29],
      [0.25, 0.09],
    ] as const) {
      const bench = new Bench(2);
      bench.run(8, speed, 0);
      let smeared = 0,
        clean = 0;
      bench.run(8, speed, 0, {
        each: (stamp) => {
          for (const one of lying(stamp))
            if (one.past * Math.sign(speed) > 0.5)
              for (const mark of marksOf(one)) {
                if (isClean(mark)) clean++;
                else smeared++;
              }
        },
      });
      const longest = Math.max(...lying(bench.stamp).map(long));
      if (speed > 0) {
        expect(smeared, `${speed}`).toBeGreaterThan(500);
        expect(longest, `${speed}`).toBeGreaterThanOrEqual(least);
      }
      expect(clean, `${speed}`).toBe(0);
    }
  });

  it('is no star at all from one that comes down between two biscuits, though it is over the edge of them', () => {
    // half as fast as it should go, so that every other stroke falls halfway from one to the next
    const bench = new Bench(2);
    bench.run(8, 0.5, 0);
    bench.run(6, 0.5, 0, {
      each: ({ things }) => {
        for (const one of things)
          if (one.live && one.past > 0.6)
            for (const { from, to } of marksOf(one)) expect(to - from).toBeGreaterThan(0.15);
      },
    });
    const past = lying(bench.stamp).filter(({ past }) => past > 0.6);
    expect(past.length).toBeGreaterThan(0);
    for (const one of past) expect(one.marks).toBe(1);
  });

  it('is a smear and never a star off to one side, where the belt goes by four to a stroke', () => {
    const bench = new Bench(1);
    bench.run(6, 2, 0);
    const seen: number[] = [];
    bench.run(6, 2, 0, {
      each: ({ things }) => {
        for (const one of things)
          if (one.live && one.past > 0.6) seen.push(...marksOf(one).map(({ from, to }) => to - from));
      },
    });
    expect(seen.length).toBeGreaterThan(100);
    expect(Math.min(...seen)).toBeGreaterThan(0.2);
  });

  it('is a bare biscuit between every two where the belt stops too often', () => {
    const bench = new Bench(1);
    bench.run(8, 1, 2);
    const seen: number[] = [];
    let last = Infinity;
    bench.run(12, 1, 2, {
      each: (stamp) => {
        const gone = lying(stamp).find(({ past }) => past > 0.6 && past < 1.5);
        if (gone && gone.past < last - 0.5) seen.push(gone.marks);
        last = gone?.past ?? Infinity;
      },
    });
    expect(seen.length).toBeGreaterThan(20);
    for (let i = 1; i < seen.length; i++) expect(seen[i] + seen[i - 1]).toBe(1);
  });

  it('is a star with a smear over it where the belt stops too seldom, for the second stroke has it moving', () => {
    const bench = new Bench(2);
    bench.run(8, 0.5, 1);
    const each = lying(bench.stamp).filter(({ past }) => past > 0.6);
    expect(each.length).toBeGreaterThan(0);
    for (const one of each) expect(long(one)).toBeGreaterThan(0.1);
  });

  it('is nothing at all once the belt has gone back, for the oven has them all and the tin gives none up', () => {
    const bench = new Bench(2);
    expect(lying(bench.stamp).filter(({ past }) => past > -1.5).length).toBe(3);
    bench.run(4, -1, 2);
    expect(lying(bench.stamp).filter(({ past }) => past > -1)).toEqual([]);
    // and there are biscuits again as soon as it goes on
    bench.run(2, 1, 2, { right: true });
    expect(lying(bench.stamp).filter(({ past }) => past > -1.5).length).toBe(3);
  });

  it('is no more than there is room for: another star is drawn into the nearest', () => {
    const bench = new Bench(2);
    const under = lying(bench.stamp).find(({ past }) => past === 0)!;
    under.marks = MARKS;
    [-0.14, -0.1, 0.06].forEach((at, i) => Object.assign(under.mark[i], { from: at, to: at }));
    bench.run(1, 0, 0);
    const drawn = marksOf(under).map(({ from, to }) => [from, to].map((at) => +at.toFixed(9) + 0));
    expect(drawn).toEqual([
      [-0.14, -0.14],
      [-0.1, -0.1],
      [0, 0.06],
    ]);
  });

  it('is one star that gets no larger, where the belt stands', () => {
    const { stamp } = new Bench(2);
    const bench = new Bench(2);
    bench.run(10, 0, 0);
    const under = lying(bench.stamp).find(({ past }) => Math.abs(past) < 0.1)!;
    expect(under.marks).toBe(1);
    expect(isClean(under.mark[0])).toBe(true);
    expect(lying(bench.stamp).filter(({ marks }) => marks).length).toBe(1);
    expect(stamp.b).toBe(bench.stamp.b);
  });

  it('goes into the tin, however many are going over at once, and there is always one to come out of the oven', () => {
    const bench = new Bench(2);
    bench.run(1, 60, 0, {
      each: ({ things }) => {
        expect(things.filter(({ live, fell }) => live && !fell).length).toBeGreaterThan(2);
      },
    });
    // and one that has gone over is soon gone
    bench.run(0.2, 0, 0);
    expect(bench.stamp.things.filter(({ live, fell }) => live && fell)).toEqual([]);
  });

  it('is never off the edge of one, nor in more places than there is room for', () => {
    for (const speed of [0, 0.01, 0.3, 1.7, -3, 12])
      for (const jumps of [0, 1, 2, 3, 6]) {
        const bench = new Bench(2);
        bench.run(2, speed, jumps, {
          each: ({ things }) => {
            for (const one of things) {
              expect(one.marks).toBeLessThanOrEqual(MARKS);
              for (const { from, to } of marksOf(one)) {
                expect(Math.abs(from) + STAR).toBeLessThanOrEqual(BISCUIT + 1e-9);
                expect(Math.abs(to) + STAR).toBeLessThanOrEqual(BISCUIT + 1e-9);
              }
            }
          },
        });
      }
  });
});

describe('the stamp and the belt', () => {
  it('come into step from wherever they were, and spoil nothing on the way or after', () => {
    for (let from = 0; from < 24; from++) {
      const bench = new Bench(2);
      // wrong for a while, and so out of step by as much as chance would have it
      bench.run(0.3 + from * 0.137, [1, 0.5, -1, 2][from % 4], [0, 1, 2, 4][from % 3]);
      const spoilt = new Set(lying(bench.stamp).filter(({ marks }) => marks));
      let steps = 0;
      bench.run(8, 1, 2, {
        right: true,
        each: (stamp) => {
          steps++;
          for (const one of stamp.things) if (!one.live || !one.marks) spoilt.delete(one);
          for (const one of lying(stamp))
            if (!spoilt.has(one))
              for (const mark of marksOf(one)) expect(isClean(mark), `${from} at ${steps}`).toBe(true);
          if (steps > 180) expect(stamp.inStep).toBe(true);
        },
      });
      expect(spoilt.size).toBe(0);
    }
  });

  it('are there at once on a plate that was found right, with a star on what has been under it', () => {
    const { stamp } = new Bench(2);
    stamp.step(told({ gone: 0, speed: 1, jumps: 2, beat: 0.6, right: true, atOnce: true }));
    expect(stamp.inStep).toBe(true);
    expect(stamp.amiss()).toEqual([]);
    for (const one of lying(stamp)) expect(one.marks).toBe(one.past > 0.5 ? 1 : 0);
    expect(stamp.up).toBe(1);
    expect(stamp.rang).toBe(false);
  });

  it('are never heard on a plate that was found right, until it has been wrong and is put right again', () => {
    const bench = new Bench(2);
    bench.stamp.step(told({ gone: 0, speed: 1, jumps: 2, beat: 0, right: true, lit: true, atOnce: true }));
    expect(bench.stamp.rang).toBe(false);
    bench.run(4, 1, 2, { right: true, lit: true });
    expect(bench.rang).toBe(0);
    bench.run(1, 1, 0);
    bench.run(6, 1, 2, { right: true, lit: true });
    expect(bench.rang).toBe(1);
  });

  it('are heard once, at the first star that is made after the lamps are lit', () => {
    const bench = new Bench(2);
    bench.run(6, 1, 2, { right: true });
    expect(bench.rang).toBe(0);
    bench.run(6, 1, 2, { right: true, lit: true });
    expect(bench.rang).toBe(1);
    bench.run(3, 2, 0);
    expect(bench.rang).toBe(1);
    bench.run(6, 1, 2, { right: true, lit: true });
    expect(bench.rang).toBe(2);
  });

  it('are not heard for a star that comes down on what was spoilt before', () => {
    let met = 0;
    for (let from = 0; from < 12; from++) {
      const bench = new Bench(2);
      bench.run(2 + from * 0.09, 1, 0);
      bench.run(6, 1, 2, {
        right: true,
        lit: true,
        each: ({ rang, inStep, up, things }) => {
          const on = things.find(({ live, past }) => live && Math.abs(past) < 0.01);
          if (inStep && !up && on && !(on.marks === 1 && isClean(on.mark[0]))) met++;
          if (rang) expect(marksOf(on!).map(isClean)).toEqual([true]);
        },
      });
      expect(bench.rang).toBe(1);
    }
    expect(met, 'there is one to come down on').toBeGreaterThan(0);
  });

  it('do the same a long frame at a time', () => {
    const bench = new Bench(2);
    bench.run(12, 1, 2, { right: true, dt: 0.1 });
    for (const one of lying(bench.stamp)) if (one.past > 0.5) expect(marksOf(one).map(isClean)).toEqual([true]);
    const wrong = new Bench(2);
    wrong.run(12, 1, 0, { dt: 0.1 });
    expect(Math.max(...lying(wrong.stamp).map(long))).toBeGreaterThan(0.25);
  });

  it('say so where one of them is nowhere, or has spoilt a biscuit that it should not have', () => {
    const put = (more: object) => Object.assign(new Bench(2).stamp, more).amiss();
    expect(put({})).toEqual([]);
    expect(put({ b: NaN })).toEqual(['the stroke or the row under it is nowhere']);
    expect(put({ a: Infinity })).toEqual(['the stroke or the row under it is nowhere']);
    expect(put({ up: 1.1 })).toEqual(['the stroke is 1.1 of the way up']);
    expect(put({ up: NaN })).toEqual(['the stroke is NaN of the way up']);
    expect(put({ spoilt: true })).toEqual(['the two are in step, and a thing was spoilt']);
    const { stamp } = new Bench(2);
    stamp.things[0].past = 7;
    stamp.things[1].marks = 1;
    stamp.things[1].mark[0].to = 0.4;
    expect(stamp.amiss()).toEqual(['a thing is 7 past the stroke', 'there is a mark off the edge of a thing']);
  });
});

describe('on a plate', () => {
  const PARTIAL: Piece = { hole: 2, tier: 1, size: 2, ticks: true },
    UNDER: Piece = { hole: 2, tier: 0, size: 2 },
    FULL: Piece = { hole: 2, tier: 1, size: 2 };
  /** The game and its rig gone on for so many seconds. */
  const play = (level = plate()) => {
    const { game } = newGame(null, contentOf([level])),
      rig = new Rig();
    rig.opened(level);
    return {
      game,
      rig,
      go: (seconds: number) => {
        for (let t = 0; t < seconds; t += 1 / 60) {
          game.step(1 / 60);
          rig.watch(1 / 60, game.motion, game.solvedFor);
          expect(rig.halt!.amiss()).toEqual([]);
        }
        return lying(rig.halt!).filter(({ past }) => past > 0.5);
      },
    };
  };

  it('has a whole cog turn the belt and smear every star, and the partial one in its place stop it for each', () => {
    const { game, rig, go } = play();
    go(5);
    expect(game.place(UNDER)).toBe(null);
    expect(game.place(FULL)).toBe(null);
    go(40);
    for (const one of go(4)) expect(long(one)).toBeGreaterThan(0.2);
    expect(game.solved).toBe(false);
    game.lift(2, 1);
    expect(game.place(PARTIAL)).toBe(null);
    expect(game.solved).toBe(true);
    go(40);
    expect(rig.halt!.inStep).toBe(true);
    for (const one of go(4)) expect(marksOf(one).map(isClean)).toEqual([true]);
  });

  it('has the belt go as its wheel does, by jumps, and stand while there are no teeth', () => {
    const { game, rig, go } = play();
    game.place(UNDER);
    game.place(PARTIAL);
    go(20);
    let moved = 0,
      stood = 0;
    for (let i = 0; i < 60 * 14; i++) {
      const was = rig.halt!.b;
      go(1 / 61);
      if (rig.halt!.b === was) {
        stood++;
      } else {
        moved++;
        expect(rig.halt!.up).toBeGreaterThan(0.05);
      }
    }
    expect(moved / (moved + stood)).toBeCloseTo(0.5, 1);
  });

  it('has the belt go no further than its wheel could have, where that is somewhere else all at once', () => {
    const rig = new Rig();
    rig.opened(plate());
    const step = (i: number, hand: number) => {
      const was = rig.halt!.b;
      rig.step(1 / 60, i * (SPRING_SPEED / 60), 0.5, -1, 0, hand, 0, 0);
      return rig.halt!.b - was;
    };
    step(0, 3);
    // a turn of it is two biscuits; and the belt is brought round to where it is seen to be wrong, a little at a time
    const most = ((2 * 0.5 * -SPRING_SPEED) / 60 / TURN) * 2 + 0.02;
    for (const [i, hand] of [9, -40, 2, 2, NaN].entries()) expect(Math.abs(step(i + 1, hand))).toBeLessThan(most);
  });

  it('keeps on through a wheel lifted in the middle of anything, and one that is put back', () => {
    const { game, go } = play();
    for (let i = 0; i < 30; i++) {
      game.place(UNDER);
      game.place(i % 3 ? PARTIAL : FULL);
      go(1.3 + i * 0.21);
      if (i % 2) game.undo();
      else game.lift(2, i % 4 ? 1 : 0);
      go(0.4);
      if (i % 5 === 0) game.undo();
      go(0.3);
    }
  });
});

describe('the picture of it', () => {
  it('is all in its well, under the plate’s face and over the floor, whatever is on the plate and whichever way about', () => {
    for (const flip of [false, true]) {
      const level = flip ? plate({ dials: dial(-1, 1, 2), rig: { ...RIG, beats: [2, 2], flip } }) : plate(),
        plan = level.rig as HaltPlan,
        still: Pool[] = [],
        moving: Pool[] = [];
      const write = drawStamp(
        level,
        plan,
        (mesh, finish, places, z = 0) => {
          const pool = new Pool(mesh, finish, places.length);
          for (const [x, y, angle] of places) pool.add(x, y, z, angle);
          still.push(pool);
        },
        (mesh, finish, most, tinted) => {
          const pool = new Pool(mesh, finish, most, tinted);
          moving.push(pool);
          return pool;
        },
      );
      const high = (pool: Pool) => {
        const { positions: p } = pool.mesh;
        let least = Infinity,
          most = -Infinity;
        for (let n = 0; n < pool.count; n++) {
          const m = pool.matrices.subarray(n * 16, n * 16 + 16);
          for (let v = 0; v < p.length; v += 3) {
            const z = m[2] * p[v] + m[6] * p[v + 1] + m[10] * p[v + 2] + m[14];
            least = Math.min(least, z);
            most = Math.max(most, z);
          }
        }
        return [least, most];
      };
      const held = (pool: Pool, what: string) => {
        const [least, most] = high(pool);
        expect(most, `${what} goes up to`).toBeLessThanOrEqual(ROOM);
        expect(least, `${what} goes down to`).toBeGreaterThan(-1.5);
      };
      still.forEach((pool, i) => {
        held(pool, `what stands ${i}`);
      });
      const bench = new Bench(plan.beats[0], flip ? -1 : 1);
      for (const [speed, jumps] of [
        [1, 0],
        [0.5, 1],
        [-2, 0],
      ])
        for (let n = 0; n < 12; n++) {
          for (const pool of moving) pool.count = 0;
          write({ halt: bench.run(0.13, speed, jumps), lamps: 1 } as unknown as Rig, [0, 0]);
          moving.forEach((pool, i) => {
            expect(pool.count, `what moves ${i}`).toBeLessThanOrEqual(pool.most);
            if (pool.count) held(pool, `what moves ${i}`);
          });
          // there is room in every pool for one more, or something may have been left out
          expect(moving.filter((pool) => pool.most > 7 && pool.count === pool.most)).toEqual([]);
        }
    }
  });
});

describe('what is said of the blue wheel over a stamp', () => {
  const say = (more: object = {}, level = plate()) =>
    words(
      {
        level,
        spent: 1,
        solved: false,
        locked: false,
        said: null,
        shown: null,
        offered: null,
        told: null,
        went: null,
        tiered: false,
        wants: { speeds: [], never: false },
        reading: () => 'still',
        ...more,
      } as unknown as Parameters<typeof words>[0],
      null,
    );

  it('is how fast it should go, and not that it should stop, until something has gone by', () => {
    expect(say()).toBe('Blue wheel: the same way, half as fast');
    expect(say({}, plate({ dials: dial(-1, 1, 2), rig: { ...RIG, beats: [2, 2], flip: true } }))).toBe(
      'Blue wheel: the other way, the same speed',
    );
  });

  it.each([
    ['steady', 'Blue wheel: should stop for the stamp'],
    ['often', 'Blue wheel: stops too often'],
    ['seldom', 'Blue wheel: stops too seldom'],
    ['fast', 'Blue wheel: too fast'],
    ['slow', 'Blue wheel: too slow'],
    ['backwards', 'Blue wheel: backwards'],
  ])('is, where it reads %s: %s', (reading, line) => {
    expect(say({ reading: () => reading })).toBe(line);
  });
});
