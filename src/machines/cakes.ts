/**
 * The cakes. The spring's red drums run a band of slats, which takes bare
 * cakes out of the oven, through a curtain of icing that runs down off a
 * copper pan, under the last wheel's cups, and in at the side of the shop.
 * The last wheel turns a great wheel with a cup at the end of every arm.
 * Each hangs from a pin, so that it is always upright; it has a cherry
 * dropped into it as it goes down past the hopper; and it is opened by a
 * shoe that hangs from the axle, which presses the knob on its head as it
 * comes to its lowest. There the cherry is let go.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, SURFACE_VERTEX, type Mesh } from 'artshape-render/mesh/types';
import {
  ball,
  blocked,
  dabbed,
  DYE,
  dyed,
  faded,
  lathed,
  limb,
  MATT,
  metalled,
  POURED,
  sheet,
  shifted,
  sized,
  tipped,
  VARNISH,
  type Dye,
  type Gloss,
} from '../carve';
import { layLinks, LINK } from '../chain';
import { each, mirrored, PAINT, through } from '../craft';
import { finished, type Finish } from '../finishes';
import type { CakesPlan } from '../level';
import { TEETH } from '../phase';
import type { Colour, Pool } from '../pool';
import { CAKE, type CakeBelt } from '../rig';
import type { CakesSeat } from '../seat';
import { cut } from '../sheet';
import type { Make, Put, Write } from './boards';

const TAU = Math.PI * 2;
const FIRE: Colour = [1, 0.3, 0.05],
  LAMPLIT: Colour = [1, 0.55, 0.16];
const { wide: W, tall: T, cherry: BERRY } = CAKE;

// ---- where things are, by the rig's own measure: x from under the wheel's axle the way the cakes go, y from the top of the band ----

/** The middle of the band, front to back, and of all that is over it; and the front of its slats. */
const LINE = 5.4,
  FRONT = 9.4;
/** How far under its pin the cherry in a cup is, and how far out the cup is round. */
const HANG = 2.3,
  CUP = 1.72;
/**
 * Where the icing runs down, and how high up it is there that it is cut off, so that none goes on the belt between one cake
 * and the next; how much of it hangs then, as a share of the way down; and how far out it goes over a cake.
 */
const POUR = -8.5,
  LIP = 7.2,
  HANGS = 0.16,
  FOLDS = 4,
  ICED = 4.3;
/** Brick, stone and canvas, which have no shine. */
const MATTER: Gloss = { rough: 1.1 };
/** How far under the top of the slats the pins of their chain are; and how thick a roller is. */
const SLAT = 1.5,
  ROLL = 0.95;
/** How high the middle of a cherry is that lies on a cake: a little way down in the icing. */
const LIES = T + BERRY * 0.8;
/** Where the next cherry lies in the mouth of the hopper, just clear of the cups as they go down by it. */
const MOUTH = [-12.1, 17.5] as const;
/** How long a cherry takes to fall into a cup, and the next to roll down after it; and to settle on a cake once it is let go. */
const FALLS = 0.17,
  ROLLS = 0.5,
  SETTLES = 0.12;

// ---- the ways they are made ----

/** Turned on a lathe, by how far out and how far along by turns. */
const spun = (axis: 0 | 1 | 2, around: number, line: readonly number[]): Mesh =>
  lathed(
    Array.from({ length: line.length / 2 }, (_, i): Vec2 => [line[2 * i], line[2 * i + 1]]),
    axis,
    around,
  );
/** Bent through these places, x, y and z by turns. */
const bent = (thick: number | readonly number[], around: number, line: readonly number[]): Mesh =>
  limb(
    Array.from({ length: line.length / 3 }, (_, i): Vec3 => [line[3 * i], line[3 * i + 1], line[3 * i + 2]]),
    thick,
    around,
  );
/** A plank, a brick or a pane about `x` and `y`, standing on `z`: four square corners and a slope round the front of it. */
const plank = (x: number, y: number, w: number, h: number, z: number, tall: number): Mesh => {
  const [l, t] = [w / 2, h / 2];
  return shifted(
    cut(
      [
        [l, t],
        [-l, t],
        [-l, -t],
        [l, -t],
      ],
      z,
      tall,
      Math.min(0.16, tall / 3, h / 5),
    ),
    x,
    y,
  );
};
/**
 * What of a thing faces away from the eye left out, however it is rolled: it is only ever looked at from the front. That is
 * near half of all there is. Of what is let into a wall there is only its face to be seen, which is `least` of 0.5.
 */
function trimmed(mesh: Mesh, least = -0.36): Mesh {
  const { indices: from, normals: n } = mesh,
    kept: number[] = [];
  for (let i = 0; i < from.length; i += 3)
    if (Math.max(n[from[i] * 3 + 2], n[from[i + 1] * 3 + 2], n[from[i + 2] * 3 + 2]) > least)
      kept.push(from[i], from[i + 1], from[i + 2]);
  mesh.indices = Uint32Array.from(kept);
  return mesh;
}

