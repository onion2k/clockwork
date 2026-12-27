/**
 * What a drawing machine is doing: a slate that goes round under a crank with
 * chalk in it, or a cloth that goes by under one. The spring turns what is
 * drawn on, and a last wheel each crank, so that the speed of that wheel is
 * the drawing. What the right speed would draw is painted there already, and
 * is laid afresh under the chalk whenever the train is changed, so that a
 * right wheel keeps to it from the first and a wrong one is seen to leave it.
 *
 * A sponge goes over the slate until the plate is right. Then it is lifted,
 * the slate is drawn on afresh, and the drawing is left as it is.
 *
 * What is drawn on may be a bed of sand, and the chalk a rake. What the right speed
 * rakes is pressed there, and stones stand where it leaves room, so none of that
 * can be moved for the rake: it is lifted, and its crank comes round, to where it
 * is to begin. A wrong one comes to a stone in the end, and is lifted over it. Which stones a rake has been all the way up on
 * since the train was changed is kept, for where there is no pattern that is what says a wheel is wrong.
 *
 * Lengths are in the rig's own measure. The picture of it is in `machines`.
 */
import {
  armOf,
  bedTurns,
  CASE,
  crankTurns,
  loopsOf,
  pinionR,
  type Crank,
  type CrankedPlan,
  type Garden,
  type Level,
  type Pen,
  type Point,
  type Stone,
} from './level';
import type { Told } from './rig';
import { fromLine } from './room';

const TURN = Math.PI * 2;
const mod = (v: number, by: number) => ((v % by) + by) % by;
/** Brought within half of `by` either way. */
const near = (v: number, by: number) => v - Math.round(v / by) * by;

/** The longest one mark of the chalk is, and the most a crank goes round in it: it is as fine as a hair, and any corner in it is seen. */
const LONG = 1.1,
  BEND = 0.2;
/** How long the lines of a train that has been changed take to be gone, in seconds, and how bright they are as they begin to. */
export const SMUDGED = 1.1,
  DULL = 0.45;
/** How fast what is painted comes round to where the chalk is, and the sponge comes down or goes up. */
const LAID = 9,
  LIFTS = 4;
/** How near a crank has to have come round to where its rake begins for that to be let down, as an angle. */
const ROUND = 0.004;
/** How far onto a stone a rake has to be to be all the way up. */
const CLIMBS = 1.4;
/** How far a rake goes in coming most of the way round to point where it is drawn. */
const TRAILS = 0.7;
/** How much longer than the right one a drawing can be and all of it be kept: what is longer loses its oldest. */
const SPARE = 1.2,
  MOST = 2400;

/** How near a line of chalk has to go by one that is painted to be taken for lying on it, in the world's units. */
const TAKEN = 1.15;

/** How far into the case at the end of a cloth a mark is kept. */
const PAST = 1;

/** Marks of chalk, in a ring: the newest takes the place of the oldest where there is no more room. */
export class Marks {
  readonly x: Float64Array;
  readonly y: Float64Array;
  /** Which way each lies, how long it is, and how far what is drawn on will have gone when it is wiped or out of sight. */
  readonly along: Float64Array;
  readonly long: Float64Array;
  readonly ends: Float64Array;
  /** Which of the crank's pens drew it, and in which of its lines. */
  readonly pen: Uint8Array;
  readonly line: Int32Array;
  private next = 0;
  /** The oldest of them, which the rest come after in their order. */
  get oldest(): number {
    return this.next;
  }
  constructor(readonly most: number) {
    [this.x, this.y, this.along, this.long] = [0, 1, 2, 3].map(() => new Float64Array(most));
    this.ends = new Float64Array(most).fill(-Infinity);
    this.pen = new Uint8Array(most);
    this.line = new Int32Array(most);
  }
  add(x0: number, y0: number, x1: number, y1: number, ends: number, pen: number, line: number) {
    const i = this.next;
    this.next = (i + 1) % this.most;
    this.x[i] = (x0 + x1) / 2;
    this.y[i] = (y0 + y1) / 2;
    this.along[i] = Math.atan2(y1 - y0, x1 - x0);
    this.long[i] = Math.hypot(x1 - x0, y1 - y0);
    this.ends[i] = ends;
    this.pen[i] = pen;
    this.line[i] = line;
  }
}

