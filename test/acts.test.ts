/** What the cook does and what the swings do, each worked by three who keep time: what each wheel is seen to do by itself. */
import { describe, expect, it } from 'vitest';
import { FLIES, HEAP, KNOCKS, POURS, type Fry } from '../src/acts/fry';
import { ENDS, SHINES, type Swings } from '../src/acts/swings';
import { frac, off } from '../src/acts/act';
import { BILLS, TRIOS } from '../src/level';
import { threeStandOnTheirBoard } from './held';
import { kept, Keeping, type Speed } from './keeping';

const GOOD: Speed = [1, 1],
  /** Wrong in every way there is to be: slow, fast, backwards, and by a little. */
  WRONG: readonly Speed[] = [
    [1, 2],
    [2, 1],
    [-1, 1],
    [-1, 2],
    [2, 3],
    [3, 1],
  ],
  STILL: Speed = [0, 1];
/** How long it is before one that is wrong is as wrong as it will be. */
const SETTLES = 9;

const frying = () => {
  const one = new Keeping(kept('fry', 'pancakes'));
  return { one, fry: one.trio.act as Fry };
};
/** Every pan that is seen, by its number: from the near end of the row to the far one. */
const seen = (fry: Fry, a: number) =>
  Array.from({ length: 5 }, (_, i) => Math.floor(a) - 2 + i).filter((k) => Math.abs(fry.place(k)) < 2.05);

describe('a cook, whose blue wheel is right', () => {
  it('has every cake turned over and in its pan again by the middle of the row, whatever is poured', () => {
    for (const other of [GOOD, STILL, ...WRONG]) {
      const { one, fry } = frying();
      one.run(SETTLES, GOOD, other).run(8, GOOD, other, {
        each: () => {
          for (const k of seen(fry, one.trio.a)) if (fry.place(k) > KNOCKS + 0.6) expect(fry.pan(k).cake).toBe(2);
          expect(fry.heap).toBe(0);
        },
      });
    }
  });
  it('sees each of them go up, and come down in the pan it was in', () => {
    const { one, fry } = frying();
    let flew = 0;
    one.run(SETTLES, GOOD, STILL).run(8, GOOD, STILL, {
      each: () => {
        for (const { of, age, fine, from } of fry.air) {
          if (of < 0) continue;
          expect(fine).toBe(true);
          expect(from).toBeCloseTo(KNOCKS, 0);
          expect(fry.pan(of).cake).toBe(0);
          if (!age) flew++;
        }
      },
    });
    // a pan to a beat
    expect(flew).toBeGreaterThanOrEqual(4);
  });
  it('has none in the air where less motion is asked for, and they are turned all the same', () => {
    const { one, fry } = frying();
    one.run(SETTLES + 6, GOOD, GOOD, {
      calm: true,
      each: () => {
        expect(fry.air.every(({ of }) => of < 0)).toBe(true);
      },
    });
    expect(fry.pan(Math.floor(one.trio.a)).cake).toBe(2);
  });
});

describe('a cook, whose blue wheel is wrong', () => {
  it('gets cakes on the head, and never has one that is turned, whatever is poured', () => {
    for (const wrong of WRONG)
      for (const other of [GOOD, STILL, WRONG[2]]) {
        const { one, fry } = frying();
        let most = 0;
        one.run(SETTLES, wrong, other).run(8, wrong, other, {
          each: () => {
            most = Math.max(most, fry.heap);
            for (const k of seen(fry, one.trio.a)) expect(fry.pan(k).cake).not.toBe(2);
          },
        });
        expect(most, `${wrong.join('/')} beside ${other.join('/')}`).toBeGreaterThan(0);
        expect(most).toBeLessThanOrEqual(HEAP);
      }
  });
  it('lets no cake by where it knocks as often as the pans come, or oftener', () => {
    for (const wrong of [
      [2, 1],
      [3, 1],
      [-1, 1],
      [-2, 1],
      [3, 2],
    ] as const) {
      const { one, fry } = frying(),
        by = new Set<number>();
      one.run(SETTLES + 4, wrong, STILL).run(10, wrong, STILL, {
        each: () => {
          for (const k of seen(fry, one.trio.a)) if (fry.place(k) > KNOCKS + 1 && fry.pan(k).cake) by.add(k);
        },
      });
      expect([...by], wrong.join('/')).toEqual([]);
    }
  });
  it('is rid of them once it is right', () => {
    const { one, fry } = frying();
    one.run(SETTLES + 8, [1, 2], GOOD);
    expect(fry.heap).toBeGreaterThan(0);
    one.run(12, GOOD, GOOD);
    expect(fry.heap).toBe(0);
  });
});

