/**
 * Three who keep time: the spring's, and one to each of a level's two last wheels. What is written for them and what is
 * refused, and that each of the two is seen to be right or wrong by itself, whatever the other is doing.
 */
import { describe, expect, it } from 'vitest';
import { fuzz } from '../scripts/fuzzer';
import { idle, lopsided } from '../scripts/levels';
import { level as made, parts, trio } from '../src/chapters/making';
import { createApi, type DebugHost } from '../src/debug';
import type { Game } from '../src/game';
import { checkRig } from '../src/invariants';
import { onEasel, readLevel, sameFraction, trioWants, type Level, type TrioPlan } from '../src/level';
import type { Motion } from '../src/motion';
import { Rig } from '../src/rig';
import { amiss, seat } from '../src/seat';
import { EASEL } from '../src/view';
import { inWell } from '../src/well';
import { contentOf } from './plates';
import { APART, BAND, banded, BLUE_TIED, FALSE_STARTS, Keeping, STOOD, YELLOW_TIED, type Speed } from './keeping';
import { SPRING } from './staging';

const FAR = 0.9;
/** Every speed a wheel is wanted at, and those it is tried at where it is wrong. */
const WANTS: readonly Speed[] = [[1, 4], [1, 2], [2, 3], [1, 1], [2, 1], [3, 1]]; // prettier-ignore
const SPREAD: readonly Speed[] = [[1, 4], [1, 2], [2, 3], [3, 4], [1, 1], [3, 2], [2, 1], [3, 1]].flatMap(
  ([n, d]): Speed[] => [[n, d], [-n, d]],
); // prettier-ignore
const STILL: Speed = [0, 1],
  RIGHT: Speed = [1, 1],
  WRONG: Speed = [1, 2];
const same = (a: Speed, b: Speed) => a[0] * b[1] === b[0] * a[1];

