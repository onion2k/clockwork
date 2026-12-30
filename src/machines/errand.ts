/**
 * What there is of a machine that somebody runs out and home in, whoever it is.
 * The last wheel's chain turns a toothed wheel under it, and that takes a band
 * along with him on it. At each end of his run there is a post of a red gate,
 * which hangs from a rail over it all: he pushes it over, and the rod from it
 * goes off under the plate to the spring's wheel. What he is, what he is out
 * for and where are his own: `fetch.ts`, `mole.ts` and `bear.ts`.
 */
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { ball, blocked, darker, DYE, dyed, faded, metalled, shifted, VARNISH } from '../carve';
import { AWAY, FIELD, HOME, type Fetch } from '../fetch';
import { FETCH, type FetchPlan, type Level } from '../level';
import type { Pool } from '../pool';
import type { Port } from '../seat';
import { UNDER_Z } from '../seat';
import { TILT } from '../view';
import { plank } from './bakery';
import { boardsOf, type Boards, type Make, type Put, type Write } from './boards';
import { along, PITCH, rack, TOOTH, toothed } from './shafts';

/** How wide what is behind him is, which goes a little past the edge of his window, and how far that is from the middle. */
export const WIDE = FIELD.w + 1;
const REACH = FIELD.w / 2;
export const TAU = Math.PI * 2;
/** The middle of the band's teeth, and how far off the back he runs on it, and it is. */
const ROW = -1.95,
  FRONT = 3.4;
export const LANE = 6,
  /** The top of the board under him. */
  FLOOR = 0.8;
/** The rail that the gate hangs from, how far to each side of its middle its posts are, and how far it goes over. */
export const RAIL = 13.6;
const SLIDES = 2.2,
  BOARD = 7.6;
/** How far round the wheel is that stands so far on from home, to have its teeth between the band's: what goes to the right over the top of one turns it clockwise. */
const turns = (x: number, gone: number): number => Math.PI / 2 + TAU / (2 * FETCH.teeth) - (gone - x) / FETCH.wheel;
/** Where he is with his middle, so far out from home. */
export const placeOf = (at: number): number => HOME + (AWAY - HOME) * at;

/** The earth that the band goes along in front of, under his feet. */
export const ground = (): Mesh =>
  faded(plank(0, -3.4, WIDE, 6, 0.4, 2.6), 1, -5, -0.6, [0.05, 0.025, 0.012], [0.2, 0.1, 0.045]);

/** Draws one of them, whoever it is. */
export type Drawn = (level: Level, plan: FetchPlan, slot: Port | null, put: Put, pool: Make, under: Make) => Write;

