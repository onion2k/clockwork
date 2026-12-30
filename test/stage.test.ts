/** The rigs that are a stage with two players on it, one of them the spring's and the other the last wheel's. */
import { describe, expect, it } from 'vitest';
import { AXLES, isStage, STAGES, TURNED, type StageKind, type StagePlan } from '../src/level';
import { LEVELS } from '../src/levels';
import { KINDS, lift, Stage } from '../src/stage';
import { level, played, SPRING, told, TURN } from './staging';

/** Where the two of each are most in each other's way, and how many times in a beat it is heard. */
const EACH: Record<StageKind, { worst: readonly [number, number]; heard: number }> = {
  smiths: { worst: [0, 0], heard: 2 },
  cuckoo: { worst: [0, 0.5], heard: 1 },
  frog: { worst: [0, 0.75], heard: 1 },
  seals: { worst: [0.5, 0.5], heard: 2 },
  bears: { worst: [0, 0.62], heard: 2 },
  serpent: { worst: [0, 0.5], heard: 1 },
  boat: { worst: [0, 0.5], heard: 1 },
  mouse: { worst: [0, 0.5], heard: 1 },
  sweets: { worst: [0, 0.5], heard: 3 },
  horse: { worst: [0, 0.5], heard: 2 },
};

describe('the plan of a stage', () => {
  it('is read, and gives the speed at which the two keep time, whichever way round', () => {
    for (const kind of STAGES) {
      expect(level(kind, 1, 1).rig).toMatchObject({ kind, at: [4, 3], flip: false });
      expect(level(kind, -1, 1).rig?.kind).toBe(kind);
    }
    // two beats to a turn of the spring, and a wheel that goes twice for each of its turns once to a turn of its own
    expect(level('smiths', 2, 1, { last: [6, 6] }).rig).toBeTruthy();
    expect(level('smiths', -1, 3, { spring: [6, 12], beats: [4, 6], last: [12, 12] }).rig).toBeTruthy();
    expect(level('smiths', 1, 1, { flip: true }).rig).toMatchObject({ flip: true });
  });

  it('is refused by name where it will not do', () => {
    const bad = (more: object, why: RegExp) => {
      expect(() => level('smiths', 1, 1, more), JSON.stringify(more)).toThrow(why);
    };
    bad({ last: [6, 6] }, /level staged: its rig wants 2\/1 .*1\/1/);
    bad({ at: [4] }, /nowhere/);
    bad({ at: [4, NaN] }, /nowhere/);
    bad({ at: [NaN, 4] }, /nowhere/);
    bad({ at: [4, 4, 4] }, /nowhere/);
    bad({ spring: [5, 6] }, /teeth/);
    bad({ last: [6, 5.5] }, /teeth/);
    bad({ last: [6, 5] }, /teeth/);
    bad({ last: [6] }, /teeth/);
    bad({ beats: [0, 1] }, /beats/);
    bad({ beats: [1, 1.5] }, /beats/);
    bad({ beats: [1] }, /beats/);
    bad({ beats: [1, 0] }, /beats/);
    bad({ beats: [1, 1, 1] }, /beats/);
    bad({ flip: 1 }, /flip/);
    // a rope goes round once for each time it comes by
    expect(() => level('frog', 1, 1, { beats: [2, 2] })).toThrow(/rope/);
    // and what is worked by shafts goes round with them
    for (const kind of STAGES) {
      expect(TURNED.includes(kind), kind).toBe(KINDS[kind].lift === undefined);
      for (const beats of [
        [2, 2],
        [1, 2],
      ] as const)
        if (TURNED.includes(kind)) expect(() => level(kind, 1, 1, { beats, last: [12, 12] }), kind).toThrow(/shafts/);
    }
    expect(level('smiths', 1, 1, { beats: [2, 2] }).rig).toBeTruthy();
  });

  it('has its two axles apart, and each under its own player', () => {
    for (const kind of STAGES) {
      const [[ax, ay], [bx, by]] = AXLES[kind];
      expect(Math.hypot(ax - bx, ay - by)).toBeGreaterThan(1.3);
    }
  });
});

