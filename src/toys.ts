/**
 * How a level's toy is let into the plate: the round window it is seen
 * through, the well under that and the lamps in it, and the shafts that run
 * to it over the plate from the dials. The toy itself is one of those in
 * `toybox`, each a file of its own.
 *
 * It is made again with the level, in pools sized then, and written each
 * frame from what `toy.ts` says it is doing. Where it stands is `stand.ts`.
 */
import { circleOutline } from 'artshape-render/geom/outline';
import { circle } from 'artshape-render/geom/profile';
import type { Vec2 } from 'artshape-render/geom/types';
import { sweep } from 'artshape-render/mesh/sweep';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { faded, lathed, POURED, shaded, shifted, walled, type Dye } from './carve';
import { wire } from './cogs';
import { dome, rod } from './craft';
import { FINISH, finished } from './finishes';
import type { Level, ToyKind } from './level';
import { Pool } from './pool';
import type { Stand } from './stand';
import type { Toy } from './toy';
import * as bell from './toybox/bell';
import type { Box as Toybox, Play, Toymaker } from './toybox/box';
import * as butterfly from './toybox/butterfly';
import * as carousel from './toybox/carousel';
import * as fan from './toybox/fan';
import * as fish from './toybox/fish';
import * as lighthouse from './toybox/lighthouse';
import * as musicBox from './toybox/musicbox';
import * as owl from './toybox/owl';
import * as planets from './toybox/planets';
import * as pump from './toybox/pump';
import * as ship from './toybox/ship';
import * as train from './toybox/train';
import { PLATE_THICK, TOY_ASLANT, toyScale, WIDE } from './well';
import type { Box } from './window';

const DRAWN: Readonly<Record<ToyKind, { readonly draw: Toymaker }>> = {
  bell,
  carousel,
  fan,
  train,
  fish,
  planets,
  butterfly,
  pump,
  'music box': musicBox,
  lighthouse,
  ship,
  owl,
};

/** What a well is lined with: at its lip, and at its floor. */
const LIP: Dye = [0.3, 0.15, 0.065],
  LINING: Dye = [0.085, 0.045, 0.03];
/** How far past what is seen through it the plate is cut, for its edge to be under the frame. */
const UNDER_FRAME = 0.25;
/** How many sides a window has. */
const SIDES = 72;

/**
 * The side and the floor of a toy's well, by the toy's own measure: straight down from the lip and then drawn in like a
 * bowl, and as far up the plate as it goes down as brings the toy to the middle of it. The cut edge of the plate has a lining
 * of its own, straight down: the bowl goes behind that edge at the top, and an eye that is turned to it sees it.
 */
const bowl = (k: number): Mesh => {
  const step = (out: number, down: number) => [out, -down, (down / WIDE) * TOY_ASLANT] as const;
  return shaded(
    faded(
      mergeMeshes([
        walled(circleOutline(WIDE, SIDES), [
          [0.1 / k, 0],
          [0.1 / k, -(PLATE_THICK + 0.1) / k],
        ]),
        walled(circleOutline(WIDE, SIDES), [
          step(0.1, 0.05),
          step(0.1, 5),
          step(-0.25, 7),
          step(-0.9, 8.6),
          step(-2, 9.6),
          step(-3.4, WIDE),
        ]),
        shifted(
          lathed(
            [
              [WIDE - 3.3, 0],
              [0, 0],
            ],
            2,
            SIDES,
          ),
          0,
          TOY_ASLANT,
          -WIDE,
        ),
      ]),
      2,
      -WIDE,
      -1,
      LINING,
      LIP,
    ),
    2,
    -WIDE,
    -3,
    0.5,
  );
};

/** A dial has a shaft of two pieces at the most, and a level two dials with a toy. */
const PIECES = 6;
/** How wide a shaft is on the plate, and the light that runs along it. */
const SHAFT = 0.85,
  THREAD = 0.42;

export class Toys {
  private play: Play | null = null;
  private at: Stand | null = null;
  /** The box that the window over it fills, for the well to be lit; null where there is no toy. */
  well: Box | null = null;
  /** The light down the shafts, from the dials to it. */
  private readonly threads = new Pool(
    finished(
      sweep(
        [
          [0, 0, 0],
          [0, 1, 0],
        ],
        { profile: circle(1, 8), caps: true },
      ),
      1,
      1,
      1,
    ),
    FINISH.lit,
    PIECES,
  );
  /** What moves, for the level that is open. */
  pools: readonly Pool[] = [this.threads];

