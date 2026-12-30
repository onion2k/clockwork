/**
 * How the tray is laid out: a place for each size of wheel there is, and
 * the row of cups that says how many are left. The picture draws by it and
 * the finger is read by it, so the two cannot disagree.
 *
 * In a tray of parts, the cups under a wheel are the wheels of that size, a
 * stud in each one that is still there. A size the tray has lost has one cup
 * more, which is never filled, and the outline of the wheel: in a cell of its
 * own where there is none of that size, and behind the wheel where there is. Past the biggest lie the stepper and
 * then the chain, each with a cup of its own. In a budget any wheel may be taken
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
  /** What it counts: a size, the chain, the stepper, or any wheel where it is null. */
  readonly size: Size | 'chain' | 'step' | null;
}

export interface TrayPlan {
  readonly cells: readonly Cell[];
  /** Where the chain lies, on a level that has one, and how much smaller than it is it is drawn there. */
  readonly chain: { readonly x: number; readonly y: number; readonly scale: number } | null;
  /** Where the stepper lies, on a level that has one: it is as large as a 2 is drawn. */
  readonly step: { readonly x: number; readonly y: number; readonly r: number } | null;
  /** How wide each cell is, the chain's and the stepper's among them. */
  readonly cellW: number;
  readonly cups: readonly Cup[];
  /** Where the outline of the wheel that is missing lies, as large as a wheel of its size lies; null where none is. */
  readonly lost: { readonly size: Size; readonly x: number; readonly y: number; readonly r: number } | null;
  /** Where the bar at par stands; null in a tray of parts. */
  readonly par: { readonly x: number; readonly y: number } | null;
}

/** Room for four wheels side by side, which is every size there is; a chain or a stepper as well has them stand closer. */
const CELL_W = 21,
  CELLS_W = 4 * CELL_W;
export const WHEEL_Y = TRAY.y + 4,
  CUP_Y = TRAY.y - 11.6;
/** How far from the middle of the tray a cup may stand, for the whole of it to be inside the rim. */
const CUPS_TO = TRAY.w / 2 - 6.2;
/**
 * How far the outline peeps out from behind a wheel of its size, in shares of how far that wheel reaches: up, and toward
 * the middle of the tray, where the cells are further apart than the wheels are wide. And how far from the middle it may
 * reach, to be inside the rim.
 */
const PEEPS = 0.35,
  TALL = TRAY.h / 2 - 4.75;

export function planTray(level: Level): TrayPlan {
  const { tray } = level;
  const missing = tray.kind === 'parts' ? tray.lost : undefined;
  const sizes: Size[] =
    tray.kind === 'budget'
      ? [1, 2, 3, 4]
      : [...new Set(missing ? [...tray.sizes, missing] : tray.sizes)].sort((a, b) => a - b);
  // the steppers lie in one cell, however many of them there are
  const stepping = level.steps ? 1 : 0,
    things = sizes.length + stepping + level.chains,
    cellW = Math.min(CELL_W, CELLS_W / things);
  const at = (i: number) => TRAY.x + (i - (things - 1) / 2) * cellW;
  const reach = (size: Size) => ((3.5 + 1.5 * size) * cellW) / CELL_W;
  const cells = sizes.map((size, i): Cell => ({ size, x: at(i), y: WHEEL_Y, r: reach(size) }));
  const step = level.steps ? { x: at(sizes.length), y: WHEEL_Y, r: reach(2) } : null;
  const chain = level.chains ? { x: at(sizes.length + stepping), y: WHEEL_Y, scale: (0.74 * cellW) / CELL_W } : null;
  if (tray.kind === 'budget') {
    // the cups before par stand a little apart from those past it, with the bar between
    const apart = Math.min(8.6, 74 / tray.cap),
      across = (tray.cap - 1) * apart;
    const cup = (i: number) => TRAY.x - across / 2 + i * apart + (i < tray.par ? -1.2 : 1.2);
    return {
      cells,
      chain,
      step,
      cellW,
      lost: null,
      cups: Array.from({ length: tray.cap }, (_, i) => ({ x: cup(i), y: CUP_Y, size: null })),
      par: { x: (cup(tray.par - 1) + cup(tray.par)) / 2, y: CUP_Y },
    };
  }
  // so many cups under a cell, side by side
  const row = (x: number, n: number, size: Cup['size']): Cup[] => {
    const // five at the end of the row stand a little closer, or the first of them is over the edge of the tray; and six, which could
      // stand no closer than this and be told apart, a little to the side of what they are for
      apart = Math.min(4.4, Math.max(3.5, (2 * (CUPS_TO - Math.abs(x - TRAY.x))) / (n - 1))),
      room = CUPS_TO - (apart * (n - 1)) / 2,
      middle = TRAY.x + Math.max(-room, Math.min(room, x - TRAY.x));
    return Array.from({ length: n }, (_, i) => ({ x: middle + (i - (n - 1) / 2) * apart, y: CUP_Y, size }));
  };
  // the cup of what is lost is the last of its size, so that the studs fill those of the wheels there are first
  const cups: Cup[] = cells.flatMap(({ size, x }) =>
    row(x, tray.sizes.filter((s) => s === size).length + (size === missing ? 1 : 0), size),
  );
  if (step) cups.push(...row(step.x, level.steps, 'step'));
  if (chain) cups.push({ x: chain.x, y: CUP_Y, size: 'chain' });
  return {
    cells,
    chain,
    step,
    cellW,
    cups,
    lost: missing
      ? emptyPlace(
          cells.find((c) => c.size === missing)!,
          tray.sizes.includes(missing),
        )
      : null,
    par: null,
  };
}

/** Where the outline of a missing wheel lies in its cell: where the wheel would, or behind the one that is there. */
function emptyPlace({ size, x, y, r }: Cell, behind: boolean): NonNullable<TrayPlan['lost']> {
  if (!behind) return { size, x, y, r };
  const out = PEEPS * r;
  return { size, x: x - Math.sign(x - TRAY.x || 1) * out, y: Math.min(y + out, TRAY.y + TALL - r), r };
}
