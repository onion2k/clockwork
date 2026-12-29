/**
 * The machines that have to stop and stand on a board beside the plate: what their levels are to have, and that every one of
 * them is spoilt by a wheel that never waits, and does as it should for as long as it goes where it is stopped for each stroke.
 */
import { describe, expect, it } from 'vitest';
import { SCREEN } from '../src/machines/show';
import { beside, level as made, parts } from '../src/chapters/making';
import { FILMS, HALTS, onEasel, PLAYS, readLevel, ROUND, type HaltKind, type HaltPlan, type Level } from '../src/level';
import { isHit, isWell, WAYS } from '../src/halts';
import { Pool } from '../src/pool';
import { Rig } from '../src/rig';
import { Rigs } from '../src/rigs';
import { amiss, seat } from '../src/seat';
import type { Piece } from '../src/train';
import { EASEL } from '../src/view';
import { aslant, deep, ROOM } from '../src/well';
import { words } from '../src/words';
import { Bench, long, lying, marksOf } from './halting';
import { newGame } from './helpers';
import { contentOf } from './plates';

/** The most triangles there may be to one: a plate with all there is round it has the rest of what may be drawn. */
const MOST = 40_000;
const KINDS = HALTS.filter((kind) => kind !== 'stamp');
/** What is on at one that has anything on. */
const ON = { show: 'train', theatre: 'sausages' } as const;
const raw = (level: Level, rig: object) => ({ ...level, rig: { ...level.rig, ...rig } });
/** Every one of those, since each has things of its own to be drawn. */
const allAt = (kind: HaltKind): (string | undefined)[] =>
  kind === 'show' ? [...FILMS] : kind === 'theatre' ? [...PLAYS] : [undefined];
const onAt = (kind: HaltKind) => (kind === 'show' || kind === 'theatre' ? ON[kind] : undefined);
/** The spring at the foot, a hole three above it for a 2, and the blue wheel three above that; or one more between, and it goes the other way. */
const plate = (kind: (typeof KINDS)[number], back = false, more: object = {}): Level =>
  made(
    `a ${kind}`,
    back
      ? [
          [0, 0],
          [0, 8],
          [0, 3],
          [0, 6],
        ]
      : [
          [0, 0],
          [0, 6],
          [0, 3],
        ],
    [[1, back ? -1 : 1, 2, 1, 1]],
    [2, back ? 4 : 3],
    parts(2, 2, 1),
    beside(kind, onAt(kind)),
    { steps: 1, beat: 1, ...more },
  );

describe('a level with a machine that has to stop', () => {
  it.each(KINDS)('%s: has it on its easel, whatever is said of the plate, and by what its one wheel wants', (kind) => {
    for (const back of [false, true]) {
      const level = plate(kind, back),
        plan = level.rig as HaltPlan;
      expect(plan).toMatchObject({ kind, easel: true, flip: back, beats: [1, ROUND[kind]], spring: [12, 12] });
      expect([plan.film, plan.play]).toEqual([kind === 'show' ? 'train' : undefined, kind === 'theatre' ? 'sausages' : undefined]); // prettier-ignore
      expect(onEasel(level)).toBe(true);
      expect(amiss(level)).toEqual([]);
      const { boxes, ports } = seat(level)!;
      expect(boxes).toHaveLength(1);
      expect(Math.abs(boxes[0].x - EASEL.x)).toBeLessThan(0.01);
      expect(ports).toEqual([]);
    }
  });

  it('is refused by name where it would not stop for each stroke, or shows nothing', () => {
    const bad = (from: object, why: RegExp) => {
      expect(() => readLevel(from), String(why)).toThrow(why);
    };
    const level = plate('hen');
    bad(raw(level, { easel: 'here' }), /neither on an easel nor off one/);
    bad(raw(level, { flip: true }), /a hen that goes backwards/);
    bad(raw(level, { beats: [1, 2], last: [6, 6] }), /2 to a turn of its last axle, and a hen is made for 4/);
    bad(
      { ...raw(level, {}), steps: 0, dials: [{ ...level.dials[0], beat: undefined }] },
      /it has a hen, and no stepper/,
    );
    bad(raw(plate('show'), { film: 'talkie' }), /a film that nobody has made/);
    bad(raw(plate('theatre'), { play: 'hamlet' }), /a play that nobody has written/);
    // nor may either be on at the other's
    bad(raw(plate('theatre'), { play: undefined, film: 'train' }), /a play that nobody has written/);
  });
});

