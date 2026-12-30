/**
 * What a level's rig is doing: the thing a plate is solved to bring into
 * step. The spring runs half of it from the start and the level's last wheel
 * the other half, so that what is wrong with the train is seen in what the
 * two halves do to each other. A belt of cakes goes under hands with
 * cherries; two trains go round rings that cross; two players share a stage,
 * which is `stage.ts`; a stamp comes down on a belt that has to stop for it,
 * which is `halts.ts`.
 *
 * It is told how far the spring has gone and how fast the last wheel goes for
 * it, and tells the game nothing. It takes no chance and makes nothing as it
 * goes. Three who keep time have a part for each of two last wheels, and are
 * `trio.ts`. The picture of it is `rigs.ts`, and where it stands is `seat.ts`.
 */
import { followChain, LINK } from './chain';
import {
  isCranked,
  isHalt,
  isStage,
  isTrio,
  isTurner,
  TRACK,
  turnsOf,
  type CakesPlan,
  type Level,
  type Point,
  type RigPlan,
  type Step,
  type TrainsPlan,
} from './level';
import type { Motion } from './motion';
import { TEETH } from './phase';
import { Draughtsman } from './draughtsman';
import { Drawing } from './drawing';
import { Bridge, type Going } from './bridge';
import { Fetch, type Dog } from './fetch';
import { Halt } from './halts';
import { Stage } from './stage';
import { lampLight } from './toy';
import { Trio } from './trio';
import { UNIT } from './view';
import { inWell } from './well';

const TURN = Math.PI * 2;
const mod = (v: number, by: number) => ((v % by) + by) % by;
/** Brought within half a turn either way. */
const round = (a: number) => a - Math.round(a / TURN) * TURN;

// ---- the gearing ----

/** The angle of a wheel of `m` teeth at `b` that puts a gap of it at a tooth of one of `n` at `a`, which stands at `angle`. */
export function meshed(a: Point, n: number, angle: number, b: Point, m: number): number {
  const across = Math.atan2(b[1] - a[1], b[0] - a[0]);
  return across + Math.PI + ((across - angle) * n - Math.PI) / m;
}

/** How far round each axle of a run is with the one it starts from at `angle`, written into `into`. */
export function alongRun(from: Point, run: readonly Step[], angle: number, into: number[] = []): number[] {
  let at = from,
    now = angle;
  for (let i = 0; i < run.length; i++) {
    const { by, from: n, to: m, at: next } = run[i];
    now = by === 'teeth' ? meshed(at, n, now, next, m) : followChain(at, n / TEETH, now, next, m / TEETH);
    into[i] = now;
    at = next;
  }
  return into;
}

/** The two halves of a rig are told the same: how far the spring has gone, never less than none; the last wheel's speed; and the time. */
export interface Told {
  readonly gone: number;
  readonly speed: number;
  /** The speed of the other last wheel, where a level has two. */
  readonly other?: number;
  /** How far the last wheel has really gone, which for one that jumps is not what its speed would have it, and is less than none where it goes the other way to the spring. */
  readonly turned: number;
  /** How many jumps it goes in to a turn of the spring, or none; and how far through a beat of them it is: see `Motion.beat`. */
  readonly jumps: number;
  readonly beat: number;
  readonly dt: number;
  readonly right: boolean;
  /** Whether each of the last wheels is right by itself, where a level has two. */
  readonly well: readonly [boolean, boolean];
  /** Whether it is lit, and so may be heard. */
  readonly lit: boolean;
  /** Whether it was found right, or less motion was asked for: there is no falling into step then, and it is there. */
  readonly atOnce: boolean;
  readonly calm: boolean;
}

// ---- the cakes ----

/** How wide and tall a cake is, and how large a cherry, where a wheel's size is ten and the rig's scale is one. */
export const CAKE = { wide: 9, tall: 5.2, cherry: 1.35 } as const;
/** How far off the middle of a cake a hand may be and leave its cherry on it, and how far off it still hits it, in cakes. */
const OVER = 0.12,
  HITS = 0.36;