/** A thin round thing bent from one place to another through a third, that takes far less making than a limb: its ends are open. */
const wire = (r: number, [a, b, c]: readonly [Vec3, Vec3, Vec3]): Mesh => {
  const at = (i: 0 | 1 | 2, t: number) => (1 - t) ** 2 * a[i] + 2 * t * (1 - t) * b[i] + t * t * c[i],
    to = (i: 0 | 1 | 2, t: number) => (1 - t) * (b[i] - a[i]) + t * (c[i] - b[i]);
  return sheet(5, 5, (u, t) => {
    const [x, y] = [to(0, t), to(1, t)],
      long = Math.hypot(x, y) || 1,
      [side, out] = [r * Math.cos(u * TAU), r * Math.sin(u * TAU)];
    return [at(0, t) + (side * y) / long, at(1, t) - (side * x) / long, at(2, t) + out];
  });
};

// ---- the cake, and its cherry ----

/** What is baked has a crumb to it, and no shine. */
const BAKED: Finish = {
  ...MATT,
  roughness: 0.72,
  surface: { relief: 3, scale: 1 / 9, slope: 0.55, cavity: 0.5, space: 'local' },
};
const SPONGE: Dye = [0.8, 0.45, 0.14],
  CRUST: Dye = [0.42, 0.17, 0.045],
  CREAM: Dye = [0.95, 0.87, 0.7],
  JAM: Dye = [0.4, 0.02, 0.06],
  PINK: Dye = [0.95, 0.27, 0.4],
  WET: Gloss = { rough: 0.6 };
/** Round as a cake is, which is not as deep as it is wide. */
const deep = (mesh: Mesh): Mesh => sized(mesh, 1, 1, 0.64);
/** One round of a cake, that swells a little at the side. */
const layer = (r: number, y: number, tall: number, swell = 0.12): Mesh =>
  shifted(
    spun(
      1,
      24,
      tall > 1
        ? [r - 0.3, 0, r, 0.2 * tall, r + swell, 0.5 * tall, r, 0.8 * tall, r - 0.3, tall]
        : [r - 0.2, 0, r + swell, tall / 2, r - 0.2, tall],
    ),
    0,
    y,
  );
/** Baked, and so not all of one colour: some of it is a little darker and some a little lighter, all over. */
function crumb(mesh: Mesh): Mesh {
  const s = mesh.surface!;
  for (let v = 0; v < s.length / SURFACE_VERTEX; v++)
    for (let i = 0; i < 3; i++) s[v * SURFACE_VERTEX + i] *= 0.84 + 0.045 * ((v * 5 + ((v * v) % 11)) % 8);
  return mesh;
}
/** A cake as it comes out of the oven: two rounds of sponge with jam and cream between, on a board. */
const cake = (): Mesh =>
  deep(
    mergeMeshes([
      dyed(layer(4.45, 0, 0.4, 0.05), CREAM, { rough: 1.3 }),
      crumb(faded(dyed(layer(3.9, 0.35, 1.5), SPONGE, { rough: 2 }), 1, 0.3, 1, CRUST, SPONGE)),
      dyed(layer(3.95, 1.75, 0.4, 0.1), JAM, WET),
      dyed(layer(3.98, 2.05, 0.55, 0.2), CREAM, { rough: 1.1 }),
      crumb(faded(dyed(layer(3.9, 2.5, 1.5), SPONGE, { rough: 2 }), 1, 3, 3.7, SPONGE, CRUST)),
      dyed(shifted(spun(1, 24, [3.7, 0, 2.6, 0.3]), 0, 3.9), CRUST, { rough: 1.6 }),
    ]),
  );
/** How far down it the icing has run, so far round it: in rounds, no two as long. */
function ran(u: number): number {
  const drips = 13,
    t = (((u % 1) + 1) % 1) * drips,
    i = Math.floor(t),
    long = [0.9, 0.35, 1.25, 0.6, 1.05, 0.3, 0.8, 1.35, 0.45, 1, 0.55, 1.2, 0.4][i];
  return 0.75 + long * Math.sin((t - i) * Math.PI) ** 0.8;
}
/** The icing over it: a soft peak in the middle for the cherry to lie in, and down over the edge. */
const icing = (): Mesh =>
  deep(
    dabbed(
      dyed(
        // the front of it, and a little round the sides
        sheet(39, 9, (u, v) => {
          const a = (0.56 * u - 0.03) * TAU,
            at = (r: number, y: number): Vec3 => [r * Math.cos(a), y, r * Math.sin(a)];
          // from its middle out over the peak and the top, round the edge, and down
          if (v < 0.42) {
            const r = (v / 0.42) * 2.8,
              whorl = 0.12 * Math.sin(5 * a + r * 3.5) * Math.min(1, r);
            return at(r, 4.32 + 0.85 * Math.exp(-((r / 1.8) ** 4)) - 0.15 * Math.exp(-r * r * 2) + whorl);
          }
          if (v < 0.75) {
            const b = (((v - 0.42) / 0.33) * Math.PI) / 2;
            return at(2.8 + (ICED - 2.8) * Math.sin(b), 3.62 + 0.7 * Math.cos(b));
          }
          const t = (v - 0.75) / 0.25,
            down = ran(0.6 * u);
          return at(ICED + 0.16 * Math.sin(t * Math.PI) * (down - 0.5) - 0.4 * t ** 6, 3.62 - down * t);
        }),
        PINK,
        WET,
      ),
      [0, 5.4, 0],
      2.7,
      CREAM,
    ),
  );

