/**
 * How far round everything is: the spring, each wheel on the plate, and each
 * dial's hand and frame. It knows the rules of a train and nothing of the
 * page or the picture.
 *
 * A wheel's angle is kept as where it was when its speed last changed, and
 * how far the spring has turned since times its speed. Added up a frame at a
 * time, two wheels in each other's teeth would drift apart over an hour; said
 * this way they cannot.
 */
import type { Level } from './level';
import { followChain } from './chain';
import { follow, TEETH } from './phase';
import {
  axleOf,
  chained,
  chainsOf,
  fixed,
  handOf,
  meshes,
  speeds,
  SPRING,
  wheelsOf,
  type Chain,
  type Part,
  type Piece,
  type Tier,
} from './train';
import { holeAt } from './view';

/** How fast the spring turns, in radians a second: clockwise, which is down, angles being counter-clockwise. */
export const SPRING_SPEED = -0.9;

export type Reading = 'right' | 'still' | 'backwards' | 'slow' | 'fast' | 'locked';

export interface DialMotion {
  readonly hole: number;
  /** The turning of its wheel, or of the middle of its two, added up: it never jumps. */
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

/** A difference brought within half a period either way. */
const wrap = (value: number, period: number) => value - Math.round(value / period) * period;

const keyOf = (hole: number, tier: Tier) => hole * 2 + tier;

/** Everything that follows from a plate, kept so that it can be put back as though the plate had never changed. */
export interface Snapshot {
  readonly spring: number;
  readonly locked: boolean;
  readonly lockedFor: number;
  readonly numbers: readonly (readonly number[])[];
  readonly inTrain: readonly boolean[];
  readonly readings: readonly Reading[];
}

export class Motion {
  /** The spring's angle. */
  spring = 0;
  /** With reduced motion asked for there is no shudder and no easing: the train still turns, since that is the game. */
  calm = false;
  locked = false;
  readonly dials: DialMotion[];
  private lockedFor = 0;
  // to each dial, and written with the first plate
  private readonly readings: Reading[] = [];
  private readonly handGoes: number[] = [];
  /** What the wheels of each dial had turned when the plate was last changed, the lower and then the upper. */
  private readonly turnedBase: number[];
  private readonly handBase: number[] = [];
  private readonly handSince: number[];
  // one place for a wheel to each hole and tier, sized once; a size of 0 is no wheel there
  private readonly size: number[];
  private readonly base: number[];
  private readonly since: number[];
  private readonly goes: number[];
  /** The wheels that are the level's own, but for the spring's. */
  private readonly own: readonly Part[];
  /** Whether the wheel here was turning when the plate was last free: what is in the train keeps its place. */
  private readonly inTrain: boolean[];

  constructor(readonly level: Level) {
    const places = level.holes.length * 2;
    this.size = Array<number>(places).fill(0);
    this.base = Array<number>(places).fill(0);
    this.since = Array<number>(places).fill(0);
    this.goes = Array<number>(places).fill(0);
    this.own = fixed(level).slice(1);
    this.inTrain = Array<boolean>(places).fill(false);
    this.dials = level.dials.map(({ hole }) => ({ hole, hand: 0, frame: 0 }));
    this.turnedBase = Array<number>(level.dials.length * 2).fill(0);
    this.handSince = Array<number>(level.dials.length).fill(0);
    // the dials' own wheels are there before anything is put on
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
    };
  }

  /**
   * As it was at the snapshot, and on from there: what was turning is where the time since has taken it, and a locked
   * train, which has stood, is where it stood. The dials' frames go round by themselves and are left.
   */
  restore(was: Snapshot): void {
    if (was.locked) this.spring = was.spring;
    this.locked = was.locked;
    this.lockedFor = was.lockedFor;
    this.numbers().forEach((n, i) => n.splice(0, n.length, ...was.numbers[i]));
    this.inTrain.splice(0, this.inTrain.length, ...was.inTrain);
    this.readings.splice(0, this.readings.length, ...was.readings);
    this.dials.forEach((dial, i) => {
      dial.hand = this.handBase[i] + this.handGoes[i] * (this.spring - this.handSince[i]);
    });
  }

  private numbers(): number[][] {
    return [this.size, this.base, this.since, this.goes, this.handBase, this.handGoes, this.handSince, this.turnedBase];
  }

  /** The angle of the wheel at this hole and tier. */
  angle(hole: number, tier: Tier): number {
    const k = keyOf(hole, tier);
    return this.base[k] + this.goes[k] * (this.spring - this.since[k]);
  }

  /** How fast the wheel at this hole and tier goes, and a dial's hand, as shares of the spring's speed. */
  speed(hole: number, tier: Tier): number {
    return this.goes[keyOf(hole, tier)];
  }
  handSpeed(dial: number): number {
    return this.handGoes[dial];
  }

  /**
   * How far a dial's wheel on this tier has turned, added up as its hand's turning is, whatever its teeth were put into.
   * The hand of a dial with two is halfway between the two of these.
   */
  turned(dial: number, tier: Tier): number {
    return (
      this.turnedBase[dial * 2 + tier] + this.speed(this.dials[dial].hole, tier) * (this.spring - this.handSince[dial])
    );
  }

