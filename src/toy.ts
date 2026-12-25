/**
 * What a level's toy is doing: the thing its dials drive, which is what a
 * plate is solved for. It goes just as they go, slow or backwards or not at
 * all, so that what is wrong is seen in it. Its lamps are lit only once every
 * dial is right, when the light has run through the train and down the shafts
 * to it, and it makes its sound only while they are.
 *
 * It is told how the dials stand and tells the game nothing. The picture of
 * it is `toys.ts`.
 */
import { ARRIVE } from './arrival';
import type { Level, ToyKind } from './level';

const TURN = Math.PI * 2;
/** How long the light takes down the shafts, and the lamps to come up once it is there, in seconds. */
export const RUN = 0.45,
  WAKE = 0.35;

/** How many times each does what it does, and is heard, to a turn of its dial. */
export const BEATS: Readonly<Record<ToyKind, number>> = {
  bell: 3,
  carousel: 6,
  fan: 4,
  train: 8,
  fish: 4,
  planets: 3,
  butterfly: 4,
  pump: 3,
  'music box': 12,
  lighthouse: 2,
  ship: 2,
  owl: 2,
};

/** Which tooth of a music box's comb each of the pins of its drum plucks: a tune of twelve that comes round to where it began. */
export const TUNE = [0, 2, 4, 7, 4, 2, 3, 5, 6, 5, 3, 1] as const;
/** The notes of its comb, in semitones over the lowest of them. */
const COMB = [0, 2, 4, 5, 7, 9, 11, 12] as const;
/** How much higher than its own sound each kind is heard at each beat, in semitones, over and over. */
const HEARD: Readonly<Record<ToyKind, readonly number[]>> = {
  bell: [0],
  carousel: [0, 7, 4, -5, 7, 2],
  fan: [0],
  train: [0, -3, -2, -3],
  fish: [0, 3, -2, 5],
  planets: [0, 7, 4],
  butterfly: [0, 2],
  pump: [0],
  'music box': TUNE.map((tooth) => COMB[tooth]),
  lighthouse: [0, -2],
  ship: [0, -3],
  owl: [0, -2],
};
/** And how much lower the second of two is than the first. */
const SECOND = 4;

const within = (x: number) => Math.min(1, Math.max(0, x));
/** How far down the shafts the light has come, from 0 to 1, and how bright the lamps are, so long after the train came right. */
export const shaftLight = (solvedFor: number) => within((solvedFor - ARRIVE) / RUN);
export const lampLight = (solvedFor: number) => within((solvedFor - ARRIVE - RUN) / WAKE);

/** The part of a whole something is through. */
export const part = (x: number) => x - Math.floor(x);

/** When in a beat a hammer is let go, and falls the rest of it. */
const LET_GO = 0.9;
/** How high a hammer is, from 0 on the bell to 1: lifted slowly by a step of its cam, let go, and on the bell as the beat ends. */
export function hammer(beat: number): number {
  const at = part(beat);
  return at < LET_GO ? at / LET_GO : 1 - ((at - LET_GO) / (1 - LET_GO)) ** 2;
}

/** How far below the middle of a crank its rod's other end is, where it can only go up and down. */
export const slide = (angle: number, crank: number, rod: number) =>
  Math.sqrt(rod * rod - (crank * Math.cos(angle)) ** 2) - crank * Math.sin(angle);

/** How long a blink is, as a share of the time from one to the next. */
const BLINK = 0.09;
/** How far shut an eye is, from 0 to 1: heavy where its lamps are out, and open but for a blink at each beat where they are lit. */
export function shut(beat: number, lamps: number): number {
  const at = part(beat),
    blink = at < BLINK ? Math.sin((at / BLINK) * Math.PI) : 0;
  return Math.max(0.62 * (1 - lamps), blink);
}

/** A dial, as far as its toy goes by it. */
export interface Drive {
  readonly hand: number;
}

export class Toy {
  /** Less motion was asked for: it stands, and its lamps say all there is to say. */
  calm = false;
  kind: ToyKind | null = null;
  /** How far round each dial has taken it, and which way is the right one: 1 or -1. */
  readonly turned: number[] = [];
  readonly facing: number[] = [];
  /** How far down the shafts the light is, and how bright its lamps are, 0 to 1. */
  shafts = 0;
  lamps = 0;
  /** Whether each dial has just brought it to a beat that is heard. */
  readonly rang: boolean[] = [];
  /** The beat each dial was last in. */
  private readonly was: number[] = [];

  /** Another plate is before it, with this toy or none. */
  opened({ toy, dials }: Level) {
    this.kind = toy;
    this.shafts = this.lamps = 0;
    for (const list of [this.turned, this.facing, this.rang, this.was]) list.length = 0;
    // the spring goes clockwise, which is down, so what is wanted of a dial at the spring's own speed is down too
    for (const { want } of dials) {
      this.turned.push(0);
      this.facing.push(-Math.sign(want.n));
      this.rang.push(false);
      this.was.push(NaN);
    }
  }

  /** How many beats this dial has taken it through, the right way being up; the second of two is half a beat behind the first. */
  beat(dial: number): number {
    if (!this.kind) return 0;
    return (this.turned[dial] * this.facing[dial] * BEATS[this.kind]) / TURN + dial / 2;
  }

  /** What is heard of this dial's at the beat it has just come to, in semitones over the sound of its kind. */
  note(dial: number): number {
    if (!this.kind) return 0;
    const notes = HEARD[this.kind],
      n = notes.length;
    // a beat is heard as it ends, so the first of the notes is the first beat's
    return notes[(((Math.floor(this.beat(dial)) - 1) % n) + n) % n] - dial * SECOND;
  }

  /** Its light, so long after the plate came right: -1 where it is not. */
  light(solvedFor: number) {
    this.shafts = shaftLight(solvedFor);
    this.lamps = lampLight(solvedFor);
  }

  /** How the dials stand now, and how long the plate has stood solved. */
  step(dials: readonly Drive[], solvedFor: number) {
    this.light(solvedFor);
    for (let i = 0; i < this.turned.length; i++) {
      this.turned[i] = this.calm ? 0 : dials[i].hand;
      const now = Math.floor(this.beat(i));
      this.rang[i] = this.lamps === 1 && now - this.was[i] === 1;
      this.was[i] = now;
    }
  }
}