/** A cherry, with a dimple where its stalk is. */
const cherry = (): Mesh =>
  mergeMeshes([
    dyed(
      sized(spun(1, 12, [0, -1, 0.55, -0.86, 0.92, -0.42, 1, 0.08, 0.86, 0.6, 0.5, 0.9, 0.16, 0.86, 0, 0.72]), BERRY),
      [0.6, 0.01, 0.02],
      { rough: 0.5 },
    ),
    dyed(wire(0.15, [[0, 0.8, 0], [0.1, 1.9, 0], [0.95, 2.4, 0]]), [0.2, 0.24, 0.05]), // prettier-ignore
  ]);

// ---- the great wheel, and the cups on it ----

/** Where the back of it is. All of it is behind the cups but the pins they hang from. */
const WHEEL = 1.7;
/** The wheel, with an arm straight down. */
function greatWheel(n: number, r: number): Mesh {
  /** So far out, so wide, and standing on `z`. */
  const rim = (at: number, wide: number, z: number, tall: number) => {
    const half = wide / 2;
    return shifted(
      spun(2, 48, [
        ...[at + half, 0, at + half + 0.12, tall * 0.35, at + half - 0.12, tall * 0.9, at, tall],
        ...[at + 0.12 - half, tall * 0.9, at - half - 0.12, tall * 0.35, at - half, 0],
      ]),
      0,
      0,
      z,
    );
  };
  const arm = () =>
    mergeMeshes([
      dyed(
        shifted(spun(1, 8, [0.62, 0, 0.74, 1.4, 0.4, 2.1, 0.62, 3.4, 0.5, r - 3, 0.36, r - 2.2]), 0, 1.8, WHEEL + 0.75),
        DYE.blue,
      ),
      dyed(shifted(spun(1, 8, [0.45, 0, 0.8, 0.15, 0.8, 0.4, 0.45, 0.55]), 0, 3.6, WHEEL + 0.75), DYE.gold),
      dyed(shifted(spun(2, 12, [1.25, 0.4, 0.9, 0.9, 0.45, 1, 0.45, 2.2]), 0, r, WHEEL + 0.9), DYE.blue),
    ]);
  return mergeMeshes([
    dyed(rim(r, 1.1, WHEEL, 1.6), DYE.blue),
    dyed(shifted(spun(2, 48, [r - 0.9, 0.2, r - 1.05, 0.8, r - 1.25, 0.2]), 0, 0, WHEEL + 0.4), DYE.gold),
    ...Array.from({ length: n }, (_, i) => tipped(arm(), 2, Math.PI + (i / n) * TAU)),
    dyed(shifted(spun(2, 22, [2.3, 0, 2.5, 0.4, 2.3, 2, 1.5, 2.4, 0, 2.4]), 0, 0, WHEEL - 0.3), DYE.blue),
  ]);
}

/** The gilt of the cups: some of it is paint, or there would be more of the dark in it than of the gold. */
const GILT: Gloss = { metal: 0.55, rough: 0.75 };
/** What a cup hangs by: a cap over its pin, and the knob on that which is pressed to open it. */
const head = (): Mesh =>
  dyed(
    mergeMeshes([
      spun(2, 12, [0.75, 0, 0.75, 0.6, 0.5, 0.9, 0, 0.95]),
      shifted(spun(1, 8, [0.3, 0.5, 0.26, 0.9, 0.56, 1.15, 0.5, 1.45, 0, 1.65]), 0, 0, 0.2),
    ]),
    DYE.gold,
    GILT,
  );
/** The left half of a cup, hung from a pin at nought: half a bowl with a lip to it, and the strap that it swings by. No more of it is made than the front. */
const halfCup = (): Mesh =>
  dyed(
    mergeMeshes([
      shifted(
        sheet(8, 7, (u, v) => {
          const a = (0.86 + 0.64 * u) * Math.PI,
            b = -Math.PI / 2 + Math.min(1, v / 0.8) * (Math.PI / 2 - 0.12),
            lip = Math.max(0, v - 0.8) / 0.2,
            r = CUP * (Math.cos(b) + 0.1 * Math.sin(lip * Math.PI));
          return [r * Math.cos(a), CUP * Math.sin(b) - 0.3 + 0.2 * lip, -r * Math.sin(a)];
        }),
        0,
        -HANG,
      ),
      wire(0.2, [[0, 0.1, 0.9], [-1.95, -0.4, 0.9], [0.1 - CUP, -HANG - 0.2, 0.2]]), // prettier-ignore
    ]),
    DYE.gold,
    GILT,
  );
/** What opens the cups: it hangs from the axle, and its foot lies along the way their knobs go, from the lowest till a cup is clear. */
const shoe = (r: number): Mesh =>
  mergeMeshes([
    bent([0.75, 0.5, 0.6], 7, [0, 0, 5.2, 0.2, -r / 2, 5.4, 0.9, -r, 5.7]),
    bent(
      [0.25, 0.5, 0.56, 0.5, 0.25],
      7,
      Array.from({ length: 5 }, (_, i) => {
        const a = -Math.PI / 2 - 0.34 + i * 0.25,
          // it is turned up at the end that they come to it by
          out = r - (i ? 0 : 0.35);
        return [out * Math.cos(a), out * Math.sin(a), 5.8];
      }).flat(),
    ),
  ]);