/** How far past the lowest a hand can still put its cherry down, in hands: one that was not over a cake there may be soon after. */
const LATE = 0.3;
/** How far before the lowest a hand comes to the cherries, as a share of the way round. */
export const SPOUT = 1 / 4;
/** How soon the hands are over the cakes once they go together, and how soon a cake that was hit stands still. */
const EASE = 5;
/** How cherries fly, in the plate's units a second: the fastest, the kick of a cake, how high, and how they fall. */
const THROWN = 40,
  KICK = 7,
  UP = 22,
  FALL = 137,
  BOUNCE = 0.35;
const LOOSE = 14;

export interface Cake {
  id: number;
  /**
   * How far it is past the lowest that a hand comes, in cakes, and whether it is on the belt at all. The next to come on
   * and the last to go off have a place as well, for as far as from one cake to the next, though neither is on it.
   */
  past: number;
  live: boolean;
  topped: boolean;
  /** How long ago its cherry was let go. */
  laid: number;
  /** How hard it has just been hit, and which way: from 1 to nothing. */
  knock: number;
}
export interface Cherry {
  live: boolean;
  /** From under the star's axle the way the belt goes, and up from the belt. */
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Lying on the belt, and carried along with it. */
  down: boolean;
}

export class CakeBelt {
  /** Which way the cakes go: 1 to the right, -1 to the left. */
  readonly way: number;
  /** How far it is from one cake to the next, on the plate; and how far the belt runs before the star and past it, in cakes. */
  readonly pitch: number;
  readonly before: number;
  readonly after: number;
  readonly cakes: readonly Cake[];
  /** Whether each hand has a cherry: it takes one from the hopper, and has none from where it lets that go till it is there again. */
  readonly full: boolean[];
  /** How long it is since each took the one it has, since each was opened at its lowest, and since the hopper let one go. */
  readonly fed: number[];
  readonly gave: number[];
  poured = Infinity;
  readonly loose: readonly Cherry[];
  /** How many cakes have gone by, and how many hands, both the way the cakes go. A hand is lowest at a whole number. */
  gone = 0;
  hands = 0.5;
  /** Whether a cherry has just been put on. */
  rang = false;
  /** How many cakes go by to an angle of the spring's, and how many hands, to that and the last wheel's speed. */
  private readonly cakesTo: number;
  private readonly handsTo: number;
  private readonly scale: number;
  private next = 0;

  constructor(plan: CakesPlan) {
    const belt = turnsOf(plan.belt),
      star = turnsOf(plan.star);
    // the spring goes clockwise, and so the top of a belt that goes round as it does goes right
    this.way = Math.sign(belt.n);
    this.scale = plan.scale;
    this.pitch = plan.apart * LINK * plan.scale;
    this.cakesTo = (Math.abs(belt.n) / belt.d) * (plan.sprocket / (TURN * plan.apart));
    this.handsTo = -this.way * (star.n / star.d) * (plan.hands / TURN);
    const foot = plan.star.at(-1)!.at[0],
      drive = plan.belt.at(-1)!.at[0],
      ends = [drive, drive + (plan.long * LINK * plan.scale) / UNIT].map(
        (x) => ((x - foot) * this.way * UNIT) / this.pitch,
      );
    this.before = -Math.min(...ends);
    this.after = Math.max(...ends);
    this.cakes = Array.from({ length: Math.ceil(this.before + this.after) + 3 }, () => ({
      id: NaN,
      past: 0,
      live: false,
      topped: false,
      laid: Infinity,
      knock: 0,
    }));
    // those that have been by the hopper and not yet come to the lowest: a hand is lowest at its own number
    this.full = Array.from({ length: plan.hands }, (_, i) => i > this.hands && i <= this.hands + plan.hands * SPOUT);
    this.fed = Array<number>(plan.hands).fill(Infinity);
    this.gave = Array<number>(plan.hands).fill(Infinity);
    this.loose = Array.from({ length: LOOSE }, () => ({ live: false, x: 0, y: 0, vx: 0, vy: 0, down: false }));
    this.lay();
  }

