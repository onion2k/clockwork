/**
 * What a dog is doing who runs out for a stick and brings it home, on a band
 * that a level's last wheel takes along. How far out he is is the game's
 * (`shuttle.ts`), since at each end it is he who changes the spring's wheel
 * over: this is the rest of it, which way he faces, how he runs, where the
 * stick is, and that he sits down where nothing takes him any further.
 *
 * It is told where he is and how far the wheel has gone, and tells the game
 * nothing. A mole and a bear are out for other things and do the same: a stick
 * that is in the air is a carrot that grows, or a pot that is taken out empty.
 * The pictures of them are `machines/fetch.ts`, `mole.ts` and `bear.ts`.
 */
import { FETCH, type FetchPlan, type Runner, type Fraction } from './level';
import type { Told } from './rig';

/** The box he is seen in, by the rig's own measure and from what he stands on. */
export const FIELD = { w: 66, top: 17, foot: -4.5 } as const;
/** Where he is with his middle at home, and where he is when he is out: a run apart. */
export const HOME = -12.4,
  AWAY = HOME + FETCH.run;

/** Where the game has him: from 0, at home, to 1; which tier the spring's wheel is on or going to, and how far up it is; and whether it is on its way. */
export interface Dog {
  readonly at: number;
  readonly up: boolean;
  readonly lift: number;
  readonly changing: boolean;
}

/** What a game says of that: a `Game` is one. */
interface Running {
  readonly shuttle: { readonly at: number } | null;
  readonly up: boolean;
  readonly motion: { readonly lift: number; readonly changing: boolean };
}
/** Where he is in this game, written into `dog`, which is had again every frame; null where the level has none. */
export function whereDog({ shuttle, up, motion }: Running, dog: { -readonly [K in keyof Dog]: Dog[K] }): Dog | null {
  if (!shuttle) return null;
  dog.at = shuttle.at;
  dog.up = up;
  dog.lift = motion.lift;
  dog.changing = motion.changing;
  return dog;
}

/** Where the stick is: with whoever throws it, in the air, where it fell, or in his mouth. */
export type Stick = 'hand' | 'air' | 'lies' | 'mouth';

/** How long the stick is in the air, how soon he sits down once nothing takes him along, how long it takes him to, and how long he is against an end before he is seen to be stuck there. */
const FLIES = 0.75,
  WAITS = 0.7,
  SITS = 0.45,
  STICKS = 1.2;
/** How near the gate he has to be to move it, as a share of his run: it goes as far again by itself, once it is over the middle. */
export const PUSHES = 2.2 / FETCH.run;
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

export class Fetch {
  /** How far he is on his way out, from 0 to 1. */
  at = 0;
  /** Which way he faces: 0 out, and 1 home. */
  round = 0;
  /** How far the band has gone the way out, by the rig's own measure. */
  gone = 0;
  /** How far down he has sat, from 0 to 1; and how long it is since anything took him along. */
  sat = 1;
  idle = Infinity;
  /** Whether he is as he should be, or it may yet be so: a tail wags for that. */
  glad = true;
  stick: Stick = 'hand';
  /** How far through the air it is, from 0 to 1. */
  flown = 0;
  /** How long he has had somebody's stick back, in seconds: for ever, where he has never brought it. */
  since = Infinity;
  /** How stuck he is seen to be, from 0 to 1, where something would take him further and he is at the end of his way. */
  stuck = 0;
  /** How far over the gate is, from -1, as it is with the spring's wheel down, to 1. */
  gate = -1;
  /** Where it was as the wheel began to go over, and which tier that was on. */
  private from = -1;
  private was = false;
  /** How long he has been going, for what of him goes by the clock. */
  clock = 0;
  /** Whether he has just come home with it, on a plate that is right. */
  rang = false;
  /** How far the band goes for an angle of the last wheel's, the way out. */
  private readonly goes: number;

  readonly who: Runner;

  constructor({ who, last: [from, to] }: FetchPlan, want: Fraction) {
    this.who = who;
    this.goes = (Math.sign(want.n) * FETCH.wheel * from) / to;
  }

  step({ turned, dt, right, lit, calm }: Told, { at, up, lift, changing }: Dog) {
    this.rang = false;
    this.clock += dt;
    this.since += dt;
    const went = this.goes * turned;
    this.gone += went;
    this.at = at;

    // he goes about while the wheel is between the tiers, and at once where less motion was asked for
    const faces = Number(up);
    this.round = changing && !calm ? lift : faces;

    const moved = Math.abs(went) > 1e-6;
    this.idle = moved || changing ? 0 : this.idle + dt;
    const down = this.idle > WAITS;
    this.sat = calm ? Number(down) : clamp(this.sat + (down ? dt : -3 * dt) / SITS);
    this.glad = right || !down || (!up && this.stick === 'hand');

    // he is against an end for a moment each time that he comes to one, and nobody is stuck for that
    const pressed = moved && (at <= 0 || at >= 1);
    this.stuck = calm ? Number(pressed) : clamp(this.stuck + (pressed ? dt : -3 * dt) / STICKS);

    // ---- the stick ----

    if (this.stick === 'air') {
      this.flown = calm ? 1 : this.flown + dt / FLIES;
      if (this.flown >= 1) this.stick = 'lies';
    }
    if (up && this.stick === 'lies' && at >= 1) this.stick = 'mouth';
    if (this.stick === 'mouth' && !up && at <= 0) {
      this.stick = 'hand';
      this.since = 0;
      this.rang = lit;
    }
    // it is thrown as he sets off for it, and not before
    if (this.stick === 'hand' && !up && !changing && at > 0) {
      this.stick = 'air';
      this.flown = 0;
    }

    // ---- the gate ----

    // he takes it as far as the middle, and it falls the rest of the way as the wheel goes over
    const over = up ? clamp(at / PUSHES) : clamp((at - 1) / PUSHES, -1, 0);
    if (up !== this.was) this.from = this.gate;
    this.was = up;
    this.gate = changing ? this.from + (over - this.from) * (up ? lift : 1 - lift) : over;
  }

  /** What is wrong with him: that he, the gate or the band is nowhere, or that he has the stick and has not been for it. */
  amiss(): string[] {
    const out: string[] = [];
    if (!Number.isFinite(this.gone)) out.push('the band that the dog runs on is nowhere');
    for (const [what, v, least] of [
      ['of the way out is where he is seen', this.at, 0],
      ['of the way round is how he faces', this.round, 0],
      ['of the way down is how he sits', this.sat, 0],
      ['of the way to stuck is how he is', this.stuck, 0],
      ['of the way over is where the gate is', this.gate, -1],
    ] as const)
      if (!(v >= least && v <= 1)) out.push(`${v} ${what}, of a dog`);
    if (this.stick === 'air' && !(this.flown >= 0 && this.flown < 1))
      out.push(`the stick is ${this.flown} of the way through the air`);
    return out;
  }
}