describe('what keeps time on a stage', () => {
  it('is a beat of the one to a beat of the other at the right speed, and at no other', () => {
    for (const kind of STAGES)
      for (const speed of [1, 0.5, 2, -1, 0, 1.5]) {
        const all: [number, number][] = [];
        const stage = played(kind, speed, 6 * (TURN / SPRING), (s) => all.push([s.a, s.b]));
        // over the last turn, when whatever there is to settle has been
        const [a, b] = all[Math.round(5 * (TURN / SPRING) * 60)];
        expect(stage.a - a, kind).toBeCloseTo(2, 1);
        expect(stage.b - b, `${kind} at ${speed}`).toBeCloseTo(2 * speed, 1);
        const out = stage.b - stage.a - KINDS[kind].beat;
        if (speed === 1) expect(out - Math.round(out), kind).toBeCloseTo(0, 6);
      }
  });

  it('is come into in a moment, and at once where the plate was found right', () => {
    const at = level('frog', 1, 1),
      off = (s: Stage) => {
        const o = s.b - s.a - KINDS.frog.beat;
        return Math.abs(o - Math.round(o));
      };
    const eased = new Stage(at.rig as StagePlan, at),
      there = new Stage(at.rig as StagePlan, at);
    eased.step(told({ gone: 1 / 60, speed: 1, right: true }));
    there.step(told({ gone: 0, speed: 1, right: true, atOnce: true }));
    expect(off(there)).toBeCloseTo(0, 9);
    expect(off(eased)).toBeGreaterThan(0.02);
    for (let i = 0; i < 90; i++) eased.step(told({ gone: 1 / 60, speed: 1, right: true }));
    expect(off(eased)).toBeLessThan(0.005);
  });

  it('does not go where the spring does not', () => {
    for (const kind of STAGES) {
      const stage = played(kind, 0.5, 3),
        was = [stage.a, stage.b];
      stage.step(told({ gone: 0, speed: 0 }));
      expect([stage.a, stage.b]).toEqual(was);
    }
  });

  it('goes the other way round for a level whose last wheel should, and forward all the same', () => {
    const at = level('smiths', -1, 1),
      stage = new Stage(at.rig as StagePlan, at);
    for (let i = 0; i < 300; i++) stage.step(told({ gone: SPRING / 60, speed: -1 }));
    expect(stage.b - KINDS.smiths.worst[1]).toBeCloseTo((300 * SPRING) / 60 / TURN / 0.5, 2);
  });
});

describe('where the two are brought to', () => {
  const plan = (kind: StageKind) => {
    const at = level(kind, 1, 1);
    return new Stage(at.rig as StagePlan, at);
  };
  /** How far out of step the second is, with its sign. */
  const out = (s: Stage) => {
    const o = s.b - s.a - KINDS[s.kind].beat;
    return o - Math.round(o);
  };

  it('counts the beats to a turn of each, whatever they are', () => {
    const at = level('smiths', 3, 2, { spring: [12, 12], last: [6, 6], beats: [3, 2] }),
      stage = new Stage(at.rig as StagePlan, at);
    for (let i = 0; i < 600; i++) stage.step(told({ gone: TURN / 600, speed: 1.5, right: true, atOnce: true }));
    expect(stage.a).toBeCloseTo(3, 6);
    expect(stage.b - 3 - KINDS.smiths.beat).toBeCloseTo(Math.round(stage.b - 3 - KINDS.smiths.beat), 6);
  });

  it('goes by the beats there are to a turn of its cam, where they are more than one', () => {
    const at = level('smiths', 3, 2, { spring: [12, 12], last: [6, 6], beats: [3, 2] }),
      stage = new Stage(at.rig as StagePlan, at),
      { a, b } = stage;
    // a hundredth of a turn of the spring, with the last wheel going round twice as fast as it does, and too soon to settle
    stage.step(told({ gone: TURN / 100, speed: 2, dt: 0 }));
    expect(stage.a - a).toBeCloseTo(0.03, 9);
    expect(stage.b - b).toBeCloseTo(0.04, 9);
  });

  it('is come nearer to by the same share of what is left in each step, and never gone past', () => {
    for (const kind of STAGES) {
      const stage = plan(kind);
      stage.b = KINDS[kind].beat + 0.3;
      stage.step(told({ gone: 1e-9, speed: 1, right: true }));
      expect(out(stage), kind).toBeCloseTo(0.3 * Math.exp(-4 / 60), 5);
    }
  });

  it('is the worst of it where all is not well: each comes to be where the other is most in its way', () => {
    for (const kind of STAGES)
      for (const [speed, under] of [
        [0, 1],
        [0.5, 2],
        [-1 / 3, 3],
        [2, 1],
        [1.25, 4],
      ])
        for (const [a, b] of [
          [0, 0],
          [0.2, 0.7],
          [3.7, 1.1],
          [5.45, -2.3],
        ]) {
          const stage = plan(kind);
          stage.a = a;
          stage.b = b;
          stage.step(told({ speed, atOnce: true }));
          // by the shortest way: there are as many places for it in a beat as the figure under the speed
          expect(Math.abs(stage.b - b), `${kind} at ${speed}`).toBeLessThanOrEqual(0.5 / under + 1e-9);
          const [first, second] = EACH[kind].worst,
            // where the second is each time the first comes round to its worst
            there = Array.from({ length: under }, (_, i) => {
              const v = stage.b + speed * (Math.floor(a) + 1 + i + first - a) - second;
              return Math.abs(v - Math.round(v));
            });
          expect(Math.min(...there), `${kind} at ${speed}`).toBeCloseTo(0, 6);
        }
  });

  it('is somewhere wrong before anything has been told, with nothing knocked and nothing heard', () => {
    for (const kind of STAGES) {
      const { a, b, rang, jolt, jolted } = plan(kind);
      expect([a, b, rang, jolt, jolted]).toEqual([0, EACH[kind].worst[1], false, 0, false]);
    }
  });
});

