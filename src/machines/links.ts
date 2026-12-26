/**
 * A machine's own chains: the two under the plate, of which a link or so is
 * seen at a port, and the one a belt goes round on. There are a hundred links
 * and more, so each is a tenth of what one of the player's is.
 */
import type { Vec2 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { LINK, layLinks, linksIn } from '../chain';
import { moved } from '../cogs';
import { dome } from '../craft';
import { FINISH, type Finish } from '../finishes';
import type { Point } from '../level';
import { TEETH } from '../phase';
import type { Pool } from '../pool';
import type { Port } from '../seat';
import { cut } from '../sheet';
import { TILT } from '../view';
import type { Make } from './boards';

/** A link's upper plate: the narrower by turns, which the other goes over; and the pins at its joints. */
const CHEEK = 1.2,
  WAIST = 0.72;
function cheek(z: number): Mesh {
  const half = LINK / 2,
    round = Array.from({ length: 5 }, (_, i): Vec2 => {
      const a = -2.1 + (4.2 * i) / 4;
      return [half + CHEEK * Math.cos(a), CHEEK * Math.sin(a)];
    });
  return cut([...round, [0, WAIST], ...round.map(([x, y]): Vec2 => [-x, -y]), [0, -WAIST]], z, 0.9);
}
const innerLink = (): Mesh => cheek(1);
const outerLink = (): Mesh => cheek(1.5);
const pins = (): Mesh => mergeMeshes([-1, 1].map((side) => moved(dome(0.66, 0.5, 2.3, 8), (side * LINK) / 2, 0)));

/** A chain that goes round two wheels: where, how high, how far it is flattened, and what is drawn of it. */
export interface Run {
  readonly loop: { a: Point; sizeA: number; b: Point; sizeB: number; angle: number };
  readonly z: number;
  readonly flat: number;
  readonly scale: number;
  /** The port that one under the plate is seen through: it is drawn there and nowhere else, not in the other's either. */
  readonly port?: Port | null;
  readonly inner: Pool;
  readonly outer: Pool;
  readonly pins: Pool;
}

/** A place on the plate, by the measure a rig's shapes are made to. */
const small = ([x, y]: Point, k: number): Point => [x / k, y / k];

/** A chain round a wheel of `n` teeth at `a` and one of `m` at `b`, where a rig is of this scale. */
export function runOf(
  make: Make,
  finish: Finish,
  [a, n]: readonly [Point, number],
  [b, m]: readonly [Point, number],
  { z, flat, scale, port }: Pick<Run, 'z' | 'flat' | 'scale' | 'port'>,
): Run {
  const loop = { a: small(a, scale), sizeA: n / TEETH, b: small(b, scale), sizeB: m / TEETH, angle: 0 },
    half = linksIn(loop.a, loop.sizeA, loop.b, loop.sizeB) / 2;
  return {
    loop,
    z,
    flat,
    scale,
    port,
    inner: make(innerLink(), finish, half),
    outer: make(outerLink(), finish, half),
    pins: make(pins(), FINISH.axle, half),
  };
}

// the chain being laid, for the one function that lays every link
let laying: Run | null = null;
const link = (x: number, y: number, along: number, inner: boolean) => {
  const { z, flat, port, scale: k, inner: narrow, outer, pins } = laying!;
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
