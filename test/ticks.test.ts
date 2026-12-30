/** A wheel that ticks: what it is, what fits, what turns and how it beats, and the way to an answer with one. */
import { describe, expect, it } from 'vitest';
import { deadEnd } from '../src/gold';
import { room, steps, type Step } from '../src/hint';
import { fraction, readLevel, type Level, type Point, type Size } from '../src/level';
import { asSaved, fromSaved, memoryStore, Progress } from '../src/progress';
import { seeded } from '../src/random';
import { answers } from '../src/solve';
import {
  chainsOf,
  dialRight,
  fits,
  isChain,
  same,
  solved,
  speeds,
  wanted,
  wheelsOf,
  without,
  type Part,
  type Piece,
  type Tier,
} from '../src/train';
import { chain, on } from './helpers';

const stepper = (hole: number): Part => ({ hole, tier: 1, size: 2, ticks: true });

/**
 * The spring at the foot, a hole three above it where a 2 is turned by it, one three above that, one out to the side,
 * one far off, and one two above the third.
 */
const HOLES: Point[] = [
  [0, 0],
  [0, 3],
  [0, 6],
  [3, 3],
  [3, 8],
  [0, 8],
];

const dial = (hole: number, n: number, d: number, beat?: [number, number], tier: Tier = 1, size: Size = 1) => ({
  hole,
  want: { n, d },
  tier,
  size,
  ...(beat && { beat: { n: beat[0], d: beat[1] } }),
});

const plate = (more: object = {}): Level =>
  readLevel({
    id: 'ticks',
    name: 'Ticks',
    holes: HOLES,
    dials: [dial(2, 1, 2, [1, 1])],
    middle: [1.5, 4],
    tray: { kind: 'parts', sizes: [2] },
    steps: 1,
    ...more,
  });

/** The dial is in the stepper's teeth: a 2 and the stepper on it, and nothing more. */
const DIRECT = plate();
/** The dial is far off, so a wheel of the player's is in the stepper's teeth, and a chain goes on from that. */
const far = (more: object = {}) =>
  plate({ dials: [dial(4, 1, 2, [1, 1])], tray: { kind: 'parts', sizes: [2, 1, 1, 1] }, chains: 1, ...more });
const FAR = far();

/** A 2 in the teeth, further off, with room under it for the wheel that a chain goes on from. */
const STACKED = plate({
  holes: [
    [0, 0],
    [0, 3],
    [0, 7],
    [3, 3],
    [3, 8],
  ],
  dials: [dial(4, 1, 4, [1, 1], 0)],
  tray: { kind: 'parts', sizes: [2, 2, 1] },
  chains: 1,
});

const UNDER = on(1, 0, 2);
const STEPPER = stepper(1);
const BEAT = { n: 1, d: 1 };
const HALF = { ...fraction(1, 2), beat: BEAT };

const read = (level: Level, placed: readonly Piece[]) => {
  const all = speeds(level, placed);
  if (all === 'locked') throw new Error('locked');
  return all;
};

describe('a level with a stepper', () => {
  it('says how many it has, and none where it says nothing', () => {
    expect(DIRECT.steps).toBe(1);
    expect(plate({ steps: undefined, dials: [dial(2, 1, 2)] }).steps).toBe(0);
    for (const steps of [2, -1, '1', true, null])
      expect(() => plate({ steps }), `${String(steps)}`).toThrow(/steppers/);
  });

  it('says how many jumps a dial wants, and none where it says nothing', () => {
    expect(DIRECT.dials[0].beat).toEqual(BEAT);
    // one that goes steadily reads as it did before there were any, which is what keeps a level's id
    expect(plate({ dials: [dial(2, 1, 2)] }).dials[0]).not.toHaveProperty('beat');
    expect(plate({ dials: [{ ...dial(2, 1, 2), beat: null }] }).dials[0]).not.toHaveProperty('beat');
    expect(plate({ dials: [dial(2, 1, 2, [6, 2])] }).dials[0].beat).toEqual({ n: 3, d: 1 });
  });

  it('refuses a beat that cannot be, by name', () => {
    expect(() => plate({ steps: 0 })).toThrow(/beat.*no stepper/);
    for (const beat of [
      [1, 2],
      [0, 1],
      [-1, 1],
      [1, 0],
      [1.5, 1],
      [2, 1.5],
    ] as [number, number][])
      expect(() => plate({ dials: [dial(2, 1, 2, beat)] }), `${beat.join('/')}`).toThrow(/beat/);
    expect(() => plate({ dials: [{ ...dial(2, 1, 2), beat: 2 }] })).toThrow(/beat/);
  });

  it('refuses a stepper on a level with a rig, by name, and takes a rig where there is none', () => {
    const rig = { kind: 'slate', scale: 1 };
    expect(() => plate({ rig })).toThrow(/^level ticks: it has a stepper, and a rig that has to go steadily$/);
    expect(() => plate({ rig, dials: [dial(2, 1, 2)] })).toThrow(/it has a stepper, and a rig/);
    // one with none is read as far as the rig itself
    for (const steps of [0, undefined])
      expect(() => plate({ rig, steps, dials: [dial(2, 1, 2)] })).not.toThrow(/stepper/);
  });
});

