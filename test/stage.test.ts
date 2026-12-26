/** The rigs that are a stage with two players on it, one of them the spring's and the other the last wheel's. */
import { describe, expect, it } from 'vitest';
import { AXLES, readLevel, type StageKind, type StagePlan } from '../src/level';
import { BEAT, HOLD, lift, Stage, type StagePose } from '../src/stage';
import type { Told } from '../src/rig';

const TURN = Math.PI * 2,
  /** How fast the spring goes. */
  SPRING = 0.9;
const STAGES: StageKind[] = ['smiths', 'cuckoo', 'frog', 'seals'];

/** A level whose last wheel should go at `n/d`, and has this stage for it. */
const level = (kind: StageKind, n: number, d: number, more: Partial<StagePlan> = {}) =>
  readLevel({
    id: 'staged',
    name: 'Staged',
    holes: [
      [0, 0],
      [0, 6],
      [0, 3],
    ],
    dials: [{ hole: 1, want: { n, d }, tier: 0, size: 1 }],
    middle: [2, 3],
    tray: { kind: 'parts', sizes: [1] },
    rig: { kind, scale: 1, at: [4, 3], spring: [12, 6], last: [12, 6], beats: [1, 1], ...more },
  });

/** The stage of a level played for so long with its last wheel at this speed; `each` is told of every step of it. */
function played(
  kind: StageKind,
  speed: number,
  seconds: number,
  each: (s: Stage, t: number) => void = () => undefined,
) {
  const at = level(kind, 1, 1),
    stage = new Stage(at.rig as StagePlan, at);
  const right = speed === 1;
  for (let t = 0; t < seconds; t += 1 / 60) {
    stage.step(told({ gone: SPRING / 60, speed, right, lit: right && t > 3 }));
    each(stage, t);
  }
  return stage;
}
const told = (more: Partial<Told>): Told => ({
  gone: 0,
  speed: 0,
  dt: 1 / 60,
  right: false,
  lit: false,
  atOnce: false,
  calm: false,
  ...more,
});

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
        const out = stage.b - stage.a - BEAT[kind];
        if (speed === 1) expect(out - Math.round(out), kind).toBeCloseTo(0, 6);
      }
  });

  it('is come into in a moment, and at once where the plate was found right', () => {
    const at = level('frog', 1, 1),
      off = (s: Stage) => {
        const o = s.b - s.a - BEAT.frog;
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
    expect(stage.b - HOLD.smiths).toBeCloseTo((300 * SPRING) / 60 / TURN / 0.5, 2);
    expect(stage.ways).toEqual([-1, 1]);
  });
});