  step({ gone, speed, dt, right, lit, atOnce, calm }: Told) {
    this.rang = false;
    const belt = this.cakesTo * gone,
      star = this.handsTo * speed * gone,
      from = this.hands;
    this.gone += belt;
    this.hands += star;
    if (right) {
      const off = this.hands - this.gone;
      this.hands -= (off - Math.round(off)) * (atOnce ? 1 : 1 - Math.exp(-EASE * dt));
    }
    this.lay();
    for (const cake of this.cakes) {
      cake.knock *= Math.exp(-EASE * dt);
      cake.laid += dt;
    }
    this.poured += dt;
    for (let i = 0; i < this.full.length; i++) {
      this.fed[i] += dt;
      this.gave[i] += dt;
    }

    const lo = Math.min(from, this.hands),
      hi = Math.max(from, this.hands),
      n = this.full.length,
      spout = n * SPOUT;
    for (let k = Math.floor(lo + spout) + 1; k <= hi + spout; k++) this.take(mod(k, n), calm);
    // how fast each goes, in the plate's units a second
    const pace = dt ? (belt * this.pitch) / dt : 0,
      sweep = dt ? (star * this.pitch) / dt : 0;
    if (right) {
      for (let i = 0; i < n; i++) if (this.full[i]) this.give(i, mod(this.hands - i, n), lit);
    } else for (let k = Math.floor(lo) + 1; k <= hi; k++) this.lowest(mod(k, n), calm, sweep, pace);

    this.fly(dt, pace);
  }

  /** A hand goes by the hopper, and has a cherry of it where it had none. It falls there, but not where less motion was asked for. */
  private take(hand: number, calm: boolean) {
    if (this.full[hand]) return;
    this.full[hand] = true;
    if (!calm) this.fed[hand] = this.poured = 0;
  }

  /** A hand that goes along with the cakes is so far past its lowest. It is opened where there is a cake under it, and keeps hold where there is none. */
  private give(hand: number, past: number, lit: boolean) {
    if (past > LATE) return;
    for (const cake of this.cakes) {
      if (cake.topped || Math.abs(cake.past - past) > OVER) continue;
      this.full[hand] = false;
      this.gave[hand] = cake.laid = 0;
      cake.topped = true;
      this.rang = lit;
      return;
    }
  }

  /** A hand that does not is at its lowest, and is opened: its cherry is knocked off the cake there, or drops. */
  private lowest(hand: number, calm: boolean, sweep: number, pace: number) {
    this.gave[hand] = 0;
    if (!this.full[hand]) return;
    this.full[hand] = false;
    let under: Cake | null = null;
    for (const cake of this.cakes) if (cake.live && Math.abs(cake.past) < HITS) under = cake;
    const way = Math.sign(sweep - pace) || 1;
    if (under) under.knock = way;
    if (calm) return;
    const cherry = this.loose[(this.next = (this.next + 1) % this.loose.length)],
      thrown = Math.max(-THROWN, Math.min(THROWN, sweep));
    cherry.live = true;
    cherry.down = false;
    cherry.x = 0;
    cherry.y = (CAKE.tall + CAKE.cherry) * this.scale;
    cherry.vx = under ? thrown + way * KICK : thrown / 2;
    cherry.vy = under ? UP : 0;
  }

  private fly(dt: number, pace: number) {
    const floor = CAKE.cherry * this.scale;
    for (const c of this.loose) {
      if (!c.live) continue;
      if (c.down) c.x += pace * dt;
      else {
        c.vy -= FALL * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        if (c.y <= floor && c.vy < 0) {
          c.y = floor;
          c.down = c.vy > -UP;
          c.vy *= -BOUNCE;
          c.vx /= 2;
        }
      }
      if (c.x < -this.before * this.pitch || c.x > this.after * this.pitch) c.live = false;
    }
  }