/** All of that for one level, and what puts it where it is. */
export function errand(
  level: Level,
  plan: FetchPlan,
  slot: Port | null,
  put: Put,
  pool: Make,
  under: Make,
): { boards: Boards; runs: (fetch: Fetch) => void } {
  const boards = boardsOf(level, plan, put, pool),
    { set, actor, show } = boards,
    s = plan.flip ? -1 : 1;
  // what the rail runs in
  set(
    VARNISH,
    ...[-22, 0, 22].map((x) => metalled(shifted(blocked(1.6, 2.4, 2.2, 2.6, 0.4), x, RAIL + 0.6), DYE.brass)),
  );
  const bands = actor(shifted(rack(FRONT, 5.2), 0, 0), VARNISH, Math.ceil((2 * REACH) / TOOTH) + 3),
    wheel = actor(toothed(FETCH.wheel, FETCH.teeth, DYE.blue, 2.6, 0), VARNISH),
    [near, far] = [HOME - BOARD - 0.9, AWAY + BOARD + 0.9],
    gate = actor(
      mergeMeshes([
        dyed(shifted(blocked(far - near + 1.8, 1.5, 3, 1.2, 0.4), (near + far) / 2, RAIL), DYE.red),
        ...[near, far].flatMap((x, i) => [
          dyed(shifted(blocked(1.5, RAIL + 0.6, 3, 1.1, 0.4), x, RAIL / 2), DYE.red),
          dyed(shifted(blocked(1.6, 2.2, 3.4, 4.6, 0.5), x, 1.1), DYE.red),
          metalled(shifted(ball(0.7, 0.9, 0.9, 12), x + (i ? -0.7 : 0.7), 1.2, LANE), DYE.brass),
        ]),
        // where the rod from the spring's wheel comes to it
        dyed(shifted(blocked(2, 4, 3.2, 1.1, 0.4), s * plan.rod * 10, RAIL + 1.6), DYE.red),
      ]),
      VARNISH,
    ),
    board = actor(dyed(shifted(blocked(2 * BOARD, 0.8, 4, 4, 0.3), 0, 0.4), darker(DYE.blue, 1.3)), VARNISH);

  // the rod, which is seen nowhere but in its slot
  let rod: ReturnType<Make> | null = null,
    [ex, ey, lean] = [0, 0, 0];
  if (slot) {
    const { from, to } = slot,
      long = Math.hypot(to[0] - from[0], to[1] - from[1]);
    [ex, ey, lean] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, Math.atan2(to[1] - from[1], to[0] - from[0])];
    // what is that far under the plate is seen that much lower
    ey -= UNDER_Z[0] * Math.tan(TILT);
    const all = long + 2 * slot.r + 2 * SLIDES + 1;
    rod = under(
      mergeMeshes([
        dyed(plank(0, 0, all, 2.1, -0.7, 1.4), DYE.red),
        // rings on it, for it to be seen to go
        ...Array.from({ length: Math.ceil(all / 2.6) }, (_, i) => metalled(plank(-all / 2 + 1.3 + i * 2.6, 0, 0.7, 2.7, -0.7, 1.9), DYE.brass)), // prettier-ignore
      ]),
      { ...VARNISH, surface: { ...VARNISH.surface, glow: 0.5 } },
      1,
    );
  }

  const tooth = (x: number) => show(bands, x, ROW);
  return {
    boards,
    runs: ({ at, gone, gate: over }) => {
      along(REACH, HOME, gone / PITCH, tooth, TOOTH);
      show(wheel, s * plan.along * 10, -FETCH.down, 3.6, turns(s * plan.along * 10 - HOME, gone));
      show(gate, over * SLIDES, 0);
      if (rod) rod.add(ex + over * SLIDES * Math.cos(lean), ey + over * SLIDES * Math.sin(lean), UNDER_Z[0], lean);
      show(board, placeOf(at), 0);
    },
  };
}

/** Puts something of one who is seen from the side: `turner` makes it. */
export type Turned = (
  to: Pool,
  x0: number,
  x: number,
  y: number,
  z: number,
  turn: number,
  yaw: number,
  faces?: number,
) => void;
/** For one who goes on all fours, so large, and turns about to come home: where it is from his middle before he does, how it is turned on him, and which way it faces, where that is not as he does. */
export const turner =
  ({ pose }: Boards, large: number): Turned =>
  (to, x0, x, y, z, turn, yaw, faces = yaw) => {
    const c = Math.cos(yaw),
      n = Math.sin(yaw),
      a = Math.cos(turn),
      b = Math.sin(turn),
      [fc, fn] = [Math.cos(faces), Math.sin(faces)],
      // a little smaller and further back as he comes about, or his nose would be through the plate
      grown = large * (1 - 0.16 * Math.abs(n));
    pose(
      to,
      x0 + (x * c + z * n) * grown,
      FLOOR + y * grown,
      Math.max(1.4, LANE - x * n * 0.42 + z * c - 3.25 * Math.abs(n)),
      Math.atan2(fn * b, fc),
      Math.asin(Math.max(-1, Math.min(1, fn * a))),
      Math.atan2(b, fc * a),
      grown,
    );
  };
