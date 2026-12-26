/** A wheel of a machine's own: the rim that a train goes round with, and what a belt is driven by. */
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { moved } from '../cogs';
import { each } from '../craft';
import { TEETH } from '../phase';
import { cut, disc } from '../sheet';
import { MODULE, toothOutline } from '../teeth';

const TAU = Math.PI * 2;

/** A wheel of so many teeth, its hub and all, standing on nought. */
export function gear(teeth: number, tall = 1.3): Mesh {
  const r = (teeth * MODULE) / 2,
    // a tooth by its root, its middle and its tip, each side of it: more of its curve is not to be seen at this size
    outline = toothOutline(teeth / TEETH).filter((_, i) => [0, 2, 4, 5, 7, 9].includes(i % 10)),
    parts = [cut(outline, 0, tall), disc(Math.max(1.4, r * 0.24), tall, 0.4, 16)];
  // studs, for its going round to be seen by, where it has the room
  if (teeth >= 12)
    parts.push(
      each(5, (i) =>
        moved(disc(r * 0.13, tall, 0.3, 8), r * 0.54 * Math.cos((i / 5) * TAU), r * 0.54 * Math.sin((i / 5) * TAU)),
      ),
    );
  return mergeMeshes(parts);
}
