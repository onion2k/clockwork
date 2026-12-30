/**
 * Whoever runs out for something and home with it, a dog, a mole or a bear: what he does for what the plate does, where all
 * of it stands, and how each is drawn. What is said of the dog here is so of all of them, but for what they are out for.
 */
import { describe, expect, it } from 'vitest';
import { AWAY, Fetch, FIELD, HOME, whereDog, type Dog } from '../src/fetch';
import { checkRig } from '../src/invariants';
import { FETCH, fetchTurns, halves, readLevel, RUNNERS, type FetchPlan, type Level, type Runner } from '../src/level';
import type { Pool } from '../src/pool';
import { Rig } from '../src/rig';
import { Rigs } from '../src/rigs';
import { isPlain, Room } from '../src/room';
import { amiss, seat } from '../src/seat';
import { PLATE } from '../src/view';
import { deep, ROOM } from '../src/well';
import { newGame } from './helpers';
import { contentOf } from './plates';
import { told } from './staging';

const RIG = { kind: 'fetch', who: 'dog', scale: 1, last: [20, 10], along: 0, rod: -1 };
/** A plate with its holes at its head, and the room under them that he wants. */
const plate = (rig: object = {}, n = -1, d = 1): Level =>
  readLevel({
    id: 'fetching',
    name: 'Fetching',
    holes: [
      [0, 0],
      [6, 4],
      [3, 0],
      [3, 4],
      [0, 2],
      [0, 4],
    ],
    dials: [{ hole: 1, want: { n, d }, tier: 0, size: 1 }],
    middle: [2.9, 0.7],
    tray: { kind: 'parts', sizes: [1, 1, 2, 2, 2] },
    rig: { ...RIG, ...rig },
  });
const planOf = (level: Level) => level.rig as FetchPlan;

/** He is where he is put, and the wheel under him has gone so many turns the way out: `n` frames of it. */
const DT = 1 / 60;
function going(fetch: Fetch, dog: Partial<Dog>, turns = 0, n = 1, more: Parameters<typeof told>[0] = {}) {
  const at: Dog = { at: 0, up: false, lift: Number(dog.up ?? false), changing: false, ...dog };
  // out is against the spring here
  for (let i = 0; i < n; i++) fetch.step(told({ dt: DT, turned: (-turns * Math.PI * 2) / n, ...more }), at);
  return fetch;
}
const newDog = () => {
  const level = plate();
  return new Fetch(planOf(level), level.dials[0].want);
};

describe('a level with a dog', () => {
  it('is read, with home on the side that the last wheel brings him to, and one chain', () => {
    const plan = planOf(plate());
    expect(plan).toMatchObject({ kind: 'fetch', who: 'dog', scale: 1, flip: true, last: [20, 10], along: 0, rod: -1 });
    expect(planOf(plate({}, 1)).flip).toBe(false);
    // the spring has no part of it to run
    expect(halves(plan).map((run) => run.length)).toEqual([0, 1]);
    // wherever its holes are on it, he is at the foot of the plate
    expect(plan.at[0]).toBe(2.9);
    expect(plan.at[1]).toBeLessThan(0.7 - 4);
  });

  it('is refused by name where its chain or its rod is none', () => {
    const bad = (rig: object, why: RegExp) => {
      expect(() => plate(rig), JSON.stringify(rig)).toThrow(why);
    };
    bad({ last: [20, 5] }, /^level fetching: its rig is a dog with a wheel of fewer than 6 teeth/);
    bad({ last: [20] }, /fewer than 6 teeth/);
    bad({ last: [20.5, 10] }, /not a whole number/);
    bad({ along: undefined }, /a chain or a rod that comes from nowhere/);
    bad({ rod: 'left' }, /a chain or a rod that comes from nowhere/);
  });

  it('says who it is that runs, and is refused where that is nobody', () => {
    expect(RUNNERS.map((who) => planOf(plate({ who })).who)).toEqual(['dog', 'mole', 'bear']);
    for (const who of ['cat', undefined])
      expect(() => plate({ who })).toThrow(/^level fetching: its rig is for somebody to run, and says nobody who can/);
    expect(() => plate({ who: 'mole', last: [20, 5] })).toThrow(/its rig is a mole with a wheel of fewer than 6 teeth/);
  });

  it('has him run as far as his run for the turns it says', () => {
    const level = plate(),
      fetch = new Fetch(planOf(level), level.dials[0].want);
    going(fetch, { at: 1 }, fetchTurns(planOf(level)), 60);
    expect(fetch.gone).toBeCloseTo(FETCH.run, 6);
    // twice the teeth on the last wheel's own, and it takes half as many
    expect(fetchTurns(planOf(plate({ last: [10, 10] })))).toBeCloseTo(2 * fetchTurns(planOf(level)), 9);
  });
});

