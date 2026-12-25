/**
 * Where the plate is seen from, and what a point of the screen is on it.
 *
 * The camera never moves in play: it stands back until the plate and the
 * tray both fit, whichever way round the screen is, so all of this is
 * arithmetic on the screen's size and needs no renderer. What is drawn on
 * top of the wheels, and the finger that points at them, both go by it.
 *
 * Lengths are in the world's units, of which a wheel's size is ten.
 */
import type { Level, Point } from './level';

/** A wheel's size, in the world's units. */
export const UNIT = 10;
/**
 * How high things stand: each tier's wheels, and how thick a wheel is; a dial's enamel, which lies over the upper
 * tier, clear of a hub; what must be seen over it all; and the wheel in the hand, over that. They are here and not
 * with the shapes because the finger is read by them as much as the picture is drawn by them.
 */
// the upper tier is high enough for its wheels to pass over the ruby on the spring's
export const TIER_Z = [5.2, 13] as const,
  THICK = 3.4;
export const DIAL_Z = TIER_Z[1] + THICK / 2 + 1.5,
  TOP_Z = DIAL_Z + 3,
  HELD_Z = TOP_Z + 4;
/** How far out a dial reaches, its bezel and all. */
export const DIAL_R = 9.4;
/** The two pieces everything stands on: their middles, and how wide and tall they are. */
export const PLATE = { x: 0, y: 24, w: 92, h: 116 } as const,
  TRAY = { x: 0, y: -62, w: 92, h: 40 } as const;

const FOV = 22;
/** How far the eye leans from straight over the plate. */
export const TILT = (17 * Math.PI) / 180;
/** What has to be seen, across and up, with room round it for the buttons and the line of words. */
const ACROSS = 100,
  UP = 186;
/** Looked at a little under the middle of the two, so the plate has the larger share of the screen. */
const TARGET_Y = -1.5;

export type Vec3 = [number, number, number];

export interface Eye {
  readonly position: Vec3;
  readonly target: Vec3;
  /** Up the screen, in degrees. */
  readonly fov: number;
  readonly aspect: number;
}

/**
 * How far up the plate what stands `z` high is seen from where it is: the eye looks up the plate from its foot, so a
 * thing hides what lies behind it. It is a little more at the plate's edges, which are seen aslant.
 */
export const hides = (z: number) => z * Math.tan(TILT) + 0.5;

/** Where a point stands in the world that is measured as the level's holes are. */
export function onPlate({ middle }: Level, x: number, y: number): Point {
  return [PLATE.x + (x - middle[0]) * UNIT, PLATE.y + (y - middle[1]) * UNIT];
}
export const holeAt = (level: Level, hole: number): Point => onPlate(level, ...level.holes[hole]);

/** How far back the eye has to be for a line across the plate to be seen no nearer an edge than `clear`. */
function clearOf(y: number, clear: number): number {
  const t = Math.tan((FOV * Math.PI) / 360),
    from = y - TARGET_Y;
  return Math.abs(from) * (Math.cos(TILT) / ((1 - 2 * clear) * t)) - from * Math.sin(TILT);
}

/**
 * The camera for a screen this shape. `top` and `bottom` are shares of the screen's height to be kept clear of the
 * plate and the tray, for what stands there: the eye goes further back where it must, and nowhere else.
 */
export function eyeFor(width: number, height: number, top = 0, bottom = 0): Eye {
  const aspect = width / height,
    t = Math.tan((FOV * Math.PI) / 360);
  const back = Math.max(
    ACROSS / (2 * t * aspect),
    UP / (2 * t),
    clearOf(PLATE.y + PLATE.h / 2, top),
    clearOf(TRAY.y - TRAY.h / 2, bottom),
  );
  return {
    position: [PLATE.x, TARGET_Y - back * Math.sin(TILT), back * Math.cos(TILT)],
    target: [PLATE.x, TARGET_Y, 0],
    fov: FOV,
    aspect,
  };
}

/** The point at height `z` that is seen at (u, v), each from 0 to 1 across and down the screen. */
export function pointAt(eye: Eye, u: number, v: number, z = 0): Point {
  const t = Math.tan((eye.fov * Math.PI) / 360);
  const sx = (u * 2 - 1) * t * eye.aspect,
    sy = (1 - v * 2) * t;
  // the camera looks up the plate and down at it, and never to a side: right is +x, up the screen is this much of
  // +y and of +z
  const along = [0, Math.sin(TILT), -Math.cos(TILT)],
    up = [0, Math.cos(TILT), Math.sin(TILT)];
  const dy = along[1] + up[1] * sy,
    dz = along[2] + up[2] * sy;
  const k = (z - eye.position[2]) / dz;
  return [eye.position[0] + sx * k, eye.position[1] + dy * k];
}

/** Where on the screen a point is seen, from 0 to 1 across and down. */
export function seenAt(eye: Eye, x: number, y: number, z = 0): Point {
  const t = Math.tan((eye.fov * Math.PI) / 360);
  const dx = x - eye.position[0],
    dy = y - eye.position[1],
    dz = z - eye.position[2];
  const deep = dy * Math.sin(TILT) - dz * Math.cos(TILT),
    up = dy * Math.cos(TILT) + dz * Math.sin(TILT);
  return [(dx / (deep * t * eye.aspect) + 1) / 2, (1 - up / (deep * t)) / 2];
}

/**
 * The point at height `top` that hides (x, y, z) from the eye, and how much
 * smaller a thing has to be there to look the same. Something drawn there is
 * seen over whatever stands between, and exactly where the point itself is.
 */
export function inFront(eye: Eye, x: number, y: number, z: number, top: number): { x: number; y: number; k: number } {
  const [ex, ey, ez] = eye.position,
    k = (top - z) / (ez - z);
  return { x: x + (ex - x) * k, y: y + (ey - y) * k, k: 1 - k };
}

/** Where one of the two pieces lies on the screen, from 0 to 1 across and down. */
export function across(eye: Eye, { x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  // the far edge is the narrower, so the sides are the near edge's
  const [left, bottom] = seenAt(eye, x - w / 2, y - h / 2),
    [right] = seenAt(eye, x + w / 2, y - h / 2),
    [, top] = seenAt(eye, x, y + h / 2);
  return { left, top, right, bottom };
}

/** The bare screen between the plate's foot and the tray's head: how far down its middle is, and how tall it is. */
export function between(eye: Eye): { middle: number; height: number } {
  const plate = across(eye, PLATE).bottom,
    tray = across(eye, TRAY).top;
  return { middle: (plate + tray) / 2, height: tray - plate };
}
