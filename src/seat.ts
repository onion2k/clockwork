/**
 * Where a level's rig stands under its plate, and what of the plate has to be
 * open for it to be seen. Its place is in the level's own data. There is one
 * opening over the thing itself, and nothing of what drives it is in that but
 * the edge: the chains run under the plate, from the spring's axle and the
 * last wheel's, which both come down through it, and there is one short slot
 * over each, for it to be seen that the wheel is joined to the rig. What is on
 * the plate is what a player has to look at.
 *
 * None of it is where a wheel or a chain of the player's could ever be, or
 * behind one. The levels gate holds that, by `amiss`.
 */
import { LINK } from './chain';
import {
  bedTurns,
  fineR,
  halves,
  holdOf,
  isDrawn,
  isStage,
  reachOf,
  SLATE,
  type Level,
  type Point,
  type RigPlan,
} from './level';
import { CAKE } from './rig';
import { fromLine, type Room } from './room';
import { STAGE } from './stage';
import { seen } from './stand';
import { MODULE } from './teeth';
import { holeAt, PLATE, TILT, UNIT } from './view';
import { inWell } from './well';
import { around, beyond, roundRect, type Box, type Round } from './window';

export type { Box, Round };
/** A chain under the plate: where its two wheels are, and how many teeth they have. */
export interface Under {
  readonly from: Point;
  readonly to: Point;
  readonly teeth: readonly [number, number];
  /** What it drives: 0 the spring's part of the rig, 1 the last wheel's, and 2 the other last wheel's, where there are two. */
  readonly half: 0 | 1 | 2;
}

/** A slot in the plate that a little of a chain is seen through: from one place to another along it, and `r` to either side. */
export interface Port {
  readonly from: Point;
  readonly to: Point;
  readonly r: number;
}

/** Everything there is of a belt of cakes, by the rig's own measure and from the middle of the star. */
export interface CakesSeat {
  readonly kind: 'cakes';
  /** The star's axle, how far out the hands reach, and the top of the belt. */
  readonly star: Point;
  /** The axle of the wheel that drives the belt, which is at one end of it or the other. */
  readonly drive: Point;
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
  /** What of it there is to be seen: rounds and boxes. */
  readonly rounds: readonly Round[];
  readonly boxes: readonly Box[];
  /** Where the signals at two rings' crossings stand: the one the blue train comes to is the one it goes by. */
  readonly signals: readonly Point[];
  /** The middles of two trains' rings, the spring's first; or of what is drawn on, by itself. */
  readonly middles: readonly Point[];
  readonly under: readonly Under[];
  /** The outline of the one opening that all of it but the chains is seen through. */
  readonly window: readonly Point[];
  /** The port over each of the chains, in the same order; null where there is no room for one. */
  readonly ports: readonly (Port | null)[];
}

/** How far out from a wheel's own reach a chain that is round it goes. */
const ROUND_IT = 1.5;
/** How far out a signal reaches. */
export const SIGNAL = 1.9;
/** How far in from the middle of a ring's teeth its lawn ends. */
export const LAWN = 1.35 * MODULE;
/**
 * How wide a port is to either side of the chain, and how far it goes along it: as far as there is room for, of these. It is
 * never round, or it would be taken for a hole that a wheel goes in.
 */
const PORT = 2.5,
  LONG = [7, 5.5, 4, 3] as const;
/** How much plate there is between one opening and the next: each is let in with a slope to its edge. */
const BETWEEN = 2.5;
/** How far round everything that is seen through it an opening goes. */
const ROUND = 0.9;
/** How far off the top of a cake a hand's cherry may be and be seen to go on it. */
const NEAR = 0.4;
/** How far under the plate's face the chains run: the spring's deeper, so that the two can cross. */
export const UNDER_Z = [-8.9, -7, -7] as const;
/** How far down from the edge of a cloth the top of its pinion is seen. */
const PEEP = 5;
/** How far round the place where a slate's rim is taken hold of is seen, for some of the wheel that has hold of it to be. */
const HELD = 3.4;
/** How far a slate goes round, in degrees, from where the chalk is on it to where it is wiped, at the least. */
const SEEN = 250;
/** How far apart the points of a chain are that are asked about. */
const ALONG = 0.5;

/** How large a wheel is, by its teeth. */
export const radius = (teeth: number, scale: number) => reachOf(teeth, scale) * UNIT;