  /** Where every cake is. One that has gone off the end, and as far again as to the next, is the last of those to come on. */
  private lay() {
    const { cakes, gone } = this,
      n = cakes.length,
      first = Math.ceil(gone - this.after - 1);
    for (let i = 0; i < n; i++) {
      const cake = cakes[i],
        id = first + mod(i - first, n);
      if (cake.id !== id) {
        cake.id = id;
        cake.topped = false;
        cake.laid = Infinity;
        cake.knock = 0;
      }
      cake.past = gone - id;
      cake.live = cake.past >= -this.before && cake.past <= this.after;
    }
  }
}

// ---- the trains ----

/** How many cars there are to a train, and how long each is, as an angle of its ring's rails. */
export const CARS = 3,
  CAR = 0.33;
/** How far from the middle of a crossing the middle of a train is when all of it is clear, and how much longer one that has stopped waits. */
const CLEAR = (CARS * CAR) / 2 + 0.2,
  SPARE = 0.08;
/**
 * A signal is worked by the red train, and lets the blue one go while the red has this far to come to the crossing, or
 * this much either side of it. At any speed but the right one the blue is let into one crossing and comes to the next
 * too soon or too late: were it only kept clear of the red, there are speeds at which it would never have to stop.
 */
const GREEN = TURN / 2 + CLEAR,
  EITHER = 0.3;
/**
 * Once its ring goes as it should, the blue train hurries round to where it is let into every crossing: this many times
 * as fast at the most, and the less the nearer it is. Where that is the nearer way it dawdles, and is come up with: a
 * train that stood and waited on a plate that is solved would look as wrong as before.
 */
const HURRY = 4,
  DAWDLE = 0.25,
  CATCH = 3,
  AHEAD = TURN / 2;
/** The furthest a train goes in one piece of a step, as an angle. */
const PIECE = 0.03;
/** Under this is rounding. */
const HAIR = 1e-9;
/** How often steam is let out by a train that is held, and how long it is seen. */
const PUFF = 0.22;
export const PUFFS = 5,
  PUFF_LASTS = 0.9;

export class TwoTrains {
  /** The middles of the two rings on the plate, how far out the rails are, and which way it is from the red's to the blue's. */
  readonly middles: readonly [Point, Point];
  readonly rails: number;
  readonly tilt: number;
  /** Which way each train goes, and so which way its engine is; and the way the blue one is going now, or 0. */
  readonly ways: readonly [red: number, blue: number];
  going = 0;
  /** How far round its ring the middle of each train is, from +x. */
  red: number;
  blue: number;
  /** Which crossing the blue train is stopped at, or -1. */
  stopped = -1;
  /** Whether the blue train has just come round. */
  rang = false;
  readonly puffs = Array.from({ length: PUFFS }, () => ({ age: Infinity, x: 0, y: 0 }));
  /** Where the crossings are round the red ring, and round the blue. */
  private readonly onRed: readonly [number, number];
  private readonly onBlue: readonly [number, number];
  private readonly redTo: number;
  private readonly blueTo: number;
  /** The crossing the blue train is in, or -1, and how fast it came to it, for each angle of the spring's. */
  private inside = -1;
  private came = 0;
  /** The crossing it was stopped at as the last step ended, or -1. */
  private held = -1;
  private sincePuff = 0;
  /** Whether its ring goes as it should. */
  private right = false;

  constructor(plan: TrainsPlan, level: Level) {
    const [a, b] = [plan.red, plan.blue].map((run) => inWell(level, run.at(-1)!.at));
    this.middles = [a, b];
    this.tilt = Math.atan2(b[1] - a[1], b[0] - a[0]);
    this.rails = (plan.red.at(-1)!.to / TEETH) * plan.scale * UNIT * TRACK;
    const cross = Math.acos(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 / this.rails);
    this.onRed = [this.tilt - cross, this.tilt + cross];
    this.onBlue = [this.tilt + Math.PI + cross, this.tilt + Math.PI - cross];
    const red = turnsOf(plan.red),
      blue = turnsOf(plan.blue);
    // the spring goes clockwise, which is down
    this.redTo = -red.n / red.d;
    this.blueTo = -blue.n / blue.d;
    this.ways = [Math.sign(this.redTo), Math.sign(this.blueTo * level.dials[0].want.n)];
    this.red = this.tilt + Math.PI;
    this.blue = this.tilt;
  }

