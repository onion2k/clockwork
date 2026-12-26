/**
 * Where a level's rig stands on its plate, and what of it has to be clear. Its
 * place is in the level's own data. The chains that drive it run under the
 * plate, from the spring's axle and the last wheel's, which both come down
 * through it, and are seen through ports let into the plate along them. What
 * is on the plate is what goes, and the wheels in each other's teeth that
 * drive it.
 *
 * None of it is where a wheel or a chain of the player's could ever be, or
 * behind one, and some of every chain is always seen. The levels gate holds
 * that, by `amiss`.
 */
import { LINK } from './chain';
import { halves, isStage, reachOf, type Level, type Point, type RigPlan, type Step } from './level';
import { CAKE } from './rig';
import { fromLine, Room } from './room';
import { STAGE } from './stage';
import { seen } from './stand';
import { MODULE } from './teeth';
import { holeAt, onPlate, TILT, UNIT } from './view';

/** A round of the plate. */
export interface Round {
  readonly x: number;
  readonly y: number;
  readonly r: number;
}
/** An upright box of it, by its middle. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
/** A chain under the plate: where its two wheels are, and how many teeth they have. */
export interface Under {
  readonly from: Point;
  readonly to: Point;
  readonly teeth: readonly [number, number];
  /** The half of the rig it is of: 0 the spring's, 1 the last wheel's. */
  readonly half: 0 | 1;
}
/** An opening along a chain: from where to where, and how large the round of it is at either end. */
export interface Port {
  readonly from: Point;
  readonly to: Point;
  readonly r: readonly [number, number];
}

/** Everything there is on the plate of a belt of cakes, by the rig's own measure and from the middle of the star. */
export interface CakesSeat {
  readonly kind: 'cakes';
  /** The star's axle, how far out the hands reach, and the top of the belt. */
  readonly star: Point;
  readonly reach: number;
  readonly top: number;
  /** Which way the cakes go; and where the belt starts and ends, that way. */
  readonly way: number;
  readonly start: number;
  readonly end: number;
  readonly oven: Box;
  readonly crate: Box;
  readonly spout: Box;
}

export interface Seat {
  readonly scale: number;
  readonly cakes: CakesSeat | null;
  /** What of it is solid on the plate: rounds and boxes. */
  readonly rounds: readonly Round[];
  readonly boxes: readonly Box[];
  /** Where the signals at two rings' crossings stand: the one the blue train comes to is the one it goes by. */
  readonly signals: readonly Point[];
  /** The sweep of the hands, which is seen through. */
  readonly sweep: Round | null;
  readonly under: readonly Under[];
  readonly ports: readonly Port[];
}

/** How far out from a wheel's own reach its teeth go, and a chain that is round it. */
const TOOTH = MODULE,
  ROUND_IT = 1.5;
/** How far out a signal reaches. */
export const SIGNAL = 1.9;
/** How far a port's edge is from the chain in it, how far ports keep from the next thing, and how short one may be, from the middle of one end to the middle of the other. */
const EASY = 0.6,
  BAR = 1.6,
  // each is let in with a slope to its edge
  BETWEEN = 3,
  SHORT = 2;
/** How much of every chain is seen whatever is on the plate, as a length of it. */
export const SHOWN = 5;
/** How far off the top of a cake a hand's cherry may be and be seen to go on it. */
const NEAR = 0.4;
/** How far under the plate's face the chains run: the spring's deeper, so that the two can cross. */
export const UNDER_Z = [-8.9, -7] as const;
/** What is under the plate is seen aslant, so a port is let in this much nearer the eye than what is seen in it. */
const NEARER = -((UNDER_Z[0] + UNDER_Z[1]) / 2) * Math.tan(TILT);
/** How far apart the points of a chain are that are asked about. */
const ALONG = 0.5;

/** How large a wheel is on the plate, by its teeth. */
export const radius = (teeth: number, scale: number) => reachOf(teeth, scale) * UNIT;