describe('what fits', () => {
  it('is a stepper on a wheel, and only on one, which may be rusted on', () => {
    expect(fits(DIRECT, [UNDER], STEPPER)).toBe(null);
    expect(fits(DIRECT, [on(1, 0, 1)], STEPPER)).toBe(null);
    expect(fits(DIRECT, [], STEPPER)).toBe('nothing under');
    expect(fits(plate({ rusted: [{ hole: 1, tier: 0, size: 2 }] }), [], STEPPER)).toBe(null);
  });

  it('is never on the lower tier, and never of another size', () => {
    expect(fits(DIRECT, [], { ...STEPPER, tier: 0 })).toBe('stepper low');
    expect(fits(DIRECT, [UNDER], { ...STEPPER, size: 1 })).toBe('no such wheel');
  });

  it('is refused what a plain 2 up there would be refused', () => {
    expect(fits(DIRECT, [], stepper(9))).toBe('no hole');
    expect(fits(DIRECT, [], stepper(0))).toBe('the spring');
    expect(fits(DIRECT, [], stepper(2))).toBe('the dial');
    expect(fits(DIRECT, [UNDER, on(1, 1, 1)], STEPPER)).toBe('taken');
    expect(fits(DIRECT, [UNDER, on(3, 1, 2)], STEPPER)).toBe('hits a wheel');
    // said before there is nothing under it, so that what is in the way of one is known without its wheel
    expect(fits(DIRECT, [on(3, 1, 2)], STEPPER)).toBe('hits a wheel');
    expect(fits(DIRECT, [UNDER, STEPPER], on(1, 1, 1))).toBe('taken');
  });

  it('takes no chain or belt round it', () => {
    for (const level of [FAR, far({ crossed: true })])
      expect(fits(level, [UNDER, STEPPER], chain(1, 4, 1))).toBe('no chain on a stepper');
    // the wheel under it takes one as any does
    expect(fits(far(), [on(1, 0, 1), stepper(1), on(3, 0, 1)], chain(1, 3, 0))).toBe(null);
  });

  it('has one wheel in its teeth and no more, whichever goes on last', () => {
    const one = on(2, 1, 1),
      two = on(3, 1, 1);
    expect(fits(FAR, [UNDER, STEPPER], one)).toBe(null);
    expect(fits(FAR, [UNDER, STEPPER, one], two)).toBe('stepper full');
    expect(fits(FAR, [UNDER, STEPPER, two], one)).toBe('stepper full');
    expect(fits(FAR, [UNDER, one, two], STEPPER)).toBe('stepper full');
    expect(fits(FAR, [UNDER, one], STEPPER)).toBe(null);
    // the dial's wheel is one of them, as any wheel is
    expect(fits(DIRECT, [UNDER, STEPPER], two)).toBe('stepper full');
  });

  it('is not a plain wheel of the same size in the same place', () => {
    expect(same(STEPPER, on(1, 1, 2))).toBe(false);
    expect(same(on(1, 1, 2), STEPPER)).toBe(false);
    expect(same(STEPPER, stepper(1))).toBe(true);
    expect(on(1, 1, 2)).toEqual({ hole: 1, tier: 1, size: 2 });
  });

  it('comes off with the wheel under it, and with that wheel’s chain', () => {
    const under = on(1, 0, 1),
      other = on(3, 0, 1),
      link = chain(1, 3, 0),
      top = stepper(1);
    expect(without([under, top], under)).toEqual([]);
    expect(without([under, other, top, link], under)).toEqual([other]);
    expect(without([under, other, top, link], top)).toEqual([under, other, link]);
    expect(without([under, other, top], other)).toEqual([under, top]);
  });
});

