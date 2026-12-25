/**
 * How a level's rig is drawn: the belt of cakes and the hands over it, or the
 * two trains on their rings, and what drives them. The spring's half is red,
 * as its ruby is, and the last wheel's is blue, as its sapphire is, all the
 * way from the axle to what it moves: the chains under the plate, the wheels
 * in each other's teeth on it, and the thing itself.
 *
 * It is made again with the level, in pools sized then, and written each
 * frame from what the rig is doing. Where everything stands is `seat.ts`.
 */
import { circleOutline } from 'artshape-render/geom/outline';
import type { Vec2 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { LINK, layLinks, linksIn } from './chain';
import { moved, roundRect, wire } from './cogs';
import { dome, each, lamp, mirrored, PAINT, ring, rod, spun, tin, WARM, wound } from './craft';
import { FINISH, finished, type Finish } from './finishes';
import { TRACK, type Level, type Point, type Step } from './level';
import { TEETH } from './phase';
import { Pool, type Colour } from './pool';
import { alongRun, CAKE, CAR, PUFF_LASTS, PUFFS, type CakeBelt, type Rig, type TwoTrains } from './rig';
import { radius, seat, UNDER_Z, type CakesSeat, type Port, type Seat } from './seat';
import { MODULE, toothOutline } from './teeth';
import { holeAt, onPlate } from './view';

const TAU = Math.PI * 2;

/** What each half is painted: the spring's, and the last wheel's. A lacquer over metal, so that the teeth still shine. */
const HALF: readonly [Finish, Finish] = [
  { albedo: [0.62, 0.05, 0.035], roughness: 0.34, surface: { metal: 0.75, coat: 0.5, coatRoughness: 0.25 } },
  { albedo: [0.05, 0.17, 0.6], roughness: 0.34, surface: { metal: 0.75, coat: 0.5, coatRoughness: 0.25 } },
];
/** The same for a chain, which is seen in the dark under the plate and gives a little light of its own. */
const LINKS: readonly [Finish, Finish] = [
  { ...HALF[0], surface: { ...HALF[0].surface, glow: 0.12 } },
  { ...HALF[1], surface: { ...HALF[1].surface, glow: 0.2 } },
];
/** What is seen past a chain: the back of the machine, dimly lit. */
const BACK: Finish = { albedo: [0.12, 0.055, 0.02], roughness: 1, surface: { metal: 0, glow: 0.55 } };
const BACK_Z = -9.95;

/** How far a chain is flattened: under the plate, where two pass over each other, and on it. */
const FLAT = 0.34,
  LAID = 0.55;
/** How high a wheel of each half stands on the plate, and how thick they are: the one passes over the other. */
const LOW = 0.5,
  HIGH = 2.1,
  THIN = 1.3;

// ---- the shapes, where a wheel's size is ten and the rig's scale is one ----

/** How wide the slope is round the edge of a sheet: what catches the light, on something this small. */
const SLOPE = 0.16;

/**
 * Something cut from a sheet, standing on `z`, with a slope round its upper edge and nothing under it. There are
 * hundreds of these on a plate, all small, and none is seen but from over it: this is a tenth or less of what one of the
 * player's own is. Its outline has to be seen the whole way round from its middle.
 */
function cut(outline: readonly Vec2[], z: number, tall: number, slope = SLOPE): Mesh {
  const o = wound([...outline]),
    n = o.length,
    top = z + tall,
    out = o.map(([x, y], i): Vec2 => {
      const [u, v] = o[(i + 1) % n],
        long = Math.hypot(u - x, v - y) || 1;
      return [(v - y) / long, (x - u) / long];
    });
  // each corner is drawn in by both of the sides that meet at it
  const inner = o.map(([x, y], i): Vec2 => {
    const [ax, ay] = out[(i + n - 1) % n],
      [bx, by] = out[i],
      k = slope / Math.max(0.5, 1 + ax * bx + ay * by);
    return [x - (ax + bx) * k, y - (ay + by) * k];
  });
  const positions: number[] = [],
    normals: number[] = [],
    indices: number[] = [];
  const point = (x: number, y: number, h: number, normal: readonly number[]) => {
    positions.push(x, y, h);
    normals.push(...normal);
    return positions.length / 3 - 1;
  };
  const UPRIGHT = [0, 0, 1],
    mean = (k: 0 | 1) => o.reduce((sum, p) => sum + p[k], 0) / n,
    middle = point(mean(0), mean(1), top, UPRIGHT),
    face = inner.map(([x, y]) => point(x, y, top, UPRIGHT));
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n,
      [nx, ny] = out[i],
      lean = [nx * Math.SQRT1_2, ny * Math.SQRT1_2, Math.SQRT1_2],
      quad = (a: number, b: number, c: number, d: number) => indices.push(a, b, c, a, c, d);
    indices.push(middle, face[i], face[next]);
    quad(
      point(...o[i], top - slope, lean),
      point(...o[next], top - slope, lean),
      point(...inner[next], top, lean),
      point(...inner[i], top, lean),
    );
    quad(
      point(...o[i], z, [nx, ny, 0]),
      point(...o[next], z, [nx, ny, 0]),
      point(...o[next], top - slope, [nx, ny, 0]),
      point(...o[i], top - slope, [nx, ny, 0]),
    );
  }
  const mesh: Mesh = {
    positions: Float32Array.from(positions),
    normals: Float32Array.from(normals),
    uvs: new Float32Array((positions.length / 3) * 2),
    indices: Uint32Array.from(indices),
  };
  return finished(mesh, 1, 1);
}
/** A disc, and a block with its corners taken off. */
const disc = (r: number, z: number, tall: number, n = 24): Mesh => cut(circleOutline(r, n), z, tall);
const block = (w: number, h: number, z: number, tall: number, corner = 0.2): Mesh =>
  cut(roundRect(w, h, corner, 2), z, tall, Math.min(SLOPE, w / 5, h / 5, tall / 3));

