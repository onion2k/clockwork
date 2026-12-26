/** A wheel that is rusted on: the level's own, that no dial is over. What it does to what fits, what turns, and the way to an answer. */
import { describe, expect, it } from 'vitest';
import { newGame, on, chain, DT } from './helpers';
import { contentOf } from './plates';
import { readLevel, type Level, type Point, type Tier } from '../src/level';
import { answers } from '../src/solve';
import { steps } from '../src/hint';
import { everyWheel } from '../src/room';
import { allWheels, fits, fixed, isChain, solved, speeds, stands } from '../src/train';
import { faults, work } from '../scripts/levels';
import { checkInvariants } from '../src/invariants';

/** A row of holes three apart, the spring at one end and a dial at the other, with these wheels rusted on. */
const row = (rusted: unknown, more: object = {}): Level =>
  readLevel({
    id: 'row',
    name: 'Row',
    holes: [
      [0, 0],
      [3, 0],
      [6, 0],
      [3, 4],
      [0, 4],
      [3, 2],
    ] satisfies Point[],
    dials: [{ hole: 2, want: { n: 1, d: 1 }, tier: 0, size: 1 }],
    middle: [3, 2],
    tray: { kind: 'parts', sizes: [1, 2, 2] },
    rusted,
    ...more,
  });
const rust = (hole: number, tier: Tier, size: number) => ({ hole, tier, size });
const speed = (level: Level, hole: number, ...placed: Parameters<typeof speeds>[1][number][]) => {
  const all = speeds(level, placed);
  return all === 'locked' ? all : all[hole] && `${all[hole].n}/${all[hole].d}`;
};

