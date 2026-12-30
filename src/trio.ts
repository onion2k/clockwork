/**
 * Three who keep time: one worked by the spring, and one by each of a level's
 * two last wheels, the blue and the yellow. Each does its part once to a beat.
 * It is on a level with two wheels to bring right, so that there is something
 * to see before both are: whichever is right comes into time with the spring's
 * by itself, whatever the other is doing, and stays there.
 *
 * One that is wrong is brought to where every beat of it is as far off the
 * spring's as it can be, so that none of what it does could be taken for right.
 * What the three are doing is a file of its own to each kind, in `acts`. This
 * is when. It is told what the other rigs are, and is drawn by `machines`.
 */
import { frac, off } from './acts/act';
import { Band } from './acts/band';
import { Fry } from './acts/fry';
import { ENDS, Swings } from './acts/swings';
import type { Level, TrioKind, TrioPlan } from './level';
import type { Told } from './rig';

const TURN = Math.PI * 2;

/** How wide the box is, and how far from its middle its top is and its foot, where a wheel's size is ten and the scale is one. */
export const TRIO_BOX = { w: 52, top: 23.5, foot: -23.5 } as const;

/**
 * How far off a beat of the spring's one of the others may be and be in time with it, in beats. Only one whose wheel is right is
 * ever in time: one that beats ten times or more to so many of the spring's cannot be kept further off than this at every beat.
 */
export const IN_TIME = 0.05;
/** How soon one that is right comes into time, and how soon one that is wrong is as far out of it as it can be. */
const EASE = 4,
  WORSEN = 0.8;

/** What each kind of them is told in a step. */
export interface TrioCue {
  /** How many beats the spring's has gone through, and each of the others, which may go back. */
  readonly a: number;
  readonly b: readonly [number, number];
  /** Whether the spring's has begun another beat in this step; and for each of the others whether it has, and was in time or was not. */
  readonly beat: boolean;
  readonly struck: readonly [Struck, Struck];
  /** Whether each last wheel is turning at all, whether it is right by itself, and whether all of it is. */
  readonly goes: readonly [boolean, boolean];
  readonly fine: readonly [boolean, boolean];
  readonly right: boolean;
  /** Whether what goes as it should is to be heard; and whether less motion was asked for. */
  readonly heard: boolean;
  /** Whether it was found right, or less motion was asked for, when there is nothing to be heard for; and the other of those. */
  readonly atOnce: boolean;
  readonly calm: boolean;
  readonly dt: number;
}
/** Nothing in this step, a beat in time, or one that was not. */
export type Struck = 0 | 1 | -1;

/** What the three do. */
export interface TrioAct {
  /** Whether it has just done what it is for with all three in time, and is to be heard. */
  rang: boolean;
  step(cue: TrioCue): void;
  /** What is wrong with it that never should be, whatever the three do. */
  amiss(): string[];
}
export const ACTS: Readonly<Record<TrioKind, () => TrioAct>> = {
  band: () => new Band(),
  fry: () => new Fry(),
  swings: () => new Swings(),
};
/** How far through a beat of the spring's each of the others comes to its own, where that is not as the spring's begins. */
const AFTER: Readonly<Record<TrioKind, readonly [number, number]>> = { band: [0, 0], fry: [0, 0], swings: ENDS };

/** The figure under the fraction that this is, near enough. */
function under(v: number): number {
  for (let d = 1; d < 48; d++) if (off(v * d) < 1e-6) return d;
  return 48;
}

export class Trio {
  a = 0;
  /** Each of the others is found with what it does held off, half way through a beat, so that one which never turns is seen to do nothing. */
  readonly b: [number, number] = [0.5, 0.5];
  /** Whether each is in time with the spring's, which it is for as long as its wheel is right once it has come to it. */
  readonly inStep: [boolean, boolean] = [false, false];
  /** What each did last: nothing yet, a beat in time, or one that was not. */
  readonly made: [Struck, Struck] = [0, 0];
  /** Whether one that was in time did something out of it, which never is. */
  spoilt = false;
  /** Whether one has made a beat out of time since both came into it, with both wheels right all along. */
  broke = false;
  private together = false;
  readonly act: TrioAct;
  private readonly aTo: number;
  private readonly bTo: readonly [number, number];
  private readonly struck: [Struck, Struck] = [0, 0];
  private readonly goes: [boolean, boolean] = [false, false];
  private readonly fine: [boolean, boolean] = [false, false];
  private readonly after: readonly [number, number];
  /** The speed there was of each, for the spring's one, and the figure under that. */
  private readonly speed: [number, number] = [NaN, NaN];
  private readonly under: [number, number] = [1, 1];
  private readonly cue: { -readonly [K in keyof TrioCue]: TrioCue[K] };

