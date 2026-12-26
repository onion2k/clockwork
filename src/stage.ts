/**
 * What a stage is doing: a rig with two players on it, the one worked by the
 * spring and the other by the level's last wheel. Each goes through its part
 * once to a beat, and only where the two keep time do they not get in each
 * other's way. Two smiths strike one anvil, a cuckoo comes out of a door, a
 * frog is over a rope as it comes by, and two seals toss a ball.
 *
 * Whatever is wrong with the last wheel, the two are brought to the worst of
 * it now and then: there are speeds at which they would only ever pass each
 * other by, and a plate that is wrong must be seen to be.
 *
 * It is told what the other rigs are. The picture of it is `stages.ts`.
 */
import { stageTurns, type Level, type StageKind, type StagePlan } from './level';
import type { Told } from './rig';

const TURN = Math.PI * 2;
const frac = (v: number) => v - Math.floor(v);
/** How far a figure is from the nearest whole one. */
const off = (v: number) => Math.abs(v - Math.round(v));
const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** From nought at `a` to one at `b`, and level at both. */
const rise = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** How wide a stage is, and how tall, its frame and all, where a wheel's size is ten and the rig's scale is one. */
export const STAGE = { w: 43, h: 35 } as const;

/** How far through its part the second player is as the first begins its own, where the two are in step. */
export const BEAT: Readonly<Record<StageKind, number>> = { smiths: 0.5, cuckoo: 0, frog: 0.25, seals: 0.5 };
/**
 * And where the two are most in each other's way: how far through the first is then, and the second. The second is
 * found there as a level is opened, so that a last wheel that stands still is seen to be wrong as well.
 */
const WORST: Readonly<Record<StageKind, readonly [number, number]>> = {
  smiths: [0, 0],
  cuckoo: [0, 0.5],
  frog: [0, 0.75],
  seals: [0.5, 0.5],
};
export const HOLD: Readonly<Record<StageKind, number>> = {
  smiths: WORST.smiths[1],
  cuckoo: WORST.cuckoo[1],
  frog: WORST.frog[1],
  seals: WORST.seals[1],
};

/** How soon the two are in step once they go together, and how soon they are at the worst of it where they do not. */
const EASE = 4,
  WORSEN = 0.8;
/** How soon what has been knocked stands still. */
const STEADY = 6;

/** A hammer is lifted slowly and let drop. */
const hammer = (u: number) => (u < 0.86 ? rise(0.08, 0.78, u) : 1 - ((u - 0.86) / 0.14) ** 2);
const door = (u: number) => rise(0.08, 0.2, u) - rise(0.74, 0.86, u);
const bird = (u: number) => rise(0.25, 0.38, u) - rise(0.58, 0.71, u);
/** What throws the frog, and how high it goes. */
const kick = (u: number) => rise(0, 0.06, u) - rise(0.08, 0.2, u);
const HOP = 0.5;
const hop = (u: number) => (u < HOP ? (4 * u * (HOP - u)) / HOP ** 2 : 0);
/** A seal's nose goes up to meet the ball, and is up at the whole beat. */
const nose = (u: number) => 1 - rise(0, 0.16, Math.min(u, 1 - u));

/** How far a player's rod is lifted, `beats` through its part: what the rim of its cam is cut to. */
export function lift(kind: StageKind, half: 0 | 1, beats: number): number {
  const u = frac(beats);
  switch (kind) {
    case 'smiths':
      return hammer(u);
    case 'cuckoo':
      return half ? bird(u) : door(u);
    case 'frog':
      // the rope goes round by a crank, and is lowest at the whole beat
      return half ? kick(u) : 0.5 - 0.5 * Math.cos(TURN * u);
    case 'seals':
      return nose(u);
  }
}

/** How low both hammers may come before the one is on the head of the other. */
export const HEAD = 0.3;
/** How far out the door is, where one that is half open lets a bird by; how near it a bird can come; and how fast one goes. */
export const SILL = 0.38,
  AJAR = 0.5;
const BEAK = 0.33,
  FLIES = 9;
