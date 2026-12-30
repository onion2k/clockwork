/**
 * How far round everything is: the spring, each wheel on the plate, and each
 * dial's hand and frame. It knows the rules of a train and nothing of the
 * page or the picture.
 *
 * A wheel's angle is kept as where it was when its speed last changed, and
 * how far the spring has turned since times its speed. Added up a frame at a
 * time, two wheels in each other's teeth would drift apart over an hour; said
 * this way they cannot. What a stepper turns goes by another count, which is
 * how far the spring would have turned it by now, and is worked out from the
 * stepper's own angle: a jump, a wait, a jump. With two steppers each has a
 * count of its own, and one that turns is stood where the spring's angle and
 * the half it faces say, so that two at one speed are always as far apart as
 * those halves, whenever and in whatever order they were put on.
 *
 * On a level whose spring's wheel changes over there is a while, now and then, when that wheel is between the tiers. Then it
 * alone goes round, by so much that it comes down with its teeth in the gaps of whatever it is to meet, and everything else
 * stands.
 */
import { sameFraction, type Fraction, type Level } from './level';
import { followChain } from './chain';
import { follow, gripped, jumped, lineOf, STRETCH, TEETH } from './phase';
import {
  chained,
  chainsOf,
  facesOf,
  fixed,
  meshes,
  speeds,
  SPRING,
  springOf,
  wheelsOf,
  type Chain,
  type Part,
  type Piece,
  type Tier,
  type Turning,
} from './train';
import { holeAt } from './view';

/** How fast the spring turns, in radians a second: clockwise, which is down, angles being counter-clockwise. */
export const SPRING_SPEED = -0.9;

/** The last four are of a dial at its right speed that has not its right beat: it goes steadily, it ticks, or it does so too often or too seldom. */
export type Reading =
  'right' | 'still' | 'backwards' | 'slow' | 'fast' | 'locked' | 'steady' | 'ticking' | 'often' | 'seldom';

export interface DialMotion {
  readonly hole: number;
  /** The axle's turning, added up: it never jumps. */
  hand: number;
  /** What goes round at the speed the hand should. */
  frame: number;
}

const TURN = Math.PI * 2;
/** How quickly the frame eases round to a hand that has come right: most of the way in half a second. */
const EASE = 8;
/** How near is on the hand, and the frame then stays on it exactly. */
const ON = 0.002;
/** A locked train shudders: a third of a tooth of a size 1 wheel to and fro, for half a second, and then a twitch. */
const SHAKE = TURN / TEETH / 3,
  SHUDDER = 0.5,
  SHUDDER_HZ = 14,
  TWITCH_EVERY = 1.2,
  TWITCH = 0.12;

/** How long the spring's wheel is in changing over, in seconds. */
export const CHANGE = 0.7;
/** How much of that it slides out of its tier at the start, and into the other at the end, without turning. */
const SLIDES = CHANGE / 4;
/** One tooth of the spring's wheel, which is a 1: the most it ever has to turn on to meet another. */
const TOOTH = TURN / TEETH;

/** From 0 to 1, leaving the one and coming to the other without a jerk. */
const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
/** How much of its turning on the spring's wheel has done, so long after it began to change over. */
const turnedBy = (passed: number) => smooth((passed - SLIDES) / (CHANGE - 2 * SLIDES));

/** A difference brought within half a period either way. */
const wrap = (value: number, period: number) => value - Math.round(value / period) * period;

/** What each stepper's count is kept as: the place it is in, the line from it to the wheel in its teeth, and its speed. */
const EACH = 3;

/** The wheel in a stepper's teeth, if there is one: there is never a second. */
const inTeethOf = (level: Level, placed: readonly Part[], stepper: Part) =>
  placed.find((p) => p !== stepper && meshes(level, p, stepper));

const keyOf = (hole: number, tier: Tier) => hole * 2 + tier;

/** Half a tooth of nothing: how far a wheel may be from its place and be in it. */
const NEAR = 1e-9;

/** How many jumps this makes for that one's one; both of them tick. */
const against = (a: Fraction, b: Fraction) => (a.n * b.d) / (a.d * b.n);

