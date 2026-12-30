/** How a wheel that ticks is seen to go round to the other half of the beat: the picture's, and nothing to the game. */
import { describe, expect, it } from 'vitest';
import { Facing, TURNS_IN } from '../src/facing';

const QUARTER = Math.PI / 2;

describe('a ticking wheel that is turned', () => {
  it('goes from where it was drawn to where it is, off its axle on the way, and is left there', () => {
    const facing = new Facing(4);
    expect([facing.angle(2, 1), facing.up(2)]).toEqual([1, 0]);
    facing.faced(2, 1 + QUARTER);
    expect(facing.angle(2, 1 + QUARTER)).toBeCloseTo(1, 9);
    let last = 1;
    for (let i = 0; i < 10; i++) {
      facing.step(TURNS_IN / 11, false);
      const at = facing.angle(2, 1 + QUARTER);
      expect(at).toBeGreaterThan(last);
      expect(facing.up(2)).toBeGreaterThan(0);
      last = at;
    }
    facing.step(TURNS_IN, false);
    expect([facing.angle(2, 1 + QUARTER), facing.up(2)]).toEqual([1 + QUARTER, 0]);
    // and no other has gone anywhere
    expect([facing.angle(1, 5), facing.up(1)]).toEqual([5, 0]);
  });

  it('goes the short way, half round being no turn at all', () => {
    const facing = new Facing(2);
    facing.angle(1, 0);
    facing.faced(1, 7 * Math.PI + 0.3);
    expect(facing.angle(1, 7 * Math.PI + 0.3)).toBeCloseTo(7 * Math.PI, 9);
  });

  it('is there at once where less motion is asked for, and as another level opens', () => {
    for (const how of ['calm', 'opened'] as const) {
      const facing = new Facing(2);
      facing.angle(1, 0);
      facing.faced(1, QUARTER);
      if (how === 'calm') facing.step(0, true);
      else facing.opened();
      expect([facing.angle(1, QUARTER), facing.up(1)], how).toEqual([QUARTER, 0]);
    }
  });
});
