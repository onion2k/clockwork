/** What a level's rig does: the gearing of it, that it is in step at the speed its level asks for and at no other, and what is seen of a wrong one. */
import { describe, expect, it } from 'vitest';
import {
  isDrawn,
  readLevel,
  rigWants,
  sameFraction,
  STAGES,
  turnsOf,
  type CakesPlan,
  type StageKind,
  type Step,
  type TrainsPlan,
  isTrio,
  isTurner,
  trioWants,
} from '../src/level';
import type { Stage } from '../src/stage';
import { LEVELS } from '../src/levels';
import { SPRING_SPEED } from '../src/motion';
import { LINK } from '../src/chain';
import { alongRun, CAKE, CAR, meshed, PUFFS, Rig, type Cherry, type TwoTrains } from '../src/rig';
import { UNIT } from '../src/view';
import { inWell } from '../src/well';
import type { Draughtsman } from '../src/draughtsman';
import type { Drawing } from '../src/drawing';
import { checkRig } from '../src/invariants';
import { contentOf } from './plates';
import { DT, newGame } from './helpers';

const TURN = Math.PI * 2;
const chain = (from: number, to: number, at: [number, number]): Step => ({ by: 'chain', from, to, at });
const teeth = (from: number, to: number, at: [number, number]): Step => ({ by: 'teeth', from, to, at });

/** A belt to the right of the spring, and hands over it on an axle that the last wheel turns by a chain. */
const CAKES: CakesPlan = {
  kind: 'cakes',
  scale: 1,
  hands: 6,
  apart: 3,
  sprocket: 12,
  long: 9,
  belt: [chain(12, 8, [3, 0])],
  star: [chain(16, 8, [4, 2.6])],
};
/** Two rings: one with a wheel in its teeth on a chain from the spring, and one with one on a chain from the last wheel. */
const TRAINS: TrainsPlan = {
  kind: 'trains',
  scale: 1,
  red: [chain(16, 8, [3, -1.5]), teeth(8, 16, [3, 0])],
  blue: [chain(8, 8, [3, 2.58]), teeth(8, 16, [3, 1.08])],
};
const level = (rig: unknown, n: number, d: number) =>
  readLevel({
    id: 'rigged',
    name: 'Rigged',
    holes: [
      [0, 0],
      [0, 6],
      [0, 3],
    ],
    dials: [{ hole: 1, want: { n, d }, tier: 1, size: 1 }],
    middle: [2, 3],
    tray: { kind: 'parts', sizes: [2] },
    rig,
  });
const HALF = () => level(CAKES, -1, 2),
  TWICE = () => level(TRAINS, -2, 1);

/** A rig on a level, with its last wheel at this speed for so long, against the spring's. */
class Run {
  readonly rig = new Rig();
  spring = 0;
  solvedFor = -1;
  constructor(readonly level: ReturnType<typeof HALF>) {
    this.rig.opened(level);
  }
  get cakes() {
    return this.rig.cakes!;
  }
  get trains() {
    return this.rig.trains!;
  }
  go(speed: number, seconds: number, each: () => void = () => {}) {
    const { n, d } = this.level.dials[0].want;
    for (let t = 0; t < seconds; t += DT) {
      this.spring += SPRING_SPEED * DT;
      this.solvedFor = Math.abs(speed - n / d) < 1e-9 ? Math.max(0, this.solvedFor + DT) : -1;
      this.rig.step(DT, this.spring, speed, this.solvedFor);
      each();
    }
    return this;
  }
}

describe('the gearing', () => {
  it('is a turn the other way for teeth and the same way for a chain, by how many teeth there are on each', () => {
    expect(turnsOf([teeth(16, 32, [0, 0])])).toEqual({ n: -1, d: 2 });
    expect(turnsOf([chain(16, 8, [0, 0])])).toEqual({ n: 2, d: 1 });
    expect(turnsOf([chain(16, 8, [0, 0]), teeth(10, 20, [0, 0])])).toEqual({ n: -1, d: 1 });
    expect(turnsOf([])).toEqual({ n: 1, d: 1 });
  });

  it('puts a tooth of one wheel in a gap of the next, wherever the two stand', () => {
    for (const [ax, ay, bx, by, n, m] of [
      [0, 0, 20, 0, 16, 16],
      [3, 1, -8, 14, 16, 22],
      [0, 0, 4, -19, 9, 21],
    ])
      for (const angle of [0, 0.3, -2]) {
        const to = meshed([ax, ay], n, angle, [bx, by], m),
          across = Math.atan2(by - ay, bx - ax);
        // how far through a tooth and its gap each is, where they meet: the two go by it opposite ways
        const one = ((across - angle) * n) / TURN,
          other = ((across + Math.PI - to) * m) / TURN;
        expect(Math.abs((((one + other) % 1) + 1) % 1)).toBeCloseTo(0.5, 9);
      }
  });

  it('is followed the whole way along a run', () => {
    const run = [chain(16, 8, [4, 0]), teeth(8, 16, [5.5, 0])];
    const a = alongRun([0, 0], run, 0),
      b = alongRun([0, 0], run, 0.1);
    expect(b[0] - a[0]).toBeCloseTo(0.2, 9);
    expect(b[1] - a[1]).toBeCloseTo(-0.1, 9);
  });
});

