/** What the machine round the puzzle does: it wakes as the plate comes right, and says nothing that is not so. */
import { describe, expect, it } from 'vitest';
import { checkMachine } from '../src/invariants';
import { BOIL, LIQUID, NEEDLE, RED, SIMMER, Works, type Plate } from '../src/works';
import { DT } from './helpers';

const plate = (right: number, how: 'going' | 'solved' | 'locked' = 'going'): Plate => ({
  right,
  solved: how === 'solved',
  locked: how === 'locked',
});
/** So many seconds of a plate standing so, the spring going at a turn a second where it goes. */
function stand(works: Works, on: Plate, seconds: number, each?: () => void) {
  let spring = works.turned;
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    if (!on.locked) spring += Math.PI * 2 * DT;
    works.step(DT, on, spring);
    each?.();
  }
}
const says = ({ needle, liquid, lever, light }: Works) => ({ needle, liquid, lever, light });

describe('the machine round the puzzle', () => {
  it('is at rest with nothing right', () => {
    const works = new Works();
    stand(works, plate(0), 5);
    expect(works.needle).toBeCloseTo(NEEDLE.rest, 1);
    expect(works.liquid).toBeCloseTo(LIQUID.rest, 5);
    expect([works.lever, works.light]).toEqual([0, 0]);
    expect(works.vented).toBe(Infinity);
  });

  it('goes up with the share of the dials that are right, and only solved throws its lever and lights its gems', () => {
    const works = new Works();
    stand(works, plate(0.5), 6);
    expect(works.needle).toBeCloseTo((NEEDLE.rest + NEEDLE.right) / 2, 1);
    expect(works.liquid).toBeCloseTo((LIQUID.rest + LIQUID.right) / 2, 2);
    expect([works.lever, works.light]).toEqual([0, 0]);
    stand(works, plate(1, 'solved'), 6);
    expect(works.needle).toBeCloseTo(NEEDLE.right, 1);
    expect(works.liquid).toBeCloseTo(LIQUID.right, 2);
    expect(works.lever).toBeCloseTo(1, 5);
    expect(works.light).toBeCloseTo(1, 4);
    stand(works, plate(0), 6);
    expect(works.liquid).toBeCloseTo(LIQUID.rest, 2);
    expect(works.lever).toBeCloseTo(0, 5);
  });

  it('takes its time about it, each at its own pace: the lever first, then the light, and the liquid last', () => {
    const works = new Works();
    stand(works, plate(0), 1);
    stand(works, plate(1, 'solved'), 0.25);
    const { lever, light, liquid } = works,
      filled = (liquid - LIQUID.rest) / (LIQUID.right - LIQUID.rest);
    expect(lever).toBeGreaterThan(0.8);
    expect(light).toBeGreaterThan(0.4);
    expect(light).toBeLessThan(0.65);
    expect(filled).toBeGreaterThan(0.15);
    expect(filled).toBeLessThan(0.35);
  });

  it('swings its needle past where it is going and back, and never into the red but for a lock', () => {
    const works = new Works();
    stand(works, plate(0), 1);
    let most = 0;
    stand(works, plate(1, 'solved'), 4, () => (most = Math.max(most, works.needle)));
    expect(most).toBeGreaterThan(NEEDLE.right + 0.03);
    expect(most).toBeLessThan(RED);
    stand(works, plate(0, 'locked'), 1.1);
    expect(works.needle).toBeGreaterThan(RED);
    let top = 0;
    stand(works, plate(0, 'locked'), 3, () => (top = Math.max(top, works.needle)));
    expect(top).toBeLessThanOrEqual(1);
    stand(works, plate(1), 1.1);
    expect(works.needle).toBeLessThan(RED);
  });

  it('has a pin at each end of its gauge, which the needle comes up against and does not pass', () => {
    const works = new Works();
    let [least, most] = [1, 0];
    const watched = () => {
      least = Math.min(least, works.needle);
      most = Math.max(most, works.needle);
    };
    stand(works, plate(0), 1, watched);
    let there = 0;
    stand(works, plate(0, 'locked'), 3, () => {
      watched();
      if (works.needle === 1) there++;
    });
    expect(most).toBe(1);
    // it is stopped by the pin and drops back from it, and does not lean on it with the swing it had
    expect(there).toBeLessThan(4);
    // thrown back from the red, as a lock is undone
    stand(works, plate(0), 3, watched);
    // but for the little it shakes by
    expect(least).toBeGreaterThanOrEqual(0);
    expect(least).toBeLessThan(0.01);
    expect(works.needle).toBeCloseTo(NEEDLE.rest, 1);
  });

  it('shakes its needle a little, and no more than a little', () => {
    const works = new Works(),
      seen: number[] = [];
    stand(works, plate(0), 5);
    stand(works, plate(0), 2, () => seen.push(works.needle));
    const wide = Math.max(...seen) - Math.min(...seen);
    expect(wide).toBeGreaterThan(0.004);
    expect(wide).toBeLessThan(0.02);
  });

  it('turns what is behind its glass with the spring, and stops with it, bubbles and all', () => {
    const works = new Works();
    stand(works, plate(0), 2);
    expect(works.turned).toBeCloseTo(4 * Math.PI, 5);
    const slow = works.bubbles;
    expect(slow).toBeCloseTo(2 * SIMMER, 5);
    stand(works, plate(1), 2);
    expect((works.bubbles - slow) / slow).toBeCloseTo(BOIL / SIMMER, 5);
    expect(works.time).toBeCloseTo(4, 5);
    const { turned, bubbles } = works;
    stand(works, plate(0, 'locked'), 2);
    expect([works.turned, works.bubbles]).toEqual([turned, bubbles]);
  });

  it('lets out steam when a plate comes right and when it locks, once, and at nothing else', () => {
    const works = new Works();
    stand(works, plate(0), 1);
    stand(works, plate(0.5), 1);
    expect(works.vented).toBe(Infinity);
    stand(works, plate(1, 'solved'), 1);
    expect(works.vented).toBeCloseTo(1 - DT, 5);
    stand(works, plate(1, 'solved'), 1);
    expect(works.vented).toBeCloseTo(2 - DT, 5);
    stand(works, plate(0), 1);
    expect(works.vented).toBeCloseTo(3 - DT, 5);
    stand(works, plate(0, 'locked'), 0.5);
    expect(works.vented).toBeCloseTo(0.5 - DT, 5);
  });

  it('lets out none for a plate that is opened as it was left, solved or locked', () => {
    for (const how of ['solved', 'locked'] as const) {
      const works = new Works();
      stand(works, plate(0, how), 1);
      expect(works.vented).toBe(Infinity);
      stand(works, plate(0), 1);
      works.opened();
      stand(works, plate(0, how), 1);
      expect(works.vented).toBe(Infinity);
    }
  });

  it('with less motion asked for, says it all at once and moves nothing of itself', () => {
    const works = new Works();
    works.calm = true;
    stand(works, plate(0), DT);
    expect(says(works)).toEqual({ needle: NEEDLE.rest, liquid: LIQUID.rest, lever: 0, light: 0 });
    stand(works, plate(1, 'solved'), DT);
    const now = says(works);
    expect([now.needle, now.lever, now.light]).toEqual([NEEDLE.right, 1, 1]);
    expect(now.liquid).toBeCloseTo(LIQUID.right, 9);
    works.step(DT, plate(1, 'solved'), 40);
    expect(says(works)).toEqual(now);
    expect([works.turned, works.bubbles, works.time]).toEqual([0, 0, 0]);
    // and what was swinging when it was asked for is still when it is no longer asked for
    works.calm = false;
    works.step(DT, plate(1, 'solved'), 40);
    expect(works.needle).toBeCloseTo(NEEDLE.right, 1);
  });

  it('is the same after the same things, however long the frames are', () => {
    const run = (dt: number) => {
      const works = new Works();
      for (let t = 0; t < 1.5 - 1e-9; t += dt) works.step(dt, plate(1, 'solved'), t);
      return works;
    };
    expect(says(run(DT))).toEqual(says(run(DT)));
    expect(run(DT).liquid).toBeCloseTo(run(DT / 2).liquid, 6);
    expect(run(DT).needle).toBeCloseTo(run(DT / 2).needle, 1);
    // the longest a frame is let count as
    expect(checkMachine(run(0.1), plate(1, 'solved'))).toEqual([]);
  });
});

