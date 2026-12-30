/**
 * How much of a level's plate is bare, and will be whatever is put on it: how
 * far it is from each point of the plate to the nearest thing that is there,
 * or could be. What is let into the plate that is no part of the puzzle goes
 * by it, and takes its own room out of it.
 */
import { SIZES, type Level, type Point } from './level';
import { fits, fixed, type Part, type Tier } from './train';
import { EASEL, holeAt, PLATE, UNIT } from './view';

/** How far what is let into the plate keeps from a wheel's teeth and from the next thing, and from the lines round its border. */
export const APART = 1.5;
const BORDER = 5.5;
/** How far round a hole its bush reaches. */
const BUSH = 4.5;
/**
 * The plaque, at the middle of the plate's foot, and how tall the number on it is. The lowest wheel there can be comes
 * over the plaque's top edge and stops short of the number.
 */
export const PLAQUE = { x: PLATE.x, y: PLATE.y - PLATE.h / 2 + 3.8, w: 20, h: 5.4, figure: 2.4 } as const;
/** What is at every corner of the plate or of an easel, from the corner screw: the screw, and the two scrolls beside it. */
const CORNER = { x: PLATE.w / 2 - 9, y: PLATE.h / 2 - 9 } as const;
const SCROLLS: readonly (readonly [number, number, number])[] = [
  [0, 0, 3.5],
  [-8.4, 0, 4],
  [0, -8.4, 4],
];

/** Whether a level's plate goes without the scrolls at its foot: a dog's window is as wide as the plate, and has their room. */
export const isPlain = ({ rig }: Level): boolean => rig?.kind === 'fetch';

/** How far a place on a sheet of metal is from the lines round its border, and from what is at its corners. */
function within(sheet: typeof PLATE | typeof EASEL, x: number, y: number, plain = false): number {
  const fromX = Math.abs(x - sheet.x),
    fromY = Math.abs(y - sheet.y);
  let most = Math.min(sheet.w / 2 - BORDER - fromX, sheet.h / 2 - BORDER - fromY);
  // the screw is the first of them, and is there whatever is not
  for (const [dx, dy, r] of plain && y < sheet.y ? SCROLLS.slice(0, 1) : SCROLLS)
    most = Math.min(most, long2(fromX - CORNER.x - dx, fromY - CORNER.y - dy) - r);
  return most;
}
/** The room there is on an easel: all that is within its lines and clear of its corners. Nothing is ever put on it. */
export const EASEL_ROOM = { round: (x: number, y: number) => within(EASEL, x, y) };

/** Every wheel there could ever be on the plate, right or wrong, by itself; and the level's own. */
export function everyWheel(level: Level): Part[] {
  const all: Part[] = [...fixed(level)];
  for (let hole = 0; hole < level.holes.length; hole++)
    for (const tier of [0, 1] as Tier[])
      for (const size of SIZES) if (!fits(level, [], { hole, tier, size })) all.push({ hole, tier, size });
  return all;
}

/** The largest of them in each hole on each tier, which takes all the room that the others there would. */
export function largest(level: Level): Part[] {
  const all = everyWheel(level);
  return all.filter((p) => !all.some((q) => q.hole === p.hole && q.tier === p.tier && q.size > p.size));
}

/** How far a point is from the line between two others. */
export function fromLine([px, py]: Point, [ax, ay]: Point, [bx, by]: Point): number {
  const dx = bx - ax,
    dy = by - ay,
    long = dx * dx + dy * dy;
  const t = long ? Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / long)) : 0;
  return long2(px - ax - t * dx, py - ay - t * dy);
}

/** How long this is. It is asked for tens of thousands of times to a plate, and `Math.hypot` takes ten times as long over it. */
const long2 = (x: number, y: number) => Math.sqrt(x * x + y * y);

/** The points gone over are a unit apart. */
const ACROSS = Math.floor(PLATE.w - 2 * BORDER),
  UP = Math.floor(PLATE.h - 2 * BORDER),
  LEFT = PLATE.x - ACROSS / 2,
  FOOT = PLATE.y - UP / 2;

export class Room {
  /** How large a round each point has room for. */
  readonly free = new Float32Array((ACROSS + 1) * (UP + 1));

  /** The room on the level's plate: inside its lines, and clear of its corners, its plaque, its holes and these wheels, or every wheel there could be. */
  constructor(level: Level, wheels: readonly Part[] = largest(level)) {
    const plain = isPlain(level);
    this.over((x, y) => {
      // as far as the plaque's box, which is as wide as the scrolls leave
      const outX = Math.max(0, Math.abs(x - PLATE.x) - PLAQUE.w / 2),
        outY = Math.max(0, y - PLAQUE.y - PLAQUE.h / 2);
      return Math.min(within(PLATE, x, y, plain), long2(outX, outY) - APART);
    });
    level.holes.forEach((_, hole) => this.keepOff(holeAt(level, hole), BUSH));
    for (const { hole, size } of wheels) this.keepOff(holeAt(level, hole), size * UNIT + APART);
  }

  /** Leaves a round of the plate out of it. */
  keepOff([x, y]: Point, r: number) {
    this.over((a, b, was) => Math.min(was, long2(a - x, b - y) - r));
  }

  /** And whatever is within `r` of a line. */
  keepOffLine(from: Point, to: Point, r: number) {
    this.over((x, y, was) => Math.min(was, fromLine([x, y], from, to) - r));
  }

  /** Where a point is on the plate. */
  at(k: number): Point {
    return [LEFT + (k % (ACROSS + 1)), FOOT + Math.floor(k / (ACROSS + 1))];
  }

  /** How large a round there is room for at any point of the plate: between the four points that are about it. */
  round(x: number, y: number): number {
    const u = Math.min(ACROSS - 1, Math.max(0, x - LEFT)),
      v = Math.min(UP - 1, Math.max(0, y - FOOT)),
      i = Math.floor(u),
      j = Math.floor(v),
      k = j * (ACROSS + 1) + i,
      { free } = this;
    const low = free[k] + (free[k + 1] - free[k]) * (u - i),
      high = free[k + ACROSS + 1] + (free[k + ACROSS + 2] - free[k + ACROSS + 1]) * (u - i);
    // past the last of them there is less by as far as it is
    return low + (high - low) * (v - j) - Math.hypot(x - LEFT - u, y - FOOT - v);
  }

  /** The point with the most room. */
  widest(): number {
    let best = 0;
    for (let k = 1; k < this.free.length; k++) if (this.free[k] > this.free[best]) best = k;
    return best;
  }

  private over(each: (x: number, y: number, was: number) => number) {
    for (let j = 0, k = 0; j <= UP; j++)
      for (let i = 0; i <= ACROSS; i++, k++) this.free[k] = each(LEFT + i, FOOT + j, this.free[k]);
  }
}