  step({ gone, speed, dt, right, lit, atOnce, calm }: Told) {
    this.rang = false;
    this.right = right;
    const ring = this.blueTo * speed;
    if (right && atOnce) {
      this.blue += this.ways[1] * this.behind();
      this.stopped = this.held = -1;
      // where that is the middle of a crossing it is as much in it as one that came there, and has to go on out of it
      this.inside = this.onBlue.findIndex((at) => Math.abs(round(at - this.blue)) < CLEAR);
      this.came = ring;
    }
    // by pieces small enough that a train is never through a crossing and in the next in one of them
    const pieces = Math.ceil((gone * Math.max(Math.abs(ring) * (right ? HURRY : 1), Math.abs(this.came))) / PIECE);
    if (gone) this.stopped = -1;
    if (!pieces) {
      this.red += this.redTo * gone;
      this.going = 0;
    }
    for (let i = 0; i < pieces; i++) {
      this.red += (this.redTo * gone) / pieces;
      this.go(ring, gone / pieces, lit);
    }
    if (gone) this.held = this.stopped;
    this.steam(dt, calm);
  }

  /** The blue train on by its ring's turning, or less where it is held, or more where it has to get out of the way. */
  private go(turning: number, gone: number, lit: boolean) {
    const ring = this.right ? this.catching(turning, gone) : turning;
    // one that is in a crossing goes on out of it at the least as fast as it came, whatever its ring does, since the
    // red does not wait
    const rate = this.inside >= 0 && ring * Math.sign(this.came) < Math.abs(this.came) ? this.came : ring;
    this.going = Math.sign(rate);
    if (!rate) return;
    let on = Math.abs(rate) * gone;
    this.stopped = -1;
    if (this.inside < 0)
      for (let i = 0; i < 2; i++) {
        const line = mod((this.onBlue[i] - this.blue) * this.going, TURN) - CLEAR;
        if (line < -HAIR || line > on) continue;
        if (this.mayGo(i, Math.abs(rate))) {
          this.inside = i;
          this.came = rate;
        } else {
          on = Math.max(0, line);
          this.stopped = i;
        }
      }
    const was = this.blue;
    this.blue += on * this.going;
    if (this.inside >= 0 && Math.abs(round(this.onBlue[this.inside] - this.blue)) >= CLEAR) {
      const past = round(this.blue - this.onBlue[this.inside]) * this.going > 0;
      if (past) this.inside = -1;
    }
    // it is heard as it comes by the far side, where there is no crossing
    if (lit && Math.floor((was - this.tilt) / TURN) !== Math.floor((this.blue - this.tilt) / TURN)) this.rang = true;
  }

  /** How far the red train has to go to the middle of a crossing. */
  private toCome(i: number): number {
    return mod((this.onRed[i] - this.red) * this.ways[0], TURN);
  }

  /** How far on the blue train should be to come to every crossing as its signal goes green: less than none where it is ahead. */
  private behind(): number {
    const line = mod((this.onBlue[0] - this.blue) * this.ways[1], TURN) - CLEAR,
      on = mod(GREEN - this.toCome(0) + line, TURN);
    return on > TURN - AHEAD ? on - TURN : on;
  }

  /** How fast it goes to be where it should, for each angle of the spring's, where its ring goes at this rate. */
  private catching(ring: number, gone: number): number {
    const behind = this.behind(),
      rate = Math.abs(ring);
    // the last of it in one piece, so that it is there and not nearly
    if (Math.abs(behind) < rate * gone * 0.5) return ring + (Math.sign(ring) * behind) / gone;
    return Math.sign(ring) * rate * Math.min(HURRY, Math.max(DAWDLE, 1 + CATCH * behind));
  }

  /** Whether the signal at a crossing is green. */
  green(i: number): boolean {
    return this.inside === i || Math.abs(this.toCome(i) - GREEN) <= EITHER;
  }