/** A wheel of so many teeth, its hub and all, standing on nought. */
function gear(teeth: number, tall = THIN): Mesh {
  const r = (teeth * MODULE) / 2,
    // a tooth by its root, its middle and its tip, each side of it: more of its curve is not to be seen at this size
    outline = toothOutline(teeth / TEETH).filter((_, i) => [0, 2, 4, 5, 7, 9].includes(i % 10)),
    parts = [cut(outline, 0, tall), disc(Math.max(1.4, r * 0.24), tall, 0.4, 16)];
  // studs, for its going round to be seen by, where it has the room
  if (teeth >= 12)
    parts.push(
      each(5, (i) =>
        moved(disc(r * 0.13, tall, 0.3, 8), r * 0.54 * Math.cos((i / 5) * TAU), r * 0.54 * Math.sin((i / 5) * TAU)),
      ),
    );
  return mergeMeshes(parts);
}

/** A link's upper plate: the narrower by turns, which the other goes over; and the pins at its joints. */
const CHEEK = 1.2,
  WAIST = 0.72;
function cheek(z: number): Mesh {
  const half = LINK / 2,
    round = Array.from({ length: 5 }, (_, i): Vec2 => {
      const a = -2.1 + (4.2 * i) / 4;
      return [half + CHEEK * Math.cos(a), CHEEK * Math.sin(a)];
    });
  return cut([...round, [0, WAIST], ...round.map(([x, y]): Vec2 => [-x, -y]), [0, -WAIST]], z, 0.9);
}
const innerLink = (): Mesh => cheek(1);
const outerLink = (): Mesh => cheek(1.5);
const pins = (): Mesh => mergeMeshes([-1, 1].map((side) => moved(dome(0.66, 0.5, 2.3, 8), (side * LINK) / 2, 0)));

