/**
 * Whoever is worked by a machine and has arms that it moves: a head that is
 * glad or not, a body, and two arms that go from their shoulders to wherever
 * their hands are wanted. They may lean, as on a swing, and all of it with them.
 */
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { MATT, type Dye } from '../carve';
import { trimmed } from './bakery';
import type { Boards } from './boards';
import { arm, head, HEAD, SHOULDER, trunk, type Folk, type Mood } from './folk';

export interface Player {
  /** All of them but the arms: where their feet are, how far they lean, and which way they look. */
  readonly stands: (x: number, y: number, mood: number, turned: number, up?: number, lean?: number) => void;
  /** An arm of whoever was last drawn, the one at our left first, with its hand so far from their feet. */
  readonly hand: (side: 1 | -1, x: number, y: number) => void;
}

/** One of them, so far off the back of the well, so large, and with arms so long; and what they have on over what they always have. */
export function player(
  { actor, show, pose }: Boards,
  who: Folk,
  { z, grown, long, on, over, coat, moods = ['glad', 'sorry'] }: { z: number; grown: number; long: number; on?: Mesh; over?: Mesh; coat?: Dye; moods?: readonly Mood[] }, // prettier-ignore
): Player {
  const heads = moods.map((mood) =>
      actor(trimmed(on ? mergeMeshes([head(who, mood), on]) : head(who, mood), -0.6), MATT),
    ),
    body = actor(trimmed(over ? mergeMeshes([trunk(who, coat), over]) : trunk(who, coat)), MATT),
    arms = actor(arm(who, long / grown, coat), MATT, 2);
  let [atX, atY, cos, sin] = [0, 0, 1, 0];
  return {
    stands: (x, y, mood, turned, up = 0, lean = 0) => {
      [atX, atY] = [x, y];
      cos = Math.cos(lean);
      sin = Math.sin(lean);
      show(body, x, y, z, lean, grown);
      const high = (HEAD + up) * grown;
      pose(heads[mood], x - sin * high, y + cos * high, z + 0.3, 0, turned, lean, grown);
    },
    hand: (side, x, y) => {
      const u = side * SHOULDER[0] * grown,
        v = SHOULDER[1] * grown,
        sx = cos * u - sin * v,
        sy = sin * u + cos * v,
        dx = x - sx,
        dy = y - sy,
        far = Math.min(long, Math.hypot(dx, dy));
      // it is as far forward as it has to be to be long enough
      pose(arms, atX + sx, atY + sy, z + 0.8, 0, -Math.acos(far / long), Math.atan2(dy, dx), grown);
    },
  };
}
