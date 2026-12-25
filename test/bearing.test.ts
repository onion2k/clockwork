/**
 * The middle of a dial with two wheels: that it is seen for what it is. Everywhere else two wheels in one hole are on one
 * axle, and a player who could not see that these are not took them for the same thing.
 */
import type { Mesh } from 'artshape-render/mesh/types';
import { describe, expect, it } from 'vitest';
import { carried, core, DIAL, frame, race } from '../src/cogs';

/** How near the middle and how far from it a shape comes. */
function reach({ positions }: Mesh): [near: number, far: number] {
  let near = Infinity,
    far = 0;
  for (let i = 0; i < positions.length; i += 3) {
    const r = Math.hypot(positions[i], positions[i + 1]);
    near = Math.min(near, r);
    far = Math.max(far, r);
  }
  return [near, far];
}

describe('the middle of a dial with two wheels', () => {
  it('is open between what turns with the lower and what turns with the upper', () => {
    // by a good part of the way from the middle to the rim: on a phone a dial is seventy points across
    expect(reach(race())[0] - reach(core())[1]).toBeGreaterThan(DIAL / 4);
    expect(reach(race())[1]).toBeLessThanOrEqual(DIAL + 0.01);
  });

  it('has the hand carried by a ball that runs between the two, and touches neither', () => {
    const [, far] = reach(carried());
    expect(far).toBeLessThan(reach(race())[0]);
    // the arm goes over the middle, so it is the balls at the other two thirds that are asked: they are to the left
    const { positions } = carried();
    let near = Infinity;
    for (let i = 0; i < positions.length; i += 3)
      if (positions[i] < -1.8) near = Math.min(near, Math.hypot(positions[i], positions[i + 1]));
    expect(near).toBeGreaterThan(reach(core())[1]);
  });

  it('has the ball in the gold frame when the hand is where it should be', () => {
    const [from, to] = reach(frame()),
      [, far] = reach(carried());
    expect(far).toBeLessThan(to);
    expect(far).toBeGreaterThan(from);
  });

  it('has something on each of the two to be seen to turn by', () => {
    // a plain ring turned a little is the same ring: one that has holes in it is not
    for (const shape of [core(), race()]) {
      const angles = new Set<number>();
      const { positions } = shape;
      const [near, far] = reach(shape);
      for (let i = 0; i < positions.length; i += 3) {
        const r = Math.hypot(positions[i], positions[i + 1]);
        if (r > near + 0.6 && r < far - 0.6)
          angles.add(Math.round((Math.atan2(positions[i + 1], positions[i]) * 180) / Math.PI));
      }
      expect(angles.size).toBeGreaterThan(8);
    }
  });
});
