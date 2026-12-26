/** A sea serpent and the wave that goes down its back. */
import { describe, expect, it } from 'vitest';
import type { Cue } from '../../src/acts/act';
import { HUMPS, LATER, SERPENT, type Serpent } from '../../src/acts/serpent';
import type { StagePlan } from '../../src/level';
import { Stage } from '../../src/stage';
import { level, played, poses, SPRING, told } from '../staging';

const DT = 1 / 60;
const cue = (more: Partial<Cue>): Cue => ({
  a: 0,
  b: 0,
  red: 0,
  blue: 0,
  dt: DT,
  whole: false,
  half: false,
  right: false,
  heard: false,
  calm: false,
  ...more,
});
const serpent = () => SERPENT.act() as Serpent;
/** One that is told of each of these in turn, by how far the last wheel's half of it is before the spring's: whether it was knocked at each. */
const knocked = (outs: readonly number[]) => {
  const it = serpent();
  return outs.map((out) => {
    it.jolted = false;
    it.step(cue({ a: 3.2, b: 3.2 + out }));
    return it.jolted;
  });
};
/** How far one crank is after another, from no way round to all the way. */
const after = (it: Serpent, one: number, other: number) => {
  const by = it.round(one) - it.round(other);
  return by - Math.floor(by);
};

