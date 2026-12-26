/**
 * What a machine is put on with: the ways its parts are given to the renderer,
 * and how a stage is laid out. Each machine is a file of its own beside this
 * one, and knows nothing of the others.
 *
 * All of it is in the rig's own measure, where a wheel's size is ten and the
 * rig's scale is one: z is nought at the back of the well and `ROOM` just
 * under the plate's face, and nothing of a machine is under the one or over the other.
 */
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { blocked, shifted } from '../carve';
import type { Finish } from '../finishes';
import type { Colour, Pool } from '../pool';
import type { Rig } from '../rig';
import type { Stage } from '../stage';

/** What is drawn of the thing itself in a frame: it is told how far round the last wheel of each half is, the spring's and then the player's. */
export type Write = (rig: Rig, turned: readonly [number, number]) => void;
/** Things that stand still, each where it is told on the plate. */
export type Put = (
  mesh: Mesh,
  finish: Finish,
  places: readonly (readonly [number, number, number?])[],
  z?: number,
) => void;
/** A pool for things that move, and how many of them there can be. It is made with the level, and written into each frame. */
export type Make = (mesh: Mesh, finish: Finish, most: number, tinted?: boolean) => Pool;

// ---- a stage ----

/** The floor of a stage where the players stand, how far under it a rod goes, and how far one is lifted. */
export const FLOOR = -4.3,
  FOOT = FLOOR - 4,
  THROW = 3.4;
/** How far off the back of the well things are: the paint, the backs of the players, the rods, and what is before them all. */
export const BEHIND = 0.4,
  PLAYER = 5,
  ROD = 8.2,
  BEFORE = 9.6;
/**
 * A stage is raked, as they were: its floor goes up to the back, so that it is seen, and not only the edge of it. This is
 * how high it is under a thing that stands `z` off the back of the well.
 */
export const RAKE = 0.85,
  STANDS = 6.5;
export const floorAt = (z: number) => FLOOR + RAKE * (STANDS - z);

/** What one kind of stage has to put its players on with, by the stage's own measure and the right way about. */
export interface Boards {
  /** What stands still: all that is of one finish in one go, since each go is a thing more to draw. */
  readonly set: (finish: Finish, ...meshes: Mesh[]) => void;
  /** What moves. */
  readonly actor: (mesh: Mesh, finish: Finish, most?: number, tinted?: boolean) => Pool;
  readonly show: (pool: Pool, x: number, y: number, z?: number, angle?: number, scale?: number) => void;
  /** The same, turned about x and then about y before it is turned on the stage: a ball that rolls, a head that nods. */
  readonly pose: (
    pool: Pool,
    x: number,
    y: number,
    z: number,
    ax: number,
    ay: number,
    az?: number,
    scale?: number,
  ) => void;
  readonly shine: (pool: Pool, x: number, y: number, z: number, scale: number, colour: Colour, bright: number) => void;
}
/** Draws the players: with the light of the stage, and how far each rod is lifted. */
export type Play = (stage: Stage, light: number, red: number, blue: number) => void;

/** A rod from under the floor up to `top` at its lowest, there `aside` from where it began. */
export function rod(top: number, aside = 0, jog = top - 1): Mesh {
  const parts: Mesh[] = [],
    bar = (x: number, from: number, to: number) =>
      shifted(blocked(0.95, to - from, ROD, 0.95, 0.35), x, (from + to) / 2);
  if (!aside) parts.push(bar(0, FOOT, top));
  else
    parts.push(
      bar(0, FOOT, jog),
      shifted(blocked(Math.abs(aside) + 0.95, 0.95, ROD, 0.95, 0.35), aside / 2, jog),
      bar(aside, Math.min(jog, top), Math.max(jog, top)),
    );
  return mergeMeshes(parts);
}
