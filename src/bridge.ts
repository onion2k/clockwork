/**
 * What two rows are doing at a place that holds one of them: goats at a bridge,
 * waiters at a swing door, robins at a nest and penguins at a hole in the ice,
 * who are all told of here as goats are. Each of
 * a level's two last wheels takes a row over, from its own side to the other,
 * and each goes by jumps: a goat goes over in one, and stands on the bank for
 * the wait. Where the two wheels take turns there is never more than one of
 * them on it. Where they go together, or either never waits, two meet in the
 * middle and are both in the water.
 *
 * It is told how the two wheels go and nothing of what drives them, and tells
 * the game nothing. The picture of it is `machines/bridge.ts`.
 */
import type { Dial, TurnerKind } from './level';

const TURN = Math.PI * 2;

/** The box they are seen in, by the rig's own measure and from its middle. */
export const GORGE = { w: 52, top: 23.5, foot: -23.5 } as const;
/**
 * By the space from one goat of a row to the next: how far short of the middle one waits, how far to either side of that the
 * bridge goes, and how near the middle of one is to the other's where they have met, which is as long as a goat is.
 */
export const WAITS = 0.36,
  PLANKS = 0.25,
  LONG = 0.35;
/** How long two that have fallen take to be in the water, in seconds, and how long it is before they are gone from it. */
export const FALLS = 0.6,
  SITS = 3.4;

/** A jump begins a quarter of the way from the middle of one wait to the next, and is over at three quarters. */
const BEGINS = 0.25;
/** How soon a row that is right is where it should be, and one that is wrong where that is seen; and how near is there. */
const EASE = 6,
  WORSEN = 0.9,
  NEAR = 0.004;
/** How long the spring may turn a plate that is right before the two are in step, in seconds: they need less than half of it. */
const IN_STEP_BY = 2;

/** How far a row may go between one look at the bridge and the next. */
const STEP = 0.02;
/** How many goats of a row there is anything to be known of at once: two are to be seen, and one goes on and off at each end. */
const KNOWN = 4;

/** How one of the two wheels goes, as it is told of each frame. */
export interface Going {
  /** How far round it has gone, the way the spring goes, as an angle; and how fast it goes for the spring's one. */
  turned: number;
  speed: number;
  /** How many jumps it makes to a turn of the spring, or none where it goes steadily; and how far through a beat it is, where 0 is the middle of a wait. */
  jumps: number;
  beat: number;
}

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const frac = (v: number) => v - Math.floor(v);
/** How far `v` is from the nearest of so many places that are evenly apart in each one. */
const astray = (v: number, places: number) => v - Math.round(v * places) / places;
/** The figure under the fraction that this is, near enough. */
function under(v: number): number {
  for (let d = 1; d < 48; d++) if (Math.abs(v * d - Math.round(v * d)) < 1e-6) return d;
  return 48;
}
/** How much of a jump has been made, so far through a beat; and over so many beats, with a jump to each. */
const jumpedBy = (beat: number) => clamp((beat - BEGINS) / (1 - 2 * BEGINS));
const jumpsBy = (beats: number) => Math.floor(beats) + jumpedBy(frac(beats));

/** A row, by how many of its goats have come to the middle of the bridge. */
class Row {
  gone = 1 - WAITS;
  /** Which of those there is anything to be known of are in the water. */
  private readonly wet: boolean[] = Array<boolean>(KNOWN).fill(false);
  /** Goats to a turn of the wheel, the way that is right; and what its wheel is to do. */
  private readonly to: number;
  private readonly jumps: number;
  /** How it goes in this step, in goats: how much of it, from how far through a beat, and in how many jumps. */
  private by = 0;
  private began = 0;
  private beats = 0;
  private leapt = 0;
  private stood = 0;

  constructor({ want, beat }: Pick<Dial, 'want' | 'beat'>) {
    this.jumps = beat ? beat.n / beat.d : 1;
    this.to = (this.jumps * want.d) / want.n;
  }

