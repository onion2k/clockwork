/**
 * The spring's wheel that changes over (`plans/shifting.md`): what a level says of it, what fits beside it, how a plate goes
 * with it down and with it up, the change-over itself, and the game round it all.
 */
import { describe, expect, it, vi } from 'vitest';
import { follow as followHints } from '../scripts/fuzzer';
import { faults, homeAgain } from '../scripts/levels';
import { arrivals } from '../src/arrival';
import { Hands } from '../src/drag';
import { deadEnd } from '../src/gold';
import type { Content, Game } from '../src/game';
import { checkInvariants } from '../src/invariants';
import { readLevel, type Level, type Size, type Tier } from '../src/level';
import { CHANGE, Motion } from '../src/motion';
import { follow, TEETH } from '../src/phase';
import { steps } from '../src/hint';
import { seeded } from '../src/random';
import { answers } from '../src/solve';
import {
  allWheels,
  fits,
  meshes,
  solved,
  speeds,
  SPRING,
  SPRING_UP,
  stands,
  type Chain,
  type Piece,
} from '../src/train';
import { planTray } from '../src/tray';
import { eyeFor, holeAt, seenAt, TIER_Z, TRAY } from '../src/view';
import { words } from '../src/words';
import { DT, newGame, on, play } from './helpers';
import { level, PLATE_CONTENT, SHIFT_CONTENT, SHIFTS } from './plates';

const TURN = Math.PI * 2;
const TOOTH = TURN / TEETH;
const [FOUR, , BELT, CHAINED] = SHIFTS;

/** Every set of pieces there is that goes on this level from its tray, whatever it does. */
function trains(at: Level): Piece[][] {
  const sizes = at.tray.kind === 'parts' ? [...at.tray.sizes] : [];
  const places = at.holes.flatMap((_, hole) => ([0, 1] as Tier[]).map((tier) => ({ hole, tier })));
  const out: Piece[][] = [];
  const chained = (placed: Piece[]) => {
    out.push(placed);
    if (!at.chains) return;
    for (const tier of [0, 1] as Tier[])
      for (let from = 0; from < at.holes.length; from++)
        for (let to = from + 1; to < at.holes.length; to++)
          if (!fits(at, placed, { tier, from, to })) out.push([...placed, { tier, from, to }]);
  };
  const grow = (k: number, placed: Piece[], left: Size[]) => {
    if (k === places.length) return chained(placed);
    grow(k + 1, placed, left);
    for (const size of new Set(left)) {
      const part = { ...places[k], size };
      if (fits(at, placed, part)) continue;
      const rest = [...left];
      rest.splice(rest.indexOf(size), 1);
      grow(k + 1, [...placed, part], rest);
    }
  };
  grow(0, [], sizes);
  return out;
}

const known = new Map<Level, Piece[][]>();
const every = (at: Level) => known.get(at) ?? known.set(at, trains(at)).get(at)!;

/** How the blue wheel goes: its speed, nought where it stands, and null where all is locked. */
function blue(at: Level, placed: readonly Piece[]): number | null {
  const turning = speeds(at, placed);
  if (turning === 'locked') return null;
  const goes = turning[at.dials[0].hole];
  return goes ? goes.n / goes.d : 0;
}
/** Whether this goes the way that is wanted of this half. */
const rightWay = (at: Level, placed: readonly Piece[]) => (blue(at, placed) ?? 0) * at.dials[0].want.n > 0;

/** The first train of a level that is as this says; a test that asks for one there is none of is wrong. */
function train(at: Level, is: (at: Level, placed: Piece[]) => boolean): Piece[] {
  const there = every(at).find((p) => is(at, p));
  if (!there) throw new Error(`no train of ${at.id} is as that`);
  return there;
}

/** The first of the four plates to have a train that is as this says, and the train. */
function first(is: (at: Level, placed: Piece[]) => boolean): [Level, Piece[]] {
  for (const at of SHIFTS) {
    const there = every(at).find((p) => is(at, p));
    if (there) return [at, there];
  }
  throw new Error('no train of any plate is as that');
}

const newShift = (at: Level = FOUR, content: Content = SHIFT_CONTENT) => {
  const all = newGame(null, content);
  all.game.open(at.id);
  all.told.length = 0;
  return all;
};
const answer = (game: Game) => game.answers[game.level.id]![0];
const put = (game: Game, pieces: readonly Piece[]) => {
  for (const p of pieces) expect(game.place(p)).toBe(null);
};
/**
 * The dog pushing a bar on the next frame, whatever he is at, which is the one way the spring's wheel changes over with
 * something in the hand: a tap puts that back first.
 */
function push(game: Game) {
  vi.spyOn(game.shuttle!, 'step').mockReturnValueOnce(true);
  game.step(DT);
}

/** The game played on a frame at a time, and the rules asked at every one. */
function watch(game: Game, frames: number) {
  for (let f = 0; f < frames; f++) {
    game.step(DT);
    if (f % 7 === 0) expect(checkInvariants(game)).toEqual([]);
  }
}

