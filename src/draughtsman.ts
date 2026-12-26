/**
 * What a draughtsman is doing: two cams, each with a lever on it that pushes a
 * rod, and a stick of chalk where the two rods cross. The spring turns the cam
 * that moves it from side to side, and the last wheel the one that moves it up
 * and down. Each was cut for its half of one picture, and that is what is drawn
 * where the two go round together; it is painted on the slate to begin with.
 *
 * Whatever is drawn that is not the picture is wiped after a turn of it, by a
 * felt that goes over the slate and back with the chalk held off it. A wheel
 * that is right may have been put on at any moment, and the blue cam is let
 * round to its place while the felt is out, or the picture would never be one.
 *
 * How far round a cam is, is in turns. Lengths are in the rig's own measure.
 * The picture of it is in `machines`.
 */
import { Marks } from './drawing';
import { BOARD, leverOf, type DraughtsmanPlan, type Level, type Point } from './level';
import { lineOf, type Line } from './pictures';
import type { Told } from './rig';
import { fromLine } from './room';

const TURN = Math.PI * 2;
/** How long the felt is out, there and back, in seconds. */
export const WIPED = 1.1;
/** How fast the chalk is lifted off the slate and put down again. */
const LIFTS = 16;
/** How long a mark of the chalk is, and how many places in a turn are gone over to make them. */
const LONG = 0.42,
  STEPS = 1100;
/** The most marks there can be: a wheel that goes many times too fast loses the first of what it draws. */
const MOST = 2000;
/** How far past the slate's edge the felt lies when it is not wanted, and how far short of the other it turns back: there is a lever there. */
const PAST = 4,
  SHORT = 1.5;

const mod = (v: number, by: number) => ((v % by) + by) % by;
/** From one place to another gently, by how much of the way in time. */
const eased = (t: number) => t * t * (3 - 2 * t);

// ---- the cams ----

export interface Cam {
  /** Its edge, from its axle, as it lies before it has turned. */
  readonly outline: readonly Point[];
  /** How far out that comes and goes. */
  readonly least: number;
  readonly most: number;
  /** How far from square on it ever pushes the roller, in degrees: much over 45, and it would jam. */
  readonly steep: number;
  /** The sharpest turn that the middle of the roller makes over it: under the roller's own radius, and no edge could make it do it. */
  readonly tight: number;
  /** How large the roller is. */
  readonly wheel: number;
}
/** How large the roller at a lever's short end is, and how high the top of it and of its cam are, in the rig's own measure. */
export const ROLLER = 1.6,
  CAM_TOP = 4.3;
/** How many points a cam's edge is made of. */
const EDGE = 360;

/** The cam that swings one of the levers so as to push its rod as the picture wants, where it goes round this way: 1 is anticlockwise. */
export function camOf(plan: DraughtsmanPlan, which: 0 | 1, way: 1 | -1, line: Line = lineOf(plan.picture)): Cam {
  const { pin, axle, roller } = leverOf(plan, which),
    move = line[which],
    at = (i: number): Point => {
      // where the middle of the roller is, to someone who goes round with the cam
      const [x, y] = roller(move(i / EDGE)),
        a = (way * TURN * i) / EDGE,
        [u, v] = [x - axle[0], y - axle[1]];
      return [u * Math.cos(a) + v * Math.sin(a), v * Math.cos(a) - u * Math.sin(a)];
    },
    path = Array.from({ length: EDGE }, (_, i) => at(i)),
    outline: Point[] = [];
  let [steep, tight] = [0, Infinity];
  path.forEach(([x, y], i) => {
    const [ax, ay] = path[(i + EDGE - 1) % EDGE],
      [bx, by] = path[(i + 1) % EDGE],
      long = Math.hypot(bx - ax, by - ay),
      // towards the axle, which is on the left of a path that goes round anticlockwise
      [u, v] = [(way * (by - ay)) / long, (-way * (bx - ax)) / long];
    outline.push([x + u * ROLLER, y + v * ROLLER]);
    // the way the roller can go is square to its own arm
    const a = (way * TURN * i) / EDGE,
      [px, py] = roller(move(i / EDGE)),
      arm = Math.atan2(py - pin[1], px - pin[0]),
      push = [u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a)],
      square = Math.abs(push[1] * Math.cos(arm) - push[0] * Math.sin(arm));
    steep = Math.max(steep, (Math.acos(Math.min(1, square)) * 360) / TURN);
    // the circle through three places of it, where it bends round the axle
    const bend = -way * ((x - ax) * (by - ay) - (y - ay) * (bx - ax));
    if (bend > 0)
      tight = Math.min(tight, (Math.hypot(x - ax, y - ay) * Math.hypot(bx - x, by - y) * long) / (2 * bend));
  });
  const far = outline.map((p) => Math.hypot(...p));
  return { outline, least: Math.min(...far), most: Math.max(...far), steep, tight, wheel: ROLLER };
}