describe('how fast, and how it beats', () => {
  it('goes half as far as a whole wheel would take it, the other way, in two jumps to each turn of the stepper', () => {
    const turning = read(DIRECT, [UNDER, STEPPER]);
    expect(turning[1]).toEqual(fraction(-1, 2));
    expect(turning[1]).not.toHaveProperty('beat');
    expect(turning[2]).toEqual(HALF);
  });

  it('keeps the beat through teeth, a chain, a belt and an axle', () => {
    const on2 = [UNDER, STEPPER, on(2, 1, 1)];
    expect(read(FAR, [...on2, on(5, 1, 1)])[5]).toEqual({ ...fraction(-1, 2), beat: BEAT });
    expect(read(FAR, [...on2, chain(2, 4, 1)])[4]).toEqual(HALF);
    expect(read(far({ crossed: true }), [...on2, chain(2, 4, 1)])[4]).toEqual({ ...fraction(-1, 2), beat: BEAT });
    // down the shaft, and on by a chain from the wheel there, which is twice the size of the one it goes to
    expect(read(FAR, [...on2, on(2, 0, 2), on(4, 0, 1), chain(2, 4, 0)])[4]).toEqual({ ...fraction(1, 1), beat: BEAT });
  });

  it('is not turned by a wheel in its teeth', () => {
    const turning = read(FAR, [on(1, 0, 1), STEPPER, on(2, 0, 1), on(2, 1, 1), chain(0, 2, 0)]);
    expect(turning[2]).toEqual(fraction(1, 1));
    expect(turning[1]).toBe(null);
  });

  it('locks nothing while its shaft stands and something else turns the wheel in its teeth', () => {
    const placed = [on(3, 0, 1), on(1, 0, 1), chain(0, 1), on(1, 1, 1), stepper(3)];
    placed.forEach((piece, i) => expect(fits(FAR, placed.slice(0, i), piece), JSON.stringify(piece)).toBe(null));
    expect(speeds(FAR, placed)).not.toBe('locked');
    expect(read(FAR, placed)[1]).toEqual(fraction(1, 1));
    expect(read(FAR, placed)[3]).toBe(null);
  });

  it('locks against anything steady, at another speed or at the same', () => {
    expect(speeds(FAR, [UNDER, STEPPER, on(2, 0, 1), on(2, 1, 1), chain(0, 2, 0)])).toBe('locked');
    // half as fast as the spring, which is what the stepper gives it, but steady
    expect(speeds(FAR, [UNDER, STEPPER, on(2, 0, 2), on(2, 1, 1), chain(0, 2, 0)])).toBe('locked');
  });

  it('locks a stepper on a shaft that ticks', () => {
    const second = [UNDER, STEPPER, on(2, 1, 1), stepper(2)];
    expect(speeds(FAR, second)).toBe('locked');
  });

  it('solves a dial only at its speed and its beat together', () => {
    const placed = [UNDER, STEPPER];
    expect(solved(DIRECT, placed)).toBe(true);
    for (const wrong of [dial(2, 1, 2, [2, 1]), dial(2, 1, 2), dial(2, -1, 2, [1, 1]), dial(2, 1, 4, [1, 1])])
      expect(solved(plate({ dials: [wrong] }), placed), JSON.stringify(wrong)).toBe(false);
    expect(dialRight(DIRECT.dials[0], null)).toBe(false);
  });
});

