/**
 * What the machines that stand beside the plate are worked by: a blue wheel on
 * the last wheel's shaft with its teeth in a row that it takes along, and a red
 * cam on the spring's with a rod that rides on it, up to whatever that works.
 * All of it is in sight, so that what stops is seen to be stopped by something.
 */
import type { Vec2 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { blocked, carved, DYE, dyed, metalled, rise, shifted, VARNISH, type Dye } from '../carve';
import { each, lamp, PAINT, WARM } from '../craft';
import type { Way } from '../halts';
import type { Pool } from '../pool';
import { cut, disc } from '../sheet';
import { plank, spun, trimmed } from './bakery';
import type { Boards } from './boards';

const TAU = Math.PI * 2;

/** How far it is from one thing in a row to the next, how large a wheel is that takes four of them by in a turn, and how many teeth it has. */
export const PITCH = 12,
  WHEEL = (4 * PITCH) / TAU,
  TEETH = 20;
export const TOOTH = PITCH / (TEETH / 4);

/** A round thing with teeth, standing on nought: so large to the middle of those, and so many. It has holes, so that it is seen to turn. */
export function toothed(r: number, n: number, dye: Dye, thick = 1.6, holes = 5): Mesh {
  const deep = (TAU * r) / n / 2.9,
    // each tooth is narrower at its end than where it is on
    line = Array.from({ length: n * 4 }, (_, i): Vec2 => {
      const at = Math.floor(i / 4) + [-0.29, -0.13, 0.13, 0.29][i % 4],
        out = r + ([0, 3].includes(i % 4) ? -deep : deep);
      return [out * Math.cos((at / n) * TAU), out * Math.sin((at / n) * TAU)];
    });
  return mergeMeshes([
    dyed(cut(line, 0, thick, 0.2), dye),
    each(holes, (i) => {
      const a = ((i + 0.5) / holes) * TAU,
        far = (r - deep) * 0.62;
      return dyed(shifted(disc(r * 0.2, thick - 0.04, 0.08, 16), far * Math.cos(a), far * Math.sin(a)), [0.006, 0.01, 0.022], { rough: 2 }); // prettier-ignore
    }),
    hub(r * 0.24, thick),
  ]);
}
/** What a wheel is held on its shaft by. */
export const hub = (r: number, z: number): Mesh =>
  metalled(shifted(spun(2, 16, [r, 0, r * 0.94, 0.45, r * 0.55, 0.7, 0, 0.7]), 0, 0, z), DYE.brass);

/** One tooth of a row that such a wheel takes along, and as much of the bar it is on, with the middle of the teeth on nought. */
export function rack(z: number, thick: number, dye: Dye = DYE.blue): Mesh {
  const deep = TOOTH / 2.9;
  return mergeMeshes([
    dyed(plank(0, deep + 0.55, TOOTH + 0.02, 1.1, z, thick), dye),
    dyed(cut([[-0.29, deep], [-0.13, -deep], [0.13, -deep], [0.29, deep]].map(([x, y]): Vec2 => [x * TOOTH, y]), z, thick, 0.16), dye), // prettier-ignore
  ]);
}
/**
 * Every place there is for a piece of a row, one to each so many things or to so much of one, that has any of it within so far
 * of the middle of the box. A row is put together out of pieces no longer than they have to be, or the last of it is seen
 * past the edge of the board.
 */
export function along(
  reach: number,
  from: number,
  gone: number,
  put: (x: number) => void,
  every = PITCH,
  long = every,
) {
  const first = from + ((((gone * PITCH) % PITCH) + PITCH) % PITCH),
    end = reach + long / 2;
  for (let x = first + Math.ceil((-end - first) / every) * every; x < end; x += every) put(x);
}
/** Whether the left or the right half of what has been spilt here is to be seen, and does not go out past the edge of the board if it is. */
export const seenOf = (side: 1 | -1, x: number, reach: number): boolean => x * side < reach && x * side > -reach - 4.2;
/**
 * How far round such a wheel is that stands `x` from where the strokes come down, to have a tooth of its own between every two of
 * the row's, where `gone` things have gone by. What goes to the right over the top of a wheel turns it clockwise.
 */
export const drives = (x: number, gone: number): number => Math.PI / 2 + TAU / (2 * TEETH) - (gone * PITCH - x) / WHEEL;

/** How high a rod is lifted by its cam, and how large that is where it lifts nothing. */
export const LIFT = 4.4,
  CAM = 3.4;
/** How far a rod is up, so far through a stroke, by what its machine does then. */
export const lifted = ({ down, high }: Way, strokes: number): number =>
  1 - rise(down, high, Math.abs(strokes - Math.round(strokes)));
/** A cam that lifts what rides on it once in a turn, as its machine wants: its high side is up at nought. One that `drops` it holds it up, and has its low side there. */
export function cam(way: Way, drops = false, dye: Dye = DYE.red): Mesh {
  const n = 40;
  return mergeMeshes([
    dyed(
      carved(
        Array.from({ length: n }, (_, i): Vec2 => {
          const high = lifted(way, i / n),
            r = CAM + LIFT * (drops ? 1 - high : high),
            a = Math.PI / 2 - (i / n) * TAU;
          return [r * Math.cos(a), r * Math.sin(a)];
        }),
        0,
        1.7,
        { edge: 0.45, swell: 0.2, steps: 2 },
      ),
      dye,
    ),
    shifted(hub(1.5, 0), 0, 0, 1.8),
  ]);
}
/** The rod that rides on one, with its roller on nought and its top so far up. */
export const rider = (tall: number, dye: Dye = DYE.red): Mesh =>
  mergeMeshes([
    dyed(shifted(spun(1, 14, [0.8, 0, 0.8, tall, 0, tall]), 0, 0.6, 0.9), dye),
    metalled(shifted(spun(2, 18, [1.15, 0, 1.15, 1.6, 0.9, 1.85, 0, 1.85]), 0, 0), DYE.steel, 0.6),
    metalled(shifted(spun(2, 12, [0.45, 0, 0.35, 0.3, 0, 0.3]), 0, 0, 1.85), DYE.brass),
  ]);

/** What the shafts stand before, from under the row down: iron, with a rail along the top of it. */
export function footing(top: number, wide: number, foot: number): Mesh[] {
  return [
    trimmed(dyed(plank(0, (top + foot) / 2 - 1, wide, top - foot + 2, 0.4, 0.6), [0.05, 0.043, 0.04]), 0.5),
    dyed(shifted(blocked(wide, 0.9, 0.9, 1, 0.25), 0, top), DYE.walnut),
  ];
}

/** So many small lamps in a line, that light when all is well. */
export function lampsOf(
  { set, actor, shine }: Boards,
  n: number,
  at: (i: number) => readonly [number, number, number],
  r = 0.8,
) {
  set(
    VARNISH,
    ...Array.from({ length: n }, (_, i) => metalled(shifted(spun(2, 14, [r * 1.3, 0, r * 1.4, 0.4, r * 1.1, 0.6, r, 0.4]), ...at(i)), DYE.brass, 0.8)), // prettier-ignore
  );
  const lamps: Pool = actor(lamp(), PAINT.lamp, n, true);
  return (light: number) => {
    for (let i = 0; i < n; i++) {
      const [x, y, z] = at(i);
      shine(lamps, x, y, z + 0.35, r, WARM, 0.12 + 2 * light);
    }
  };
}
