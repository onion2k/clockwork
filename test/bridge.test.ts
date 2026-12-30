/** The goats at a bridge that holds one of them: over one at a time where the two wheels take turns, and in the water where not. */
import { describe, expect, it } from 'vitest';
import { Bridge, PLANKS, WAITS, type Going } from '../src/bridge';

const TURN = Math.PI * 2;
/** How a wheel goes: its speed, its jumps to a turn of the spring, and which half of a beat it goes in. */
interface How {
  readonly speed: number;
  readonly jumps: number;
  readonly half?: 0 | 1;
}
const RIGHT = { want: { n: 1, d: 4 }, beat: { n: 1, d: 1 } };
const jumped = (beats: number) => Math.floor(beats) + Math.min(1, Math.max(0, (beats - Math.floor(beats) - 0.25) * 2));

/** A bridge, and two wheels to go over it by, a sixtieth of a second at a time or longer. */
class Bench {
  readonly bridge: Bridge;
  turns = 0;
  constructor(readonly dials = [RIGHT, RIGHT]) {
    this.bridge = new Bridge(dials);
  }
  private going({ speed, jumps, half = 0 }: How, by: number): Going {
    const at = (turns: number) => jumps * turns + half / 2,
      now = at(this.turns + by),
      steps = jumps ? (jumped(now) - jumped(at(this.turns))) / jumps : by;
    return { turned: speed * steps * TURN, speed, jumps, beat: now - Math.floor(now) };
  }
  run(
    turns: number,
    a: How,
    b: How,
    {
      right = false,
      atOnce = false,
      dt = 1 / 60,
      each = () => {},
    }: { right?: boolean; atOnce?: boolean; dt?: number; each?: (bridge: Bridge) => void } = {},
  ) {
    const by = (0.9 * dt) / TURN;
    for (let i = 0; i < turns / by; i++) {
      const how = [this.going(a, by), this.going(b, by)] as const;
      this.bridge.step(how, { gone: by * TURN, dt, right, lit: right, atOnce });
      this.turns += by;
      expect(this.bridge.amiss()).toEqual([]);
      each(this.bridge);
    }
    return this.bridge;
  }
}
const A = { speed: 0.25, jumps: 1 },
  B = { ...A, half: 1 } as const,
  WHOLE = { speed: 0.25, jumps: 0 };
const on = ({ rows }: Bridge) => rows.filter((row) => row.isOn).length;
/** How many have fallen in, by how often the time since the last two did begins again. */
const falls = () => {
  let was = Infinity,
    n = 0;
  return {
    each: ({ fell }: Bridge) => {
      if (fell.since < was) n++;
      was = fell.since;
    },
    get n() {
      return n;
    },
  };
};

