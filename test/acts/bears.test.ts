/** Two bears with a saw between them. */
import { describe, expect, it } from 'vitest';
import type { Cue } from '../../src/acts/act';
import { Bears, TAUT } from '../../src/acts/bears';
import type { StagePlan } from '../../src/level';
import { lift, Stage } from '../../src/stage';
import type { Told } from '../../src/rig';
import { level, played, poses, SPRING, told, TURN } from '../staging';

/** Every sort of speed that is not the right one. */
const WRONG = [0, 0.5, 2, -1, 1.5, 0.25, -0.5, 4 / 3, 0.75, 9 / 8];
const stage = () => {
  const at = level('bears', 1, 1);
  return new Stage(at.rig as StagePlan, at);
};
const of = (s: Stage) => s.act as Bears;
/** So many seconds of it, with the last wheel right unless it is told otherwise. */
const go = (s: Stage, seconds: number, more: Partial<Told> = {}, each: () => void = () => undefined) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    s.step(told({ gone: SPRING / 60, speed: 1, right: true, ...more }));
    each();
  }
};
const wrong = { speed: 0.5, right: false };
/** The act by itself, told where the two rods are and nothing of how they came there. */
const cue = (more: Partial<Cue>): Cue => ({
  a: 0,
  b: 0,
  red: 0.5,
  blue: 0.5,
  dt: 1 / 60,
  whole: false,
  half: false,
  right: true,
  heard: false,
  calm: false,
  ...more,
});
/** One that has just had a slice come off, and is told so by the step it comes off in. */
const sliced = () => {
  const s = stage();
  for (let i = 0; i < 6000 && of(s).fell > 0; i++) go(s, 1 / 60);
  expect(of(s).fell).toBe(0);
  return s;
};

describe('two bears', () => {
  it('give as the other pulls, all the way each time, and the saw between them is level', () => {
    const late = poses('bears', 1, ({ act: { red, blue } }) => ({ red, blue })).slice(300);
    for (const { red, blue } of late) expect(red + blue).toBeCloseTo(1, 6);
    expect(Math.min(...late.map((p) => p.red))).toBeCloseTo(0, 2);
    expect(Math.max(...late.map((p) => p.red))).toBeCloseTo(1, 2);
  });

  it('lean in for longer than they pull back, and each does his part by the same cam turned over', () => {
    const at = (half: 0 | 1, u: number) => lift('bears', half, u);
    // in from a little after the beat, there for a moment, back, and still again as the beat ends
    for (const [u, v] of [
      [0, 0],
      [0.04, 0],
      [0.32, 0.5],
      [0.6, 1],
      [0.64, 1],
      [0.8, 0.5],
      [0.96, 0],
      [0.99, 0],
    ]) {
      expect(at(0, u), `${u}`).toBeCloseTo(v, 9);
      expect(at(1, u), `${u}`).toBeCloseTo(1 - v, 9);
    }
  });

  it('cannot pull the saw longer than it is: the one that comes to it last is held off his rod till the other gives', () => {
    let held = '';
    for (const speed of WRONG) {
      let last: 'red' | 'blue' | null = null,
        // they are found so as the level opens, with nothing told of it
        found = true;
      played('bears', speed, 60, ({ a, b, act, jolted }) => {
        const red = lift('bears', 0, a),
          blue = lift('bears', 1, b);
        if (red + blue >= 1 - TAUT) {
          expect([act.red, act.blue]).toEqual([red, blue]);
          expect(jolted).toBe(false);
          last = null;
          found = false;
          return;
        }
        // told once, as it is pulled tight
        if (!found) expect(jolted).toBe(!last);
        if (!last) {
          last = red > blue ? 'red' : 'blue';
          held += last;
        }
        const [free, other] = last === 'red' ? [act.blue, blue] : [act.red, red];
        expect(free).toBe(other);
        expect(act.red + act.blue).toBeCloseTo(1 - TAUT, 9);
      });
    }
    expect(held).toMatch(/red/);
    expect(held).toMatch(/blue/);
  });

  it('are not held by a saw that is only just as long as they are apart', () => {
    const act = new Bears();
    act.step(cue({ red: 1 - TAUT, blue: 0 }));
    expect(act).toMatchObject({ red: 1 - TAUT, blue: 0, jolted: false });
    act.step(cue({ red: 0.9 - TAUT, blue: 0 }));
    expect(act).toMatchObject({ red: 1 - TAUT, blue: 0, jolted: true });
  });

  it('are both seen to give at once, and both to pull, wherever the last wheel is wrong and goes round', () => {
    for (const speed of WRONG.filter((v) => v)) {
      let both = 0,
        jolts = 0;
      played('bears', speed, 60, ({ act, jolted }) => {
        both = Math.max(both, act.red + act.blue);
        jolts += jolted ? 1 : 0;
      });
      expect(both, `${speed}`).toBeGreaterThan(1.7);
      expect(jolts, `${speed}`).toBeGreaterThan(2);
    }
  });
});

