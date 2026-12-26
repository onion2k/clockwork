/**
 * What a toy is put in its well with: the ways its parts are given to the
 * renderer, and the shafts that drive it. Each toy is a file of its own beside
 * this one, and knows nothing of the others.
 *
 * All of it is in the toy's own measure: the window it is seen through is a
 * round of ten about nought, z is nought at the floor of the well and `HIGH`
 * just under the plate's face, and what is `EYED` high is seen where it is
 * told. The frame covers a little of the edge, so what matters is inside `CLEAR`.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { DYE, lathed, limb, metalled, raked, shifted, tipped, VARNISH } from '../carve';
import type { Finish } from '../finishes';
import type { Colour, Pool } from '../pool';
import type { Toy } from '../toy';

export { EYED, HIGH, WIDE } from '../well';
/** How far out from the middle a thing is sure to be seen, on the smallest there is. */
export const CLEAR = 8.8;

export interface Box {
  /** What stands still: all that is of one finish in one go, since each go is a thing more to draw. */
  readonly set: (finish: Finish, ...meshes: Mesh[]) => void;
  /** What moves, and how many of it there can be. */
  readonly part: (mesh: Mesh, finish: Finish, most?: number, tinted?: boolean) => Pool;
  readonly show: (pool: Pool, x: number, y: number, z?: number, angle?: number, scale?: number) => void;
  /** One that is not as large every way. */
  readonly stretch: (
    pool: Pool,
    x: number,
    y: number,
    z: number,
    angle: number,
    sx: number,
    sy: number,
    sz: number,
  ) => void;
  /** One turned about x and then about y before it is turned on the plate: a ball that rolls, a head that nods. */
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
  /** Something that gives light, so many times as bright as its colour. */
  readonly shine: (
    pool: Pool,
    x: number,
    y: number,
    z: number,
    size: number,
    colour: Colour,
    bright: number,
    angle?: number,
  ) => void;
  /** Which way each dial's shaft comes in from, as an angle about the middle. There are two where the toy has two dials. */
  readonly shafts: readonly number[];
}

/** What colour the next of a tinted pool is to be, which its own light goes by as well: `pose` and `show` say nothing of it. */
export function tinged({ tints, finish, count }: Pool, r: number, g: number, b: number) {
  const o = count * 4;
  if (!tints || o >= tints.length) return;
  tints[o] = r;
  tints[o + 1] = g;
  tints[o + 2] = b;
  tints[o + 3] = finish.roughness;
}
/** How bright the next of them is to be against what it is painted, and how warm the light on it, from 0 to 1. */
export function lit(pool: Pool, bright: number, warm = 0) {
  const [r, g, b] = pool.finish.albedo;
  tinged(pool, r * bright * (1 + 0.12 * warm), g * bright, b * bright * (1 - 0.22 * warm));
}

/** Draws what moves of it, where it is this frame. */
export type Play = (toy: Toy) => void;
/** Puts a toy in its well. `last` is the dial that drives the second half of it: the first again, where there is only one. */
export type Toymaker = (box: Box, last: number) => Play;

/** How far out a shaft begins, which is past the side of the well. */
const FROM = 10.4;
/** A shaft along x from nought, with a brass thread wound on it so that it is seen to turn. */
function threaded(long: number, thick: number): Mesh {
  const turns = long / 2.2,
    steps = Math.ceil(turns * 8),
    bar: Vec2[] = [
      [thick, 0],
      [thick, long],
    ],
    thread = Array.from({ length: steps + 1 }, (_, i): Vec3 => {
      const a = (i / steps) * turns * Math.PI * 2;
      return [(i / steps) * long, thick * Math.cos(a), thick * Math.sin(a)];
    });
  return mergeMeshes([metalled(lathed(bar, 0, 12), DYE.iron, 1), metalled(limb(thread, 0.13, 5), DYE.brass, 0.8)]);
}
/**
 * The shafts themselves, each in at the side and over the floor as far as `to` from the middle, `z` high: what turns the
 * toy is seen to turn. They go round as their dials do.
 * `through` is how far out each comes in through whatever the toy stands in, where there is a bush for it.
 */
export function shafts(box: Box, z: number, to: number, through = 0): Play {
  const shaft = box.part(threaded(FROM - to, 0.42), VARNISH, box.shafts.length),
    bush = (): Mesh => lathed([[0.95, 0.5], [0.95, 0.1], [0.8, -0.12], [0.45, -0.12]], 0, 16); // prettier-ignore
  if (through)
    box.set(
      VARNISH,
      ...box.shafts.map((a) =>
        shifted(tipped(metalled(bush(), DYE.brass, 0.8), 2, a), through * Math.cos(a), through * Math.sin(a), z),
      ),
    );
  return (toy) => {
    for (let i = 0; i < box.shafts.length; i++) {
      const a = box.shafts[i];
      box.pose(shaft, to * Math.cos(a), to * Math.sin(a), z, toy.turned[i] * 2, 0, a);
    }
  };
}
/**
 * The same for shafts that come down, or go up, from `rim` high on the side of the well to whatever each is told to drive, by
 * the way it comes in from and which dial's it is. Each has a brass collar on the side of the well to come in by.
 */
export function shaftsTo(box: Box, rim: number, goal: (angle: number, dial: number) => Vec3): Play {
  const all = box.shafts.map((angle, i) => {
    const [x, y, z] = goal(angle, i),
      [dx, dy, dz] = [10.3 * Math.cos(angle) - x, 10.3 * Math.sin(angle) - y, rim - z],
      long = Math.hypot(dx, dy, dz);
    return {
      pool: box.part(threaded(long, 0.46), VARNISH),
      x,
      y,
      z,
      long,
      a: Math.atan2(dy, dx),
      up: -Math.asin(dz / long),
    };
  });
  box.set(
    VARNISH,
    ...all.map(({ x, y, z, a, up, long }) => {
      const to = long - 1.25,
        collar = lathed([[0.4, -0.35], [0.8, -0.3], [0.9, 0], [1.05, 0.2], [1.05, 1]], 0, 20); // prettier-ignore
      return shifted(
        tipped(tipped(metalled(collar, DYE.brass, 0.8), 1, up), 2, a),
        x + to * Math.cos(up) * Math.cos(a),
        y + to * Math.cos(up) * Math.sin(a),
        z - to * Math.sin(up),
      );
    }),
  );
  return (toy) => {
    for (let i = 0; i < all.length; i++) {
      const { pool, x, y, z, a, up } = all[i];
      box.pose(pool, x, y, z, toy.turned[i] * 2, up, a);
    }
  };
}

/**
 * A sky, or whatever is furthest off: a bowl that is nearly flat in the middle and goes straight up at its edge, by the side of
 * the well. The nearer `round` is to nought, the further out it is flat.
 */
export const vault = (round = 0.55): Mesh =>
  raked(
    lathed(
      Array.from({ length: 19 }, (_, i): Vec2 => {
        const a = (1 - i / 18) * (Math.PI / 2);
        return [9.9 * Math.sin(a) ** round, 0.2 + 7.9 * (1 - Math.cos(a)) ** 1.6];
      }),
      2,
      56,
    ),
    0.155,
  );