/** What is wrong with how a dial goes, or nothing, its speed before its beat. */
function read({ want, beat }: Level['dials'][number], goes: Turning | null): Reading {
  if (!goes) return 'still';
  if (Math.sign(goes.n) !== Math.sign(want.n)) return 'backwards';
  if (!sameFraction(goes, want)) return Math.abs(goes.n) * want.d < Math.abs(want.n) * goes.d ? 'slow' : 'fast';
  if (!goes.beat) return beat ? 'steady' : 'right';
  if (!beat) return 'ticking';
  return sameFraction(goes.beat, beat) ? 'right' : against(goes.beat, beat) < 1 ? 'seldom' : 'often';
}

/** Everything that follows from a plate, kept so that it can be put back as though the plate had never changed. */
export interface Snapshot {
  readonly spring: number;
  readonly locked: boolean;
  readonly lockedFor: number;
  readonly numbers: readonly (readonly number[])[];
  readonly inTrain: readonly boolean[];
  readonly readings: readonly Reading[];
  readonly pieces: readonly Piece[];
}

export class Motion {
  /** The spring's angle. */
  spring = 0;
  /** With reduced motion asked for there is no shudder and no easing: the train still turns, since that is the game. */
  calm = false;
  locked = false;
  /** The spring is held, on a level that waits to be let go: nothing turns, and nothing is read off it. */
  held: boolean;
  readonly dials: DialMotion[];
  private lockedFor = 0;
  // to each dial, and written with the first plate
  private readonly readings: Reading[] = [];
  private readonly handSpeed: number[] = [];
  private readonly handBase: number[] = [];
  private readonly handSince: number[] = [];
  /**
   * Whether what is in each place, and each dial's hand, goes by a stepper's count and not the spring's: 1 where it does,
   * or 2 where it is the second stepper's; and what that count was as it was set going.
   */
  private readonly ticks: number[];
  private readonly handTicks: number[] = [];
  private readonly began: number[];
  private readonly handBegan: number[] = [];
  /**
   * Of each stepper that turns another wheel, its place, the line from it to that wheel, and its speed, `EACH` to a
   * stepper: of use only where something ticks.
   */
  private readonly stepping: number[] = [0, 0, 1, 0, 0, 1];
  /** Which of those each stepper is, by its hole; the first wherever there is one stepper. */
  private readonly slots: number[];
  /** Whether there are two steppers to the level, to take turns. */
  private readonly two: boolean;
  /** How far a spring that never stood would have turned, which is what the dials' frames tick by: of use only where one does. */
  private asked = 0;
  /** Whether anything on this level could tick. On nearly every one nothing can. */
  private readonly jumps: boolean;
  // one place for a wheel to each hole and tier, sized once; a size of 0 is no wheel there
  private readonly size: number[];
  private readonly base: number[];
  private readonly since: number[];
  private readonly speed: number[];
  /** Whether the wheel here was turning when the plate was last free: what is in the train keeps its place. */
  private readonly inTrain: boolean[];
  /** The plate as it was last set, which is set again as a change-over lands. */
  private pieces: readonly Piece[] = [];
  /** How long the change-over has been going on, and less than nothing while there is none. */
  private passed = -1;
  /** Where the spring was as it was last worked out where to land, how far on from there that is, and how much of the turning had been done. */
  private from = 0;
  private by = 0;
  private done = 0;
  /** The level, or whichever half of it is on. */
  level: Level;

  constructor(level: Level) {
    this.level = level;
    const places = level.holes.length * 2;
    this.size = Array<number>(places).fill(0);
    this.base = Array<number>(places).fill(0);
    this.since = Array<number>(places).fill(0);
    this.speed = Array<number>(places).fill(0);
    this.ticks = Array<number>(places).fill(0);
    this.began = Array<number>(places).fill(0);
    this.inTrain = Array<boolean>(places).fill(false);
    this.dials = level.dials.map(({ hole }) => ({ hole, hand: 0, frame: 0 }));
    this.held = level.waits;
    this.jumps = level.steps > 0 || level.dials.some(({ beat }) => beat);
    this.two = level.steps === 2;
    this.slots = Array<number>(level.holes.length).fill(0);
    // the level's own wheels are there before anything is put on
    this.set([]);
  }

