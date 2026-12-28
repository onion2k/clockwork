/** How each level of the trial went: what is counted, what is not, and what is sent. */
import { describe, expect, it } from 'vitest';
import { memoryStore } from '../src/progress';
import { SPRING_TALLY_KEY, STEP_TALLY_KEY, TALLY_KEY, Tally } from '../src/tally';
import type { Part } from '../src/train';

const wheel = (hole: number, size: Part['size'] = 1): Part => ({ hole, tier: 0, size });
const IDS = ['t-1', 't-2', 't-3'];
/** One that has the first level open. */
const begun = (store = memoryStore()) => {
  const tally = new Tally(IDS, store);
  tally.opened('t-1');
  return tally;
};
const line = (tally: Tally, id = 't-1') =>
  tally
    .text()
    .split('\n')
    .find((l) => l.includes(`${id} `));

describe('what is counted on a level', () => {
  it('is each piece put on and taken off by hand', () => {
    const tally = begun();
    tally.placed(wheel(1));
    tally.placed(wheel(2));
    tally.lifted(wheel(1));
    expect(tally.now).toMatchObject({ on: 2, off: 1 });
  });

  it('is a piece moved as one off and one on, and one put back where it was as nothing', () => {
    const tally = begun();
    tally.placed(wheel(1));
    tally.lifted(wheel(1));
    tally.placed(wheel(2));
    expect(tally.now).toMatchObject({ on: 2, off: 1 });
    tally.lifted(wheel(2));
    tally.placed(wheel(2));
    expect(tally.now).toMatchObject({ on: 2, off: 1 });
    // the same place again after something else has happened is a piece put on
    tally.lifted(wheel(2));
    tally.placed(wheel(1));
    tally.placed(wheel(2));
    expect(tally.now).toMatchObject({ on: 4, off: 2 });
  });

  it('is one put back by its hole, its tier and its size, or by the two wheels of a chain', () => {
    const tally = begun();
    tally.lifted(wheel(1, 1));
    tally.placed(wheel(1, 2));
    tally.lifted({ hole: 1, tier: 0, size: 2 });
    tally.placed({ hole: 1, tier: 1, size: 2 });
    expect(tally.now).toMatchObject({ on: 2, off: 2 });
    tally.lifted({ tier: 0, from: 1, to: 2 });
    tally.placed({ tier: 0, from: 1, to: 2 });
    expect(tally.now).toMatchObject({ on: 2, off: 2 });
  });

  it('is each dead end come to by hand, and each piece known to be right that is taken off for good', () => {
    const tally = begun();
    tally.placed(wheel(1));
    tally.ended();
    tally.lifted(wheel(1), true);
    expect(tally.now).toMatchObject({ off: 1, stuck: 1, gold: 1 });
    // put back where it was, it has not been thrown away
    tally.placed(wheel(1));
    expect(tally.now).toMatchObject({ off: 0, stuck: 1, gold: 0 });
    tally.lifted(wheel(1), true);
    tally.placed(wheel(2));
    tally.lifted(wheel(2), false);
    tally.placed(wheel(2));
    expect(tally.now).toMatchObject({ off: 1, gold: 1 });
    // two off, one after the other, and the last of them back
    tally.lifted(wheel(2), true);
    tally.lifted(wheel(3));
    tally.placed(wheel(3));
    expect(tally.now).toMatchObject({ off: 2, gold: 2 });
  });

  it('is not a dead end that a button came to, nor gold that a button took off, nor either on a level that is solved', () => {
    const tally = begun();
    tally.during('undos', () => {
      tally.ended();
      tally.lifted(wheel(1), true);
      return true;
    });
    expect(tally.now).toMatchObject({ stuck: 0, gold: 0 });
    tally.solved();
    tally.ended();
    tally.lifted(wheel(1), true);
    expect(tally.now).toMatchObject({ stuck: 0, gold: 0 });
  });

  it('is a press of a button as one of that, and none of what it does to the plate', () => {
    const tally = begun();
    tally.placed(wheel(1));
    tally.during('undos', () => {
      tally.lifted(wheel(1));
      return true;
    });
    tally.during('clears', () => {
      tally.lifted(wheel(2));
      tally.lifted(wheel(3));
      return true;
    });
    tally.during('hints', () => true);
    expect(tally.now).toMatchObject({ on: 1, off: 0, undos: 1, clears: 1, hints: 1 });
    // and the hand is counted again after it
    tally.lifted(wheel(1));
    expect(tally.now.off).toBe(1);
  });

  it('is not a press that did nothing', () => {
    const tally = begun();
    tally.during('undos', () => false);
    expect(tally.now.undos).toBe(0);
  });

  it('is by hand again after a button that failed', () => {
    const tally = begun();
    expect(() =>
      tally.during('undos', () => {
        throw new Error('no');
      }),
    ).toThrow('no');
    tally.placed(wheel(1));
    expect(tally.now).toMatchObject({ on: 1, undos: 0 });
  });

  it('is the time it was there to be played, and nothing once it is solved', () => {
    const tally = begun();
    tally.step(1.5);
    tally.step(0.25);
    tally.placed(wheel(1));
    tally.solved();
    tally.step(9);
    tally.placed(wheel(2));
    tally.lifted(wheel(2, 3));
    tally.during('clears', () => true);
    expect(tally.now).toMatchObject({ time: 1.75, on: 1, off: 0, clears: 0, solved: true });
  });

  it('is of the level that is open, each by itself', () => {
    const tally = begun();
    tally.placed(wheel(1));
    tally.opened('t-2');
    tally.step(2);
    tally.lifted(wheel(1));
    tally.opened('t-1');
    expect(tally.now).toMatchObject({ on: 1, off: 0, time: 0 });
    tally.opened('t-2');
    expect(tally.now).toMatchObject({ on: 0, off: 1, time: 2 });
  });

  it('is not a piece put back that was taken off another level', () => {
    const tally = begun();
    tally.lifted(wheel(1));
    tally.opened('t-2');
    tally.placed(wheel(1));
    expect(tally.now).toMatchObject({ on: 1, off: 0 });
  });
});