describe('what a rig wants', () => {
  it('is the one speed at which the hands go along with the cakes, and the two trains go round alike and opposite', () => {
    expect(rigWants(CAKES)).toEqual({ n: -1, d: 2 });
    expect(rigWants(TRAINS)).toEqual({ n: -2, d: 1 });
    // teeth between turn it about
    expect(rigWants({ ...CAKES, star: [chain(16, 8, [4, 3.6]), teeth(8, 8, [4, 2.6])] })).toEqual({ n: 1, d: 2 });
  });

  it('has to be what its level asks for', () => {
    expect(() => level(CAKES, -1, 1)).toThrow(/its rig wants -1\/2 of it, and the level -1\/1/);
    expect(() => level(CAKES, 1, 2)).toThrow(/its rig wants -1\/2/);
    expect(() => level(TRAINS, 2, 1)).toThrow(/its rig wants -2/);
    expect(level(TRAINS, -2, 1).rig).toEqual(TRAINS);
    expect(level(CAKES, -1, 2).rig).toEqual(CAKES);
    expect(level(undefined, 2, 1).rig).toBe(null);
    expect(level(null, 2, 1).rig).toBe(null);
  });

  it('is on every level that has one the speed that solves it', () => {
    expect(LEVELS.filter((l) => l.rig).length).toBe(138);
    const rigged = LEVELS.filter((l) => l.rig);
    // every kind there is
    expect(new Set(rigged.map((l) => l.rig!.kind)).size).toBe(31);
    // one that draws has a speed to each of its cranks, which `test/drawing.test.ts` has, three who keep time one to each of two, and goats each at
    // their own; and whoever runs out and home is run at any speed
    for (const { rig, dials } of rigged)
      if (isTrio(rig!))
        dials.forEach(({ want }, i) => {
          expect(sameFraction(trioWants(rig, i ? 1 : 0, Math.sign(want.n)), want)).toBe(true);
        });
      else if (!isDrawn(rig!) && rig!.kind !== 'fetch' && !isTurner(rig!))
        expect(sameFraction(rigWants(rig!, Math.sign(dials[0].want.n)), dials[0].want)).toBe(true);
  });

  it('is refused, by the name of its level, where it is not a rig', () => {
    const refused = (rig: unknown, why: RegExp) => {
      expect(() => level(rig, -1, 2)).toThrow(/^level rigged: /);
      expect(() => level(rig, -1, 2)).toThrow(why);
    };
    refused({ kind: 'rocket', scale: 1 }, /nothing there is/);
    refused({ ...CAKES, scale: 0 }, /no size/);
    refused({ ...CAKES, hands: 2 }, /hands/);
    refused({ ...CAKES, apart: 0 }, /hands/);
    refused({ ...CAKES, sprocket: 5 }, /belt/);
    refused({ ...CAKES, long: 0 }, /belt/);
    refused({ ...CAKES, belt: [] }, /the belt not driven by a chain/);
    refused({ ...CAKES, star: [teeth(16, 8, [0, 4.5])] }, /the star not driven by a chain/);
    refused({ ...CAKES, belt: [{ ...CAKES.belt[0], by: 'string' }] }, /neither a chain nor teeth/);
    refused({ ...CAKES, belt: [chain(12, 5, [3, 0])] }, /fewer than 6 teeth/);
    refused({ ...CAKES, belt: [chain(12.5, 8, [3, 0])] }, /fewer than 6 teeth/);
    refused({ ...CAKES, belt: [chain(5, 8, [3, 0])] }, /fewer than 6 teeth/);
    refused({ ...CAKES, scale: '1' }, /no size/);
    refused({ ...TRAINS, red: [] }, /the red ring not driven by a chain/);
    refused({ ...TRAINS, blue: [] }, /the blue ring not driven by a chain/);
    refused({ ...CAKES, belt: [{ ...CAKES.belt[0], at: [3] }] }, /nowhere/);
    refused({ ...CAKES, star: [chain(16, 8, [4, 4]), teeth(8, 8, [4, 2.9])] }, /0.100 from meshing/);
    const [push, ring] = TRAINS.blue;
    refused({ ...TRAINS, blue: [push, { ...ring, to: 17, at: [3, 1.0175] }] }, /not one size/);
    // the same two rings further apart, and nearer
    refused({ ...TRAINS, blue: [chain(8, 8, [3, 2.7]), teeth(8, 16, [3, 1.2])] }, /cross 0.79 of the way/);
    refused({ ...TRAINS, blue: [chain(8, 8, [3, 2.2]), teeth(8, 16, [3, 0.7])] }, /cross 0.46 of the way/);
  });

  it('may have as few as three hands, cakes a link apart and wheels of six teeth, and rings at the end of a longer run', () => {
    const made = (plan: CakesPlan | TrainsPlan) => {
      const { n, d } = rigWants(plan);
      return level(plan, n, d).rig;
    };
    const least: CakesPlan = { ...CAKES, hands: 3, apart: 1, sprocket: 6 };
    expect(made(least)).toEqual(least);
    // with a small wheel on the way, which is not the one that is asked about
    const three: TrainsPlan = {
      ...TRAINS,
      red: [chain(16, 8, [0, 0]), teeth(8, 12, [1.25, 0]), teeth(12, 16, [3, 0])],
      blue: [chain(8, 8, [0, 1.08]), teeth(8, 10, [1.125, 1.08]), teeth(10, 16, [2.75, 1.08])],
    };
    expect(made(three)).toEqual(three);
  });

  it('is for one wheel to bring right', () => {
    const two = {
      ...level(undefined, -1, 2),
      dials: [1, 2].map((hole) => ({ hole, want: { n: -1, d: 2 }, tier: 1, size: 1 })),
    };
    expect(() => readLevel({ ...two, rig: CAKES })).toThrow(/one wheel to bring right/);
  });
});

/** How many cakes have gone by the hands, with a cherry and without. */
function past(run: Run, speed: number, seconds: number) {
  const seen = new Map<number, boolean>();
  let loose = 0;
  run.go(speed, seconds, () => {
    for (const c of run.cakes.cakes) if (c.live && c.past > 0.45 && c.past < 0.9) seen.set(c.id, c.topped);
    loose = Math.max(loose, run.cakes.loose.filter((c) => c.live).length);
  });
  const all = [...seen.values()];
  return { topped: all.filter(Boolean).length, bare: all.filter((t) => !t).length, loose };
}

describe('the cakes', () => {
  it('go by bare from the start, with the spring alone, and the hands stand', () => {
    const run = new Run(HALF()),
      { hands } = run.cakes;
    const was = past(run, 0, 20);
    expect(was.bare).toBeGreaterThan(10);
    expect(was).toMatchObject({ topped: 0, loose: 0 });
    expect(run.cakes.hands).toBe(hands);
    expect(run.rig.lamps).toBe(0);
  });

  it('each have a cherry once the hands go with them, whenever they come to', () => {
    for (let i = 0; i < 12; i++) {
      const run = new Run(HALF()).go(0, 1 + i * 0.17);
      run.go(-0.5, 2);
      const was = past(run, -0.5, 25);
      expect(was.topped).toBeGreaterThan(12);
      expect(was).toMatchObject({ bare: 0, loose: 0 });
      expect(run.rig.lamps).toBe(1);
    }
  });

  it.each([
    ['too slow', -0.25],
    ['too fast', -1],
    ['much too fast', -2],
    ['backwards', 0.5],
    ['backwards and slow', 0.25],
  ])('have none where the hands go %s, and the cherries are thrown about', (_, speed) => {
    const run = new Run(HALF()).go(speed, 3);
    const was = past(run, speed, 25);
    expect(was.topped).toBe(0);
    expect(was.bare).toBeGreaterThan(12);
    expect(was.loose).toBeGreaterThan(0);
    expect(run.rig.lamps).toBe(0);
  });

  it('lose nothing thrown about where less motion was asked for, and are bare all the same', () => {
    const run = new Run(HALF());
    run.rig.calm = true;
    expect(past(run.go(-1, 3), -1, 20)).toMatchObject({ topped: 0, loose: 0 });
    expect(past(run.go(-0.5, 3), -0.5, 20)).toMatchObject({ bare: 0, loose: 0 });
  });

  it('are bare again as soon as a cog is taken off', () => {
    const run = new Run(HALF()).go(-0.5, 10);
    run.go(0, 4);
    expect(past(run, 0, 10).topped).toBe(0);
    expect(run.rig.lamps).toBe(0);
  });
});