  snapshot(): Snapshot {
    return {
      spring: this.spring,
      locked: this.locked,
      lockedFor: this.lockedFor,
      numbers: this.numbers().map((n) => [...n]),
      inTrain: [...this.inTrain],
      readings: [...this.readings],
      pieces: this.pieces,
    };
  }

  /**
   * As it was at the snapshot, and on from there: what was turning is where the time since has taken it, and a locked
   * train, which has stood, is where it stood. The dials' frames go round by themselves and are left. It is only for going
   * back within one half, with no change-over going on.
   */
  restore(was: Snapshot): void {
    if (was.locked) this.spring = was.spring;
    this.locked = was.locked;
    this.lockedFor = was.lockedFor;
    this.numbers().forEach((n, i) => n.splice(0, n.length, ...was.numbers[i]));
    this.inTrain.splice(0, this.inTrain.length, ...was.inTrain);
    this.readings.splice(0, this.readings.length, ...was.readings);
    this.pieces = was.pieces;
    if (this.jumps) this.keepBeat();
    this.dials.forEach((dial, i) => {
      dial.hand = this.handAt(i);
    });
  }

  private numbers(): number[][] {
    return [
      this.size,
      this.base,
      this.since,
      this.speed,
      this.ticks,
      this.began,
      this.handBase,
      this.handSpeed,
      this.handSince,
      this.handTicks,
      this.handBegan,
      this.stepping,
    ];
  }

  /** How far the spring has turned, as what a stepper turns has it: it goes on while there are teeth there, twice as fast. */
  private beaten(slot: number): number {
    const k = this.stepping[EACH * slot],
      line = this.stepping[EACH * slot + 1],
      speed = this.stepping[EACH * slot + 2];
    return (2 * gripped(line, this.base[k] + speed * (this.spring - this.since[k]))) / speed;
  }

  /**
   * All that a stepper turns, put where its count has it, by moving on when it began as the spring gets ahead of that. It is done
   * here once a frame, and not asked of each wheel as its angle is, which made every frame of every level a third longer.
   */
  private keepBeat(): void {
    const first = this.spring - this.beaten(0),
      second = this.two ? this.spring - this.beaten(1) : 0;
    for (let k = 0; k < this.ticks.length; k++)
      if (this.ticks[k]) this.since[k] = this.began[k] + (this.ticks[k] === 1 ? first : second);
    for (let i = 0; i < this.dials.length; i++)
      if (this.handTicks[i]) this.handSince[i] = this.handBegan[i] + (this.handTicks[i] === 1 ? first : second);
  }

  private handAt(i: number): number {
    return this.handBase[i] + this.handSpeed[i] * (this.spring - this.handSince[i]);
  }

  /** The angle of the wheel at this hole and tier. */
  angle(hole: number, tier: Tier): number {
    const k = keyOf(hole, tier);
    return this.base[k] + this.speed[k] * (this.spring - this.since[k]);
  }

  /**
   * The spring's wheel begins to change over, to stand as `half` has it. Everything else stands until it is there, and then
   * goes as it does in that half.
   */
  turnOver(half: Level): void {
    this.level = half;
    this.passed = 0;
    this.set(this.pieces);
  }

  /** Whether the spring's wheel is between the tiers. */
  get changing(): boolean {
    return this.passed >= 0;
  }

  /** How high the spring's wheel is: 0 on the lower tier and 1 on the upper, and between the two while it changes over. */
  get lift(): number {
    const to = this.level.up ? 1 : 0;
    if (this.passed < 0) return to;
    // half way as it comes out, there while it turns, and the rest of the way as it goes in
    const gone = (smooth(this.passed / SLIDES) + smooth((this.passed - (CHANGE - SLIDES)) / SLIDES)) / 2;
    return to ? gone : 1 - gone;
  }

  /** How fast the wheel at this hole and tier goes for the spring's one, which is for asking whether it stands. */
  turningAt(hole: number, tier: Tier): number {
    return this.speed[keyOf(hole, tier)];
  }

  /** How fast a dial's axle goes for the spring's one: nothing where it is still, or all is locked. */
  turning(dial: number): number {
    return this.held ? 0 : this.handSpeed[dial];
  }

  /** How many jumps it goes in to a turn of the spring, or none where it goes steadily, or stands. */
  jumpsOf(dial: number): number {
    const by = this.handTicks[dial];
    return this.held || !by ? 0 : 2 * Math.abs(this.stepping[EACH * (by - 1) + 2]);
  }