  constructor(
    readonly plan: TrioPlan,
    level: Pick<Level, 'dials'>,
  ) {
    const [spring, ...lasts] = plan.parts,
      to = ({ chain: [from, on], beats }: TrioPlan['parts'][number]) => ((from / on) * beats) / TURN;
    this.aTo = to(spring);
    // whichever way round a last wheel should go is the way that takes its part on
    this.bTo = [to(lasts[0]) * Math.sign(level.dials[0].want.n), to(lasts[1]) * Math.sign(level.dials[1].want.n)];
    this.act = ACTS[plan.kind]();
    this.after = AFTER[plan.kind];
    this.cue = {
      a: 0,
      b: this.b,
      beat: false,
      struck: this.struck,
      goes: this.goes,
      fine: this.fine,
      right: false,
      heard: false,
      atOnce: false,
      calm: false,
      dt: 0,
    };
  }

  get rang() {
    return this.act.rang;
  }

  step({ gone, speed, other = 0, well, dt, right, lit, atOnce, calm }: Told) {
    const was = this.a;
    this.a += this.aTo * gone;
    for (let i = 0; i < 2; i++) {
      const goes = i ? other : speed,
        share = (this.bTo[i] * goes) / this.aTo,
        fine = i ? well[1] : well[0],
        from = this.b[i];
      this.goes[i] = goes !== 0;
      this.fine[i] = fine;
      this.b[i] += this.bTo[i] * goes * gone;
      if (gone || atOnce) this.settle(i, share, fine, atOnce ? 1 : 1 - Math.exp(-(fine ? EASE : WORSEN) * dt));
      if (!fine) this.inStep[i] = false;
      this.struck[i] = this.strikes(i, from, share, gone, fine);
      if (this.struck[i]) this.made[i] = this.struck[i];
      if (atOnce && fine) this.made[i] = 1;
    }
    if (!right) this.together = this.broke = false;
    else {
      if (this.together && (this.struck[0] < 0 || this.struck[1] < 0)) this.broke = true;
      this.together ||= this.inStep[0] && this.inStep[1];
    }
    const { cue } = this;
    cue.a = this.a;
    cue.beat = Math.floor(this.a) !== Math.floor(was);
    cue.right = right;
    cue.heard = right && lit;
    cue.atOnce = atOnce;
    cue.calm = calm;
    cue.dt = dt;
    this.act.step(cue);
  }

  /** Whether one of the two has begun another beat, and whether that was as the spring's was begun. */
  private strikes(i: number, from: number, share: number, gone: number, right: boolean): Struck {
    const b = this.b[i];
    if (!gone || !share || Math.floor(b) === Math.floor(from)) return 0;
    // where the spring's was as this one came to its beat, which was between the last frame and this
    const at = this.a - this.after[i] - (b - Math.round(b)) / share,
      fine = right && off(at) < IN_TIME;
    if (this.inStep[i] && !fine) this.spoilt = true;
    return fine ? 1 : -1;
  }

  /** One of the two brought to where it should be beside the spring's; or where it is wrong, to where no beat of it is near one of that. */
  private settle(i: number, share: number, right: boolean, by: number) {
    // one that stands is left where it was
    if (!share) return;
    if (this.speed[i] !== share) {
      this.speed[i] = share;
      this.under[i] = under(share);
    }
    const every = right ? 1 : 1 / this.under[i],
      out = (this.b[i] - share * (this.a - this.after[i]) - (right ? 0 : every / 2)) / every,
      late = (out - Math.round(out)) * every;
    this.b[i] -= late * by;
    this.inStep[i] = right && Math.abs(late * (1 - by)) < IN_TIME / 2;
  }

  /** How far through its beat each of the three is, the spring's first. */
  through(half: 0 | 1 | 2): number {
    return frac(half ? this.b[half - 1] : this.a);
  }

  /** What is wrong with it that never should be. */
  amiss(): string[] {
    const out = this.act.amiss();
    if (!Number.isFinite(this.a + this.b[0] + this.b[1])) out.push('one of the three is nowhere');
    if (this.spoilt) out.push('one of the three is in time, and was not');
    return out;
  }
}
