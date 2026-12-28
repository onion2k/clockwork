/**
 * What a stamp is doing: a rig that is in step only where one half of it stops
 * for the other. The spring lifts a sifter of sugar and lets it down on a belt
 * of biscuits, over and over, and the last wheel takes the belt along. Where
 * that goes by a jump and a wait to each stroke there is a clean star on every
 * biscuit. A wheel that never waits draws the biscuit along under the sifter,
 * and the star is a smear: as long as the belt went while it was down, for it
 * is that and is never painted on.
 *
 * It is told what the other rigs are, and how far the last wheel has really
 * turned, for its speed says nothing of its jumps. The picture of it is
 * `machines/stamp.ts`.
 */
import { clamp, frac, off, rise } from './acts/act';
import { stageTurns, type StampPlan } from './level';
import type { Told } from './rig';

const TURN = Math.PI * 2;

/** How wide the box is that it is in, its frame and all, and how far from its middle the top of that is and the foot, as `STAGE` has it. */
export const BOX = { w: 36, top: 13.4, foot: -6.6 } as const;
/** How far out a biscuit goes and a star, where it is one from each biscuit to the next. */
export const BISCUIT = 0.41,
  STAR = 0.26;
/** How far off the middle of a biscuit a star may be and be all on it: the sugar of one that comes down further out is lost on the belt. */
const ON = BISCUIT - STAR;
/** How far behind the stamp a biscuit comes on to the belt, in the oven, and how far past it one goes over the end. */
export const BEHIND = 2,
  AHEAD = 1.5;
/** How long one that has gone over is falling, until it is in the tin. */
export const FALLS = 0.45;
/** How many stars or smears there may be on one biscuit: a fourth is drawn into the nearest. */
export const MARKS = 3;
/** The stamp is on what is under it from so far before the middle of a stroke to so far after, in strokes, and is as high as it goes from so far. */
const DOWN = 0.2,
  HIGH = 0.36;
/** A jump of the belt begins a quarter of the way from the middle of one wait to the next, and is over at three quarters. */
const BEGINS = 0.25;
/** How soon it is brought into step, and how soon to the worst of it; how near is there; and how soon the stamp is held up out of the way meanwhile, and let down. */
const EASE = 4,
  WORSEN = 0.8,
  NEAR = 0.004,
  ASIDE = 3;
/** How far the belt may go in a stroke, and off the middle, and a star be a clean one. */
const CLEAN = 0.02;
/** Where in a wait the first of two strokes comes that fall to one jump: soon enough for the second to have the belt moving under it. */
const EARLY = -0.15;

/** Sugar on a biscuit: from here to here, off its middle and the way the belt goes. The two are one where the belt stood. */
export interface Mark {
  from: number;
  to: number;
}
export interface Biscuit {
  live: boolean;
  /** How far it is past the middle of the stamp, in biscuits. */
  past: number;
  /** How long ago it went over the end, or nothing where it is on the belt. */
  fell: number;
  marks: number;
  readonly mark: readonly Mark[];
}

/** The figure under the fraction that this is, near enough. */
function under(v: number): number {
  for (let d = 1; d < 48; d++) if (off(v * d) < 1e-6) return d;
  return 48;
}
/** How far `v` is from the nearest of so many places that are evenly apart in each one. */
const astray = (v: number, places: number) => v - Math.round(v * places) / places;
/** How much of a jump has been made, so far through a beat. */
const jumpedBy = (beat: number) => clamp((beat - BEGINS) / (1 - 2 * BEGINS));
/** The same over so many beats, a jump to each. */
const jumpsBy = (beats: number) => Math.floor(beats) + jumpedBy(frac(beats));

export const isClean = ({ from, to }: Mark): boolean => to - from <= CLEAN && Math.abs(from + to) / 2 <= CLEAN;

