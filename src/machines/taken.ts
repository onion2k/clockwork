/**
 * What takes two rows along that have to take turns, which is the same
 * whatever they take turns at: a toothed wheel to each, on a chain from its own
 * last wheel, and a bar that it takes by, with a rod up from that to everybody
 * in the row. Where they go up and down as well, each rod runs on a rail by a
 * roller, and what is on the bar only holds it upright: so the way that they go
 * is there to be seen, bent in brass, between the wheels.
 */
import type { Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { GORGE, type Bridge } from '../bridge';
import { DYE, dyed, limb, metalled, shifted, tipped, VARNISH, type Dye } from '../carve';
import { barsOf, HERD, type BridgePlan } from '../level';
import { plank, spun } from './bakery';
import type { Boards } from './boards';
import { along, PITCH, rack, TOOTH, toothed } from './shafts';

export const WIDE = GORGE.w + 1,
  REACH = GORGE.w / 2,
  /** The foot of whatever they go along, which the bars are under. */
  FOOT = -4.4;
/** How far off the back each of the two bars is, and its wheel. */
const BARS = [7, 8.6] as const;
const TAU = Math.PI * 2,
  TEETH = Math.round((TAU * HERD.wheel) / TOOTH);

/** What takes one of the two rows. */
export interface Taken {
  /** Which way it goes, 1 to the right. */
  readonly way: 1 | -1;
  /** How high its bar is and how far off the back; and whether that goes over what it is taken by from under, as `barsOf` has it. */
  readonly bar: number;
  readonly z: number;
  readonly over: boolean;
}

/** The two bars and their wheels, and what draws them: that tells of everybody in either row who is in the box, or just out of it, and where. */
export function takes({ actor, show }: Boards, plan: BridgePlan, dyes: readonly Dye[]) {
  const bars = barsOf(plan),
    rows = dyes.map((dye, i) => {
      const over = plan.over[i],
        z = BARS[i],
        tooth = rack(z, 1.5, dye);
      return {
        way: plan.ways[i],
        z,
        over,
        bar: bars[i].bar,
        axle: bars[i].wheel,
        teeth: actor(over ? tipped(tooth, 2, Math.PI) : tooth, VARNISH, Math.ceil((2 * REACH) / TOOTH) + 2),
        wheel: actor(toothed(HERD.wheel, TEETH, dye, 1.5), VARNISH),
      };
    });
  return {
    rows: rows as readonly Taken[],
    write(bridge: Bridge, put: (i: number, n: number, x: number) => void) {
      for (let i = 0; i < rows.length; i++) {
        const { way, z, bar, axle, over, teeth, wheel } = rows[i],
          row = bridge.rows[i],
          gone = way * row.gone * HERD.apart,
          x0 = -way * HERD.aside,
          up = over ? -1 : 1;
        along(REACH, 0, gone / PITCH, (x) => show(teeth, x, bar), TOOTH);
        // a tooth of the wheel's stands between every two of the bar's
        show(wheel, x0, axle, z, up * (Math.PI / 2 - (gone - x0) / HERD.wheel) + TAU / (2 * TEETH));
        for (let n = row.first - 1; n <= row.first + 1; n++) {
          const x = gone - way * n * HERD.apart;
          if (Math.abs(x) <= REACH + 2) put(i, n, x);
        }
      }
    },
  };
}

/** What a rod is made fast to its bar by, in front of it, so far off to the side of that. */
const clamp = ({ bar, z, over }: Taken, lane: number, dye: Dye, x = 0): Mesh =>
  dyed(plank(x, bar + (over ? -1.4 : 1.4), 2.6, 1.1, lane - 0.3, z - lane + 0.5), dye);
/** A rod that is fast to its bar and goes up to somebody who keeps to one height, so far off the back. */
export const post = (row: Taken, lane: number, top: number, dye: Dye): Mesh => {
  const long = top - row.bar;
  return mergeMeshes([
    dyed(shifted(spun(1, 12, [0.62, 0, 0.62, long, 0, long]), 0, row.bar, lane), dye),
    clamp(row, lane, dye),
  ]);
};

/** How far a roller's middle is over the rail it runs on. */
const ROLLS = 1.45;
/** A rod with its roller on nought: a thin one, for it is often seen with nobody on it. */
const rider = (long: number, dye: Dye): Mesh =>
  mergeMeshes([
    dyed(spun(1, 10, [0.42, 0, 0.42, long, 0, long]), dye),
    metalled(spun(2, 16, [1.1, -0.6, 1.1, 0.6, 0.9, 0.85, 0, 0.85]), DYE.steel, 0.6),
    metalled(shifted(spun(2, 10, [0.45, 0, 0.35, 0.3, 0, 0.3]), 0, 0, 0.85), DYE.brass),
  ]);
/** How high the sleeve is that holds a rod upright, and how far to the side of it what that is on goes down to the bar. */
const SLEEVE = -6.4,
  ASIDE = 2;
/**
 * The rails, one to each row, and the rods that run on them, each so long: `high` is how high the top of a rod is where it
 * is `x` from the middle, which is where whoever it has is held. It gives what draws one of them.
 */
export function rides(
  { set, actor, show }: Boards,
  rows: readonly Taken[],
  dyes: readonly Dye[],
  lanes: readonly number[],
  long: number,
  high: (i: number, x: number) => number,
) {
  const made = rows.map((row, i) => {
    const lane = lanes[i],
      low = Math.min(row.bar, SLEEVE),
      path = Array.from({ length: 2 * REACH + 1 }, (_, k): Vec3 => {
        const x = k - REACH;
        return [x, high(i, x) - long - ROLLS, lane];
      });
    set(VARNISH, metalled(limb(path, 0.36, 6), DYE.brass));
    return {
      lane,
      rods: actor(rider(long, dyes[i]), VARNISH, 3),
      holds: actor(
        mergeMeshes([
          clamp(row, lane, dyes[i], ASIDE),
          dyed(plank(ASIDE, (low + SLEEVE) / 2, 1.2, SLEEVE - low + 1.2, lane + 0.1, 0.9), dyes[i]),
          dyed(plank(ASIDE / 2, SLEEVE, ASIDE + 1.2, 1.2, lane + 0.1, 0.9), dyes[i]),
          metalled(shifted(spun(1, 12, [1.05, -1, 1.15, -0.8, 1.15, 0.8, 1.05, 1]), 0, SLEEVE, lane), DYE.brass),
        ]),
        VARNISH,
        3,
      ),
    };
  });
  return (i: number, x: number) => {
    const { lane, rods, holds } = made[i];
    // neither is to be seen past the edge of the board, and what holds a rod is all to the right of that
    if (Math.abs(x) > REACH - 0.2) return;
    show(rods, x, high(i, x) - long, lane);
    if (x < REACH - ASIDE - 0.4) show(holds, x, 0);
  };
}