/** How far out of each other's teeth the wheels that mesh are, in teeth: the worst of them. */
function worst(motion: Motion, placed: readonly Piece[]): number {
  const at = motion.level;
  if (speeds(at, placed) === 'locked') return 0;
  const angle = (p: { hole: number; tier: Tier }) => (p.hole === 0 ? motion.spring : motion.angle(p.hole, p.tier));
  const wheels = allWheels(at, placed);
  let out = 0;
  for (const a of wheels)
    for (const b of wheels) {
      if (!meshes(at, a, b)) continue;
      const pitch = TURN / (TEETH * b.size),
        gap = follow(at, a, angle(a), b) - angle(b);
      out = Math.max(out, Math.abs(gap - Math.round(gap / pitch) * pitch) / pitch);
    }
  return out;
}

describe('what a level says of it', () => {
  const written = {
    id: 'turns',
    name: 'Turns',
    holes: [
      [0, 0],
      [3, 0],
      [3, 3],
    ],
    dials: [{ hole: 2, want: { n: -1, d: 1 }, back: { n: 2, d: 4 }, tier: 0, size: 1 }],
    middle: [1.5, 0],
    tray: { kind: 'parts', sizes: [2] },
  };
  const dial = written.dials[0];

  it('is the level with the wheel down, which has the same level with it up, and that has it', () => {
    const at = readLevel(written);
    expect(at.up).toBeUndefined();
    expect(at.dials[0].want).toEqual({ n: -1, d: 1 });
    expect(at.dials[0].back).toEqual({ n: 1, d: 2 });
    expect(at.over!.up).toBe(true);
    expect(at.over!.dials[0]).toEqual({ ...at.dials[0], want: { n: 1, d: 2 }, back: { n: -1, d: 1 } });
    expect(at.over!.over).toBe(at);
    expect(at.over!.holes).toBe(at.holes);
    expect([at.over!.id, at.over!.tray]).toEqual([at.id, at.tray]);
  });

  it('is nothing at all on a level that says nothing of a speed back', () => {
    const at = readLevel({ ...written, dials: [{ ...dial, back: undefined }] });
    expect('over' in at).toBe(false);
    expect('up' in at).toBe(false);
    expect('back' in at.dials[0]).toBe(false);
  });

  it('is refused by name where it cannot be', () => {
    const with_ = (more: object) => () => readLevel({ ...written, ...more });
    for (const back of [null, { n: 0, d: 1 }, { n: 1, d: 0 }, { n: 1.5, d: 1 }, 'half'])
      expect(with_({ dials: [{ ...dial, back }] })).toThrow(/turns: the speed back on hole 2 is not a fraction/);
    expect(with_({ dials: [{ ...dial, back: { n: -1, d: 2 } }] })).toThrow(/goes the same way as the one out/);
    expect(with_({ dials: [dial, { hole: 1, want: { n: 1, d: 1 }, tier: 0, size: 1 }] })).toThrow(
      /a speed back, and more than one dial/,
    );
    expect(with_({ steps: 1 })).toThrow(/a speed back, and a stepper/);
    expect(with_({ waits: true })).toThrow(/a speed back, and a spring that waits/);
  });
});

describe('what fits beside a wheel that changes over', () => {
  /** A plate that turns over, and the same one that does not. */
  const pair = (holes: [number, number][]) => {
    const written = {
      id: 'pair',
      name: 'Pair',
      holes,
      middle: [0, 0],
      tray: { kind: 'budget', par: 4, cap: 8 },
      chains: 1,
    };
    const dial = { hole: 1, want: { n: -1, d: 1 }, tier: 0, size: 1 };
    return [
      readLevel({ ...written, dials: [{ ...dial, back: { n: 1, d: 1 } }] }),
      readLevel({ ...written, dials: [dial] }),
    ] as const;
  };

  it('keeps its place clear on both tiers, and both halves say the same', () => {
    const [shifts, stays] = pair([
      [0, 0],
      [-3, 3],
      [2, 2],
      [2, 0],
    ]);
    // too near to the red wheel to stand beside it, and not so near that it would cover its axle
    const near = on(2, 1, 2);
    expect(fits(stays, [], near)).toBe(null);
    expect(fits(shifts, [], near)).toBe('hits a wheel');
    expect(fits(shifts.over!, [], near)).toBe('hits a wheel');
    // and in its teeth on either tier is as it should be
    for (const tier of [0, 1] as Tier[]) {
      expect(fits(shifts, [], on(3, tier, 1))).toBe(null);
      expect(fits(shifts.over!, [], on(3, tier, 1))).toBe(null);
    }
  });

  it('will not have a chain run past where it will be', () => {
    const [shifts, stays] = pair([
      [0, 0],
      [0, -3],
      [-3, 2],
      [3, 2],
    ]);
    const ends = [on(2, 1, 1), on(3, 1, 1)];
    const link: Chain = { tier: 1, from: 2, to: 3 };
    expect(fits(stays, ends, link)).toBe(null);
    expect(fits(shifts, ends, link)).toBe('in the way');
    expect(fits(shifts.over!, ends, link)).toBe('in the way');
  });

  it('will not have a chain round it', () => {
    for (const at of [CHAINED, CHAINED.over!, BELT, BELT.over!])
      for (const tier of [0, 1] as Tier[])
        for (let to = 1; to < at.holes.length; to++)
          expect(fits(at, [], { tier, from: 0, to })).toBe('the spring turns over');
  });

  it('says the same of every piece in both halves, on every plate and every train', () => {
    for (const at of SHIFTS) {
      const pieces = every(at).filter((_, i) => i % 97 === 0);
      for (const placed of pieces)
        for (const p of placed) {
          const others = placed.filter((q) => q !== p);
          expect(fits(at.over!, others, p)).toBe(fits(at, others, p));
        }
    }
  });

  it('has no dial’s wheel where it will be', () => {
    const [shifts] = pair([
      [0, 0],
      [2, 2],
    ]);
    const crowded = { ...shifts, dials: [{ ...shifts.dials[0], tier: 1 as Tier, size: 2 as Size }] };
    expect(stands({ ...crowded, over: undefined })).toBe(null);
    expect(stands(crowded)).toBe('hits a wheel');
  });
});