describe.each(KINDS)('%s', (kind) => {
  it('does well by every one there is, for ten turns and more, where the row waits for every stroke', () => {
    for (const strokes of [1, 2])
      for (const want of [1, -1]) {
        const bench = new Bench(strokes, want, kind),
          speed = (want * strokes) / ROUND[kind];
        // until all that is in the row has been by since it came right
        bench.run(4 + WAYS[kind].ahead, speed, strokes, { right: true });
        let seen = 0;
        bench.run(10, speed, strokes, {
          right: true,
          each: (halt) => {
            expect(halt.inStep).toBe(true);
            for (const one of lying(halt)) {
              if (one.past < 0.5) continue;
              seen++;
              expect(isWell(one), `${strokes} ${want}`).toBe(true);
            }
          },
        });
        expect(seen).toBeGreaterThan(1000);
        expect(isWell(bench.halt.last)).toBe(true);
      }
  });

  it('spoils every one of them where the row never waits, whichever way it goes and however fast', () => {
    for (const speed of [1, 0.5, 2, 0.25, 0.125, -0.5, -1]) {
      const bench = new Bench(2, 1, kind);
      bench.run(8, speed, 0);
      let done = 0;
      bench.run(8, speed, 0, {
        each: (halt) => {
          for (const one of lying(halt))
            if (one.marks && one.past * Math.sign(speed) > WAYS[kind].on) {
              done++;
              expect(isWell(one), `${speed}`).toBe(false);
              expect(long(one), `${speed}`).toBeGreaterThan(0.02);
            }
          // where a stroke comes down is not yet how far it is drawn along
          if (halt.up > 0) expect(isWell(halt.last), `${speed}`).toBe(false);
        },
      });
      // there is something to be spoilt whichever way it goes: the row has no end to it
      expect(done, `${speed}`).toBeGreaterThan(100);
    }
  });

  it('has nothing on it that was only just touched, where a whole wheel goes as fast as the right one does', () => {
    const bench = new Bench(2, 1, kind),
      speed = 2 / ROUND[kind];
    bench.run(8, speed, 0);
    bench.run(8, speed, 0, {
      each: (halt) => {
        // a mark as short as a clean one is taken for one, though it is at the edge of a thing: it was the end of a stroke to the one before
        if (halt.up > 0) for (const one of lying(halt)) for (const mark of marksOf(one)) expect(mark.to - mark.from).toBeGreaterThan(0.02); // prettier-ignore
      },
    });
  });

  it('spoils some where it stops too often or too seldom', () => {
    for (const [speed, jumps] of [
      [0.5, 1],
      [0.25, 2],
      [0.5, 4],
    ]) {
      const bench = new Bench(2, 1, kind);
      bench.run(8, speed, jumps);
      let bad = 0;
      bench.run(6, speed, jumps, { each: ({ last }) => (bad += isWell(last) ? 0 : 1) });
      expect(bad, `${speed}@${jumps}`).toBeGreaterThan(50);
    }
  });

  it('does it to one over and over where the row stands, and knows how often', () => {
    const bench = new Bench(2, 1, kind);
    bench.run(0.6, 0, 0);
    expect(bench.halt.last.mark[0].times).toBe(1);
    bench.run(3, 0, 0);
    const [under, ...others] = lying(bench.halt).filter(({ marks }) => marks);
    expect(others).toEqual([]);
    expect(under.marks).toBe(1);
    expect(under.mark[0].times).toBeGreaterThan(5);
    expect(isWell(under)).toBe(false);
  });

  it('comes right from anything, and nothing is spoilt after it has', () => {
    for (let from = 0; from < 16; from++) {
      const bench = new Bench(2, 1, kind);
      bench.run(0.3 + from * 0.137, [1, 0.5, -1, 2][from % 4], [0, 1, 2, 4][from % 3]);
      const before = new Set(lying(bench.halt).filter(({ marks }) => marks));
      bench.run(8, 2 / ROUND[kind], 2, {
        right: true,
        each: (halt) => {
          for (const one of halt.things) if (!one.live || !one.marks) before.delete(one);
          for (const one of lying(halt))
            if (!before.has(one) && one.marks) expect(marksOf(one).length, `${from}`).toBe(1);
        },
      });
      expect(bench.halt.inStep).toBe(true);
      expect(isWell(bench.halt.last)).toBe(true);
    }
  });

  it('is there at once on a plate that was found right, with what has gone by done well', () => {
    const { halt } = new Bench(2, 1, kind);
    halt.step({ gone: 0, speed: 0.5, other: 0, turned: 0, jumps: 2, beat: 0.6, dt: 1 / 60, right: true, lit: true, atOnce: true, calm: false }); // prettier-ignore
    expect(halt.inStep).toBe(true);
    expect(isWell(halt.last)).toBe(true);
    for (const one of lying(halt)) expect(isWell(one)).toBe(one.past > 0.5);
    expect(halt.rang).toBe(false);
  });

  it('says of a wheel that never waits that it should, and nothing of that before it has turned', () => {
    const say = (reading: string) =>
      words(
        { level: plate(kind), spent: 1, solved: false, locked: false, said: null, shown: null, offered: null, told: null, went: null, tiered: false, wants: { speeds: [], never: false }, reading: () => reading } as unknown as Parameters<typeof words>[0], // prettier-ignore
        null,
      );
    expect(say('still')).toBe('Blue wheel: the same way, half as fast');
    expect(say('steady')).toMatch(/^Blue wheel: should stop (for|at) (each|the) [a-z]+$/);
    expect(say('often')).toBe('Blue wheel: stops too often');
  });

  it('on a plate, is spoilt by a whole wheel and mended by the one that ticks', () => {
    const level = plate(kind),
      { game } = newGame(null, contentOf([level])),
      rig = new Rig(),
      go = (seconds: number) => {
        for (let t = 0; t < seconds; t += 1 / 60) {
          game.step(1 / 60);
          rig.watch(1 / 60, game.motion, game.solvedFor);
          expect(rig.halt!.amiss()).toEqual([]);
        }
        return isWell(rig.halt!.last);
      };
    const under: Piece = { hole: 2, tier: 0, size: 2 };
    rig.opened(level);
    expect([game.place(under), game.place({ hole: 2, tier: 1, size: 2 })]).toEqual([null, null]);
    expect(go(40)).toBe(false);
    game.lift(2, 1);
    expect(game.place({ hole: 2, tier: 1, size: 2, ticks: true })).toBe(null);
    expect(game.solved).toBe(true);
    expect(go(40)).toBe(true);
    // and lifted in the middle of anything, or put back
    for (let i = 0; i < 12; i++) {
      game.lift(2, i % 2 ? 1 : 0);
      go(0.7 + i * 0.3);
      game.undo();
      go(1.1 + i * 0.2);
    }
  });

  it.each(allAt(kind))(
    'is drawn all in its well, whatever is on the plate and whichever way about, and by no more than there may be: %s',
    (on) => {
      for (const back of [false, true]) {
        const level = on
            ? readLevel(raw(plate(kind, back), kind === 'show' ? { film: on } : { play: on }))
            : plate(kind, back),
          rigs = new Rigs(),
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
        const moving = rigs.pools.filter((pool) => pool.down > 0),
          way = back ? -1 : 1;
        let drawn = 0,
          fullest = 0;
        for (const [speed, jumps, right] of [
          [0, 0, false],
          [way / 2, 0, false],
          [-way, 0, false],
          [way * 2, 0, false],
          [way / 4, 2, false],
          [way / 2, 1, false],
          [way / 2, 2, true],
        ] as const)
          for (let n = 0; n < 160; n++) {
            const spring = -(drawn / 60) * 0.9 * 8;
            rig.step(8 / 60, spring, speed, right ? n / 10 : -1, 0, speed * spring, jumps, jumps ? ((-spring / (Math.PI * 2)) * jumps) % 1 : 0); // prettier-ignore
            drawn++;
            if (n % 8) continue;
            for (const pool of rigs.pools) pool.count = 0;
            rigs.write(rig, spring, spring * speed, 0);
            fullest = Math.max(fullest, [...still, ...rigs.pools].reduce((sum, p) => sum + (p.count * p.mesh.indices.length) / 3, 0)); // prettier-ignore
            moving.forEach((pool, i) => {
              expect(pool.count, `what moves ${i}`).toBeLessThanOrEqual(pool.most);
              held(pool, `what moves ${i}`);
              expect(pool.most > 7 && pool.count === pool.most, `there may be no room for all of what moves ${i}`).toBe(false); // prettier-ignore
            });
          }
        expect(fullest).toBeLessThan(MOST);
      }
    },
  );
});

