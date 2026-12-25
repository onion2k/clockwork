/** How far round everything is: the wheels in their teeth, the hands, and the frames that go round after them. */
import { describe, expect, it } from 'vitest';
import { followChain } from '../src/chain';
import { LEVELS } from '../src/levels';
import { Motion, SPRING_SPEED } from '../src/motion';
import { follow, TEETH } from '../src/phase';
import { seeded } from '../src/random';
import { answers } from '../src/solve';
import { allWheels, fits, meshes, speeds, SPRING, wheelsOf, type Part } from '../src/train';
import { holeAt } from '../src/view';
import { readLevel, type Level } from '../src/level';
import { DT, chain, on, small } from './helpers';
import { level, PLATES } from './plates';

const TURN = Math.PI * 2;
const pitch = (size: number) => TURN / (TEETH * size);
const wrap = (a: number, period: number) => a - Math.round(a / period) * period;
/** The levels there are, and the tests' own plates. */
const EVERY: readonly Level[] = [...LEVELS, ...PLATES];
/** A plate with its dials taken away, so that a wheel may go in any hole. */
const bare = (id: string): Level => ({ ...level(id), dials: [] });

/** How far out of each other's teeth, in teeth, the wheels that mesh are, turning or not: the worst pair of them. */
function worst(motion: Motion, at: Level, placed: readonly Part[]): number {
  // a locked ring can have no way for every pair to meet, and is jammed for that
  if (speeds(at, placed) === 'locked') return 0;
  const wheels = allWheels(at, placed);
  const angle = (p: Part) => (p.hole === 0 ? motion.spring : motion.angle(p.hole, p.tier));
  let out = 0;
  for (const a of wheels)
    for (const b of wheels) {
      if (!meshes(at, a, b)) continue;
      out = Math.max(out, Math.abs(wrap(follow(at, a, angle(a), b) - angle(b), pitch(b.size))) / pitch(b.size));
    }
  return out;
}

describe('the spring', () => {
  it('turns clockwise at a steady 0.9 radians a second', () => {
    expect(SPRING_SPEED).toBe(-0.9);
    const motion = new Motion(level('first-turn'));
    for (let f = 0; f < 60; f++) motion.step(DT);
    expect(motion.spring).toBeCloseTo(-0.9, 12);
  });

  it('stands still with everything else when the train is locked', () => {
    const at = level('locked');
    const motion = new Motion(at);
    motion.set([on(2, 0, 2)]);
    for (let f = 0; f < 60; f++) motion.step(DT);
    motion.set([on(2, 0, 2), on(1, 0, 3)]);
    expect(motion.locked).toBe(true);
    const spring = motion.spring,
      wheel = motion.angle(2, 0),
      hand = motion.dials[0].hand;
    for (let f = 0; f < 60; f++) motion.step(DT);
    expect(motion.spring).toBe(spring);
    expect(motion.angle(2, 0)).toBe(wheel);
    expect(motion.dials[0].hand).toBe(hand);
    motion.set([on(2, 0, 2)]);
    motion.step(DT);
    expect(motion.spring).toBeLessThan(spring);
  });
});