// ---- what it is doing ----

export class Draughtsman {
  readonly line: Line;
  /** How far round the spring's cam has gone, and the last wheel's, the way that a right wheel takes it. */
  gone = 0;
  blue = 0;
  /** How far the felt has got on its way over the slate and back: from 0 to 1, and it is 1 where it is not out. */
  felt = 1;
  /** How far the chalk is held off the slate, from 0 to 1. */
  lifted = 0;
  /** How much of the drawing that is to stay is made, from 0 to 1; and how long since it was finished, in seconds, or -1. */
  done = 0;
  finished = -1;
  /** Whether it was finished just now, and is to be heard. */
  rang = false;
  readonly marks = new Marks(MOST);
  /** Which way round each cam goes where the wheel is right: 1 is anticlockwise, and the spring goes the other way. */
  readonly ways: readonly [1 | -1, 1 | -1];
  /** Which line the chalk is on, how much of a turn of it is drawn, and how many marks there are of it. */
  private on = 0;
  private drawn = 0;
  private made = 0;
  /** Where the last mark left off. */
  private x = NaN;
  private y = NaN;
  private speed = NaN;
  private right = false;
  /** How far the blue cam was from its place as the wheel came right. */
  private late = 0;
  /** Which way the felt goes to wipe: 1 is to the right. */
  readonly side: 1 | -1;
  private readonly rate: number;
  private readonly want: number;

  constructor(
    readonly plan: DraughtsmanPlan,
    level: Level,
  ) {
    const [{ want }] = level.dials;
    this.line = lineOf(plan.picture);
    this.rate = plan.across.chain[0] / plan.across.chain[1] / TURN;
    this.want = want.n / want.d;
    this.side = plan.up.from;
    this.ways = [-1, want.n > 0 ? -1 : 1];
  }

  /** Where along the slate the felt is. It lies on the side that no lever comes from. */
  get wiped(): number {
    const far = BOARD.w / 2;
    return this.side * ((2 * far + PAST - SHORT) * (1 - Math.abs(1 - 2 * this.felt)) - far - PAST);
  }
  /** How far the chalk is off where a right wheel would have it now. */
  get off(): number {
    return Math.abs(this.line[1](this.blue) - this.line[1](this.gone));
  }

  /** How bright a mark is: nought where it is gone. */
  bright(i: number): number {
    const { marks, on } = this;
    if (!marks.long[i]) return 0;
    if (marks.line[i] === on) return 1;
    // the felt is on its way over what was drawn last
    return marks.line[i] === on - 1 && this.felt < 0.5 && (marks.x[i] - this.wiped) * this.side > 0 ? 1 : 0;
  }

  /** What is drawn is no good: the chalk is lifted, and the felt goes over. */
  private wipe() {
    this.drawn = 0;
    this.x = NaN;
    if (!this.made) return;
    this.on++;
    this.made = 0;
    this.felt = 0;
  }