describe('two goats and a bridge that holds one', () => {
  it('go over one at a time, for twenty turns, where the wheels take turns; and each stands on the bank between', () => {
    const bench = new Bench(),
      went = new Set<number>();
    bench.run(2, A, B, { right: true });
    bench.run(20, A, B, {
      right: true,
      each: (bridge) => {
        expect(bridge.inStep).toBe(true);
        expect(on(bridge)).toBeLessThan(2);
        if (on(bridge)) went.add(bridge.rows.findIndex((row) => row.isOn));
        // one that is not on its way over is on a bank
        for (const row of bridge.rows)
          if (Math.abs(row.past + WAITS) < 1e-3) expect(Math.abs(row.past)).toBeGreaterThan(PLANKS);
      },
    });
    expect([...went].sort()).toEqual([0, 1]);
    expect(bench.bridge.fell.since).toBe(Infinity);
    expect([bench.bridge.made, bench.bridge.well]).toEqual([true, true]);
  });

  it('meet at every crossing where both go at the same moment', () => {
    const bench = new Bench(),
      seen = falls();
    bench.run(6, A, A);
    bench.run(10, A, A, { each: seen.each });
    expect(seen.n).toBeGreaterThanOrEqual(10);
    expect(Math.abs(bench.bridge.fell.at)).toBeLessThan(0.02);
    expect(bench.bridge.well).toBe(false);
  });

  it('meet where either has a wheel that never waits, and where both have', () => {
    for (const [a, b] of [
      [WHOLE, B],
      [A, WHOLE],
      [WHOLE, WHOLE],
    ] as const) {
      const bench = new Bench(),
        seen = falls();
      bench.run(8, a, b);
      bench.run(10, a, b, { each: seen.each });
      expect(seen.n, JSON.stringify([a, b])).toBeGreaterThanOrEqual(9);
    }
  });

  it('meet now and then where one goes twice as often, and some are over dry', () => {
    const bench = new Bench(),
      seen = falls();
    let dry = 0,
      was = true;
    bench.run(8, A, { speed: 0.5, jumps: 2 });
    bench.run(
      12,
      A,
      { speed: 0.5, jumps: 2 },
      {
        each: (bridge) => {
          seen.each(bridge);
          if (bridge.well && !was) dry++;
          was = bridge.well;
        },
      },
    );
    expect(seen.n).toBeGreaterThan(5);
    expect(dry).toBeGreaterThan(5);
  });

  it('have one of them left standing in the middle where its wheel goes too far or not far enough at a jump', () => {
    for (const speed of [0.125, 0.5]) {
      const bench = new Bench(),
        seen = falls();
      bench.run(10, { ...A, speed }, B);
      bench.run(12, { ...A, speed }, B, { each: seen.each });
      expect(seen.n, `${speed}`).toBeGreaterThan(4);
    }
  });

  it('go over by themselves where the other is still, and backwards where their wheel is; and stand where nothing goes', () => {
    const still = { speed: 0, jumps: 0 },
      bench = new Bench();
    const before = bench.bridge.rows[1].gone;
    bench.run(6, A, still);
    expect([bench.bridge.fell.since, bench.bridge.well, bench.bridge.rows[1].gone]).toEqual([Infinity, true, before]);
    const at = bench.bridge.rows[0].gone;
    bench.run(3, { speed: -0.25, jumps: 1 }, still);
    expect(bench.bridge.rows[0].gone).toBeLessThan(at - 2);
  });

  it('are put in order with nobody fallen in, as a plate comes right with two about to meet', () => {
    const met = (right: boolean) => {
      const bench = new Bench();
      for (const row of bench.bridge.rows) row.gone = 5 - 0.1;
      let first = 0,
        ran = 0;
      bench.run(4, A, B, { right, each: (bridge) => { ran++; if (bridge.inStep && !first) first = ran; } }); // prettier-ignore
      return { fell: bench.bridge.fell.since < Infinity, first: first / 60 };
    };
    const { fell, first } = met(true);
    expect(fell).toBe(false);
    // within a second and a half
    expect(first).toBeGreaterThan(0);
    expect(first).toBeLessThan(1.5);
    // which they would have, if it had not
    expect(met(false).fell).toBe(true);
  });

  it('are not to be seen again once they are in the water, and those that come after them are dry', () => {
    const bench = new Bench(),
      wet = [new Set<number>(), new Set<number>()];
    let dry = 0;
    bench.run(12, A, A, {
      each: ({ rows }) => {
        rows.forEach((row, i) => {
          for (let n = row.first - 1; n <= row.first + 1; n++)
            if (row.isWet(n)) wet[i].add(n);
            else {
              expect(wet[i].has(n), `${n}`).toBe(false);
              if (n < row.gone) dry++;
            }
        });
      },
    });
    expect(wet[0].size).toBeGreaterThan(5);
    // but for the first of all, who was over already, none has got to the far side
    expect(dry).toBeGreaterThan(0);
    bench.run(3, A, B, { right: true });
    for (const row of bench.bridge.rows) for (const n of [-1, 0, 1]) expect(row.isWet(row.first + n)).toBe(false);
  });

  it('are heard once as each has been over, and not at all on a plate that is found right', () => {
    let heard = 0;
    const each = (bridge: Bridge) => void (heard += Number(bridge.rang));
    const bench = new Bench();
    bench.run(12, A, B, { right: true, each });
    expect(heard).toBe(1);
    bench.run(2, A, A, { each });
    bench.run(12, A, B, { right: true, each });
    expect(heard).toBe(2);
    heard = 0;
    new Bench().run(6, A, B, { right: true, atOnce: true, each: (b) => { each(b); expect(b.inStep).toBe(true); } }); // prettier-ignore
    expect(heard).toBe(0);
  });

  it('are said to be amiss where the plate has been right for a while and one of them is told the other one’s beat', () => {
    // what it was told where the wheel that ticks for the second row had been put on first
    const bridge = new Bridge([RIGHT, RIGHT]),
      dt = 1 / 60,
      by = (0.9 * dt) / TURN;
    let turns = 0;
    const said = (seconds: number) => {
      for (let i = 0; i < seconds / dt; i++) {
        const was = turns;
        turns += by;
        const going = (half: number): Going => ({
          ...A,
          turned: A.speed * (jumped(turns + half / 2) - jumped(was + half / 2)) * TURN,
          beat: (turns + 0.5) % 1,
        });
        bridge.step([going(0), going(1)], { gone: by * TURN, dt, right: true, lit: true, atOnce: false });
      }
      return bridge.amiss();
    };
    expect(said(1.5)).toEqual([]);
    expect(said(9).join()).toMatch(/the plate has been right for .* and the two do not take turns yet/);
  });

  it('say the same of a frame that comes late, and of a wheel that is to go backwards, or twice to a turn', () => {
    for (const [dial, a] of [
      [RIGHT, A],
      [
        { want: { n: -1, d: 4 }, beat: { n: 1, d: 1 } },
        { speed: -0.25, jumps: 1 },
      ],
      [
        { want: { n: 1, d: 1 }, beat: { n: 2, d: 1 } },
        { speed: 1, jumps: 2 },
      ],
    ] as const)
      for (const dt of [1 / 60, 0.4, 3]) {
        const well = new Bench([dial, dial]);
        well.run(20, a, { ...a, half: 1 }, { right: true, dt });
        expect([well.bridge.fell.since, well.bridge.inStep, well.bridge.made]).toEqual([Infinity, true, true]);
        const bad = new Bench([dial, dial]);
        bad.run(20, a, a, { dt });
        // two in the water at every one of the last few, whenever it is looked at
        expect(bad.bridge.fell.since, `${dt}`).toBeLessThan(9);
        expect(bad.bridge.well, `${dt}`).toBe(false);
      }
  });
});