/** How high the frog has to be for the rope to go under it, and how long one that is knocked down lies, and takes to get up. */
const CLEAR = 0.5,
  LIES = 0.5,
  RISES = 0.35;
/** How near the beat a seal has to be to meet the ball; and how a ball that is missed goes: along, down, and up again. */
const MEETS = 0.13,
  ROLLS = 0.5,
  FALLS = 6,
  BOUNCE = 0.5;

/** Where things are, as they are drawn. */
export interface StagePose {
  /** How far through their parts the two are seen to be, from 0 to 1. */
  red: number;
  blue: number;
  /** How far over the frog lies. */
  down: number;
  /** The ball: from -1 on the first seal's nose to 1 on the second's, and up from there; the floor is at -1. */
  ball: { live: boolean; x: number; y: number };
}

/** The figure under the fraction that this is, near enough. */
function under(v: number): number {
  for (let d = 1; d < 48; d++) if (off(v * d) < 1e-6) return d;
  return 48;
}

export class Stage {
  readonly kind: StageKind;
  /** How many beats each has gone through; the second's may go back. */
  a = 0;
  b: number;
  /** Which way round each one's cam goes as its beats go up: 1 is counter-clockwise. */
  readonly ways: readonly [number, number];
  /** How many beats there are to a turn of each cam. */
  readonly beats: readonly [number, number];
  readonly pose: StagePose = { red: 0, blue: 0, down: 0, ball: { live: true, x: -1, y: 0 } };
  /** How hard something has just been knocked, from 1 to nothing, and whether it was in this step. */
  jolt = 0;
  jolted = false;
  /** How long ago a hammer struck something. */
  sparks = Infinity;
  /** Whether something has just gone as it should, and is to be heard. */
  rang = false;
  /** Beats to an angle of the spring's; and of the second player's, to that and its wheel's speed. */
  private readonly aTo: number;
  private readonly bTo: number;
  /** Whether the two are in each other's way now, so that it is told once; and which hammer is on top. */
  private stuck = false;
  private top: 0 | 1 = 1;
  /** How long ago the frog was knocked down, and the ball missed; and whether the ball is on its way back. */
  private fell = Infinity;
  private missed = -1;
  private back = false;
  /** The speed there was, and the figure under it. */
  private speed = NaN;
  private under = 1;

  constructor(plan: StagePlan, level: Level) {
    const [spring, last] = stageTurns(plan),
      want = level.dials[0].want;
    this.kind = plan.kind;
    this.beats = plan.beats;
    this.aTo = (spring * plan.beats[0]) / TURN;
    this.bTo = (last * plan.beats[1] * Math.sign(want.n)) / TURN;
    // the spring goes clockwise, and a chain takes that along with it
    this.ways = [-1, -Math.sign(want.n)];
    this.b = HOLD[plan.kind];
    this.act(0, false, true, false);
  }

  step({ gone, speed, dt, right, lit, atOnce, calm }: Told) {
    this.rang = this.jolted = false;
    const was = this.a,
      share = (this.bTo * speed) / this.aTo;
    this.a += this.aTo * gone;
    this.b += this.bTo * speed * gone;
    if (gone || atOnce) this.settle(share, right, atOnce ? 1 : 1 - Math.exp(-(right ? EASE : WORSEN) * dt));
    this.jolt *= Math.exp(-STEADY * dt);
    if (this.jolt < 0.01) this.jolt = 0;
    this.sparks += dt;
    this.fell += dt;
    this.act(
      dt,
      right && lit,
      calm,
      Math.floor(this.a) !== Math.floor(was),
      Math.floor(this.a - 0.5) !== Math.floor(was - 0.5),
    );
  }

  /** The second player brought to where it should be beside the first; or where all is not well, to where the two will meet. */
  private settle(share: number, right: boolean, by: number) {
    if (this.speed !== share) {
      this.speed = share;
      this.under = under(share);
    }
    const { kind, a, b } = this,
      [first, second] = WORST[kind],
      // in as many beats as the figure under it they come round to every one of its places
      every = right ? 1 : 1 / this.under,
      out = (right ? b - a - BEAT[kind] : b - share * a - second + share * first) / every;
    this.b -= (out - Math.round(out)) * every * by;
  }

