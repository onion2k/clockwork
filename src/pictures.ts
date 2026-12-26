/**
 * The pictures that a draughtsman draws, each in one line that comes back to
 * where it began. A picture is kept as a few places that the line goes through.
 *
 * How fast the chalk goes along it is a part of it too, though nothing of that
 * is seen in the picture. It goes slower where the line bends, for a cam to be
 * no sharper than it need be. And it goes by turns faster and slower along the
 * whole of it: a last wheel that goes backwards then draws nothing like it,
 * where one that is the same above and below its middle would have come out
 * nearly right.
 */
import type { PictureKind, Point } from './level';

const TURN = Math.PI * 2;

interface Drawn {
  /** The places it goes through, where one is as far as it goes to either side; and how far round it lies from how it is given, in radians. */
  readonly at: readonly Point[];
  readonly lies?: number;
  readonly size?: number;
  /** How much faster and slower it goes by turns, as a share of how fast; and where along it that begins, from 0 to 1. */
  readonly pace: number;
  readonly from: number;
}

const DRAWN: Readonly<Record<PictureKind, Drawn>> = {
  // the hull, and up the one side of the mast and down the other, with a sail to each
  boat: {
    at: [
      ...([
        [-1, -0.42],
        [-0.8, -0.72],
        [-0.5, -0.84],
        [0, -0.86],
        [0.5, -0.84],
        [0.8, -0.72],
        [1, -0.42],
      ] as const),
      ...([
        [0.55, -0.44],
        [0.1, -0.45],
        [0.05, -0.3],
        [0.05, 0.2],
        [0.06, 0.86],
        [0.3, 0.6],
        [0.62, 0.12],
      ] as const),
      ...([
        [0.8, -0.26],
        [0.45, -0.29],
        [0.05, -0.27],
        [-0.04, -0.22],
        [-0.05, 0.2],
        [-0.06, 0.62],
      ] as const),
      ...([
        [-0.3, 0.36],
        [-0.55, 0.02],
        [-0.68, -0.26],
        [-0.4, -0.28],
        [-0.1, -0.29],
        [-0.05, -0.4],
      ] as const),
      ...([
        [-0.12, -0.45],
        [-0.55, -0.44],
      ] as const),
    ],
    pace: 0.35,
    from: 0.5,
  },
  // sitting, with its back to whoever looks, and its tail round it
  cat: {
    at: [
      ...([
        [-0.5, -0.9],
        [-0.72, -0.72],
        [-0.7, -0.4],
        [-0.52, -0.1],
        [-0.4, 0.14],
        [-0.5, 0.34],
        [-0.56, 0.58],
      ] as const),
      ...([
        [-0.52, 0.94],
        [-0.34, 0.76],
        [-0.1, 0.76],
        [0.08, 0.94],
        [0.12, 0.58],
        [0.06, 0.34],
        [-0.02, 0.16],
      ] as const),
      ...([
        [0.16, -0.06],
        [0.36, -0.36],
        [0.42, -0.7],
        [0.6, -0.74],
        [0.72, -0.5],
        [0.62, -0.2],
        [0.56, 0.08],
      ] as const),
      ...([
        [0.72, 0.24],
        [0.8, 0.02],
        [0.86, -0.3],
        [0.88, -0.62],
        [0.7, -0.88],
        [0.3, -0.92],
        [-0.1, -0.92],
      ] as const),
    ],
    pace: 0.35,
    from: 0.25,
  },
  // leaping, or it would be the same over its middle as under it; its line crosses itself where its tail begins
  fish: {
    at: [
      // its mouth, open a little, and over its back
      ...([
        [-0.84, 0.02],
        [-1, 0.12],
        [-0.8, 0.4],
        [-0.46, 0.58],
        [-0.08, 0.6],
        [0.26, 0.42],
        [0.5, 0.14],
      ] as const),
      ...([
        [0.7, -0.16],
        [0.94, -0.42],
        [1.04, -0.42],
        [0.96, -0.16],
        [0.92, 0.04],
        [0.98, 0.26],
        [1.06, 0.52],
      ] as const),
      ...([
        [0.95, 0.5],
        [0.7, 0.24],
        [0.5, -0.06],
        [0.26, -0.32],
        [-0.08, -0.5],
        [-0.46, -0.48],
        [-0.78, -0.3],
        [-0.94, -0.08],
      ] as const),
    ],
    lies: -0.55,
    size: 0.87,
    pace: 0.35,
    from: 0.5,
  },
  key: {
    at: [
      ...([
        [-1, 0],
        [-0.92, 0.26],
        [-0.7, 0.38],
        [-0.46, 0.28],
        [-0.36, 0.09],
        [-0.1, 0.07],
        [0.4, 0.07],
      ] as const),
      ...([
        [0.86, 0.07],
        [1, 0],
        [0.92, -0.08],
        [0.84, -0.12],
        [0.83, -0.38],
        [0.7, -0.4],
        [0.67, -0.14],
      ] as const),
      ...([
        [0.58, -0.12],
        [0.55, -0.28],
        [0.42, -0.3],
        [0.39, -0.1],
        [0.1, -0.07],
        [-0.36, -0.09],
      ] as const),
      ...([
        [-0.46, -0.28],
        [-0.7, -0.38],
        [-0.92, -0.26],
      ] as const),
    ],
    lies: 0.72,
    size: 1.06,
    pace: 0.35,
    from: 0.5,
  },
  // its shell goes in to the middle and comes back out beside itself
  snail: {
    at: [
      ...([
        [-0.95, -0.62],
        [-0.4, -0.66],
        [0.2, -0.66],
        [0.62, -0.6],
        [0.78, -0.3],
        [0.84, 0.1],
        [0.8, 0.42],
      ] as const),
      ...([
        [0.93, 0.72],
        [0.8, 0.5],
        [0.72, 0.78],
        [0.68, 0.45],
        [0.56, 0.2],
        [0.52, -0.1],
        [0.44, 0.24],
      ] as const),
      ...([
        [0.18, 0.54],
        [-0.2, 0.58],
        [-0.52, 0.32],
        [-0.58, -0.06],
        [-0.36, -0.36],
        [-0.04, -0.38],
        [0.18, -0.14],
      ] as const),
      ...([
        [0.12, 0.16],
        [-0.14, 0.24],
        [-0.3, 0.06],
        [-0.16, -0.12],
        [-0.28, 0.02],
        [-0.16, 0.2],
        [0.08, 0.13],
      ] as const),
      ...([
        [0.14, -0.13],
        [-0.06, -0.33],
        [-0.33, -0.32],
        [-0.5, -0.06],
        [-0.56, -0.36],
      ] as const),
    ],
    lies: 0.3,
    pace: 0.5,
    from: 0.25,
  },
  // from its beak over its back, and down each leg and up again
  bird: {
    at: [
      ...([
        [-0.98, 0.32],
        [-0.72, 0.4],
        [-0.6, 0.62],
        [-0.36, 0.68],
        [-0.14, 0.54],
        [-0.02, 0.3],
        [0.3, 0.12],
      ] as const),
      ...([
        [0.62, 0.1],
        [0.98, 0.26],
        [0.92, 0.02],
        [0.6, -0.16],
        [0.34, -0.4],
        [0.06, -0.52],
      ] as const),
      ...([
        [0.05, -0.8],
        [0.24, -0.84],
        [0.2, -0.92],
        [-0.02, -0.88],
        [-0.02, -0.54],
        [-0.16, -0.52],
        [-0.19, -0.8],
        [-0.38, -0.82],
      ] as const),
      ...([
        [-0.38, -0.9],
        [-0.25, -0.89],
        [-0.24, -0.5],
        [-0.5, -0.34],
        [-0.66, -0.04],
        [-0.68, 0.24],
      ] as const),
    ],
    pace: 0.5,
    from: 0,
  },
};