  /** Goats to a turn of the spring. */
  each({ speed }: Going): number {
    return speed * this.to;
  }
  /** Whether it is taken one over at each jump, and as often as it should be. */
  isRight(how: Going): boolean {
    return how.jumps > 0 && Math.abs(how.jumps - this.jumps) < 1e-6 && Math.abs(this.each(how) - how.jumps) < 1e-6;
  }

  /** What it is to go in this step, of which `spun` is how far the spring went, in turns. */
  sets({ turned, jumps, beat }: Going, spun: number) {
    this.by = (this.to * turned) / TURN;
    // however late a frame is, what went by a jump in it stood until that began
    this.beats = jumps * spun;
    this.began = beat - this.beats;
    this.stood = jumpsBy(this.began);
    this.leapt = jumpsBy(beat) - this.stood;
  }
  get most(): number {
    return Math.abs(this.by);
  }
  /** On to so much of this step. */
  goes(share: number, of: number) {
    const by = jumpsBy(this.began + this.beats * share);
    this.slip(this.leapt > 1e-9 ? (this.by * (by - this.stood)) / this.leapt : this.by * of);
    this.stood = by;
  }
  /** Where it stands in the wait that this step began in, or came to it from, where it goes so many goats to a jump; and where it would be if it went steadily. */
  rest(hop: number): number {
    return this.gone - hop * jumpedBy(frac(this.began));
  }
  mean(how: Going): number {
    const hop = how.jumps ? this.each(how) / how.jumps : 0;
    return this.rest(hop) + hop * frac(this.began);
  }
  /** So far on, or back, with whoever comes into sight at either end dry. */
  slip(by: number) {
    const was = Math.round(this.gone);
    this.gone += by;
    const now = Math.round(this.gone);
    for (let n = was; n !== now; n += Math.sign(now - was)) this.wet[place(n + 2 * Math.sign(now - was))] = false;
  }
  /** Which of them is nearest the middle, and how far past that it is. */
  get first(): number {
    return Math.round(this.gone);
  }
  get past(): number {
    return this.gone - this.first;
  }
  /** Whether this one of them is in the water, or has been: it is not to be seen in the row again. */
  isWet(n: number): boolean {
    return this.wet[place(n)];
  }
  /** Whoever is nearest the middle has fallen in. */
  dunk() {
    this.wet[place(this.first)] = true;
  }
  get isOn(): boolean {
    return Math.abs(this.past) < PLANKS && !this.isWet(this.first);
  }
}
const place = (n: number) => ((n % KNOWN) + KNOWN) % KNOWN;

export class Bridge {
  /** The first last wheel's, and the other's, which goes the other way to it. */
  readonly rows: readonly [Row, Row];
  /** Where two met last, from the middle and the way that the first row goes, and how long ago. */
  readonly fell = { at: 0, since: Infinity };
  /** Whether anything has been over yet, or has not got there; and whether the last that tried did. */
  made = false;
  well = true;
  /** Whether the two take turns as they should, and are where they should be for it. */
  inStep = false;
  /** Whether two were on it at once when they were in step: it never is. */
  spoilt = false;
  /** Whether one of each has just been over since the plate came right, and is to be heard. */
  rang = false;
  /** How long they have been at it, for what goes by the clock. */
  clock = 0;
  /** How long it has been right for, with the spring turning. */
  private rightFor = 0;
  private heard = false;
  private readonly over = [false, false];

  /** `way` is which way the first row goes, 1 to the right; and `kind` what it is that they take turns at, which is all one to them. */
  constructor(
    dials: readonly Pick<Dial, 'want' | 'beat'>[],
    readonly way: 1 | -1 = 1,
    readonly kind: TurnerKind = 'bridge',
  ) {
    this.rows = [new Row(dials[0]), new Row(dials[1])];
  }