describe('a wheel on the plate', () => {
  const at = level('four-holes');

  it("turns at its axle's speed", () => {
    const motion = new Motion(at);
    motion.set([on(2, 0, 2)]);
    const was = motion.angle(2, 0);
    for (let f = 0; f < 60; f++) motion.step(DT);
    // a 2 driven by the spring's 1 goes back at half its speed
    expect(motion.angle(2, 0) - was).toBeCloseTo(0.45, 12);
  });

  it('that is stacked on a turning axle keeps the angle it has, but for the teeth of a dial that stands', () => {
    // the dial of this one is on the lower tier, and nothing is there for the upper wheel to meet
    const clear = new Motion(level('your-own-way'));
    clear.set([on(2, 0, 1)]);
    for (let f = 0; f < 37; f++) clear.step(DT);
    clear.set([on(2, 0, 1), on(2, 1, 1)]);
    expect(clear.angle(2, 1)).toBeCloseTo(0, 12);
    // here it goes in the dial's, and it is the one that gives
    const motion = new Motion(at);
    motion.set([on(2, 0, 2)]);
    for (let f = 0; f < 37; f++) motion.step(DT);
    const stood = motion.angle(1, 1);
    motion.set([on(2, 0, 2), on(2, 1, 1)]);
    expect(motion.angle(1, 1)).toBe(stood);
    expect(Math.abs(motion.angle(2, 1))).toBeLessThanOrEqual(pitch(1) / 2 + 1e-9);
  });

  it('that nothing turns stands where it is', () => {
    const motion = new Motion(at);
    motion.set([on(3, 0, 1)]);
    for (let f = 0; f < 60; f++) motion.step(DT);
    expect(motion.angle(3, 0)).toBe(0);
    // nor does the dial's own, that has been there from the start
    expect(motion.angle(1, 1)).toBe(0);
  });

  it('that nothing turns is still put into the teeth of the one beside it, which does not move', () => {
    const motion = new Motion(at);
    // the one beside it is the dial's
    motion.set([on(2, 1, 1)]);
    expect(motion.angle(1, 1)).toBe(0);
    expect(worst(motion, at, [on(2, 1, 1)])).toBeLessThan(0.01);
  });

  it('that locks the train goes into the teeth it reaches first, and moves nothing', () => {
    const l = level('locked');
    const motion = new Motion(l);
    const [first, second] = [on(2, 0, 2), on(1, 0, 3)];
    motion.set([first]);
    for (let f = 0; f < 47; f++) motion.step(DT);
    const was = motion.angle(2, 0);
    motion.set([first, second]);
    expect(motion.locked).toBe(true);
    const gap = () => wrap(follow(l, SPRING, motion.spring, second) - motion.angle(1, 0), pitch(3)) / pitch(3);
    expect(Math.abs(gap())).toBeLessThan(0.01);
    expect(motion.angle(2, 0)).toBeCloseTo(was, 9);
    // another wheel on a train that is locked already leaves it all where it was
    const stood = motion.angle(1, 0);
    motion.set([on(1, 1, 1), first, second]);
    expect(motion.angle(1, 0)).toBeCloseTo(stood, 9);
    expect(motion.angle(2, 0)).toBeCloseTo(was, 9);
  });

  it('lifted out of the middle leaves what it drove standing where it stopped', () => {
    const motion = new Motion(at);
    motion.set([on(2, 0, 2), on(2, 1, 1)]);
    for (let f = 0; f < 100; f++) motion.step(DT);
    const stopped = motion.angle(1, 1);
    expect(Math.abs(stopped)).toBeGreaterThan(0.1);
    motion.set([on(2, 0, 2)]);
    for (let f = 0; f < 100; f++) motion.step(DT);
    expect(motion.angle(1, 1)).toBeCloseTo(stopped, 9);
  });

  it('put into a running train jumps no more than half a tooth, and those in it not at all', () => {
    for (const [i, l] of EVERY.entries())
      for (const answer of answers(l, 4).slice(0, 3).map(wheelsOf))
        for (let seed = 1; seed <= 6; seed++) {
          const random = seeded(seed * 100 + i);
          const order = [...answer].sort(() => random() - 0.5);
          const motion = new Motion(l);
          const placed: Part[] = [];
          for (const part of order) {
            for (let f = Math.floor(random() * 80); f > 0; f--) motion.step(DT);
            const turning = speeds(l, placed);
            // the dials' own wheels as much as those put on
            const there = [...allWheels(l, []).slice(1), ...placed];
            const before = there.map((p) => motion.angle(p.hole, p.tier));
            placed.push(part);
            motion.set(placed);
            there.forEach((p, k) => {
              if (turning !== 'locked' && turning[p.hole])
                expect(motion.angle(p.hole, p.tier), `${l.id} ${k} did not move`).toBeCloseTo(before[k], 9);
              else
                expect(Math.abs(motion.angle(p.hole, p.tier) - before[k])).toBeLessThanOrEqual(
                  pitch(p.size) / 2 + 1e-9,
                );
            });
            // what has just gone on was drawn at no turn at all
            expect(Math.abs(motion.angle(part.hole, part.tier))).toBeLessThanOrEqual(pitch(part.size) / 2 + 1e-9);
            expect(worst(motion, l, placed), l.id).toBeLessThan(0.01);
          }
        }
  });

  it('that closes a ring through two stacks has the stacked one give, by no more than half a tooth', () => {
    const l = bare('your-own-way');
    // the spring turns the lower of hole 2, which the upper wheels carry round to the lower of hole 1
    const before = [on(2, 0, 1), on(2, 1, 1), on(3, 1, 1), on(1, 1, 3), on(1, 0, 3)];
    const motion = new Motion(l);
    const placed: Part[] = [];
    for (const part of before) {
      placed.push(part);
      motion.set(placed);
      for (let f = 0; f < 17; f++) motion.step(DT);
    }
    const was = before.map((p) => motion.angle(p.hole, p.tier));
    placed.push(on(3, 0, 1));
    motion.set(placed);
    expect(worst(motion, l, placed)).toBeLessThan(0.01);
    before.forEach((p, i) => {
      const moved = Math.abs(motion.angle(p.hole, p.tier) - was[i]);
      // all but the lower wheel of hole 1, which no mesh had ever held
      if (p.hole === 1 && p.tier === 0) expect(moved).toBeLessThanOrEqual(pitch(p.size) / 2 + 1e-9);
      else expect(moved, `${p.hole} ${p.tier}`).toBeLessThan(1e-9);
    });
  });

  it('keeps every pair in its teeth, however the plate is put together and taken apart', () => {
    const random = seeded(9);
    for (const l of EVERY) {
      const motion = new Motion(l);
      let placed: Part[] = [];
      for (let op = 0; op < 3000; op++) {
        if (placed.length && random() < 0.35)
          placed = placed.filter((_, k) => k !== Math.floor(random() * placed.length));
        else {
          const part = on(
            Math.floor(random() * l.holes.length),
            random() < 0.5 ? 0 : 1,
            (1 + Math.floor(random() * 4)) as 1 | 2 | 3 | 4,
          );
          if (fits(l, placed, part)) continue;
          placed = [...placed, part];
        }
        motion.set(placed);
        for (let f = Math.floor(random() * 5); f > 0; f--) motion.step(DT);
        expect(worst(motion, l, placed), `${l.id} at ${JSON.stringify(placed)}`).toBeLessThan(0.01);
      }
    }
  });

  it('that closes a ring of three, none of them turning, has the three meet, by a quarter of a tooth or less', () => {
    // a 1, a 2 and a 3 about a 3-4-5, each in both of the others' teeth, and none of them reached by the spring
    const l = bare('twice-the-speed');
    const ring = [on(1, 1, 2), on(2, 1, 1), on(5, 1, 3)];
    for (const [i, j, k] of [
      [0, 1, 2],
      [0, 2, 1],
      [1, 0, 2],
      [1, 2, 0],
      [2, 0, 1],
      [2, 1, 0],
    ]) {
      // prettier-ignore
      const motion = new Motion(l);
      const two = [ring[i], ring[j]];
      motion.set(two);
      const was = two.map((p) => motion.angle(p.hole, p.tier));
      motion.set([...two, ring[k]]);
      expect(worst(motion, l, ring), `${i}${j}${k}`).toBeLessThan(0.001);
      two.forEach((p, n) => {
        const moved = Math.abs(motion.angle(p.hole, p.tier) - was[n]) / pitch(p.size);
        expect(moved, `${i}${j}${k}`).toBeLessThanOrEqual(0.25 + 1e-9);
      });
      // and once they meet, nothing put on elsewhere moves them
      const stand = ring.map((p) => motion.angle(p.hole, p.tier));
      motion.set([...two, ring[k], on(3, 0, 1)]);
      ring.forEach((p, n) => expect(motion.angle(p.hole, p.tier)).toBeCloseTo(stand[n], 9));
    }
  });

  it('that closes a ring of three has what hangs on the ring meet as well', () => {
    // the spring out of the way, a 1, a 2 and a 3 about a 3-4-5, and on the 2 a 1 with another 1 on that
    const l = { ...bare('twice-the-speed'), holes: [[20, 20], [0, 0], [3, 0], [0, 4], [3, -3], [3, -5]] as const }; // prettier-ignore
    const hung = [on(1, 0, 1), on(2, 0, 2), on(4, 0, 1), on(5, 0, 1)];
    const motion = new Motion(l);
    motion.set(hung);
    motion.set([...hung, on(3, 0, 3)]);
    expect(worst(motion, l, [...hung, on(3, 0, 3)])).toBeLessThan(0.001);
  });

  it('still lines up with every other after an hour', () => {
    const l = level('nothing-obvious');
    const motion = new Motion(l);
    const placed = wheelsOf(answers(l)[0]);
    motion.set(placed);
    for (let f = 0; f < 60 * 3600; f++) motion.step(DT);
    expect(worst(motion, l, placed)).toBeLessThan(0.001);
  });
});