/** The outline of an opening from one place to another, as large at each end as it is told. */
export function opening({ from, to, r }: Port, out = 0): Vec2[] {
  const across = Math.atan2(to[1] - from[1], to[0] - from[0]),
    long = Math.hypot(to[0] - from[0], to[1] - from[1]),
    lean = Math.asin((r[0] - r[1]) / long),
    n = 16;
  const end = ([x, y]: Point, wide: number, a: number, turn: number) =>
    Array.from({ length: n + 1 }, (_, i): Vec2 => {
      const b = a + (turn * i) / n;
      return [x + (wide + out) * Math.cos(b), y + (wide + out) * Math.sin(b)];
    });
  // round the far end from one side to the other, and round the near end back
  return [
    ...end(to, r[1], across - Math.PI / 2 + lean, Math.PI - 2 * lean),
    ...end(from, r[0], across + Math.PI / 2 - lean, Math.PI + 2 * lean),
  ];
}

const cherry = (): Mesh => dome(CAKE.cherry, CAKE.cherry, 0, 16);
const stalk = (): Mesh =>
  rod(
    [
      [0.1, 0.7, 1],
      [0.35, 1.7, 1.1],
      [0.95, 2.35, 1],
    ],
    0.17,
    undefined,
    6,
  );

/** A cake from its side: the plate it is on, what it is baked of, and the icing down over it, from its foot up. */
const { wide: W, tall: T } = CAKE;
const board = (): Mesh => moved(block(W * 0.98, 0.7, 0.7, 3.2, 0.3), 0, 0.35);
const sponge = (): Mesh =>
  mergeMeshes([
    moved(block(W * 0.84, 1.7, 0.7, 2.9, 0.3), 0, 1.5),
    moved(block(W * 0.84, 1.3, 0.7, 2.9, 0.3), 0, 3.15),
  ]);
const cream = (): Mesh => moved(block(W * 0.87, 0.42, 0.7, 3.05, 0.2), 0, 2.42);
function icing(): Mesh {
  const half = W * 0.45,
    drips = 5,
    under: Vec2[] = [];
  // it runs down the front in rounds, no two as far
  for (let i = 0; i <= drips * 8; i++) {
    const u = i / (drips * 8),
      deep = [0.95, 0.45, 1.2, 0.6, 0.85][Math.min(drips - 1, Math.floor(u * drips))];
    under.push([half - 2 * half * u, T - 1.05 - deep * Math.abs(Math.sin(u * drips * Math.PI)) ** 0.7]);
  }
  return cut([[half - 0.5, T], [half, T - 0.5], ...under, [-half, T - 0.5], [0.5 - half, T]], 0.7, 3.3);
}

/** The hands, their tips `reach` out, the first of them along +x; each ends in a cup that a cherry lies in. */
function hands(n: number, reach: number): Mesh {
  const arm = () => {
    const from = 1.4,
      out = reach - CAKE.cherry * 0.9;
    return mergeMeshes([
      cut(
        [
          [from, -0.75],
          [out, -0.42],
          [out, 0.42],
          [from, 0.75],
        ],
        2.2,
        0.8,
      ),
      moved(disc(CAKE.cherry * 1.3, 2, 0.7, 16), reach, 0),
    ]);
  };
  return mergeMeshes([
    each(n, (i) => moved(arm(), 0, 0, (i / n) * TAU)),
    disc(2.2, 2, 1.4, 18),
    dome(1.2, 0.8, 3.3, 12),
  ]);
}

/** What a cake comes out of: iron, with a fire behind a grate, and a mouth on the side it comes out at. */
const TALL = 5.4;
const oven = (w: number, h: number): Mesh =>
  mergeMeshes([
    block(w, h, 0.4, TALL, 0.7),
    moved(block(w * 1.06, h * 0.1, 0.4, TALL + 0.5, 0.3), 0, h * 0.45),
    moved(block(w * 1.06, h * 0.08, 0.4, TALL + 0.5, 0.3), 0, -h * 0.46),
  ]);
const fire = (w: number, h: number): Mesh => finished(cut(roundRect(w * 0.62, h * 0.34, 1), TALL + 0.35, 0.1), 1, 1, 1);
const grate = (w: number, h: number): Mesh =>
  mergeMeshes([
    each(5, (i) => moved(block(0.4, h * 0.34, TALL + 0.35, 0.45, 0.05), w * 0.62 * (i / 4 - 0.5), 0)),
    finished(wire(roundRect(w * 0.66, h * 0.38, 1), 0.36, TALL + 0.5, 5)),
  ]);