  step({ gone, speed, dt, right, atOnce }: Told) {
    this.rang = false;
    if (right !== this.right) {
      this.right = right;
      this.done = 0;
      this.finished = -1;
      this.speed = NaN;
    }
    // a locked train stands as it is, and so does what it has drawn
    if (Number.isNaN(this.speed) ? right || gone > 0 : gone > 0 && speed !== this.speed) {
      this.speed = speed;
      this.wipe();
      this.late = right ? this.blue - this.gone - Math.round(this.blue - this.gone) : 0;
      // there is nothing to wipe where nothing was drawn, but the cam has to come round, and the felt goes out for that
      if (Math.abs(this.late) > 1e-9) this.felt = Math.min(this.felt, 0);
    }
    if (atOnce && this.done < 1) this.found();
    const wiping = this.felt < 1;
    if (wiping) this.felt = Math.min(1, this.felt + dt / WIPED);
    this.lifted += ((wiping ? 1 : 0) - this.lifted) * (1 - Math.exp(-LIFTS * dt));
    this.go(gone * this.rate, !wiping);
    if (this.finished >= 0) this.finished += dt;
    else if (this.done === 1) {
      this.finished = 0;
      this.rang = true;
    }
    if (!right && this.drawn >= 1) this.wipe();
  }

  /** The plate was found right: it was drawn before anyone came. */
  private found() {
    this.felt = 1;
    this.late = 0;
    this.blue = this.gone;
    for (let i = 0; i < 100; i++) this.go(0.01001, true);
    this.finished = Infinity;
  }

  /** On by this much of a turn of the spring's cam, with the chalk on the slate or off it. */
  private go(by: number, down: boolean) {
    if (!(by > 0)) return;
    const { gone, blue, line } = this;
    this.gone += by;
    if (this.right) this.blue = this.gone + this.late * (1 - eased(this.felt));
    else this.blue += (by * this.speed) / this.want;
    if (!down || this.done === 1) return;
    const n = Math.ceil(by * STEPS * Math.max(1, Math.abs((this.blue - blue) / by)));
    for (let i = Number.isNaN(this.x) ? 0 : 1; i <= n; i++) {
      const x = line[0](gone + (by * i) / n),
        y = line[1](blue + ((this.blue - blue) * i) / n);
      if (i && Math.hypot(x - this.x, y - this.y) < LONG) continue;
      if (i) {
        this.marks.add(this.x, this.y, x, y, Infinity, 0, this.on);
        this.made++;
      }
      this.x = x;
      this.y = y;
    }
    this.drawn += by;
    if (this.right) this.done = Math.min(1, this.drawn);
  }
}

// ---- how like it is ----

/** How near a line of chalk has to go by one that is painted to be taken for lying on it, in the world's units. */
const TAKEN = 1.15;
/** How many places along a line are asked about, and how many moments a wheel might have been put on at. */
const ASKED = 240,
  MOMENTS = 48;

/**
 * How like the picture is what a last wheel at another speed draws, from 0 to 1: as `likeness` is for a crank, and the
 * most that it is whenever that wheel was put on. The levels gate asks it.
 */
export function resembles(level: Level, speed: number): number {
  const plan = level.rig as DraughtsmanPlan,
    [{ want }] = level.dials,
    k = (speed * want.d) / want.n,
    [across, up] = lineOf(plan.picture),
    near = TAKEN / plan.scale,
    along = (from: number, times: number) =>
      Array.from({ length: ASKED + 1 }, (_, i): Point => [across(i / ASKED), up(from + (times * i) / ASKED)]),
    share = (of: readonly Point[], line: readonly Point[]) =>
      of.filter((p) => line.some((b, i) => i > 0 && fromLine(p, line[i - 1], b) < near)).length / of.length,
    painted = along(0, 1);
  if (k === 1) return 1;
  let most = 0;
  for (let m = 0; m < MOMENTS; m++) {
    const chalk = along(m / MOMENTS, k),
      on = share(chalk, painted);
    // the less of the two is wanted, and there is no need of the other where the one is less already
    if (on > most) most = Math.max(most, Math.min(on, share(painted, chalk)));
  }
  return most;
}

/** Where a cam lies, as an angle, after so many turns the way it goes. */
export const turnedBy = (turns: number, way: 1 | -1): number => way * TURN * mod(turns, 1);
