/**
 * A machine's own chains: the two under the plate, of which a link or so is
 * seen at a port, and any that a machine has in sight. One under the plate has
 * thirty links and more, and no more of it is drawn than its port shows.
 */
import type { Vec2 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { LINK, layLinks, linksIn } from '../chain';
import { carved, lathed } from '../carve';
import { moved } from '../cogs';
import { FINISH, type Finish } from '../finishes';
import type { Point } from '../level';
import { TEETH } from '../phase';
import type { Pool } from '../pool';
import type { Port } from '../seat';
import { cut } from '../sheet';
import { TILT } from '../view';
import type { Make } from './boards';

/** How far out a link goes round its joint, and how narrow it is between the two. */
const CHEEK = 1.2,
  WAIST = 0.7;
/** A link's upper plate, along x, on `z`: like an eight, each end of it in so many straight pieces, with its edge taken off round for the light to run along. */
function cheek(z: number, tall: number, pieces = 6): Mesh {
  const half = LINK / 2,
    end = Array.from({ length: pieces + 1 }, (_, i): Vec2 => {
      const a = -2.1 + (4.2 * i) / pieces;
      return [half + CHEEK * Math.cos(a), CHEEK * Math.sin(a)];
    });
  return carved([...end, [0, WAIST], ...end.map(([x, y]): Vec2 => [-x, -y]), [0, -WAIST]], z, tall, {
    edge: 0.32,
    swell: 0.1,
    steps: 1,
  });
}
/** The narrower by turns, which goes between the plates of the next: and its roller is seen at each joint. */
const innerLink = (pieces?: number): Mesh => cheek(0.2, 1.1, pieces);
const outerLink = (pieces?: number): Mesh => cheek(1.4, 0.9, pieces);
/** In how many pieces the end of a link is that goes over to an easel: they are small there, and there may be three chains of them. */
const FEWER = 4;
/** The pins at an outer link's joints, riveted over a washer. */
const pins = (): Mesh =>
  mergeMeshes(
    [-1, 1].map((side) =>
      moved(
        lathed(
          [
            [0.86, 2.2],
            [0.86, 2.5],
            [0.6, 2.56],
            [0.5, 2.9],
            [0, 3.06],
          ],
          2,
          10,
        ),
        (side * LINK) / 2,
        0,
      ),
    ),
  );

/** Half of the links of a chain so small that how they are made is not seen: their plates, and the pins through those. */
const smallLink = (z: number, tall: number): Mesh => {
  const half = LINK / 2,
    end: Vec2[] = [
      [half, -CHEEK],
      [half + CHEEK, -CHEEK * 0.45],
      [half + CHEEK, CHEEK * 0.45],
      [half, CHEEK],
    ];
  return cut([...end, [0, WAIST], ...end.map(([x, y]): Vec2 => [-x, -y]), [0, -WAIST]], z, tall, 0.3);
};
const smallPins = (): Mesh =>
  mergeMeshes(
    [-1, 1].map((side) =>
      moved(
        lathed(
          [
            [0.95, 2.1],
            [0.8, 2.8],
            [0, 3.06],
          ],
          2,
          8,
        ),
        (side * LINK) / 2,
        0,
      ),
    ),
  );

/** A chain that goes round two wheels: where, how high, how far it is flattened, and what is drawn of it. */
export interface Run {
  readonly loop: { a: Point; sizeA: number; b: Point; sizeB: number; angle: number };
  readonly z: number;
  readonly flat: number;
  readonly scale: number;
  /** The port that one under the plate is seen through: it is drawn there and nowhere else, not in the other's either. */
  readonly port?: Port | null;
  /** From where to where across it is drawn, for one that goes over from the plate to an easel, and is under both at its ends. */
  readonly gap?: readonly [number, number];
  /** How far from its first wheel's axle it begins to be seen, for one that comes out from under the edge of an opening. */
  readonly from?: number;
  readonly inner: Pool;
  readonly outer: Pool;
  readonly pins: Pool;
}

/** A place on the plate, by the measure a rig's shapes are made to. */
const small = ([x, y]: Point, k: number): Point => [x / k, y / k];

/** A chain round a wheel of `n` teeth at `a` and one of `m` at `b`, where a rig is of this scale: a fine one is too small to be made with care. */
export function runOf(
  make: Make,
  finish: Finish,
  [a, n]: readonly [Point, number],
  [b, m]: readonly [Point, number],
  {
    z,
    flat,
    scale,
    port,
    gap,
    from,
    fine,
  }: Pick<Run, 'z' | 'flat' | 'scale' | 'port' | 'gap' | 'from'> & { readonly fine?: boolean },
): Run {
  const loop = { a: small(a, scale), sizeA: n / TEETH, b: small(b, scale), sizeB: m / TEETH, angle: 0 },
    half = linksIn(loop.a, loop.sizeA, loop.b, loop.sizeB) / 2;
  return {
    loop,
    z,
    flat,
    scale,
    port,
    gap,
    from,
    inner: make(fine ? smallLink(0.2, 1.1) : innerLink(gap && FEWER), finish, half),
    outer: make(fine ? smallLink(1.4, 0.9) : outerLink(gap && FEWER), finish, half),
    pins: make(fine || gap ? smallPins() : pins(), FINISH.axle, half),
  };
}

// the chain being laid, for the one function that lays every link
let laying: Run | null = null;
const link = (x: number, y: number, along: number, inner: boolean) => {
  const { z, flat, port, gap, from, scale: k, inner: narrow, outer, pins, loop } = laying!;
  if (gap && (x * k < gap[0] || x * k > gap[1])) return;
  if (from !== undefined) {
    const dx = loop.b[0] - loop.a[0],
      dy = loop.b[1] - loop.a[1];
    if (((x - loop.a[0]) * dx + (y - loop.a[1]) * dy) * k < from * Math.hypot(dx, dy)) return;
  }
  let at = 0,
    long = k;
  if (port !== undefined) {
    // what is under the plate is seen aslant, that much further up
    const u = x * k,
      v = y * k + z * Math.tan(TILT),
      half = (LINK / 2 + CHEEK) * k,
      dx = Math.cos(along) * half,
      dy = Math.sin(along) * half,
      // an end that is out past the port is drawn in, or it would be seen in the well beside it
      fore = Math.min(2, Math.max(0, past(port, u + dx, v + dy) / half)),
      back = Math.min(2, Math.max(0, past(port, u - dx, v - dy) / half));
    if (fore + back > 1.7) return;
    at = (back - fore) / 2;
    long = k * (1 - (fore + back) / 2);
  }
  const X = x * k + at * Math.cos(along) * (LINK / 2 + CHEEK) * k,
    Y = y * k + at * Math.sin(along) * (LINK / 2 + CHEEK) * k;
  if (inner) narrow.stretch(X, Y, z, along, long, k, k * flat);
  else {
    outer.stretch(X, Y, z, along, long, k, k * flat);
    pins.stretch(X, Y, z, along, long, k, k * flat);
  }
};
/** All of it that is seen, with its first wheel this far round. */
export function lay(run: Run, angle: number) {
  laying = run;
  run.loop.angle = angle;
  layLinks(run.loop, link);
}

/** How far under the plate beside a port a chain may go. */
const BESIDE = 1.4;
/** How far a place is past what is drawn of a chain at its port. It is asked of every link in every frame. */
function past(port: Port | null, x: number, y: number): number {
  if (!port) return Infinity;
  const { from, to, r: wide } = port,
    dx = to[0] - from[0],
    dy = to[1] - from[1],
    t = Math.min(1, Math.max(0, ((x - from[0]) * dx + (y - from[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - from[0] - t * dx, y - from[1] - t * dy) - wide - BESIDE;
}