describe('a wheel that goes and comes back', () => {
  const at = level('your-own-way');
  const all = [on(2, 0, 1), on(2, 1, 1), on(3, 1, 1)];
  /** The last wheel, turned and then left standing at an angle of its own. */
  const stood = () => {
    const motion = new Motion(at);
    motion.set(all);
    for (let f = 0; f < 100; f++) motion.step(DT);
    motion.set([all[2]]);
    expect(Math.abs(motion.angle(3, 1))).toBeGreaterThan(0.1);
    return motion;
  };

  it('starts again from no turn', () => {
    const motion = stood();
    motion.set([]);
    motion.set([all[2]]);
    expect(motion.angle(3, 1)).toBe(0);
  });

  it('as does one of another size put in its place', () => {
    const motion = stood();
    motion.set([on(3, 1, 2)]);
    expect(motion.angle(3, 1)).toBe(0);
  });
});

describe('two stacks in each other’s teeth', () => {
  it('keep what was turning where it is, whatever order the plate is given in', () => {
    const l = level('your-own-way');
    const [a, b, up, over] = [on(2, 0, 1), on(3, 0, 1), on(2, 1, 1), on(3, 1, 1)];
    const motion = new Motion(l);
    motion.set([a, b, over]);
    for (let f = 0; f < 23; f++) motion.step(DT);
    const was = motion.angle(3, 1);
    motion.set([a, b, up, over]);
    expect(motion.angle(3, 1)).toBeCloseTo(was, 9);
    expect(worst(motion, l, [a, b, up, over])).toBeLessThan(0.01);
  });
});