export class Stamp {
  /** How many strokes there have been: it is down in the middle of one at each whole number. */
  a = 0.5;
  /** How many biscuits the belt has gone. */
  b = 0;
  /** How high the stamp is, from 0 where it is on a biscuit. */
  up = 1;
  /** How far it is held up out of the way, while the two are brought into step. */
  private aside = 0;
  readonly biscuits: readonly Biscuit[] = Array.from({ length: 7 }, () => ({
    live: false,
    past: 0,
    fell: 0,
    marks: 0,
    mark: Array.from({ length: MARKS }, () => ({ from: 0, to: 0 })),
  }));
  /** Whether the first clean star has just been made since the plate came right, and is to be heard. */
  rang = false;
  /** Whether a star was made that was not a clean one, once the two were in step: it never is. */
  spoilt = false;
  /** Whether the two are in step. */
  inStep = false;
  private heard = false;
  /** The biscuit that the stamp is on, and which of its marks it is making; or -1 for neither. */
  private under = -1;
  private making = -1;
  private down = false;
  /** Strokes to an angle of the spring's, and biscuits to an angle of the last wheel's. */
  private readonly aTo: number;
  private readonly bTo: number;

  constructor(plan: StampPlan, want: { readonly n: number }) {
    const [spring, last] = stageTurns(plan);
    this.aTo = (spring * plan.beats[0]) / TURN;
    this.bTo = (last * plan.beats[1] * Math.sign(want.n)) / TURN;
    for (let i = 0; i < 4; i++) this.come(i - BEHIND);
  }

  /** Another biscuit is on the belt, with nothing on it. */
  private come(past: number): Biscuit {
    // where so many are falling that there is none to be had, the one that has fallen the furthest is in the tin
    const one = this.biscuits.find(({ live }) => !live) ?? this.biscuits.reduce((a, b) => (b.fell > a.fell ? b : a));
    one.live = true;
    one.past = past;
    one.fell = one.marks = 0;
    return one;
  }

  step(told: Told) {
    const { gone, turned, jumps, beat, dt, right, lit, atOnce } = told;
    this.rang = false;
    if (gone || atOnce) this.settle(told, atOnce ? 1 : 1 - Math.exp(-(right ? EASE : WORSEN) * dt));
    const away = right && !this.inStep;
    this.aside = atOnce ? 0 : clamp(this.aside + (away ? ASIDE : -ASIDE) * dt);
    if (!right) this.heard = this.spoilt = false;
    // one that was found right has nothing to be heard for
    if (atOnce) this.heard = true;
    for (const one of this.biscuits) if (one.fell && (one.fell += dt) > FALLS) one.live = false;
    const a = this.aTo * gone,
      b = this.bTo * turned,
      // no star is missed between one frame and the next, nor drawn where the belt was not
      parts = Math.max(1, Math.ceil(Math.max(a, Math.abs(b)) / 0.02)),
      // however late a frame is, what went by a jump in it stood until that began
      began = beat - (jumps * gone) / TURN,
      leapt = jumpsBy(beat) - jumpsBy(began);
    let stood = jumpsBy(began);
    for (let i = 0; i < parts; i++) {
      this.a += a / parts;
      const by = jumpsBy(began + ((beat - began) * (i + 1)) / parts);
      this.along(leapt > 1e-9 ? (b * (by - stood)) / leapt : b / parts);
      stood = by;
      this.press();
      // by where it comes down, and not by what is there, which may have been spoilt before
      if (this.inStep && this.down && this.under >= 0 && Math.abs(this.biscuits[this.under].past) > CLEAN)
        this.spoilt = true;
    }
    if (atOnce)
      for (const one of this.biscuits)
        if (one.live && one.past > 0.5) {
          one.marks = 1;
          one.mark[0].from = one.mark[0].to = 0;
        }
    if (!this.inStep || !lit || this.heard || !this.down || this.under < 0) return;
    const { marks, mark } = this.biscuits[this.under];
    if (marks === 1 && isClean(mark[0])) this.heard = this.rang = true;
  }

  /** The belt goes on, or back: what comes to the tin is in it, what is taken back is in the oven, and another comes out of that wherever there is a place for one. */
  private along(by: number) {
    this.b += by;
    const next = frac(this.b) - BEHIND;
    let there = false;
    for (let i = 0; i < this.biscuits.length; i++) {
      const one = this.biscuits[i];
      if (!one.live || one.fell) continue;
      one.past += by;
      if (one.past >= AHEAD) one.fell = 1e-6;
      else if (one.past < -BEHIND - 1e-6) one.live = false;
      else if (Math.abs(one.past - next) < 0.5) there = true;
      if ((!one.live || one.fell) && i === this.under) this.under = -1;
    }
    if (!there) this.come(next);
  }