describe('the plan of a trio', () => {
  const plan = (level: Level) => level.rig as TrioPlan;

  it('is read, and stands on its easel whatever is said of the plate', () => {
    const level = banded(),
      [x, y] = inWell(level, plan(level).at);
    expect(plan(level)).toMatchObject({ kind: 'band', bill: 'march', scale: 1.55, easel: true });
    expect(plan(level).parts).toHaveLength(3);
    expect(onEasel(level)).toBe(true);
    expect(x).toBeCloseTo(EASEL.x, 9);
    expect(y).toBeCloseTo(EASEL.y, 9);
    expect(readLevel(level)).toEqual(level);
    expect(amiss(level)).toEqual([]);
    expect(seat(level)!.ports).toEqual([]);
  });

  it('wants of each of the two the speed that brings it in step, by the beats and the teeth of the three', () => {
    const geared = {
      ...BAND,
      parts: [
        { chain: [16, 8], beats: 2 },
        { chain: [8, 16], beats: 1 },
        { chain: [12, 12], beats: 4 },
      ],
    };
    const level = banded([[8, 1], [-1, 1]], geared); // prettier-ignore
    expect(trioWants(plan(level), 0)).toEqual({ n: 8, d: 1 });
    expect(trioWants(plan(level), 1, -1)).toEqual({ n: -1, d: 1 });
  });

  it('is refused by name where it will not do', () => {
    const bad = (more: object, why: RegExp) => {
      expect(() => banded(undefined, { ...BAND, ...more }), JSON.stringify(more)).toThrow(why);
    };
    const part = (i: number, more: object) => ({ parts: BAND.parts.map((p, j) => (i === j ? { ...p, ...more } : p)) });
    bad({ kind: 'choir' }, /nothing there is/);
    bad({ bill: 'polka' }, /level kept: its rig has a bill that nobody has written/);
    bad({ bill: undefined }, /bill/);
    bad({ easel: false }, /a band that is not on an easel/);
    bad({ easel: undefined }, /a band that is not on an easel/);
    bad({ easel: 'yes' }, /a band that is not on an easel/);
    bad({ scale: 0 }, /no size/);
    bad({ parts: BAND.parts.slice(0, 2) }, /other than three to keep time/);
    bad({ parts: [...BAND.parts, BAND.parts[0]] }, /other than three to keep time/);
    bad({ parts: undefined }, /other than three to keep time/);
    for (const i of [0, 1, 2]) {
      bad(part(i, { chain: [5, 12] }), /a band with a wheel of fewer than 6 teeth/);
      bad(part(i, { chain: [12, 5] }), /a band with a wheel of fewer than 6 teeth/);
      bad(part(i, { chain: [12, 12.5] }), /a band with a wheel of fewer than 6 teeth/);
      bad(part(i, { chain: [12] }), /a band with a wheel of fewer than 6 teeth/);
      bad(part(i, { beats: 0 }), /a band with no beats to a turn of an axle/);
      bad(part(i, { beats: 1.5 }), /a band with no beats to a turn of an axle/);
      bad(part(i, { beats: undefined }), /a band with no beats to a turn of an axle/);
    }
  });

  it('is for two wheels to bring right, and is refused for one or three of them', () => {
    const two = banded(),
      of = (dials: Level['dials']) => () => readLevel({ ...two, dials });
    expect(of(two.dials.slice(0, 1))).toThrow(/its rig is for two wheels to bring right, and the level has 1/);
    expect(of([...two.dials, { ...two.dials[0], hole: 0 + 1 }])).toThrow(/two dials are on hole 1/);
    const more = {
      ...two,
      holes: [...two.holes, [6, 6] as const],
      dials: [...two.dials, { ...two.dials[0], hole: 3 }],
    };
    expect(() => readLevel(more)).toThrow(/two wheels to bring right, and the level has 3/);
  });

  it('is refused where a wheel is wanted at another speed than brings it in step, by which wheel it is', () => {
    expect(() =>
      banded(
        [
          [1, 2],
          [1, 1],
        ],
        BAND,
      ),
    ).toThrow(/its rig wants 1\/1 of the blue wheel, and the level 1\/2/);
    expect(() =>
      banded(
        [
          [1, 1],
          [-2, 1],
        ],
        BAND,
      ),
    ).toThrow(/its rig wants -1\/1 of the yellow wheel, and the level -2\/1/);
  });

  it('has no wheel that ticks, which it has to go steadily by', () => {
    expect(() => readLevel({ ...banded(), steps: 1 })).toThrow(/a stepper, and a rig that has to go steadily/);
  });

  it('is made by a chapter for any two speeds there are to want, at the band’s own tempo', () => {
    const band = (blue: Speed, yellow: Speed) =>
      made(
        'A band',
        [
          [0, 0],
          [0, 6],
          [6, 0],
        ],
        [
          [1, blue[0], blue[1], 0, 1],
          [2, yellow[0], yellow[1], 1, 1],
        ],
        [3, 3],
        parts(1),
        trio('band', 'serenade'),
      );
    for (const [n, d] of WANTS)
      for (const [m, e] of WANTS)
        for (const way of [1, -1]) {
          const level = band([way * n, d], [-way * m, e]),
            at = plan(level);
          expect(at).toMatchObject({ bill: 'serenade', scale: 1.55, easel: true });
          // six beats to a turn of the spring, and three to a turn of every axle
          expect(at.parts[0]).toEqual({ chain: [12, 6], beats: 3 });
          for (const i of [0, 1] as const) {
            expect(at.parts[i + 1].beats).toBe(3);
            expect(sameFraction(trioWants(at, i, Math.sign(level.dials[i].want.n)), level.dials[i].want)).toBe(true);
          }
          expect(amiss(level)).toEqual([]);
        }
    // and the teeth are as few as they can be, six to a wheel at the least
    const chains = WANTS.map((want) => plan(band(want, want)).parts[1].chain);
    expect(chains).toEqual([[48, 6], [24, 6], [18, 6], [12, 6], [6, 6], [6, 9]]); // prettier-ignore
  });
});

/** Where the two are begun from, so that nothing is by the luck of where they stood. */
const BEGINS = [0, 0.13, 0.5, 0.77, 3.3, -2.6].map((v, i) => [v, v * 2.7 + i * 0.31, -v * 1.9 - i * 0.17] as const);

/** A band begun so, on a level whose blue wheel and yellow want these. */
const begun = ([a, b, c]: (typeof BEGINS)[number], wants?: [Speed, Speed]) => {
  const k = new Keeping(banded(wants));
  k.trio.a = a;
  k.trio.b[0] = b;
  k.trio.b[1] = c;
  return k;
};