describe('how a plate goes each way', () => {
  it('has the one answer turn the blue wheel as each half wants it', () => {
    for (const at of SHIFTS) {
      const [one] = answers(at);
      for (const half of [at, at.over!]) {
        const { n, d } = half.dials[0].want;
        expect(blue(half, one), at.id).toBeCloseTo(n / d, 12);
      }
    }
  });

  it('is solved only where it is right both ways, and says so of either half', () => {
    for (const at of SHIFTS) {
      // right with the red wheel down, and not with it up
      const half = train(
        at,
        (_, p) => blue(at, p) === blue(at, answers(at)[0]) && blue(at.over!, p) !== blue(at.over!, answers(at)[0]),
      );
      expect(solved(at, half), at.id).toBe(false);
      expect(solved(at.over!, half), at.id).toBe(false);
      expect(solved(at, answers(at)[0])).toBe(true);
      expect(solved(at.over!, answers(at)[0])).toBe(true);
    }
  });

  it('has the light go out from the red wheel on both tiers, so that nothing that turns is never come to', () => {
    for (const at of SHIFTS) {
      const [one] = answers(at);
      const came = arrivals(at, one);
      for (const half of [at, at.over!]) {
        const turning = speeds(half, one);
        if (turning === 'locked') throw new Error('an answer is locked');
        turning.forEach((goes, hole) => {
          if (goes) expect(came[hole], `${at.id} ${hole}`).toBeLessThan(Infinity);
        });
      }
    }
  });

  it('has the light come to a wheel that only the red one on the upper tier turns, with nothing beyond it', () => {
    // the first plate with a hole more, two along from the spring, where nothing but the red wheel is near
    const at = readLevel({ ...FOUR, holes: [...FOUR.holes, [2, 0]] });
    const extra = on(FOUR.holes.length, 1, 1),
      [one] = answers(FOUR);
    expect(fits(at, one, extra)).toBe(null);
    expect(arrivals(at, [...one, extra])[extra.hole]).toBeLessThan(Infinity);
  });
});