  private act(dt: number, heard: boolean, calm: boolean, whole: boolean, half = false) {
    const { kind, pose } = this,
      red = lift(kind, 0, this.a),
      blue = lift(kind, 1, this.b);
    if (calm) this.jolt = 0;
    if (kind === 'smiths') this.strike(red, blue, heard, calm);
    else if (kind === 'cuckoo') this.call(red, blue, dt, heard, calm);
    else if (kind === 'frog') this.skip(whole, heard, calm);
    else {
      pose.red = red;
      pose.blue = blue;
      this.toss(dt, whole, half, heard, calm);
    }
  }

  private knock(calm: boolean) {
    if (this.stuck) return;
    this.stuck = this.jolted = true;
    if (!calm) this.jolt = 1;
  }

  private strike(red: number, blue: number, heard: boolean, calm: boolean) {
    const { pose } = this,
      was = [pose.red, pose.blue];
    if (red < HEAD && blue < HEAD) {
      if (!this.stuck) {
        // the one that comes to it last
        this.top = red > blue ? 0 : 1;
        if (!calm) this.sparks = 0;
      }
      this.knock(calm);
      if (this.top) blue = HEAD;
      else red = HEAD;
    } else this.stuck = false;
    pose.red = red;
    pose.blue = blue;
    if (this.stuck) return;
    const down = (now: number, then: number) => now < 0.02 && then >= 0.02;
    if (!down(red, was[0]) && !down(blue, was[1])) return;
    this.rang = heard;
    if (!calm) this.sparks = 0;
  }

  private call(open: number, out: number, dt: number, heard: boolean, calm: boolean) {
    const { pose } = this,
      was = pose.blue,
      outside = was > SILL;
    // it goes after where its rod has it, since a door that is opened to it lets it out from where it was stopped
    let to = was + Math.max(-FLIES * dt, Math.min(FLIES * dt, out - was));
    const shut = !outside && open < AJAR && to > BEAK,
      on = outside && open < AJAR && to > SILL;
    if (shut) to = BEAK;
    pose.blue = to;
    pose.red = on ? AJAR : open;
    if (shut || on) this.knock(calm);
    else this.stuck = false;
    this.rang = heard && was < 0.9 && to >= 0.9;
  }

  private skip(whole: boolean, heard: boolean, calm: boolean) {
    const { pose } = this,
      high = hop(frac(this.b));
    pose.red = frac(this.a);
    this.stuck = false;
    if (whole) {
      if (high < CLEAR) {
        this.knock(calm);
        if (!calm) this.fell = 0;
      } else this.rang = heard;
    }
    pose.down = this.fell < LIES ? 1 : 1 - rise(LIES, LIES + RISES, this.fell);
    pose.blue = pose.down > 0 ? 0 : high;
  }

  private toss(dt: number, whole: boolean, half: boolean, heard: boolean, calm: boolean) {
    const { ball } = this.pose;
    this.stuck = false;
    if (whole) {
      // one that has come back is sent off again, and so is the next, where it has not
      this.back = false;
      this.missed = -1;
      this.rang = heard;
    } else if (half && this.missed < 0) {
      if (off(this.b) < MEETS) {
        this.back = true;
        this.rang = heard;
      } else {
        this.missed = 0;
        this.knock(calm);
      }
    }
    if (this.missed < 0) {
      const u = frac(this.a) * 2;
      ball.live = true;
      ball.x = this.back ? 1 - 2 * (u - 1) : 2 * u - 1;
      const t = u % 1;
      ball.y = 4 * t * (1 - t);
      return;
    }
    // it is missed as it comes down, and goes on down from there
    ball.live = !calm;
    this.missed += dt;
    const t = this.missed,
      lands = Math.sqrt(2 / FALLS),
      again = t - lands,
      up = FALLS * lands * BOUNCE;
    ball.x = 1 + ROLLS * t;
    ball.y = again < 0 ? (-FALLS * t * t) / 2 : Math.max(-1, -1 + up * again - (FALLS * again * again) / 2);
  }
}