describe('the log they are at', () => {
  it('is whole to begin with, and the saw on the top of it', () => {
    expect(new Bears()).toMatchObject({ cut: 0, low: 0, fell: Infinity, fed: 1, dust: 0 });
  });

  it('is cut where the saw is as good as straight, and neither where it is bent nor where it is held', () => {
    const cuts = (red: number, blue: number) => {
      const act = new Bears();
      act.step(cue({ red, blue }));
      act.step(cue({ red: red - 0.01, blue: blue + 0.01 }));
      return act.cut > 0;
    };
    expect(cuts(0.5, 0.5)).toBe(true);
    expect(cuts(0.5, 0.61)).toBe(true);
    expect(cuts(0.5, 0.63)).toBe(false);
    expect(cuts(0.9, 0.9)).toBe(false);
    expect(cuts(0.5, 0.45)).toBe(true);
    expect(cuts(0.5, 0.43)).toBe(false);
  });

  it('is cut by a sixth of the way for each pull, and by none of it while they are still', () => {
    const s = stage();
    go(s, 6);
    let { cut } = of(s),
      { red } = s.act,
      cuts = 0;
    expect(cut).toBeGreaterThan(0);
    go(s, 40, {}, () => {
      const now = of(s);
      if (now.cut > cut) {
        expect(now.cut - cut).toBeCloseTo(0.17 * Math.abs(now.red - red), 9);
        // and the saw lies at the foot of what it has cut
        expect(now.low).toBe(now.cut);
        cuts++;
      } else if (now.cut < cut) expect([now.cut, now.fell]).toEqual([0, 0]);
      cut = now.cut;
      red = now.red;
    });
    expect(cuts).toBeGreaterThan(500);
    go(s, 1, { gone: 0 }, () => {
      expect(of(s).cut).toBe(cut);
    });
  });

  it('is cut through in six pulls, and not a moment sooner', () => {
    const s = sliced();
    go(s, 1.9);
    expect(of(s)).toMatchObject({ fed: 1 });
    let pulls = 0,
      { red } = s.act;
    const from = of(s).cut;
    for (let i = 0; i < 6000 && of(s).fell > 0; i++) {
      go(s, 1 / 60);
      pulls += Math.abs(s.act.red - red);
      red = s.act.red;
    }
    expect(of(s).fell).toBe(0);
    expect((1 - from) / 0.17).toBeLessThanOrEqual(pulls + 1e-9);
    expect((1 - from) / 0.17).toBeGreaterThan(pulls - 0.2);
  });

  it('is never cut where the last wheel is wrong, even as the two go by each other in time: the saw is on the top of it', () => {
    for (const speed of WRONG) {
      let near = 0;
      const s = played('bears', speed, 90, ({ act }) => {
        const { cut, low, fell, dust, red, blue } = act as Bears;
        if (Math.abs(red + blue - 1) < 0.05) near++;
        expect([cut, low, fell, dust]).toEqual([0, 0, Infinity, 0]);
      });
      expect(near, `${speed}`).toBeGreaterThan(50);
      expect(of(s).fed).toBe(1);
    }
  });

  it('is not cut before they are in time, though the wheel is right', () => {
    let early = 0;
    const s = stage();
    go(s, 3, {}, () => {
      const { a, b, cut } = { ...s, cut: of(s).cut },
        out = lift('bears', 0, a) + lift('bears', 1, b) - 1;
      if (out > -TAUT && out <= 0.12) return;
      early++;
      expect(cut).toBe(0);
    });
    expect(early).toBeGreaterThan(5);
    expect(of(s).cut).toBeGreaterThan(0);
  });

  it('has the saw spring out of it as they fall out of time, and keeps what has been cut', () => {
    const s = stage();
    while (of(s).cut < 0.6) go(s, 1 / 60);
    const { cut } = of(s);
    let low = of(s).low;
    go(s, 0.8, wrong, () => {
      const now = of(s);
      expect(now.low).toBeLessThanOrEqual(low);
      low = now.low;
      expect(now.cut).toBe(cut);
    });
    expect(low).toBe(0);
    go(s, 10, wrong);
    expect(of(s)).toMatchObject({ cut, low: 0 });
    // and has it let down to where it was before it goes on, by a share of what is left in each moment
    let down = 0;
    for (let i = 0; i < 600 && of(s).cut === cut; i++) {
      const was = of(s).low;
      go(s, 1 / 60);
      const now = of(s).low;
      if (now === was || now >= cut) continue;
      down++;
      expect(cut - now).toBeCloseTo((cut - was) * Math.exp(-7 / 60), 9);
    }
    expect(down).toBeGreaterThan(20);
    expect(of(s).cut).toBeGreaterThan(cut);
    expect(of(s).low).toBe(of(s).cut);
  });

  it('gives dust while it is cut, a little more in each moment and then no more', () => {
    const s = stage();
    let { cut, dust } = of(s),
      full = 0;
    go(s, 60, {}, () => {
      const now = of(s),
        cutting = now.cut > cut || now.fell === 0;
      expect(now.dust).toBeCloseTo((cutting ? 1 : 0) + (dust - (cutting ? 1 : 0)) * Math.exp(-8 / 60), 9);
      if (now.dust > 0.95) full++;
      ({ cut, dust } = now);
    });
    expect(full).toBeGreaterThan(100);
  });
});

