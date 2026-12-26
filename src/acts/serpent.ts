/**
 * A sea serpent whose back is on a row of rods, every other one of them on the
 * spring's crankshaft and those between on the last wheel's. Together they
 * send one long wave down it, from its head to its tail. Where they are out of
 * step every other hump is out of its place, and its back is broken; and one
 * that is broken hangs in pieces until all is well, though its humps may pass
 * each other by.
 */
import { Act, frac, off, rise, type Cue, type Kind } from './act';

/** How many humps there are to its back, from its tail on, and how much further round each one's crank is than the last. */
export const HUMPS = 9,
  LATER = 1 / 7;
/** How far out of step the two are when its back is broken, as a share of the most they can be, and when it is mended again. */
const BREAKS = 0.8,
  MENDS = 0.5;
/** How long it takes to screw up its eyes when it is hurt, and to open them. */
const WINCE = 0.12,
  EASED = 0.5;
/** How long its back takes to come to pieces, and to be put together again. */
const PARTS = 0.15,
  JOINS = 0.8;

export class Serpent extends Act {
  /** How far out of step the two halves of its back are, from 0 to 1. */
  kinked = 0;
  /** How far the pieces of its back have come away from each other, from 0 to 1. */
  loose = 0;
  /** How far its eyes are shut, from 0 to 1. */
  shut = 0;
  /** And how much of that is for what hurts. */
  private wince = 0;

  /** How far round the crank under a hump is, from 0 to 1: it is highest at nought. */
  round(hump: number) {
    return frac((hump % 2 ? this.blue : this.red) + hump * LATER);
  }

  /** How far round each crankshaft is. */
  step({ a, b, whole, right, heard, dt }: Cue) {
    this.red = frac(a);
    this.blue = frac(b);
    this.kinked = 2 * off(b - a);
    if (this.kinked > BREAKS) this.knock();
    else if (this.kinked < MENDS) this.stuck = false;
    if (right) this.loose = Math.max(0, this.loose - dt / JOINS);
    else if (this.stuck) this.loose = Math.min(1, this.loose + dt / PARTS);
    this.wince = this.stuck ? Math.min(1, this.wince + dt / WINCE) : Math.max(0, this.wince - dt / EASED);
    // where all is well it blinks once to a wave, as its head goes furthest back
    const nods = this.round(HUMPS - 1);
    this.shut = Math.max(this.wince, right ? rise(0.69, 0.73, nods) - rise(0.75, 0.8, nods) : 0);
    this.rang = heard && whole;
  }

  amiss() {
    const said: string[] = [];
    if (!(this.kinked >= 0 && this.kinked <= 1)) said.push(`the serpent is ${this.kinked} out of step with itself`);
    if (!(this.loose >= 0 && this.loose <= 1)) said.push(`the serpent's back is ${this.loose} in pieces`);
    if (!(this.shut >= 0 && this.shut <= 1)) said.push(`the serpent's eyes are ${this.shut} shut`);
    return said;
  }
}

export const SERPENT: Kind = { beat: 0, worst: [0, 0.5], act: () => new Serpent() };