describe('what the dog does', () => {
  it('is to sit at home, and be glad of a stick that is held up, until something takes him along', () => {
    const fetch = going(newDog(), {}, 0, 90);
    expect(fetch).toMatchObject({ sat: 1, stick: 'hand', glad: true, round: 0, gate: -1 });
    going(fetch, { at: 0.02 }, 0.01, 30);
    expect(fetch.sat).toBe(0);
  });

  it('has the stick thrown as he sets off, which is there before he is, and is in his mouth once he has turned for home', () => {
    const fetch = going(newDog(), { at: 0.01 }, 0.005);
    expect(fetch.stick).toBe('air');
    going(fetch, { at: 0.4 }, 0.2, 60);
    expect(fetch.stick).toBe('lies');
    going(fetch, { at: 1 }, 0.2, 60);
    expect(fetch.stick).toBe('lies');
    going(fetch, { at: 1, up: true, lift: 0.1, changing: true });
    expect(fetch.stick).toBe('mouth');
  });

  it('is not to have a stick that he never got to, where he is turned about half way', () => {
    const fetch = going(newDog(), { at: 0.5 }, 0.2, 60);
    going(fetch, { at: 0.5, up: true, lift: 1 }, -0.1, 60);
    expect(fetch.stick).toBe('lies');
    // and he comes home without it, and goes for it again
    going(fetch, { at: 0, up: true, lift: 1 }, -0.1, 60);
    going(fetch, { at: 0 }, 0, 10, { lit: true });
    expect(fetch.stick).toBe('lies');
    expect(fetch.rang).toBe(false);
  });

  it('is to give it back at home, and be heard for that only on a plate that is right', () => {
    for (const lit of [false, true]) {
      const fetch = going(newDog(), { at: 1, up: true, lift: 1 }, 0, 1);
      fetch.stick = 'mouth';
      going(fetch, { at: 0, up: true, lift: 1 }, 0, 1, { lit });
      expect(fetch.stick).toBe('mouth');
      going(fetch, { at: 0, up: false, lift: 0.9, changing: true }, 0, 1, { lit });
      expect(fetch.stick).toBe('hand');
      expect(fetch.rang).toBe(lit);
      going(fetch, { at: 0, up: false, lift: 0.8, changing: true }, 0, 1, { lit });
      expect(fetch.rang).toBe(false);
    }
  });

  it('is to turn about while the spring’s wheel is between the tiers, and at once where less motion is asked for', () => {
    const fetch = newDog();
    for (const lift of [0.2, 0.5, 0.9]) {
      going(fetch, { at: 1, up: true, lift, changing: true });
      expect(fetch.round).toBe(lift);
    }
    going(fetch, { at: 1, up: true, lift: 0.2, changing: true }, 0, 1, { calm: true });
    expect(fetch.round).toBe(1);
  });

  it('is to sit down where nothing takes him further, and be sorry; and to run on the spot where something would and he cannot go', () => {
    const fetch = going(newDog(), { at: 1, up: true }, 0, 90);
    expect(fetch).toMatchObject({ sat: 1, glad: false });
    // still at the far end, and the band goes on under him
    const { gone } = fetch;
    going(fetch, { at: 1, up: true }, 0.2, 60);
    expect(fetch.sat).toBe(0);
    expect(fetch.gone).toBeGreaterThan(gone + 1);
  });

  it('is to be seen to be stuck once something has had him against an end for a while, and not as he comes to one', () => {
    for (const [at, up] of [
      [1, true],
      [0, false],
    ] as const) {
      const fetch = going(newDog(), { at, up }, 0.02, 3);
      expect(fetch.stuck).toBeLessThan(0.1);
      going(fetch, { at, up }, 0.4, 120);
      expect(fetch.stuck).toBe(1);
      // the wheel goes over, and he goes on
      going(fetch, { at, up: !up, lift: 0.5, changing: true }, 0, 60);
      expect(fetch.stuck).toBe(0);
    }
    // half way he is not, however long it takes him, nor at an end where nothing takes him along
    expect(going(newDog(), { at: 0.5 }, 0.4, 120).stuck).toBe(0);
    expect(going(newDog(), { at: 1, up: true }, 0, 120).stuck).toBe(0);
    // and it is so at once where less motion is asked for
    expect(going(newDog(), { at: 1, up: true }, 0.02, 1, { calm: true }).stuck).toBe(1);
  });

  it('is to have been home with it so long ago, and never before he has', () => {
    const fetch = going(newDog(), {}, 0, 30);
    expect(fetch.since).toBe(Infinity);
    fetch.stick = 'mouth';
    going(fetch, { at: 0, up: false, lift: 0.9, changing: true });
    expect(fetch.since).toBe(0);
    going(fetch, { at: 0 }, 0, 60);
    expect(fetch.since).toBeCloseTo(1, 6);
  });

  it('is to push the gate as far as the middle at each end, and it goes the rest of the way with the wheel and never jumps', () => {
    const fetch = newDog();
    let was = fetch.gate;
    const goes = (dog: Partial<Dog>) => {
      going(fetch, dog);
      expect(Math.abs(fetch.gate - was), JSON.stringify(dog)).toBeLessThan(0.16);
      expect(Math.abs(fetch.gate)).toBeLessThanOrEqual(1);
      was = fetch.gate;
    };
    const N = 100;
    for (let i = 0; i <= N; i++) goes({ at: i / N });
    expect(fetch.gate).toBe(0);
    for (let i = 0; i <= 20; i++) goes({ at: 1, up: true, lift: i / 20, changing: true });
    expect(fetch.gate).toBe(1);
    for (let i = N; i >= 0; i--) goes({ at: i / N, up: true });
    expect(fetch.gate).toBe(0);
    for (let i = 20; i >= 0; i--) goes({ at: 0, lift: i / 20, changing: true });
    expect(fetch.gate).toBe(-1);
    // turned over by hand with him at home, he is in the way of it, and it stops against him
    for (let i = 0; i <= 20; i++) goes({ at: 0, up: true, lift: i / 20, changing: true });
    expect(fetch.gate).toBe(0);
  });
});