describe('a half that is right', () => {
  it('comes into time within a few seconds, and every beat after is in time, whatever the other does', () => {
    for (const at of BEGINS)
      for (const other of [RIGHT, WRONG, STILL, [-1, 1], [3, 1]] as Speed[])
        for (const half of [0, 1] as const) {
          const k = begun(at),
            speeds: [Speed, Speed] = half ? [other, RIGHT] : [RIGHT, other];
          let beats = 0;
          k.run(120, ...speeds, {
            each: (t) => {
              for (const fine of k.fresh(half)) {
                if (t < FAR * 5) continue;
                expect(fine, `${at.join()} ${other.join()} half ${half} at ${t}`).toBe(true);
                beats++;
              }
              if (t > 5 && !k.trio.inStep[half]) throw Error(`${other.join()} half ${half} is out of time at ${t}`);
            },
          });
          expect(beats).toBeGreaterThan(10);
          expect(k.trio.made[half]).toBe(1);
        }
  });

  it('is in time at every speed it may be wanted at', () => {
    for (const want of WANTS)
      for (const way of [1, -1]) {
        const at: Speed = [way * want[0], want[1]],
          k = new Keeping(banded([at, at]));
        let beats = 0;
        k.run(200, at, at, {
          each: (t) => {
            for (const half of [0, 1] as const)
              for (const fine of k.fresh(half))
                if (t > 5) {
                  expect(fine, at.join()).toBe(true);
                  beats++;
                }
          },
        });
        expect(beats).toBeGreaterThan(20);
      }
  });
});

describe('a half that is wrong', () => {
  it('makes no beat in time once it has settled, at any speed, and every note of it is a broken one', () => {
    for (const want of WANTS)
      for (const speed of SPREAD) {
        if (same(speed, want)) continue;
        const k = new Keeping(banded([want, [-want[0], want[1]]])),
          other: Speed = [-speed[0], speed[1]];
        let notes = 0;
        k.run(200, speed, other, {
          each: (t) => {
            if (t < 10) return;
            for (const half of [0, 1] as const) {
              for (const fine of k.fresh(half)) {
                expect(fine, `wanted ${want.join()}, at ${speed.join()}, half ${half} at ${t}`).toBe(false);
                notes++;
              }
              if (k.trio.inStep[half])
                throw Error(`wanted ${want.join()}, at ${speed.join()}, half ${half} is in time at ${t}`);
            }
          },
        });
        expect(notes, `wanted ${want.join()}, at ${speed.join()}`).toBeGreaterThan(2);
      }
  });

  it('is kept well off the spring’s beat at every beat of its own, where it beats no more than four times to so many', () => {
    for (const speed of SPREAD) {
      if (same(speed, RIGHT) || Math.abs(speed[0]) > 4) continue;
      const k = new Keeping();
      k.run(100, speed, RIGHT, {
        each: (t) => {
          if (t < 10 || !k.fresh(0).length) return;
          // where the spring's was as this one came to its beat, which was between the last frame and this
          const at = k.trio.a - (k.trio.b[0] - Math.round(k.trio.b[0])) / (speed[0] / speed[1]);
          expect(Math.abs(at - Math.round(at)), `${speed.join()} at ${t}`).toBeGreaterThan(0.1);
        },
      });
    }
  });

  it('makes none at all where it stands, and is left where it was', () => {
    const k = new Keeping();
    k.run(3, RIGHT, RIGHT);
    const was = k.trio.b[0];
    let notes = 0;
    k.run(60, STILL, RIGHT, { each: () => (notes += k.fresh(0).length) });
    expect(notes).toBe(0);
    expect(k.trio.b[0]).toBe(was);
    expect(k.trio.inStep[0]).toBe(false);
  });

  it('is only the half whose wheel was changed: the other goes on in time', () => {
    for (const half of [0, 1] as const) {
      const k = new Keeping();
      k.run(20, RIGHT, RIGHT);
      expect(k.trio.inStep).toEqual([true, true]);
      const speeds: [Speed, Speed] = half ? [RIGHT, WRONG] : [WRONG, RIGHT];
      let beats = 0;
      k.run(100, ...speeds, {
        each: (t) => {
          expect(k.trio.inStep[1 - half]).toBe(true);
          expect(k.fresh((1 - half) as 0 | 1)).not.toContain(false);
          beats += k.fresh((1 - half) as 0 | 1).length;
          if (t > 10) expect(k.trio.inStep[half]).toBe(false);
        },
      });
      expect(beats).toBeGreaterThan(5);
      expect(k.trio.made[half]).toBe(-1);
      expect(k.trio.made[1 - half]).toBe(1);
    }
  });
});