describe('a dial', () => {
  const at = small(-1, 1);

  it('has a hand that never jumps when the plate changes', () => {
    const motion = new Motion(level('two-hands'));
    const answer = wheelsOf(answers(level('two-hands'))[0]);
    const random = seeded(3);
    let placed: Part[] = [];
    for (let op = 0; op < 60; op++) {
      for (let f = Math.floor(random() * 40); f > 0; f--) motion.step(DT);
      const before = motion.dials.map((d) => d.hand);
      placed = answer.filter(() => random() < 0.6);
      motion.set(placed);
      motion.dials.forEach((d, i) => expect(d.hand).toBeCloseTo(before[i], 9));
    }
  });

  it('turns its hand with its axle', () => {
    const motion = new Motion(at);
    motion.set([on(1, 0, 1)]);
    for (let f = 0; f < 60; f++) motion.step(DT);
    expect(motion.dials[0].hand).toBeCloseTo(-0.9, 12);
  });

  it('has a frame that goes round at the wanted speed from wherever it is, locked or not', () => {
    const motion = new Motion(small(-2, 1));
    for (let f = 0; f < 60; f++) motion.step(DT);
    expect(motion.dials[0].frame).toBeCloseTo(-1.8, 12);
    const l = level('locked');
    const stuck = new Motion(l);
    stuck.set([on(2, 0, 2), on(1, 0, 3)]);
    for (let f = 0; f < 60; f++) stuck.step(DT);
    expect(stuck.dials[0].frame).toBeCloseTo(0.9, 12);
  });

  it('has a frame that lies on the hand within a second of the reading coming right, and stays', () => {
    const motion = new Motion(at);
    for (let f = 0; f < 200; f++) motion.step(DT);
    // the other side of the dial, more or less, which is as far as it has to come
    motion.set([on(1, 0, 1)]);
    const apart = () => Math.abs(wrap(motion.dials[0].frame - motion.dials[0].hand, TURN));
    expect(apart()).toBeGreaterThan(1);
    for (let f = 0; f < 30; f++) motion.step(DT);
    expect(apart()).toBeLessThan(0.3);
    for (let f = 0; f < 30; f++) motion.step(DT);
    expect(motion.dials[0].frame).toBe(motion.dials[0].hand);
    for (let f = 0; f < 300; f++) motion.step(DT);
    expect(motion.dials[0].frame).toBe(motion.dials[0].hand);
  });

  it('turns its hand at a fraction of the spring, and reads fractions against fractions', () => {
    const far = new Motion(level('four-holes'));
    far.set([on(2, 0, 2), on(2, 1, 1)]);
    for (let f = 0; f < 60; f++) far.step(DT);
    expect(far.dials[0].hand).toBeCloseTo(-0.15, 12);
    expect(far.reading(0)).toBe('right');
  });

  it('reads slow where the fraction wanted is the greater', () => {
    const l = level('four-holes');
    const motion = new Motion({ ...l, dials: [{ ...l.dials[0], want: { n: 1, d: 5 } }] });
    motion.set([on(2, 0, 2), on(2, 1, 1)]);
    expect(motion.reading(0)).toBe('slow');
  });

  it('eases the frame round and does not put it there at once', () => {
    const motion = new Motion(at);
    for (let f = 0; f < 200; f++) motion.step(DT);
    motion.set([on(1, 0, 1)]);
    const apart = () => wrap(motion.dials[0].frame - motion.dials[0].hand, TURN);
    const was = apart();
    motion.step(DT);
    // nearer, still on the same side of the hand
    expect(apart() / was).toBeLessThan(1);
    expect(apart() / was).toBeGreaterThan(0.7);
  });

  it('has a frame that drifts from the hand while the reading is wrong', () => {
    const motion = new Motion(small(-2, 1));
    motion.set([on(1, 0, 1)]);
    for (let f = 0; f < 60; f++) motion.step(DT);
    expect(motion.dials[0].frame - motion.dials[0].hand).toBeCloseTo(-0.9, 9);
  });

  it('is eased round the shorter way', () => {
    const motion = new Motion(at);
    for (let f = 0; f < 60 * 6; f++) motion.step(DT);
    motion.set([on(1, 0, 1)]);
    const gap = wrap(motion.dials[0].hand - motion.dials[0].frame, TURN);
    const was = motion.dials[0].frame;
    motion.step(DT);
    expect(Math.sign(motion.dials[0].frame - was + 0.9 * DT)).toBe(Math.sign(gap));
  });

  it('with reduced motion is put on the hand at once', () => {
    const motion = new Motion(at);
    motion.calm = true;
    for (let f = 0; f < 200; f++) motion.step(DT);
    motion.set([on(1, 0, 1)]);
    motion.step(DT);
    expect(motion.dials[0].frame).toBe(motion.dials[0].hand);
  });
});