describe('what is poured over a pan', () => {
  it('is in every pan that has gone by, and nowhere else, where the yellow wheel is right', () => {
    for (const other of [GOOD, STILL, ...WRONG]) {
      const { one, fry } = frying();
      one.run(SETTLES, other, GOOD).run(8, other, GOOD, {
        each: () => {
          for (const k of seen(fry, one.trio.a)) expect(fry.pan(k).poured).toBe(fry.place(k) >= POURS - 1e-6);
        },
      });
      expect(fry.spills.every(({ at }) => Number.isNaN(at))).toBe(true);
    }
  });
  it('is between two pans and in none, where it is wrong', () => {
    for (const wrong of WRONG)
      for (const other of [GOOD, STILL, WRONG[0]]) {
        const { one, fry } = frying();
        let spilt = 0;
        one.run(SETTLES, other, wrong).run(8, other, wrong, {
          each: () => {
            for (const k of seen(fry, one.trio.a)) expect(fry.pan(k).poured).toBe(false);
            for (const { at, age } of fry.spills)
              if (!Number.isNaN(at)) {
                if (!age) spilt++;
                expect(off(at), `${wrong.join('/')} beside ${other.join('/')}`).toBeGreaterThan(0.12);
              }
          },
        });
        expect(spilt).toBeGreaterThan(0);
      }
  });
});

describe('a row of pans', () => {
  it('comes in with a new cake in each, and none is changed in sight but by what is done to it', () => {
    const { one, fry } = frying();
    let was = seen(fry, one.trio.a).map((k) => ({ k, ...fry.pan(k) }));
    one.run(30, GOOD, GOOD, {
      each: () => {
        const now = seen(fry, one.trio.a).map((k) => ({ k, ...fry.pan(k) }));
        for (const pan of now) {
          const before = was.find(({ k }) => k === pan.k);
          if (!before) expect([pan.cake, pan.poured]).toEqual([1, false]);
          // turned once, and poured over once, and never put back as it was
          else {
            if (before.cake === 2) expect(pan.cake).toBe(2);
            if (before.poured) expect(pan.poured).toBe(true);
          }
        }
        was = now;
      },
    });
  });
  it('is done from the first where it was found solved, with nothing in the air and nothing spilt', () => {
    const { one, fry } = frying();
    one.step(GOOD, GOOD, { atOnce: true, lit: true });
    for (const k of seen(fry, one.trio.a)) {
      expect(fry.pan(k).cake).toBe(fry.place(k) > KNOCKS ? 2 : 1);
      expect(fry.pan(k).poured).toBe(fry.place(k) > POURS);
    }
    expect(fry.air.every(({ of }) => of < 0)).toBe(true);
    expect(one.rang).toBe(0);
  });
  it('stands in a lock, and a cake that is in the air comes down', () => {
    const { one, fry } = frying();
    one.run(SETTLES, GOOD, GOOD);
    while (!fry.air.some(({ of }) => of >= 0)) one.step(GOOD, GOOD);
    const at = one.trio.a;
    one.run(FLIES + 0.1, GOOD, GOOD, { locked: true });
    expect(one.trio.a).toBe(at);
    expect(fry.air.every(({ of }) => of < 0)).toBe(true);
    expect(fry.pan(Math.round(at) - KNOCKS).cake).toBe(2);
  });
});

