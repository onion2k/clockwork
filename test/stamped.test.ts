/** What is asked of the game's levels with a stamp, and where a level is in its part of the list. */
import { describe, expect, it } from 'vitest';
import { needless } from '../scripts/levels';
import { ways } from '../scripts/ways';
import { beside, level as made, parts } from '../src/chapters/making';
import type { Level } from '../src/level';
import { LEVELS, PARTS, placing } from '../src/levels';
import { solved } from '../src/train';

describe('where a level is in its own part', () => {
  it('is as the game has always had it', () => {
    const placeOf = placing(PARTS);
    expect(placeOf(LEVELS[0])).toEqual({ number: 1, of: 48 });
    expect(placeOf(LEVELS[44])).toEqual({ number: 45, of: 48 });
    expect(placeOf(LEVELS[48])).toEqual({ number: 1, of: 72 });
    expect(placeOf(LEVELS[120])).toEqual({ number: 1, of: 36 });
  });
});

describe('the levels with a stamp', () => {
  const stamped = LEVELS.filter(({ rig }) => rig?.kind === 'stamp');

  it('have each a way for whole wheels to move the belt, which is in the tray and is no answer', () => {
    expect(stamped.length).toBeGreaterThan(0);
    for (const level of stamped) {
      const whole = ways(level);
      expect(whole.length, level.id).toBeGreaterThan(1);
      for (const { on } of whole) expect(solved(level, on), level.id).toBe(false);
    }
  });

  it('are refused where nothing but the one that ticks could move it', () => {
    const [level] = stamped;
    const bare = { ...level, tray: { kind: 'parts', sizes: [1] } } as Level;
    expect(needless(bare)).toEqual([
      `${level.id}: no train of whole wheels moves the belt, so that nothing shows why it should stop`,
    ]);
    // and a level with no stamp is asked nothing
    expect(needless({ ...bare, rig: null })).toEqual([]);
  });

  it('is refused a machine that whole wheels turn, and only ever the wrong way: it would be put right for that, and not for never stopping', () => {
    const level = made(
      'Backwards',
      [
        [3, 0],
        [4, 6],
        [0, 0],
        [0, 3],
        [4, 3],
        [2, 3],
        [0, 6],
      ],
      [[1, 1, 1, 1, 1]],
      [2, 2.5],
      parts(1, 1, 1, 2, 2),
      beside('bread'),
      { steps: 1, beat: 2 },
    );
    expect(ways(level).length).toBeGreaterThan(0);
    expect(needless(level)).toEqual([
      `${level.id}: whole wheels only ever turn it the wrong way, so that nothing shows why it should stop`,
    ]);
  });
});
