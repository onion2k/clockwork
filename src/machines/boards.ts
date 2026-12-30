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
import { darker, sheet, type Dye } from '../carve';
import { mirrored } from '../craft';
import type { Finish } from '../finishes';
import type { Boxed, Level } from '../level';
import type { Colour, Pool } from '../pool';
import type { Rig } from '../rig';
import type { Stage } from '../stage';
import { inWell } from '../well';

/** What is drawn of the thing itself in a frame: it is told how far round the last wheel of each half is, the spring's and then the player's. */
export type Write = (rig: Rig, turned: readonly number[]) => void;
/** Things that stand still, each where it is told on the plate. */
export type Put = (
  mesh: Mesh,
  finish: Finish,
  places: readonly (readonly [number, number, number?])[],
  z?: number,
) => void;
/** A pool for things that move, and how many of them there can be. It is made with the level, and written into each frame. */
export type Make = (mesh: Mesh, finish: Finish, most: number, tinted?: boolean) => Pool;

const TURN = Math.PI * 2;

// ---- a stage ----

/** The floor of a stage where the players stand, how far under it a rod goes, and how far one is lifted. */
export const FLOOR = -4.3,
  FOOT = FLOOR - 4,
  THROW = 3.4;
/** How far off the back of the well the rods come up, and what is before them all is. */
export const ROD = 8.2,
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
  /** One that is not as large every way: a stream, or what there is in a bottle. */
  readonly stretch: (pool: Pool, x: number, y: number, z: number, sx: number, sy: number, sz: number) => void;
  readonly shine: (pool: Pool, x: number, y: number, z: number, scale: number, colour: Colour, bright: number) => void;
}
/** Them made for one level: all of it stands on the middle of the rig, and is a mirror's picture where that is the other way about. */
export function boardsOf(
  level: Level,
  { at, flip = false, scale: k }: Pick<Boxed, 'at' | 'scale'> & Partial<Pick<Boxed, 'flip'>>,
  put: Put,
  pool: Make,
): Boards {
  const [X, Y] = inWell(level, at),
    s = flip ? -1 : 1,
    about = (mesh: Mesh) => (flip ? mirrored(mesh) : mesh);
  return {
    set: (finish, ...meshes) => {
      put(about(mergeMeshes(meshes)), finish, [[X, Y]]);
    },
    actor: (mesh, finish, most = 1, tinted = false) => pool(about(mesh), finish, most, tinted),
    show: (to, x, y, z = 0, angle = 0, scale = 1) => {
      to.add(X + s * x * k, Y + y * k, z * k, s * angle, k * scale);
    },
    pose: (to, x, y, z, ax, ay, az = 0, scale = 1) => {
      to.pose(X + s * x * k, Y + y * k, z * k, ax, s * ay, s * az, k * scale);
    },
    stretch: (to, x, y, z, sx, sy, sz) => {
      to.stretch(X + s * x * k, Y + y * k, z * k, 0, k * sx, k * sy, k * sz);
    },
    shine: (to, x, y, z, scale, colour, bright) => {
      to.tint(X + s * x * k, Y + y * k, z * k, 0, k * scale, colour, bright);
    },
  };
}

/**
 * A shaft that is turned by what is under the stage, where a rod would be lifted: it is cut in a twist, so that it is seen
 * to go round and which way, and stands about its own middle from under the boards up to `top`.
 */
export function shaft(top: number, dye: Dye, r = 0.7): Mesh {
  const long = top - FOOT,
    /** How many ridges there are to it, how deep between them, and how many times one goes round it for each unit up. */
    ridges = 3,
    deep = 0.16,
    twist = 0.05,
    ridge = (u: number, v: number) => 0.5 + 0.5 * Math.cos(TURN * ridges * (u + twist * v * long));
  return sheet(
    18,
    Math.max(6, Math.round(long * 1.2)),
    (u, v) => {
      const at = r * (1 - deep * (1 - ridge(u, v)));
      return [at * Math.sin(TURN * u), FOOT + v * long, at * Math.cos(TURN * u)];
    },
    (u, v) => darker(dye, 0.35 + 0.75 * ridge(u, v)),
  );
}

/** Draws the players: with the light of the stage, and how far each rod is lifted; or how far round it is, in turns, where it is turned and not lifted. */
export type Play = (stage: Stage, light: number, red: number, blue: number) => void;