describe('a dial with two wheels', () => {
  const l = level('against');
  const low = [on(2, 0, 1), on(3, 0, 1)],
    high = on(2, 1, 1);
  const run = (motion: Motion, frames = 60) => {
    for (let f = 0; f < frames; f++) motion.step(DT);
  };

  it('has them stand in the teeth beside them, and turns each at its own speed with the hand between', () => {
    const motion = new Motion(l);
    motion.set([...low, high]);
    expect(worst(motion, l, [...low, high])).toBeLessThan(0.01);
    const lower = motion.angle(1, 0),
      upper = motion.angle(1, 1);
    run(motion);
    expect(motion.angle(1, 0) - lower).toBeCloseTo(0.9, 9);
    expect(motion.angle(1, 1) - upper).toBeCloseTo(-0.3, 9);
    expect(motion.dials[0].hand).toBeCloseTo(0.3, 9);
    expect(motion.reading(0)).toBe('right');
    expect([motion.speed(1, 0), motion.speed(1, 1), motion.handSpeed(0)]).toEqual([-1, 1 / 3, -1 / 3]);
  });

  it('reads by its hand: half as fast with one of them, and backwards by the other', () => {
    const motion = new Motion(l);
    expect(motion.reading(0)).toBe('still');
    motion.set(low);
    expect(motion.reading(0)).toBe('fast');
    run(motion);
    expect(motion.dials[0].hand).toBeCloseTo(0.45, 9);
    motion.set([low[0], high]);
    expect(motion.reading(0)).toBe('backwards');
    run(motion);
    expect(motion.dials[0].hand).toBeCloseTo(0.45 - 0.15, 9);
  });

  it('stands and reads still where they go equal and opposite ways, both of them turning', () => {
    const even = readLevel({
      ...l,
      holes: [
        [4, 4],
        [0, 0],
        [0, 4],
        [0, 2],
        [2, 4],
      ],
      dials: [{ hole: 1, want: { n: 1, d: 1 }, tier: 0, size: 1, over: 2 }],
      middle: [2, 2],
    });
    const motion = new Motion(even);
    motion.set([on(4, 0, 1), on(2, 0, 1), on(3, 0, 1), on(2, 1, 2)]);
    run(motion);
    expect([motion.speed(1, 0), motion.speed(1, 1), motion.handSpeed(0)]).toEqual([1, -1, 0]);
    expect(motion.dials[0].hand).toBe(0);
    expect(motion.reading(0)).toBe('still');
  });

  it('tells how far each of the two has turned, from where the hand began, and the hand is halfway between', () => {
    const motion = new Motion(l);
    const turned = () => [motion.turned(0, 0), motion.turned(0, 1), motion.dials[0].hand].map((a) => +a.toFixed(9));
    expect(turned()).toEqual([0, 0, 0]);
    motion.set(low);
    run(motion);
    expect(turned()).toEqual([0.9, 0, 0.45]);
    // the wheel put on puts the upper into its teeth, and what is told of it does not jump
    motion.set([...low, high]);
    expect(turned()).toEqual([0.9, 0, 0.45]);
    const before = motion.snapshot();
    run(motion);
    expect(turned()).toEqual([1.8, -0.3, 0.75]);
    motion.set([]);
    run(motion);
    expect(turned()).toEqual([1.8, -0.3, 0.75]);
    motion.restore(before);
    expect(turned()).toEqual([2.7, -0.6, 1.05]);
  });

  it('tells of each of two dials by itself, over a plate that changes', () => {
    const two = level('two-hands');
    const [all] = answers(two);
    const motion = new Motion(two);
    motion.set(all);
    run(motion);
    motion.set(all.slice(0, -1));
    motion.set(all);
    run(motion);
    const hands = motion.dials.map((d) => d.hand);
    expect(hands[0]).toBeCloseTo(-1.8, 9);
    expect(hands[1]).toBeCloseTo(0.6, 9);
    two.dials.forEach(({ tier }, i) => expect(motion.turned(i, tier)).toBeCloseTo(hands[i], 9));
  });

  it('tells of a dial with one wheel what its hand does, and nothing of the other tier', () => {
    const one = level('two-on-one');
    const motion = new Motion(one);
    motion.set(answers(one)[0]);
    run(motion);
    const { tier } = one.dials[0];
    expect(motion.reading(0)).toBe('right');
    expect(motion.dials[0].hand).not.toBe(0);
    expect(motion.turned(0, tier)).toBeCloseTo(motion.dials[0].hand, 9);
    expect(motion.turned(0, tier ? 0 : 1)).toBe(0);
  });

  it('keeps the one that turns turning when the other is stopped, and has it back as it was', () => {
    const motion = new Motion(l);
    motion.set([...low, high]);
    run(motion);
    const before = motion.snapshot(),
      hand = motion.dials[0].hand,
      upper = motion.angle(1, 1);
    motion.set(low);
    expect(motion.angle(1, 1)).toBeCloseTo(upper, 9);
    expect(motion.dials[0].hand).toBeCloseTo(hand, 9);
    run(motion);
    expect(motion.angle(1, 1)).toBeCloseTo(upper, 9);
    motion.restore(before);
    // on from there, as though it had never been stopped
    expect(motion.angle(1, 1)).toBeCloseTo(upper - 0.3, 9);
    expect(motion.dials[0].hand).toBeCloseTo(hand + 0.3, 9);
  });
});

