/** A sorter of sweets. */
import { describe, expect, it } from 'vitest';
import type { Cue } from '../../src/acts/act';
import {
  BOUNCES,
  colourOf,
  count,
  DEEP,
  DROPS,
  HOLDS,
  letAt,
  LIES,
  MOST,
  PARTS,
  PILES,
  ROLLS,
  RUN,
  SETTLES,
  SLIDES,
  SPACES,
  Sweets,
  WALL,
} from '../../src/acts/sweets';
import type { StagePlan } from '../../src/level';
import { Stage } from '../../src/stage';
import { level, played, SPRING, told } from '../staging';

const FRAME = 1 / 60;
/** What each part is of, in the act's order: a pile after another, and the lowest of each first. */
const own = (part: number) => Array.from({ length: HOLDS }, () => part);
const cue = (more: Partial<Cue>): Cue => ({
  a: 0,
  b: 0,
  red: 0,
  blue: 0,
  dt: 0,
  whole: false,
  half: false,
  right: false,
  heard: false,
  calm: false,
  ...more,
});
/** Lets the sweets go, one by one, and stands still for so long after each, with the spout so far round. What is told of each is what came of it. */
function dropped(b: number | ((id: number) => number), n: number, more: Partial<Cue> = {}, seconds = SLIDES + DROPS) {
  const act = new Sweets(),
    out: { rang: boolean; jolted: boolean }[] = [];
  act.step(cue({}));
  for (let id = 0; id < n; id++) {
    let rang = false,
      jolted = false;
    for (let t = 0; t < seconds + FRAME; t += FRAME) {
      act.rang = act.jolted = false;
      act.step(cue({ a: letAt(id) + 1e-6, b: typeof b === 'number' ? b : b(id), dt: t ? FRAME : 0, ...more }));
      rang ||= act.rang;
      jolted ||= act.jolted;
    }
    out.push({ rang, jolted });
  }
  return { act, out };
}
/** The pile that had the last one, in a part of the tub. */
const last = (act: Sweets, part: number) =>
  act.tops[part].reduce((best, top, i, all) => (top.ago < all[best].ago ? i : best), 0);

describe('what lets the sweets down', () => {
  it('is five of a colour one after another and then none, three times to a turn', () => {
    expect(count(0)).toBe(0);
    for (let id = 0; id < 40; id++) {
      expect(count(letAt(id) + 1e-6), `${id}`).toBe(id + 1);
      expect(count(letAt(id) - 1e-6), `${id}`).toBe(id);
    }
    // the same between each and the next, and as long again as near two of those before another colour
    const apart = letAt(1) - letAt(0);
    expect(apart).toBeCloseTo(0.052, 9);
    for (const k of [2, 3, 4]) expect(letAt(k) - letAt(k - 1)).toBeCloseTo(apart, 9);
    expect(letAt(5)).toBeCloseTo(1 / 3, 9);
    expect(count(letAt(4) + 0.12)).toBe(5);
    expect([0, 4, 5, 9, 10, 14, 15].map(colourOf)).toEqual([0, 0, 1, 1, 2, 2, 0]);
  });

  it('has each on its way in the colour of its run, and none that is still on its way lost for another', () => {
    const ids = new Map<number, number>();
    let most = 0;
    played('sweets', 0.35, 60, ({ act }) => {
      const { falling } = act as Sweets;
      falling.forEach((s, slot) => {
        if (!s.live) ids.delete(slot);
        else {
          // the one that was there was done with before this one was
          expect(ids.get(slot) ?? s.id).toBe(s.id);
          ids.set(slot, s.id);
          expect(s.colour).toBe(colourOf(s.id));
          // nobody can say where it will go before it is out of the spout
          if (s.age < SLIDES) expect(s.part).toBe(-1);
          expect(s.age).toBeGreaterThanOrEqual(0);
        }
      });
      most = Math.max(most, ids.size);
    });
    expect(most).toBeGreaterThan(6);
    expect(most).toBeLessThan(MOST);
  });

  it('begins with none on their way, and every part full of its own and still', () => {
    const act = new Sweets();
    act.step(cue({ a: 7.4, b: 0.5 }));
    expect(act.falling.some((s) => s.live)).toBe(false);
    expect(act.parts).toEqual([own(0), own(1), own(2)]);
    expect(act.tops.flat()).toHaveLength(PARTS * PILES);
    for (const { ago } of act.tops.flat()) expect(ago).toBeGreaterThanOrEqual(SETTLES);
    expect([act.red, act.blue].map((v) => +v.toFixed(9))).toEqual([0.4, 0.5]);
  });
});

