/**
 * How the tray is laid out: a place for each size of wheel there is, and
 * the row of cups that says how many are left. The picture draws by it and
 * the finger is read by it, so the two cannot disagree.
 *
 * In a tray of parts, the cups under a wheel are the wheels of that size, a
 * stud in each one that is still there. In a budget any wheel may be taken
 * any number of times, and one row of cups is the most that may be spent: a
 * stud goes in for each wheel on the plate, and a bar stands across the row
 * at par.
 */
import type { Level, Size } from './level';
import { TRAY } from './view';

export interface Cell {
  readonly size: Size;
  readonly x: number;
  readonly y: number;
  /** How far out the wheel lying here reaches: less than its true size, and enough to tell them apart by. */
  readonly r: number;
}

export interface Cup {
  readonly x: number;
  readonly y: number;
  /** The size it counts, or null where it counts any. */
  readonly size: Size | null;
}

export interface TrayPlan {
  readonly cells: readonly Cell[];
  readonly cups: readonly Cup[];
  /** Where the bar at par stands; null in a tray of parts. */
  readonly par: { readonly x: number; readonly y: number } | null;
}

/** Room for four wheels side by side, which is every size there is. */
export const CELL_W = 21,
  WHEEL_Y = TRAY.y + 4,
  CUP_Y = TRAY.y - 11.6;

export function planTray(level: Level): TrayPlan {
  const { tray } = level;
  const sizes: Size[] = tray.kind === 'budget' ? [1, 2, 3, 4] : [...new Set(tray.sizes)].sort((a, b) => a - b);
  const cells = sizes.map((size, i): Cell => ({
    size,
    x: TRAY.x + (i - (sizes.length - 1) / 2) * CELL_W,
    y: WHEEL_Y,
    r: 3.5 + 1.5 * size,
  }));
  if (tray.kind === 'budget') {
    // the cups before par stand a little apart from those past it, with the bar between
    const step = Math.min(8.6, 74 / tray.cap),
      across = (tray.cap - 1) * step;
    const at = (i: number) => TRAY.x - across / 2 + i * step + (i < tray.par ? -1.2 : 1.2);
    return {
      cells,
      cups: Array.from({ length: tray.cap }, (_, i) => ({ x: at(i), y: CUP_Y, size: null })),
      par: { x: (at(tray.par - 1) + at(tray.par)) / 2, y: CUP_Y },
    };
  }
  return {
    cells,
    cups: cells.flatMap(({ size, x }) => {
      const n = tray.sizes.filter((s) => s === size).length;
      return Array.from({ length: n }, (_, i) => ({ x: x + (i - (n - 1) / 2) * 4.4, y: CUP_Y, size }));
    }),
    par: null,
  };
}