/** What there is of a belt of cakes. */
function cakesAt(level: Level, plan: Extract<RigPlan, { kind: 'cakes' }>): CakesSeat {
  const k = plan.scale,
    star = inWell(level, plan.star.at(-1)!.at),
    [x, y] = inWell(level, plan.belt.at(-1)!.at),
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
    drive: [x, y],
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
    signals: Point[] = [],
    middles: Point[] = [];
  const under = halves(plan).map(([first], i): Under => {
    const half = i as Under['half'];
    return {
      from: holeAt(level, half ? level.dials[half - 1].hole : 0),
      to: inWell(level, first.at),
      teeth: [first.from, first.to],
      half,
    };
  });
  let cakes: CakesSeat | null = null;
  if (plan.kind === 'cakes') {
    cakes = cakesAt(level, plan);
    const { star, reach, top, start, end, oven, crate, spout } = cakes,
      out = radius(plan.sprocket, scale) + ROUND_IT * scale,
      tall = (CAKE.tall + 2 * CAKE.cherry) * scale,
      // the upper run of the belt is seen, and what it goes round is not
      foot = 2.2 * ROUND_IT * scale;
    boxes.push(oven, crate, spout, {
      x: (start + end) / 2,
      y: top + (tall - foot) / 2,
      w: Math.abs(end - start) + 2 * out,
      h: tall + foot,
    });
    rounds.push({ x: star[0], y: star[1], r: reach + CAKE.cherry * 1.4 * scale });
  } else if (isStage(plan)) {
    const [x, y] = inWell(level, plan.at);
    boxes.push({
      x,
      y: y + ((STAGE.top + STAGE.foot) / 2) * scale,
      w: STAGE.w * scale,
      h: (STAGE.top - STAGE.foot) * scale,
    });
  } else if (isDrawn(plan)) {
    const [x, y] = inWell(level, plan.at);
    middles.push([x, y]);
    if (plan.kind === 'slate') {
      rounds.push({ x, y, r: SLATE.hoop * scale });
      // where the teeth of the wheel that turns it are in its own
      const [[u, v]] = holdOf(plan),
        out = SLATE.hoop / Math.hypot(u, v);
      rounds.push({ x: x + u * out * scale, y: y + v * out * scale, r: HELD * scale });
    } else {
      boxes.push({ x, y, w: plan.wide * scale, h: plan.tall * scale });
      // the top of the pinion, where its teeth are in the cloth's
      rounds.push({ x: x + plan.along * scale, y: y - (plan.tall / 2) * scale, r: PEEP * scale });
    }
  } else {
    const ring = plan.red.at(-1)!,
      [ax, ay] = inWell(level, ring.at),
      [bx, by] = inWell(level, plan.blue.at(-1)!.at),
      apart = Math.hypot(bx - ax, by - ay),
      lawn = radius(ring.to, scale) - LAWN * scale,
      out = lawn + SIGNAL * scale,
      // in the notch on each side, just clear of both lawns
      up = Math.sqrt(out * out - (apart / 2) ** 2) / apart;
    middles.push([ax, ay], [bx, by]);
    rounds.push({ x: ax, y: ay, r: lawn }, { x: bx, y: by, r: lawn });
    for (const side of [-1, 1]) {
      const x = (ax + bx) / 2 - side * (by - ay) * up,
        y = (ay + by) / 2 + side * (bx - ax) * up;
      signals.push([x, y]);
      rounds.push({ x, y, r: SIGNAL * scale });
    }
  }
  const window = windowOf(level, plan, rounds, boxes);
  return { scale, cakes, rounds, boxes, signals, middles, under, window, ports: portsOf(level, scale, under, window) };
}

/** The opening that all of it is seen through: a stage's is its frame, and the others' goes round what there is. */
function windowOf(level: Level, plan: RigPlan, rounds: readonly Round[], boxes: readonly Box[]): Point[] {
  const { scale } = plan;
  if (isStage(plan)) {
    const [{ x, y, w, h }] = boxes;
    return roundRect(w - 1.6 * scale, h - 1.6 * scale, 2.2 * scale, 6).map(([u, v]): Point => [x + u, y + v]);
  }
  // its frame may come a little nearer to a wheel or a chain than what is seen in it
  const room = seen(level);
  return around([...rounds, ...boxes], ROUND, 9 * scale, (x, y) => room.round(x, y) + ROUND / 2);
}

/** The two runs of a chain round two wheels, each from the one to the other, by where it is seen on the plate's face. */
export function strands({ from, to, teeth, half }: Under, scale: number): (readonly [Point, Point])[] {
  const [ra, rb] = teeth.map((n) => radius(n, scale)),
    along = Math.atan2(to[1] - from[1], to[0] - from[0]),
    lean = Math.acos((ra - rb) / Math.hypot(to[0] - from[0], to[1] - from[1])),
    // what is under the plate is seen aslant, and so nearer the eye than it is
    nearer = UNDER_Z[half] * Math.tan(TILT);
  return [lean, -lean].map((a) => {
    const [c, s] = [Math.cos(along + a), Math.sin(along + a)];
    return [
      [from[0] + ra * c, from[1] + ra * s + nearer],
      [to[0] + rb * c, to[1] + rb * s + nearer],
    ];
  });
}