/** How far open a cup is, from 0 to 1: it is opened as it comes to its lowest, and the shoe holds it so till it is clear of the cherry. */
function openness({ full, gave, hands }: CakeBelt, i: number, n: number): number {
  if (full[i] || gave[i] === Infinity) return 0;
  const by = (hands - i) / n,
    past = Math.abs(by - Math.round(by)) * n,
    shut = Math.min(1, Math.max(0, (past - 0.42) / 0.3));
  return Math.min(1, gave[i] / 0.07) * (1 - shut * shut * (3 - 2 * shut));
}

// ---- the band ----

/** A link of it, as it lies when it goes to the left over the top: two slats of beech, on the red chain that takes them. */
const link = (): Mesh => {
  const one = LINK / 2;
  return mergeMeshes([
    ...[-one / 2, one / 2].map((x) =>
      dyed(plank(x, -(SLAT + 0.7) / 2, one - 0.26, SLAT - 0.7, LINE - 3.6, FRONT - LINE + 3.6), DYE.pine),
    ),
    dyed(
      cut(
        // round at its ends, and drawn in between them
        Array.from({ length: 12 }, (_, i): Vec2 => {
          const a = ((i + 0.5) / 12) * TAU,
            side = Math.sign(Math.cos(a));
          return i % 6 === 2 || i % 6 === 3
            ? [side * 0.5, 0.46 * Math.sign(Math.sin(a))]
            : [side * (LINK / 2) + 0.72 * Math.cos(a), 0.72 * Math.sin(a)];
        }),
        FRONT - 1.6,
        0.9,
        0.2,
      ),
      DYE.red,
    ),
    metalled(shifted(ball(0.36, 0.36, 0.3, 6), LINK / 2, 0, FRONT - 0.35), DYE.steel),
  ]);
};
/** What it goes round at each end. */
const drum = (r: number): Mesh =>
  mergeMeshes([
    dyed(spun(2, 28, [r, 6, r, 8.2, r - 0.25, 8.5, r - 1, 8.5, r - 1.2, 7.9, 0, 7.9]), DYE.red),
    each(8, (i) => {
      const a = ((i + 0.5) / 8) * TAU;
      return metalled(shifted(ball(0.4, 0.4, 0.4, 6), (r - 1.9) * Math.cos(a), (r - 1.9) * Math.sin(a), 8), DYE.brass);
    }),
  ]);
/** What it goes over between them. */
const roller = (): Mesh =>
  mergeMeshes([
    dyed(spun(2, 12, [ROLL, 7, ROLL, 8.4, ROLL - 0.2, 8.6, 0, 8.6]), [0.2, 0.2, 0.22], { metal: 0.6, rough: 1.1 }),
    dyed(plank(0, 0, 1.4, 0.3, 8.5, 0.25), DYE.soot),
  ]);

// ---- where the cakes come from, and what is put on them ----

const BRICK: readonly Dye[] = [
  [0.3, 0.115, 0.06],
  [0.24, 0.085, 0.045],
  [0.34, 0.15, 0.08],
];
const SOOT: Dye = [0.05, 0.035, 0.03],
  IRON: Dye = [0.04, 0.04, 0.046];