  /** Whether the blue train may go into a crossing: it has the signal, and at this rate is through before the red comes. */
  private mayGo(i: number, rate: number): boolean {
    const far = this.toCome(i);
    // one that hurries goes by the red train itself and not by the signal
    if (this.right) return far < TURN - CLEAR && (far - CLEAR) / Math.abs(this.redTo) > (2 * CLEAR) / rate;
    // one that has stopped waits a little longer than would have stopped it, or it would stop again at a hair
    if (Math.abs(far - GREEN) > EITHER - (this.held === i ? SPARE : 0)) return false;
    return (far - CLEAR) / Math.abs(this.redTo) > (2 * CLEAR) / rate;
  }

  private steam(dt: number, calm: boolean) {
    for (const p of this.puffs) p.age += dt;
    this.sincePuff += dt;
    if (calm || this.stopped < 0 || this.sincePuff < PUFF) return;
    this.sincePuff = 0;
    let oldest = this.puffs[0];
    for (const p of this.puffs) if (p.age > oldest.age) oldest = p;
    const a = this.blue + this.ways[1] * CAR;
    oldest.age = 0;
    oldest.x = this.middles[1][0] + this.rails * Math.cos(a);
    oldest.y = this.middles[1][1] + this.rails * Math.sin(a);
  }

  /** How near the middles of any two cars of the two trains are, as a share of the length of one. */
  apart(): number {
    let near = Infinity;
    const [[ax, ay], [bx, by]] = this.middles;
    for (let i = 0; i < CARS; i++)
      for (let j = 0; j < CARS; j++) {
        const a = this.red + (i - (CARS - 1) / 2) * CAR,
          b = this.blue + (j - (CARS - 1) / 2) * CAR;
        near = Math.min(
          near,
          Math.hypot(
            ax - bx + this.rails * (Math.cos(a) - Math.cos(b)),
            ay - by + this.rails * (Math.sin(a) - Math.sin(b)),
          ),
        );
      }
    return near / (CAR * this.rails);
  }
}

// ---- the open level's ----

export class Rig {
  /** Less motion was asked for: it goes, since it is the game, and nothing flies or puffs. */
  calm = false;
  cakes: CakeBelt | null = null;
  trains: TwoTrains | null = null;
  stage: Stage | null = null;
  halt: Halt | null = null;
  fetch: Fetch | null = null;
  bridge: Bridge | null = null;
  trio: Trio | null = null;
  drawing: Drawing | null = null;
  draughtsman: Draughtsman | null = null;
  /** Which it is, or null where the level has none. */
  kind: RigPlan['kind'] | null = null;
  /** How bright its lamps are, from 0 to 1. */
  lamps = 0;
  /** Where the game has the dog, on a level that has one. */
  dog: Dog | null = null;
  /** Where the spring was, and the last wheel. */
  private was = NaN;
  private stood = NaN;
  /** Where the other last wheel was; and how each of two goes, for what has both to bring right by jumps. */
  private stood2 = NaN;
  private readonly both: readonly [Going, Going] = [
    { turned: 0, speed: 0, jumps: 0, beat: 0 },
    { turned: 0, speed: 0, jumps: 0, beat: 0 },
  ];
  private readonly well: [boolean, boolean] = [false, false];
  private readonly told: { -readonly [K in keyof Told]: Told[K] } = {
    gone: 0,
    speed: 0,
    other: 0,
    turned: 0,
    jumps: 0,
    beat: 0,
    dt: 0,
    right: false,
    well: this.well,
    lit: false,
    atOnce: false,
    calm: false,
  };

  /** Another plate is before it, with this rig or none. */
  opened(level: Level) {
    const { rig } = level;
    this.cakes = rig?.kind === 'cakes' ? new CakeBelt(rig) : null;
    this.trains = rig?.kind === 'trains' ? new TwoTrains(rig, level) : null;
    this.stage = rig && isStage(rig) ? new Stage(rig, level) : null;
    this.halt = rig && isHalt(rig) ? new Halt(rig, level.dials[0].want) : null;
    this.bridge = rig && isTurner(rig) ? new Bridge(level.dials, rig.ways[0], rig.kind) : null;
    this.fetch = rig?.kind === 'fetch' ? new Fetch(rig, level.dials[0].want) : null;
    this.trio = rig && isTrio(rig) ? new Trio(rig, level) : null;
    this.drawing = rig && isCranked(rig) ? new Drawing(rig, level) : null;
    this.draughtsman = rig?.kind === 'draughtsman' ? new Draughtsman(rig, level) : null;
    this.kind = rig?.kind ?? null;
    this.lamps = 0;
    this.was = this.stood = this.stood2 = NaN;
  }

