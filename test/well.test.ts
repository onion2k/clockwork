/** The well a rig is in: that all of it is under the plate's face, and is seen in the middle of what is cut over it. */
import { describe, expect, it } from 'vitest';
import { isDrawn, onEasel } from '../src/level';
import { IN_PLATE } from './drawn';
import { LEVELS } from '../src/levels';
import { eyesFor, onPlate, pointAt, seenAt } from '../src/view';
import { stand } from '../src/stand';
import {
  aslant,
  DEEP,
  deep,
  EASEL_DEEP,
  EYED as TOY_EYED,
  FRAME,
  HIGH,
  inWell,
  ROOM,
  TOY_ASLANT,
  toyScale,
  WIDE,
} from '../src/well';

const RIGGED = [...LEVELS.filter((level) => level.rig), ...IN_PLATE];
/** How high each kind has what is seen just where the plate says it is, by its own measure. */
const EYED = {
  cakes: 6,
  trains: 6,
  smiths: 7,
  cuckoo: 7,
  frog: 7,
  seals: 7,
  bears: 7,
  serpent: 7,
  boat: 7,
  mouse: 7,
  sweets: 7,
  horse: 7,
  stamp: 7,
  slate: 5,
  roll: 5,
  draughtsman: 6.4,
  show: 5,
  hen: 6,
  milk: 6,
  sew: 6,
  bread: 6,
  wheel: 6,
  station: 6,
  hoist: 6,
  ducks: 5,
  heron: 6,
  theatre: 6,
  fetch: 6,
  bridge: 6,
  door: 6,
  nest: 6,
  icehole: 6,
  band: 6,
  fry: 6,
  swings: 6,
} as const;

describe('the well a rig is in', () => {
  it('is deeper only under what is on an easel, and not under what says that it is on none', () => {
    const [drawn] = IN_PLATE.map(({ rig }) => rig!).filter((rig) => isDrawn(rig));
    expect(deep({ ...drawn, easel: false })).toBe(DEEP);
    expect(deep({ ...drawn, easel: true })).toBe(EASEL_DEEP);
  });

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
        [x, y] = inWell(level, 'easel' in plan && plan.easel ? plan.at : [1.25, -0.5]),
        z = EYED[plan.kind] * plan.scale - deep(plan),
        eye = onEasel(level) ? eyes.easel : eyes.plate,
        [u, v] = pointAt(eye, ...seenAt(eye, x, y + aslant(plan), z));
      // the eye is not over all of the plate at once, so it is out by a little to either side
      expect(Math.abs(u - x), level.id).toBeLessThan(1.2);
      expect(Math.abs(v - y), level.id).toBeLessThan(1.2);
      kinds.add(plan.kind);
    }
    expect(kinds.size).toBe(35);
  });

  it('is a little up the plate from where its plan has it, and no way to the side', () => {
    const [x, y] = inWell(RIGGED[0], [2, 3]),
      [a, b] = onPlate(RIGGED[0], 2, 3);
    expect(x).toBe(a);
    expect(y - b).toBeCloseTo(1.08, 9);
  });
});

describe('the well a toy is in', () => {
  const TOYED = LEVELS.filter((level) => level.toy);

  it('is as large as its room on the plate but for the frame, and a toy as high as one may be is under the plate’s face', () => {
    expect(toyScale(WIDE + FRAME)).toBeCloseTo(1, 9);
    expect(toyScale(2 * WIDE + FRAME)).toBeCloseTo(2, 9);
    for (const level of TOYED) {
      const { r } = stand(level)!,
        k = toyScale(r);
      expect(k * WIDE, level.id).toBeCloseTo(r - FRAME, 9);
      // its floor is as far down as its window is from the middle to the edge
      expect((HIGH - WIDE) * k, level.id).toBeLessThan(-0.6);
    }
  });

  it('has the middle of a toy seen in the middle of its window, though it is that far under it', () => {
    const eye = eyesFor(390, 844, false).plate;
    for (const level of TOYED) {
      const { x, y, r } = stand(level)!,
        k = toyScale(r),
        [u, v] = pointAt(eye, ...seenAt(eye, x, y + TOY_ASLANT * k, (TOY_EYED - WIDE) * k));
      expect(Math.abs(u - x), level.id).toBeLessThan(1.2);
      expect(Math.abs(v - y), level.id).toBeLessThan(1.2);
    }
  });
});