describe('a slice that has come off', () => {
  it('is told by how long ago, and the next has a new cut to be made', () => {
    const s = sliced();
    expect(of(s)).toMatchObject({ cut: 0, low: 1, fed: 0 });
    let since = 0;
    go(s, 3, {}, () => {
      since += 1 / 60;
      expect(of(s).fell).toBeCloseTo(since, 9);
    });
    // it goes on being told however the plate is changed
    go(s, 1, wrong);
    expect(of(s).fell).toBeCloseTo(4, 6);
  });

  it('leaves the saw to be lifted out before the log is moved on, and the log to be there before it is cut', () => {
    const s = sliced();
    let { low, fed } = of(s),
      moved = 0,
      lifted = 0,
      left = 0;
    for (let i = 0; i < 300 && of(s).cut === 0; i++) {
      go(s, 1 / 60);
      const now = of(s);
      if (now.cut > 0) break;
      if (now.low === 1) {
        // it stays where it is till the slice has fallen clear
        left++;
        expect(now.fed).toBe(0);
      } else if (now.low > 0) {
        lifted++;
        expect(now.fed).toBe(0);
        expect(now.low).toBeCloseTo(low * Math.exp(-7 / 60), 9);
      } else if (now.fed < 1) {
        moved++;
        expect(now.fed - fed).toBeCloseTo(1 / 60 / 0.7, 9);
      }
      if (now.fed < 1) expect(now.cut).toBe(0);
      ({ low, fed } = now);
    }
    expect(left / 60).toBeGreaterThan(0.36);
    expect(left / 60).toBeLessThan(0.42);
    // two thirds of a second to lift the saw out, and as much for the log
    expect(lifted / 60).toBeGreaterThan(0.6);
    expect(lifted / 60).toBeLessThan(0.7);
    expect(moved / 60).toBeGreaterThan(0.6);
    expect(moved / 60).toBeLessThan(0.72);
    expect(of(s).fed).toBe(1);
    expect(of(s).cut).toBeGreaterThan(0);
  });

  it('has the log moved on though the plate is wrong again', () => {
    const s = sliced();
    go(s, 2, wrong);
    expect(of(s)).toMatchObject({ cut: 0, low: 0, fed: 1 });
  });
});

