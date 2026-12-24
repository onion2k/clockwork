/** Chance from a seed: the same numbers for ever, since a seed that failed is only of use if it can be played again. */
import { expect, it } from 'vitest';
import { seeded } from '../src/random';

it('gives the same numbers from a seed as it always has', () => {
  const next = seeded(7);
  expect([next(), next(), next()]).toEqual([0.389271100750193, 0.7150441878475249, 0.16284487419761717]);
});