describe('a sweet', () => {
  it('goes down the spout with it, comes out where that has come to, and is on the rest a little after', () => {
    const act = new Sweets(),
      s = act.falling[0];
    act.step(cue({}));
    act.step(cue({ a: 1e-6, b: 0.1 }));
    expect(s).toMatchObject({ live: true, id: 0, colour: 0, age: 0, part: -1 });
    act.step(cue({ a: 1e-6, b: 0.2, dt: SLIDES - 0.01 }));
    expect(s).toMatchObject({ live: true, part: -1 });
    act.step(cue({ a: 1e-6, b: 0.5, dt: 0.02 }));
    expect(s).toMatchObject({ live: true, part: 1, from: 0.5 });
    // it is on its own way now, wherever the spout goes
    act.step(cue({ a: 1e-6, b: 0.9, dt: DROPS - 0.02 }));
    expect(s).toMatchObject({ live: true, part: 1, from: 0.5 });
    expect(act.parts[1]).toEqual(own(1));
    act.step(cue({ a: 1e-6, b: 0.9, dt: 0.02 }));
    expect(s.live).toBe(false);
    // on the top of the pile in the middle, and what was in that has gone down by one
    expect(act.parts[1].map((colour, i) => (colour === 1 ? -1 : i)).filter((i) => i >= 0)).toEqual([2 * DEEP + 3]);
    expect(act.tops[1][2]).toEqual({ ago: 0, from: 0.5 });
    expect(act.parts[0]).toEqual(own(0));
    expect(act.parts[2]).toEqual(own(2));
    act.step(cue({ a: 1e-6, b: 0.9, dt: 0.1 }));
    expect(act.tops[1][2].ago).toBeCloseTo(0.1, 9);
  });

  it('is in the part that the spout is over, or on the wall where it is as near as that to one', () => {
    const at = (b: number) => {
      const act = new Sweets();
      act.step(cue({}));
      act.step(cue({ a: 1e-6, b }));
      act.step(cue({ a: 1e-6, b, dt: SLIDES }));
      return act.falling[0].part;
    };
    for (let part = 0; part < PARTS; part++) {
      for (const along of [WALL + 0.01, 0.5, 1 - WALL - 0.01]) expect(at((part + along) / PARTS)).toBe(part);
      for (const along of [0, WALL - 0.01, 1 - WALL + 0.01, 0.999]) expect(at((part + along) / PARTS)).toBe(-1);
    }
    // however many times it has been round, and either way
    expect(at(-3.5)).toBe(1);
    expect(at(8.2)).toBe(0);
  });

  it('goes on the pile under it, from the one side of a part to the other', () => {
    for (let part = 0; part < PARTS; part++)
      for (const [along, pile] of [
        [0.11, 0],
        [0.24, 0],
        [0.28, 1],
        [0.5, 2],
        [0.72, 3],
        [0.76, 4],
        [0.89, 4],
      ]) {
        const { act } = dropped((part + along) / PARTS, 1);
        expect(last(act, part), `${along} in ${part}`).toBe(pile);
        expect(act.tops[part][pile].from).toBeCloseTo((part + along) / PARTS, 9);
      }
  });

  it('goes down through its pile by one for each that comes after, and the lowest is the first to go', () => {
    const seen = new Sweets();
    seen.step(cue({}));
    // the first run and then the next two, all in the one pile, since the rest have just had one
    const into = (id: number) => {
      for (const top of seen.tops[1]) top.ago = 0;
      seen.tops[1][3].ago = 10;
      seen.step(cue({ a: letAt(id) + 1e-6, b: 0.5 }));
      seen.step(cue({ a: letAt(id) + 1e-6, b: 0.5, dt: SLIDES }));
      seen.step(cue({ a: letAt(id) + 1e-6, b: 0.5, dt: DROPS }));
      return seen.parts[1].slice(3 * DEEP, 4 * DEEP);
    };
    expect(into(0)).toEqual([1, 1, 1, 0]);
    expect(into(1)).toEqual([1, 1, 0, 0]);
    for (const id of [2, 3, 4]) into(id);
    expect(into(5)).toEqual([0, 0, 0, 1]);
    for (const id of [6, 7, 8, 9]) into(id);
    expect(into(10)).toEqual([1, 1, 1, 2]);
    expect(into(11)).toEqual([1, 1, 2, 2]);
    expect(seen.parts[1].slice(0, 3 * DEEP)).toEqual(own(1).slice(0, 3 * DEEP));
    expect(seen.parts[1].slice(4 * DEEP)).toEqual(own(1).slice(4 * DEEP));
  });

  it('goes to a pile beside it that has been long without, so that a part is filled from the one spot', () => {
    const had = Array.from({ length: PILES }, () => 0);
    let ago: number[] = [];
    played('sweets', 0, 60, ({ act }) => {
      const tops = (act as Sweets).tops[1].map((top) => top.ago);
      tops.forEach((v, i) => {
        if (v < ago[i]) had[i]++;
      });
      ago = tops;
    });
    // the one under the spout has the most, and the furthest from it the least, but some
    expect(had[2]).toBeGreaterThan(had[1]);
    expect(had[2]).toBeGreaterThan(had[3]);
    expect(had[1]).toBeGreaterThan(had[0]);
    expect(had[3]).toBeGreaterThan(had[4]);
    expect(Math.min(...had)).toBeGreaterThan(had[2] / 5);
  });

  it('that comes down on a wall is so long on its way to the floor and on that, and then is gone', () => {
    const act = new Sweets(),
      [s, next] = act.falling,
      whole = SLIDES + DROPS + BOUNCES + LIES + ROLLS;
    act.step(cue({}));
    act.step(cue({ a: 1e-6 }));
    act.step(cue({ a: 1e-6, dt: SLIDES }));
    expect(s).toMatchObject({ live: true, part: -1, from: 0, nth: 0 });
    act.step(cue({ a: 1e-6, dt: whole - SLIDES - 0.01 }));
    expect(s.live).toBe(true);
    act.step(cue({ a: 1e-6, dt: 0.02 }));
    expect(s.live).toBe(false);
    expect(act.parts).toEqual([own(0), own(1), own(2)]);
    // they are counted, so that each has a place of its own to lie in, and one that goes in the tub is not
    act.step(cue({ a: letAt(1) + 1e-6 }));
    act.step(cue({ a: letAt(1) + 1e-6, dt: SLIDES }));
    expect(next).toMatchObject({ live: true, id: 1, part: -1, nth: 1 });
    act.step(cue({ a: letAt(2) + 1e-6, b: 0.5 }));
    act.step(cue({ a: letAt(2) + 1e-6, b: 0.5, dt: SLIDES }));
    act.step(cue({ a: letAt(3) + 1e-6 }));
    act.step(cue({ a: letAt(3) + 1e-6, dt: SLIDES }));
    expect(act.falling[3].nth).toBe(2);
    // nor is one that goes in the first part of it, which is part 0 and not none
    act.step(cue({ a: letAt(4) + 1e-6, b: 1 / 6 }));
    act.step(cue({ a: letAt(4) + 1e-6, b: 1 / 6, dt: SLIDES }));
    expect(act.falling[4].part).toBe(0);
    act.step(cue({ a: letAt(5) + 1e-6 }));
    act.step(cue({ a: letAt(5) + 1e-6, dt: SLIDES }));
    expect(act.falling[5]).toMatchObject({ part: -1, nth: 3 });
  });

  it('makes room on the floor for the next, where all of them come down on a wall, and rolls off as any does', () => {
    const act = new Sweets(),
      down = SLIDES + DROPS + BOUNCES,
      ages = new Map<number, number>();
    let most = 0,
      longest = 0;
    for (let i = 0; i < 3600; i++) {
      act.step(cue({ a: (i * FRAME) / 5, dt: FRAME }));
      const lying = act.falling.filter((s) => s.live && s.age >= down && s.age < down + LIES - FRAME);
      // each has a place of its own
      expect(new Set(lying.map((s) => s.nth % SPACES)).size).toBe(lying.length);
      most = Math.max(most, lying.length);
      // the first of them goes as the one that will have its place comes out of the spout, and not before
      const out = act.falling.filter((s) => s.live && s.age >= SLIDES + 1.5 * FRAME).map((s) => s.nth),
        oldest = Math.max(-1, ...lying.map((s) => Math.max(...out) - s.nth));
      expect(oldest).toBeLessThan(SPACES);
      longest = Math.max(longest, oldest);
      act.falling.forEach((s, slot) => {
        if (s.live) {
          // it lay there, if it was made to go, and did not go in the middle of its fall
          const was = ages.get(s.id) ?? 0;
          if (s.age - was > 2 * FRAME) {
            expect(was).toBeGreaterThanOrEqual(down - FRAME);
            // and is seen to roll off from where it lay
            expect(s.age).toBeCloseTo(down + LIES, 6);
          }
          ages.set(s.id, s.age);
        } else if (s.id % MOST === slot && ages.has(s.id))
          expect(ages.get(s.id)).toBeGreaterThan(down + LIES + ROLLS - 2 * FRAME);
      });
    }
    expect(longest).toBe(SPACES - 1);
    expect(most).toBeGreaterThan(3);
    expect(ages.size).toBeGreaterThan(150);
  });

  it('that comes down on a wall is not seen to fly with less motion asked for', () => {
    const at = level('sweets', 1, 1),
      stage = new Stage(at.rig as StagePlan, at);
    let on = 0;
    for (let i = 0; i < 3000; i++) {
      stage.step(told({ gone: SPRING / 60, speed: 0.35, calm: true }));
      for (const s of (stage.act as Sweets).falling) {
        if (!s.live) continue;
        expect(s.age).toBeLessThan(SLIDES + DROPS);
        if (s.age >= SLIDES && s.part < 0) on++;
      }
    }
    expect(on).toBeGreaterThan(50);
  });
});