describe('a belt of cakes', () => {
  /** The same at two sizes: nothing of it but how far it is from one thing to the next goes by that. */
  const SIZED = [1, 0.5].map((scale) => level({ ...CAKES, scale, long: 9 / scale }, -1, 2));

  it('has a cake to every so many links, from the one end of it to the other and no further', () => {
    for (const made of SIZED) {
      const run = new Run(made),
        { scale } = made.rig!,
        belt = run.cakes;
      expect(belt.way).toBe(1);
      expect(belt.pitch).toBeCloseTo(CAKES.apart * LINK * scale, 9);
      // it starts a wheel's size short of the star, and is as long as nine of the larger links
      expect(belt.before * belt.pitch).toBeCloseTo(UNIT, 9);
      expect((belt.before + belt.after) * belt.pitch).toBeCloseTo(9 * LINK, 9);
      let most = 0;
      run.go(0, 20, () => {
        const on = belt.cakes.filter((c) => c.live).sort((a, b) => a.past - b.past);
        most = Math.max(most, on.length);
        on.forEach((c, i) => {
          expect(c.past).toBeGreaterThanOrEqual(-belt.before);
          expect(c.past).toBeLessThanOrEqual(belt.after);
          if (i) expect(c.past - on[i - 1].past).toBeCloseTo(1, 9);
        });
        // and there is none missing at either end
        expect(on[0].past + belt.before).toBeLessThan(1);
        expect(belt.after - on.at(-1)!.past).toBeLessThan(1);
      });
      expect(most).toBe(Math.round(belt.before + belt.after));
    }
  });

  it('goes to the left where the spring’s wheels turn it so, from the end that is to the right', () => {
    const back = new Run(
      level(
        { ...CAKES, long: -9, belt: [chain(12, 8, [3, -1]), teeth(8, 8, [4, -1])], star: [chain(16, 8, [3, 2.6])] },
        1,
        2,
      ),
    ).cakes;
    expect(back.way).toBe(-1);
    expect(back.before * back.pitch).toBeCloseTo(UNIT, 9);
    expect((back.before + back.after) * back.pitch).toBeCloseTo(9 * LINK, 9);
  });

  it('has nothing on any cake, nothing loose and nothing to be heard before it has gone', () => {
    const { cakes, rig } = new Run(HALF());
    expect(rig.rang).toBe(false);
    for (const c of cakes.cakes) expect(c).toMatchObject({ topped: false, laid: Infinity, knock: 0 });
    // the hands on their way down from the hopper have a cherry, and those that have not come to it yet have none
    expect(cakes.full).toEqual([false, true, true, false, false, false]);
    for (const since of [...cakes.fed, ...cakes.gave, cakes.poured]) expect(since).toBe(Infinity);
    for (const c of cakes.loose) expect(c).toEqual({ live: false, x: 0, y: 0, vx: 0, vy: 0, down: false });
    // and they lie along it already, for the picture that is taken before it goes
    expect(cakes.cakes.filter((c) => c.live)).toHaveLength(Math.round(cakes.before + cakes.after));
  });

  it('eases the hands over the cakes, most of the way in a fifth of a second', () => {
    const run = new Run(HALF()).go(0, 2.3);
    // to the same side of them the whole way, and never to and fro over them
    const off = () => {
      const by = run.cakes.hands - run.cakes.gone;
      return by - Math.round(by);
    };
    const was = off();
    expect(Math.abs(was)).toBeGreaterThan(0.1);
    // from the very frame it came right in
    for (let i = 1; i <= 12; i++) {
      run.go(-0.5, DT / 2);
      expect(off() / was).toBeCloseTo(Math.exp(-5 * i * DT), 9);
    }
    run.go(-0.5, 0.8);
    expect(off() / was).toBeLessThan(0.01);
  });

  it('gives a hand its next cherry a quarter of the way round before it is lowest, and takes it there', () => {
    // six hands: it is had back with a hand and a half to go
    for (const [speed, to] of [
      [-1, 4.5],
      [1, 1.5],
    ]) {
      const run = new Run(HALF()),
        { cakes } = run,
        lost = Array<number>(6).fill(NaN),
        was = [...cakes.full];
      let seen = 0;
      run.go(speed, 20, () => {
        cakes.full.forEach((full, i) => {
          if (was[i] && !full) lost[i] = cakes.hands;
          // the first time it has one it has never lost any
          if (!was[i] && full && lost[i]) {
            seen++;
            expect(Math.abs(cakes.hands - lost[i])).toBeCloseTo(to, 1);
          }
          was[i] = full;
        });
      });
      expect(seen).toBeGreaterThan(8);
    }
  });

  it('has a cherry only in a hand between the hopper and the lowest, however fast the hands go along with the belt', () => {
    for (const speed of [-0.25, -0.5, -1, -2]) {
      const run = new Run(HALF()),
        { cakes } = run;
      let held = 0;
      const look = () =>
        cakes.full.forEach((full, i) => {
          if (!full) return;
          held++;
          const toGo = (((i - cakes.hands) % 6) + 6) % 6;
          expect(toGo).toBeLessThanOrEqual(1.5 + 1e-9);
        });
      look();
      // where they go as the cakes do, one that came down before it was over a cake may take its cherry once round with it
      if (speed === -0.5) run.go(speed, 8);
      run.go(speed, 20, look);
      expect(held).toBeGreaterThan(100);
    }
  });

  it('tells how long it is since a hand took its cherry and since it was opened, and since the hopper let one go', () => {
    const run = new Run(HALF()),
      { cakes } = run;
    let took = 0,
      opened = 0;
    for (let i = 0; i < 60 * 20; i++) {
      const full = [...cakes.full],
        fed = [...cakes.fed],
        gave = [...cakes.gave],
        { poured } = cakes;
      run.go(-0.7, DT / 2);
      cakes.full.forEach((now, k) => {
        if (now && !full[k]) {
          took++;
          expect(cakes.fed[k]).toBe(0);
          expect(cakes.poured).toBe(0);
        } else expect(cakes.fed[k]).toBe(fed[k] + DT);
        if (full[k] && !now) {
          opened++;
          expect(cakes.gave[k]).toBe(0);
        }
        // it is opened at the lowest and nowhere else, whether there is anything in it or not
        if (cakes.gave[k] === 0) expect(Math.abs(((cakes.hands - k + 3) % 6) - 3)).toBeLessThan(0.1);
        else expect(cakes.gave[k]).toBe(gave[k] + DT);
      });
      if (cakes.poured) expect(cakes.poured).toBe(poured + DT);
    }
    expect(took).toBeGreaterThan(10);
    expect(opened).toBeGreaterThan(10);
  });

  it('has a cherry in the hand at once where less motion was asked for, and none seen to fall into it', () => {
    const run = new Run(HALF());
    run.rig.calm = true;
    let full = 0;
    run.go(-1, 20, () => {
      full += run.cakes.full.filter(Boolean).length;
      for (const since of [...run.cakes.fed, run.cakes.poured]) expect(since).toBe(Infinity);
    });
    expect(full).toBeGreaterThan(100);
  });

  it('has a hand that keeps hold of its cherry stay shut', () => {
    let kept = 0;
    for (let i = 0; i < 40; i++) {
      const run = new Run(HALF()).go(-0.7, 1 + i * 0.07),
        { cakes } = run;
      for (let k = 0; k < 60; k++) {
        const lowest = Math.floor(cakes.hands);
        run.go(-0.5, DT / 2);
        const hand = ((Math.floor(cakes.hands) % 6) + 6) % 6;
        if (Math.floor(cakes.hands) === lowest || !cakes.full[hand]) continue;
        kept++;
        expect(cakes.gave[hand]).toBeGreaterThan(0);
      }
    }
    expect(kept).toBeGreaterThan(2);
  });

  it('knows where the next cake is before it is on the belt and where the last is when it is off, with what is on it', () => {
    for (const made of SIZED) {
      const { cakes } = new Run(made),
        run = new Run(made);
      expect(cakes.cakes.length).toBe(Math.ceil(cakes.before + cakes.after) + 3);
      const topped = new Set<number>();
      let off = 0;
      run.go(-0.5, 25, () => {
        const all = run.cakes.cakes.map((c) => c.past).sort((a, b) => a - b);
        all.forEach((past, i) => i && expect(past - all[i - 1]).toBeCloseTo(1, 9));
        expect(all[0]).toBeLessThanOrEqual(-cakes.before - 1 + 1e-9);
        expect(all.at(-1)!).toBeGreaterThan(cakes.after);
        for (const c of run.cakes.cakes) {
          if (c.past > 0.2 && c.live && c.topped) topped.add(c.id);
          if (c.past <= cakes.after) continue;
          expect(c.live).toBe(false);
          if (topped.has(c.id)) off++;
          expect(c.topped).toBe(topped.has(c.id));
        }
      });
      expect(off).toBeGreaterThan(20);
    }
  });

  it('has a hand that has lost its cherry throw none when it comes by again before it has another', () => {
    const thrown = (run: Run, speed: number, frames: number) => {
      let n = 0;
      for (let i = 0; i < frames; i++) {
        const was = run.cakes.loose.map((c) => c.live);
        run.go(speed, DT / 2);
        n += run.cakes.loose.filter((c, k) => c.live && !was[k]).length;
      }
      return n;
    };
    const run = new Run(HALF());
    // on till one has gone, and then to and fro over the same place
    let frames = 0;
    while (!thrown(run, -1.4, 1)) frames++;
    expect(frames).toBeGreaterThan(5);
    const gone = run.cakes.full.indexOf(false);
    for (let i = 0; i < 5; i++) {
      expect(thrown(run, 1.4, 8)).toBe(0);
      expect(thrown(run, -1.4, 8)).toBe(0);
      expect(run.cakes.full[gone]).toBe(false);
    }
  });

  it('has a hand keep hold of its cherry, once it goes as the cakes do, till it is well over one', () => {
    let topped = 0,
      late = 0,
      kept = 0;
    for (let i = 0; i < 80; i++) {
      const run = new Run(HALF()).go(-0.7, 1 + i * 0.07),
        { cakes } = run;
      for (let k = 0; k < 90; k++) {
        const was = cakes.cakes.map((c) => (c.live ? c.topped : null)),
          full = [...cakes.full],
          lowest = Math.floor(cakes.hands);
        run.go(-0.5, DT / 2);
        cakes.cakes.forEach((c, n) => {
          if (was[n] !== false || !c.topped) return;
          topped++;
          // the hand that put it there was as far past the lowest as the cake is, and no further than it can still reach
          const by = cakes.gave.indexOf(0),
            on = ((((cakes.hands - by) % 6) + 9) % 6) - 3;
          expect(Math.abs(c.past - on)).toBeLessThan(0.121);
          expect(on).toBeGreaterThanOrEqual(0);
          expect(on).toBeLessThanOrEqual(0.3);
          late += on > 0.02 ? 1 : 0;
          expect(c.laid).toBe(0);
        });
        if (Math.floor(cakes.hands) === lowest) continue;
        // one that came by a cake too far off has its cherry yet
        const hand = ((Math.floor(cakes.hands) % 6) + 6) % 6;
        const nearest = Math.min(...cakes.cakes.filter((c) => c.live).map((c) => Math.abs(c.past)));
        if (nearest > 0.16 && full[hand]) {
          kept++;
          expect(cakes.full[hand]).toBe(true);
        }
      }
    }
    expect(topped).toBeGreaterThan(20);
    expect(kept).toBeGreaterThan(2);
    // most that were kept are let go as soon as the cake has come under them
    expect(late).toBeGreaterThan(kept / 2);
  });

  /** Along with the cakes till a hand is just short of its lowest, with a cake coming under it: which hand, and which cake. */
  const almost = () => {
    const run = new Run(HALF()).go(-0.5, 3),
      { cakes } = run;
    while (cakes.hands - Math.floor(cakes.hands) < 0.8) run.go(-0.5, DT / 2);
    const lowest = Math.ceil(cakes.hands);
    return { run, hand: lowest % 6, cake: cakes.cakes.reduce((a, b) => (Math.abs(b.past) < Math.abs(a.past) ? b : a)) };
  };
  it('has a hand with no cherry put none on the cake it goes over', () => {
    const { run, hand, cake } = almost();
    run.cakes.full[hand] = false;
    let gave = 0;
    for (let i = 0; i < 60; i++) {
      run.go(-0.5, DT / 2);
      gave += run.cakes.gave[hand] === 0 ? 1 : 0;
    }
    expect(cake.past).toBeGreaterThan(0.1);
    expect(cake.topped).toBe(false);
    expect(gave).toBe(0);
  });
  it('has a hand keep its cherry over a cake that has one', () => {
    const { run, hand, cake } = almost();
    cake.topped = true;
    cake.laid = 3;
    for (let i = 0; i < 60; i++) run.go(-0.5, DT / 2);
    expect(cake.past).toBeGreaterThan(0.1);
    expect(cake.laid).toBeGreaterThan(3);
    expect(run.cakes.full[hand]).toBe(true);
  });
  it('has the hopper let none go for a hand that has one', () => {
    const { run } = almost(),
      { cakes } = run;
    // one that would go round full, whatever let it: the next hand is by the hopper before the last of these is past the lowest
    cakes.full.fill(true);
    cakes.fed.fill(7);
    cakes.poured = 7;
    const was = Math.floor(cakes.hands + 1.5);
    while (Math.floor(cakes.hands + 1.5) === was) run.go(-0.5, DT / 2);
    expect(cakes.poured).toBeGreaterThan(7);
    for (const since of cakes.fed) expect(since).toBeGreaterThan(7);
  });

  it('tells how long a cherry has lain on its cake', () => {
    const run = new Run(HALF()).go(-0.5, 4);
    let seen = 0;
    for (let i = 0; i < 300; i++) {
      const was = run.cakes.cakes.map((c) => ({ ...c }));
      run.go(-0.5, DT / 2);
      run.cakes.cakes.forEach((c, k) => {
        if (!c.topped || !was[k].topped || c.id !== was[k].id) return;
        seen++;
        expect(c.laid).toBe(was[k].laid + DT);
      });
    }
    expect(seen).toBeGreaterThan(300);
  });

  it('has a cake that is hit jump the way it was hit, and stand still soon after', () => {
    for (const [speed, way] of [
      [-1.4, 1],
      [0.8, -1],
      // the hands go the way the cakes do and slower, so that it is the cake that runs into them
      [-0.3, -1],
    ]) {
      const run = new Run(HALF());
      let hits = 0;
      for (let i = 0; i < 40 * 60; i++) {
        const before = run.cakes.cakes.map((c) => c.knock);
        run.go(speed, DT / 2);
        run.cakes.cakes.forEach((c, k) => {
          if (Math.abs(c.knock) > Math.abs(before[k])) {
            hits++;
            expect(c.knock).toBe(way);
          } else if (c.knock && c.knock !== before[k]) expect(c.knock / before[k]).toBeCloseTo(Math.exp(-5 * DT), 9);
        });
      }
      expect(hits).toBeGreaterThan(5);
    }
  });

  /** A cherry followed from when it was thrown to when it is gone, a frame at a time. */
  const thrown = (made: ReturnType<typeof HALF>, speed: number) => {
    const run = new Run(made),
      { cakes } = run,
      path: Cherry[] = [];
    let mine = -1;
    for (let i = 0; i < 60 * 60; i++) {
      const was = cakes.loose.map((c) => c.live);
      run.go(speed, DT / 2);
      if (mine < 0) mine = cakes.loose.findIndex((c, k) => c.live && !was[k] && c.vy > 0);
      if (mine < 0) continue;
      if (!cakes.loose[mine].live) break;
      path.push({ ...cakes.loose[mine] });
    }
    return { cakes, path };
  };

  it('has a cherry fly up off the cake it hit, fall, bounce, and lie on the belt till it is carried off the end', () => {
    for (const made of SIZED) {
      const { scale } = made.rig!,
        { cakes, path } = thrown(made, -0.7),
        [first] = path,
        from = (CAKE.tall + CAKE.cherry) * scale,
        floor = CAKE.cherry * scale;
      // it leaves the top of the cake at 22 up, and falls by 137 a second for each second
      const land = path.findIndex((c) => c.y === floor);
      expect(land).toBeGreaterThan(15);
      for (let i = 0; i < land; i++) {
        const c = path[i],
          n = i + 1;
        expect(c.vy).toBeCloseTo(22 - 137 * DT * n, 6);
        expect(c.y).toBeCloseTo(from + 22 * DT * n - (137 * DT * DT * n * (n + 1)) / 2, 6);
        expect(c.x).toBeCloseTo(first.vx * DT * n, 6);
        expect(c.down).toBe(false);
      }
      // along with the hands, and a little faster for the cake it hit
      const hands = 0.7 * 0.9 * 2 * (6 / TURN) * cakes.pitch;
      expect(first.vx).toBeCloseTo(hands + 7, 6);
      // it bounces a third as fast, and slower along
      expect(path[land].vy).toBeCloseTo(-0.35 * (22 - 137 * DT * (land + 1)), 6);
      expect(path[land].vx).toBeCloseTo(first.vx / 2, 6);
      const down = path.findIndex((c) => c.down);
      expect(down).toBeGreaterThan(land);
      // and goes with the belt from there
      const pace = 0.9 * 1.5 * (12 / (TURN * 3)) * cakes.pitch;
      for (let i = down + 1; i < path.length; i++) {
        expect(path[i].x - path[i - 1].x).toBeCloseTo(pace * DT, 6);
        expect(path[i].y).toBe(floor);
      }
      expect(path.at(-1)!.x + pace * DT).toBeGreaterThan(cakes.after * cakes.pitch);
      expect(path.at(-1)!.x).toBeLessThanOrEqual(cakes.after * cakes.pitch);
    }
  });

  it('has one that is thrown back gone at the end the cakes come from, and none thrown faster than can be seen', () => {
    const { cakes, path } = thrown(HALF(), 3);
    expect(path[0].vx).toBeCloseTo(-47, 6);
    expect(path.at(-1)!.x).toBeGreaterThanOrEqual(-cakes.before * cakes.pitch);
    expect(path.at(-1)!.x + path.at(-1)!.vx * DT).toBeLessThan(-cakes.before * cakes.pitch);
  });

  it('has one that hits nothing drop as it goes, half as fast', () => {
    const run = new Run(HALF()),
      { cakes } = run;
    let dropped = 0;
    for (let i = 0; i < 60 * 60; i++) {
      const was = cakes.loose.map((c) => c.live);
      run.go(-1.4, DT / 2);
      cakes.loose.forEach((c, k) => {
        if (was[k] || !c.live || c.vy > 0) return;
        dropped++;
        expect(c.vy).toBeCloseTo(-137 * DT, 6);
        expect(c.vx).toBeCloseTo((1.4 * 0.9 * 2 * (6 / TURN) * cakes.pitch) / 2, 6);
      });
    }
    expect(dropped).toBeGreaterThan(5);
  });
});

