/** Trains that turn the blue wheel the one way whichever tier the red one is on, by the level: whoever runs gets out, and never home. */
import type { Piece } from '../src/train';

export const ONE_WAY = {
  'rooting-about': [
    { hole: 2, tier: 0, size: 2 },
    { hole: 2, tier: 1, size: 2 },
    { hole: 3, tier: 0, size: 2 },
  ],
  'sticky-paws': [
    { hole: 2, tier: 0, size: 1 },
    { hole: 2, tier: 1, size: 1 },
    { hole: 3, tier: 1, size: 1 },
  ],
} as const satisfies Readonly<Record<string, readonly Piece[]>>;