describe('a band that is right', () => {
  it('is heard once, when it is lit, and never while it is not', () => {
    const k = new Keeping();
    k.run(60, RIGHT, RIGHT, { lit: false });
    expect(k.rang).toBe(0);
    k.run(60, RIGHT, RIGHT);
    expect(k.rang).toBe(1);
  });

  it('is heard again only when it has been wrong in between', () => {
    const k = new Keeping();
    k.run(40, RIGHT, RIGHT);
    k.run(5, WRONG, RIGHT);
    k.run(40, RIGHT, RIGHT);
    expect(k.rang).toBe(2);
  });

  it('is in time at once where it was found solved, and is never heard for that', () => {
    for (const at of BEGINS) {
      const k = begun(at);
      // a plate is opened before its spring has been seen to move
      k.step(RIGHT, RIGHT, { atOnce: true, lit: true, stood: true });
      expect(k.trio.inStep).toEqual([true, true]);
      for (const b of k.trio.b) expect(b - k.trio.a - Math.round(b - k.trio.a)).toBeCloseTo(0, 9);
      expect(k.trio.made).toEqual([1, 1]);
      k.run(60, RIGHT, RIGHT, { atOnce: true, lit: true });
      expect(k.rang).toBe(0);
    }
  });

  it.each([
    [[1, 1], RIGHT],
    [
      [1, 4],
      [3, 1],
    ],
  ] as const)('is not spoilt by a slow frame, with the blue wheel wanted at %s', (want, blue) => {
    const k = new Keeping(banded([want, RIGHT]));
    const well = same(want, blue);
    k.run(20, blue, RIGHT);
    let beats = 0;
    k.run(100, blue, RIGHT, {
      dt: 0.25,
      each: () => {
        // a wrong one may be more than two beats on in such a frame, and is out of time for all that
        expect(k.fresh(0)).not.toContain(!well);
        expect(k.fresh(1)).not.toContain(false);
        beats += k.fresh(1).length;
        expect(k.trio.inStep).toEqual([well, true]);
      },
    });
    // every one of them, and none passed over: six to a turn of the spring
    expect(Math.abs(beats - (100 * SPRING * 6) / (2 * Math.PI))).toBeLessThan(1.5);
  });
});

describe('a lock', () => {
  it('moves nothing, and nobody plays', () => {
    const k = new Keeping();
    k.run(10, WRONG, RIGHT);
    const was = [k.trio.a, ...k.trio.b];
    k.run(30, WRONG, RIGHT, {
      locked: true,
      each: () => {
        for (const half of [0, 1] as const) expect(k.fresh(half)).toEqual([]);
      },
    });
    expect([k.trio.a, ...k.trio.b]).toEqual(was);
  });
});

describe('the one with the stick', () => {
  const look = (k: Keeping) => (k.trio.act as unknown as { look: number }).look;

  it.each([
    [0, -1],
    [1, 1],
  ] as const)('looks round at whoever was wrong, the one that is %s, and back again', (half, way) => {
    const k = new Keeping(),
      speeds: [Speed, Speed] = half ? [RIGHT, WRONG] : [WRONG, RIGHT];
    k.run(12, RIGHT, RIGHT);
    expect(look(k)).toBeCloseTo(0, 3);
    let most = 0;
    k.run(30, ...speeds, { each: () => (most = Math.max(most, way * look(k))) });
    expect(most).toBeGreaterThan(0.9);
    k.run(30, RIGHT, RIGHT);
    expect(look(k)).toBeCloseTo(0, 3);
  });

  it('is there at once where less motion is asked for', () => {
    const k = new Keeping();
    let seen = 0;
    k.run(40, WRONG, RIGHT, { calm: true, each: () => (seen += [-1, 0, 1].includes(look(k)) ? 0 : 1) });
    expect(seen).toBe(0);
  });
});

describe('what has gone out of time since both came into it', () => {
  /** A blue wheel that is right, put so that its next beat is crossed while it is still a third of a beat out. */
  const stray = (k: Keeping) => {
    k.trio.a = 5.3;
    k.trio.b[0] = 4.999;
    k.step(RIGHT, RIGHT);
  };

  it('is kept, until they are wrong again', () => {
    const k = new Keeping();
    k.run(20, RIGHT, RIGHT);
    expect(k.trio.broke).toBe(false);
    stray(k);
    expect(k.trio.made[0]).toBe(-1);
    expect(k.trio.broke).toBe(true);
    k.run(20, RIGHT, RIGHT);
    expect(k.trio.broke).toBe(true);
    k.run(1, WRONG, RIGHT);
    expect(k.trio.broke).toBe(false);
  });

  it('is nothing that was made on the way into time', () => {
    const k = new Keeping();
    stray(k);
    expect(k.trio.made[0]).toBe(-1);
    k.run(60, RIGHT, RIGHT);
    expect(k.trio.broke).toBe(false);
  });
});

