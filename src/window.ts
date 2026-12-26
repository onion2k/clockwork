/**
 * The outline of one opening that a number of rounds and boxes are seen
 * through: as near round them all as it can be, with the notches between them
 * filled out, and never where the plate is wanted for something else.
 *
 * It is the line along which a figure is nought: how far a point is from the
 * nearest of them, gone over on a square mesh and joined up from side to side
 * of each square.
 */
import type { Vec2 } from 'artshape-render/geom/types';
import type { Point } from './level';

export interface Round {
  readonly x: number;
  readonly y: number;
  readonly r: number;
}
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** How far apart the points of the mesh are; and how round a box's corners are. */
const MESH = 1,
  CORNER = 1.6;

/** The outline of a box round nought with round corners, each of so many sides. */
export const roundRect = (w: number, h: number, r: number, corner = 12): Vec2[] => {
  const middles: Vec2[] = [
    [w / 2 - r, h / 2 - r],
    [r - w / 2, h / 2 - r],
    [r - w / 2, r - h / 2],
    [w / 2 - r, r - h / 2],
  ];
  return middles.flatMap(([x, y], quarter) =>
    Array.from({ length: corner + 1 }, (_, i): Vec2 => {
      const a = ((quarter + i / corner) * Math.PI) / 2;
      return [x + r * Math.cos(a), y + r * Math.sin(a)];
    }),
  );
};

/** How far a point is outside a round or a box; less than nought inside. */
export function outside(o: Round | Box, x: number, y: number): number {
  if ('r' in o) return Math.hypot(x - o.x, y - o.y) - o.r;
  const dx = Math.abs(x - o.x) - o.w / 2 + CORNER,
    dy = Math.abs(y - o.y) - o.h / 2 + CORNER;
  return Math.hypot(Math.max(0, dx), Math.max(0, dy)) + Math.min(0, Math.max(dx, dy)) - CORNER;
}
/** The less of two, and less than either where they are nearly the same: `soft` is how nearly. */
const least = (a: number, b: number, soft: number) => {
  const near = Math.max(0, soft - Math.abs(a - b));
  return Math.min(a, b) - (near * near) / (4 * soft);
};

/**
 * The line `out` round all of these, wound as the plate is. `soft` is how far apart two of them can be and the opening go
 * from the one to the other; `bare` how much room there is at a point of the plate, of which there has to be some.
 */
export function around(
  these: readonly (Round | Box)[],
  out: number,
  soft: number,
  bare: (x: number, y: number) => number,
): Point[] {
  const all = these.map((o) => ('r' in o ? { ...o, w: 2 * o.r, h: 2 * o.r } : o)),
    far = out + soft + 2 * MESH,
    left = Math.min(...all.map(({ x, w }) => x - w / 2)) - far,
    foot = Math.min(...all.map(({ y, h }) => y - h / 2)) - far,
    m = Math.ceil((Math.max(...all.map(({ x, w }) => x + w / 2)) + far - left) / MESH),
    n = Math.ceil((Math.max(...all.map(({ y, h }) => y + h / 2)) + far - foot) / MESH);
  const at = Array.from({ length: (m + 1) * (n + 1) }, (_, k) => {
    const x = left + (k % (m + 1)) * MESH,
      y = foot + Math.floor(k / (m + 1)) * MESH;
    return Math.max(these.reduce((sum, o) => least(sum, outside(o, x, y), soft), Infinity) - out, -bare(x, y));
  });
  // each side of a square that the line goes over is known by the lesser of its ends, twice, and one more for one that goes up
  const next = new Map<number, number>(),
    where = new Map<number, Point>();
  const cross = (a: number, b: number) => {
    const key = 2 * a + (b === a + 1 ? 0 : 1),
      t = at[a] / (at[a] - at[b]),
      i = a % (m + 1),
      j = Math.floor(a / (m + 1));
    where.set(key, [left + (i + (key % 2 ? 0 : t)) * MESH, foot + (j + (key % 2 ? t : 0)) * MESH]);
    return key;
  };
  for (let j = 0; j < n; j++)
    for (let i = 0; i < m; i++) {
      const a = j * (m + 1) + i,
        b = a + 1,
        c = b + m + 1,
        d = a + m + 1;
      const go = (from: number, to: number) => next.set(from, to);
      const [A, B, C, D] = [at[a] < 0, at[b] < 0, at[c] < 0, at[d] < 0];
      // round the square from corner to corner: in at a side where the inside begins, and out where it ends, with the inside on the left
      const sides: [boolean, boolean, () => number][] = [
        [A, B, () => cross(a, b)],
        [B, C, () => cross(b, c)],
        [C, D, () => cross(d, c)],
        [D, A, () => cross(a, d)],
      ];
      const ins = sides.filter(([p, q]) => !p && q).map(([, , f]) => f()),
        outs = sides.filter(([p, q]) => p && !q).map(([, , f]) => f());
      // the line goes from where the inside ends, round the square, back to where it began
      if (ins.length === 1) go(outs[0], ins[0]);
      else if (ins.length === 2) {
        go(outs[0], ins[A ? 1 : 0]);
        go(outs[1], ins[A ? 0 : 1]);
      }
    }
  let longest: Point[] = [];
  const still = new Set(next.keys());
  for (const from of next.keys()) {
    const line: Point[] = [];
    for (let k = from; still.delete(k); k = next.get(k)!) {
      const at = where.get(k)!,
        was = line.at(-1);
      // where it goes through a corner of the mesh it is met on both sides that come to it, and is one point
      if (!was || Math.hypot(at[0] - was[0], at[1] - was[1]) > 1e-6) line.push(at);
    }
    if (line.length > longest.length) longest = line;
  }
  return longest;
}

/** How far a point is outside such a line; less than nought inside. */
export function beyond(line: readonly Point[], x: number, y: number): number {
  let least = Infinity,
    inside = false;
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
    const [ax, ay] = line[j],
      [bx, by] = line[i],
      dx = bx - ax,
      dy = by - ay,
      t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))),
      u = x - ax - t * dx,
      v = y - ay - t * dy;
    least = Math.min(least, u * u + v * v);
    if (by > y !== ay > y && x < ((ax - bx) * (y - by)) / (ay - by) + bx) inside = !inside;
  }
  return Math.sqrt(least) * (inside ? -1 : 1);
}