/** Where the two rings' rails cross, worked out from the rings: each as a point, and as an angle round the red and the blue. */
function crossings({ middles: [a, b], rails }: TwoTrains) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]],
    apart = Math.hypot(dx, dy),
    up = Math.sqrt(rails * rails - (apart / 2) ** 2);
  return [-1, 1].map((side) => {
    const x = (a[0] + b[0]) / 2 - (side * up * dy) / apart,
      y = (a[1] + b[1]) / 2 + (side * up * dx) / apart;
    return { x, y, red: Math.atan2(y - a[1], x - a[0]), blue: Math.atan2(y - b[1], x - b[0]) };
  });
}
const mod = (v: number) => ((v % TURN) + TURN) % TURN;
/** Within half a turn. */
const half = (v: number) => mod(v + TURN / 2) - TURN / 2;
/** Half a train, and a little: how far from a crossing the middle of one that is clear of it is. */
const CLEAR = 1.5 * CAR + 0.2;
/** How far the red train is from where it should be as the blue comes to the first crossing. */
const outOfStep = (t: TwoTrains) => {
  const [first] = crossings(t),
    red = mod((first.red - t.red) * t.ways[0]),
    blue = mod((first.blue - t.blue) * t.ways[1]);
  return half(red - TURN / 2 - blue);
};