describe('what is asked of a wheel', () => {
  /** A 1 under the stepper, which the spring does not reach. */
  const idle = [on(1, 0, 1), STEPPER];

  it('is of the shaft under a stepper a steady speed, twice what a whole wheel would need', () => {
    const { speeds: asked, never } = wanted(DIRECT, idle);
    expect(never).toBe(false);
    expect(asked[1]).toEqual(fraction(-1, 2));
    expect(asked[1]).not.toHaveProperty('beat');
    expect(asked[2]).toEqual(HALF);
  });

  it('is as much more of the shaft as the wheel in its teeth is larger', () => {
    const large = plate({
      holes: [
        [0, 0],
        [0, 3],
        [0, 7],
      ],
      dials: [dial(2, 1, 4, [1, 1], 1, 2)],
    });
    expect(speeds(large, [UNDER, STEPPER])).toMatchObject([fraction(1, 1), fraction(-1, 2), fraction(1, 4)]);
    expect(wanted(large, idle).speeds[1]).toEqual(fraction(-1, 2));
  });

  it('is never to be had where the beat asked is not the one it would have', () => {
    expect(wanted(plate({ dials: [dial(2, 1, 2, [2, 1])] }), idle).never).toBe(true);
  });

  /**
   * A dial to go steadily, meshing a 1 in the hole above the spring, and out to the side the hole for a stepper that the
   * 1 would be in the teeth of.
   */
  const aside = plate({
    holes: [
      [0, 0],
      [0, 3],
      [0, 5],
      [3, 3],
    ],
    dials: [dial(2, -1, 1)],
    middle: [1.5, 3],
    tray: { kind: 'parts', sizes: [2, 1, 1, 1] },
    chains: 1,
  });

  it('is not never of a steady wheel in the teeth of a still stepper, which is passed by', () => {
    const placed = [on(3, 0, 1), stepper(3), on(1, 0, 1), on(1, 1, 1)];
    placed.forEach((piece, i) => expect(fits(aside, placed.slice(0, i), piece), JSON.stringify(piece)).toBe(null));
    const asks = wanted(aside, placed);
    expect(asks.never).toBe(false);
    expect(asks.speeds[1]).toEqual(fraction(1, 1));
    expect(asks.speeds[3]).toBe(null);
    // the chain that would do it is still in the tray, and would go on
    expect(deadEnd(aside, placed)).toBe(false);
    expect(fits(aside, placed, chain(0, 1))).toBe(null);
    expect(solved(aside, [...placed, chain(0, 1)])).toBe(true);
  });

  it('is never where the same walk comes to the stepper’s shaft another way and would turn it', () => {
    // the wheel under the stepper is a 2 now, and meshes the lower wheel of the shaft that the dial asks to turn
    const placed = [on(3, 0, 2), stepper(3), on(1, 0, 1), on(1, 1, 1)];
    placed.forEach((piece, i) => expect(fits(aside, placed.slice(0, i), piece), JSON.stringify(piece)).toBe(null));
    expect(wanted(aside, placed).never).toBe(true);
  });

  it('goes on from the shaft to what is in the teeth by the rule forward', () => {
    // the dial is on the shaft's side of things: a 2 on the tier below, turned by the wheel under the stepper
    const level = plate({ dials: [dial(3, 1, 4, undefined, 0, 2)], tray: { kind: 'parts', sizes: [1, 1] } });
    const { speeds: asked, never } = wanted(level, [on(1, 0, 1), STEPPER, on(2, 1, 1)]);
    expect(never).toBe(false);
    expect(asked[1]).toEqual(fraction(-1, 2));
    expect(asked[2]).toEqual(HALF);
  });

  it('cannot be had of a shaft with a stepper on it that would have to tick', () => {
    // the dial is over the far hole, and a 1 under the second stepper's place carries what is asked to it
    const level = far({ dials: [dial(5, -1, 2, [1, 1], 0)] });
    expect(wanted(level, [on(2, 0, 1)]).never).toBe(false);
    expect(wanted(level, [on(2, 0, 1), stepper(2)]).never).toBe(true);
  });

  it('is asked nothing of what the spring turns, right or wrong', () => {
    for (const wrong of [dial(2, 1, 2, [2, 1]), dial(2, 1, 2)]) {
      const asks = wanted(plate({ dials: [wrong] }), [UNDER, STEPPER]);
      expect(asks.never).toBe(false);
      expect(asks.speeds.every((s) => s === null)).toBe(true);
    }
  });

  it('is asked nothing where the spring turns it all from further off, though no beat would do', () => {
    // the spring turns a 2, that turns the wheel under the stepper, and the dial is in the stepper's teeth
    for (const wrong of [dial(2, 1, 2, [1, 1]), dial(2, 1, 2)]) {
      const level = plate({
        holes: [
          [0, 0],
          [4, 3],
          [4, 6],
          [0, 3],
        ],
        middle: [2, 4],
        dials: [{ ...wrong, want: { n: 1, d: 3 } }],
        tray: { kind: 'parts', sizes: [2, 2] },
      });
      const placed = [on(3, 0, 2), on(1, 0, 2), stepper(1)];
      expect(speeds(level, placed)).not.toBe('locked');
      expect(wanted(level, placed).never).toBe(false);
    }
  });

  it('is what two dials agree on in speed and beat', () => {
    const two = (beat?: [number, number]) => far({ dials: [dial(4, 1, 2, [1, 1]), dial(5, -1, 2, beat)], chains: 1 });
    const placed = [on(2, 1, 1), chain(2, 4, 1)];
    expect(wanted(two([1, 1]), placed).never).toBe(false);
    expect(wanted(two(), placed).never).toBe(true);
  });
});