describe('the solver', () => {
  it('finds exactly the one answer to each of the four', () => {
    expect(SHIFTS.map((at) => answers(at).length)).toEqual([1, 1, 1, 1]);
    for (const at of SHIFTS) expect(answers(at)[0].every((_, i, all) => fits(at, all.slice(0, i), all[i]) === null));
  });

  /** A set of pieces written so that two of the same pieces in another order are the same. */
  const key = (pieces: readonly Piece[]) =>
    pieces
      .map((p) => JSON.stringify(p))
      .sort()
      .join();
  /** Every train that solves with nothing in it that could be left out, found the slow way. */
  function all(at: Level): string[] {
    const found = every(at).filter((placed) => {
      if (!solved(at, placed)) return false;
      return placed.every((p) => {
        const rest = placed.filter(
          (q) =>
            q !== p && !(!('from' in p) && 'from' in q && q.tier === p.tier && (q.from === p.hole || q.to === p.hole)),
        );
        return !solved(at, rest);
      });
    });
    return [...new Set(found.map(key))].sort();
  }

  it('misses none that trying every train would find, on the four plates with a chain or a belt and other speeds', () => {
    let asked = 0,
      linked = 0;
    for (const at of SHIFTS)
      for (const crossed of [false, true]) {
        const open = readLevel({ ...at, over: undefined, chains: 1, crossed });
        // the pairs of speeds that some train gives, going one way with the wheel down and the other with it up
        const pairs = new Map<string, Level>();
        for (const placed of every(open)) {
          const down = speeds(open, placed),
            up = speeds(open.over!, placed);
          const out = down === 'locked' ? null : down[1],
            home = up === 'locked' ? null : up[1];
          if (!out || !home || out.n * home.n >= 0) continue;
          const pair = `${out.n}/${out.d} ${home.n}/${home.d}`;
          if (pairs.has(pair)) continue;
          pairs.set(
            pair,
            readLevel({ ...open, over: undefined, dials: [{ ...open.dials[0], want: out, back: home }] }),
          );
        }
        for (const asks of pairs.values()) {
          // what fits is nothing to do with the speeds, so the trains are those of the open plate
          known.set(asks, every(open));
          const slow = all(asks);
          known.delete(asks);
          const quick = answers(asks);
          expect(quick.map(key).sort(), JSON.stringify([at.id, asks.dials, crossed])).toEqual(slow);
          asked++;
          if (quick.some((one) => one.some((p) => 'from' in p))) linked++;
        }
      }
    expect(asked).toBeGreaterThan(10);
    expect(linked).toBeGreaterThan(3);
  }, 120_000);

  it('gives how every hole goes both ways, on a level that turns over and on no other', () => {
    let calls = 0;
    for (const at of SHIFTS)
      answers(at, undefined, (turning, _on, up) => {
        calls++;
        // never of a train that locks that way, which is no answer whatever is added to it
        expect(Array.isArray(up)).toBe(true);
        expect(up).toHaveLength(turning.length);
      });
    expect(calls).toBeGreaterThan(0);
    let others = 0;
    answers(level('first-turn'), undefined, (_turning, _on, up) => {
      others++;
      expect(up).toBe(undefined);
    });
    expect(others).toBeGreaterThan(0);
  });
});

describe('the hints', () => {
  it('count a wheel that turns only with the red one up as one that turns, and so give it first', () => {
    const [one] = answers(FOUR);
    // in the red wheel's teeth on the upper tier and in nothing's on the lower
    const upper = one.find((p) => !('from' in p) && !fits(FOUR, [], p) && meshes(FOUR.over!, SPRING_UP, p))!;
    expect(blue(FOUR, [upper])).toBe(0);
    // a wheel of the answer that nothing turns until more is on comes before the other in neither half
    const idle = one.find((p) => !('from' in p) && p !== upper && p.hole === 3)!;
    const listed = [idle, upper, ...one.filter((p) => p !== idle && p !== upper)];
    expect(steps(FOUR, [], [listed])[0]).toEqual({ do: 'add', part: upper });
  });

  it('solve each from a bare plate, and from wrong ones', () => {
    const random = seeded(5);
    for (const at of SHIFTS) {
      const bare = newShift(at).game;
      expect(followHints(bare)).toBe(null);
      expect(bare.solved).toBe(true);
      for (let i = 0; i < 25; i++) {
        const { game } = newShift(at);
        const some = every(at);
        put(game, some[Math.floor(random() * some.length)]);
        // the red wheel up, for half of them
        if (i % 2) game.swap();
        expect(followHints(game), at.id).toBe(null);
        expect(game.solved).toBe(true);
      }
    }
  });
});