describe('what the machine must always say', () => {
  const works = (over: Partial<Record<'liquid' | 'lever' | 'light' | 'turned', number>> = {}) => {
    const made = new Works();
    stand(made, plate(0), 2);
    return Object.assign(made, over);
  };

  it('is broken by anything out of its range, or no number', () => {
    expect(checkMachine(works(), plate(0))).toEqual([]);
    expect(checkMachine(works({ liquid: 1.2 }), plate(0))).toEqual(["the machine's liquid stands at 1.2"]);
    expect(checkMachine(works({ lever: -0.1 }), plate(0))).toEqual(["the machine's lever stands at -0.1"]);
    expect(checkMachine(works({ light: NaN }), plate(0))).toEqual(["the machine's light stands at NaN"]);
    expect(checkMachine(works({ turned: NaN }), plate(0))).toEqual(['the machine has turned by what is no number']);
  });

  it('is broken by a needle in the red with nothing locked, or out of it with a lock, once it has had its second', () => {
    expect(checkMachine(works(), plate(0, 'locked'))).toEqual(['the needle is out of the red, with the train locked']);
    const red = new Works();
    stand(red, plate(0, 'locked'), 2);
    expect(checkMachine(red, plate(0, 'locked'))).toEqual([]);
    expect(checkMachine(red, plate(0))).toEqual(['the needle is in the red, with the train not locked']);
    // freed, it is still on its way out of it
    red.step(DT, plate(0), 0);
    expect(red.needle).toBeGreaterThan(RED);
    expect(checkMachine(red, plate(0))).toEqual([]);
  });
});
