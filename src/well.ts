/**
 * The well that a level's rig is in: everything that is the machine's is under
 * the plate and seen through openings in it, and everything on the plate is
 * the player's. So nobody has to be told which is which.
 *
 * A rig's shapes are made standing on nought, by its own measure, and are let
 * down from there: as deep as brings the highest of them to just under the
 * plate's face, and flattened where that would be further down than the chains
 * that drive it go.
 */
import type { Level, Point, RigPlan } from './level';
import { onPlate, TILT } from './view';

/** How far under the plate's face the foot of a rig is; the chains go by under that. */
export const DEEP = 5;
/** How high each kind stands, where the rig's scale is one; and how high the part of it is that it is looked at for. */
const TALL: Readonly<Record<'cakes' | 'trains' | 'stage', readonly [number, number]>> = {
  cakes: [6.8, 2.6],
  trains: [9.5, 4],
  stage: [6.6, 2],
};
/** How far under the face the highest of it stays. */
const LID = 0.3;

const tall = ({ kind }: RigPlan) => TALL[kind === 'cakes' || kind === 'trains' ? kind : 'stage'];

/** How much less high a rig is than it is made, for it to be all under the plate. */
export const flat = (plan: RigPlan): number => Math.min(1, (DEEP - LID) / (tall(plan)[0] * plan.scale));

/**
 * Where on the plate a place of the rig is. What is under the plate is seen aslant, so all of it stands that much further
 * up than its plan has it, and is seen in the middle of the opening over it.
 */
export function inWell(level: Level, plan: RigPlan, [x, y]: Point): Point {
  const [u, v] = onPlate(level, x, y);
  return [u, v + (DEEP - tall(plan)[1] * plan.scale * flat(plan)) * Math.tan(TILT)];
}