  /** Whether it has just done what it is for, and is to be heard. */
  get rang(): boolean {
    return !!(
      this.cakes ??
      this.trains ??
      this.stage ??
      this.halt ??
      this.fetch ??
      this.bridge ??
      this.trio ??
      this.drawing ??
      this.draughtsman
    )?.rang;
  }

  /** Its light, so long after the plate came right: -1 where it is not. */
  light(solvedFor: number) {
    this.lamps = this.kind ? lampLight(solvedFor) : 0;
  }

  /** Goes on as the plate does. */
  watch(dt: number, motion: Motion, solvedFor: number, dog: Dog | null = null) {
    this.dog = dog;
    for (let i = 0; i < 2; i++) this.well[i] = i < motion.dials.length && motion.reading(i) === 'right';
    this.step(
      dt,
      motion.spring,
      motion.turning(0),
      solvedFor,
      motion.turning(1),
      motion.dials[0].hand,
      motion.jumpsOf(0),
      motion.beat,
    );
    if (this.bridge) this.cross(this.bridge, motion);
  }

  /** Two rows that take turns go on, each as its own last wheel does. */
  private cross(bridge: Bridge, motion: Motion) {
    const { both, told } = this,
      hand = motion.dials[1].hand,
      speed = motion.turning(1),
      most = 2 * Math.abs(speed) * told.gone,
      [first, second] = both;
    first.turned = told.turned;
    first.speed = told.speed;
    first.jumps = told.jumps;
    // whichever stepper it is that turns it, which is the second of them where that went on first
    first.beat = motion.beatOf(0);
    second.turned = Number.isNaN(this.stood2) ? 0 : Math.max(-most, Math.min(most, this.stood2 - hand));
    this.stood2 = hand;
    second.speed = speed;
    second.jumps = motion.jumpsOf(1);
    second.beat = motion.beatOf(1);
    bridge.step(both, told);
  }

  /**
   * How far round the spring is now, how fast the last wheel goes for it, how long the plate has stood solved, and how fast the
   * other last wheel goes, where there are two. The rest is of a last wheel that
   * may go by jumps: how far round it is, how many of them there are to a turn of the spring, and how far through a beat it is.
   */
  step(dt: number, spring: number, speed: number, solvedFor: number, other = 0, hand = NaN, jumps = 0, beat = 0) {
    this.light(solvedFor);
    const { told } = this;
    // the spring only ever goes down: where it has come back up, a plate has been put back as it was, which is no turning
    told.gone = Number.isNaN(this.was) ? 0 : Math.max(0, this.was - spring);
    this.was = spring;
    // a plate that has been put back as it was has its wheels where they would have been by now, which is no turning either
    const most = 2 * Math.abs(speed) * told.gone;
    told.turned =
      Number.isNaN(this.stood) || Number.isNaN(hand) ? 0 : Math.max(-most, Math.min(most, this.stood - hand));
    this.stood = hand;
    told.speed = speed;
    told.jumps = jumps;
    told.beat = beat;
    told.other = other;
    told.dt = dt;
    told.right = solvedFor >= 0;
    told.lit = this.lamps === 1;
    told.atOnce = solvedFor === Infinity;
    told.calm = this.calm;
    this.cakes?.step(told);
    this.trains?.step(told);
    this.stage?.step(told);
    this.halt?.step(told);
    if (this.dog) this.fetch?.step(told, this.dog);
    this.trio?.step(told);
    this.drawing?.step(told);
    this.draughtsman?.step(told);
  }
}