describe('what is wrong with a dog', () => {
  it('is nothing, wherever he is; and is told of one who has got out, or a gate that has', () => {
    const fetch = newDog();
    for (const at of [0, 0.3, 1])
      for (const up of [false, true]) expect(going(fetch, { at, up }, 0.1, 9).amiss()).toEqual([]);
    for (const [what, v] of [
      ['at', 1.2],
      ['gate', -1.1],
      ['round', NaN],
      ['gone', Infinity],
    ] as const) {
      const lost = newDog();
      lost[what] = v;
      expect(lost.amiss(), what).toHaveLength(1);
    }
  });

  it('is asked of the level’s rig, and he is where the game has him', () => {
    const level = plate(),
      rig = new Rig(),
      { game } = newGame(null, contentOf([level])),
      dog = { at: 0, up: false, lift: 0, changing: false };
    expect(whereDog({ ...game, shuttle: null }, dog)).toBe(null);
    game.motion = { lift: 0.4, changing: true } as typeof game.motion;
    game.shuttle = { at: 0.7 } as typeof game.shuttle;
    game.up = true;
    expect(whereDog(game, dog)).toEqual({ at: 0.7, up: true, lift: 0.4, changing: true });
    rig.opened(level);
    rig.fetch!.at = 2;
    expect(checkRig(rig, game).join()).toMatch(/of a dog/);
  });
});

describe('where the dog is', () => {
  it('is in a window at the foot of the plate, with a slot over his chain and another over the rod to the spring’s wheel', () => {
    const level = plate(),
      at = seat(level)!;
    expect(amiss(level)).toEqual([]);
    expect(at.ports).toHaveLength(1);
    expect(at.under[0].half).toBe(1);
    for (const port of [at.ports[0], at.rod])
      expect(Math.hypot(port!.to[0] - port!.from[0], port!.to[1] - port!.from[1])).toBeGreaterThan(2.9);
    // it is the plate's width but for the screws, and under everything that is on it
    const [box] = at.boxes;
    expect(box.w).toBe(FIELD.w);
    expect(box.y - box.h / 2).toBeGreaterThan(PLATE.y - PLATE.h / 2 + 5);
  });

  it('is said to be seen nowhere where there is no room for the slot over the rod', () => {
    // the holes are brought down over it
    const level = { ...plate(), middle: [2.9, 1.9] } as unknown as Level;
    expect(amiss(level).length).toBeGreaterThan(0);
  });
});