  reading(dial: number): Reading {
    return this.readings[dial];
  }

  /** How far a locked train is off where it stopped, as an angle of the spring's. */
  get shake(): number {
    if (!this.locked || this.calm) return 0;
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
    const placed = [...this.own, ...wheelsOf(pieces)];
    this.locked = turning === 'locked';
    if (!this.locked) this.lockedFor = 0;

    // each wheel's angle, and what a dial's have turned, is taken as it stands before anything about it changes
    for (let i = 0; i < this.dials.length; i++)
      for (const tier of [0, 1] as const) this.turnedBase[i * 2 + tier] = this.turned(i, tier);
    const here = new Set<number>(),
      fresh = new Set<number>();
    for (const { hole, tier, size } of placed) {
      const k = keyOf(hole, tier);
      here.add(k);
      if (this.size[k] !== size) {
        this.size[k] = size;
        this.rest(k, 0);
        this.inTrain[k] = false;
        fresh.add(k);
      } else this.rest(k, this.angle(hole, tier));
    }
    // what is put here next is new, whatever its size
    for (let k = 0; k < this.size.length; k++) if (!here.has(k)) this.size[k] = 0;

    this.align(placed, chainsOf(pieces), fresh);
    if (turning !== 'locked')
      for (const { hole, tier } of placed) {
        const speed = turning[axleOf(this.level, { hole, tier })];
        const k = keyOf(hole, tier);
        this.goes[k] = speed ? speed.n / speed.d : 0;
        this.inTrain[k] = speed !== null;
      }

    this.level.dials.forEach((d, i) => {
      const { want } = d;
      const dial = this.dials[i];
      const speed = turning === 'locked' ? null : handOf(this.level, turning, d);
      this.handBase[i] = dial.hand;
      this.handSince[i] = this.spring;
      this.handGoes[i] = speed ? speed.n / speed.d : 0;
      let reading: Reading = 'right';
      if (turning === 'locked') reading = 'locked';
      else if (!speed) reading = 'still';
      else if (Math.sign(speed.n) !== Math.sign(want.n)) reading = 'backwards';
      else {
        const is = Math.abs(speed.n) * want.d,
          should = Math.abs(want.n) * speed.d;
        if (is < should) reading = 'slow';
        else if (is > should) reading = 'fast';
      }
      this.readings[i] = reading;
    });
  }

  /** `dt` seconds on. A locked train stands, spring and all; the frames go round regardless. */
  step(dt: number): void {
    if (this.locked) this.lockedFor += dt;
    else this.spring += SPRING_SPEED * dt;
    for (let i = 0; i < this.dials.length; i++) {
      const dial = this.dials[i];
      const before = dial.frame === dial.hand;
      dial.hand = this.handBase[i] + this.handGoes[i] * (this.spring - this.handSince[i]);
      const want = this.level.dials[i].want;
      dial.frame += ((SPRING_SPEED * want.n) / want.d) * dt;
      if (this.readings[i] !== 'right') continue;
      const gap = wrap(dial.hand - dial.frame, TURN);
      if (this.calm || before || Math.abs(gap) < ON) dial.frame = dial.hand;
      else dial.frame += gap * (1 - Math.exp(-EASE * dt));
    }
  }

  /** A wheel stands at `angle`, and is not turning. */
  private rest(k: number, angle: number) {
    this.base[k] = angle;
    this.since[k] = this.spring;
    this.goes[k] = 0;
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
   */
  private align(placed: readonly Part[], chains: readonly Chain[], fresh: ReadonlySet<number>): void {
    const rank = ({ hole, tier }: Part) => {
      const k = keyOf(hole, tier);
      return this.inTrain[k] ? 0 : fresh.has(k) ? 2 : 1;
    };
    const rest = [...placed].sort((a, b) => rank(a) - rank(b));
    const settled: Part[] = [SPRING];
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
  }

  /**
   * A group, in the order it was reached, with two in it that mesh and go the same way round is a ring of an odd
   * number, which stands still, or is locked. Turning its first on by so many teeth takes one of the two on by as
   * many and the other's gaps back by them, so half of what they are out by is what closes it, and any other such
   * ring in the group with it.
   */
  private closeRing(group: readonly Part[]): void {
    // the spring's group is not to be moved: a ring of an odd number in it is locked
    if (group[0] === SPRING) return;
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

  /** The least turn that puts `driven`'s teeth in `driver`'s gaps, or on its chain: never more than half a tooth. */
  private turnInto(driver: Part, driven: Part): number {
    const { level } = this;
    const at = this.angleOf(driver);
    const to = meshes(level, driver, driven)
      ? follow(level, driver, at, driven)
      : followChain(holeAt(level, driver.hole), driver.size, at, holeAt(level, driven.hole), driven.size);
    return wrap(to - this.angleOf(driven), TURN / (TEETH * driven.size));
  }
}