describe('three on swings', () => {
  const swinging = () => {
    const one = new Keeping(kept('swings', 'circus'));
    return { one, swings: one.trio.act as Swings };
  };
  /** Every star that is struck in so long, by whose hand it was at, whether it was whole, and how far off its own end the spring's was. */
  const struck = (blue: Speed, yellow: Speed) => {
    const { one, swings } = swinging(),
      stars: { of: number; fine: boolean; out: number }[] = [];
    let alone = 0;
    one.run(SETTLES, blue, yellow).run(10, blue, yellow, {
      each: () => {
        for (const { of, age, fine } of swings.stars)
          if (of >= 0 && !age) stars.push({ of, fine, out: off(one.trio.a - ENDS[of]) });
        alone += swings.missed.filter((t) => t === 0).length;
      },
    });
    return { stars, alone };
  };
  it('strike a star at each end, when the spring’s is there', () => {
    const { stars, alone } = struck(GOOD, GOOD);
    for (const of of [0, 1]) expect(stars.filter((s) => s.of === of).length).toBeGreaterThanOrEqual(3);
    for (const { fine, out } of stars) {
      expect(fine).toBe(true);
      expect(out).toBeLessThan(0.05);
    }
    expect(alone).toBe(0);
  });
  it('break one where nobody is there, and the spring’s has nobody at its own end, whatever the other does', () => {
    for (const wrong of WRONG)
      for (const which of [0, 1] as const)
        for (const other of [GOOD, STILL, WRONG[2]]) {
          const { stars, alone } = which ? struck(other, wrong) : struck(wrong, other),
            mine = stars.filter((s) => s.of === which),
            says = `${wrong.join('/')} at ${which} beside ${other.join('/')}`;
          expect(mine.length, says).toBeGreaterThan(0);
          for (const { fine, out } of mine) {
            expect(fine, says).toBe(false);
            expect(out, says).toBeGreaterThan(0.12);
          }
          expect(alone, says).toBeGreaterThan(0);
          if (other === GOOD) expect(stars.filter((s) => s.of !== which).every((s) => s.fine)).toBe(true);
        }
  });
  it('do nothing where they stand, and let nobody down by it', () => {
    const { stars, alone } = struck(STILL, STILL);
    expect(stars).toEqual([]);
    expect(alone).toBe(0);
  });
  it('take the spring’s hand at the two ends of it, which are half a beat apart', () => {
    const { one } = swinging();
    one.run(SETTLES, GOOD, GOOD);
    expect(one.trio.inStep).toEqual([true, true]);
    expect(off(one.trio.b[0] - one.trio.a)).toBeLessThan(0.03);
    expect(frac(one.trio.b[1] - one.trio.a)).toBeCloseTo(0.5, 1);
  });
  it('have no star left once it has shone', () => {
    const { one, swings } = swinging();
    one.run(SETTLES, GOOD, GOOD).run(SHINES + 0.1, GOOD, GOOD, { locked: true });
    expect(swings.stars.every(({ of }) => of < 0)).toBe(true);
  });
});

describe.each(TRIOS.flatMap((kind) => BILLS[kind].map((bill) => [kind, bill] as const)))(
  'the board of the %s with its %s',
  (kind, bill) => {
    it('has all of it inside, whatever the two wheels do, and is drawn by no more than there may be', () => {
      for (const wants of [
        [
          [1, 1],
          [1, 1],
        ],
        [
          [-2, 1],
          [1, 2],
        ],
      ] as const)
        // prettier-ignore
        threeStandOnTheirBoard(kept(kind, bill, wants), [
        [0, 0],
        [1, 1],
        [1, 0.5],
        [-1, 1],
        [2, 0],
        [0.25, -2],
        [1, 1],
      ]);
    });
  },
);
