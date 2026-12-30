/**
 * A cook with a row of pans. The spring's takes them by, a pan to a beat, each
 * with a cake in it that is done on one side. Under the first of two places in
 * the row the blue one knocks a pan up, and the cake is turned over in the air
 * and comes down in it again. Over the second the yellow one lets something
 * down on it. Each is seen by itself to be right or not: a cake is thrown from a
 * pan whatever has been poured, and what is poured goes in the pan or beside it
 * whether there is a cake there or none.
 *
 * What is wrong is a cake that is caught by its edge and comes down on the cook,
 * and honey between two pans.
 */
import type { TrioAct, TrioCue } from '../trio';
import { Attending, spare } from './attending';

/** Where in the row they are knocked up, and where they are poured over: so many pans from the middle of it. */
export const KNOCKS = -1,
  POURS = 1;
/** How many pans there are, which is more than are ever seen, and how many are still to come when the furthest of them is a new one. */
const PANS = 7,
  NEW = 4;
/** How long a cake is in the air, in seconds, and how many of them can be. */
export const FLIES = 0.72;
const AIR = 4;
/** How many cakes there may be on the cook, and how long it is before one of them slides off. */
export const HEAP = 3;
const SITS = 2.6;
/** The most there can be spilt at once between where it is poured and the end of the row. */
const SPILLS = 8,
  /** How far on it has gone when it is not to be seen any more, in pans from where it was let down. */
  OFF = 2;

/** What is in a pan: nothing, a cake that is done on one side, or one that has been turned over. */
export type Cake = 0 | 1 | 2;
export interface Pan {
  cake: Cake;
  /** Whether it has been poured over. */
  poured: boolean;
}
/** A cake in the air: out of which pan, or -1 where there is none; since when; and whether it will come down in that again. */
export interface Flight {
  of: number;
  age: number;
  fine: boolean;
  /** Where in the row it was thrown from. */
  from: number;
}
/** What has been let down between two pans: how many had gone by where it is, or NaN where there is none. */
export interface Spill {
  at: number;
  age: number;
}

const round = (k: number) => ((k % PANS) + PANS) % PANS;

export class Fry extends Attending implements TrioAct {
  private readonly pans: readonly Pan[] = Array.from({ length: PANS }, () => ({
    cake: 1,
    poured: false,
  }));
  readonly air: readonly Flight[] = Array.from({ length: AIR }, () => ({
    of: -1,
    age: 0,
    fine: false,
    from: 0,
  }));
  readonly spills: readonly Spill[] = Array.from({ length: SPILLS }, () => ({
    at: NaN,
    age: 0,
  }));
  /** How many cakes there are on the cook, and how long it is since the last of them came or went. */
  heap = 0;
  sat = 0;
  /** How long it is since a pan was knocked, in seconds, and which it was. */
  knocked = Infinity;
  jolted = 0;
  private gone = 0;

  /** The pan that has this number, which is where it is in the row when nothing has gone by. */
  pan(k: number): Pan {
    return this.pans[round(k)];
  }
  /** How far along the row it is, in pans from the middle. */
  place(k: number): number {
    return this.gone - k;
  }

  step(cue: TrioCue) {
    const { a, struck, fine, atOnce, calm, dt } = cue;
    this.attend(cue);
    // each that is about to come in at the near end is a new one, with a cake in it that wants turning
    for (let k = Math.floor(this.gone) + NEW + 1; k <= Math.floor(a) + NEW; k++) {
      const pan = this.pan(k);
      pan.cake = 1;
      pan.poured = false;
    }
    this.gone = a;
    if (atOnce) this.found(fine);
    for (const one of this.air) if (one.of >= 0 && (one.age += dt) >= FLIES) this.land(one);
    for (const spill of this.spills) {
      spill.age += dt;
      if (a - spill.at > OFF) spill.at = NaN;
    }
    this.knocked += dt;
    if (struck[0]) this.knock(struck[0] > 0, calm);
    if (struck[1]) this.pour(struck[1] > 0);
    this.sat += dt;
    if (this.heap && this.sat > SITS) {
      this.heap--;
      this.sat = 0;
    }
  }

  /** What there would be if whichever is right had been so all along. */
  private found(fine: readonly [boolean, boolean]) {
    const at = Math.floor(this.gone);
    for (let k = at + NEW - PANS + 1; k <= at + NEW; k++) {
      if (fine[0] && this.place(k) > KNOCKS) this.pan(k).cake = 2;
      if (fine[1] && this.place(k) > POURS) this.pan(k).poured = true;
    }
    if (fine[0]) {
      this.heap = 0;
      for (const one of this.air) one.of = -1;
    }
    if (fine[1]) for (const spill of this.spills) spill.at = NaN;
  }

  private knock(fine: boolean, calm: boolean) {
    this.knocked = 0;
    // one that is right is under a pan, and one that is wrong has the nearer of the two that it is between
    const k = Math.round(this.gone) - KNOCKS;
    this.jolted = k;
    if (!this.pan(k).cake) return;
    const cake = this.pan(k).cake;
    this.pan(k).cake = 0;
    const one = spare(this.air, ({ of }) => of < 0);
    if (one.of >= 0) this.land(one);
    // one that has been turned already is turned back by nothing: it is thrown up and comes down as it was
    if (fine && cake === 2) this.pan(k).cake = 2;
    else {
      one.of = k;
      one.age = 0;
      one.fine = fine;
      one.from = this.place(k);
      if (calm) this.land(one);
    }
  }
  private land(one: Flight) {
    if (one.fine) this.pan(one.of).cake = 2;
    else {
      this.heap = Math.min(HEAP, this.heap + 1);
      this.sat = 0;
    }
    one.of = -1;
  }

  private pour(fine: boolean) {
    if (fine) {
      this.pan(Math.round(this.gone) - POURS).poured = true;
      return;
    }
    const spill = spare(this.spills, ({ at }) => Number.isNaN(at));
    spill.at = this.gone - POURS;
    spill.age = 0;
  }

  amiss(): string[] {
    const out = this.astray();
    for (let i = 0; i < PANS; i++) {
      const k = Math.floor(this.gone) + NEW - i,
        { cake, poured } = this.pan(k);
      if (cake === 2 && this.place(k) < KNOCKS - 0.1) out.push('a cake is turned that has not been thrown');
      if (poured && this.place(k) < POURS - 0.1) out.push('a pan has been poured over before it is there');
    }
    for (const { of, age } of this.air) if (of >= 0 && !(age >= 0 && age < FLIES)) out.push(`a cake is ${age} seconds in the air`); // prettier-ignore
    if (!(this.heap >= 0 && this.heap <= HEAP)) out.push(`there are ${this.heap} cakes on the cook`);
    return out;
  }
}
