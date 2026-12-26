/** The well a rig is in: that all of it is under the plate's face, and is seen in the middle of what is cut over it. */
import { describe, expect, it } from 'vitest';
import { isDrawn, onEasel } from '../src/level';
import { LEVELS } from '../src/levels';
import { eyesFor, onPlate, pointAt, seenAt } from '../src/view';
import { aslant, DEEP, deep, EASEL_DEEP, inWell, ROOM } from '../src/well';
import { MACHINES } from './machines';

const RIGGED = [...MACHINES, ...LEVELS.filter((level) => level.rig)];
/** How high each kind has what is seen just where the plate says it is, by its own measure. */
const EYED = {
  cakes: 6,
  trains: 6,
  smiths: 7,
  cuckoo: 7,
  frog: 7,
  seals: 7,
  slate: 5,
  roll: 5,
  draughtsman: 6.4,
} as const;

describe('the well a rig is in', () => {
  it('has the room for the largest there is, made as high as one may be, just under the plate’s face', () => {
    const largest = (easel: boolean) =>
      Math.max(...RIGGED.filter((l) => onEasel(l) === easel).map(({ rig }) => rig!.scale));
    expect(ROOM * largest(false) - DEEP).toBeLessThan(-0.3);
    expect(ROOM * largest(false) - DEEP).toBeGreaterThan(-1.5);
    // what is on an easel is larger, and goes deeper for it
    expect(largest(true)).toBeGreaterThan(largest(false));
    expect(ROOM * largest(true) - EASEL_DEEP).toBeLessThan(-0.3);
  });

  it('has what is looked at seen where its window is, though it is that far under it', () => {
    const eyes = eyesFor(390, 844, true);
    const kinds = new Set<string>();
    for (const level of RIGGED) {
      const plan = level.rig!,
        [x, y] = inWell(level, isDrawn(plan) && plan.easel ? plan.at : [1.25, -0.5]),
        z = EYED[plan.kind] * plan.scale - deep(plan),
        eye = onEasel(level) ? eyes.easel : eyes.plate,
        [u, v] = pointAt(eye, ...seenAt(eye, x, y + aslant(plan), z));
      // the eye is not over all of the plate at once, so it is out by a little to either side
      expect(Math.abs(u - x), level.id).toBeLessThan(1.2);
      expect(Math.abs(v - y), level.id).toBeLessThan(1.2);
      kinds.add(plan.kind);
    }
    expect(kinds.size).toBe(9);
  });

  it('is a little up the plate from where its plan has it, and no way to the side', () => {
    const [x, y] = inWell(RIGGED[0], [2, 3]),
      [a, b] = onPlate(RIGGED[0], 2, 3);
    expect(x).toBe(a);
    expect(y - b).toBeCloseTo(1.08, 9);
  });
});