describe('how a level felt', () => {
  it('is one of three, changed by another and taken back by the same', () => {
    const tally = begun();
    expect(tally.now.felt).toBeNull();
    tally.feel('easy');
    tally.feel('hard');
    expect(tally.now.felt).toBe('hard');
    tally.feel('hard');
    expect(tally.now.felt).toBeNull();
  });

  it('is seen before or not, whatever else it is, and is said after it is solved', () => {
    const tally = begun();
    tally.solved();
    tally.feel('good');
    tally.seenBefore();
    expect(tally.now).toMatchObject({ felt: 'good', again: true });
    tally.seenBefore();
    expect(tally.now).toMatchObject({ felt: 'good', again: false });
  });
});

describe('what is kept', () => {
  it('is all of it, through the page loaded again', () => {
    const store = memoryStore();
    const tally = begun(store);
    tally.step(3);
    tally.placed(wheel(1));
    tally.ended();
    tally.ended();
    tally.lifted(wheel(1), true);
    tally.during('hints', () => true);
    tally.solved();
    tally.feel('easy');
    tally.seenBefore();
    const again = begun(store);
    expect(again.now).toEqual(tally.now);
    expect(again.text()).toBe(tally.text());
  });

  it.each<[string, (tally: Tally) => void]>([
    ['a piece put on', (tally) => tally.placed(wheel(1))],
    ['a piece taken off', (tally) => tally.lifted(wheel(1))],
    ['a dead end', (tally) => tally.ended()],
    ['a button', (tally) => tally.during('undos', () => true)],
    ['its being solved', (tally) => tally.solved()],
    ['how it felt', (tally) => tally.feel('hard')],
    ['its having been seen before', (tally) => tally.seenBefore()],
  ])('is %s as soon as it happens, since a page can go at any time', (_, happens) => {
    const store = memoryStore();
    const tally = begun(store);
    const before = { ...tally.now };
    happens(tally);
    expect(tally.now).not.toEqual(before);
    expect(begun(store).now).toEqual(tally.now);
  });

  it('is apart from the game’s own save', () => {
    expect(TALLY_KEY).toMatch(/^clockwork-trial-/);
  });

  it('is apart from those of the levels that are tried by themselves, where a player’s is already kept', () => {
    expect(SPRING_TALLY_KEY).toBe('clockwork-trial-spring-tally-v1');
    expect(STEP_TALLY_KEY).toBe('clockwork-trial-step-tally-v1');
    expect(new Set([TALLY_KEY, SPRING_TALLY_KEY, STEP_TALLY_KEY]).size).toBe(3);
  });

  it('is the time as well, when it is told to be', () => {
    const store = memoryStore();
    const tally = begun(store);
    tally.step(3);
    expect(begun(store).now.time).toBe(0);
    tally.keep();
    expect(begun(store).now.time).toBe(3);
  });

  it('is nothing of a level that is not there any more, so that it does not grow', () => {
    const store = memoryStore();
    begun(store).placed(wheel(1));
    const next = new Tally(['t-9'], store);
    next.opened('t-9');
    next.placed(wheel(1));
    expect(Object.keys(JSON.parse(store.json!) as object)).toEqual(['t-9']);
  });

  it('is what was never opened as nothing at all', () => {
    const store = memoryStore();
    const tally = begun(store);
    tally.placed(wheel(1));
    expect(Object.keys(JSON.parse(store.json!) as object)).toEqual(['t-1']);
  });

  it.each([
    '',
    'null',
    '7',
    '[]',
    '{"t-1":null}',
    '{"t-1":{"on":"many","off":true,"time":-4,"felt":"odd","solved":1,"again":"yes"}}',
  ])('is begun again where it is the wrong shape: %s', (json) => {
    const tally = begun(memoryStore(json));
    expect(tally.now).toEqual({
      time: 0,
      on: 0,
      off: 0,
      clears: 0,
      undos: 0,
      hints: 0,
      stuck: 0,
      gold: 0,
      goes: 0,
      solved: false,
      felt: null,
      again: false,
    });
  });
});

describe('what is sent', () => {
  it('is a line to each level that was opened, by its number and its id, and how it went', () => {
    const tally = begun();
    tally.step(94.4);
    for (const hole of [1, 2, 3]) tally.placed(wheel(hole));
    tally.lifted(wheel(3));
    tally.during('clears', () => true);
    tally.solved();
    tally.feel('good');
    tally.seenBefore();
    tally.opened('t-3');
    tally.during('hints', () => true);
    tally.during('undos', () => true);
    expect(tally.text()).toBe(
      [
        'Clockwork trial: 2 of 3 levels opened, 1 solved',
        '1 t-1 solved 94s on 3 off 1 clears 1 undos 0 hints 0 stuck 0 gold 0 good again',
        '3 t-3 open 0s on 0 off 0 clears 0 undos 1 hints 1 stuck 0 gold 0',
      ].join('\n'),
    );
  });

  it('is only what was tapped of how it felt', () => {
    const tally = begun();
    tally.seenBefore();
    expect(line(tally)).toBe('1 t-1 open 0s on 0 off 0 clears 0 undos 0 hints 0 stuck 0 gold 0 again');
  });
});