const outOf = ({ x, y, w, h }: Box, px: number, py: number) =>
  Math.hypot(Math.max(0, Math.abs(px - x) - w / 2), Math.max(0, Math.abs(py - y) - h / 2));

/** What is on the plate of a belt of cakes. */
function cakesAt(level: Level, plan: Extract<RigPlan, { kind: 'cakes' }>): CakesSeat {
  const k = plan.scale,
    star = onPlate(level, ...plan.star.at(-1)!.at),
    [x, y] = onPlate(level, ...plan.belt.at(-1)!.at),
    far = x + plan.long * LINK * k,
    turns = plan.belt.reduce((n, { by }) => (by === 'teeth' ? -n : n), 1),
    // the spring goes clockwise, and so the top of a belt that goes round as it does goes right
    way = turns,
    r = radius(plan.sprocket, k),
    top = y + r + ROUND_IT * k,
    start = way > 0 ? Math.min(x, far) : Math.max(x, far),
    end = way > 0 ? Math.max(x, far) : Math.min(x, far);
  const w = CAKE.wide * k,
    tall = (CAKE.tall + 2.4 * CAKE.cherry + 0.6) * k,
    reach = radius(plan.hands * plan.apart, k);
  return {
    kind: 'cakes',
    star,
    reach,
    top,
    way,
    start,
    end,
    // what a cake comes out of, and goes into: each stands on its end of the belt, and is taller than a cake with its cherry
    oven: { x: start - way * w * 0.2, y: top + tall / 2 + 0.6 * k, w: w * 1.15, h: tall + 1.2 * k },
    crate: { x: end + way * w * 0.2, y: top + tall / 2, w: w * 1.15, h: tall },
    spout: { x: star[0] - way * (reach + 2.6 * k), y: star[1] + 2.6 * k, w: 5.6 * k, h: 5.2 * k },
  };
}

export function seat(level: Level): Seat | null {
  const plan = level.rig;
  if (!plan) return null;
  const { scale } = plan,
    rounds: Round[] = [],
    boxes: Box[] = [],
    under: Under[] = [];
  const wheel = (at: Point, teeth: number) => {
    const [x, y] = onPlate(level, ...at);
    rounds.push({ x, y, r: radius(teeth, scale) + TOOTH * scale });
  };
  /** The chains of a run, and its wheels that are on the plate. */
  const run = (hole: number, steps: readonly Step[], half: 0 | 1) => {
    let from = holeAt(level, hole);
    steps.forEach(({ by, from: n, to: m, at }, i) => {
      const to = onPlate(level, ...at);
      if (by === 'chain') under.push({ from, to, teeth: [n, m], half });
      else {
        wheel(steps[i - 1].at, n);
        wheel(at, m);
      }
      from = to;
    });
  };
  const last = level.dials[0].hole;
  let cakes: CakesSeat | null = null,
    sweep: Round | null = null;
  const signals: Point[] = [];
  halves(plan).forEach((steps, i) => {
    run(i ? last : 0, steps, i as 0 | 1);
  });
  if (plan.kind === 'cakes') {
    cakes = cakesAt(level, plan);
    const { star, reach, top, start, end, oven, crate, spout } = cakes,
      out = radius(plan.sprocket, scale) + ROUND_IT * scale,
      tall = (CAKE.tall + 2 * CAKE.cherry) * scale;
    boxes.push(oven, crate, spout, {
      x: (start + end) / 2,
      y: top - out + tall / 2,
      w: Math.abs(end - start) + 2 * out,
      h: 2 * out + tall,
    });
    sweep = { x: star[0], y: star[1], r: reach + CAKE.cherry * 1.4 * scale };
    rounds.push({ x: star[0], y: star[1], r: 2.2 * scale });
  } else if (isStage(plan)) {
    const [x, y] = onPlate(level, ...plan.at);
    boxes.push({ x, y, w: STAGE.w * scale, h: STAGE.h * scale });
  } else {
    const ring = plan.red.at(-1)!,
      [ax, ay] = onPlate(level, ...ring.at),
      [bx, by] = onPlate(level, ...plan.blue.at(-1)!.at),
      apart = Math.hypot(bx - ax, by - ay),
      out = radius(ring.to, scale) + (TOOTH + SIGNAL) * scale,
      // in the notch on each side, just clear of the teeth of both
      up = Math.sqrt(out * out - (apart / 2) ** 2) / apart;
    for (const side of [-1, 1]) {
      const x = (ax + bx) / 2 - side * (by - ay) * up,
        y = (ay + by) / 2 + side * (bx - ax) * up;
      signals.push([x, y]);
      rounds.push({ x, y, r: SIGNAL * scale });
    }
  }
  const on = { scale, cakes, rounds, boxes, signals, sweep, under };
  return { ...on, ports: portsOf(level, on) };
}

