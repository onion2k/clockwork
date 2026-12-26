/**
 * A sorter of sweets. The spring lets them down a glass, a run of each colour
 * at a time, and the last wheel carries the spout round over a tub in three
 * parts. Together every part fills with one colour, and otherwise they are
 * mixed, and some come down on a wall of it and go on the floor.
 */
import { Act, frac, type Cue, type Kind } from './act';

/** How many parts the tub has, and so how many colours there are; how many sweets go down in a run of one; and how many a part shows. */
export const PARTS = 3,
  RUN = 5,
  HOLDS = 12;
/** The share of a run that they go down in: there are none while the spout goes over a wall of the tub. */
const DOWN = 0.66,
  WALL = 0.06;
/** How long a sweet is on its way down the spout, and how long after that until it is on the rest, or has bounced and is gone. */
export const SLIDES = 0.16,
  DROPS = 0.35,
  BOUNCES = 1.4;
/** How many may be on their way at once. */
export const MOST = 24;

export interface Sweet {
  live: boolean;
  colour: number;
  /** How long since it was let go. */
  age: number;
  /** The part of the tub it is to go in, or -1 for none; and how far round the spout was as it came out. */
  part: number;
  from: number;
}

/** How many sweets have been let go, so many beats on. */
const count = (a: number) => {
  const run = a * PARTS,
    whole = Math.floor(run);
  return whole * RUN + Math.min(RUN, Math.ceil(((run - whole) / DOWN) * RUN));
};

export class Sweets extends Act {
  readonly falling: Sweet[] = Array.from({ length: MOST }, () => ({
    live: false,
    colour: 0,
    age: 0,
    part: -1,
    from: 0,
  }));
  /** What colour each sweet in each part is, the lowest first; each was full of its own to begin with. */
  readonly parts: number[][] = Array.from({ length: PARTS }, (_, part) => Array.from({ length: HOLDS }, () => part));
  private let = NaN;

  /** How far round the wheel that lets them down is, and the spout. */
  step({ a, b, dt, heard, calm }: Cue) {
    this.red = frac(a);
    this.blue = frac(b);
    const now = count(a);
    if (Number.isNaN(this.let)) this.let = now;
    const next = Math.floor(now / RUN) !== Math.floor(this.let / RUN);
    this.rang = heard && next;
    // what goes wrong is told of once to a run
    if (next) this.stuck = false;
    for (; this.let < now; this.let++) this.drop(Math.floor(this.let / RUN) % PARTS);
    for (const s of this.falling) {
      if (!s.live) continue;
      const was = s.age;
      s.age += dt;
      if (was < SLIDES && s.age >= SLIDES) this.leaves(s);
      if (s.part >= 0 && s.age >= SLIDES + DROPS) this.lands(s);
      else if (s.part < 0 && s.age >= SLIDES + (calm ? DROPS : BOUNCES)) s.live = false;
    }
  }

  /** The next is let go of, in the place of one that is done with. */
  private drop(colour: number) {
    const s = this.falling.find(({ live }) => !live);
    if (!s) return;
    s.live = true;
    s.colour = colour;
    s.age = 0;
    s.part = -1;
  }

  /** It is at the end of the spout, and goes in what is under that, or on a wall. */
  private leaves(s: Sweet) {
    s.from = this.blue;
    const over = s.from * PARTS,
      part = Math.floor(over),
      along = over - part;
    s.part = along > WALL && along < 1 - WALL ? part : -1;
    if (s.part !== s.colour) this.knock();
  }

  /** It is on the top of the rest, and the lowest of those has gone out at the foot. */
  private lands(s: Sweet) {
    const part = this.parts[s.part];
    for (let i = 1; i < HOLDS; i++) part[i - 1] = part[i];
    part[HOLDS - 1] = s.colour;
    s.live = false;
  }

  amiss() {
    return this.parts.every((part) => part.length === HOLDS) ? [] : ['the tub has more in it than it holds'];
  }
}

/** The spout is a little on from where the run begins, and the sweets come out of it in the middle of their part. */
export const SWEETS: Kind = { beat: 0.02, worst: [0, 0.5], act: () => new Sweets() };