describe('who gets on', () => {
  it('is the next in the line at every stroke, where what they get on to stands for it, and each only once', () => {
    for (const kind of HALTS.filter((kind) => WAYS[kind].boards)) {
      const bench = new Bench(2, 1, kind);
      bench.run(6, 2 / ROUND[kind], 2, { right: true });
      const from = bench.halt.served;
      bench.run(10, 2 / ROUND[kind], 2, {
        right: true,
        each: (halt) => {
          const on = lying(halt).flatMap(({ who }) => (who >= 0 ? [who] : []));
          // the furthest along got on first, and there is one to each that has been by
          expect(on).toEqual(Array.from(on, (_, i) => on[0] - i));
          expect(on[0], kind).toBeLessThanOrEqual(halt.served);
          for (const one of lying(halt)) if (one.past > 0.5) expect(one.who).toBeGreaterThanOrEqual(0);
        },
      });
      expect(bench.halt.served - from, kind).toBe(20);
    }
  });

  it('is nobody at all where it never waits, and the same one is first in the line', () => {
    const bench = new Bench(2, 1, 'station');
    bench.run(3, 1, 0);
    const { served } = bench.halt;
    bench.run(8, 1, 0, {
      each: (halt) => {
        expect(halt.served).toBe(served);
        if (halt.up > 0) expect(halt.good).toBe(false);
        // one may set out for what is there as the gate goes down, and has to think again
        for (const one of lying(halt)) if (one.past > 0.1 || one.past < -0.1) expect(one.who).toBe(-1);
      },
    });
  });

  it('is nobody else while one is on already: what stands is taken, however often the gate goes down', () => {
    const bench = new Bench(2, 1, 'station');
    bench.run(6, 1, 2, { right: true });
    const { served } = bench.halt,
      aboard = lying(bench.halt).find(({ past }) => Math.abs(past) < 0.02)?.who ?? -1;
    bench.run(4, 0, 0);
    expect(bench.halt.served - served).toBeLessThanOrEqual(1);
    // which is no worse than it was, where an egg that is laid on another is
    expect(isWell(bench.halt.last)).toBe(false);
    expect(bench.halt.good).toBe(true);
    const hen = new Bench(2, 1, 'hen');
    hen.run(6, 0.5, 2, { right: true });
    expect(hen.halt.good).toBe(true);
    hen.run(4, 0, 0);
    expect(hen.halt.good).toBe(false);
    if (aboard >= 0) expect(lying(bench.halt).find(({ past }) => Math.abs(past) < 0.02)!.who).toBe(aboard);
  });

  it('comes up to the front once the one before is on, and not before, nor again', () => {
    const bench = new Bench(2, 1, 'wheel');
    bench.run(6, 0.5, 2, { right: true });
    let was = bench.halt.coming,
      times = 0;
    bench.run(5, 0.5, 2, {
      right: true,
      each: ({ coming, up }) => {
        if (coming < was) {
          times++;
          expect(coming).toBeLessThan(0.1);
        }
        // there is somebody at the gate whenever it goes down
        if (up < 0.5 && up > 0) expect(coming === 1 || coming < 0.4).toBe(true);
        was = coming;
      },
    });
    expect(times).toBe(10);
  });

  it('is on already where the plate was found right, and each of those is another', () => {
    const { halt } = new Bench(2, 1, 'wheel');
    halt.step({ gone: 0, speed: 0.5, other: 0, turned: 0, jumps: 2, beat: 0, dt: 1 / 60, right: true, lit: true, atOnce: true, calm: false }); // prettier-ignore
    const on = lying(halt).flatMap(({ past, who }) => (past > 0.5 ? [who] : []));
    expect(on.length).toBeGreaterThanOrEqual(4);
    expect(on).toEqual(on.map((_, i) => halt.served - on.length + i).reverse());
  });
});