  /** As `beat`, of what the stepper that turns this dial turns: nothing where the dial does not tick. */
  beatOf(dial: number): number {
    const by = this.handTicks[dial];
    return this.held || !by ? 0 : this.into(by - 1);
  }

  /**
   * How far all that a stepper turns is through a beat of it, from 0 up to 1: 0 is the middle of a wait, and the jump goes on
   * from a quarter of the way to three quarters. It is of use only where something ticks.
   */
  get beat(): number {
    return this.into(0);
  }

  private into(slot: number): number {
    const k = this.stepping[EACH * slot],
      line = this.stepping[EACH * slot + 1],
      speed = this.stepping[EACH * slot + 2],
      at = this.base[k] + speed * (this.spring - this.since[k]) - line,
      // the spring goes down as it turns, and a wheel that goes its way round goes down with it
      into = (Math.sign(-speed) * (at - TURN / 4)) / (TURN / 2);
    return into - Math.floor(into);
  }

  reading(dial: number): Reading {
    return this.held ? 'still' : this.readings[dial];
  }

  /** How far a locked train is off where it stopped, as an angle of the spring's. */
  get shake(): number {
    if (!this.locked || this.calm || this.held) return 0;
    const t = this.lockedFor;
    if (t < SHUDDER) return SHAKE * Math.sin(t * TURN * SHUDDER_HZ) * (1 - (0.5 * t) / SHUDDER);
    const into = (t - SHUDDER) % TWITCH_EVERY;
    const at = into - (TWITCH_EVERY - TWITCH);
    return at < 0 ? 0 : (SHAKE / 2) * Math.sin((at / TWITCH) * TURN);
  }

  /**
   * The plate is now `pieces`: every wheel is put into the teeth of those it meshes with, and of the chain it is on,
   * and turns if they do.
   */
  set(pieces: readonly Piece[]): void {
    const turning = speeds(this.level, pieces);
    const placed = [...fixed(this.level).slice(1), ...wheelsOf(pieces)];
    const { changing } = this,
      before = wheelsOf(this.pieces);
    this.pieces = pieces;
    // nothing is locked by a wheel that is in nobody's teeth, until it is in them
    this.locked = !changing && turning === 'locked';
    if (!this.locked) this.lockedFor = 0;

    // Each wheel's angle is taken as it stands before anything about it changes, and all of them before any is written
    // down, since what a stepper turns is known by the stepper's.
    const stood = placed.map(({ hole, tier }) => this.angle(hole, tier));
    const here = new Set<number>(),
      fresh = new Set<number>();
    placed.forEach((part, i) => {
      const { hole, tier, size } = part,
        k = keyOf(hole, tier);
      here.add(k);
      if (this.size[k] !== size) {
        this.size[k] = size;
        this.rest(k, this.two && part.ticks ? facesOf(part) * STRETCH : 0);
        this.inTrain[k] = false;
        fresh.add(k);
      } else {
        // one turned to the other half is a quarter round from where it was, though nothing turns it to be told by
        const faced =
          this.two && part.ticks && before.some((p) => p.ticks && p.hole === hole && p.faces !== part.faces);
        this.rest(k, stood[i] + (faced ? STRETCH : 0));
      }
    });
    // what is put here next is new, whatever its size
    for (let k = 0; k < this.size.length; k++) if (!here.has(k)) this.size[k] = 0;

    this.align(placed, chainsOf(pieces), fresh, turning);
    if (changing) this.aim(placed);
    else if (turning !== 'locked') this.turn(placed, turning);

    this.level.dials.forEach((asks, i) => {
      const goes = turning === 'locked' ? null : turning[asks.hole],
        moves = changing ? null : goes;
      this.handBase[i] = this.dials[i].hand;
      this.handSpeed[i] = moves ? moves.n / moves.d : 0;
      this.handSince[i] = this.spring;
      const slot = this.slotOf(goes);
      this.handTicks[i] = goes?.beat ? slot + 1 : 0;
      if (goes?.beat) this.handBegan[i] = this.beaten(slot);
      // what it will read is said from the start, but for a lock, which is none until there are teeth in teeth
      this.readings[i] = turning === 'locked' ? (changing ? 'still' : 'locked') : read(asks, goes);
    });
  }

