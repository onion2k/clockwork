/**
 * A sorter of sweets. The spring lets them down a glass, a run of each colour
 * at a time, and the last wheel carries the spout round over a tub in three
 * parts. Together every part fills with one colour, and otherwise they are
 * mixed, and some come down on a wall of it and go on the floor.
 */
import { Act, frac, type Cue, type Kind } from './act';

/** How many parts the tub has, and so how many colours there are; and how many sweets go down in a run of one. */
export const PARTS = 3,
  RUN = 5;
/** How many piles the sweets in a part are in, side by side; how many are in one; and so how many a part has. The lowest of a pile is in the hole under it, on its way out. */
export const PILES = 5,
  DEEP = 4,
  HOLDS = PILES * DEEP;
/** The share of a run that they go down in: there are none while the spout goes over a wall of the tub, which takes up this much of a part at each end of it. */
export const DOWN = 0.78,
  WALL = 0.1;
/** How long a sweet is on its way down the spout, how long after that it is on the rest or on a wall, and how soon a pile that has had one is still. */
export const SLIDES = 0.25,
  DROPS = 0.25,
  SETTLES = 0.2;
/** One that came down on a wall is so long in getting to the floor, lies there, and rolls off the edge of the boards. */
export const BOUNCES = 0.9,
  LIES = 6.5,
  ROLLS = 0.6;
/** How many have a place to lie in: one more, and the first of them rolls off to make room. */
export const SPACES = 7;
/** How many may be on their way at once, or on the floor. */
export const MOST = 48;
/** How much longer a pile has to have been without, in seconds, for a sweet to go to it that came down on the one beside it. */
const BESIDE = 0.5;

export interface Sweet {
  live: boolean;
  /** Which it is, of all that have been let go; and so its colour. */
  id: number;
  colour: number;
  /** How long since it was let go. */
  age: number;
  /** The part of the tub it is to go in, or -1 for none; and how far round the spout was as it came out. */
  part: number;
  from: number;
  /** How many went on the floor before it, of those that do. */
  nth: number;
}
/** The top of a pile: how long since it had a sweet, and how far round the spout was for that one. */
export interface Top {
  ago: number;
  from: number;
}

/** How many sweets have been let go, so many beats on; when each is; and what colour it is. */
export const count = (a: number) => {
  const run = a * PARTS,
    whole = Math.floor(run);
  return whole * RUN + Math.min(RUN, Math.ceil(((run - whole) / DOWN) * RUN));
};
export const letAt = (id: number) => (Math.floor(id / RUN) + ((id % RUN) / RUN) * DOWN) / PARTS;
export const colourOf = (id: number) => Math.floor(id / RUN) % PARTS;
const ALL = [0, 1, 2];

export class Sweets extends Act {
  /** Each takes the place of one that has long been done with. */
  readonly falling: Sweet[] = Array.from({ length: MOST }, () => ({
    live: false,
    id: 0,
    colour: 0,
    age: 0,
    part: -1,
    from: 0,
    nth: 0,
  }));
  /** What colour each sweet in each part is, a pile after another and the lowest of each first; a part was full of its own to begin with. */
  readonly parts: number[][] = Array.from({ length: PARTS }, (_, part) => Array.from({ length: HOLDS }, () => part));
  readonly tops: Top[][] = Array.from({ length: PARTS }, () =>
    Array.from({ length: PILES }, () => ({ ago: SETTLES, from: 0 })),
  );
  private let = NaN;
  /** How many have gone on the floor, and the last run that something was told of. */
  private spilt = 0;
  private told = -1;

  step({ a, b, dt, heard, calm }: Cue) {
    this.red = frac(a);
    this.blue = frac(b);
    const now = count(a);
    if (Number.isNaN(this.let)) this.let = now;
    for (; this.let < now; this.let++) this.drop(this.let);
    for (const part of this.tops) for (const top of part) top.ago += dt;
    for (const s of this.falling) {
      if (!s.live) continue;
      const was = s.age;
      s.age += dt;
      if (was < SLIDES && s.age >= SLIDES) this.leaves(s);
      const down = was < SLIDES + DROPS && s.age >= SLIDES + DROPS;
      if (down && s.part !== s.colour) this.wrong(Math.floor(s.id / RUN));
      if (s.part >= 0) {
        if (!down) continue;
        this.lands(s);
        // the last of a run is heard as it goes down on its own
        if (heard && s.part === s.colour && s.id % RUN === RUN - 1) this.rang = true;
        continue;
      }
      if (s.age < SLIDES + DROPS) continue;
      const lain = s.age - SLIDES - DROPS - BOUNCES;
      if (calm || lain >= LIES + ROLLS) s.live = false;
      else if (lain < LIES && s.nth < this.spilt - SPACES) s.age += LIES - lain;
    }
  }

  private drop(id: number) {
    const s = this.falling[id % MOST];
    s.live = true;
    s.id = id;
    s.colour = colourOf(id);
    s.age = 0;
    s.part = -1;
  }

  /** What goes wrong is told of once to a run, or it would be a rattle. */
  private wrong(run: number) {
    if (run !== this.told) this.stuck = false;
    this.told = run;
    this.knock();
  }

  /** It is at the end of the spout, and will go in what is under that, or on a wall. */
  private leaves(s: Sweet) {
    s.from = this.blue;
    const over = s.from * PARTS,
      part = Math.floor(over),
      along = over - part;
    s.part = along > WALL && along < 1 - WALL ? part : -1;
    if (s.part < 0) s.nth = this.spilt++;
  }

  /** It goes to the pile that has been longest without, of those that are near, and the lowest in that goes out at the foot. */
  private lands(s: Sweet) {
    const part = this.parts[s.part],
      tops = this.tops[s.part],
      along = s.from * PARTS - s.part,
      // which pile it is over, and how far from that to the next
      over = ((along - WALL) / (1 - 2 * WALL)) * PILES - 0.5;
    let pile = 0,
      most = -Infinity;
    for (let i = 0; i < PILES; i++) {
      const wants = tops[i].ago - BESIDE * Math.abs(i - over);
      if (wants <= most) continue;
      most = wants;
      pile = i;
    }
    const top = (pile + 1) * DEEP - 1;
    for (let i = top - DEEP + 1; i < top; i++) part[i] = part[i + 1];
    part[top] = s.colour;
    tops[pile].ago = 0;
    tops[pile].from = s.from;
    s.live = false;
  }

  amiss() {
    const out: string[] = [];
    if (this.parts.some((part) => part.length !== HOLDS)) out.push('the tub has more in it than it holds');
    if (this.parts.some((part) => part.some((colour) => !ALL.includes(colour))))
      out.push('there is a sweet of no colour');
    return out;
  }
}

/** The spout is a little on from the wall of a part as the run of its colour begins, and the middle one of that is out by the time it is over the middle. */
export const SWEETS: Kind = { beat: 0.008, worst: [0, 0.5], act: () => new Sweets() };