/** The two rings that are here, and every level's, no two of which are geared alike. */
const EVERY = [TWICE(), ...LEVELS.filter((l) => l.rig?.kind === 'trains')].map((l) => [l.id, l] as const);

describe('where the trains are', () => {
  it('is on rails three quarters of the way out, which cross at two places', () => {
    const { trains } = new Run(TWICE());
    expect(trains.rails).toBeCloseTo(0.76 * UNIT, 9);
    expect(trains.middles[1][1] - trains.middles[0][1]).toBeCloseTo(1.08 * UNIT, 9);
    for (const { x, y, red, blue } of crossings(trains)) {
      const [[ax, ay], [bx, by]] = trains.middles;
      expect(ax + trains.rails * Math.cos(red)).toBeCloseTo(x, 9);
      expect(ay + trains.rails * Math.sin(red)).toBeCloseTo(y, 9);
      expect(bx + trains.rails * Math.cos(blue)).toBeCloseTo(x, 9);
      expect(by + trains.rails * Math.sin(blue)).toBeCloseTo(y, 9);
    }
    // they start as far from each other as they can be
    expect(half(trains.red - trains.blue - Math.PI)).toBeCloseTo(0, 9);
  });

  it('is so many cars apart, from the nearest car of the one to the nearest of the other', () => {
    const { trains } = new Run(TWICE()),
      far = 1.08 * UNIT + 2 * trains.rails * Math.cos(CAR);
    expect(trains.apart()).toBeCloseTo(far / (CAR * trains.rails), 9);
    // any car of the one on the crossing with any of the other
    const [first] = crossings(trains);
    for (const i of [-1, 0, 1])
      for (const j of [-1, 0, 1]) {
        trains.red = first.red + i * CAR;
        trains.blue = first.blue + j * CAR;
        expect(trains.apart(), `${i}, ${j}`).toBeCloseTo(0, 9);
      }
    // and past the last of them it is clear
    trains.red = first.red + 2 * CAR;
    trains.blue = first.blue;
    expect(trains.apart()).toBeGreaterThan(0.9);
  });

  it('has the blue one stopped with its nose just short of the crossing it is stopped at, whichever way it goes', () => {
    for (const speed of [-1, -3, 1, 2]) {
      const run = new Run(TWICE()),
        { trains } = run,
        at = crossings(trains),
        stopped = new Set<number>();
      run.go(speed, 90, () => {
        if (trains.stopped < 0) return;
        stopped.add(trains.stopped);
        const way = trains.ways[1] * Math.sign(speed / -2);
        expect(half((at[trains.stopped].blue - trains.blue) * way)).toBeCloseTo(CLEAR, 6);
      });
      expect(stopped.size).toBeGreaterThan(0);
    }
  });

  it('has a signal green while the red one is half a round off, and for as long as the blue one is in the crossing', () => {
    for (const speed of [-1, 1, -3, -2]) {
      const run = new Run(TWICE()),
        { trains } = run,
        at = crossings(trains);
      let [green, red, inside] = [0, 0, 0];
      run.go(speed, 60, () => {
        at.forEach((cross, i) => {
          const off = mod((cross.red - trains.red) * trains.ways[0]) - (TURN / 2 + CLEAR),
            near = Math.abs(half(cross.blue - trains.blue));
          // within a hair of either edge it may be either
          if (Math.abs(Math.abs(off) - 0.3) < 1e-6 || Math.abs(near - CLEAR) < 0.05) return;
          if (near < CLEAR) inside++;
          else if (Math.abs(off) < 0.3) green++;
          else red++;
          expect(trains.green(i)).toBe(near < CLEAR || Math.abs(off) < 0.3);
        });
      });
      for (const n of [green, red, inside]) expect(n, `${speed}`).toBeGreaterThan(20);
    }
  });

  it.each(EVERY)(
    'has the blue one come into step by hurrying or dawdling, never by a jump, and stay there: %s',
    (_, made) => {
      const { n, d } = made.dials[0].want,
        { rig } = made;
      if (rig?.kind !== 'trains') throw new Error('no trains');
      const { n: a, d: b } = turnsOf(rig.blue),
        ring = 0.9 * Math.abs((n * a) / (d * b)) * DT;
      for (let i = 0; i < 20; i++) {
        const run = new Run(made).go(0, 0.4 + i * 0.4),
          { trains } = run;
        let was = trains.blue,
          [least, most] = [Infinity, 0];
        run.go(n / d, 14, () => {
          const by = Math.abs(trains.blue - was) / ring;
          // it never jumps, from the very first; and the first of it may be the last of a stop
          most = Math.max(most, by);
          if (run.solvedFor > 0.1) least = Math.min(least, by);
          was = trains.blue;
        });
        expect(least).toBeGreaterThan(0.24);
        expect(most).toBeLessThan(4.01);
        expect(Math.abs(outOfStep(trains))).toBeLessThan(0.02);
        run.go(n / d, 20);
        expect(Math.abs(outOfStep(trains))).toBeLessThan(0.02);
      }
    },
  );

  it('has it in step in the one frame on a plate opened solved', () => {
    for (let i = 0; i < 12; i++) {
      const run = new Run(TWICE()).go(0, i * 0.7);
      run.rig.step(DT, (run.spring += SPRING_SPEED * DT), -2, Infinity);
      expect(Math.abs(outOfStep(run.trains))).toBeLessThan(0.02);
    }
  });

  it('has it go as fast as its wheel where that has been changed for a faster while it is in a crossing', () => {
    let tried = 0;
    for (let i = 0; i < 40; i++) {
      const run = new Run(TWICE()).go(-1, 4 + i * 0.31),
        { trains } = run;
      if (!crossings(trains).some((c) => Math.abs(half(c.blue - trains.blue)) < CLEAR - 0.2)) continue;
      tried++;
      const was = trains.blue;
      run.go(-3, DT / 2);
      expect(Math.abs(trains.blue - was)).toBeCloseTo(0.9 * 3 * 0.5 * DT, 9);
      // and no slower than it came where it is changed for a slower
      const then = trains.blue;
      run.go(-0.5, DT / 2);
      expect(Math.abs(trains.blue - then)).toBeCloseTo(0.9 * 0.5 * DT, 9);
    }
    expect(tried).toBeGreaterThan(3);
  });

  it('is much the same whether the frames are long or short', () => {
    const end = (speed: number, frame: number) => {
      const run = new Run(TWICE());
      // the first frame of all is where the spring is found
      run.rig.step(frame, 0, speed, -1);
      for (let i = 0; i < Math.round(30 / frame); i++)
        run.rig.step(frame, (run.spring += SPRING_SPEED * frame), speed, -1);
      return [run.trains.red, run.trains.blue];
    };
    for (const speed of [-1, 1, 3]) {
      const [long, short] = [end(speed, 1), end(speed, 0.01)];
      expect(long[0]).toBeCloseTo(short[0], 6);
      expect(Math.abs(long[1] - short[1])).toBeLessThan(0.1);
    }
  });

  it('is where it was for as long as the spring stands, held there if it was held, and its steam goes on', () => {
    const run = new Run(TWICE()),
      { trains } = run;
    while (trains.stopped < 0) run.go(-1, DT / 2);
    const { stopped, red, blue } = trains;
    let puffs = 0;
    for (let i = 0; i < 60; i++) {
      run.rig.step(DT, run.spring, -1, -1);
      expect([trains.stopped, trains.red, trains.blue]).toEqual([stopped, red, blue]);
      puffs += trains.puffs.filter((p) => p.age === 0).length;
    }
    expect(puffs).toBeGreaterThan(3);
    // the spring going, and nothing turning the other ring: the red one goes on its way
    const was = new Run(TWICE()).go(0, 1),
      from = was.trains.red;
    was.go(0, DT / 2);
    expect(was.trains.red - from).toBeCloseTo(0.9 * DT * was.trains.ways[0], 9);
  });

  it('is not put in step at a wrong speed for less motion having been asked for', () => {
    const run = new Run(TWICE());
    run.rig.calm = true;
    let { blue } = run.trains,
      held = 0;
    run.go(-1, 40, () => {
      expect(Math.abs(run.trains.blue - blue)).toBeLessThan(0.9 * 0.5 * DT + 1e-9);
      ({ blue } = run.trains);
      if (run.trains.stopped >= 0) held++;
    });
    expect(held).toBeGreaterThan(50);
  });

  it('is by the last ring of a run, however many wheels there are on the way to it', () => {
    const long: TrainsPlan = {
        ...TRAINS,
        red: [chain(16, 8, [0, 0]), teeth(8, 12, [1.25, 0]), teeth(12, 16, [3, 0])],
        blue: [chain(8, 8, [0, 1.08]), teeth(8, 10, [1.125, 1.08]), teeth(10, 16, [2.75, 1.08])],
      },
      { n, d } = rigWants(long),
      made = level(long, n, d),
      { trains } = new Run(made);
    expect(trains.middles).toEqual([inWell(made, [3, 0]), inWell(made, [2.75, 1.08])]);
    expect(trains.rails).toBeCloseTo(0.76 * UNIT, 9);
  });

  it('has steam come from the engine of the one that is held, five times a second, and each puff grow old', () => {
    const run = new Run(TWICE()),
      { trains } = run,
      [, [x, y]] = trains.middles;
    expect(trains.puffs).toHaveLength(PUFFS);
    for (const p of trains.puffs) expect(p).toEqual({ age: Infinity, x: 0, y: 0 });
    let held = 0,
      tried = 0;
    run.go(-1, 60, () => {
      held = trains.stopped < 0 ? 0 : held + DT;
      const fresh = trains.puffs.filter((p) => p.age === 0);
      expect(fresh.length).toBeLessThanOrEqual(1);
      if (fresh.length) expect(held).toBeGreaterThan(0);
      if (held < 1) return;
      tried++;
      const ages = trains.puffs.map((p) => p.age).sort((a, b) => a - b),
        front = trains.blue + trains.ways[1] * CAR;
      ages.forEach((age, i) => {
        if (i) expect(Math.abs(age - ages[i - 1] - 0.225)).toBeLessThan(DT);
      });
      expect(ages[0]).toBeLessThan(0.24);
      for (const p of trains.puffs) {
        expect(p.x).toBeCloseTo(x + trains.rails * Math.cos(front), 6);
        expect(p.y).toBeCloseTo(y + trains.rails * Math.sin(front), 6);
      }
    });
    expect(tried).toBeGreaterThan(20);
  });
});