  /** The stamp comes to where its stroke has it; and while it is down it leaves sugar on whatever is there, wherever that goes. */
  private press() {
    const u = Math.abs(astray(this.a, 1));
    this.up = Math.max(rise(DOWN, HIGH, u), rise(0, 1, this.aside));
    const down = u <= DOWN && this.aside === 0;
    if (!down) {
      this.down = false;
      this.under = this.making = -1;
      return;
    }
    // another that has come under it since it was down is marked as well
    const i = this.biscuits.findIndex(({ live, past, fell }) => live && !fell && Math.abs(past) <= ON);
    if (i !== this.under || !this.down) {
      this.under = i;
      this.making = i < 0 ? -1 : this.begin(this.biscuits[i]);
    }
    this.down = true;
    if (i < 0) return;
    const one = this.biscuits[i],
      mark = one.mark[this.making],
      at = -one.past;
    if (at < mark.from) mark.from = at;
    if (at > mark.to) mark.to = at;
  }

  /** Which of a biscuit's marks a stroke makes that comes down on it now: another, or one that is there already where it comes down on that, or there is no more room. */
  private begin(one: Biscuit): number {
    const at = -one.past;
    let nearest = -1,
      least = Infinity;
    for (let i = 0; i < one.marks; i++) {
      const { from, to } = one.mark[i],
        far = Math.max(from - at, at - to, 0);
      if (far < least) {
        least = far;
        nearest = i;
      }
    }
    if (nearest >= 0 && (least < CLEAN || one.marks === MARKS)) return nearest;
    const mark = one.mark[one.marks];
    mark.from = mark.to = at;
    return one.marks++;
  }

  /**
   * The stamp and the belt brought to where they should be: a stroke to the middle of each wait, with a biscuit under it. Where
   * all is not well they are brought to where that is seen: a belt that never waits has a biscuit go by under the stamp, one
   * that waits too seldom goes on under the second stroke of two, and one that waits too often is met by a stroke at a wait,
   * so that it is what goes by between them that is bare.
   */
  private settle({ gone, turned, speed, beat, jumps, right }: Told, by: number) {
    // as they will be when this step is over, which is when the beat is told of
    const a = this.a + this.aTo * gone,
      b = this.b + this.bTo * turned,
      strokes = this.aTo * TURN,
      each = this.bTo * speed * TURN;
    if (!jumps) {
      this.inStep = false;
      // one that stands is left where it was
      if (!each) return;
      const share = each / strokes;
      this.shift(-astray(b - share * a, under(share)) * by);
      return;
    }
    const share = jumps / strokes,
      hop = each / jumps,
      late = astray(beat - share * a - (share < 1 ? EARLY : 0), under(share)) / share,
      rest = b - hop * jumpedBy(beat),
      amiss = astray(rest - (Math.abs(hop) < 1 ? 0.25 : 0), under(hop));
    this.inStep = right && Math.abs(late) < NEAR && Math.abs(amiss) < NEAR;
    this.a += late * by;
    this.shift(-amiss * by);
    this.inStep ||= right && by === 1;
  }

  /** The belt slips on its drum, and all that is on it goes with it. */
  private shift(by: number) {
    this.b += by;
    for (const one of this.biscuits) if (!one.fell) one.past += by;
  }

  /** What is wrong with it that never should be, whatever the two do. */
  amiss(): string[] {
    const out: string[] = [];
    if (!Number.isFinite(this.a) || !Number.isFinite(this.b)) out.push('the stamp or its belt is nowhere');
    if (!(this.up >= 0 && this.up <= 1)) out.push(`the stamp is ${this.up} of the way up`);
    if (this.spoilt) out.push('the stamp is in step, and has spoilt a biscuit');
    for (const { live, past, fell, marks, mark } of this.biscuits) {
      if (!live) continue;
      if (!fell && !(past >= -BEHIND - 0.01 && past <= AHEAD + 0.01)) out.push(`a biscuit is ${past} past the stamp`);
      for (let i = 0; i < marks; i++)
        if (!(mark[i].from >= -ON && mark[i].from <= mark[i].to && mark[i].to <= ON))
          out.push('there is sugar off a biscuit');
    }
    return out;
  }
}