describe('the change-over', () => {
  /** A motion with this plate, run for so long. */
  const running = (at: Level, placed: readonly Piece[], seconds: number) => {
    const motion = new Motion(at);
    motion.set(placed);
    motion.step(seconds);
    return motion;
  };
  /** Every angle but the red wheel's, and the dial's hand and frame. */
  const stood = (motion: Motion, placed: readonly Piece[]) => [
    ...allWheels(motion.level, placed)
      .filter((w) => w.hole !== SPRING.hole)
      .map((w) => motion.angle(w.hole, w.tier)),
    ...motion.dials.flatMap((d) => [d.hand, d.frame]),
  ];

  it('moves the red wheel out, turns it, and moves it in, with everything else standing', () => {
    const [one] = answers(FOUR),
      motion = running(FOUR, one, 2.3);
    const before = stood(motion, one),
      began = motion.spring;
    motion.turnOver(FOUR.over!);
    expect([motion.changing, motion.lift, motion.locked]).toEqual([true, 0, false]);
    expect(motion.reading(0)).toBe('right');
    expect(motion.turning(0)).toBe(0);
    let lift = 0,
      spring = began;
    const frames = Math.round(CHANGE / DT);
    for (let f = 1; f < frames; f++) {
      motion.step(DT);
      expect(motion.changing).toBe(true);
      stood(motion, one).forEach((angle, k) => expect(angle).toBeCloseTo(before[k], 9));
      expect(motion.lift).toBeGreaterThanOrEqual(lift);
      // it goes the way it always goes, and only in the middle of the change
      expect(motion.spring).toBeLessThanOrEqual(spring);
      if (f * DT <= CHANGE / 4 || (f - 1) * DT >= (CHANGE * 3) / 4)
        expect(Math.abs(motion.spring - spring)).toBeLessThan(1e-12);
      [lift, spring] = [motion.lift, motion.spring];
    }
    expect(lift).toBeGreaterThan(0.95);
    motion.step(DT);
    expect([motion.changing, motion.lift]).toEqual([false, 1]);
    expect(began - motion.spring).toBeGreaterThanOrEqual(0);
    expect(began - motion.spring).toBeLessThanOrEqual(TOOTH + 1e-9);
    expect(motion.turning(0)).toBeCloseTo(1 / 3, 9);
    motion.step(1);
    expect(stood(motion, one)).not.toEqual(before);
    expect(worst(motion, one)).toBeLessThan(0.01);
    motion.turnOver(FOUR);
    motion.step(DT);
    expect(motion.lift).toBeLessThanOrEqual(1);
    expect(motion.lift).toBeGreaterThan(0.9);
  });

  it('lands with its teeth in the next wheel’s, from any angle, at any frame, and after an hour', () => {
    const random = seeded(11);
    for (const at of SHIFTS) {
      const [one] = answers(at);
      for (let i = 0; i < 60; i++) {
        const motion = running(at, one, i === 0 ? 3600 : random() * 20);
        const dt = 1 / 240 + random() * (1 / 4 - 1 / 240);
        for (const half of [at.over!, at, at.over!]) {
          motion.turnOver(half);
          for (let f = 0; motion.changing && f < 200; f++) motion.step(dt);
          expect(motion.changing).toBe(false);
          expect(worst(motion, one), `${at.id} ${i} ${dt}`).toBeLessThan(0.01);
          motion.step(random());
          expect(worst(motion, one)).toBeLessThan(0.01);
        }
      }
    }
  });

  it('turns no wheel to meet the red one as it lands, having turned that one to meet it', () => {
    const random = seeded(13);
    for (const at of SHIFTS) {
      const [one] = answers(at);
      for (let i = 0; i < 20; i++) {
        const motion = running(at, one, random() * 20);
        const before = stood(motion, one);
        motion.turnOver(at.over!);
        // all of it in one, so that nothing has been run on past the landing
        motion.step(CHANGE);
        stood(motion, one).forEach((angle, k) => expect(angle).toBeCloseTo(before[k], 6));
      }
    }
  });

  it('turns on by a whole tooth where it will meet nothing', () => {
    const motion = running(FOUR, [], 1);
    const began = motion.spring;
    motion.turnOver(FOUR.over!);
    motion.step(CHANGE);
    expect(began - motion.spring).toBeCloseTo(TOOTH, 9);
  });

  it('works the landing out again where the plate changes under it, and starts nothing', () => {
    const [one] = answers(FOUR);
    const meets = one.find((p) => !('from' in p) && meshes(FOUR.over!, SPRING_UP, p))!;
    for (const early of [0.05, 0.3, 0.45]) {
      const motion = running(FOUR, [], 1.7);
      motion.turnOver(FOUR.over!);
      motion.step(early);
      motion.set([meets]);
      const at = motion.angle((meets as { hole: number }).hole, 1),
        spring = motion.spring;
      expect(motion.turning(0)).toBe(0);
      motion.step(CHANGE - early);
      expect(motion.changing).toBe(false);
      expect(motion.angle((meets as { hole: number }).hole, 1)).toBeCloseTo(at, 6);
      expect(spring - motion.spring).toBeGreaterThanOrEqual(-1e-9);
      expect(worst(motion, [meets])).toBeLessThan(0.01);
    }
    // too late for the red wheel to turn, so the other is turned to it
    const late = running(FOUR, [], 1.7);
    late.turnOver(FOUR.over!);
    late.step(0.6);
    const spring = late.spring;
    late.set(one);
    late.step(0.05);
    expect(late.spring).toBe(spring);
    late.step(0.05);
    expect(late.spring).toBe(spring);
    expect(worst(late, one)).toBeLessThan(0.01);
  });

  it('runs what is left of the frame it lands in', () => {
    const [one] = answers(FOUR),
      motion = running(FOUR, one, 1);
    motion.turnOver(FOUR.over!);
    motion.step(CHANGE);
    const landed = motion.dials[0].hand;
    const other = running(FOUR, one, 1);
    other.turnOver(FOUR.over!);
    other.step(CHANGE + 0.5);
    expect(other.dials[0].hand - landed).toBeCloseTo((-0.9 * 0.5) / 3, 9);
  });

  it('says nothing is locked until it is there', () => {
    const [at, jam] = first((l, p) => blue(l, p) !== null && blue(l.over!, p) === null);
    const motion = running(at, jam, 1);
    motion.turnOver(at.over!);
    expect([motion.locked, motion.reading(0), motion.shake]).toEqual([false, 'still', 0]);
    motion.step(CHANGE);
    expect([motion.locked, motion.reading(0)]).toEqual([true, 'locked']);
  });
});