/** How long a port is; nought where there is none. */
const long = (port: Port | null) => (port ? Math.hypot(port.to[0] - port.from[0], port.to[1] - port.from[1]) : 0);

/**
 * The port over each chain: along one run of it, where nothing can ever be over it, and there as near the rig as it can be.
 * The one that is cut first has the better of it, so it is tried every way about for which leaves the shortest the longest.
 */
function portsOf(level: Level, scale: number, under: readonly Under[], window: readonly Point[]): (Port | null)[] {
  const room = seen(level, false);
  /** The nearest to the rig that there is room for, and the longest it can be, clear of the others. */
  const cut = (chain: Under, others: readonly (Port | null)[]): Port | null => {
    const open = (p: Point) =>
      room.round(...p) >= PORT &&
      beyond(window, ...p) >= PORT + BETWEEN &&
      others.every((other) => !other || fromLine(p, other.from, other.to) >= 2 * PORT + BETWEEN);
    let best: Port | null = null,
      least = Infinity;
    for (const length of LONG) {
      for (const [a, b] of strands(chain, scale)) {
        const all = Math.hypot(b[0] - a[0], b[1] - a[1]),
          at = (d: number): Point => [a[0] + ((b[0] - a[0]) * d) / all, a[1] + ((b[1] - a[1]) * d) / all];
        for (let d = all; d >= length; d -= ALONG) {
          if (![0, 0.25, 0.5, 0.75, 1].every((t) => open(at(d - t * length)))) continue;
          const [x, y] = at(d - length / 2),
            off = Math.hypot(x - chain.to[0], y - chain.to[1]);
          if (off < least) [best, least] = [{ from: at(d - length), to: at(d), r: PORT }, off];
          break;
        }
      }
      if (best) break;
    }
    return best;
  };
  let ports: (Port | null)[] = [],
    most = -1;
  for (const order of orders(under.length)) {
    const cuts: (Port | null)[] = under.map(() => null);
    for (const i of order) cuts[i] = cut(under[i], cuts);
    const worth = Math.min(...cuts.map(long));
    if (worth > most) [ports, most] = [cuts, worth];
  }
  return ports;
}

/** Every order that so many things can be taken in, beginning with the one they are in. */
const orders = (n: number): number[][] =>
  n === 0
    ? [[]]
    : orders(n - 1).flatMap((rest) =>
        Array.from({ length: n }, (_, at) => [...rest.slice(0, n - 1 - at), n - 1, ...rest.slice(n - 1 - at)]),
      );

/** The box that all of it fills, as it is seen. */
export function reach({ window }: Seat): Box {
  const xs = window.map(([x]) => x),
    ys = window.map(([, y]) => y),
    [left, right, foot, top] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return { x: (left + right) / 2, y: (foot + top) / 2, w: right - left, h: top - foot };
}

/** What is wrong with where a level's rig stands: nothing, where it has none. */
export function amiss(level: Level, room: Room = seen(level)): string[] {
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
    check(`round ${i} of the rig`, [[o.x, o.y], ...about(o)]);
  });
  at.boxes.forEach((o, i) => {
    check(`box ${i} of the rig`, edge(o));
  });
  // all of it is seen through the one opening
  if (at.rounds.flatMap(about).some((p) => beyond(at.window, ...p) > 0.1))
    out.push('the opening over the rig leaves some of it out');
  if (level.rig?.kind === 'slate') {
    // the wheels that turn it are out of sight but for where one has hold of it, and so all under the plate
    const { rim, scale, sponge, cranks } = level.rig,
      way = Math.sign(bedTurns(level.rig)),
      r = (fineR(rim.teeth) + 1) * scale,
      [mx, my] = at.middles[0];
    if (
      holdOf(level.rig).some(
        ([x, y]) =>
          Math.abs(mx + x * scale - PLATE.x) + r > PLATE.w / 2 || Math.abs(my + y * scale - PLATE.y) + r > PLATE.h / 2,
      )
    )
      out.push('a wheel that turns the slate comes out from under the plate');
    // a drawing is judged by a turn of it, and has to be there for most of one before it is wiped
    if (cranks.some(({ toward }) => ((((toward - sponge) * way) % 360) + 360) % 360 < SEEN))
      out.push('the sponge wipes the slate too soon after the chalk');
  }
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
  at.ports.forEach((port, i) => {
    if (!port) out.push(`the chain from the ${['spring', 'last wheel', 'other last wheel'][i]} is seen nowhere`);
  });
  return out;
}
