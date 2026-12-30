/**
 * The well that a level's rig is in: everything that is the machine's is under
 * the plate and seen through openings in it, and everything on the plate is
 * the player's. So nobody has to be told which is which.
 *
 * A rig's shapes are made standing on nought, by its own measure, and are let
 * down from there. There is the room in the well for a thing to be as deep as
 * it is, and none is flattened to go in it.
 */
import type { Level, Point, RigPlan } from './level';
import { onPlate, TILT } from './view';

/** How far under the plate's face the floor of a well is, and under an easel's, where what draws is larger. The chains that drive a rig are seen only at their own ports. */
export const DEEP = 14,
  EASEL_DEEP = 18;
export const deep = (plan: RigPlan): number => ('easel' in plan && plan.easel ? EASEL_DEEP : DEEP);
/** How thick the plate is: an opening in it has a cut edge so deep, which has to be lined, or it is black. */
export const PLATE_THICK = 6.1;
/** How high a rig may be made, where its scale is one: the largest there is then stays under the plate's face. */
export const ROOM = 11;
/** How high that part of each kind is which is seen just where the plate says it is; what is deeper is seen a little lower. */
const EYES: Readonly<Record<RigPlan['kind'], number>> = {
  cakes: 6,
  trains: 6,
  smiths: 7,
  cuckoo: 7,
  frog: 7,
  seals: 7,
  bears: 7,
  serpent: 7,
  boat: 7,
  mouse: 7,
  sweets: 7,
  horse: 7,
  stamp: 7,
  show: 5,
  hen: 6,
  milk: 6,
  sew: 6,
  bread: 6,
  wheel: 6,
  station: 6,
  hoist: 6,
  ducks: 5,
  heron: 6,
  theatre: 6,
  fetch: 6,
  bridge: 6,
  door: 6,
  nest: 6,
  icehole: 6,
  band: 6,
  fry: 6,
  swings: 6,
  // the face of what is drawn on
  slate: 5,
  roll: 5,
  draughtsman: 6.4,
};
/** How far up the plate a rig is from where its plan has it: what is deep is seen low, and the foot of the window would hide it. */
export const RAISED = 1.08;

/** Where on the plate's face a place of the rig is seen. */
export function inWell(level: Level, [x, y]: Point): Point {
  const [u, v] = onPlate(level, x, y);
  return [u, v + RAISED];
}

/** How much further up all of a rig is than it is seen to be: the eye looks up the plate, and it is that far under it. */
export const aslant = (plan: RigPlan): number => (deep(plan) - EYES[plan.kind] * plan.scale) * Math.tan(TILT);
/** How much further up the plate a thing of the rig's is seen than where it is, by how high it is in the rig's own measure. */
export const seenUp = (plan: RigPlan, z: number): number => (z - EYES[plan.kind]) * plan.scale * Math.tan(TILT);

// ---- a toy's ----

/**
 * A toy is in a round well of its own, and is made by the measure of that: its window is `WIDE` from the middle to the
 * edge, its floor is as far down, and it is no higher than `HIGH`. What of it is `EYED` high is seen where it is told.
 */
export const WIDE = 10,
  HIGH = 9,
  EYED = 5;
/** How much of the room a toy has on its plate goes to the frame of its window, to every side. */
export const FRAME = 1.1;
/** How large a toy is against its own measure, by how far out its frame reaches. */
export const toyScale = (r: number): number => (r - FRAME) / WIDE;
/** How much further up the plate a toy is than it is seen to be, by its own measure. */
export const TOY_ASLANT = (WIDE - EYED) * Math.tan(TILT);