describe('the game', () => {
  it('changes the red wheel over for a tap, and not where it cannot', () => {
    const { game, told } = newShift();
    expect([game.up, game.half]).toEqual([false, FOUR]);
    expect(game.swap()).toBe(true);
    expect([game.up, game.half, game.motion.changing]).toEqual([true, FOUR.over, true]);
    expect(told).toEqual(['turned true']);
    // on its way already
    expect(game.swap()).toBe(false);
    expect(game.up).toBe(true);
    watch(game, 60);
    expect(game.swap()).toBe(true);
    watch(game, 60);
    put(game, answer(game));
    expect(game.solved).toBe(true);
    const was = game.up;
    expect(game.swap()).toBe(false);
    expect(game.up).toBe(was);
    const plain = newGame(null, PLATE_CONTENT).game;
    expect([plain.swap(), plain.shuttle, plain.up, plain.half]).toEqual([false, null, false, plain.level]);
  });

  it('runs the dog out and home for ever on a solved plate, changing over at each end', () => {
    for (const at of SHIFTS) {
      const { game, told } = newShift(at);
      put(game, answer(game));
      let far = 0,
        home = 0;
      for (let f = 0; f < 60 * 120; f++) {
        game.step(DT);
        if (game.shuttle!.at === 1) far = 1;
        if (game.shuttle!.at === 0) home = 1;
        if (f % 50 === 0) expect(checkInvariants(game)).toEqual([]);
      }
      expect([far, home]).toEqual([1, 1]);
      const changes = told.filter((t) => t.startsWith('turned'));
      expect(changes.length, at.id).toBeGreaterThan(4);
      changes.forEach((t, i) => expect(t).toBe(`turned ${i % 2 === 0}`));
    }
  });

  /** Blue goes home with the red wheel up, and the plate is not right. */
  const homeward = () => train(FOUR, (_, p) => !solved(FOUR, p) && rightWay(FOUR.over!, p));
  /** Blue goes out with the red wheel down, and not home with it up. */
  const outward = () => train(FOUR, (_, p) => rightWay(FOUR, p) && !rightWay(FOUR.over!, p));

  it('leaves the red wheel up where it was tapped up with the dog at home, until the plate is right', () => {
    const { game, told } = newShift();
    put(game, homeward());
    game.swap();
    watch(game, 60 * 60);
    expect([game.up, game.shuttle!.at]).toEqual([true, 0]);
    expect(told.filter((t) => t.startsWith('turned'))).toHaveLength(1);
    game.restart();
    put(game, answer(game));
    told.length = 0;
    watch(game, 60 * 60);
    expect(told.filter((t) => t.startsWith('turned')).length).toBeGreaterThan(4);
  });

  it('leaves the red wheel down where it was tapped down at the far end, with no way home', () => {
    const { game, told } = newShift();
    put(game, outward());
    for (let f = 0; !game.up && f < 2000; f++) game.step(DT);
    expect([game.up, game.shuttle!.at]).toEqual([true, 1]);
    watch(game, 60);
    expect(game.swap()).toBe(true);
    told.length = 0;
    watch(game, 60 * 60);
    expect([game.up, game.shuttle!.at, told]).toEqual([false, 1, []]);
  });

  it('sets the dog going again with no tap, where the plate is solved while he is pressed on an end', () => {
    const { game } = newShift();
    put(game, outward());
    watch(game, 60 * 30);
    game.swap();
    watch(game, 60 * 30);
    expect([game.up, game.shuttle!.at, game.solved]).toEqual([false, 1, false]);
    game.restart();
    put(game, answer(game));
    for (let f = 0; !game.up && f < 60; f++) game.step(DT);
    expect(game.up).toBe(true);
  });

  it('keeps the red wheel and the dog where they are through whatever is done to the plate', () => {
    const { game } = newShift();
    put(game, outward());
    watch(game, 120);
    game.swap();
    watch(game, 60);
    const at = game.shuttle!.at;
    const [first] = game.placed as { hole: number; tier: Tier; size: Size }[];
    for (const act of [
      () => game.undo(),
      () => game.restart(),
      () => game.hint(),
      () => game.place(answer(game)[0]),
      () => game.takeOff(first.hole, first.tier),
      () => game.putBack(),
      () => game.lift(first.hole, first.tier),
    ]) {
      act();
      expect([game.up, game.shuttle!.at]).toEqual([true, at]);
      expect(checkInvariants(game)).toEqual([]);
    }
  });

  it('starts with the red wheel down and the dog at home on another level, and on a reload', () => {
    const { game, store } = newShift();
    put(game, outward());
    watch(game, 120);
    game.swap();
    expect(game.up).toBe(true);
    const saved = JSON.stringify(game.progress.save);
    // the one that is open already is not opened anew
    game.open(FOUR.id);
    expect(game.up).toBe(true);
    game.open(BELT.id);
    expect([game.up, game.motion.changing, game.shuttle!.at]).toEqual([false, false, 0]);
    game.open(FOUR.id);
    expect([game.up, game.shuttle!.at]).toEqual([false, 0]);
    const again = newGame(store.json, SHIFT_CONTENT).game;
    again.open(FOUR.id);
    expect([again.up, again.motion.changing, again.shuttle!.at]).toEqual([false, false, 0]);
    expect(Object.keys(JSON.parse(saved) as object).sort()).toEqual(Object.keys(game.progress.save).sort());
    expect(saved).not.toMatch(/"up"|"dog"/);
  });

  it('tells a lock that comes only with the red wheel up as it lands, and that it is freed the other way', () => {
    for (const up of [true, false]) {
      const [at, lock] = first((l, p) => blue(up ? l.over! : l, p) === null && blue(up ? l : l.over!, p) !== null);
      const { game, told } = newShift(at);
      put(game, lock);
      expect(game.locked).toBe(!up);
      told.length = 0;
      game.swap();
      expect(game.locked).toBe(false);
      expect(told).toEqual(['turned true']);
      watch(game, 60);
      expect(game.locked).toBe(up);
      expect(told.filter((t) => t === 'locked' || t === 'freed')).toEqual([up ? 'locked' : 'freed']);
    }
  });

  it('asks what is to be had of the wheels joined to the blue one of the half that is on', () => {
    const at = BELT;
    const differs = every(at).find((p) => {
      const game = newShift(at).game;
      for (const piece of p) game.place(piece);
      const down = JSON.stringify(game.wants.speeds);
      game.swap();
      return down !== JSON.stringify(game.wants.speeds);
    });
    expect(differs).toBeDefined();
  });

  /** Right with the red wheel down, or at least on its way, and wrong with it up: a dead end only there. */
  const half = () => first((l, p) => p.length > 1 && !deadEnd(l, p) && deadEnd(l.over!, p));

  it('asks about gold again as a change-over lands, and says so', () => {
    const [at, pieces] = half();
    const { game, told } = newShift(at);
    put(game, pieces);
    expect([game.gold.length, game.told]).toEqual([0, null]);
    told.length = 0;
    game.swap();
    watch(game, 30);
    expect(told).toEqual(['turned true']);
    watch(game, 30);
    expect(told.filter((t) => t.startsWith('ended'))).toHaveLength(1);
    // half a second after it lands, as after anything is put on
    watch(game, 30);
    expect(game.told).not.toBe(null);
    expect(words(game, null)).toMatch(/gold|None of these/);
    // and what was said of one half is not said of the other
    game.swap();
    expect(game.told).toBe(null);
  });

  it('asks about gold only once what is in the hand is let go or put back', () => {
    const [at, pieces] = first(
      (l, p) =>
        p.length > 1 &&
        !deadEnd(l, p) &&
        deadEnd(l.over!, p) &&
        l.tray.kind === 'parts' &&
        l.tray.sizes.length > p.length,
    );
    const sizes = at.tray.kind === 'parts' ? at.tray.sizes : [];
    for (const end of ['back', 'away'] as const) {
      const { game, told } = newShift(at);
      put(game, pieces);
      const left = sizes.find((s) => game.left(s) > 0)!;
      game.swap();
      expect(game.take(left)).toBe(null);
      told.length = 0;
      watch(game, 90);
      expect(told.filter((t) => t.startsWith('ended'))).toEqual([]);
      if (end === 'back') game.putBack();
      else game.drop(null);
      expect(told.filter((t) => t.startsWith('ended'))).toHaveLength(1);
    }
  });

  it('sets the plate afresh where what is in the hand was taken before a change-over, or during one', () => {
    for (const at of SHIFTS)
      for (const changes of [1, 2])
        for (const during of [false, true])
          for (const landed of [false, true]) {
            const { game } = newShift(at);
            put(game, answer(game));
            watch(game, 100);
            const [bottom] = game.placed as unknown as { hole: number; tier: Tier }[];
            if (during) push(game);
            expect(game.takeOff(bottom.hole, bottom.tier)).toBe(null);
            for (let i = 0; i < changes; i++) {
              watch(game, 50);
              push(game);
            }
            watch(game, landed ? 60 : 20);
            game.putBack();
            expect(checkInvariants(game), `${at.id} ${changes} ${during} ${landed}`).toEqual([]);
            watch(game, 120);
          }
  });

  it('says in the line how the blue wheel should go in the half that is on', () => {
    const { game } = newShift();
    expect(words(game, null)).toBe('Dial: the other way, the same speed');
    game.swap();
    play(game);
    expect(words(game, null)).toBe('Dial: the same way, a third as fast');
  });

  it('says that no chain, or belt, goes round the red wheel', () => {
    for (const [at, what] of [
      [CHAINED, 'chain'],
      [BELT, 'belt'],
    ] as const) {
      const { game } = newShift(at);
      expect(game.place({ tier: 0, from: 0, to: 1 })).toBe('the spring turns over');
      expect(words(game, null)).toBe(`No ${what} goes round the red wheel`);
    }
  });
});