/** How often the blue train is stopped, and how near the two ever are, as a share of the length of a car. */
function watch(run: Run, speed: number, seconds: number) {
  let stops = 0,
    last = 0,
    was = false,
    near = Infinity,
    t = 0;
  run.go(speed, seconds, () => {
    t += DT;
    const now = run.trains.stopped >= 0;
    if (now && !was) stops++;
    if (now) last = t;
    was = now;
    near = Math.min(near, run.trains.apart());
  });
  return { stops, last, near };
}

describe('the trains', () => {
  it('go round by turns once their rings go alike, and stop for nothing after', () => {
    for (let i = 0; i < 24; i++) {
      const run = new Run(TWICE()).go(0, 0.4 + i * 0.37);
      const was = watch(run, -2, 40 + i * 0.4);
      expect(was.stops).toBeLessThanOrEqual(1);
      // a plate that is solved is not one where a train stands about: the blue one hurries, or dawdles, to where it should be
      expect(was.last).toBeLessThan(0.2);
      expect(was.near).toBeGreaterThan(1);
      expect(run.rig.lamps).toBe(1);
    }
  });

  it('never run into each other at any other speed, and the blue one is stopped in every round of it', () => {
    for (const share of [1 / 6, 1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4, 4 / 3, 3 / 2, 2, 3, 4])
      for (const way of [1, -1]) {
        const run = new Run(TWICE()),
          { trains } = run;
        let near = Infinity,
          round = 0,
          longest = 0,
          from = trains.blue;
        run.go(-2 * share * way, 5).go(-2 * share * way, 90, () => {
          near = Math.min(near, trains.apart());
          if (trains.stopped >= 0) from = trains.blue;
          round = Math.abs(trains.blue - from) / TURN;
          longest = Math.max(longest, round);
        });
        expect(near, `${share * way}`).toBeGreaterThan(1);
        expect(longest, `${share * way}`).toBeLessThan(1.01);
        expect(run.rig.lamps).toBe(0);
      }
    // and at the right speed the other way about
    const back = watch(new Run(TWICE()), 2, 90);
    expect(back.near).toBeGreaterThan(1);
    expect(back.stops).toBeGreaterThan(8);
  });

  it('have a green light where the blue one is let go, and a red one where it is held', () => {
    const run = new Run(TWICE()),
      { trains } = run;
    let held = 0;
    run.go(-1, 60, () => {
      if (trains.stopped < 0) return;
      held++;
      // a hair of it is green before one that has stopped is let go
      if (held % 5 === 0 && !trains.green(trains.stopped)) held += 5;
    });
    expect(held).toBeGreaterThan(200);
    run.go(-2, 20).go(-2, 20, () => {
      expect(trains.stopped).toBe(-1);
    });
  });

  it.each(EVERY)('never run into each other whenever the cogs are taken off, or changed: %s', (_, made) => {
    const { n, d } = made.dials[0].want,
      right = n / d;
    for (let i = 0; i < 40; i++) {
      const run = new Run(made).go(i % 2 ? right : -right / 2, 3 + i * 0.23);
      expect(watch(run, 0, 14).near).toBeGreaterThan(1);
      expect(watch(run, i % 3 ? right : right / 2, 14).near).toBeGreaterThan(1);
      expect(watch(run, right * (i % 5), 14).near).toBeGreaterThan(1);
    }
  });

  it('have the blue one go backwards where its wheel goes the wrong way, and no way where it stands', () => {
    const run = new Run(TWICE()).go(-2, 1),
      { ways } = run.trains;
    expect(run.trains.going).toBe(ways[1]);
    run.go(1, 1);
    expect(run.trains.going).toBe(-ways[1]);
    // one that was in a crossing has gone on out of it by then
    run.go(0, 5);
    expect(run.trains.going).toBe(0);
  });

  it('puff while the blue one is held, and not where less motion was asked for', () => {
    for (const calm of [false, true]) {
      const run = new Run(TWICE());
      run.rig.calm = calm;
      let puffed = false,
        held = false;
      run.go(-1, 60, () => {
        held ||= run.trains.stopped >= 0;
        puffed ||= run.trains.puffs.some((p) => p.age < 1);
      });
      expect(held).toBe(true);
      expect(puffed).toBe(!calm);
    }
  });
});