/** The openings along the chains: wherever there is a length of one that has nothing in the plate over it, or on it. */
function portsOf(level: Level, { scale, rounds, boxes, under }: Omit<Seat, 'ports'>): Port[] {
  // a wheel stands clear of the plate, so one may go in under it; only its hole is in the way
  const room = new Room(level, []),
    out: Port[] = [];
  for (const { from, to, teeth } of under) {
    const [ra, rb] = teeth.map((n) => radius(n, scale) + (ROUND_IT + EASY) * scale),
      long = Math.hypot(to[0] - from[0], to[1] - from[1]),
      n = Math.max(1, Math.round(long / ALONG));
    const at = (i: number): Point => [
      from[0] + ((to[0] - from[0]) * i) / n,
      from[1] + ((to[1] - from[1]) * i) / n - NEARER,
    ];
    const wide = (i: number) => ra + ((rb - ra) * i) / n;
    const clear = ([x, y]: Point, r: number) =>
      room.round(x, y) >= r &&
      rounds.every((o) => Math.hypot(x - o.x, y - o.y) >= o.r + r + BAR) &&
      boxes.every((o) => outOf(o, x, y) >= r + BAR) &&
      out.every((p) => fromLine([x, y], p.from, p.to) >= Math.max(...p.r) + r + BETWEEN);
    const mine: Port[] = [];
    for (let i = 0, since = -1; i <= n + 1; i++) {
      // and clear of the port before it along the same chain, where a hole has parted the two
      const before = mine.at(-1),
        is =
          i <= n &&
          clear(at(i), wide(i)) &&
          (since >= 0 ||
            !before ||
            Math.hypot(at(i)[0] - before.to[0], at(i)[1] - before.to[1]) >= before.r[1] + wide(i) + BETWEEN);
      if (is && since < 0) since = i;
      if (is || since < 0) continue;
      const a = at(since),
        b = at(i - 1);
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) >= SHORT) mine.push({ from: a, to: b, r: [wide(since), wide(i - 1)] });
      since = -1;
    }
    out.push(...mine);
  }
  return out;
}

/** The box that all of it on the plate fills. */
export function reach({ rounds, boxes, sweep }: Seat): Box {
  const all = [...rounds, ...(sweep ? [sweep] : [])]
    .map(({ x, y, r }): Box => ({ x, y, w: 2 * r, h: 2 * r }))
    .concat(boxes);
  const left = Math.min(...all.map(({ x, w }) => x - w / 2)),
    right = Math.max(...all.map(({ x, w }) => x + w / 2)),
    foot = Math.min(...all.map(({ y, h }) => y - h / 2)),
    top = Math.max(...all.map(({ y, h }) => y + h / 2));
  return { x: (left + right) / 2, y: (foot + top) / 2, w: right - left, h: top - foot };
}

/** How much of a chain is seen whatever is on the plate. */
export function shown({ ports }: Seat, { from, to }: Under, room: Room): number {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]),
    n = Math.max(1, Math.round(long / ALONG));
  let sum = 0;
  for (let i = 0; i <= n; i++) {
    const p: Point = [from[0] + ((to[0] - from[0]) * i) / n, from[1] + ((to[1] - from[1]) * i) / n - NEARER];
    if (room.round(...p) >= 0 && ports.some((o) => fromLine(p, o.from, o.to) < Math.min(...o.r) * 0.9)) sum += long / n;
  }
  return sum;
}