/** What it goes into: a box of slats. */
const crate = (w: number, h: number): Mesh =>
  mergeMeshes([
    ...[-0.36, -0.12, 0.12, 0.36].map((y) => moved(block(w * 0.98, h * 0.2, 0.4, TALL - 0.4, 0.2), 0, y * h)),
    ...[-0.42, 0.42].map((x) => moved(block(w * 0.13, h, 0.4, TALL + 0.2, 0.2), x * w, 0)),
  ]);
/** What the cherries come down: a hopper with its mouth to the hands, for ones that go right. */
const hopper = (w: number, h: number): Mesh =>
  cut(
    [
      [-w / 2, h / 2],
      [-w / 2, h * 0.05],
      [w * 0.12, -h / 2],
      [w / 2, -h / 2],
      [w / 2, -h * 0.12],
      [w * 0.36, h / 2],
    ],
    2.2,
    1,
  );

/** The rails round a ring, and what they lie on. */
const rails = (r: number): Mesh => mergeMeshes([ring(r - 0.72, 0.15, 0.3, 36), ring(r + 0.72, 0.15, 0.3, 36)]);
const PLANK: Vec2[] = [
  [-1.25, -0.28],
  [1.25, -0.28],
  [1.25, 0.28],
  [-1.25, 0.28],
];
const sleepers = (r: number): Mesh => {
  const n = Math.round((TAU * r) / 1.9);
  return each(n, (i) => {
    const a = (i / n) * TAU;
    return moved(cut(PLANK, 0, 0.2, 0.05), r * Math.cos(a), r * Math.sin(a), a);
  });
};

/** A car, along +x, a length of one from its middle to the next one's: its body, and what is black on it. */
const wagon = (): Mesh => block(0.9, 0.86, 0.14, 0.6, 0.1);
const engine = (): Mesh =>
  mergeMeshes([
    block(0.96, 0.82, 0.14, 0.24, 0.1),
    rod(
      [
        [-0.1, 0, 0.58],
        [0.42, 0, 0.58],
      ],
      0.32,
      undefined,
      16,
    ),
    moved(block(0.4, 0.88, 0.14, 0.86, 0.08), -0.28, 0),
  ]);
const chimney = (): Mesh =>
  mergeMeshes([
    moved(
      spun(
        [
          [0.11, 0.8],
          [0.12, 1.1],
          [0.21, 1.2],
          [0.21, 1.3],
          [0, 1.3],
        ],
        16,
      ),
      0.28,
      0,
    ),
    moved(block(0.06, 0.8, 0.1, 0.16, 0.02), 0.49, 0),
  ]);
/** The roofs, which are what is seen of a train from over it: light, so that it is told from the wheels its colour. */
const roof = (): Mesh => block(0.74, 0.6, 0.72, 0.12, 0.1);
const cabRoof = (): Mesh => moved(block(0.44, 0.9, 0.98, 0.1, 0.08), -0.28, 0);

/** A signal: a post, and the black hood its lamp is in. */
const post = (): Mesh => mergeMeshes([disc(1.7, 0, 0.7, 18), disc(0.7, 0.7, 4.4, 8), disc(1.75, 4.6, 0.9, 20)]);

// ---- what is on the plate ----

const RED: Colour = [1, 0.05, 0.02],
  GREEN: Colour = [0.08, 1, 0.25],
  FIRE: Colour = [1, 0.3, 0.05];
const cherryRed = tin(0.62, 0.012, 0.03);
const PINK = tin(0.86, 0.3, 0.42),
  CREAM = tin(0.8, 0.7, 0.52),
  SPONGE: Finish = { albedo: [0.55, 0.27, 0.09], roughness: 0.8 },
  STOVE = tin(0.035, 0.04, 0.05),
  STEAM: Finish = { albedo: [0.9, 0.92, 0.95], roughness: 1, surface: { metal: 0, glow: 0.7 } };