/** How far to either side a picture goes, in the rig's measure. */
const SIZE = 18;
/** How many points a line is made of, how many of them are gone over from one place to the next, and how many waves it may have to a turn: any more, and a cam has corners. */
const FINE = 1024,
  BETWEEN = 40,
  WAVES = 26;
/** How much slower it goes for a radian of bend, how much of the line that is taken over, and how often in a turn its pace goes up and down. */
const SLOWER = 1.4,
  OVER = 8,
  PACES = 2;

/** The line goes through every place it is given with no corner at any, and with no loop where two are near. */
function through(places: readonly Point[]): Point[] {
  const n = places.length,
    apart = (a: Point, b: Point) => Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1]));
  return places.flatMap((b, i) => {
    const [a, c, d] = [places[(i + n - 1) % n], places[(i + 1) % n], places[(i + 2) % n]],
      t1 = apart(a, b),
      t2 = t1 + apart(b, c),
      t3 = t2 + apart(c, d);
    return Array.from({ length: BETWEEN }, (_, j): Point => {
      const t = t1 + ((t2 - t1) * j) / BETWEEN,
        mix = (p: Point, q: Point, from: number, to: number): Point => [
          (p[0] * (to - t) + q[0] * (t - from)) / (to - from),
          (p[1] * (to - t) + q[1] * (t - from)) / (to - from),
        ],
        [ab, bc, cd] = [mix(a, b, 0, t1), mix(b, c, t1, t2), mix(c, d, t2, t3)];
      return mix(mix(ab, bc, 0, t2), mix(bc, cd, t1, t3), t1, t2);
    });
  });
}