/** Whether two rounds of a rig are to be in each other: two wheels that mesh, by the teeth and no more, or the two rings. */
function meant({ rig }: Level, a: Round, b: Round, scale: number): boolean {
  const deep = a.r + b.r - Math.hypot(a.x - b.x, a.y - b.y);
  // and a wheel with a hub over it, on one axle
  if (deep < 2.3 * TOOTH * scale || Math.hypot(a.x - b.x, a.y - b.y) < 0.1) return true;
  const ring = rig?.kind === 'trains' ? radius(rig.red.at(-1)!.to, scale) + TOOTH * scale : NaN;
  return Math.abs(a.r - ring) + Math.abs(b.r - ring) < 0.01;
}

/** What is wrong with where a level's rig stands: nothing, where it has none. */
export function amiss(level: Level, room: Room = seen(level), bare: Room = seen(level, false)): string[] {
  const at = seat(level),
    out: string[] = [];
  if (!at) return out;
  /** The least room there is along an outline, from what is there: under none, where something could be over it. */
  const check = (what: string, points: readonly Point[]) => {
    const [x, y] = points.reduce((a, b) => (room.round(...b) < room.round(...a) ? b : a)),
      least = room.round(x, y);
    if (least < 0) out.push(`the ${what} is ${(-least).toFixed(1)} short of room at ${x.toFixed(0)},${y.toFixed(0)}`);
  };
  const about = ({ x, y, r }: Round): Point[] =>
    Array.from({ length: 48 }, (_, i) => {
      const a = (i / 48) * Math.PI * 2;
      return [x + r * Math.cos(a), y + r * Math.sin(a)];
    });
  const edge = ({ x, y, w, h }: Box): Point[] =>
    Array.from({ length: 48 }, (_, i): Point => {
      const side = Math.floor(i / 12),
        t = ((i % 12) / 12 - 0.5) * (side < 2 ? 1 : -1);
      return side % 2 ? [x + (side === 1 ? w : -w) / 2, y + t * h] : [x + t * w, y + (side ? h : -h) / 2];
    });
  at.rounds.forEach((o, i) => {
    check(`wheel ${i} of the rig`, [[o.x, o.y], ...about(o)]);
  });
  at.boxes.forEach((o, i) => {
    check(`box ${i} of the rig`, edge(o));
  });
  if (at.sweep) check('sweep of the hands', about(at.sweep));
  at.rounds.forEach((a, i) => {
    // a ring crosses the other, and two that mesh are in each other's teeth
    at.rounds.slice(0, i).forEach((b, j) => {
      const by = a.r + b.r - Math.hypot(a.x - b.x, a.y - b.y);
      if (by > 0.1 && !meant(level, a, b, at.scale))
        out.push(`wheels ${j} and ${i} of the rig are ${by.toFixed(1)} into each other`);
    });
  });
  if (at.cakes) {
    // a hand at its lowest has its cherry just where the top of a cake is
    const { star, reach, top } = at.cakes,
      over = star[1] - reach - top - (CAKE.tall + CAKE.cherry) * at.scale;
    if (Math.abs(over) > NEAR) out.push(`the hands come ${over.toFixed(2)} over where the cherries go`);
    if (
      Math.min(at.cakes.way * (star[0] - at.cakes.start), at.cakes.way * (at.cakes.end - star[0])) <
      CAKE.wide * at.scale
    )
      out.push('the hands are not over the belt');
  }
  for (const chain of at.under) {
    const is = shown(at, chain, bare);
    if (is < SHOWN)
      out.push(`only ${is.toFixed(1)} of the chain from the ${chain.half ? 'last wheel' : 'spring'} is always seen`);
  }
  return out;
}