describe('two bears with less motion asked for', () => {
  it('saw half way down the log and no further, and nothing falls', () => {
    const s = stage();
    let still = 0;
    go(s, 60, { calm: true }, () => {
      const { cut, low, fell, dust, fed } = of(s);
      expect(cut).toBeLessThan(0.51);
      expect([fell, dust, fed]).toEqual([Infinity, 0, 1]);
      if (cut >= 0.5) {
        still++;
        expect(low).toBe(cut);
      }
    });
    expect(still).toBeGreaterThan(1000);
    // they go on with it all the same
    let [least, most] = [1, 0];
    go(s, 8, { calm: true }, () => {
      least = Math.min(least, s.act.red);
      most = Math.max(most, s.act.red);
    });
    expect(most - least).toBeGreaterThan(0.98);
  });

  it('have what was falling gone, and the log where it should be', () => {
    const s = sliced();
    go(s, 0.2);
    expect(of(s).low).toBeGreaterThan(0);
    go(s, 1 / 60, { calm: true });
    expect(of(s)).toMatchObject({ fell: Infinity, fed: 1, dust: 0 });
    expect(of(s).low).toBeLessThanOrEqual(of(s).cut);
    expect(s.act.amiss()).toEqual([]);
  });
});

describe('what should never be of two bears', () => {
  const told = (more: Partial<Record<'red' | 'blue' | 'cut' | 'low' | 'fed', number>>) =>
    Object.assign(of(stage()), { red: 0.5, blue: 0.5, cut: 0.4, low: 0.4, fed: 1, ...more }).amiss();

  it('is told by name, and nothing else is', () => {
    for (const fine of [
      {},
      { cut: 0, low: 0 },
      { cut: 0.999, low: 0.999 },
      { low: 0 },
      { red: 1 - TAUT, blue: 0 },
      { red: 1, blue: 1 },
      // a slice has just come off; and the log is on its way
      { cut: 0, low: 1, fed: 0 },
      { cut: 0, low: 0, fed: 0.5 },
    ])
      expect(told(fine), JSON.stringify(fine)).toEqual([]);
    const bad = (more: Parameters<typeof told>[0], why: RegExp) => {
      expect(told(more), JSON.stringify(more)).toHaveLength(1);
      expect(told(more)[0]).toMatch(why);
    };
    bad({ cut: 1 }, /the saw is 1 of the way through/);
    bad({ cut: -0.01, low: -0.01 }, /-0.01 of the way through/);
    bad({ cut: NaN, low: 0 }, /NaN of the way through/);
    bad({ low: 0.41 }, /where nothing has been cut/);
    bad({ low: -0.01 }, /where nothing has been cut/);
    bad({ cut: 0, low: 0.01, fed: 0.5 }, /moved on with the saw in it/);
    bad({ cut: 0, low: 0, fed: 1.01 }, /moved on with the saw in it/);
    bad({ cut: 0, low: 0, fed: -0.01 }, /moved on with the saw in it/);
    bad({ red: 0.9 - TAUT, blue: 0.09 }, /longer than it is/);
  });

  it('is not so at any speed, nor as the plate goes from right to wrong and back', () => {
    const s = stage();
    let slices = 0;
    for (const more of [{}, wrong, {}, { speed: 2, right: false }, {}, { calm: true }, {}])
      go(s, 25, more, () => {
        expect(s.act.amiss()).toEqual([]);
        if (of(s).fell === 0) slices++;
      });
    expect(slices).toBeGreaterThan(3);
  });
});

describe('the sound of the saw', () => {
  it('is heard once to a pull of each, and only while it is lit', () => {
    const s = stage();
    s.step(told({ gone: TURN / 400, speed: 1, right: true, atOnce: true }));
    let rang = 0;
    go(s, 20, { lit: true }, () => (rang += s.rang ? 1 : 0));
    expect(rang).toBeGreaterThan(8);
    go(s, 20, {}, () => {
      expect(s.rang).toBe(false);
    });
  });
});