  /** `gone` is how far the spring has turned, as an angle. */
  step(
    how: readonly [Going, Going],
    { gone, dt, right, lit, atOnce }: { gone: number; dt: number; right: boolean; lit: boolean; atOnce: boolean },
  ) {
    const { rows, fell } = this;
    this.rang = false;
    this.clock += dt;
    if (atOnce) {
      fell.since = Infinity;
      this.made = this.well = this.heard = true;
    } else fell.since += dt;
    if (!right) this.heard = this.spoilt = this.over[0] = this.over[1] = false;
    for (const i of BOTH) rows[i].sets(how[i], gone / TURN);
    if (!right) this.rightFor = 0;
    // a frame that comes late is one look at them, however long it was
    else if (gone) this.rightFor += Math.min(dt, 0.1);
    if (gone || atOnce) this.settle(how, right, atOnce ? 1 : 1 - Math.exp(-(right ? EASE : WORSEN) * dt));
    else this.inStep &&= right;

    const parts = Math.max(1, Math.ceil(Math.max(rows[0].most, rows[1].most) / STEP));
    for (let p = 1; p <= parts; p++) {
      for (const i of BOTH) {
        const row = rows[i],
          was = row.gone;
        row.goes(p / parts, 1 / parts);
        // it is over where it steps off the far end, the way it should go
        const n = Math.floor(row.gone - PLANKS);
        if (n > Math.floor(was - PLANKS) && !row.isWet(n)) {
          this.made = this.well = true;
          this.over[i] = this.inStep && lit;
        }
      }
      if (rows[0].isOn && rows[1].isOn) this.meet(right);
    }
    if (this.heard || !this.over[0] || !this.over[1]) return;
    this.heard = this.rang = true;
  }

  /** There are two on it. They have met where there is no more room between them, and are in the water. */
  private meet(right: boolean) {
    if (this.inStep) this.spoilt = true;
    const [a, b] = this.rows;
    // a plate that has just come right is put in order, and nobody is to fall in for that
    if (right || Math.abs(a.past + b.past) >= LONG) return;
    this.fell.at = (a.past - b.past) / 2;
    this.fell.since = 0;
    this.made = true;
    this.well = false;
    a.dunk();
    b.dunk();
  }

  /**
   * The two rows brought to where they should be: a row that waits as it should has its goats on the banks as it does. Where
   * a wheel is wrong its row is brought to where that is seen: one that stops anywhere stops with a goat in the middle of the
   * bridge, and one that never stops has one there as the other row has.
   */
  private settle(how: readonly [Going, Going], right: boolean, by: number) {
    let near = true;
    for (const i of BOTH) {
      const row = this.rows[i],
        out = this.amissOf(row, how[i], this.rows[1 - i], how[1 - i]);
      if (Math.abs(out) >= NEAR) near = false;
      row.slip(-out * by);
    }
    this.inStep = right && (near || by === 1);
  }
  private amissOf(row: Row, how: Going, other: Row, others: Going): number {
    const each = row.each(how);
    // one that stands is left where it was
    if (!each) return 0;
    if (how.jumps) {
      const hop = each / how.jumps,
        rest = row.rest(hop);
      return row.isRight(how) ? astray(rest - (1 - WAITS), 1) : astray(rest, under(hop));
    }
    const theirs = other.each(others);
    if (!theirs) return 0;
    const share = each / theirs;
    return astray(row.gone - share * other.mean(others), under(share));
  }

  /** What is wrong with it that never should be, whatever the two do. */
  amiss(): string[] {
    const out: string[] = [];
    if (!Number.isFinite(this.rows[0].gone + this.rows[1].gone)) out.push('a row of those who take turns is nowhere');
    if (this.spoilt) out.push('the two take turns, and there were two at once where there is room for one');
    if (this.rightFor > IN_STEP_BY && !this.inStep)
      out.push(`the plate has been right for ${this.rightFor} s, and the two do not take turns yet`);
    if (!(Math.abs(this.fell.at) <= PLANKS)) out.push(`two met ${this.fell.at} from the middle`);
    return out;
  }
}
const BOTH = [0, 1] as const;