  /** The level's toy made, what of it and its shafts stands still, and the opening it wants in the plate. */
  still(level: Level, at: Stand | null): { pools: Pool[]; openings: readonly Vec2[][] } {
    this.at = at;
    this.play = null;
    this.well = null;
    this.pools = [this.threads];
    if (!level.toy || !at) return { pools: [], openings: [] };
    const { x, y, r } = at,
      k = toyScale(r),
      edge = WIDE * k,
      still: Pool[] = [],
      moving: Pool[] = [this.threads];
    this.well = { x, y, w: 2 * edge, h: 2 * edge };
    /** Lets down what is made to stand on the plate. */
    const sunk = (pool: Pool) => Object.assign(pool, { down: WIDE * k, aslant: TOY_ASLANT * k });

    const box: Toybox = {
      set: (finish, ...meshes) => {
        const pool = sunk(new Pool(mergeMeshes(meshes), finish, 1));
        pool.add(x, y, 0, 0, k);
        still.push(pool);
      },
      part: (mesh, finish, most = 1, tinted = false) => {
        const pool = sunk(new Pool(mesh, finish, most, tinted));
        moving.push(pool);
        return pool;
      },
      show: (pool, u, v, z = 0, angle = 0, scale = 1) => {
        pool.add(x + u * k, y + v * k, z * k, angle, scale * k);
      },
      stretch: (pool, u, v, z, angle, sx, sy, sz) => {
        pool.stretch(x + u * k, y + v * k, z * k, angle, sx * k, sy * k, sz * k);
      },
      pose: (pool, u, v, z, ax, ay, az = 0, scale = 1) => {
        pool.pose(x + u * k, y + v * k, z * k, ax, ay, az, scale * k);
      },
      shine: (pool, u, v, z, size, colour, bright, angle = 0) => {
        pool.tint(x + u * k, y + v * k, z * k, angle, size * k, colour, bright);
      },
      shafts: at.shafts.map((way) => {
        const [u, v] = way.at(-2)!;
        return Math.atan2(v - y, u - x);
      }),
    };

    const well = new Pool(bowl(k), POURED, 1),
      frame = new Pool(finished(wire(circleOutline(edge, SIDES), 0.85, 0.2, 8), 1, 1), FINISH.bronze, 1);
    well.add(x, y, 0, 0, k);
    frame.add(x, y, 0);
    still.push(well, frame);
    this.play = DRAWN[level.toy].draw(box, Math.min(1, level.dials.length - 1));
    this.pools = moving;

    const shafts = new Pool(
        rod(
          [
            [0, 0, 0],
            [0, 1, 0],
          ],
          1,
          undefined,
          10,
        ),
        FINISH.pipe,
        PIECES,
      ),
      corners = new Pool(dome(SHAFT * 1.5, 0.9, 0, 20), FINISH.bronze, PIECES);
    for (const way of at.shafts)
      for (let i = 1; i < way.length; i++) {
        this.piece(shafts, way, i, 1, 0, SHAFT, 0.5);
        if (i > 1) corners.add(...way[i - 1], 0);
      }
    still.push(shafts);
    if (corners.count) still.push(corners);
    return {
      pools: still,
      openings: [circleOutline(edge + UNDER_FRAME, SIDES).map(([u, v]): Vec2 => [x + u, y + v])],
    };
  }

  /** Everything of it that moves, where it is this frame. */
  write(toy: Toy) {
    const { at, play } = this;
    if (!at || !play) return;
    play(toy);
    if (!toy.shafts) return;
    for (const way of at.shafts) {
      let all = 0;
      for (let i = 1; i < way.length; i++) all += this.long(way, i);
      let left = all * toy.shafts;
      for (let i = 1; i < way.length && left > 0; i++) {
        const long = this.long(way, i);
        this.piece(this.threads, way, i, Math.min(1, left / long), 0.32, THREAD, THREAD);
        left -= long;
      }
    }
  }

  /** How long one piece of a shaft is: the last of them stops at the toy's frame. */
  private long(way: Stand['shafts'][number], i: number): number {
    const [ax, ay] = way[i - 1],
      [bx, by] = way[i];
    return Math.hypot(bx - ax, by - ay) - (i === way.length - 1 ? this.at!.r - 0.7 : 0);
  }

  /** So much of one piece of a shaft, from the end that is nearer its dial. */
  private piece(
    pool: Pool,
    way: Stand['shafts'][number],
    i: number,
    share: number,
    z: number,
    wide: number,
    tall: number,
  ) {
    const [ax, ay] = way[i - 1],
      [bx, by] = way[i];
    pool.stretch(ax, ay, z, Math.atan2(by - ay, bx - ax) - Math.PI / 2, wide, this.long(way, i) * share, tall);
  }
}