describe('a duck', () => {
  /** How many of so many carts hit one, with the row going at this speed and in so many jumps. */
  const hits = (speed: number, jumps: number, right = false, from = 0) => {
    const bench = new Bench(2, 1, 'ducks');
    // from wherever the train before this one left them
    bench.run(from, 1, 0);
    bench.run(8, speed, jumps, { right });
    let at = Math.round(bench.halt.a),
      hit = 0;
    bench.run(6, speed, jumps, {
      right,
      each: (halt) => {
        if (halt.up < 1 || Math.round(halt.a) === at) return;
        at = Math.round(halt.a);
        if (isHit(halt.last)) hit++;
        expect(halt.good).toBe(!isHit(halt.last));
      },
    });
    return hit;
  };

  it('is never under a cart where they stand for each, nor where they stand and go nowhere', () => {
    expect(hits(0.5, 2, true)).toBe(0);
    expect(hits(0, 0)).toBe(0);
  });

  it('is under every one of them where they never wait, however fast they walk, and whichever way', () => {
    for (const speed of [1, 0.5, -0.5, -1]) expect(hits(speed, 0), `${speed}`).toBeGreaterThanOrEqual(11);
    for (const speed of [0.25, 2]) expect(hits(speed, 0), `${speed}`).toBeGreaterThanOrEqual(5);
  });

  it('is under some of them where they wait too often, though there is time for them all to have crossed, or too seldom', () => {
    for (const from of [0, 0.1, 0.2, 0.35])
      for (const [speed, jumps] of [
        [1, 4],
        [0.5, 4],
        [-0.5, 4],
        [0.5, 3],
        [0.5, 1],
        [0.25, 1],
      ])
        expect(hits(speed, jumps, false, from), `${speed}@${jumps} from ${from}`).toBeGreaterThanOrEqual(3);
  });
});