/** A chain that goes round two wheels: where, how high, and what is drawn of it. */
interface Run {
  readonly loop: { a: Point; sizeA: number; b: Point; sizeB: number; angle: number };
  readonly z: number;
  readonly flat: number;
  readonly inner: Pool;
  readonly outer: Pool;
  readonly pins: Pool;
}

/** A wheel that goes round: which half's run it is on, how many steps along it, and what is drawn. */
interface Turning {
  readonly half: 0 | 1;
  readonly step: number;
  readonly at: Point;
  readonly z: number;
  readonly pool: Pool;
}

/** What is drawn of the thing itself, once it is known which it is. */
type Write = (rig: Rig) => void;

export class Rigs {
  pools: readonly Pool[] = [];
  private seat: Seat | null = null;
  private level: Level | null = null;
  private runs: readonly Run[] = [];
  private belts: readonly Run[] = [];
  private turning: readonly Turning[] = [];
  private thing: Write = () => undefined;
  /** How far round each wheel along each half is, written each frame. */
  private readonly angles: readonly [number[], number[]] = [[], []];
  private steps: readonly [readonly Step[], readonly Step[]] = [[], []];
  /** Where each begins, by the level's own measure, as its steps are. */
  private starts: readonly [Point, Point] = [
    [0, 0],
    [0, 0],
  ];
  // the chain being laid, for the one function that lays every link
  private laying: Run | null = null;
  private readonly link = (x: number, y: number, along: number, inner: boolean) => {
    const to = this.laying!,
      { z, flat } = to,
      { scale: k, ports } = this.seat!;
    if (z < 0 && !seenIn(ports, x * k, y * k, LINK * k - z * 0.5)) return;
    if (inner) to.inner.stretch(x * k, y * k, z, along, k, k, k * flat);
    else {
      to.outer.stretch(x * k, y * k, z, along, k, k, k * flat);
      to.pins.stretch(x * k, y * k, z, along, k, k, k * flat);
    }
  };

  /** The level's rig made, what of it stands still, and the openings it wants in the plate. */
  still(level: Level): { pools: Pool[]; ports: readonly Port[] } {
    const at = (this.seat = seat(level)),
      plan = level.rig;
    this.level = level;
    this.pools = this.runs = this.belts = this.turning = [];
    this.thing = () => undefined;
    if (!at || !plan) return { pools: [], ports: [] };
    const k = at.scale,
      still: Pool[] = [],
      moving: Pool[] = [];
    const put = (mesh: Mesh, finish: Finish, places: readonly (readonly [number, number, number?])[], z = 0) => {
      const pool = new Pool(mesh, finish, places.length);
      for (const [x, y, angle] of places) pool.add(x, y, z * k, angle, k);
      still.push(pool);
    };
    const pool = (mesh: Mesh, finish: Finish, most: number, tinted = false) => {
      const made = new Pool(mesh, finish, most, tinted);
      moving.push(made);
      return made;
    };

    this.steps = plan.kind === 'cakes' ? [plan.belt, plan.star] : [plan.red, plan.blue];
    const last = level.dials[0].hole;
    this.starts = [level.holes[0], level.holes[last]];

    // ---- the chains under the plate, their wheels, and the ports they are seen through ----

    const run = (a: Point, n: number, b: Point, m: number, z: number, flat: number, finish: Finish): Run => {
      const loop = { a: small(a, k), sizeA: n / TEETH, b: small(b, k), sizeB: m / TEETH, angle: 0 };
      const half = linksIn(loop.a, loop.sizeA, loop.b, loop.sizeB) / 2;
      return {
        loop,
        z,
        flat,
        inner: pool(innerLink(), finish, half),
        outer: pool(outerLink(), finish, half),
        pins: pool(pins(), FINISH.axle, half),
      };
    };
    this.runs = at.under.map(({ from, to, teeth: [n, m], half }) =>
      run(from, n, to, m, UNDER_Z[half], FLAT, LINKS[half]),
    );
    for (const { from, to, r } of at.ports) {
      const port = { from, to, r };
      still.push(whole(cut(opening(port, 1.4), BACK_Z, 0.05), BACK));
      still.push(whole(finished(wire(opening(port, 0.5), 0.62, 0.1, 6), 1, 1), FINISH.bronze));
    }

    // ---- the wheels ----

    const turning: Turning[] = [];
    this.steps.forEach((steps, side) => {
      const half = side as 0 | 1;
      let from = holeAt(level, half ? last : 0);
      steps.forEach(({ by, from: n, to: m, at: place }, i) => {
        const to = onPlate(level, ...place),
          under = by === 'chain';
        const wheel = (teeth: number, where: Point, step: number) => {
          if (under && !seenIn(at.ports, ...where, radius(teeth, k) + 3)) return;
          const z = under ? UNDER_Z[half] - 0.45 * k : (half && plan.kind === 'trains' ? HIGH : LOW) * k;
          turning.push({ half, step, at: where, z, pool: pool(gear(teeth, under ? 0.9 : THIN), HALF[half], 1) });
        };
        wheel(n, from, i - 1);
        wheel(m, to, i);
        // an axle from the one under the plate to what it turns on it
        if (under) put(disc(1, UNDER_Z[half] / k, HIGH + THIN + 1 - UNDER_Z[half] / k, 20), FINISH.axle, [to]);
        from = to;
      });
    });
    this.turning = turning;

    this.thing =
      plan.kind === 'cakes'
        ? this.cakes(at.cakes!, plan.hands, plan.sprocket, run, put, pool)
        : this.trains(at, plan.red.at(-1)!.to, put, pool);
    this.pools = moving;
    return { pools: still, ports: at.ports };
  }