describe('a sea serpent', () => {
  it('has one wave down its back where the two keep time, and a little more than the whole of one', () => {
    let seen = 0;
    played('serpent', 1, 20, ({ act }, t) => {
      if (t < 4) return;
      seen++;
      const it = act as Serpent;
      for (let h = 1; h < HUMPS; h++) expect(after(it, h, h - 1)).toBeCloseTo(1 / 7, 2);
      expect(it.kinked).toBeLessThan(0.01);
      expect(it.loose).toBe(0);
    });
    expect(seen).toBeGreaterThan(900);
    expect(HUMPS).toBe(9);
    expect(HUMPS * LATER).toBeCloseTo(9 / 7, 9);
  });

  it('sends it from the head to the tail', () => {
    // whichever hump is highest, the one behind it is so a seventh of a beat later
    const it = serpent();
    for (let h = 1; h < HUMPS; h++) {
      const a = 5 - h * LATER;
      it.step(cue({ a, b: a }));
      expect(Math.cos(it.round(h) * Math.PI * 2)).toBeCloseTo(1, 9);
      it.step(cue({ a: a + LATER, b: a + LATER }));
      expect(Math.cos(it.round(h - 1) * Math.PI * 2)).toBeCloseTo(1, 9);
    }
  });

  it('has every other hump on the spring’s rods, its first and its last with them, and those between on the last wheel’s', () => {
    const it = serpent();
    it.step(cue({ a: 2.15, b: -0.4 }));
    expect(it.red).toBeCloseTo(0.15, 9);
    expect(it.blue).toBeCloseTo(0.6, 9);
    for (let h = 0; h < HUMPS; h++) {
      const by = (h % 2 ? 0.6 : 0.15) + h / 7;
      expect(it.round(h)).toBeCloseTo(by - Math.floor(by), 9);
      expect(it.round(h)).toBeGreaterThanOrEqual(0);
      expect(it.round(h)).toBeLessThan(1);
    }
    expect((HUMPS - 1) % 2).toBe(0);
  });

  it('is kinked by as much as the two are out of step, to either side', () => {
    const it = serpent();
    for (const [out, kinked] of [
      [0, 0],
      [0.1, 0.2],
      [-0.1, 0.2],
      [0.25, 0.5],
      [0.5, 1],
      [0.75, 0.5],
      [1, 0],
      [-3.9, 0.2],
    ]) {
      it.step(cue({ a: 7.3, b: 7.3 + out }));
      expect(it.kinked, `${out}`).toBeCloseTo(kinked, 9);
    }
  });

  it('has its back broken once when it is all but as far out as it can be, and not again until it has been half mended', () => {
    expect(knocked([0, 0.3, 0.39, 0.41, 0.5, 0.41])).toEqual([false, false, false, true, false, false]);
    expect(knocked([0.41, 0.26, 0.41])).toEqual([true, false, false]);
    expect(knocked([0.41, 0.24, 0.3, 0.41])).toEqual([true, false, false, true]);
    // at just so much it is not broken yet; and at just so much it is not mended
    const it = serpent(),
      knocks = [0.4, 0.45, 0.25, 0.45].map((b) => {
        it.jolted = false;
        it.step(cue({ b }));
        return it.jolted;
      });
    expect(knocks).toEqual([false, true, false, false]);
  });

  it('is found with its back broken, before anything has been told of it', () => {
    const at = level('serpent', 1, 1),
      stage = new Stage(at.rig as StagePlan, at);
    expect((stage.act as Serpent).kinked).toBe(1);
    expect([SERPENT.beat, ...SERPENT.worst]).toEqual([0, 0, 0.5]);
  });

  it('screws up its eyes in a moment when it is, has them shut until it is mended, and is half a second opening them', () => {
    const it = serpent(),
      goes = (out: number, seconds: number) => {
        const all: number[] = [];
        for (let i = 0; i < Math.round(seconds / DT); i++) {
          it.step(cue({ b: out }));
          all.push(it.shut);
        }
        return all;
      };
    expect(Math.max(...goes(0.39, 1))).toBe(0);
    const shuts = goes(0.45, 0.2);
    expect(shuts[2]).toBeCloseTo((3 * DT) / 0.12, 9);
    expect(shuts[6]).toBeLessThan(1);
    expect(shuts[8]).toBe(1);
    // and has them shut for as long as it is not yet mended
    expect(Math.min(...goes(0.26, 2))).toBe(1);
    const opens = goes(0.1, 1);
    expect(opens[14]).toBeCloseTo(1 - (15 * DT) / 0.5, 9);
    expect(opens[28]).toBeGreaterThan(0);
    expect(opens[31]).toBe(0);
    expect(Math.min(...opens)).toBe(0);
  });

  it('hangs in pieces once it is broken, though its humps may pass each other by, until all is well', () => {
    const it = serpent(),
      goes = (more: Partial<Cue>, seconds: number) => {
        for (let i = 0; i < Math.round(seconds / DT); i++) it.step(cue(more));
        return it.loose;
      };
    // out of step, and not so far that anything is broken
    expect(goes({ b: 0.39 }, 1)).toBe(0);
    expect(goes({ b: 0.45 }, 0.05)).toBeCloseTo(0.05 / 0.15, 9);
    expect(goes({ b: 0.45 }, 0.2)).toBe(1);
    expect(goes({ b: 0 }, 5)).toBe(1);
    // and is put together in less than a second, whatever its humps are doing
    expect(goes({ b: 0, right: true }, 0.4)).toBeCloseTo(0.5, 9);
    expect(goes({ b: 0.45, right: true }, 0.2)).toBeCloseTo(0.25, 9);
    expect(goes({ b: 0, right: true }, 1)).toBe(0);
  });

  it('is whole from the first where it is found right, and in pieces in a moment where it is not', () => {
    const at = level('serpent', 1, 1),
      first = (speed: number) => {
        const stage = new Stage(at.rig as StagePlan, at);
        stage.step(told({ gone: 0, speed, right: speed === 1, atOnce: true }));
        for (let i = 0; i < 12; i++) stage.step(told({ gone: SPRING / 60, speed, right: speed === 1 }));
        return (stage.act as Serpent).loose;
      };
    expect(first(1)).toBe(0);
    for (const speed of [0, 0.5, -1]) expect(first(speed), `${speed}`).toBe(1);
  });

  it('blinks once to a wave where all is well, as its head goes furthest back', () => {
    const it = serpent(),
      // its head goes as its last hump does, and is furthest back where that is three quarters of the way round
      at = (round: number, right: boolean) => {
        const a = 4 + round - (HUMPS - 1) * LATER;
        it.step(cue({ a, b: a, right }));
        return it.shut;
      };
    for (const u of [0, 0.3, 0.6, 0.69, 0.8, 0.95]) expect(at(u, true), `${u}`).toBeCloseTo(0, 9);
    expect(at(0.71, true)).toBeCloseTo(0.5, 6);
    expect(at(0.74, true)).toBeCloseTo(1, 9);
    expect(at(0.775, true)).toBeCloseTo(0.5, 6);
    expect(at(0.74, false)).toBe(0);
    // and one that is hurt has them shut whatever it is told
    for (let i = 0; i < 20; i++) it.step(cue({ a: 4, b: 4.5, right: true }));
    expect(it.shut).toBe(1);
  });

  it('is hurt again and again at a speed that is wrong, and looks about it between', () => {
    for (const speed of [0, 0.5, 2, -1]) {
      const all = poses('serpent', speed, ({ act }) => (act as Serpent).shut, 40);
      expect(Math.max(...all), `${speed}`).toBe(1);
      expect(all.filter((w) => w === 0).length, `${speed}`).toBeGreaterThan(300);
    }
  });

  it('is heard as each wave begins, where it is to be heard', () => {
    const it = serpent(),
      rang = (heard: boolean, whole: boolean) => {
        it.step(cue({ heard, whole }));
        return it.rang;
      };
    expect([rang(true, true), rang(true, false), rang(false, true), rang(false, false)]).toEqual([
      true,
      false,
      false,
      false,
    ]);
  });

  it('shuts its eyes with less motion asked for as well, and is not shaken', () => {
    const at = level('serpent', 1, 1),
      stage = new Stage(at.rig as StagePlan, at);
    let most = 0;
    for (let i = 0; i < 3000; i++) {
      stage.step(told({ gone: SPRING / 60, speed: 0.5, calm: true }));
      expect(stage.jolt).toBe(0);
      most = Math.max(most, (stage.act as Serpent).shut);
    }
    expect(most).toBe(1);
  });

  it('says what is amiss with it, and only then', () => {
    const it = serpent();
    expect(it.amiss()).toEqual([]);
    for (const v of [0, 1]) {
      it.kinked = it.loose = it.shut = v;
      expect(it.amiss()).toEqual([]);
    }
    for (const v of [-0.01, 1.01, NaN]) {
      it.kinked = v;
      it.shut = 0;
      expect(it.amiss()).toEqual([`the serpent is ${v} out of step with itself`]);
      it.kinked = 0;
      it.loose = v;
      expect(it.amiss()).toEqual([`the serpent's back is ${v} in pieces`]);
      it.loose = 0;
      it.shut = v;
      expect(it.amiss()).toEqual([`the serpent's eyes are ${v} shut`]);
    }
  });
});