  /**
   * Where the spring's wheel is to come down, as an angle: on from where it is, the way it always goes, by the least that
   * puts its teeth in the gaps of the first wheel it will meet, and by a whole tooth where it will meet none. The first is
   * the one that `align` would come to as it lands, so that nothing has to be turned to meet it. Where the plate changes
   * late in a change-over, when it has done turning, the rest are turned to meet it as they are to any wheel.
   */
  private aim(placed: readonly Part[]): void {
    const red = springOf(this.level),
      met =
        placed.find((p) => meshes(this.level, red, p) && this.inTrain[keyOf(p.hole, p.tier)]) ??
        placed.find((p) => meshes(this.level, red, p)),
      way = Math.sign(SPRING_SPEED);
    let by = TOOTH;
    if (met) {
      // how far the spring goes on takes the place the other wants of it back by as much against its size
      by = way * met.size * (follow(this.level, red, this.spring, met) - this.angleOf(met));
      by -= Math.floor(by / TOOTH) * TOOTH;
      if (by > TOOTH - NEAR) by = 0;
    }
    this.from = this.spring;
    this.by = way * by;
    this.done = turnedBy(this.passed);
  }

  /** Which stepper's count this goes by. */
  private slotOf(goes: Turning | null | undefined): number {
    return goes?.by === undefined ? 0 : this.slots[goes.by];
  }

  /**
   * Where a stepper that turns at this speed stands, with two on the level: by how far the spring has turned and which half
   * it faces, and by nothing else. It is `into` backwards, with 0 the middle of its wait, so that twice as far through a
   * beat as its speed times the spring's turns, and half a beat more for one that faces the other way. The line is to the
   * wheel in its teeth, and where there is none it stands as though there were one along the plate, so that a turn is seen.
   */
  private inStep(stepper: Part, met: Part | undefined, { n, d }: Turning): number {
    const speed = n / d,
      phase = (2 * Math.abs(speed) * -this.spring) / TURN + facesOf(stepper) / 2,
      // once round is two beats, its two stretches of teeth being alike
      round = phase - 2 * Math.floor(phase / 2);
    return (met ? lineOf(this.level, stepper, met) : 0) + TURN / 4 - Math.sign(speed) * (TURN / 2) * round;
  }

  /** Every wheel, which has been stood in its place, set going as its axle does. */
  private turn(placed: readonly Part[], turning: readonly (Turning | null)[]) {
    let steppers = 0;
    for (const part of placed) {
      const goes = turning[part.hole],
        k = keyOf(part.hole, part.tier);
      this.speed[k] = goes ? goes.n / goes.d : 0;
      this.inTrain[k] = goes !== null;
      const slot = part.ticks ? steppers++ : 0;
      if (part.ticks) this.slots[part.hole] = slot;
      const met = goes && part.ticks && inTeethOf(this.level, placed, part);
      if (met) this.stepping.splice(EACH * slot, EACH, k, lineOf(this.level, part, met), this.speed[k]);
    }
    // only once the stepper is going is there a count for what it turns to be told from
    for (const { hole, tier } of placed)
      if (turning[hole]?.beat) {
        const k = keyOf(hole, tier),
          slot = this.slotOf(turning[hole]);
        this.ticks[k] = slot + 1;
        this.began[k] = this.beaten(slot);
      }
  }

  /**
   * `dt` seconds on of a change-over, and how much of them is left over where it lands in them: none where it has not. Only
   * the spring's wheel goes round in it.
   */
  private change(dt: number): number {
    const left = CHANGE - this.passed;
    // a hair of slack, so that a time added up in sixtieths has arrived when it should
    if (dt < left - NEAR) {
      this.passed += dt;
      if (this.done < 1) this.spring = this.from + (this.by * (turnedBy(this.passed) - this.done)) / (1 - this.done);
      return 0;
    }
    if (this.done < 1) this.spring = this.from + this.by;
    this.passed = -1;
    this.set(this.pieces);
    return Math.max(0, dt - left);
  }