describe('where the two are brought to', () => {
  const plan = (kind: StageKind) => {
    const at = level(kind, 1, 1);
    return new Stage(at.rig as StagePlan, at);
  };
  /** How far out of step the second is, with its sign. */
  const out = (s: Stage) => {
    const o = s.b - s.a - BEAT[s.kind];
    return o - Math.round(o);
  };

  it('counts the beats to a turn of each, whatever they are', () => {
    const at = level('smiths', 3, 2, { spring: [12, 12], last: [6, 6], beats: [3, 2] }),
      stage = new Stage(at.rig as StagePlan, at);
    for (let i = 0; i < 600; i++) stage.step(told({ gone: TURN / 600, speed: 1.5, right: true, atOnce: true }));
    expect(stage.a).toBeCloseTo(3, 6);
    expect(stage.b - 3 - BEAT.smiths).toBeCloseTo(Math.round(stage.b - 3 - BEAT.smiths), 6);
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
      stage.b = BEAT[kind] + 0.3;
      stage.step(told({ gone: 1e-9, speed: 1, right: true }));
      expect(out(stage), kind).toBeCloseTo(0.3 * Math.exp(-4 / 60), 5);
    }
  });

  it('is the worst of it where all is not well: each comes to be where the other is most in its way', () => {
    const worst = { smiths: [0, 0], cuckoo: [0, 0.5], frog: [0, 0.75], seals: [0.5, 0.5] } as const;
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
          const [first, second] = worst[kind],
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
      const { a, b, rang, jolt, sparks, pose } = plan(kind);
      expect([a, b, rang, jolt, sparks]).toEqual([0, HOLD[kind], false, 0, Infinity]);
      expect(pose.ball).toEqual({ live: true, x: -1, y: 0 });
      expect(pose.down).toBe(0);
    }
    expect([plan('frog').jolted, plan('seals').jolted]).toEqual([false, false]);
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
      // two smiths and two seals to a beat, and one cuckoo and one frog
      expect(beats(10, true), kind).toBe(kind === 'smiths' || kind === 'seals' ? 20 : 10);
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

  const poses = (kind: StageKind, speed: number, seconds = 60) => {
    const out: (StagePose & { a: number; b: number })[] = [];
    played(kind, speed, seconds, (s) => out.push({ ...s.pose, ball: { ...s.pose.ball }, a: s.a, b: s.b }));
    return out;
  };

  it('a hammer is never through the other: where both are down the one is on top', () => {
    for (const speed of [1, 0.5, 2, -1, 1.5])
      for (const { red, blue } of poses('smiths', speed)) expect(Math.max(red, blue)).toBeGreaterThanOrEqual(0.3);
    // and at the right speed each comes all the way down
    const late = poses('smiths', 1).slice(300);
    expect(Math.min(...late.map((p) => p.red))).toBeCloseTo(0, 2);
    expect(Math.min(...late.map((p) => p.blue))).toBeCloseTo(0, 2);
  });

  it('of two hammers that meet, the one that comes to it last is on top till they part, and it sparks once', () => {
    let tops = '';
    for (const speed of [0.5, 2, -1, 1.5]) {
      let top: 'red' | 'blue' | null = null,
        since = 0,
        // they are found together as the level opens, with nothing told of it
        found = true;
      played('smiths', speed, 60, ({ a, b, pose, sparks, jolted }) => {
        const red = lift('smiths', 0, a),
          blue = lift('smiths', 1, b);
        if (red >= 0.3 || blue >= 0.3) {
          expect([pose.red, pose.blue]).toEqual([red, blue]);
          top = null;
          found = false;
          return;
        }
        if (!top) {
          top = red > blue ? 'red' : 'blue';
          tops += top;
          since = 0;
          if (!found) expect(jolted).toBe(true);
        } else since += 1 / 60;
        if (!found) expect(sparks).toBeCloseTo(since, 6);
        expect(pose[top]).toBe(0.3);
        expect(top === 'red' ? pose.blue : pose.red).toBe(top === 'red' ? blue : red);
      });
    }
    expect(tops).toMatch(/red/);
    expect(tops).toMatch(/blue/);
  });

  it('a hammer sparks as it comes down on the anvil, and not as it lies there', () => {
    const at = level('smiths', 1, 1),
      stage = new Stage(at.rig as StagePlan, at);
    let blows = 0;
    for (let i = 0; i < 2000; i++) {
      stage.step(told({ gone: TURN / 400, speed: 1, right: true, atOnce: true }));
      if (stage.sparks) continue;
      blows++;
      expect(Math.min(stage.pose.red, stage.pose.blue)).toBeLessThan(0.02);
    }
    expect(blows).toBe(20);
  });

  it('a cuckoo is never through its door: out past it only while it stands open', () => {
    let out = 0,
      held = 0;
    for (const speed of [1, 0.5, 2, -1, 1.5, 0.25])
      for (const { red, blue } of poses('cuckoo', speed)) {
        if (blue > 0.4) {
          out++;
          expect(red).toBeGreaterThanOrEqual(0.5);
        }
        if (blue > 0.25 && blue < 0.4 && red < 0.5) held++;
      }
    expect(out).toBeGreaterThan(100);
    expect(held).toBeGreaterThan(100);
  });

  it('a cuckoo goes no faster than it flies, does not open a door from within, and holds one it is out of', () => {
    for (const speed of [1, 0.5, 2, -1, 1.5, 0.25, 9]) {
      let was = 0,
        holding = 0;
      played('cuckoo', speed, 60, ({ a, pose: { red, blue } }) => {
        const open = lift('cuckoo', 0, a);
        expect(Math.abs(blue - was)).toBeLessThanOrEqual(9 / 60 + 1e-9);
        // from behind a door that is not half open it comes as far as the door
        if (was <= 0.38 && open < 0.5) expect(blue).toBeLessThanOrEqual(0.33 + 1e-9);
        if (blue <= 0.38) expect(red).toBe(open);
        else if (open < 0.5) {
          holding++;
          expect(red).toBe(0.5);
        }
        was = blue;
      });
      if (speed === 0.5) expect(holding).toBeGreaterThan(20);
      if (speed === 1) expect(holding).toBeLessThan(40);
    }
  });

  it('a frog that is knocked down lies for half a second, and is up in as little again', () => {
    let since = -1,
      falls = 0;
    played('frog', 0, 40, ({ jolted, pose: { down } }) => {
      if (jolted) {
        since = 0;
        falls++;
      } else if (since >= 0) since += 1 / 60;
      if (since < 0 || since > 0.86) expect(down).toBe(0);
      else if (since < 0.49) expect(down).toBe(1);
      else if (since > 0.55 && since < 0.8) {
        expect(down).toBeGreaterThan(0);
        expect(down).toBeLessThan(1);
      }
    });
    expect(falls).toBeGreaterThan(5);
  });

  it('a frog is over the rope when it comes by, or is knocked down by it and gets up again', () => {
    const right = poses('frog', 1).slice(300);
    expect(right.every((p) => p.down === 0)).toBe(true);
    for (const { a, blue } of right) if (Math.abs(a - Math.round(a)) < 0.02) expect(blue).toBeGreaterThan(0.5);
    const still = poses('frog', 0.5);
    expect(still.some((p) => p.down > 0.9)).toBe(true);
    expect(still.some((p) => p.down === 0)).toBe(true);
    for (const p of still) if (p.down > 0) expect(p.blue).toBe(0);
  });

  it('a ball goes from the one seal to the other and back, or is dropped on the floor and another begun', () => {
    for (const { ball, a } of poses('seals', 1).slice(300)) {
      expect(ball.live).toBe(true);
      const u = a - Math.floor(a);
      // on the red one's nose at a whole beat, and on the blue one's half way to the next
      if (u < 0.01 || u > 0.99) expect(Math.abs(ball.x + 1)).toBeLessThan(0.1);
      if (Math.abs(u - 0.5) < 0.01) expect(Math.abs(ball.x - 1)).toBeLessThan(0.1);
      // up and over by the same arc each way
      const t = (2 * u) % 1;
      expect(ball.y).toBeCloseTo(4 * t * (1 - t), 9);
      expect(ball.x).toBeCloseTo(u < 0.5 ? 4 * u - 1 : 3 - 4 * u, 9);
    }
    const missed = poses('seals', 0.5);
    expect(missed.some(({ ball }) => ball.live && ball.y < -0.5)).toBe(true);
    for (const { ball } of missed) expect(ball.y).toBeGreaterThanOrEqual(-1);
  });

  it('a ball that is missed falls past the seal, comes half as fast off the floor, and is still', () => {
    let since = -1,
      misses = 0;
    const lands = Math.sqrt(1 / 3);
    played('seals', 0, 40, ({ a, jolted, pose: { ball } }) => {
      if (jolted) {
        since = 0;
        misses++;
      }
      if (a - Math.floor(a) < 0.5) since = -1;
      if (since < 0) return;
      since += 1 / 60;
      expect(ball.x).toBeCloseTo(1 + since / 2, 6);
      if (since < lands) expect(ball.y).toBeCloseTo(-3 * since ** 2, 6);
      else if (since < 2 * lands) {
        // off the floor at half of what it came down with, and so up a quarter of the way
        const t = (since - lands) / lands;
        expect(ball.y).toBeCloseTo(-1 + t * (1 - t), 6);
      } else expect(ball.y).toBe(-1);
    });
    expect(misses).toBeGreaterThan(5);
  });

  it('is only itself with less motion asked for: nothing shakes, flies or tumbles', () => {
    for (const kind of STAGES) {
      const at = level(kind, 1, 1),
        stage = new Stage(at.rig as StagePlan, at);
      for (let i = 0; i < 3000; i++) {
        stage.step(told({ gone: SPRING / 60, speed: 0.5, calm: true }));
        expect([stage.jolt, stage.sparks < 0.4, stage.pose.down]).toEqual([0, false, 0]);
      }
    }
  });

  it('never has anything in it that is not a number, or out of its range, at any speed', () => {
    for (const kind of STAGES)
      for (const speed of [0, 1, -7, 12, 0.01])
        for (const { red, blue, down, ball } of poses(kind, speed, 20)) {
          for (const v of [red, blue, down]) {
            expect(v).toBeGreaterThanOrEqual(0);
            expect(v).toBeLessThanOrEqual(1);
          }
          expect(Number.isFinite(ball.x + ball.y)).toBe(true);
        }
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

  it('is what its rim is cut to: from nought to one, joined where a beat ends', () => {
    for (const kind of STAGES)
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