describe('the levels gate, of a level with a trio', () => {
  const BLUE = 'kept: the blue wheel is never right with the yellow one going wrong',
    YELLOW = 'kept: the yellow wheel is never right with the blue one going wrong';

  it('passes one where either wheel can be right while the other turns and is wrong', () => {
    expect(lopsided(APART())).toEqual([]);
    expect(idle([APART()])).toEqual([]);
  });

  it.each([
    ['the blue is never right with the yellow going wrong', BLUE_TIED, [BLUE]],
    ['the yellow is never right with the blue going wrong', YELLOW_TIED, [YELLOW]],
    ['the other only ever stands', STOOD, [BLUE, YELLOW]],
  ] as const)('refuses one where %s', (_, level, why) => {
    // the first two have a way of being right that would have to come off as well, which is said of the wheel that is not tied
    expect(lopsided(level()).filter((said) => !/by itself/.test(said))).toEqual(why);
    expect(idle([level()])).toEqual(lopsided(level()));
  });

  it('refuses one where most of what makes a wheel right by itself is no part of the answer, and would have to come off', () => {
    expect(lopsided(FALSE_STARTS())).toEqual([
      'kept: the blue wheel is right by itself 9 ways, and 9 of them are no part of an answer',
    ]);
  });

  it('asks nothing of a level with no trio', () => {
    expect(lopsided({ ...STOOD(), rig: null })).toEqual([]);
  });
});

describe('what reads a band', () => {
  /** A rig on a level with both wheels right, watched for a while as the page watches it. */
  const watched = (level = APART()) => {
    const rig = new Rig();
    rig.opened(level);
    let spring = 0;
    const motion = {
      get spring() {
        return spring;
      },
      dials: level.dials.map(() => ({ hand: NaN })),
      beat: 0,
      turning: (i: number) => level.dials[i].want.n / level.dials[i].want.d,
      reading: () => 'right' as const,
      jumpsOf: () => 0,
    } as unknown as Motion;
    const run = (seconds: number) => {
      for (let t = 0; t < seconds; t += 1 / 60) {
        spring -= (SPRING * 1) / 60;
        rig.watch(1 / 60, motion, 20);
      }
    };
    run(10);
    return rig;
  };
  const found = (rig: Rig, level: Level, solved: boolean) => checkRig(rig, { level, solved } as unknown as Game);

  it('is told that each of its wheels is right, and so brings both into time', () => {
    expect(watched().trio!.inStep).toEqual([true, true]);
  });

  it('is a fault where it has gone out of time and the plate is solved, and none where it is not', () => {
    const level = APART(),
      rig = watched(level);

    expect(found(rig, level, true)).toEqual([]);
    rig.trio!.broke = true;
    expect(found(rig, level, true)).toEqual([
      'one of the three of the band has been out of time on a plate that is solved',
    ]);
    // a plate that is not solved has its lamps out
    rig.lamps = 0;
    expect(found(rig, level, false)).toEqual([]);
  });

  it('is a fault where there is anything amiss with it', () => {
    const level = APART(),
      rig = watched(level);
    rig.trio!.a = NaN;
    expect(found(rig, level, false)).toContain('one of the three is nowhere');
  });

  it('is read back by the test API, as copies', () => {
    const level = APART(),
      rig = watched(level),
      api = createApi({ rig: () => rig } as unknown as DebugHost),
      { trio } = api.rig();
    expect(trio).toEqual({ a: rig.trio!.a, b: [...rig.trio!.b], inStep: [true, true], made: [...rig.trio!.made] });
    expect(trio!.b).not.toBe(rig.trio!.b);
    expect(trio!.inStep).not.toBe(rig.trio!.inStep);
    expect(trio!.made).not.toBe(rig.trio!.made);
    const none = new Rig();
    expect(createApi({ rig: () => none } as unknown as DebugHost).rig().trio).toBe(null);
  });

  it('is played at random by the fuzzer, which counts that it has kept time and breaks no rule', () => {
    const r = fuzz(1, 12_000, contentOf([APART()]));
    expect(r.failure, JSON.stringify(r.failure)).toBe(null);
    expect(r.happened['kept time']).toBeGreaterThan(0);
    expect(r.happened.rig).toBeGreaterThan(0);
  }, 60_000);
});