describe('a tap on the red wheel', () => {
  const [width, height] = [390, 844];
  const handsOn = (game: Game) => {
    const hands = new Hands(game);
    const eye = eyeFor(width, height);
    hands.look(eye, width, height);
    const [u, v] = seenAt(eye, ...holeAt(game.level, 0), TIER_Z[game.up ? 1 : 0]);
    const at = [u * width, v * height] as const;
    const tap = () => {
      hands.down(1, at[0], at[1], true);
      hands.up(1, at[0], at[1]);
    };
    return { hands, eye, at, tap };
  };

  it('changes it over, whichever tier it is on', () => {
    const { game } = newShift();
    handsOn(game).tap();
    expect([game.up, game.motion.changing]).toEqual([true, true]);
    play(game, 60);
    const again = handsOn(game);
    again.tap();
    expect(game.up).toBe(false);
    expect(again.hands.said).toBe(null);
  });

  it('is refused with something ready in the tray, as before, and so is a drag from it', () => {
    const { game } = newShift();
    const { hands, at, tap } = handsOn(game);
    hands.armed = 1;
    tap();
    expect([game.up, hands.said]).toEqual([false, 'the spring']);
    hands.armed = null;
    hands.down(1, at[0], at[1], true);
    hands.move(1, at[0] + 60, at[1]);
    hands.up(1, at[0] + 60, at[1]);
    expect([game.up, hands.said, game.held]).toEqual([false, 'stays', null]);
  });

  it('says it stays where the plate is solved, and on a level where it never changes', () => {
    const { game } = newShift();
    put(game, answer(game));
    const one = handsOn(game);
    one.tap();
    expect([game.up, one.hands.said]).toEqual([false, 'stays']);
    const plain = newGame().game;
    const two = handsOn(plain);
    two.tap();
    expect(two.hands.said).toBe('stays');
  });

  it('keeps what is in the hand drawn where it will go, as the red wheel changes over under a still finger', () => {
    const { game } = newShift();
    // one of the answer's that is in the red wheel's teeth on one tier or the other, so that it matters where that is
    const part = answer(game).find(
      (p) => !('from' in p) && (meshes(FOUR, SPRING, p) || meshes(FOUR, SPRING_UP, p)),
    ) as { hole: number; tier: Tier; size: Size };
    put(
      game,
      answer(game).filter((p) => p !== part && !('hole' in p && p.hole === part.hole)),
    );
    const { hands, eye } = handsOn(game);
    const [u, v] = seenAt(eye, ...holeAt(game.level, part.hole));
    // taken from the tray and held over the hole
    const from = planTray(game.level).cells.find((c) => c.size === part.size)!;
    const [a, b] = seenAt(eye, from.x, TRAY.y);
    hands.down(1, a * width, b * height, false);
    hands.move(1, u * width, v * height);
    const shown = () => ({ going: hands.going, links: [...hands.links] });
    const before = shown();
    push(game);
    hands.step(DT);
    const { going, links } = shown();
    expect(going).not.toBe(null);
    expect([going, links]).not.toEqual([before.going, before.links]);
    expect(links).toEqual(game.links({ hole: part.hole, tier: going!, size: part.size }));
    hands.up(1, u * width, v * height);
    expect(game.placed.some((p) => !('from' in p) && p.hole === part.hole && p.tier === going)).toBe(true);
  });
});