describe('what each does right and wrong', () => {
  it('has nothing go wrong at the right speed once it is in step, and something at every other', () => {
    for (const kind of STAGES) {
      let wrong = 0;
      played(kind, 1, 40, (s, t) => {
        if (t > 4) wrong += s.jolted ? 1 : 0;
      });
      expect(wrong, kind).toBe(0);
      for (const speed of [0.5, 2, -1, 0.25, 1.5, 3, 1 / 3, -0.5]) {
        let jolts = 0;
        played(kind, speed, 60, (s) => (jolts += s.jolted ? 1 : 0));
        expect(jolts, `${kind} at ${speed}`).toBeGreaterThan(2);
      }
    }
  });

  it('has nothing go wrong and is heard on every level that has one, at the pace it is turned there', () => {
    // the sweets were once geared to go twice as fast as they can slide, so that the last of each run went on the floor with all of it right
    const staged = LEVELS.filter((l) => l.rig && isStage(l.rig));
    expect(new Set(staged.map((l) => l.rig!.kind))).toEqual(new Set(STAGES));
    for (const at of staged) {
      const stage = new Stage(at.rig as StagePlan, at),
        { n, d } = at.dials[0].want;
      let wrong = 0,
        rang = 0;
      for (let t = 0; t < 40; t += 1 / 60) {
        stage.step(told({ gone: SPRING / 60, speed: n / d, right: true, lit: t > 4 }));
        if (t <= 4) continue;
        wrong += stage.jolted ? 1 : 0;
        rang += stage.rang ? 1 : 0;
      }
      expect(wrong, at.id).toBe(0);
      expect(rang, at.id).toBeGreaterThan(5);
    }
  });

  it('is heard for each blow, call, jump and toss while it is lit, and never else', () => {
    for (const kind of STAGES) {
      const at = level(kind, 1, 1),
        stage = new Stage(at.rig as StagePlan, at);
      let rang = 0;
      const beats = (n: number, lit: boolean) => {
        rang = 0;
        for (let i = 0; i < n * 200; i++) {
          stage.step(told({ gone: TURN / 400, speed: 1, right: true, lit, atOnce: true }));
          rang += stage.rang ? 1 : 0;
        }
        return rang;
      };
      // and a little over, so that no beat falls where the counting does
      expect(beats(3.1, false), kind).toBe(0);
      expect(beats(10, true), kind).toBe(10 * EACH[kind].heard);
      played(kind, 0.5, 20, (s) => {
        expect(s.rang).toBe(false);
      });
    }
  });

  it('is told of a knock once, and what was knocked is still in a moment', () => {
    for (const kind of STAGES) {
      let since = -1,
        knocks = 0,
        before = false;
      played(kind, 0.5, 40, ({ jolted, jolt }) => {
        expect(before && jolted, kind).toBe(false);
        before = jolted;
        if (jolted) {
          since = 0;
          knocks++;
        } else if (since >= 0) since++;
        if (since < 0) return;
        const left = Math.exp((-6 * since) / 60);
        expect(jolt).toBeCloseTo(left < 0.01 ? 0 : left, 9);
        if (left < 0.01) expect(jolt).toBe(0);
      });
      expect(knocks, kind).toBeGreaterThan(2);
    }
  });

  it('is still at once when less motion comes to be asked for', () => {
    const at = level('smiths', 1, 1),
      stage = new Stage(at.rig as StagePlan, at);
    for (let i = 0; i < 2000 && !stage.jolt; i++) stage.step(told({ gone: SPRING / 60, speed: 0.5 }));
    expect(stage.jolt).toBe(1);
    stage.step(told({ gone: SPRING / 60, speed: 0.5, calm: true }));
    expect(stage.jolt).toBe(0);
  });

  it('does not shake with less motion asked for', () => {
    for (const kind of STAGES) {
      const at = level(kind, 1, 1),
        stage = new Stage(at.rig as StagePlan, at);
      for (let i = 0; i < 3000; i++) {
        stage.step(told({ gone: SPRING / 60, speed: 0.5, calm: true }));
        expect(stage.jolt).toBe(0);
      }
    }
  });

  it('never has anything in it that is not a number, or out of its range, at any speed', () => {
    for (const kind of STAGES)
      for (const speed of [0, 1, -7, 12, 0.01])
        played(kind, speed, 20, ({ act }) => {
          for (const v of [act.red, act.blue]) {
            expect(v).toBeGreaterThanOrEqual(0);
            expect(v).toBeLessThanOrEqual(1);
          }
          expect(act.amiss()).toEqual([]);
        });
  });
});

