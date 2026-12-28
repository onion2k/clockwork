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
  /**
   * The places it goes through, across and up, one after another in hundredths of as far as it goes to either side; and how
   * far round it lies from how it is given, in radians.
   */
  readonly at: readonly number[];
  readonly lies?: number;
  readonly size?: number;
  /** How much faster and slower it goes by turns, as a share of how fast; and where along it that begins, from 0 to 1. */
  readonly pace?: number;
  readonly from?: number;
}

const DRAWN: Readonly<Record<PictureKind, Drawn>> = {
  // the hull, and up the one side of the mast and down the other, with a sail to each
  boat: {
    at: [
      -100, -42, -80, -72, -50, -84, 0, -86, 50, -84, 80, -72, 100, -42, 55, -44, 10, -45, 5, -30, 5, 20, 6, 86, 30, 60,
      62, 12, 80, -26, 45, -29, 5, -27, -4, -22, -5, 20, -6, 62, -30, 36, -55, 2, -68, -26, -40, -28, -10, -29, -5, -40,
      -12, -45, -55, -44,
    ],
    from: 0.5,
  },
  // sitting, with its back to whoever looks, and its tail round it
  cat: {
    at: [
      -50, -90, -72, -72, -70, -40, -52, -10, -40, 14, -50, 34, -56, 58, -52, 94, -34, 76, -10, 76, 8, 94, 12, 58, 6,
      34, -2, 16, 16, -6, 36, -36, 42, -70, 60, -74, 72, -50, 62, -20, 56, 8, 72, 24, 80, 2, 86, -30, 88, -62, 70, -88,
      30, -92, -10, -92,
    ],
  },
  // leaping, or it would be the same over its middle as under it; its line crosses itself where its tail begins
  fish: {
    at: [
      -84, 2, -100, 12, -80, 40, -46, 58, -8, 60, 26, 42, 50, 14, 70, -16, 94, -42, 104, -42, 96, -16, 92, 4, 98, 26,
      106, 52, 95, 50, 70, 24, 50, -6, 26, -32, -8, -50, -46, -48, -78, -30, -94, -8,
    ],
    lies: -0.55,
    size: 0.87,
    from: 0.5,
  },
  key: {
    at: [
      -100, 0, -92, 26, -70, 38, -46, 28, -36, 9, -10, 7, 40, 7, 86, 7, 100, 0, 92, -8, 84, -12, 83, -38, 70, -40, 67,
      -14, 58, -12, 55, -28, 42, -30, 39, -10, 10, -7, -36, -9, -46, -28, -70, -38, -92, -26,
    ],
    lies: 0.72,
    size: 1.06,
    from: 0.5,
  },
  // its shell goes in to the middle and comes back out beside itself
  snail: {
    at: [
      -95, -62, -40, -66, 20, -66, 62, -60, 78, -30, 84, 10, 80, 42, 93, 72, 80, 50, 72, 78, 68, 45, 56, 20, 52, -10,
      44, 24, 18, 54, -20, 58, -52, 32, -58, -6, -36, -36, -4, -38, 18, -14, 12, 16, -14, 24, -30, 6, -16, -12, -28, 2,
      -16, 20, 8, 13, 14, -13, -6, -33, -33, -32, -50, -6, -56, -36,
    ],
    lies: 0.3,
    pace: 0.5,
  },
  // from its beak over its back, and down each leg and up again
  bird: {
    at: [
      -98, 32, -72, 40, -60, 62, -36, 68, -14, 54, -2, 30, 30, 12, 62, 10, 98, 26, 92, 2, 60, -16, 34, -40, 6, -52, 5,
      -80, 24, -84, 20, -92, -2, -88, -2, -54, -16, -52, -19, -80, -38, -82, -38, -90, -25, -89, -24, -50, -50, -34,
      -66, -4, -68, 24,
    ],
    pace: 0.5,
    from: 0,
  },
  duck: {
    at: [
      -100, 42, -78, 52, -70, 74, -46, 86, -22, 72, -20, 42, -28, 18, -6, 6, 30, 12, 66, 30, 100, 50, 94, 10, 74, -30,
      30, -52, -20, -54, -58, -36, -70, -2, -56, 22, -62, 34, -80, 34,
    ],
  },
  // with its spout, up the one side of it and down the other
  whale: {
    at: [
      -100, -6, -90, 24, -62, 46, -52, 48, -54, 78, -80, 96, -50, 88, -24, 98, -44, 76, -42, 48, -6, 42, 30, 20, 58, 2,
      74, 16, 58, 52, 80, 44, 104, 60, 96, 24, 86, 0, 60, -32, 20, -52, -30, -58, -78, -42,
    ],
  },
  rabbit: {
    at: [
      -72, 24, -60, 46, -44, 54, -46, 80, -34, 100, -24, 78, -26, 56, -12, 84, 6, 96, 4, 70, -10, 44, 12, 24, 44, 10,
      68, -20, 70, -50, 90, -50, 92, -74, 70, -76, 50, -90, 0, -92, -52, -92, -50, -78, -26, -72, -40, -40, -46, -10,
      -62, 8,
    ],
  },
  elephant: {
    at: [
      -94, -66, -100, -20, -92, 24, -72, 52, -42, 62, -8, 50, 30, 52, 70, 40, 88, 10, 98, -30, 86, -8, 84, -50, 82, -86,
      56, -86, 54, -44, 20, -36, -10, -42, -12, -86, -40, -86, -42, -30, -56, -14, -70, -6, -80, -30, -80, -64,
    ],
  },
  house: {
    at: [
      -70, -80, -70, -30, -70, 10, -96, 6, -50, 46, -2, 86, 28, 62, 32, 88, 54, 86, 55, 42, 96, 6, 70, 10, 70, -30, 70,
      -80, 46, -80, 22, -78, 22, -30, 0, -18, -22, -30, -22, -78, -46, -80,
    ],
    pace: 0.45,
    from: 0,
  },
  // aslant, as whatever is the same to either side of its middle has to be: a line that goes the other way about is itself again
  umbrella: {
    at: [
      -98, 2, -80, 50, -40, 84, 0, 94, 40, 84, 80, 50, 98, 2, 66, 18, 34, 4, 6, 18, 5, -30, 5, -70, -10, -90, -32, -82,
      -36, -62, -26, -60, -22, -76, -10, -78, -4, -66, -5, -30, -6, 18, -34, 4, -66, 18,
    ],
    lies: 0.3,
  },
  // round the outside of its handle and back by the inside
  teapot: {
    at: [
      -102, 38, -82, 32, -62, -8, -60, 20, -40, 42, -14, 50, -12, 66, 6, 76, 20, 64, 20, 50, 44, 42, 60, 26, 88, 34,
      104, 10, 92, -22, 62, -38, 80, -20, 88, 6, 78, 20, 62, 12, 62, -14, 54, -44, 30, -66, -30, -66, -58, -44, -80,
      -10, -94, 20,
    ],
  },
  // its leaf goes out from the stalk and back to it
  apple: {
    at: [
      -4, 50, -34, 66, -70, 50, -82, 10, -66, -40, -34, -76, -6, -70, 24, -78, 60, -44, 78, 6, 68, 46, 36, 64, 8, 52,
      10, 72, 30, 96, 64, 96, 44, 76, 8, 68,
    ],
    from: 0.5,
  },
  // with a face
  moon: {
    at: [
      34, 98, -30, 88, -80, 36, -88, -24, -52, -78, 10, -98, 62, -78, 16, -66, -4, -42, 6, -30, -10, -18, 14, 0, -10,
      20, -8, 50, 6, 76,
    ],
  },
  // down the shank, round by both flukes and up again
  anchor: {
    at: [
      -5, 60, -20, 78, 0, 98, 20, 78, 5, 60, 5, 44, 36, 44, 36, 32, 6, 32, 6, -20, 6, -60, 42, -46, 66, -16, 54, -14,
      86, 14, 98, -26, 84, -22, 50, -72, 0, -94, -50, -72, -84, -22, -98, -26, -86, 14, -54, -14, -66, -16, -42, -46,
      -6, -60, -6, -20, -6, 32, -36, 32, -36, 44, -5, 44,
    ],
    lies: 0.4,
  },
  tulip: {
    at: [
      -34, 92, -44, 54, -32, 18, -4, 4, -4, -30, -5, -54, -26, -34, -50, -8, -52, -36, -32, -64, -5, -76, -6, -98, 6,
      -98, 5, -82, 30, -68, 58, -34, 62, 10, 30, -20, 5, -50, 4, 4, 32, 18, 44, 54, 34, 92, 16, 62, 0, 94, -16, 62,
    ],
    lies: -0.12,
    pace: 0.45,
    from: 0.5,
  },
  giraffe: {
    at: [
      -88, 72, -70, 90, -52, 94, -46, 108, -38, 90, -30, 60, -10, 20, 30, 8, 70, 6, 86, -10, 94, -54, 82, -30, 78, -92,
      60, -92, 58, -36, 10, -36, 4, -92, -14, -92, -16, -30, -30, 0, -48, 46, -60, 68, -80, 60,
    ],
  },
  // its ear is a loop
  dog: {
    at: [
      -102, 18, -84, 34, -66, 50, -50, 46, -34, 34, -32, 6, -46, 10, -48, 32, -24, 20, 30, 20, 68, 20, 86, 40, 100, 68,
      96, 30, 82, -4, 80, -52, 60, -52, 56, -22, 0, -24, -30, -26, -34, -52, -54, -52, -56, -12, -66, 8, -94, 6,
    ],
    from: 0.5,
  },
  knight: {
    at: [
      -50, -92, 0, -92, 60, -92, 62, -74, 48, -60, 60, -10, 50, 40, 24, 74, 10, 100, -2, 80, -30, 62, -56, 30, -88, 4,
      -80, -18, -60, -16, -30, 6, -12, 0, -20, -30, -42, -60, -54, -74,
    ],
    from: 0.5,
  },
  candle: {
    at: [
      0, 102, -14, 74, -2, 56, -2, 46, -16, 44, -16, 0, -16, -40, -32, -46, -80, -42, -62, -74, 0, -80, 56, -74, 74,
      -50, 100, -46, 104, -20, 82, -12, 66, -30, 70, -44, 32, -46, 16, -40, 16, 0, 16, 44, 2, 46, 2, 56, 14, 74,
    ],
  },
  cactus: {
    at: [
      0, 96, -18, 80, -18, 20, -40, 20, -42, 50, -56, 58, -66, 46, -64, 8, -40, -4, -18, -6, -18, -36, -42, -38, -32,
      -92, 32, -92, 42, -38, 18, -36, 18, -24, 44, -20, 62, 0, 62, 30, 50, 36, 40, 26, 38, 4, 18, 0, 18, 80,
    ],
  },
  penguin: {
    at: [
      -54, 70, -26, 80, -10, 96, 16, 94, 30, 70, 36, 30, 54, -16, 68, -52, 42, -28, 40, -70, 58, -92, 20, -88, -30, -92,
      -56, -92, -32, -78, -38, -30, -32, 20, -14, 50, -22, 64,
    ],
    lies: 0.12,
    from: 0.5,
  },
  turtle: {
    at: [
      -100, 0, -92, 20, -70, 22, -56, 4, -40, 34, 0, 54, 40, 40, 66, 6, 98, -6, 70, -16, 66, -46, 42, -48, 36, -20, 0,
      -24, -20, -20, -26, -48, -50, -48, -54, -14, -76, -6,
    ],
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
  const { at, lies = 0, size = 1, pace = 0.35, from = 0.25 } = DRAWN[picture],
    [c, s] = [Math.cos(lies) * size * SIZE, Math.sin(lies) * size * SIZE],
    places = Array.from({ length: at.length / 2 }, (_, i): Point => [at[2 * i] / 100, at[2 * i + 1] / 100]),
    line = through(places.map(([x, y]): Point => [x * c - y * s, x * s + y * c])),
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