describe('the gate', () => {
  it('passes each of the four', () => {
    expect(homeAgain(SHIFTS)).toEqual([]);
    expect(homeAgain([level('first-turn')])).toEqual([]);
  });

  it('refuses one where a train goes the right way both times and is not an answer', () => {
    const slow = readLevel({
      ...FOUR,
      dials: [{ ...FOUR.dials[0], back: { n: 1, d: 4 } }],
    });
    const said = homeAgain([slow]);
    expect(said.join('\n')).toMatch(/shift-four: a train turns the blue wheel the right way both times/);
    expect(said).toContain('shift-four: 0 answers, and 1 is to');
  });

  it('asks of both halves whether a dial turns with nothing put on', () => {
    const turns = readLevel({
      id: 'turns',
      name: 'Turns',
      holes: [
        [0, 0],
        [2, 0],
      ],
      dials: [{ hole: 1, want: { n: -1, d: 1 }, back: { n: 1, d: 1 }, tier: 1, size: 1 }],
      middle: [1, 0],
      tray: { kind: 'parts', sizes: [1] },
    });
    expect(faults([turns], [{ answers: [], random: 0 }])).toContain('turns: a dial turns with nothing put on');
  });
});

describe('the rules that must always hold, of this', () => {
  it('reports a dog that has got out', () => {
    const { game } = newShift();
    game.shuttle!.at = 1.5;
    expect(checkInvariants(game).join()).toMatch(/the dog is 1.5 of the way out/);
  });
});