/** The oven's front, of brick, from one side to the other and so high, with an arched way through it that a cake is seen in. */
function oven(left: number, right: number, high: number): Mesh[] {
  const x = (left + 0.9 + right) / 2,
    half = (right - left - 4.6) / 2,
    rise = Math.min(half, 2.6),
    foot = -0.3,
    spring = 6.2 - rise,
    round = (a: number, out: number): Vec2 => [x + (half + out) * Math.cos(a), spring + (rise + out) * Math.sin(a)],
    // what the bricks are laid in: down each side, under the way through, and from the arch out to the corners
    bed = (from: number, to: number, y: number, tall: number) =>
      plank((from + to) / 2, y + tall / 2, to - from, tall, 9.8, 0.6),
    over = sheet(12, 1, (u, v): Vec3 => {
      const a = (1 - u) * Math.PI,
        [ax, ay] = round(a, 0),
        square = (t: number) => Math.min(1, Math.max(-1, 1.5 * t));
      return [
        ax + (x + half * square(Math.cos(a)) - ax) * v,
        ay + (spring + (high - spring) * square(Math.sin(a)) - ay) * v,
        10.4,
      ];
    }),
    stones = 2 * Math.ceil(half + 1.6) + 1,
    bricks: Mesh[] = [];
  const TALL = 1.24,
    LONG = 2.5;
  for (let j = 0; j < 8; j++)
    for (let i = -1; i < (right - left) / LONG; i++) {
      const from = Math.max(left, left + (i + (j % 2) / 2) * LONG),
        to = Math.min(right, left + (i + 1 + (j % 2) / 2) * LONG),
        y = -0.85 + j * TALL;
      // cut off where the arch's own stones are
      const up = (y + TALL / 2 - spring) / (rise + 1.45),
        clear = y < foot || up > 1 ? -1 : (half + 1.45) * Math.sqrt(1 - Math.max(0, up) ** 2),
        ends = clear < 0 ? [[from, to]] : [[from, Math.min(to, x - clear)], [Math.max(from, x + clear), to]]; // prettier-ignore
      for (const [a, b] of ends)
        if (b - a > 0.4)
          bricks.push(
            dyed(plank((a + b) / 2, y, b - a - 0.16, TALL - 0.16, 10.3, 0.5), BRICK[(i * 5 + j * 7 + 9) % 3], MATTER),
          );
    }
  return [
    dyed(
      mergeMeshes([
        bed(left, x - half, -1.5, high + 1.5),
        bed(x + half, right, -1.5, high + 1.5),
        bed(x - half, x + half, -1.5, foot + 1.5),
        over,
      ]),
      SOOT,
      MATTER,
    ),
    ...bricks.map((brick) => trimmed(brick, 0.5)),
    // the stones of the arch, and those it stands on
    ...Array.from({ length: stones }, (_, i) => {
      const [a, b] = [i + 0.04, i + 0.96].map((t) => (t / stones) * Math.PI);
      return dyed(cut([round(a, 0.05), round(b, 0.05), round(b, 1.35), round(a, 1.35)], 9, 1.92), DYE.stone, MATTER);
    }),
    ...[-1, 1].flatMap((side) =>
      [0, 1].map((i) => {
        const tall = (spring - foot) / 2;
        return dyed(
          plank(x + side * (half + 0.7), foot + (i + 0.5) * tall, 1.3, tall - 0.12, 9, 1.92),
          DYE.stone,
          MATTER,
        );
      }),
    ),
  ];
}
/** The fire at the back of it, brightest at its foot. */
const glowing = (w: number, h: number): Mesh => {
  const mesh = finished(plank(0, h / 2, w, h, 0, 0.1), 1, 1, 1),
    s = mesh.surface!;
  for (let v = 0; v < mesh.positions.length / 3; v++)
    for (let i = 0; i < 3; i++) s[v * SURFACE_VERTEX + i] *= 1 - 0.9 * (mesh.positions[v * 3 + 1] / h);
  return mesh;
};
/** A tongue of the fire. */
const flame = (): Mesh => {
  const line: Vec2[] = [
    [1, 0.6],
    [0.9, 1.7],
    [0.35, 2.7],
    [0.3, 4.2],
    [-0.5, 3],
    [-1, 1.8],
    [-0.9, 0.6],
    [0, 0],
  ];
  const mesh = finished(cut(through(line, 3), 0, 0.4), 1, 1, 1);
  // yellow at its foot, and red where it ends
  return faded(mesh, 1, 0.6, 4, [0.5, 0.5, 0.5], [0.42, 0.12, 0.02]);
};

/** The pan of icing. */
const pan = (): Mesh[] => [
  dyed(
    shifted(spun(1, 24, [1.4, 0, 2.1, 0.2, 2.5, 0.9, 2.55, 2, 2.85, 2.15, 2.85, 2.45, 2.6, 2.5]), -14, 9, 5.5),
    DYE.copper,
    GILT,
  ),
  dyed(shifted(ball(2.6, 0.75, 2.6, 20), -14, 11.4, 5.5), PINK, WET),
];
/** The icing, as deep as the cakes are and in one sheet: some of a run of it, by how thick it is and where it goes. */
const iced = (thick: readonly number[], path: readonly number[]): Mesh =>
  dyed(shifted(sized(bent(thick, 7, path), 1, 1, 4.6), 0, 0, 5.3), PINK, WET);
/** What runs out over the lip of the pan, as far as `LIP`; and what comes down from there on to the cakes, from nought. */
const lip = (): Mesh =>
  iced([0.5, 0.72, 0.7, 0.62], [...[-4.6, 11.2, 0, -2.6, 10.6, 0, -0.9, 9, 0], ...[0, LIP - 0.4, 0]]);
const stream = (): Mesh => iced([0.62, 0.5, 0.48, 0.66], [0, 0, 0, 0, -LIP * 0.4, 0, 0, -LIP * 0.8, 0, 0, -LIP, 0]);

/** How far to the left of where it comes down the icing is, so high. */
const leans = (y: number): number => (y > LIP ? 2.6 * ((y - LIP) / 3.4) ** 1.7 : 0);
/** One of the folds that go down it. */
const fold = (): Mesh => dyed(sized(ball(1, 1, 1, 12), 0.62, 2, 2.6), PINK, WET);

/** The hopper: a tub of cherries, with a trough at its foot that one after another rolls down. */
const hopper = (): Mesh[] => [
  dyed(
    shifted(spun(1, 22, [1.5, 0, 2.1, 0.5, 2.7, 2.5, 2.95, 2.65, 2.95, 3.05, 2.7, 3.1]), -14.6, 19.4, 5.4),
    DYE.copper,
    GILT,
  ),
  dyed(
    bent([0.5, 0.5, 0.45, 0.3], 8, [
      ...[-14.9, 18.9, 5.4, -12.7, 16.2, 5.4],
      ...[-11.6, 15.85, 5.4, -10.95, 16.3, 5.4],
    ]),
    DYE.copper,
    GILT,
  ),
];
/** The cherries heaped in it. */
const HEAP: readonly Vec3[] = [
  [-16.2, 22.6, 6.6],
  [-13.3, 22.7, 6.8],
  [-14.8, 22.6, 7.6],
  [-15.3, 24.2, 5.4],
  [-13.6, 24.1, 5],
  [-16.4, 23.4, 4],
  [-12.6, 23.2, 4.4],
];