/** A second hole where a 2 would do to carry a stepper, in the teeth of the right one. */
const two = (sizes: Size[]) =>
  plate({
    holes: [
      [0, 0],
      [0, 3],
      [0, 6],
      // clear of the right one's teeth
      [4, 5],
    ],
    middle: [2, 4],
    tray: { kind: 'parts', sizes },
  });

describe('a dead end', () => {
  it('is a dial at its speed with the wrong beat', () => {
    const level = plate({ dials: [dial(2, 1, 2, [2, 1])], tray: { kind: 'parts', sizes: [2, 1] } });
    expect(deadEnd(level, [UNDER, STEPPER])).toBe(true);
  });

  it('is not come to while the stepper would still go on', () => {
    expect(deadEnd(DIRECT, [UNDER])).toBe(false);
    expect(deadEnd(plate({ steps: 0, dials: [dial(2, 1, 2)] }), [UNDER])).toBe(true);
  });

  it('is come to with the stepper left, where there is no wheel for it to go on', () => {
    // the only 2 there is is on top, where nothing goes on it
    expect(fits(two([2]), [on(3, 1, 2)], STEPPER)).toBe('nothing under');
    expect(deadEnd(two([2]), [on(3, 1, 2)])).toBe(true);
  });

  it('is come to with the stepper on, though another would have gone on elsewhere', () => {
    const level = two([2, 2]),
      placed = [UNDER, on(3, 0, 2), stepper(3)];
    expect(fits(level, placed, STEPPER)).toBe(null);
    expect(deadEnd(level, placed)).toBe(true);
    expect(deadEnd(level, placed.slice(0, 2))).toBe(false);
  });
});

/** Whether the tray holds these, of which a stepper is not one of the wheels. */
function held(level: Level, pieces: readonly Piece[]): boolean {
  if (chainsOf(pieces).length > level.chains) return false;
  const wheels = wheelsOf(pieces);
  if (wheels.filter((w) => w.ticks).length > level.steps) return false;
  const plain = wheels.filter((w) => !w.ticks);
  if (level.tray.kind === 'budget') return plain.length <= level.tray.cap;
  const left = [...level.tray.sizes];
  return plain.every(({ size }) => {
    const i = left.indexOf(size);
    if (i < 0) return false;
    left.splice(i, 1);
    return true;
  });
}

const line = (pieces: readonly Piece[]) =>
  pieces
    .map((p) => (isChain(p) ? `chain.${p.tier}.${p.from}.${p.to}` : `${p.hole}.${p.tier}.${p.size}.${!!p.ticks}`))
    .sort()
    .join(' ');