describe('the lift of a cam', () => {
  it('has each player where it should be at each moment of its part', () => {
    const at = (kind: StageKind, half: 0 | 1, ...beats: number[]) => beats.map((u) => lift(kind, half, u));
    const near = (got: number[], ...wanted: number[]) => {
      wanted.forEach((v, i) => {
        expect(got[i]).toBeCloseTo(v, 6);
      });
    };
    // up slowly, held, and let drop
    near(at('smiths', 0, 0, 0.08, 0.43, 0.8, 0.86, 0.93), 0, 0, 0.5, 1, 1, 0.75);
    near(at('cuckoo', 0, 0, 0.14, 0.2, 0.74, 0.8, 0.86), 0, 0.5, 1, 1, 0.5, 0);
    near(at('cuckoo', 1, 0.25, 0.315, 0.38, 0.58, 0.645, 0.71), 0, 0.5, 1, 1, 0.5, 0);
    // the rope is lowest at the whole beat, and the frog is thrown at its own
    near(at('frog', 0, 0, 0.25, 0.5, 0.75), 0, 0.5, 1, 0.5);
    near(at('frog', 1, 0, 0.03, 0.07, 0.14, 0.2, 0.6), 0, 0.5, 1, 0.5, 0, 0);
    near(at('seals', 0, 0, 0.08, 0.16, 0.5, 0.92), 1, 0.5, 0, 0, 0.5);
  });

  it('is what its rim is cut to: from nought to one, joined where a beat ends; and there is none under what is turned', () => {
    for (const kind of STAGES.filter((k) => KINDS[k].lift))
      for (const half of [0, 1] as const) {
        const all = Array.from({ length: 1000 }, (_, i) => lift(kind, half, i / 1000));
        expect(Math.min(...all)).toBeGreaterThanOrEqual(0);
        expect(Math.max(...all)).toBeLessThanOrEqual(1);
        expect(Math.max(...all), `${kind} ${half}`).toBeCloseTo(1, 1);
        expect(lift(kind, half, 0.9999)).toBeCloseTo(lift(kind, half, 0), 1);
        // the same however many beats have gone by, and however few
        expect(lift(kind, half, -2.7)).toBeCloseTo(lift(kind, half, 0.3), 9);
      }
  });
});