  private cakes(
    at: CakesSeat,
    n: number,
    sprocket: number,
    run: (a: Point, n: number, b: Point, m: number, z: number, flat: number, finish: Finish) => Run,
    put: (mesh: Mesh, finish: Finish, places: readonly (readonly [number, number, number?])[], z?: number) => void,
    pool: (mesh: Mesh, finish: Finish, most: number, tinted?: boolean) => Pool,
  ): Write {
    const k = this.seat!.scale,
      { star, way, start, end, top, oven: o, crate: c, spout: s } = at,
      drive = onPlate(this.level!, ...this.steps[0].at(-1)!.at),
      far: Point = [drive[0] === start || Math.abs(drive[0] - start) < 0.01 ? end : start, drive[1]],
      belt = run(drive, sprocket, far, sprocket, 1.9 * k, LAID, LINKS[0]);
    this.belts = [belt];
    // the wheel at the far end goes as the one that drives it does, and so does nothing else
    const spare = pool(gear(sprocket, 1), HALF[0], 2);
    const middle = (start + end) / 2,
      long = Math.abs(end - start) / k;
    put(block(long, 1.6, 0.3, 0.9, 0.3), FINISH.bronze, [[middle, drive[1]]]);
    put(oven(o.w / k, o.h / k), STOVE, [[o.x, o.y]]);
    put(grate(o.w / k, o.h / k), FINISH.bronze, [[o.x, o.y]]);
    put(crate(c.w / k, c.h / k), PAINT.plank, [[c.x, c.y]]);
    const spout = hopper(s.w / k, s.h / k);
    // it is made for cakes that go to the right, with its mouth to the hands on that side of it
    put(way > 0 ? spout : mirrored(spout), FINISH.brass, [[s.x, s.y]]);

    const fires = pool(fire(o.w / k, o.h / k), PAINT.lamp, 1, true),
      lamps = pool(lamp(), PAINT.lamp, 8, true),
      boards = pool(board(), CREAM, 8),
      sponges = pool(sponge(), SPONGE, 8),
      creams = pool(cream(), CREAM, 8),
      icings = pool(icing(), PINK, 8),
      cherries = pool(cherry(), cherryRed, 40),
      stalks = pool(stalk(), PAINT.leaf, 40),
      wheel = pool(hands(n, at.reach / k), HALF[1], 1);
    const berry = (x: number, y: number, z: number, angle = 0) => {
      cherries.add(x, y, z * k, angle, k);
      stalks.add(x, y, z * k, angle, k);
    };
    return ({ cakes, lamps: light }) => {
      const now: CakeBelt = cakes!,
        turned = this.angles[0].at(-1)!;
      belt.loop.angle = turned;
      spare.add(drive[0], drive[1], 1.4 * k, turned, k);
      spare.add(far[0], far[1], 1.4 * k, turned, k);
      fires.tint(o.x, o.y, 0, 0, k, FIRE, 0.7 + 1.1 * light);
      for (let i = 0; i < 3; i++) {
        const out = (i - 1) * 0.3;
        lamps.tint(o.x + out * o.w, o.y + o.h * 0.45, (TALL + 0.9) * k, 0, 0.62 * k, WARM, 0.12 + 2 * light);
        lamps.tint(c.x + out * c.w, c.y + c.h * 0.43, (TALL - 0.1) * k, 0, 0.62 * k, WARM, 0.12 + 2 * light);
      }
      for (const cake of now.cakes) {
        if (!cake.live) continue;
        const x = star[0] + way * (cake.past * now.pitch + cake.knock * 1.6 * k),
          lean = -way * cake.knock * 0.22;
        for (const part of [boards, sponges, creams, icings]) part.add(x, top, 0, lean, k);
        if (cake.topped) berry(x, top + (T + CAKE.cherry * 0.8) * k, 1.2);
      }
      // the hands go round over the belt the way the cakes go
      const angle = -Math.PI / 2 + way * now.hands * (TAU / n);
      wheel.add(star[0], star[1], 0, angle, k);
      for (let i = 0; i < n; i++) {
        if (!now.full[i]) continue;
        const a = angle - way * i * (TAU / n);
        berry(star[0] + at.reach * Math.cos(a), star[1] + at.reach * Math.sin(a), 2.9);
      }
      for (const c of now.loose) if (c.live) berry(star[0] + way * c.x, top + c.y, 3.6, c.x);
      for (let i = 0; i < 4; i++) {
        const x = s.x + (((i % 3) - 1) * 1.5 - 0.5 * way) * k;
        berry(x, s.y + (i < 3 ? 1.5 : 2.9) * k, 3.1);
      }
    };
  }

