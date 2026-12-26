/** The well a rig is in: that all of it is under the plate's face, and is seen in the middle of what is cut over it. */
import { describe, expect, it } from 'vitest';
import type { RigPlan } from '../src/level';
import { LEVELS } from '../src/levels';
import { eyeFor, onPlate, pointAt, seenAt } from '../src/view';
import { DEEP, flat, inWell } from '../src/well';

const RIGGED = LEVELS.filter((level) => level.rig);
/** How high each kind stands, by its own measure, and how high what it is looked at for is. */
const TALL = { cakes: [6.8, 2.6], trains: [9.5, 4], stage: [6.6, 2] } as const;
const tall = ({ kind }: RigPlan) => TALL[kind === 'cakes' || kind === 'trains' ? kind : 'stage'];

describe('the well a rig is in', () => {
  it('has the highest of it just under the plate’s face, however large it is', () => {
    for (const { rig, id } of RIGGED) {
      const top = tall(rig!)[0] * rig!.scale * flat(rig!) - DEEP;
      expect(top, id).toBeLessThanOrEqual(-0.3 + 1e-9);
      // and one that has to be made less high for it is made no less than it has to be
      if (flat(rig!) < 1) expect(top, id).toBeCloseTo(-0.3, 9);
    }
    const small = RIGGED.find((l) => l.rig!.kind === 'trains')!.rig!;
    expect(flat({ ...small, scale: 0.45 })).toBe(1);
    expect(flat({ ...small, scale: 1 })).toBeCloseTo(4.7 / 9.5, 9);
  });

  it('has what is looked at seen where the plate says it is, though it is that far under it', () => {
    const eye = eyeFor(390, 844);
    for (const level of RIGGED) {
      const plan = level.rig!,
        place = [1.25, -0.5] as const,
        [x, y] = inWell(level, plan, [...place]),
        z = tall(plan)[1] * plan.scale * flat(plan) - DEEP,
        [u, v] = pointAt(eye, ...seenAt(eye, x, y, z)),
        [a, b] = onPlate(level, ...place);
      // the eye is not over all of the plate at once, so it is out by a little to either side
      expect(Math.abs(u - a), level.id).toBeLessThan(0.7);
      expect(Math.abs(v - b), level.id).toBeLessThan(0.9);
      expect(x).toBe(a);
      expect(y).toBeGreaterThan(b);
    }
  });
});