const NO_GARDEN: Pick<Garden, 'stones'> = { stones: [] };

/** One crank, its chalks, and the lines they have drawn. */
export class Swung {
  /** How far round it is. */
  angle = 0;
  /** How far round the slate, or along the cloth, what is painted for it lies, and where it is on its way to. */
  laid = 0;
  to = 0;
  /** Which line it is on, and how long since the last one was left, in seconds. */
  line = 0;
  since = Infinity;
  /** How fast its last wheel went for the spring. */
  speed = NaN;
  /** How much further it has to come round for its rake to be where it begins, as an angle: it is off the sand until then. */
  slip = 0;
  readonly marks: Marks;
  /** The crank's axle, and the way its arm comes in as an angle. */
  readonly axle: Point;
  readonly toward: number;
  /** Where each of its pens last left off. */
  readonly tips: { x: number; y: number; at: number }[];
  /** Which way a rake at each points, as an angle where the machine stands: it hangs by a pin, and is drawn round after that. */
  readonly ways: number[];

  constructor(
    readonly plan: Crank,
    readonly bed: Bed,
    /**
     * How far round it goes, where its wheel is right, for each unit of what is drawn on: for a slate, how many times to
     * a turn, which is whole, and more than none where the two go the same way; for a cloth, by its angle.
     */
    readonly loops: number,
  ) {
    this.axle = armOf(bed.plan, plan)[0];
    this.toward = (plan.toward * Math.PI) / 180;
    this.tips = plan.pens.map(() => ({ x: NaN, y: NaN, at: 0 }));
    this.ways = plan.pens.map(() => 0);
    let all = 0;
    for (const pen of plan.pens)
      for (let i = 0, was = this.painted(pen, 0); i < 720; i++) {
        const now = this.painted(pen, ((i + 1) / 720) * bed.seen);
        // a mark is no shorter than half the longest, or the crank goes round half of the most in it
        all += Math.max(Math.hypot(now[0] - was[0], now[1] - was[1]) / LONG, (Math.abs(loops) * bed.seen) / 720 / BEND);
        was = now;
      }
    this.marks = new Marks(Math.min(MOST, Math.ceil(2 * all * SPARE) + 8));
  }

  // How far what is drawn on has gone is less than nought, from here to the end of this, for a slate that goes anticlockwise.

  /** What the right speed draws, as it is painted: where a pen is once what is drawn on has gone this far. */
  painted({ swing, across }: Pen, gone: number): Point {
    const half = across ? Math.PI : 0,
      { out } = this.plan;
    if (!this.bed.round) {
      const a = this.loops * gone + half;
      return [swing * Math.cos(a) - gone, swing * Math.sin(a)];
    }
    const a = (1 - this.loops) * gone + half;
    return [out * Math.cos(gone) + swing * Math.cos(a), out * Math.sin(gone) + swing * Math.sin(a)];
  }

  /** Where a pen is on what is drawn on, when that has gone this far: the slate clockwise, as the spring goes, and the cloth to the right. */
  tip({ swing, across }: Pen, gone: number, angle: number): Point {
    const a = angle + (across ? Math.PI : 0),
      [x, y] = this.axle;
    if (!this.bed.round) return [x + swing * Math.cos(a) - gone, swing * Math.sin(a)];
    const c = Math.cos(gone),
      s = Math.sin(gone),
      px = x + swing * Math.cos(a),
      py = y + swing * Math.sin(a);
    return [px * c - py * s, px * s + py * c];
  }

  /** After how much the painting is the same again: a loop of it. */
  get again(): number {
    return TURN / Math.abs(this.loops);
  }

  /** After how much of a long bed its stones are the same again: every other loop, so that no two running are alike. */
  get stones(): number {
    return 2 * this.again;
  }

  /** Where the painting has to lie to be under the chalk now. */
  private under(gone: number): number {
    if (this.bed.round) return gone + this.toward + (this.angle - this.toward) / this.loops;
    return this.axle[0] - gone + this.angle / this.loops;
  }