/** Every set of pieces that fits, kept if it is solved with nothing in it that could be left out. */
function every(level: Level): string[] {
  const all: Piece[] = [];
  for (const tier of [0, 1] as Tier[])
    level.holes.forEach((_, hole) => {
      for (const size of [1, 2, 3, 4] as Size[]) all.push({ hole, tier, size });
    });
  level.holes.forEach((_, hole) => all.push(stepper(hole)));
  if (level.chains)
    for (const tier of [0, 1] as Tier[])
      level.holes.forEach((_, from) =>
        level.holes.forEach((_, to) => {
          if (from < to) all.push(chain(from, to, tier));
        }),
      );
  const found: string[] = [];
  // in this order a set is made once, and every piece goes on after what it needs: the lower tier, then up, then chains
  const grow = (placed: Piece[], next: number) => {
    if (speeds(level, placed) === 'locked') return;
    if (solved(level, placed) && placed.every((p) => !solved(level, without(placed, p)))) found.push(line(placed));
    for (let i = next; i < all.length; i++) {
      const piece = all[i];
      if (!fits(level, placed, piece) && held(level, [...placed, piece])) grow([...placed, piece], i + 1);
    }
  };
  grow([], 0);
  return found.sort();
}

/** Plates made from a seed, each wanting of its dial what some train on it does with a stepper. */
function made(count: number): Level[] {
  const random = seeded(7);
  const int = (n: number) => Math.floor(random() * n);
  const out: Level[] = [];
  let attempts = 0;
  const spots: Point[] = [
    [0, 3],
    [0, 6],
    [3, 3],
    [3, 0],
    [3, 6],
    [0, 8],
    [2, 2],
    [3, 8],
    [4, 4],
  ];
  while (out.length < count) {
    // a fault that stops any train ticking must fail the test and not hang it
    if (++attempts > count * 500) throw new Error(`only ${out.length} plates could be made`);
    const holes: Point[] = [[0, 0]];
    while (holes.length < 5) {
      const at = spots[int(spots.length)];
      if (holes.every(([x, y]) => (x - at[0]) ** 2 + (y - at[1]) ** 2 >= 4)) holes.push(at);
    }
    const shell = (want: { n: number; d: number }, beat: { n: number; d: number }) =>
      readLevel({
        id: `made-${out.length}`,
        name: 'Made',
        holes,
        dials: [{ hole: 4, want, beat, tier: 1, size: 1 }],
        middle: [1.5, 4],
        tray: { kind: 'parts', sizes: [1, 2, 2] },
        chains: int(2) as 0 | 1,
        steps: 1,
      });
    let level: Level;
    try {
      level = shell({ n: 1, d: 1 }, BEAT);
    } catch {
      continue;
    }
    const placed: Piece[] = [];
    for (let tries = 0; tries < 80; tries++) {
      const piece: Piece =
        random() < 0.2
          ? stepper(int(5))
          : random() < 0.15
            ? chain(int(5), int(5), int(2) as Tier)
            : on(int(5), int(2) as Tier, (1 + int(2)) as Size);
      if (!fits(level, placed, piece) && held(level, [...placed, piece])) placed.push(piece);
    }
    const turning = speeds(level, placed);
    const goes = turning === 'locked' ? null : turning[4];
    if (!goes?.beat || goes.beat.n < goes.beat.d) continue;
    out.push(shell({ n: goes.n, d: goes.d }, goes.beat));
  }
  return out;
}

