/**
 * What hangs in the air: the steam let out of the pipes when a plate comes
 * right or locks, and the dust in the light of the lamp. Each puff and mote is
 * where the clock says and nowhere else, so that the same moment is always
 * the same picture.
 */
import type { Works } from './works';

/** Floats each: where it is and how large, then its colour and how much it hides. */
export const FLOATS = 8;

/** Where the steam comes out, and the way it sets off: at the two ends of the glass over the plate, and at the side pipes' joints. */
const JETS = [
  { x: -31, y: 90, z: -4, dx: -0.75, dy: 1 },
  { x: 31, y: 90, z: -4, dx: 0.75, dy: 1 },
  { x: -51, y: 3, z: -4, dx: -1, dy: 0.5 },
  { x: 51, y: 3, z: -4, dx: 1, dy: 0.5 },
] as const;
const PUFFS = 14,
  EVERY = 0.05,
  LIFE = 1.5,
  /** How fast a puff leaves, and how soon the air has stopped it. */
  FAST = 34,
  STOPS = 0.4,
  RISES = 5;
const MOTES = 26;
export const MOST = JETS.length * PUFFS + MOTES;

const STEAM = [0.2, 0.19, 0.175] as const,
  DUST = [0.6, 0.46, 0.3] as const;

const PACES = [0.618034, 0.7548777, 0.5698403, 0.4502] as const;
/** A number from 0 to 1 that is always `i`'s, and one for each of its `k`s. */
const own = (i: number, k: number) => (i * PACES[k] + k * 0.31) % 1;

/** Puts one in at `n`, and says where the next goes. It stands out here since nothing is made in a frame, a function included. */
function put(
  out: Float32Array,
  n: number,
  x: number,
  y: number,
  z: number,
  size: number,
  colour: readonly [number, number, number],
  alpha: number,
): number {
  const o = n * FLOATS;
  out[o] = x;
  out[o + 1] = y;
  out[o + 2] = z;
  out[o + 3] = size;
  out[o + 4] = colour[0];
  out[o + 5] = colour[1];
  out[o + 6] = colour[2];
  out[o + 7] = alpha;
  return n + 1;
}

/** The puffs and the motes there are, written into `out`; how many. */
export function air(out: Float32Array, works: Works): number {
  if (works.calm) return 0;
  let n = 0;
  if (works.vented < LIFE + PUFFS * EVERY)
    for (let j = 0; j < JETS.length; j++) {
      const { x, y, z, dx, dy } = JETS[j];
      for (let i = 0; i < PUFFS; i++) {
        const age = works.vented - i * EVERY;
        if (age <= 0 || age >= LIFE) continue;
        const k = j * PUFFS + i,
          gone = 1 - Math.exp(-age / STOPS),
          far = FAST * STOPS * gone * (0.55 + 0.6 * own(k, 0)),
          left = 1 - age / LIFE;
        n = put(
          out,
          n,
          x + dx * far + (own(k, 1) - 0.5) * 7 * gone,
          y + dy * far + (own(k, 2) - 0.5) * 7 * gone + RISES * age,
          z + 6 * gone,
          1.6 + 8 * gone + 3 * age,
          STEAM,
          0.34 * left * left * Math.min(1, age / 0.08),
        );
      }
    }
  for (let i = 0; i < MOTES; i++) {
    // each goes round a slow figure of its own, and is seen and lost as it turns
    const t = works.time * (0.05 + 0.05 * own(i, 3)) + i;
    n = put(
      out,
      n,
      -52 + 104 * own(i, 0) + 7 * Math.sin(t * 1.7),
      -60 + 140 * own(i, 1) + 6 * Math.sin(t * 1.1 + i),
      20 + 22 * own(i, 2),
      0.32 + 0.4 * own(i, 3),
      DUST,
      0.16 * (0.5 + 0.5 * Math.sin(t * 5 + i * 2)),
    );
  }
  return n;
}