describe('a rig', () => {
  it('is another’s with another level, and none on a level with none', () => {
    const run = new Run(HALF()).go(-0.5, 5);
    expect(run.rig.trains).toBe(null);
    run.rig.opened(TWICE());
    expect(run.rig.rang).toBe(false);
    expect(run.rig.cakes).toBe(null);
    expect(run.rig.trains).not.toBe(null);
    expect(run.rig.lamps).toBe(0);
    run.rig.opened(level(undefined, -1, 2));
    expect(run.rig.trains).toBe(null);
    run.rig.step(DT, 1, 1, 60);
    expect(run.rig.lamps).toBe(0);
    expect(run.rig.rang).toBe(false);
  });

  it('is in step and lit at once on a plate opened solved, and with less motion asked for', () => {
    const run = new Run(HALF());
    run.rig.step(DT, 0, -0.5, Infinity);
    expect(run.rig.lamps).toBe(1);
    const { hands, gone } = run.cakes;
    expect(hands - gone).toBeCloseTo(Math.round(hands - gone), 9);
  });

  it('has its trains in step at once there too, and neither ever stopped', () => {
    for (let i = 0; i < 12; i++) {
      const run = new Run(TWICE()).go(0, i * 0.8);
      const near: number[] = [];
      let stops = 0;
      for (let k = 0; k < 1800; k++) {
        run.rig.step(DT, (run.spring += SPRING_SPEED * DT), -2, Infinity);
        near.push(run.trains.apart());
        if (run.trains.stopped >= 0) stops++;
      }
      expect(stops).toBe(0);
      expect(Math.min(...near)).toBeGreaterThan(1);
    }
  });

  // found by the fuzzer: a plate opened solved, and a cog lifted off it straight away
  it.each([TWICE(), ...LEVELS.filter((l) => l.rig?.kind === 'trains')])(
    'has a train that was put in step in the middle of a crossing go on out of it, whatever the cogs do next: $id',
    (made) => {
      const { n, d } = made.dials[0].want;
      for (const next of [0, n / d / 2, -n / d])
        for (let i = 0; i < 40; i++) {
          const run = new Run(made).go(0, i * 0.4);
          for (let k = 0; k < 1 + (i % 3); k++) run.rig.step(DT, (run.spring += SPRING_SPEED * DT), n / d, Infinity);
          expect(watch(run, next, 20).near, `${next}, after ${i}`).toBeGreaterThan(1);
        }
    },
  );

  it('stands where the spring does, and is not taken back where the spring is', () => {
    for (const made of [HALF(), TWICE()]) {
      const run = new Run(made).go(1, 5),
        where = () => [run.rig.cakes?.gone, run.rig.cakes?.hands, run.rig.trains?.red, run.rig.trains?.blue];
      const was = where();
      for (const spring of [run.spring, run.spring + 3]) run.rig.step(DT, spring, 1, -1);
      expect(where()).toEqual(was);
      run.rig.step(DT, run.spring + 2.9, 1, -1);
      expect(where()).not.toEqual(was);
    }
  });

  it('is heard as it does what it is for, once for each, and only in step', () => {
    for (const [made, right, wrong] of [
      [HALF(), -0.5, -1],
      [TWICE(), -2, -1],
    ] as const) {
      const run = new Run(made);
      let rang = 0;
      const count = () => (rang += run.rig.rang ? 1 : 0);
      run.go(wrong, 30, count);
      expect(rang).toBe(0);
      run.go(right, 10).go(right, 60, count);
      // the spring goes 8.6 times round: six cakes to each, and one time round for a train
      expect(rang).toBeGreaterThan(made.rig!.kind === 'cakes' ? 48 : 7);
      expect(rang).toBeLessThan(made.rig!.kind === 'cakes' ? 55 : 10);
    }
  });

  it('comes to the same a long frame at a time', () => {
    for (const speed of [-1, 1, 3, -2]) {
      const run = new Run(TWICE());
      let near = Infinity;
      for (let i = 0; i < 900; i++) {
        run.rig.step(0.1, (run.spring += SPRING_SPEED * 0.1), i % 40 < 30 ? speed : 0, -1);
        near = Math.min(near, run.trains.apart());
      }
      expect(near).toBeGreaterThan(1);
    }
  });
});

/** A level of the test's own with a stage of this kind to it. */
const staged = (kind: StageKind) =>
  readLevel({
    id: 'staged',
    name: 'Staged',
    holes: [
      [0, 0],
      [0, 6],
      [0, 3],
    ],
    dials: [{ hole: 1, want: { n: 1, d: 1 }, tier: 0, size: 1 }],
    middle: [2, 3],
    tray: { kind: 'parts', sizes: [1] },
    rig: { kind, scale: 1, at: [4, 3], spring: [12, 6], last: [12, 6], beats: [1, 1] },
  });