describe('a locked train', () => {
  const l = level('locked');
  const jam = () => {
    const motion = new Motion(l);
    motion.set([on(2, 0, 2), on(1, 0, 3)]);
    return motion;
  };
  /** A third of a tooth of a size 1 wheel. */
  const third = pitch(1) / 3;

  it('shudders for half a second, and then twitches now and then', () => {
    const motion = jam();
    const shakes: number[] = [];
    for (let f = 0; f < 60 * 5; f++) {
      motion.step(DT);
      shakes.push(motion.shake);
    }
    const first = shakes.slice(0, 30);
    expect(Math.max(...first.map(Math.abs))).toBeGreaterThan(third / 2);
    expect(Math.max(...shakes.map(Math.abs))).toBeLessThanOrEqual(third);
    expect(first.some((s) => s > 0) && first.some((s) => s < 0)).toBe(true);
    const later = shakes.slice(40);
    expect(later.filter((s) => s !== 0).length).toBeGreaterThan(0);
    expect(later.filter((s) => s === 0).length).toBeGreaterThan(later.length / 2);
    // about one a second
    const starts = later.filter((s, i) => s !== 0 && later[i - 1] === 0 && later[i - 2] === 0).length;
    expect(starts).toBeGreaterThanOrEqual(3);
    expect(starts).toBeLessThanOrEqual(6);
  });

  it('dies away, is quiet, and then twitches by half as much', () => {
    const motion = jam();
    const at: [number, number][] = [];
    for (let f = 1; f <= 600; f++) {
      motion.step(DT);
      at.push([f * DT, Math.abs(motion.shake)]);
    }
    const most = (from: number, to: number) => Math.max(...at.filter(([t]) => t >= from && t < to).map(([, s]) => s));
    expect(most(0, 0.15)).toBeGreaterThan(third * 0.8);
    expect(most(0.35, 0.5)).toBeLessThan(third * 0.7);
    expect(most(0.55, 1.5)).toBe(0);
    expect(most(0.55, 10)).toBeGreaterThan(third * 0.4);
    expect(most(0.55, 10)).toBeLessThanOrEqual(third / 2);
  });

  it('is not begun again by another wheel that leaves it locked', () => {
    const motion = jam();
    for (let f = 0; f < 60; f++) motion.step(DT);
    motion.set([on(2, 0, 2), on(1, 0, 3), on(3, 1, 2)]);
    expect(motion.locked).toBe(true);
    motion.step(DT);
    expect(motion.shake).toBe(0);
  });

  it('is still when not locked, begins again when locked again, and does nothing with reduced motion', () => {
    const motion = jam();
    for (let f = 0; f < 200; f++) motion.step(DT);
    motion.set([]);
    motion.step(DT);
    expect(motion.shake).toBe(0);
    motion.set([on(2, 0, 2), on(1, 0, 3)]);
    let most = 0;
    for (let f = 0; f < 10; f++) {
      motion.step(DT);
      most = Math.max(most, Math.abs(motion.shake));
    }
    expect(most).toBeGreaterThan(third / 2);
    const calm = jam();
    calm.calm = true;
    for (let f = 0; f < 100; f++) {
      calm.step(DT);
      expect(calm.shake).toBe(0);
    }
  });
});