// ---- where they go ----

const AWNING: Dye = [0.03, 0.13, 0.06],
  CANVAS: Dye = [0.66, 0.56, 0.4],
  JOINERY: Dye = [0.05, 0.13, 0.075];
/** How far along from where its front begins the shop's window is, how wide, and from how high to how high. */
const PANE = { in: 0.9, w: 3.9, foot: 1, top: 5.6 } as const;
/** The shop: open at the side that the cakes come in by, under its awning, and shut in front past that. */
function shop(from: number, front: number, to: number): Mesh[] {
  const wide = 1.7,
    stripes = Math.ceil((to - from + 0.8) / wide),
    { in: off, w, foot, top } = PANE,
    x = front + off + w / 2,
    bar = (at: number, y: number, long: number, tall: number, z = 10, thick = 0.7) =>
      dyed(plank(at, y, long, tall, z, thick), JOINERY);
  return [
    // inside it
    dyed(plank((from + to) / 2, 5, to - from, 12, 1, 0.4), [0.1, 0.045, 0.02], MATTER),
    // its front, round the window
    dyed(plank((front + to) / 2, 3.1, to - front, 9.3, 8.6, 1), [0.34, 0.27, 0.17], MATTER),
    bar(front + 0.35, 3.1, 0.7, 9.3, 9.4),
    bar(x, foot - 0.2, w + 0.8, 0.5, 9.8, 1),
    bar(x, top, w + 0.4, 0.4),
    ...[-0.5, 0, 0.5].map((i) => bar(x + i * w, (foot + top) / 2, i ? 0.4 : 0.26, top - foot)),
    bar(x, (foot + top) / 2 + 0.5, w, 0.26),
    each(stripes, (i) => {
      const x = from - 0.6 + (i + 0.5) * wide,
        [l, dye] = [wide / 2, i % 2 ? CANVAS : AWNING];
      return mergeMeshes([
        // it comes down to the front, and hangs there
        dyed(shifted(tipped(plank(0, 1.6, wide, 3.2, 0, 0.2), 0, -1.01), x, 8, 10.1), dye, MATTER),
        dyed(
          cut(
            [
              [x + l, 6.5],
              [x + l, 8.1],
              [x - l, 8.1],
              [x - l, 6.5],
              [x - 0.65 * l, 6],
              [x, 5.8],
              [x + 0.65 * l, 6],
            ],
            10.1,
            0.3,
            0.1,
          ),
          dye,
          MATTER,
        ),
      ]);
    }),
  ];
}