describe('what must always be so of a rig', () => {
  /** One of the levels played for so long, solved or not. */
  const played = (id: string, solve: boolean, seconds: number) => {
    const of = LEVELS.find((l) => l.id === id)!,
      { game } = newGame(null, contentOf([of])),
      rig = new Rig();
    rig.opened(of);
    if (solve) for (const part of game.answers[id]![0]) expect(game.place(part)).toBe(null);
    for (let t = 0; t < seconds; t += DT) {
      game.step(DT);
      rig.step(DT, game.motion.spring, game.motion.turning(0), game.solvedFor);
    }
    return { game, rig };
  };

  it('holds as it is played', () => {
    for (const id of ['the-gap', 'the-other-way-about'])
      for (const solve of [false, true]) {
        const { game, rig } = played(id, solve, 8);
        expect([game.solved, rig.lamps]).toEqual([solve, solve ? 1 : 0]);
        expect(checkRig(rig, game)).toEqual([]);
      }
  });

  it('is broken by lamps lit on a plate that is not solved, or that say what is no share of anything', () => {
    const { game, rig } = played('the-gap', false, 1);
    rig.lamps = 0.5;
    expect(checkRig(rig, game)).toEqual(["the rig's lamps are lit, and the plate is not solved"]);
    rig.lamps = -1;
    expect(checkRig(rig, game)).toEqual(["the light in the rig's lamps stands at -1"]);
    rig.lamps = NaN;
    expect(checkRig(rig, game)).toEqual(["the light in the rig's lamps stands at NaN"]);
    const done = played('the-gap', true, 8);
    done.rig.lamps = 1.1;
    expect(checkRig(done.rig, done.game)).toEqual(["the light in the rig's lamps stands at 1.1"]);
  });

  it('is broken by a rig that is not the level’s', () => {
    const { game } = played('the-gap', false, 1);
    expect(checkRig(new Rig(), game)).toEqual(['the rig is null, and the level has cakes']);
    expect(checkRig(played('the-other-way-about', false, 1).rig, game)).toEqual([
      'the rig is trains, and the level has cakes',
    ]);
  });

  it('is broken by two trains in each other, or one that is nowhere', () => {
    const { game, rig } = played('the-other-way-about', false, 1),
      trains = rig.trains!;
    trains.apart = () => 0.4;
    expect(checkRig(rig, game)).toEqual(['the two trains are 0.4 of a car apart']);
    // with a car between them they touch
    trains.apart = () => 1;
    expect(checkRig(rig, game)).toEqual(['the two trains are 1 of a car apart']);
    trains.apart = () => 9;
    trains.blue = NaN;
    expect(checkRig(rig, game)).toEqual(['a train is nowhere']);
  });

  it('is broken by a drawing that is nowhere, or that is right and has its chalk off what is painted', () => {
    for (const id of ['first-flower', 'garland'])
      for (const solve of [false, true]) {
        const { game, rig } = played(id, solve, 10);
        expect([game.solved, rig.drawing!.done]).toEqual([solve, solve ? 1 : 0]);
        expect(checkRig(rig, game), id).toEqual([]);
      }
    /** What is said of one with something of it put so, and of its one crank with the chalk so far off. */
    const said = (more: Partial<Drawing>, off?: number) => {
      const { game, rig } = played('first-flower', false, 1);
      Object.assign(rig.drawing!, more);
      if (off !== undefined) Object.assign(rig.drawing!.cranks[0], { off: () => off, up: () => 0 });
      return checkRig(rig, game);
    };
    expect(said({ gone: NaN }, 0)).toEqual(['what is drawn on is nowhere']);
    expect(said({ lifted: Infinity }, 0)).toEqual(['what is drawn on is nowhere']);
    // and not where the one makes up for the other
    expect(said({ gone: Infinity, lifted: Infinity }, 0)).toEqual(['what is drawn on is nowhere']);
    expect(said({ gone: Infinity, lifted: -Infinity }, 0)).toEqual(['what is drawn on is nowhere']);
    expect(said({ done: -0.1 })).toEqual(['-0.1 of the drawing is made']);
    expect(said({ done: 1.1 }, 0)).toEqual(['1.1 of the drawing is made']);
    expect(said({ done: 1 }, 0)).toEqual([]);
    expect(said({}, NaN)).toEqual(['chalk 0 is nowhere']);
    expect(said({ done: 0 }, 0.5)).toEqual([]);
    expect(said({ done: 0.2 }, 0.01)).toEqual([]);
    expect(said({ done: 0.2 }, 0.5)).toEqual(['the drawing is right, and chalk 0 is 0.5 off what is painted']);
  });

  it('is broken by a rake that is up off a drawing that is right, or that is no share of the way up', () => {
    const said = (up: number, done: number) => {
      const { rig, game } = played('first-flower', false, 2),
        { drawing } = rig;
      expect(checkRig(rig, game)).toEqual([]);
      drawing!.done = done;
      drawing!.cranks[0].off = () => 0;
      drawing!.cranks[0].up = () => up;
      return checkRig(rig, game);
    };
    expect(said(1, 0)).toEqual([]);
    expect(said(0, 1)).toEqual([]);
    expect(said(0.1, 0.1)).toEqual(['the drawing is right, and rake 0 is 0.1 of the way up off it']);
    for (const up of [1.1, -0.1, NaN]) expect(said(up, 0)).toEqual([`rake 0 is ${up} of the way up`]);
  });

  it('is broken by a draughtsman whose cam is nowhere, or whose chalk is off a picture that is right', () => {
    for (const solve of [false, true]) {
      const { game, rig } = played('curiosity', solve, 11);
      expect([game.solved, rig.draughtsman!.done]).toEqual([solve, solve ? 1 : 0]);
      expect(checkRig(rig, game)).toEqual([]);
    }
    /** What is said of one with something of it put so, and with the chalk so far off. */
    const said = (more: Partial<Draughtsman>, off = 0) => {
      const { game, rig } = played('curiosity', false, 1);
      Object.defineProperty(Object.assign(rig.draughtsman!, more), 'off', { value: off });
      return checkRig(rig, game);
    };
    for (const more of [{ gone: NaN }, { blue: Infinity }, { gone: Infinity, blue: Infinity }])
      expect(said(more)).toEqual(['a cam is nowhere']);
    expect(said({}, NaN)).toEqual(['a cam is nowhere']);
    expect(said({ done: 1.1 })).toEqual(['1.1 of the picture is made']);
    expect(said({ done: -0.1 })).toEqual(['-0.1 of the picture is made']);
    expect(said({ felt: 2 })).toEqual(['2 of the way over is where the felt is']);
    expect(said({ lifted: NaN })).toEqual(['NaN of the way up is where the chalk is']);
    expect(said({ done: 1, felt: 1, lifted: 1 })).toEqual([]);
    expect(said({ done: 0 }, 0.5)).toEqual([]);
    expect(said({ done: 0.2 }, 0.01)).toEqual([]);
    expect(said({ done: 0.2 }, 0.5)).toEqual(['the picture is right, and the chalk is 0.5 off what is painted']);
  });

  it('is broken by a stage whose players are through each other, or nowhere', () => {
    /** What is said of a stage of this kind with its players put so. */
    const said = (kind: StageKind, act: object, more: Partial<Stage> = {}) => {
      const of = staged(kind),
        rig = new Rig();
      rig.opened(of);
      Object.assign(rig.stage!.act, act);
      Object.assign(rig.stage!, more);
      return checkRig(rig, { level: of, solved: false } as unknown as Parameters<typeof checkRig>[1]);
    };
    for (const kind of STAGES) expect(said(kind, {}), kind).toEqual([]);
    const through = (kind: string, v: number) => [`a player on the stage of the ${kind} is ${v} through its part`];
    expect(said('seals', { red: 1.1 })).toEqual(through('seals', 1.1));
    expect(said('seals', { blue: -0.1 })).toEqual(through('seals', -0.1));
    expect(said('frog', { blue: 0, down: 2 })).toEqual(['the frog is 2 of the way over']);
    expect(said('seals', {}, { jolt: NaN })).toEqual(through('seals', NaN));
    expect(said('seals', { ball: { live: true, x: 0, y: Infinity } })).toEqual(['the ball is nowhere']);
    expect(said('cuckoo', {}, { b: NaN })).toEqual(['something on the stage of the cuckoo is nowhere']);
    expect(said('smiths', { red: 0.2, blue: 0.2 })).toEqual(['one hammer is through the other']);
    expect(said('smiths', { red: 0.2, blue: 0.3 })).toEqual([]);
    expect(said('smiths', { red: 0.3, blue: 0 })).toEqual([]);
    expect(said('cuckoo', { red: 0.2, blue: 0.6 })).toEqual(['the cuckoo is through its door']);
    expect(said('cuckoo', { red: 0.5, blue: 0.6 })).toEqual([]);
    expect(said('cuckoo', { red: 0.2, blue: 0.3 })).toEqual([]);
    // a bird is out a little way past the sill before it is through anything
    expect(said('cuckoo', { red: 0.2, blue: 0.39 })).toEqual([]);
    expect(said('frog', { down: 0.5, blue: 0.2 })).toEqual(['a frog that is knocked down is in the air']);
    // and no one else is a frog
    expect(said('seals', { down: 0.5, blue: 0.2 })).toEqual([]);
  });

  it('is broken by a cake that is off its belt, or cakes that are nowhere', () => {
    const { game, rig } = played('the-gap', false, 1),
      belt = rig.cakes!,
      [cake] = belt.cakes.filter((c) => c.live),
      was = cake.past;
    cake.past = belt.after + 1;
    expect(checkRig(rig, game)).toEqual([`a cake is ${belt.after + 1} past the hands`]);
    cake.past = -belt.before - 1;
    expect(checkRig(rig, game)).toEqual([`a cake is ${-belt.before - 1} past the hands`]);
    // at either end of it a cake is on it yet
    for (const end of [belt.after, -belt.before]) {
      cake.past = end;
      expect(checkRig(rig, game)).toEqual([]);
    }
    cake.past = was;
    belt.gone = NaN;
    expect(checkRig(rig, game)).toEqual(['the cakes or the hands are nowhere']);
  });
});