/** Where the chalk is on its line, across and up, so many turns after it began. */
export type Line = readonly [across: (turns: number) => number, up: (turns: number) => number];

/** What is to be drawn, in the rig's measure and from the middle of the slate. */
export function lineOf(picture: PictureKind): Line {
  const { at, lies = 0, size = 1, pace, from } = DRAWN[picture],
    [c, s] = [Math.cos(lies) * size * SIZE, Math.sin(lies) * size * SIZE],
    line = through(at.map(([x, y]): Point => [x * c - y * s, x * s + y * c])),
    n = line.length,
    ways = line.map(([x, y], i) => Math.atan2(line[(i + 1) % n][1] - y, line[(i + 1) % n][0] - x)),
    bends = ways.map((a, i) => {
      const by = a - ways[(i + n - 1) % n];
      return Math.abs(Math.atan2(Math.sin(by), Math.cos(by)));
    });
  // how long the chalk has been on its way when it comes to each point, where all of it is one
  const when = [0];
  for (let i = 0; i < n; i++) {
    let bend = 0;
    for (let k = -OVER; k <= OVER; k++) bend += bends[(i + k + n) % n];
    const [ax, ay] = line[i],
      [bx, by] = line[(i + 1) % n];
    when.push(when[i] + Math.hypot(bx - ax, by - ay) * (1 + SLOWER * bend));
  }
  const evenly: Point[] = [];
  for (let k = 0, i = 1; k < FINE; k++) {
    const t = (k / FINE) * when[n];
    while (when[i] < t) i++;
    const f = (t - when[i - 1]) / (when[i] - when[i - 1]),
      [ax, ay] = line[i - 1],
      [bx, by] = line[i % n];
    evenly.push([ax + (bx - ax) * f, ay + (by - ay) * f]);
  }
  const paced = (t: number) => t + (pace * Math.sin(TURN * (PACES * t + from))) / (TURN * PACES);
  return [0, 1].map((axis) => {
    const made = smooth(evenly.map((p) => p[axis])),
      table = Float64Array.from({ length: FINE + 1 }, (_, k) => made(paced(k / FINE)));
    // it is asked for many times in every frame
    return (turns: number) => {
      const u = (turns - Math.floor(turns)) * FINE,
        k = Math.floor(u);
      return table[k] + ((table[k + 1] ?? table[k]) - table[k]) * (u - k);
    };
  }) as unknown as Line;
}

/** The same with no more waves in it than there may be, the shortest of them the least of it. */
function smooth(of: readonly number[]): (t: number) => number {
  const waves = Array.from({ length: WAVES + 1 }, (_, h) => {
    const a = (Math.PI * h) / (WAVES + 1),
      much = h ? (2 * Math.sin(a)) / a : 1;
    let [c, s] = [0, 0];
    of.forEach((v, k) => {
      const b = (TURN * h * k) / of.length;
      c += v * Math.cos(b);
      s += v * Math.sin(b);
    });
    return [(c * much) / of.length, (s * much) / of.length] as const;
  });
  return (t) => waves.reduce((sum, [c, s], h) => sum + c * Math.cos(TURN * h * t) + s * Math.sin(TURN * h * t), 0);
}