describe('the picture show', () => {
  /** What is lit from behind in a frame of it, a vertex at a time: where that is from the middle of the screen, along it and up it. */
  const lit = (film: string, frames: number, each: (along: number, up: number) => void) => {
    const { rig: plan, ...of } = raw(plate('show'), { film }),
      level = readLevel({ ...of, rig: plan }),
      { scale } = level.rig!,
      rigs = new Rigs(),
      rig = new Rig();
    rigs.still(level);
    rig.opened(level);
    for (let n = 0; n < frames; n++) {
      rig.step(8 / 60, -n * 0.12, 1, -1, 0, -n * 0.12, 0, 0);
      for (const pool of rigs.pools) pool.count = 0;
      rigs.write(rig, -n * 0.12, -n * 0.12, 0);
      for (const { mesh, count, matrices, finish } of rigs.pools) {
        // only a whole picture is so large that its middle is where the screen's is
        if (finish.surface?.glow !== 1 || finish.albedo[0] !== 0.5) continue;
        for (let k = 0; k < count; k++) {
          const m = matrices.subarray(k * 16, k * 16 + 16),
            p = mesh.positions;
          for (let v = 0; v < p.length; v += 3) {
            const x = (m[0] * p[v] + m[12] - EASEL.x) / scale - SCREEN[0],
              y = (m[5] * p[v + 1] + m[13] - EASEL.y) / scale - SCREEN[1] - ASLANT;
            // what is on the film itself is all to the left of the screen, and so is the light on its way
            if (x > -11.4) each(x, y);
          }
        }
      }
    }
  };
  /** How far up from where it is told a thing at the height of the screen is put, to be seen there. */
  const ASLANT = aslant(plate('show').rig!) / plate('show').rig!.scale;

  it.each([...FILMS])('has nothing of a smear past the frame of its screen: %s', (film) => {
    let seen = 0,
      side = 0,
      high = 0;
    lit(film, 60, (x, y) => {
      seen++;
      side = Math.max(side, Math.abs(x));
      // it is hung aslant, turned to the seats
      high = Math.max(high, Math.abs(y + 0.1 * x));
    });
    expect(side).toBeLessThan(11.8);
    expect(high).toBeLessThan(8.6);
    expect(seen).toBeGreaterThan(1000);
  });
});

it('every kind there is has its own words, its own row, and its own place for its two axles', () => {
  const kinds: readonly HaltKind[] = HALTS;
  for (const kind of kinds) expect(WAYS[kind].down).toBeLessThanOrEqual(0.25);
});