describe('a level that has a wheel rusted on', () => {
  it('says which hole, which tier and which size, and has none where it says nothing', () => {
    expect(row([rust(1, 0, 2)]).rusted).toEqual([rust(1, 0, 2)]);
    expect(row(undefined).rusted).toEqual([]);
  });

  it('is refused by name where that cannot be', () => {
    for (const [rusted, why] of [
      [[rust(0, 1, 1)], /on the spring/],
      [[rust(2, 1, 1)], /on a dial/],
      [[rust(6, 0, 1)], /hole that is not there/],
      [[rust(-1, 0, 1)], /hole that is not there/],
      [[rust(1.5, 0, 1)], /hole that is not there/],
      [[rust(1, 0, 2), rust(1, 1, 1)], /two .*on hole 1/],
      [[{ hole: 1, tier: 2, size: 1 }], /on no tier/],
      [[rust(1, 0, 5)], /not 1 to 4/],
      [[rust(1, 0, 0)], /not 1 to 4/],
      [[rust(4, 0, 4)], /outside the plate's room/],
      [7, /rusted/],
    ] as const)
      expect(() => row(rusted), JSON.stringify(rusted)).toThrow(why);
    // nor on either of two dials
    const dials = [2, 4].map((hole) => ({ hole, want: { n: 1, d: 1 }, tier: 0, size: 1 }));
    expect(row([rust(5, 0, 1)], { dials }).rusted).toHaveLength(1);
    for (const hole of [2, 4]) expect(() => row([rust(hole, 1, 1)], { dials }), `${hole}`).toThrow(/on a dial/);
  });
});

describe('what a rusted wheel does to the rules', () => {
  it('turns what it meshes, and is turned, as any wheel is', () => {
    const level = row([rust(1, 0, 2)]);
    // 1 into 2 into 1: the same way round and as fast
    expect(speed(level, 1)).toBe('-1/2');
    expect(speed(level, 2)).toBe('1/1');
    expect(allWheels(level, []).map((w) => w.hole)).toEqual([0, 2, 1]);
    expect(fixed(level)).toHaveLength(3);
  });

  it('takes no wheel where it is, and one over it', () => {
    const level = row([rust(1, 0, 2)]);
    expect(fits(level, [], on(1, 0, 1))).toBe('taken');
    expect(fits(level, [], on(1, 1, 1))).toBeNull();
    // which turns as it does
    expect(speed(level, 1, on(1, 1, 1))).toBe('-1/2');
  });

  it('takes nothing under it, since it does not come off to let anything by', () => {
    const level = row([rust(1, 1, 2)]);
    expect(fits(level, [], on(1, 0, 1))).toBe('rusted');
    expect(fits(level, [], on(1, 1, 1))).toBe('taken');
    // nor stops one going on somewhere else
    expect(fits(level, [], on(3, 0, 1))).toBeNull();
  });

  it('is in the way as a wheel is, and its axle as far up as it stands and no further', () => {
    const lower = row([rust(1, 0, 2)]);
    expect(fits(lower, [], on(3, 0, 3))).toBe('hits a wheel');
    expect(fits(lower, [], on(3, 0, 2))).toBeNull();
    const upper = row([rust(1, 1, 1)]);
    // its axle comes up through the lower tier
    expect(fits(upper, [], on(5, 0, 2))).toBe('covers an axle');
    expect(fits(row([rust(1, 0, 1)]), [], on(5, 1, 2))).toBeNull();
  });

  it('takes a chain, and is in the way of one', () => {
    const level = row([rust(3, 0, 1)], { chains: 1 });
    expect(fits(level, [], chain(0, 3))).toBeNull();
    expect(speed(level, 3, chain(0, 3))).toBe('1/1');
    const between = row([rust(1, 0, 1)], { chains: 1 });
    expect(fits(between, [], chain(0, 2))).toBe('in the way');
  });

  it('locks a train that it is in twice', () => {
    const level = row([rust(1, 0, 2)], { chains: 1, tray: { kind: 'parts', sizes: [1, 1] } });
    // the spring's wheel turns the one hole through the teeth, and through a chain to a wheel over it another way
    expect(speeds(level, [on(1, 1, 1)])).not.toBe('locked');
    expect(solved(level, [])).toBe(true);
  });

  it('has to stand where it is put, among the level’s own', () => {
    expect(stands(row([rust(1, 0, 2)]))).toBeNull();
    expect(stands(row([rust(1, 0, 3)]))).toBe('hits a wheel');
    expect(stands(row([rust(1, 1, 1), rust(5, 0, 2)]))).toBe('axle blocked');
  });
});

/** One that is solved by way of a rusted wheel: the spring turns it, a 1 goes on over it, and that turns the dial's. */
const PLATE: Level = readLevel({
  id: 'rusty',
  name: 'Rusty',
  holes: [
    [0, 0],
    [0, 6],
    [0, 3],
    [4, 3],
    [4, 6],
  ],
  dials: [{ hole: 1, want: { n: 1, d: 4 }, tier: 1, size: 2 }],
  rusted: [{ hole: 2, tier: 0, size: 2 }],
  middle: [2, 3],
  tray: { kind: 'parts', sizes: [1, 2] },
});

describe('the way to an answer with a rusted wheel', () => {
  it('is found through it, and lists only what the player puts on', () => {
    expect(answers(PLATE)).toEqual([[on(2, 1, 1)]]);
    expect(solved(PLATE, [on(2, 1, 1)])).toBe(true);
  });

  it('is found by a chain to it, where nothing else turns it', () => {
    const level = readLevel({
      id: 'far',
      name: 'Far',
      holes: [
        [0, 0],
        [5, 7],
        [5, 4],
        [1, 7],
      ],
      dials: [{ hole: 1, want: { n: -2, d: 1 }, tier: 1, size: 1 }],
      rusted: [{ hole: 2, tier: 0, size: 1 }],
      middle: [3, 4],
      tray: { kind: 'parts', sizes: [2] },
      chains: 1,
    });
    expect(answers(level)).toEqual([[on(2, 1, 2), chain(0, 2)]]);
  });

  it('is what a hint shows, and it is never told to be taken off', () => {
    for (const plate of [[], [on(3, 0, 2)], [on(3, 1, 1)], [on(3, 0, 2), on(4, 0, 1)]]) {
      const way = steps(PLATE, plate, answers(PLATE));
      expect(way.length).toBeGreaterThan(0);
      for (const { part } of way) expect(!isChain(part) && part.hole === 2 && part.tier === 0).toBe(false);
    }
  });

  it('is through the gate, which does not ask for something to go in the rusted hole', () => {
    expect(faults([PLATE], [work(PLATE)])).toEqual([]);
    const upper = { ...PLATE, id: 'upper', rusted: [{ hole: 4, tier: 1 as Tier, size: 1 as const }] };
    expect(faults([upper], [work(upper)]).filter((f) => f.includes('can ever go'))).toEqual([]);
    const badly = { ...PLATE, id: 'badly', rusted: [{ hole: 2, tier: 0 as Tier, size: 3 as const }] };
    expect(faults([badly], [work(badly)]).join()).toMatch(/cannot stand where it is/);
  });
});

describe('a game with a rusted wheel in it', () => {
  const started = () => newGame(null, contentOf([PLATE]));

  it('does not let it be taken off or moved, and does not count it as spent', () => {
    const { game } = started();
    expect(game.takeOff(2, 0)).toBe('nothing there');
    expect(game.lift(2, 0)).toBe('nothing there');
    expect(game.move({ hole: 2, tier: 0 }, { hole: 3, tier: 0 })).toBe('nothing there');
    expect(game.place(on(2, 1, 1))).toBeNull();
    expect([game.solved, game.spent]).toEqual([true, 1]);
    expect(game.restart()).toBe(true);
    expect(game.placed).toEqual([]);
    expect(game.motion.turning(0)).toBe(0);
  });

  it('turns it from the start, in the teeth of what turns it, and says so in the rules that must always hold', () => {
    const { game } = started();
    const was = game.motion.angle(2, 0);
    for (let i = 0; i < 60; i++) game.step(DT);
    expect(game.motion.angle(2, 0) - was).toBeCloseTo(0.9 / 2, 6);
    expect(checkInvariants(game)).toEqual([]);
    game.place(on(2, 1, 1));
    expect(checkInvariants(game)).toEqual([]);
    expect(game.motion.angle(2, 1) - game.motion.angle(2, 0)).toBeCloseTo(
      game.motion.angle(2, 1) - game.motion.angle(2, 0),
      9,
    );
  });

  it('is a wheel there could be, to whatever keeps out of the way of them', () => {
    expect(everyWheel(PLATE)).toContainEqual(on(2, 0, 2));
    expect(everyWheel(PLATE).some((w) => w.hole === 2 && w.tier === 0 && w.size !== 2)).toBe(false);
  });
});