  /** How far a chalk is off what is painted, now: nought, as long as its wheel is right. */
  off(gone: number): number {
    const by = near(this.under(gone) - this.to, this.again) * Math.abs(this.loops);
    return Math.max(...this.plan.pens.map(({ swing }) => 2 * swing * Math.abs(Math.sin(by / 2))));
  }

  /** The train is another, or is right: the chalk begins again, on what is painted. */
  begin(gone: number, atOnce: boolean) {
    this.line++;
    this.since = 0;
    if (this.bed.plan.garden) {
      // what is pressed in the sand stays where the stones are, and it is the crank that comes round to it, if anything turns that
      this.slip = this.speed ? near(-this.under(gone), this.again) * this.loops : 0;
      if (atOnce) this.come(gone, Infinity);
    } else {
      this.to = this.under(gone);
      this.laid = atOnce ? this.to : this.to + near(this.laid - this.to, this.again);
    }
    this.bed.over.fill(false);
    this.rest(gone);
  }
  /** Its pens are put down where they are now. */
  private rest(gone: number) {
    for (let i = 0; i < this.tips.length; i++) {
      const tip = this.tips[i];
      [tip.x, tip.y] = this.tip(this.plan.pens[i], gone, this.angle);
      tip.at = this.angle;
    }
  }
  /** Round toward where its rake begins, for so long. */
  come(gone: number, dt: number) {
    if (!this.slip) return;
    const by = Math.abs(this.slip) < ROUND ? this.slip : this.slip * (1 - Math.exp(-LAID * dt));
    this.angle += by;
    this.slip -= by;
    this.rest(gone);
  }

  /** How far a rake is lifted, from 0 on the sand to 1: all the way as its crank comes round, and over a stone. */
  up(pen: Pen, gone: number): number {
    return Math.max(Math.min(1, 3 * Math.abs(this.slip)), this.onto(pen, ...this.tip(pen, gone, this.angle)));
  }
  /** How far onto a stone a rake is that is here on what is drawn on, from 0 where it is on none to 1. */
  private onto(pen: Pen, x: number, y: number): number {
    const { stones } = this.bed.plan.garden ?? NO_GARDEN;
    let onto = 0;
    for (const stone of stones) onto = Math.max(onto, this.climbed(stone, pen, x, y));
    return Math.min(1, onto);
  }
  /** How much of the way up this stone a rake is that is here: less than nought clear of it, and 1 or more all the way. */
  private climbed(stone: Stone, { wide }: Pen, x: number, y: number): number {
    // a bed that goes by has the same stones in it again and again
    const along = this.bed.round ? x - stone.x : near(x - stone.x, this.stones);
    return (stone.r + wide / 2 - Math.hypot(along, y - stone.y)) / CLIMBS;
  }
  /**
   * Whether a rake that is here on what is drawn on is all the way up on a stone, and every stone it is up on is marked in
   * `over`. What the game marks and what the levels gate asks are both this, so that the two cannot disagree.
   */
  mounted(pen: Pen, x: number, y: number, over?: boolean[]): boolean {
    const { stones } = this.bed.plan.garden ?? NO_GARDEN;
    let up = false;
    for (let i = 0; i < stones.length; i++) {
      if (this.climbed(stones[i], pen, x, y) < 1) continue;
      up = true;
      if (over) over[i] = true;
    }
    return up;
  }