  /** `dt` seconds on. A locked train stands, spring and all; the frames go round regardless. */
  step(dt: number): void {
    if (this.held) return;
    if (this.passed >= 0) {
      dt = this.change(dt);
      // the dials' frames neither run nor ease while it goes on
      if (this.passed >= 0) return;
    }
    if (this.locked) this.lockedFor += dt;
    else this.spring += SPRING_SPEED * dt;
    const asked = this.asked;
    if (this.jumps) {
      this.asked += SPRING_SPEED * dt;
      this.keepBeat();
    }
    for (let i = 0; i < this.dials.length; i++) {
      const dial = this.dials[i];
      const before = dial.frame === dial.hand,
        was = dial.hand;
      dial.hand = this.handAt(i);
      const asks = this.level.dials[i],
        { want } = asks,
        beat = this.jumps && asks.beat,
        right = this.readings[i] === 'right';
      // the second of two that take turns is asked for half a beat after the first, so that their arrows take turns too:
      // the spring goes down, so the angle it was at half a beat ago is that much more
      const after = this.two && i === 1 && beat ? ((TURN / 2) * beat.d) / beat.n : 0;
      if (!beat) dial.frame += ((SPRING_SPEED * want.n) / want.d) * dt;
      // one that ticks goes when its hand does, once that is right, or the two would take turns to jump and never meet
      else if (right) dial.frame += dial.hand - was;
      else dial.frame += (want.n / want.d) * (jumped(this.asked + after, beat) - jumped(asked + after, beat));
      if (!right) continue;
      const gap = wrap(dial.hand - dial.frame, TURN);
      if (this.calm || before || Math.abs(gap) < ON) dial.frame = dial.hand;
      else dial.frame += gap * (1 - Math.exp(-EASE * dt));
    }
  }

  /** A wheel stands at `angle`, and is not turning. */
  private rest(k: number, angle: number) {
    this.base[k] = angle;
    this.since[k] = this.spring;
    this.speed[k] = 0;
    this.ticks[k] = 0;
  }

  /**
   * Every wheel put into the teeth of those it meshes with, whether or not
   * anything turns it, since two that stood in each other would be seen to.
   *
   * It is a walk outward from the spring, from each wheel to the ones it
   * meshes with or is chained to, and each is turned to the tooth nearest
   * where it stands, which for one already there is no turn at all. Where
   * nothing more is joined the walk begins again from a wheel that keeps its
   * angle. What was turning is always taken before what was not, and what was
   * on the plate before what has just gone on, so that it is the newcomer
   * that gives.
   *
   * Two cannot be met by that. A wheel that closes a ring through two stacks
   * can mesh two wheels whose teeth it cannot both meet, and the one it
   * reaches last gives: one that was held only by its axle. And a ring that
   * locks may have no way for all its teeth to meet, and is left jammed.
   *
   * A ring of an odd number that nothing turns is a third thing: it meets one
   * way and no other, so the whole group is then turned to that.
   *
   * A stepper has one wheel in its teeth and no more. Where it turns, that wheel and all beyond it are set by it, as by
   * the spring; and where it does not, it is stood last, by that wheel. With two, each is so for itself, and one that turns
   * is first stood where the spring's angle has it.
   */
  private align(
    placed: readonly Part[],
    chains: readonly Chain[],
    fresh: ReadonlySet<number>,
    turning: ReturnType<typeof speeds>,
  ): void {
    const steppers = placed.filter((p) => p.ticks),
      driving = steppers.filter((p) =>
        turning === 'locked' ? this.inTrain[keyOf(p.hole, p.tier)] : turning[p.hole] !== null,
      );
    if (this.two && turning !== 'locked')
      for (const stepper of driving)
        this.base[keyOf(stepper.hole, stepper.tier)] = this.inStep(
          stepper,
          inTeethOf(this.level, placed, stepper),
          turning[stepper.hole]!,
        );
    const rank = ({ hole, tier }: Part) => {
      const k = keyOf(hole, tier);
      return this.inTrain[k] ? 0 : fresh.has(k) ? 2 : 1;
    };
    const rest = placed.filter((p) => !p.ticks).sort((a, b) => rank(a) - rank(b));
    // while it is between the tiers the spring's wheel is in nobody's teeth, and nothing is set by it
    const settled: Part[] = this.changing ? [] : [springOf(this.level)];
    settled.push(...driving);
    // where in the settled the group being walked begins
    let begun = 0;
    // the settled are in the order they were reached, so the first that meshes is the one nearest the spring
    const driverOf = (part: Part) => settled.find((d) => meshes(this.level, d, part) || chained(chains, d, part));
    while (rest.length) {
      const reached = rest.findIndex(driverOf);
      const [part] = rest.splice(Math.max(reached, 0), 1);
      const driver = driverOf(part);
      if (driver) this.base[keyOf(part.hole, part.tier)] += this.turnInto(driver, part);
      else {
        this.closeRing(settled.slice(begun));
        begun = settled.length;
      }
      settled.push(part);
    }
    this.closeRing(settled.slice(begun));
    for (const stepper of steppers) {
      if (driving.includes(stepper)) continue;
      const met = inTeethOf(this.level, placed, stepper);
      if (met) this.stand(stepper, met, turning !== 'locked' && turning[met.hole] !== null);
    }
  }

