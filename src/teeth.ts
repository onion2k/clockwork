/**
 * The outline of a wheel. The tooth is Crack the Safe 2's, from its
 * train.js: an involute, cut a little thin so that a pair has some play, and
 * scaled so that a wheel of size n has 16n teeth on a pitch circle n sizes
 * out. That is what makes a wheel's size and its reach one thing, and any
 * two sizes mesh.
 */
import type { Vec2 } from 'artshape-render/geom/types';
import type { Size } from './level';
import { TEETH } from './phase';
import { UNIT } from './view';

/** How tall a tooth stands out of its pitch circle, and what every other length of it is told in. */
export const MODULE = (2 * UNIT) / TEETH;
const PRESSURE = Math.PI / 9,
  /** How far inside its pitch circle a tooth's root is. */
  ROOT = 1.25 * MODULE,
  /** How much of a tooth's width is taken off it, as an angle of its own pitch: the play. */
  PLAY = 0.22;

const involute = (angle: number) => Math.tan(angle) - angle;

/** One tooth, as [radius, angle from its middle], from its root on one side over its tip to the other. */
function tooth(teeth: number): Vec2[] {
  const pitch = (teeth * MODULE) / 2,
    base = pitch * Math.cos(PRESSURE),
    root = pitch - ROOT,
    tip = pitch + MODULE;
  const half = (radius: number) =>
    (Math.PI / 2 - PLAY) / teeth + involute(PRESSURE) - involute(Math.acos(Math.min(1, base / radius)));
  const flank = [root, Math.max(base, root + MODULE / 30), pitch, pitch + MODULE / 2, tip].map((radius): Vec2 => [
    radius,
    half(radius),
  ]);
  return [...flank.map(([radius, angle]): Vec2 => [radius, -angle]), ...flank.reverse()];
}

/** The outline of a wheel of this size, or of any that comes to a whole number of teeth, counter-clockwise, its first tooth's middle on +x. */
export function toothOutline(size: number): Vec2[] {
  const teeth = size * TEETH,
    one = tooth(teeth),
    out: Vec2[] = [];
  for (let i = 0; i < teeth; i++)
    for (const [radius, angle] of one) {
      const a = (i / teeth) * 2 * Math.PI + angle;
      out.push([radius * Math.cos(a), radius * Math.sin(a)]);
    }
  return out;
}

/** How far out each part of a wheel ends: the hub, the disc its spokes grow from, the ring they run into, which begins there, and the teeth's roots. */
export interface Rounds {
  readonly hub: number;
  readonly disc: number;
  readonly ring: number;
  readonly root: number;
}

export function rounds(size: Size): Rounds {
  const R = size * UNIT,
    root = R - ROOT;
  // the smallest has no room for spokes, and is ring from its hub outward
  if (size === 1) return { hub: 3.2, disc: 3.2, ring: 3.2, root };
  return { hub: 4.4, disc: Math.max(5.2, R * 0.27), ring: R - 5.6, root };
}