  /**
   * So much further on, of what is drawn on and of the crank, with a line drawn all the way; and with the stones it is up on
   * marked in `over`, where there is anyone to have been wrong.
   */
  go(gone: number, by: number, turn: number, drawing: boolean, over: boolean[] | null) {
    const drawn = drawing && !this.slip,
      from = this.angle,
      { out, pens } = this.plan;
    for (let i = 0; i < pens.length; i++) {
      const pen = pens[i],
        tip = this.tips[i],
        long = this.bed.round ? out * Math.abs(by) + pen.swing * Math.abs(turn + by) : by + pen.swing * Math.abs(turn),
        n = Math.max(1, Math.ceil(Math.max((2 * long) / LONG, (2 * Math.abs(turn)) / BEND)));
      for (let k = 1; drawn && k <= n; k++) {
        const at = from + (turn * k) / n,
          now = gone + (by * k) / n,
          [x, y] = this.tip(pen, now, at);
        // a crank that stands while the bed goes round under it is up on them too, and nobody has done anything wrong
        if (over && this.speed) this.mounted(pen, x, y, over);
        if (Math.hypot(x - tip.x, y - tip.y) < LONG / 2 && Math.abs(at - tip.at) < BEND / 2) continue;
        const way = Math.atan2(y - tip.y, x - tip.x) - (this.bed.round ? now : 0);
        this.ways[i] += near(way - this.ways[i], TURN) * (1 - Math.exp(-Math.hypot(x - tip.x, y - tip.y) / TRAILS));
        // a rake that is on a stone is on no sand
        if (!this.onto(pen, x, y)) this.marks.add(tip.x, tip.y, x, y, this.bed.ends(x, y, now), i, this.line);
        tip.x = x;
        tip.y = y;
        tip.at = at;
      }
    }
    this.angle = from + turn;
  }
}

/** What is drawn on. */
export interface Bed {
  readonly plan: CrankedPlan;
  readonly round: boolean;
  /** How far it goes from where a line is begun to where it is whole: a turn, or as far as the cloth is seen past the crank. */
  readonly seen: number;
  /** For each stone there is, whether a wrong rake has been all the way up on it since the train was changed. */
  readonly over: boolean[];
  /** How far it will have gone, whichever way that is, when a mark that is made here with it `at` is wiped, or is out of sight. */
  ends(x: number, y: number, at: number): number;
}

export class Drawing implements Bed {
  readonly round: boolean;
  readonly seen: number;
  /** How far the slate has gone round, whichever way it goes, or the cloth along. */
  gone = 0;
  /** Which way the slate goes: 1 as the spring does, and -1 the other. A cloth goes only the one. */
  private readonly way: number;
  readonly cranks: readonly Swung[];
  readonly over: boolean[];
  /** How far the sponge is lifted, from 0 to 1. */
  lifted = 0;
  /** How much of the drawing that is to stay is made, from 0 to 1; and how long since it was finished, in seconds, or -1. */
  done = 0;
  finished = -1;
  /** Whether it was finished just now, and is to be heard. */
  rang = false;
  /** Where it was when the plate came right, or NaN where it is not. */
  private from = NaN;
  private readonly rate: number;
  private readonly rates: readonly number[];
  /** Where the sponge is, as an angle. */
  private readonly sponge: number;

  constructor(
    readonly plan: CrankedPlan,
    level: Level,
  ) {
    this.round = plan.kind === 'slate';
    this.over = Array<boolean>(plan.garden?.stones.length ?? 0).fill(false);
    this.rates = plan.cranks.map(crankTurns);
    this.sponge = plan.kind === 'slate' ? (plan.sponge * Math.PI) / 180 : 0;
    const turns = bedTurns(plan);
    this.way = Math.sign(turns);
    this.rate = Math.abs(turns) * (plan.kind === 'slate' ? 1 : pinionR(plan));
    this.seen = plan.kind === 'slate' ? TURN : plan.wide / 2 - CASE - plan.cranks[0].out;
    this.cranks = plan.cranks.map((crank, i) => {
      const { want } = level.dials[i],
        { n, d } = plan.kind === 'slate' ? loopsOf(plan, crank, want) : want;
      return new Swung(crank, this, plan.kind === 'slate' ? n / d : (-this.rates[i] * n) / d / this.rate);
    });
  }

  /** Whether it was last told that the plate is right. */
  get right(): boolean {
    return !Number.isNaN(this.from);
  }

  /** How far round the slate is, clockwise and so less than nought where it goes the other way; or how far along the cloth. */
  get at(): number {
    return this.way * this.gone;
  }

  ends(x: number, y: number, at: number): number {
    if (this.plan.kind === 'roll') return this.plan.wide / 2 - CASE + PAST - x;
    // a drawing that is to stay has no sponge over it
    if (!Number.isNaN(this.from)) return Infinity;
    const gone = at * this.way;
    return gone + mod(this.way * (Math.atan2(y, x) - this.sponge) - gone, TURN);
  }