  private trains(
    at: Seat,
    teeth: number,
    put: (mesh: Mesh, finish: Finish, places: readonly (readonly [number, number, number?])[], z?: number) => void,
    pool: (mesh: Mesh, finish: Finish, most: number, tinted?: boolean) => Pool,
  ): Write {
    const k = at.scale,
      middles = this.steps.map((run) => onPlate(this.level!, ...run.at(-1)!.at)),
      out = (radius(teeth, k) - 1.35 * MODULE * k) / k,
      ground = HIGH + THIN + 0.2,
      r = (radius(teeth, k) * TRACK) / k;
    // one lawn over both rings, with their teeth out all round it
    put(disc(out, ground, 0.6, 72), PAINT.grass, middles);
    put(sleepers(r), PAINT.wood, middles, ground + 0.6);
    put(rails(r), FINISH.axle, middles, ground + 0.7);
    put(
      mergeMeshes([
        moved(dome(1.5, 1.5, ground + 0.5, 12), -1.4, 0.8),
        moved(dome(1.1, 1.3, ground + 0.5, 12), 0.9, 1.5),
        moved(dome(1.2, 1.2, ground + 0.5, 12), 0.6, -1.3),
      ]),
      PAINT.tree,
      middles,
    );
    put(post(), FINISH.iron, at.signals);
    const long = CAR * r,
      bodies = HALF.map((_, i) => [
        pool(engine(), i ? PAINT.blue : PAINT.red, 1),
        pool(wagon(), i ? PAINT.blue : PAINT.red, 2),
      ]),
      black = pool(chimney(), PAINT.slate, 2),
      roofs = [pool(cabRoof(), PAINT.cream, 2), pool(roof(), PAINT.cream, 4)],
      signals = pool(lamp(), PAINT.lamp, 2, true),
      lamps = pool(lamp(), PAINT.lamp, 4, true),
      puffs = pool(dome(1, 0.9, 0, 16), STEAM, PUFFS);
    const top = (ground + 0.9) * k;
    return ({ trains, lamps: light }) => {
      const now: TwoTrains = trains!;
      for (let i = 0; i < 2; i++) {
        const [x, y] = now.middles[i],
          way = now.ways[i],
          middle = i ? now.blue : now.red;
        for (let car = 0; car < 3; car++) {
          const a = middle + way * (1 - car) * CAR,
            cx = x + now.rails * Math.cos(a),
            cy = y + now.rails * Math.sin(a),
            along = a + (way * Math.PI) / 2;
          for (const kind of [bodies[i], roofs]) kind[car ? 1 : 0].add(cx, cy, top, along, long * k);
          if (car) continue;
          black.add(cx, cy, top, along, long * k);
          // its lamp, and one behind it on the cab
          const ahead = long * k * 0.52;
          lamps.tint(
            cx + ahead * Math.cos(along),
            cy + ahead * Math.sin(along),
            top + 0.5 * long * k,
            0,
            0.17 * long * k,
            WARM,
            0.3 + 2 * light,
          );
        }
        lamps.tint(x, y, (ground + 0.7) * k, 0, 0.7 * k, WARM, 0.15 + 2 * light);
        const [sx, sy] = at.signals[i],
          green = now.green(i);
        signals.tint(sx, sy, 5.5 * k, 0, 1.25 * k, green ? GREEN : RED, green ? 1.5 : 1.8);
      }
      for (const { age, x, y } of now.puffs) {
        if (age >= PUFF_LASTS) continue;
        const t = age / PUFF_LASTS;
        puffs.add(
          x + t * 1.5 * k,
          y + t * 3 * k,
          top + 1.2 * long * k + t * 2 * k,
          0,
          (0.5 + 1.6 * Math.sin(Math.PI * t ** 0.7)) * 0.8 * k,
        );
      }
    };
  }