describe('the solver', () => {
  it('finds the stepper and the wheel under it, and counts only the wheel', () => {
    expect(answers(DIRECT)).toEqual([[UNDER, STEPPER]]);
    expect(answers(DIRECT, 1)).toEqual([[UNDER, STEPPER]]);
    expect(answers(DIRECT, 0)).toEqual([]);
  });

  it('finds no train that would need two wheels in the stepper’s teeth', () => {
    // two dials, each in the teeth of a wheel that would have to be in the stepper's teeth
    const level = plate({
      holes: [
        [0, 0],
        [0, 3],
        [3, 3],
        [-3, 3],
        [3, 5],
        [-3, 5],
      ],
      middle: [0, 4],
      dials: [dial(4, -1, 2, [1, 1]), dial(5, -1, 2, [1, 1])],
      tray: { kind: 'parts', sizes: [2, 1, 1] },
    });
    const all = [UNDER, STEPPER, on(2, 1, 1), on(3, 1, 1)];
    // what such a train would do, were there no rule against it
    expect(solved(level, all)).toBe(true);
    expect(answers(level)).toEqual([]);
  });

  it('finds no train that would need two steppers, of which there is never more than one', () => {
    const level = plate({
      holes: [
        [0, 0],
        [0, 3],
        [0, -3],
        [3, 3],
        [3, -3],
      ],
      middle: [1, 0],
      dials: [dial(3, 1, 2, [1, 1]), dial(4, 1, 2, [1, 1])],
      tray: { kind: 'parts', sizes: [2, 2] },
    });
    const both = [UNDER, STEPPER, on(2, 0, 2), stepper(2)];
    // it is the count of them alone that is against it
    both.forEach((piece, i) => expect(fits(level, both.slice(0, i), piece), `${i}`).toBe(null));
    expect(solved(level, both)).toBe(true);
    expect(answers(level)).toEqual([]);
  });

  it('finds one with a chain from what the stepper turns to a wheel that goes on after it', () => {
    const level = plate({
      holes: [
        [0, 0],
        [0, 3],
        [0, 7],
        [4, 6],
        [4, 8],
      ],
      dials: [dial(4, -1, 4, [1, 1])],
      tray: { kind: 'parts', sizes: [2, 2, 1, 1, 1] },
      chains: 1,
    });
    const train = [UNDER, STEPPER, on(2, 1, 2), on(2, 0, 1), on(3, 0, 1), chain(2, 3, 0), on(3, 1, 1)];
    expect(answers(level).map(line)).toEqual([line(train)]);
  });

  it('has the whole tray to give after the stepper, which is neither one of its sizes nor counted to its limit', () => {
    const train = line([UNDER, STEPPER, on(2, 1, 2), on(2, 0, 1), chain(2, 4, 0)]);
    // both 2s of the tray, and as many wheels as it may use
    expect(answers(STACKED, 3).map(line)).toContain(train);
    expect(answers(STACKED, 2).map(line)).not.toContain(train);
  });

  it('gives each answer in an order in which it can be put on', () => {
    for (const level of [DIRECT, FAR, far({ crossed: true })])
      for (const answer of answers(level))
        answer.forEach((piece, i) => expect(fits(level, answer.slice(0, i), piece), line(answer)).toBe(null));
  });

  it('finds what trying every set of pieces finds, and no more', { timeout: 180_000 }, () => {
    let found = 0,
      ticking = 0;
    for (const level of [DIRECT, ...made(40)]) {
      const mine = answers(level);
      expect(mine.map(line).sort(), JSON.stringify(level)).toEqual(every(level));
      found += mine.length;
      ticking += mine.filter((a) => a.some((p) => !isChain(p) && p.ticks)).length;
    }
    expect(found).toBeGreaterThan(20);
    expect(ticking).toBe(found);
  });
});

/** Every step done, each allowed when its turn comes, to a plate that is solved. */
function walk(level: Level, placed: readonly Piece[], way: readonly Step[]): void {
  let now = [...placed];
  for (const { do: what, part } of way) {
    if (what === 'add') {
      expect(fits(level, now, part), JSON.stringify([now, part])).toBe(null);
      expect(room(level, now, part)).toBe(true);
      now.push(part);
    } else {
      const there = now.find((p) => same(p, part))!;
      expect(there).toBeDefined();
      now = without(now, there);
    }
  }
  expect(solved(level, now)).toBe(true);
}

const way = (level: Level, placed: readonly Piece[], to = answers(level)) => {
  const out = steps(level, placed, to);
  walk(level, placed, out);
  return out;
};