  /** How bright a mark is: nought where it is gone. */
  bright({ marks, line, since }: Swung, i: number): number {
    if (!(marks.ends[i] > this.gone)) return 0;
    if (marks.line[i] === line) return 1;
    return marks.line[i] === line - 1 && since < SMUDGED ? DULL * (1 - since / SMUDGED) : 0;
  }

  step({ gone, speed, other = 0, dt, right, atOnce }: Told) {
    this.rang = false;
    const was = !Number.isNaN(this.from),
      { cranks } = this;
    if (right !== was) {
      this.from = right ? this.gone : NaN;
      this.done = 0;
      this.finished = -1;
    }
    for (let i = 0; i < cranks.length; i++) {
      const crank = cranks[i],
        now = i ? other : speed;
      // a locked train stands as it is, and so does what it has drawn
      if ((gone > 0 && now !== crank.speed) || right !== was) {
        crank.speed = now;
        crank.begin(this.at, atOnce);
      }
      crank.since += dt;
      crank.come(this.at, dt);
      crank.laid += (crank.to - crank.laid) * (1 - Math.exp(-LAID * dt));
    }
    this.lifted += ((right && this.round ? 1 : 0) - this.lifted) * (atOnce ? 1 : 1 - Math.exp(-LIFTS * dt));
    this.go(gone);
    if (atOnce && this.done < 1) {
      // found right: it was drawn before anyone came
      for (let left = this.seen * 1.0001; left > 0; left -= this.seen / 90) this.go(this.seen / 90 / this.rate);
      this.finished = Infinity;
    } else if (this.finished >= 0) this.finished += dt;
    else if (this.done === 1) {
      this.finished = 0;
      this.rang = true;
    }
  }

  /** On by this much of the spring. */
  private go(spring: number) {
    const by = spring * this.rate;
    if (by > 0)
      this.cranks.forEach((crank, i) => {
        const drawing = !this.round || this.done < 1;
        crank.go(this.at, by * this.way, -spring * crank.speed * this.rates[i], drawing, this.right ? null : this.over);
      });
    this.gone += by;
    if (Number.isNaN(this.from)) return;
    // nothing is made of a drawing that is to stay until every rake is down to make it
    for (let i = 0; i < this.cranks.length; i++) if (this.cranks[i].slip) this.from = this.gone;
    this.done = Math.min(1, (this.gone - this.from) / this.seen);
  }
}

/** How many places along each line are asked about, to see how like another it is. */
const ASKED = 720;
/**
 * How like what is painted for one of a level's last wheels the drawing is that it makes at another speed, from 0 to 1:
 * the less of how much of the chalk lies on the paint and how much of the paint is under the chalk. The first alone would
 * be all of it for a crank that stands, on a painting with a ring in it, and the second for one so fast that it goes over
 * everything. It is of what is seen at once, the slate's one turn. The levels gate asks it.
 */
export function likeness(level: Level, i: number, speed: number): number {
  const plan = level.rig as CrankedPlan,
    drawing = new Drawing(plan, level),
    crank = drawing.cranks[i],
    way = Math.sign(bedTurns(plan)),
    bed = Math.abs(bedTurns(plan)) * (plan.kind === 'slate' ? 1 : pinionR(plan)),
    near = TAKEN / plan.scale;
  crank.angle = crank.toward;
  crank.begin(0, true);
  let [on, under] = [0, 0];
  for (const pen of plan.cranks[i].pens) {
    const along = (at: number): Point[] =>
      Array.from({ length: ASKED }, (_, k) => {
        const gone = (k / ASKED) * drawing.seen;
        return crank.tip(pen, gone * way, crank.toward - (gone / bed) * at * crankTurns(plan.cranks[i]));
      });
    const chalk = along(speed),
      paint = along(level.dials[i].want.n / level.dials[i].want.d);
    on += share(chalk, paint, near);
    under += share(paint, chalk, near);
  }
  return Math.min(on, under) / plan.cranks[i].pens.length;
}
/** How much of one line is within so far of another. */
function share(of: readonly Point[], line: readonly Point[], within: number): number {
  const close = ([x, y]: Point) =>
    line.some(([ax, ay], i) => i > 0 && fromLine([x, y], line[i - 1], [ax, ay]) < within);
  return of.filter(close).length / of.length;
}