  /** Everything of it that moves: with the spring and the last wheel this far round. */
  write(rig: Rig, spring: number, last: number) {
    if (!this.seat || !(rig.cakes || rig.trains)) return;
    const k = this.seat.scale,
      from = [spring, last];
    for (let half = 0; half < 2; half++) alongRun(this.starts[half], this.steps[half], from[half], this.angles[half]);
    const angle = (half: 0 | 1, step: number) => (step < 0 ? from[half] : this.angles[half][step]);
    for (const { half, step, at, z, pool } of this.turning) pool.add(at[0], at[1], z, angle(half, step), k);
    this.thing(rig);
    this.runs.forEach((run, i) => {
      run.loop.angle = from[i];
      this.lay(run);
    });
    for (const belt of this.belts) this.lay(belt);
  }

  private lay(run: Run) {
    this.laying = run;
    layLinks(run.loop, this.link);
  }
}

/** Whether anything within `r` of a place under the plate can be seen through one of its ports. It is asked of every link in every frame. */
function seenIn(ports: readonly Port[], x: number, y: number, r: number): boolean {
  for (const { from, to, r: wide } of ports) {
    const dx = to[0] - from[0],
      dy = to[1] - from[1],
      t = Math.min(1, Math.max(0, ((x - from[0]) * dx + (y - from[1]) * dy) / (dx * dx + dy * dy))),
      ox = x - from[0] - t * dx,
      oy = y - from[1] - t * dy,
      far = Math.max(wide[0], wide[1]) + r;
    if (ox * ox + oy * oy < far * far) return true;
  }
  return false;
}

/** A place on the plate, by the measure a rig's shapes are made to. */
const small = ([x, y]: Point, k: number): Point => [x / k, y / k];
/** Something made where it stands. */
const whole = (mesh: Mesh, finish: Finish): Pool => {
  const pool = new Pool(mesh, finish, 1);
  pool.add(0, 0, 0);
  return pool;
};