describe('the plate he is let into', () => {
  it('has the room of the two scrolls at its foot, which are left off for him, and keeps its screws and the two at its head', () => {
    const level = plate(),
      free = (l: Level, x: number, y: number) => {
        const room = new Room(l);
        return room.free[room.free.findIndex((_, k) => Math.hypot(room.at(k)[0] - x, room.at(k)[1] - y) < 0.71)];
      };
    const none: Level = { ...level, rig: null },
      [x, y] = [PLATE.w / 2 - 9, PLATE.h / 2 - 9];
    // the scroll beside a screw, at the foot and at the head, and the screw
    expect(free(none, PLATE.x + x - 8.4, PLATE.y - y)).toBeLessThan(0);
    expect(free(level, PLATE.x + x - 8.4, PLATE.y - y)).toBeGreaterThan(0);
    expect(free(level, PLATE.x + x - 8.4, PLATE.y + y)).toBeLessThan(0);
    expect(free(level, PLATE.x + x, PLATE.y - y)).toBeLessThan(0);
    expect([isPlain(level), isPlain(none)]).toEqual([true, false]);
  });
});

describe('how each of them is drawn', () => {
  it.each(RUNNERS.map((who): [Runner] => [who]))(
    'is in the well, a %s, in few enough triangles and things, and never more of anything than there is room for',
    (who) => {
      for (const n of [-1, 1]) {
        const level = plate({ who }, n),
          rigs = new Rigs(),
          { pools: still } = rigs.still(level),
          rig = new Rig(),
          plan = planOf(level);
        rig.opened(level);
        const down = deep(plan);
        const moving = rigs.pools.filter((pool) => pool.down > 0);
        const held = (pool: Pool, what: string) => {
          const { positions: p } = pool.mesh;
          let [least, most] = [Infinity, -Infinity];
          for (let k = 0; k < pool.count; k++) {
            const m = pool.matrices.subarray(k * 16, k * 16 + 16);
            for (let v = 0; v < p.length; v += 3) {
              const z = m[2] * p[v] + m[6] * p[v + 1] + m[10] * p[v + 2] + m[14];
              least = Math.min(least, z);
              most = Math.max(most, z);
            }
          }
          if (!pool.count) return;
          expect(most, `${what} goes up to`).toBeLessThanOrEqual(ROOM - down + 1e-3);
          expect(least, `${what} goes down to`).toBeGreaterThan(-down - 2.5);
        };
        still.filter((pool) => pool.down > 0).forEach((pool, i) => held(pool, `what stands ${i}`));
        let fullest = 0;
        // out, over, home, over, and sat down half way
        for (let k = 0; k <= 48; k++) {
          const part = Math.floor(k / 12) % 4,
            t = (k % 12) / 12,
            dog: Dog =
              part === 0
                ? { at: t, up: false, lift: 0, changing: false }
                : part === 1
                  ? { at: 1, up: true, lift: t, changing: true }
                  : part === 2
                    ? { at: 1 - t, up: true, lift: 1, changing: false }
                    : { at: 0, up: false, lift: 1 - t, changing: true };
          rig.dog = dog;
          for (let j = 0; j < 8; j++)
            rig.step(DT, -k * 0.2 - j * 0.02, n, k > 30 ? 5 : -1, 0, n * (-k * 0.2 - j * 0.02));
          for (const pool of rigs.pools) pool.count = 0;
          rigs.write(rig, -k * 0.2, -k * 0.2 * n, 0);
          fullest = Math.max(fullest, [...still, ...rigs.pools].reduce((sum, p) => sum + (p.count * p.mesh.indices.length) / 3, 0)); // prettier-ignore
          moving.forEach((pool, i) => {
            held(pool, `what moves ${i}`);
            expect(pool.most > 7 && pool.count === pool.most, `there may be no room for all of what moves ${i}`).toBe(false); // prettier-ignore
          });
        }
        expect(fullest).toBeLessThan(32_000);
        expect(still.length + rigs.pools.length).toBeLessThan(46);
      }
    },
  );

  it('has his run inside his window, with room for him past each end of it', () => {
    expect(HOME - 9).toBeGreaterThan(-FIELD.w / 2);
    expect(AWAY + 9).toBeLessThan(FIELD.w / 2);
  });
});
