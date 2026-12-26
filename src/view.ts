/**
 * Where the plate is seen from, and what a point of the screen is on it.
 *
 * The camera stands back until the plate and the tray both fit, whichever way
 * round the screen is, so all of this is arithmetic on the screen's size and
 * needs no renderer. What is drawn on top of the wheels, and the finger that
 * points at them, both go by it. It slides over to the easel that a level's
 * drawing is on, and back, and a finger turns it a little way round what it
 * looks at. It never comes nearer.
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
/** What a level's drawing is made on, beside the plate and as large, where the level has one. */
export const EASEL = { x: 114, y: 24, w: 92, h: 116 } as const;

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
  readonly position: Readonly<Vec3>;
  readonly target: Readonly<Vec3>;
  /** Up the screen, in degrees. */
  readonly fov: number;
  readonly aspect: number;
  /** How far the renderer's camera is turned about its own line of sight, for up the plate to stay up the screen. */
  readonly roll: number;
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
  return over(PLATE.x, TARGET_Y, width / height, backFor(width / height, top, bottom));
}
const over = (x: number, y: number, aspect: number, back: number): Eye => ({
  position: [x, y - back * Math.sin(TILT), back * Math.cos(TILT)],
  target: [x, y, 0],
  fov: FOV,
  aspect,
  roll: 0,
});
/** How far back the eye is. */
function backFor(aspect: number, top: number, bottom: number): number {
  const t = Math.tan((FOV * Math.PI) / 360);
  return Math.max(
    ACROSS / (2 * t * aspect),
    UP / (2 * t),
    clearOf(PLATE.y + PLATE.h / 2, top),
    clearOf(TRAY.y - TRAY.h / 2, bottom),
  );
}

/** Where the eye looks at the plate from, and at the easel; and whether the two are seen from the one place, and are one eye. */
export interface Eyes {
  readonly plate: Eye;
  readonly easel: Eye;
  readonly both: boolean;
}
/** From the left of the plate to the right of the easel, with as much round them as the plate has to either side of it alone. */
const LEFT = PLATE.x - ACROSS / 2,
  RIGHT = EASEL.x + ACROSS / 2;
/** How much further back the eye may stand for the two to be seen together. */
const FURTHER = 1.2;
/**
 * The eye over the plate of a level, and over its easel where it has one. `side` is the share of the screen's width that is
 * wanted at each side of it for what stands there. Where there is room between for the two, with the plate as large as it
 * would be alone or not much smaller, they are seen together.
 */
export function eyesFor(width: number, height: number, easel: boolean, top = 0, bottom = 0, side = 0): Eyes {
  const aspect = width / height,
    back = backFor(aspect, top, bottom),
    plate = over(PLATE.x, TARGET_Y, aspect, back);
  if (!easel) return { plate, easel: plate, both: false };
  const wide = (RIGHT - LEFT) / (1 - 2 * side) / (2 * Math.tan((FOV * Math.PI) / 360) * aspect);
  if (wide <= back * FURTHER) {
    const eye = over((LEFT + RIGHT) / 2, TARGET_Y, aspect, Math.max(back, wide));
    return { plate: eye, easel: eye, both: true };
  }
  return { plate, easel: over(EASEL.x, EASEL.y, aspect, back), both: false };
}
/** Puts an eye so far on the way from one to another, which look the same way from as far off. */
export function slid(eye: Eye, from: Eye, to: Eye, far: number): Eye {
  const position = eye.position as Vec3,
    target = eye.target as Vec3;
  for (let k = 0; k < 3; k++) {
    position[k] = from.position[k] + (to.position[k] - from.position[k]) * far;
    target[k] = from.target[k] + (to.target[k] - from.target[k]) * far;
  }
  return Object.assign(eye, { fov: from.fov, aspect: from.aspect, roll: 0 });
}

const dot = (a: Readonly<Vec3>, b: Readonly<Vec3>) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Readonly<Vec3>, b: Readonly<Vec3>): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Readonly<Vec3>): Vec3 => {
  const long = Math.hypot(...a);
  return [a[0] / long, a[1] / long, a[2] / long];
};

/** Which way the eye looks, and what is to the right of it and up the screen: up the plate, however it is turned. */
function facing({ position: p, target: t }: Eye): { along: Vec3; right: Vec3; up: Vec3 } {
  const along = unit([t[0] - p[0], t[1] - p[1], t[2] - p[2]]),
    right = unit(cross(along, [0, 1, 0]));
  return { along, right, up: cross(right, along) };
}

/**
 * Takes an eye that stands as it was laid out so far round what it looks at: to the right, and down toward the foot of
 * the plate, in radians. The renderer's camera has the height of a thing for its up, and would turn the plate about on
 * the screen to keep to it, so it is told how far to turn it back.
 */
export function leaned(eye: Eye, side: number, up: number): Eye {
  const { position: p, target: t } = eye,
    back = Math.hypot(p[0] - t[0], p[1] - t[1], p[2] - t[2]),
    lean = TILT + up,
    position = p as Vec3;
  position[0] = t[0] + back * Math.sin(side);
  position[1] = t[1] - back * Math.cos(side) * Math.sin(lean);
  position[2] = t[2] + back * Math.cos(side) * Math.cos(lean);
  const { along, right } = facing(eye),
    theirs = unit(cross(along, [0, 0, 1]));
  return Object.assign(eye, { roll: -Math.atan2(dot(right, cross(theirs, along)), dot(right, theirs)) });
}

/** The point at height `z` that is seen at (u, v), each from 0 to 1 across and down the screen. */
export function pointAt(eye: Eye, u: number, v: number, z = 0): Point {
  const t = Math.tan((eye.fov * Math.PI) / 360),
    sx = (u * 2 - 1) * t * eye.aspect,
    sy = (1 - v * 2) * t,
    { along, right, up } = facing(eye),
    toward = (k: 0 | 1 | 2) => along[k] + right[k] * sx + up[k] * sy,
    far = (z - eye.position[2]) / toward(2);
  return [eye.position[0] + toward(0) * far, eye.position[1] + toward(1) * far];
}

/** Where on the screen a point is seen, from 0 to 1 across and down. */
export function seenAt(eye: Eye, x: number, y: number, z = 0): Point {
  const t = Math.tan((eye.fov * Math.PI) / 360),
    [ex, ey, ez] = eye.position,
    to: Vec3 = [x - ex, y - ey, z - ez],
    { along, right, up } = facing(eye),
    deep = dot(to, along);
  return [(dot(to, right) / (deep * t * eye.aspect) + 1) / 2, (1 - dot(to, up) / (deep * t)) / 2];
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

/** The bare screen between the plate's foot and the tray's head: how far across and down its middle is, and how tall it is. */
export function between(eye: Eye): { across: number; middle: number; height: number } {
  const { left, right, bottom } = across(eye, PLATE),
    { top } = across(eye, TRAY);
  return { across: (left + right) / 2, middle: (bottom + top) / 2, height: top - bottom };
}