describe('two wheels on a chain', () => {
  const at = level('upstairs');
  const wheels = [on(1, 1, 2), on(3, 0, 2), on(3, 1, 1)];
  const link = chain(1, 3, 1);
  /** How far out of the chain the wheel at its far end is, in teeth. */
  const out = (motion: Motion) => {
    const to = followChain(holeAt(at, 1), 2, motion.angle(1, 1), holeAt(at, 3), 1);
    return Math.abs(wrap(to - motion.angle(3, 1), pitch(1))) / pitch(1);
  };

  it('turn the same way, by their sizes', () => {
    const motion = new Motion(at);
    motion.set([...wheels, link]);
    const was = [motion.angle(3, 1), motion.angle(1, 1), motion.dials[0].hand];
    for (let f = 0; f < 60; f++) motion.step(DT);
    // the spring turns the 2 back at half its speed, and with it the 1 above, which turns the dial's 2 at half that
    expect(motion.angle(3, 1) - was[0]).toBeCloseTo(0.45, 12);
    expect(motion.angle(1, 1) - was[1]).toBeCloseTo(0.225, 12);
    expect(motion.dials[0].hand - was[2]).toBeCloseTo(0.225, 12);
    expect(motion.reading(0)).toBe('right');
  });

  it('have their teeth in it from the moment it goes on, and after an hour, neither jumping more than half a tooth', () => {
    for (const before of [0, 7, 31, 100]) {
      const motion = new Motion(at);
      motion.set(wheels);
      for (let f = 0; f < before; f++) motion.step(DT);
      const was = [motion.angle(3, 1), motion.angle(1, 1)];
      motion.set([...wheels, link]);
      expect(motion.angle(3, 1), 'the one that was turning').toBe(was[0]);
      expect(Math.abs(motion.angle(1, 1) - was[1])).toBeLessThanOrEqual(pitch(2) / 2 + 1e-9);
      expect(out(motion)).toBeLessThan(1e-6);
      for (let f = 0; f < 216_000; f++) motion.step(DT);
      expect(out(motion)).toBeLessThan(1e-6);
    }
  });

  it('have their teeth in it when nothing turns them, and stand', () => {
    const motion = new Motion(at);
    motion.set([wheels[0], wheels[2], link]);
    expect(out(motion)).toBeLessThan(1e-6);
    const was = motion.angle(1, 1);
    for (let f = 0; f < 60; f++) motion.step(DT);
    expect(motion.angle(1, 1)).toBe(was);
  });

  it('leave the far one standing where it stopped when the chain comes off', () => {
    const motion = new Motion(at);
    motion.set([...wheels, link]);
    for (let f = 0; f < 45; f++) motion.step(DT);
    const was = motion.angle(1, 1);
    motion.set(wheels);
    for (let f = 0; f < 45; f++) motion.step(DT);
    expect(motion.angle(1, 1)).toBe(was);
    expect(motion.reading(0)).toBe('still');
  });
});