describe('the way to an answer', () => {
  it('leaves the stepper out of the count of wheels, and gives one where the level has one', () => {
    expect(room(DIRECT, [UNDER], STEPPER)).toBe(true);
    expect(room(DIRECT, [UNDER, STEPPER], STEPPER)).toBe(false);
    expect(room(plate({ steps: 0, dials: [dial(2, 1, 2)] }), [], STEPPER)).toBe(false);
    // the tray has one 2, and the stepper is not it
    expect(room(DIRECT, [STEPPER], on(3, 0, 2))).toBe(true);
    const budget = plate({ tray: { kind: 'budget', par: 1, cap: 1 } });
    expect(room(budget, [STEPPER], UNDER)).toBe(true);
    expect(room(budget, [UNDER], STEPPER)).toBe(true);
  });

  it('is from an empty plate the wheel and then the stepper', () => {
    expect(way(DIRECT, [])).toEqual([
      { do: 'add', part: UNDER },
      { do: 'add', part: STEPPER },
    ]);
  });

  it('takes a stepper off the wrong hole', () => {
    const level = two([2, 2]);
    expect(way(level, [on(3, 0, 2), stepper(3)], [[UNDER, STEPPER]])).toEqual([
      { do: 'add', part: UNDER },
      { do: 'lift', part: stepper(3) },
      { do: 'add', part: STEPPER },
    ]);
  });

  it('takes a stepper off with the wheel under it, where that is wanted', () => {
    expect(way(two([2]), [on(3, 0, 2), stepper(3)], [[UNDER, STEPPER]])).toEqual([
      { do: 'lift', part: on(3, 0, 2) },
      { do: 'add', part: UNDER },
      { do: 'add', part: STEPPER },
    ]);
  });

  it('takes off the wheel that is where the stepper goes, and not one that is in nobody’s way', () => {
    expect(way(two([2, 1, 1]), [on(3, 0, 1), UNDER, on(1, 1, 1)], [[UNDER, STEPPER]])).toEqual([
      { do: 'lift', part: on(1, 1, 1) },
      { do: 'add', part: STEPPER },
    ]);
  });

  it('does not put the stepper on a wrong wheel', () => {
    const level = plate({ tray: { kind: 'parts', sizes: [1, 2] } });
    expect(way(level, [on(1, 0, 1)], [[UNDER, STEPPER]])).toEqual([
      { do: 'lift', part: on(1, 0, 1) },
      { do: 'add', part: UNDER },
      { do: 'add', part: STEPPER },
    ]);
  });

  it('takes off what is in the way, and not what is only there', () => {
    const level = plate({ tray: { kind: 'parts', sizes: [2, 2, 1] } });
    const harmless = on(4, 0, 1),
      blocks = on(3, 0, 2);
    expect(way(level, [harmless, blocks], [[UNDER, STEPPER]])[0]).toEqual({ do: 'lift', part: blocks });
  });

  it('takes off the wheel that is in the stepper’s teeth in place of the right one', () => {
    // with two 1s more in the tray, to be in the way with
    const level = readLevel({ ...STACKED, tray: { kind: 'parts', sizes: [2, 2, 1, 1, 1] } });
    const answer = [UNDER, STEPPER, on(2, 1, 2), on(2, 0, 1), chain(2, 4, 0)];
    answer.forEach((piece, i) => expect(fits(level, answer.slice(0, i), piece), JSON.stringify(piece)).toBe(null));
    expect(solved(level, answer)).toBe(true);
    const placed = [UNDER, on(3, 0, 1), on(3, 1, 1)];
    const out = way(level, placed, [answer]);
    expect(out.filter((s) => s.do === 'lift')).toEqual([{ do: 'lift', part: on(3, 1, 1) }]);
  });
});

describe('a stepper in the save', () => {
  it('goes out and comes back as it was', () => {
    expect(asSaved(STEPPER)).toEqual(['step', 1]);
    expect(fromSaved(['step', 1])).toEqual(STEPPER);
    const store = memoryStore();
    const progress = new Progress(store);
    progress.save.plates.ticks = [UNDER, STEPPER].map(asSaved);
    progress.persist();
    expect(new Progress(store).save.plates.ticks.map(fromSaved)).toEqual([UNDER, STEPPER]);
  });

  it('is dropped where it is the wrong shape', () => {
    const plates = {
      a: [['step'], ['step', -1], ['step', 1.5], ['step', '1'], ['step', 1, 1, 1], ['step', 0], ['step', 2]],
    };
    expect(new Progress(memoryStore(JSON.stringify({ plates }))).save.plates.a).toEqual([
      // the right shape, and as a wheel there is, for the rules to refuse
      ['step', 0],
      ['step', 2],
    ]);
  });
});