  /**
   * A stepper that nothing turns, stood by the wheel in its teeth. One that `goes` has pushed it round to the middle of a
   * gap, unless it was well into one, and passes it by. One that stands has it turned to the nearest place where the two are as
   * they would be if it had been turning: with its teeth in the other's, or with that one's gap toward it.
   */
  private stand(stepper: Part, met: Part, goes: boolean): void {
    const k = keyOf(stepper.hole, stepper.tier),
      line = lineOf(this.level, stepper, met),
      off = wrap(this.base[k] - line, 2 * STRETCH),
      half = STRETCH / 2,
      pitch = TURN / (TEETH * stepper.size);
    if (goes) {
      // the last tooth of a stretch is only just out of the way of a wheel that stands, and would catch on one that turns
      if (Math.abs(off) < half + pitch) this.base[k] += wrap(STRETCH - off, 2 * STRETCH);
      return;
    }
    if (Math.abs(this.turnInto(stepper, met)) < NEAR) return;
    const near = Math.max(-half, Math.min(half, off));
    let to = near + wrap(follow(this.level, met, this.angleOf(met), stepper) - line - near, pitch);
    if (Math.abs(to) > half) to -= Math.sign(to) * pitch;
    this.base[k] += to - off;
  }

  /**
   * A group, in the order it was reached, with two in it that mesh and go the same way round is a ring of an odd
   * number, which stands still, or is locked. Turning its first on by so many teeth takes one of the two on by as
   * many and the other's gaps back by them, so half of what they are out by is what closes it, and any other such
   * ring in the group with it.
   */
  private closeRing(group: readonly Part[]): void {
    // the spring's group is not to be moved: a ring of an odd number in it is locked
    if (group[0]?.hole === SPRING.hole) return;
    const ahead = new Set<Part>(),
      seen: Part[] = [];
    for (const p of group) {
      const driver = seen.find((d) => meshes(this.level, d, p));
      if (!driver || !ahead.has(driver)) ahead.add(p);
      seen.push(p);
    }
    for (const a of group)
      for (const b of group) {
        if (ahead.has(a) !== ahead.has(b) || !meshes(this.level, a, b)) continue;
        const teeth = (this.turnInto(a, b) * b.size) / 2;
        for (const p of group)
          this.base[keyOf(p.hole, p.tier)] += (ahead.has(p) === ahead.has(a) ? teeth : -teeth) / p.size;
        return;
      }
  }

  private angleOf(part: Part): number {
    return part.hole === SPRING.hole ? this.spring : this.angle(part.hole, part.tier);
  }

  /** The angle of this wheel as that one has it, which for a stepper is not how far it has gone. */
  private angleTo(driver: Part, driven: Part): number {
    const at = this.angleOf(driver);
    return driver.ticks ? gripped(lineOf(this.level, driver, driven), at) : at;
  }

  /** The least turn that puts `driven`'s teeth in `driver`'s gaps, or on its chain: never more than half a tooth. */
  private turnInto(driver: Part, driven: Part): number {
    const { level } = this;
    const at = this.angleTo(driver, driven);
    const to = meshes(level, driver, driven)
      ? follow(level, driver, at, driven)
      : followChain(
          holeAt(level, driver.hole),
          driver.size,
          at,
          holeAt(level, driven.hole),
          driven.size,
          level.crossed,
        );
    return wrap(to - this.angleOf(driven), TURN / (TEETH * driven.size));
  }
}