export function drawCakes(at: CakesSeat, { hands: n, sprocket, scale: k }: CakesPlan, put: Put, pool: Make): Write {
  const { star, way, drive, top } = at,
    // all of these by the rig's own measure
    AXLE = (star[1] - top) / k,
    R = at.reach / k - HANG,
    START = (way * (at.start - star[0])) / k,
    END = (way * (at.end - star[0])) / k,
    LEFT = START - 9.4,
    RIGHT = END + 9.4,
    LONG = RIGHT - LEFT,
    MIDDLE = (LEFT + RIGHT) / 2,
    OVEN = Math.min(START + 3.4, -10.9),
    HIGH = 8.6,
    SHOP = Math.max(END - 4, 9.6),
    // the shop is shut in front from here
    CLOSED = SHOP + 5.4;
  // all of it is made for cakes that go to the right
  const sided = (mesh: Mesh) => trimmed(way > 0 ? mesh : mirrored(mesh)),
    still = (finish: Finish, ...meshes: Mesh[]) => {
      put(sided(mergeMeshes(meshes)), finish, [[star[0], top]]);
    },
    made = (mesh: Mesh, finish: Finish, most: number, tinted = false) => pool(sided(mesh), finish, most, tinted);
  const show = (p: Pool, x: number, y: number, z: number, angle = 0) => {
    p.add(star[0] + way * x * k, top + y * k, z * k, way * angle, k);
  };

  // ---- what stands still ----

  still(
    MATT,
    // boarded behind to a rail, and plastered over that
    each(Math.ceil((LONG + 8) / 4), (i) =>
      faded(
        trimmed(plank(LEFT - 2 + 4 * i, -0.4, 3.98, 24, 0.05, 0.6), 0.5),
        1,
        -8,
        12,
        [0.02, 0.028, 0.025],
        [0.055, 0.085, 0.065],
      ),
    ),
    dyed(plank(MIDDLE, 24.6, LONG + 12, 26, 0.05, 0.3), [0.06, 0.036, 0.03]),
    // rays painted on it from behind the wheel, no brighter than they need be to be seen
    each(9, (i) => {
      const [a, b] = [i - 0.25, i + 0.25].map((t) => (t / 8) * Math.PI),
        ray = (t: number, out: number): Vec2 => [out * Math.cos(t), out * Math.sin(t)];
      return dyed(
        shifted(cut([ray(a, 3), ray(a, 26), ray(b, 26), ray(b, 3)], 0.3, 0.1, 0.05), 0, AXLE),
        [0.115, 0.07, 0.048],
      );
    }),
    ...shop(SHOP, CLOSED, RIGHT),
    ...oven(LEFT, OVEN, HIGH),
  );
  const iron = (mesh: Mesh) => dyed(mesh, IRON),
    /** What the cakes go over to the band from, and off it to. */
    sill = (a: number, b: number) => plank((a + b) / 2, -0.6, b - a, 0.9, LINE - 3.6, FRONT - LINE + 3.6);
  still(
    POURED,
    dyed(plank(MIDDLE, 11.9, LONG + 12, 0.9, 0.05, 1.1), DYE.walnut),
    // what the wheel stands in, and the shoe that hangs from its axle
    ...[-1, 1].map((side) => iron(bent([0.8, 0.65], 7, [0, AXLE, 1, side * 8, -5, 1]))),
    iron(shifted(shoe(R - 1.75), 0, AXLE)),
    // the oven's top, its pipe, and what the pan stands on, which is over the oven where that comes so far
    iron(shifted(blocked(OVEN - LEFT + 0.6, 0.8, 1, 9.9, 0.25), (LEFT + OVEN) / 2, HIGH - 0.1)),
    iron(shifted(spun(1, 14, [1.7, 0, 1.7, 0.9, 1.25, 1.1, 1.25, 22]), LEFT + 3.4, HIGH + 0.2, 2.3)),
    iron(plank(-13.9, 8.75, 4.6, 0.45, 3, 5)),
    ...(OVEN < -15
      ? [iron(plank(-14, 1.6, 1, 14, 0.7, 1)), iron(bent([0.45, 0.4], 6, [-14, 5.5, 1.2, -14, 8.4, 6]))]
      : []),
    // and what the hopper is held by
    iron(bent([0.45, 0.5, 0.6], 6, [-17.4, 15.2, 0.8, -15.8, 16.6, 3.4, -14.7, 19.3, 5.2])),
    iron(sill(LEFT, START - 2.6)),
    dyed(sill(END + 2.6, RIGHT), DYE.walnut),
    // what the band's rollers run in
    iron(shifted(blocked(END - START - 11, 1.5, 7, 1.2, 0.25), (START + END) / 2, -SLAT - 0.62 - ROLL - 0.5)),
  );
  still(
    VARNISH,
    ...pan(),
    ...hopper(),
    // the nut that the shoe hangs under
    dyed(shifted(spun(2, 16, [1.25, 0, 1.25, 1.4, 0.8, 1.8, 0, 1.9]), 0, AXLE, 4.1), DYE.gold, GILT),
  );

  // ---- what moves ----

  const SIZE = sprocket / TEETH,
    band = pool(link(), VARNISH, 24),
    drums = pool(trimmed(drum(SIZE * 10 - 0.62)), VARNISH, 2),
    rollers = pool(trimmed(roller()), VARNISH, 12),
    cakes = made(cake(), BAKED, 6),
    icings = made(icing(), VARNISH, 6),
    cherries = made(cherry(), VARNISH, 40),
    wheel = made(greatWheel(n, R), VARNISH, 1),
    heads = made(head(), VARNISH, n),
    lefts = made(halfCup(), VARNISH, n),
    rights = made(mirrored(halfCup()), VARNISH, n),
    lips = made(lip(), VARNISH, 1),
    streams = made(stream(), VARNISH, 1),
    folds = made(fold(), VARNISH, FOLDS),
    fires = made(glowing(OVEN - LEFT - 1, 10), PAINT.lamp, 1, true),
    flames = made(flame(), PAINT.lamp, 3, true),
    panes = made(finished(plank(0, 0, PANE.w, PANE.top - PANE.foot, 0, 0.1), 1, 1, 1), PAINT.lamp, 1, true);
  const glow = (p: Pool, x: number, y: number, z: number, size: number, colour: Colour, bright: number) => {
    p.tint(star[0] + way * x * k, top + y * k, z * k, 0, size * k, colour, bright);
  };

  const far: Vec2 = [Math.abs(drive[0] - at.start) < 0.01 ? at.end : at.start, drive[1]],
    loop = {
      a: [drive[0] / k, drive[1] / k] as const,
      sizeA: SIZE,
      b: [far[0] / k, far[1] / k] as const,
      sizeB: SIZE,
      angle: 0,
    },
    // no more of it is drawn than is seen, which is what is over the axles of the drums
    lay = (x: number, y: number, along: number, inner: boolean) => {
      if (y > drive[1] / k + 0.6) band.add(x * k, y * k, inner ? 0 : 0.25 * k, along, k);
    },
    rolls = Math.floor((END - START - 13) / LINK) + 1;

  return ({ cakes: belt, lamps: light }, [turned]) => {
    const now: CakeBelt = belt!;
    loop.angle = turned;
    layLinks(loop, lay);
    drums.add(drive[0], drive[1], 0, turned, k);
    drums.add(far[0], far[1], 0, turned, k);
    for (let i = 0; i < rolls; i++)
      rollers.add(
        (at.start + at.end) / 2 + (i - (rolls - 1) / 2) * LINK * k,
        top - (SLAT + 0.62 + ROLL) * k,
        0,
        (turned * SIZE * 10) / ROLL,
        k,
      );

    glow(fires, (LEFT + OVEN) / 2, 0, 0.7, 1, FIRE, 0.12 + 0.2 * light);
    for (let i = 0; i < 3; i++)
      glow(
        flames,
        (LEFT + 0.9 + OVEN) / 2 + (i - 1) * 1.7,
        2,
        1 + i * 0.1,
        0.8 + (i % 2) * 0.35,
        FIRE,
        0.5 + 0.8 * light,
      );
    glow(panes, CLOSED + PANE.in + PANE.w / 2, (PANE.foot + PANE.top) / 2, 9.7, 1, LAMPLIT, 0.05 + 0.75 * light);

    // it comes down as a cake comes under it, and is drawn up again as that has gone by
    let off = Infinity;
    for (const c of now.cakes) off = Math.min(off, Math.abs((c.past * now.pitch) / k - POUR));
    const down = Math.min(1, Math.max(HANGS, 1 - (off - ICED) / 1.1));
    show(lips, POUR, 0, 0);
    streams.stretch(star[0] + way * POUR * k, top + LIP * k, 0, 0, k, k * down, k);
    for (let i = 0; i < FOLDS; i++) {
      const t = (now.gone * 1.6 + i / FOLDS) % 1,
        y = 10.2 - 9.4 * t ** 1.4;
      if (y > LIP * (1 - down) + 1) show(folds, POUR - leans(y), y, 5.3, Math.max(0, y - 7.2) * 0.35);
    }
    for (const c of now.cakes) {
      const x = (c.past * now.pitch) / k + c.knock * 1.6;
      if (x < LEFT - W / 2 || x > CLOSED + W / 2) continue;
      const lean = -c.knock * 0.22,
        // what of it is not in the oven yet is not there at all, or it would be seen past the plate's edge
        out = Math.max(0, LEFT + 0.3 - (x - W / 2)) / W;
      if (out > 0.95) continue;
      cakes.stretch(star[0] + way * (x + (out * W) / 2) * k, top, LINE * k, way * lean, k * (1 - out), k, k);
      // it is iced as far back as it has come through the curtain
      const through = Math.min(1, (x + ICED - POUR) / (2 * ICED));
      if (through > 0.02)
        icings.stretch(
          star[0] + way * (x + ICED * (1 - through)) * k,
          top,
          LINE * k,
          way * lean,
          k * through,
          k,
          k * (1 + 0.25 * (1 - through)),
        );
      if (!c.topped) continue;
      // it is let go where the cup is, which may not be quite over the middle
      const left = Math.max(0, 1 - c.laid / SETTLES),
        a = left && (now.hands - now.gave.indexOf(c.laid)) * (TAU / n) - Math.PI / 2,
        u = left && R * Math.cos(a) - x,
        v = left && AXLE + R * Math.sin(a) - HANG - LIES;
      show(cherries, x + u * left, LIES + v * left * (2 - left), LINE, lean);
    }

    // the wheel goes round over the belt the way the cakes go
    show(wheel, 0, AXLE, 0, now.hands * (TAU / n));
    for (let i = 0; i < n; i++) {
      const a = (now.hands - i) * (TAU / n) - Math.PI / 2,
        x = R * Math.cos(a),
        y = AXLE + R * Math.sin(a),
        open = openness(now, i, n);
      show(heads, x, y - 0.4 * open, LINE);
      show(lefts, x, y, LINE, -0.85 * open);
      show(rights, x, y, LINE, 0.85 * open);
      if (!now.full[i]) continue;
      // it falls from the mouth of the hopper into the cup, wherever that has got to
      const t = Math.min(1, now.fed[i] / FALLS);
      show(cherries, MOUTH[0] + (x - MOUTH[0]) * t, MOUTH[1] + (y - HANG - MOUTH[1]) * t * t, LINE);
    }
    // and the next rolls down to where that was
    const on = Math.min(1, now.poured / ROLLS),
      rolled = 1 - on * on * (3 - 2 * on);
    for (let i = 0; i < 2; i++)
      show(cherries, MOUTH[0] - (i + rolled) * 1.75, MOUTH[1] + (i + rolled) * 2.1, LINE, (i + rolled) * 1.6);
    for (let i = 0; i < HEAP.length; i++) {
      const [x, y, z] = HEAP[i];
      show(cherries, x, y, z, ((i * 5) % 7) * 0.2 - 0.7);
    }

    for (const c of now.loose) {
      if (!c.live) continue;
      // one that is loose comes forward off the cake as it falls, and lies before them all
      const down = Math.min(1, Math.max(0, (T + BERRY - c.y / k) / T) * 1.3);
      show(cherries, c.x / k, c.y / k, LINE + (9.2 - LINE) * down, -c.x / k / BERRY);
    }
  };
}
