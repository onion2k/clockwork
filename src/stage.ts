/**
 * What a stage is doing: a rig with two players on it, the one worked by the
 * spring and the other by the level's last wheel. Each goes through its part
 * once to a beat, and only where the two keep time do they not get in each
 * other's way. What they do is a file of its own to each kind, in `acts`: two
 * smiths strike one anvil, a cuckoo comes out of a door. This is when.
 *
 * Whatever is wrong with the last wheel, the two are brought to the worst of
 * it now and then: there are speeds at which they would only ever pass each
 * other by, and a plate that is wrong must be seen to be.
 *
 * It is told what the other rigs are. The picture of it is `stages.ts`.
 */
import { frac, off, type Act, type Cue, type Kind } from './acts/act';
import { BEARS } from './acts/bears';
import { BOAT } from './acts/boat';
import { CUCKOO } from './acts/cuckoo';
import { FROG } from './acts/frog';
import { HORSE } from './acts/horse';
import { MOUSE } from './acts/mouse';
import { SEALS } from './acts/seals';
import { SERPENT } from './acts/serpent';
import { SMITHS } from './acts/smiths';
import { SWEETS } from './acts/sweets';
import { stageTurns, type Level, type StageKind, type StagePlan } from './level';
import type { Told } from './rig';

const TURN = Math.PI * 2;

/**
 * How wide a stage is, its frame and all, and how far from its middle its top is and its foot, where a wheel's size is ten
 * and the rig's scale is one. What works it is under its floor, and is not seen.
 */
export const STAGE = { w: 43, top: 17.5, foot: -8.6 } as const;

/** Every kind of stage there is. The second player is found at the worst of it as a level is opened, so that a last wheel that stands still is seen to be wrong as well. */
export const KINDS: Readonly<Record<StageKind, Kind>> = {
  smiths: SMITHS,
  cuckoo: CUCKOO,
  frog: FROG,
  seals: SEALS,
  bears: BEARS,
  serpent: SERPENT,
  boat: BOAT,
  mouse: MOUSE,
  sweets: SWEETS,
  horse: HORSE,
};

/** How soon the two are in step once they go together, and how soon they are at the worst of it where they do not. */
const EASE = 4,
  WORSEN = 0.8;
/** How soon what has been knocked stands still. */
const STEADY = 6;

/** How far a player's rod is lifted, `beats` through its part, by what is under the stage; and nought for one that is turned. */
export const lift = (kind: StageKind, half: 0 | 1, beats: number): number => KINDS[kind].lift?.(half, frac(beats)) ?? 0;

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
  /** What the two are doing. */
  readonly act: Act;
  /** How hard something has just been knocked, from 1 to nothing. */
  jolt = 0;
  /** Beats to an angle of the spring's; and of the second player's, to that and its wheel's speed. */
  private readonly aTo: number;
  private readonly bTo: number;
  private readonly cue: { -readonly [K in keyof Cue]: Cue[K] } = {
    a: 0,
    b: 0,
    red: 0,
    blue: 0,
    dt: 0,
    whole: false,
    half: false,
    right: false,
    heard: false,
    calm: true,
  };
  /** The speed there was, and the figure under it. */
  private speed = NaN;
  private under = 1;

  constructor(plan: StagePlan, level: Level) {
    const [spring, last] = stageTurns(plan),
      want = level.dials[0].want,
      { act, worst } = KINDS[plan.kind];
    this.kind = plan.kind;
    this.aTo = (spring * plan.beats[0]) / TURN;
    this.bTo = (last * plan.beats[1] * Math.sign(want.n)) / TURN;
    // the spring goes clockwise, and a chain takes that along with it
    this.b = worst[1];
    this.act = act();
    // where they are found, with nothing told of it
    this.go();
    this.act.jolted = this.act.rang = false;
  }

  /** Whether something was knocked in this step, and whether something went as it should, and is to be heard. */
  get jolted() {
    return this.act.jolted;
  }
  get rang() {
    return this.act.rang;
  }

  step({ gone, speed, dt, right, lit, atOnce, calm }: Told) {
    const { act, cue } = this,
      was = this.a,
      share = (this.bTo * speed) / this.aTo;
    this.a += this.aTo * gone;
    this.b += this.bTo * speed * gone;
    if (gone || atOnce) this.settle(share, right, atOnce ? 1 : 1 - Math.exp(-(right ? EASE : WORSEN) * dt));
    this.jolt *= Math.exp(-STEADY * dt);
    if (this.jolt < 0.01) this.jolt = 0;
    cue.dt = dt;
    cue.right = right;
    cue.heard = right && lit;
    cue.calm = calm;
    cue.whole = Math.floor(this.a) !== Math.floor(was);
    cue.half = Math.floor(this.a - 0.5) !== Math.floor(was - 0.5);
    this.go();
    if (act.jolted) this.jolt = 1;
    if (calm) this.jolt = 0;
  }

  /** The two are told where they have come to. */
  private go() {
    const { act, cue, kind } = this;
    cue.a = this.a;
    cue.b = this.b;
    cue.red = lift(kind, 0, this.a);
    cue.blue = lift(kind, 1, this.b);
    act.jolted = act.rang = false;
    act.step(cue);
  }

  /** The second player brought to where it should be beside the first; or where all is not well, to where the two will meet. */
  private settle(share: number, right: boolean, by: number) {
    if (this.speed !== share) {
      this.speed = share;
      this.under = under(share);
    }
    const { a, b } = this,
      { beat, worst } = KINDS[this.kind],
      // in as many beats as the figure under it they come round to every one of its places
      every = right ? 1 : 1 / this.under,
      out = (right ? b - a - beat : b - share * a - worst[1] + share * worst[0]) / every;
    this.b -= (out - Math.round(out)) * every * by;
  }
}