describe('a sorter of sweets', () => {
  it('fills each part with its own colour where the two keep time, and has none on the floor', () => {
    // as fast as the tests go, and as the levels do
    for (const teeth of [
      [12, 6],
      [8, 6],
    ] as const) {
      const at = level('sweets', 1, 1, { spring: teeth, last: teeth }),
        stage = new Stage(at.rig as StagePlan, at),
        middles: number[] = [],
        fell = new Set<number>();
      for (let i = 0; i < 3600; i++) {
        stage.step(told({ gone: SPRING / 60, speed: 1, right: true, atOnce: !i }));
        const act = stage.act as Sweets;
        expect(act.parts).toEqual([own(0), own(1), own(2)]);
        for (const s of act.falling) {
          if (!s.live || s.age < SLIDES) continue;
          fell.add(s.id);
          expect(s.part).toBe(s.colour);
          if (s.id % RUN === 2) middles.push(s.from * PARTS - s.part);
        }
      }
      expect(fell.size).toBeGreaterThan(150);
      // the middle one of a run comes out over the middle of its part, near enough
      expect(Math.min(...middles)).toBeGreaterThan(0.42);
      expect(Math.max(...middles)).toBeLessThan(0.6);
    }
  });

  it('puts all of them in the one part where the last wheel stands still, and that comes to be of every colour', () => {
    const { act } = played('sweets', 0, 40),
      { parts, falling } = act as Sweets;
    expect(parts[0]).toEqual(own(0));
    expect(parts[2]).toEqual(own(2));
    for (const colour of [0, 1, 2]) expect(parts[1].filter((c) => c === colour).length).toBeGreaterThan(3);
    for (const s of falling) if (s.live && s.age >= SLIDES) expect(s.part).toBe(1);
  });

  it('mixes them at any other speed, and has some on the floor', () => {
    for (const speed of [0.5, 2, -1, 1.5, 1 / 3, -0.5]) {
      let floor = 0;
      const { act } = played('sweets', speed, 60, (s) => {
        for (const { live, age, part } of (s.act as Sweets).falling) if (live && age >= SLIDES && part < 0) floor++;
      });
      const wrong = (act as Sweets).parts.flatMap((part, i) => part.filter((colour) => colour !== i));
      expect(wrong.length, `${speed}`).toBeGreaterThan(10);
      expect(floor, `${speed}`).toBeGreaterThan(200);
      expect(act.amiss()).toEqual([]);
    }
  });

  it('is put right again a run at a time, once the last wheel is', () => {
    const at = level('sweets', 1, 1),
      stage = new Stage(at.rig as StagePlan, at),
      act = stage.act as Sweets,
      wrong = () => act.parts.flatMap((part, i) => part.filter((colour) => colour !== i)).length;
    for (let i = 0; i < 2400; i++) stage.step(told({ gone: SPRING / 60, speed: 0.5 }));
    expect(wrong()).toBeGreaterThan(10);
    // four in a pile, and each has one to a turn
    for (let i = 0; i < 6 * 210; i++) stage.step(told({ gone: SPRING / 60, speed: 1, right: true }));
    expect(wrong()).toBe(0);
  });

  it('is told of the first that goes wrong in a run, as it comes down, and of no other in it', () => {
    // the first run is of the first colour, and the second of the second
    expect(dropped(0.5, 5).out.map(({ jolted }) => jolted)).toEqual([true, false, false, false, false]);
    expect(dropped(0.5, 12).out.map(({ jolted }) => jolted)).toEqual([
      ...[true, false, false, false, false],
      ...[false, false, false, false, false],
      ...[true, false],
    ]);
    // one that is on a wall is as wrong as one that is in with the others
    expect(dropped(0, 7).out.map(({ jolted }) => jolted)).toEqual([true, false, false, false, false, true, false]);
    expect(dropped((id) => (id === 3 ? 0 : 0.16), 5).out.map(({ jolted }) => jolted)).toEqual([false, false, false, true, false]); // prettier-ignore
    // and not before it is down
    expect(dropped(0.5, 1, {}, SLIDES + DROPS - 0.05).out[0].jolted).toBe(false);
  });

  it('is heard as the last of a run goes down on its own, where all is well', () => {
    const rang = (b: number, n: number, heard = true) => dropped(b, n, { heard }).out.map((o) => o.rang);
    expect(rang(0.16, 7)).toEqual([false, false, false, false, true, false, false]);
    expect(rang(0.16, 5, false)).toEqual([false, false, false, false, false]);
    // in with the others, or on a wall
    expect(rang(0.5, 5)).toEqual([false, false, false, false, false]);
    expect(rang(0, 5)).toEqual([false, false, false, false, false]);
  });

  it('says what is amiss with the tub', () => {
    const act = new Sweets();
    expect(act.amiss()).toEqual([]);
    act.parts[2].push(2);
    expect(act.amiss()).toEqual(['the tub has more in it than it holds']);
    act.parts[2].pop();
    act.parts[1][4] = 3;
    expect(act.amiss()).toEqual(['there is a sweet of no colour']);
    act.parts[1][4] = 1;
    expect(act.amiss()).toEqual([]);
  });
});
