/**
 * What a machine is doing that is in step only where one half of it stops for
 * the other. The spring works the first over and over, a stroke at a time, and
 * the last wheel takes a row of things by under it. Where that goes by a jump
 * and a wait to each stroke there is one of them under every stroke, standing,
 * and each is as it should be. A wheel that never waits draws the thing along
 * while the stroke is at work on it, and that is spoilt: by as much as the row
 * went while the stroke was down, for it is that and is never painted on.
 *
 * A stamp is the first of them: a sifter of sugar that is let down on a belt of
 * biscuits, and what is said here is mostly said of that. What is a kind's own
 * is in `WAYS`, and the picture of each is a file in `machines`.
 *
 * It is told what the other rigs are, and how far the last wheel has really
 * turned, for its speed says nothing of its jumps.
 */
import { clamp, frac, off, rise } from './acts/act';
import { stageTurns, type HaltKind, type HaltPlan } from './level';
import type { Told } from './rig';

const TURN = Math.PI * 2;

/** What is one kind's own. All along the row is told in things, from one to the next. */
export interface Way {
  /** How wide the box is that it is in, its frame and all, and how far from its middle the top of that is and the foot, as `STAGE` has it. */
  readonly box: { readonly w: number; readonly top: number; readonly foot: number };
  /** How far behind the stroke a thing comes into the row, which is so many whole ones, how far past it one goes out, and how many seconds that one is falling. */
  readonly behind: number;
  readonly ahead: number;
  readonly falls: number;
  /** Whether the row has no end to it, and comes on again from the far side of the box where it is taken back. */
  readonly endless: boolean;
  /** How far off the middle of a thing a stroke may be and still be on it. */
  readonly on: number;
  /** Where in a thing the strokes are brought to that fall on a row which never waits: where it is best seen that it should. */
  readonly meets: number;
  /** A stroke is at work from so far before the middle of it to so far after, in strokes, and is as high as it goes from so far. */
  readonly down: number;
  readonly high: number;
  /** Whether somebody gets on at a stroke, or is taken off, and nothing is done to what is under it. */
  readonly boards?: true;
  /** Whether what goes by between two strokes would come to no harm: a row that waits too often is met in the middle of a jump then, where it does. */
  readonly crosses?: true;
}
/** How far out a biscuit goes and a star, where it is one from each biscuit to the next. */
export const BISCUIT = 0.41,
  STAR = 0.26;
/**
 * What all of those have that stand beside the plate: a tall box, and a row that goes from the one side of it to the other.
 * What stands high in one is seen past the edge of its board if it goes out so far, so that the box of those is narrower.
 */
const BESIDE = { box: { w: 46, top: 23.5, foot: -23.5 }, behind: 3, ahead: 2.7, falls: 0, endless: true } as const;
export const WAYS: Readonly<Record<HaltKind, Way>> = {
  // a biscuit comes out of an oven and goes into a tin, and the sugar of a star that is not all on one is lost on the belt
  stamp: {
    box: { w: 36, top: 13.4, foot: -6.6 },
    behind: 2,
    ahead: 1.5,
    falls: 0.45,
    endless: false,
    on: BISCUIT - STAR,
    meets: 0,
    down: 0.2,
    high: 0.36,
  },
  // the lamp is open to a picture for as long as this, and the next is brought round while it is shut off
  show: { ...BESIDE, box: { ...BESIDE.box, w: 52 }, on: 0.5, meets: 0, down: 0.22, high: 0.3 },
  // an egg is as soon broken as it is down, and lands on a ridge of the box where that is on the move
  hen: { ...BESIDE, on: 0.5, meets: 0.4, down: 0.1, high: 0.32 },
  // the milk runs all the while the tap is open
  milk: { ...BESIDE, on: 0.5, meets: 0.35, down: 0.2, high: 0.3 },
  // the needle is through the cloth for as long as this, and draws it along
  sew: { ...BESIDE, on: 0.5, meets: 0.35, down: 0.12, high: 0.34 },
  // a knife is in the loaf, which is pushed on into it
  bread: { ...BESIDE, on: 0.5, meets: 0.34, down: 0.14, high: 0.34 },
  // six seats, that are seen the whole way round: from the one before the step to the one before that again
  wheel: { ...BESIDE, behind: 1, ahead: 5.5, on: 0.5, meets: 0.4, down: 0.2, high: 0.3, boards: true },
  // a truck is as long as two of anything else
  station: { ...BESIDE, behind: 2, ahead: 1.6, on: 0.5, meets: 0.4, down: 0.2, high: 0.3, boards: true },
  // a car is a floor from the next, and they come by from under the lowest that is seen to over the highest
  hoist: { ...BESIDE, behind: 2, ahead: 2.2, on: 0.5, meets: 0.4, down: 0.18, high: 0.34, boards: true },
  // it is the space between two ducks that a cart goes through, and one that is on the move has a duck in it
  ducks: { ...BESIDE, behind: 2, ahead: 2, on: 0.5, meets: 0.3, down: 0.05, high: 0.3, crosses: true },
  // she has a fish off its stalk, and that goes on without it
  heron: { ...BESIDE, on: 0.5, meets: 0.4, down: 0.1, high: 0.36, boards: true },
  // a scene is as long as two of anything else, and the curtain is up on one for as long as this
  theatre: {
    ...BESIDE,
    box: { ...BESIDE.box, w: 52 },
    behind: 2,
    ahead: 1.6,
    on: 0.5,
    meets: 0.4,
    down: 0.2,
    high: 0.3,
  },
};
/** How many marks there may be on one thing: a fourth is drawn into the nearest. */
export const MARKS = 3;
/** A jump of the row begins a quarter of the way from the middle of one wait to the next, and is over at three quarters. */
const BEGINS = 0.25;
/** How soon it is brought into step, and how soon to the worst of it; how near is there; and how soon the stroke is held up out of the way meanwhile, and let down. */
const EASE = 4,
  WORSEN = 0.8,
  NEAR = 0.004,
  ASIDE = 3;
/** How far the row may go in a stroke, and off the middle, and a mark be a clean one. */
const CLEAN = 0.02;
/** Where in a wait the first of two strokes comes that fall to one jump: soon enough for the second to have the row moving under it. */
const EARLY = -0.15;
/** Where in a jump a stroke comes that has to find somebody part of the way over: not in the very middle, which is as near to the next of them. */
const CROSSING = 0.4;

/** What a stroke did to a thing: from here to here, off its middle and the way the row goes. The two are one where the row stood. */
export interface Mark {
  from: number;
  to: number;
  /** Where it began, and how many strokes there have been to it. */
  at: number;
  times: number;
}
export interface Thing {
  live: boolean;
  /** How far it is past the middle of the stroke, in things. */
  past: number;
  /** How long ago it went over the end, or nothing where it is in the row. */
  fell: number;
  marks: number;
  readonly mark: readonly Mark[];
  /** Who has got on it, by their place in the line from the first there was; or nobody, below nought. */
  who: number;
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

export const isClean = ({ from, to }: Pick<Mark, 'from' | 'to'>): boolean =>
  to - from <= CLEAN && Math.abs(from + to) / 2 <= CLEAN;
/** Whether a thing is just as it should be: one stroke to it, and that a clean one. */
export const isWell = ({ marks, mark }: Pick<Thing, 'marks' | 'mark'>): boolean =>
  marks === 1 && mark[0].times === 1 && isClean(mark[0]);

/** Whether the space between two ducks was no longer where a stroke was: she who comes after it was. */
export const isHit = ({ marks, mark }: Pick<Thing, 'marks' | 'mark'>): boolean => {
  for (let i = 0; i < marks; i++) if (mark[i].from < -HIT) return true;
  return false;
};
/** How far one may have set out over the road, and not be under what goes along it. */
const HIT = 0.12;

/** Who is not there. */
const NOBODY = -1;
/** How soon after somebody has got on the next of the line is at the front of it, in strokes: while the row goes by to another. */
const COMES = 0.45;

/** What a stroke leaves where all is well. */
const WELL: Mark = { from: 0, to: 0, at: 0, times: 1 };

export class Halt {
  /** How many strokes there have been: it is down in the middle of one at each whole number. */
  a = 0.5;
  /** How many things the row has gone by. */
  b = 0;
  /** How high the stroke is, from 0 where it is on a thing. */
  up = 1;
  /** How far it is held up out of the way, while the two are brought into step. */
  aside = 0;
  readonly things: readonly Thing[] = Array.from({ length: 7 }, () => ({
    live: false,
    past: 0,
    fell: 0,
    marks: 0,
    who: NOBODY,
    mark: Array.from({ length: MARKS }, () => ({ from: 0, to: 0, at: 0, times: 0 })),
  }));
  /** The last that a stroke has been at, for as long as there is not another: which of the row it was, counted from the first, and the mark. */
  readonly last = { which: 0, marks: 0, who: NOBODY, mark: [{ from: 0, to: 0, at: 0, times: 0 }] };
  /** Who is first in the line of those that wait to get on, and how far they have come to the front of it. There are always some on already. */
  served = 8;
  coming = 1;
  /** Whether the first clean mark has just been made since the plate came right, and is to be heard. */
  rang = false;
  /** Whether a mark was made that was not a clean one, once the two were in step: it never is. */
  spoilt = false;
  /** Whether the two are in step. */
  inStep = false;
  private heard = false;
  /** The thing that the stroke is on, and which of its marks it is making; or -1 for neither. */
  private under = -1;
  private making = -1;
  private down = false;
  /** Strokes to an angle of the spring's, and things to an angle of the last wheel's. */
  private readonly aTo: number;
  private readonly bTo: number;
  private readonly way: Way;

  constructor(
    readonly plan: HaltPlan,
    want: { readonly n: number },
  ) {
    this.way = WAYS[plan.kind];
    const [spring, last] = stageTurns(plan);
    this.aTo = (spring * plan.beats[0]) / TURN;
    this.bTo = (last * plan.beats[1] * Math.sign(want.n)) / TURN;
    const { behind, ahead } = this.way;
    for (let past = -behind; past < ahead; past++) this.come(past);
  }

  /** Another thing is in the row, with nothing done to it. */
  private come(past: number): Thing {
    // where so many are falling that there is none to be had, the one that has fallen the furthest is gone
    const one = this.things.find(({ live }) => !live) ?? this.things.reduce((a, b) => (b.fell > a.fell ? b : a));
    one.live = true;
    one.past = past;
    one.fell = one.marks = 0;
    one.who = NOBODY;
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
    for (const one of this.things) if (one.fell && (one.fell += dt) > this.way.falls) one.live = false;
    const a = this.aTo * gone,
      b = this.bTo * turned,
      // nothing is missed between one frame and the next, nor done where the row was not
      parts = Math.max(1, Math.ceil(Math.max(a, Math.abs(b)) / 0.02)),
      // however late a frame is, what went by a jump in it stood until that began
      began = beat - (jumps * gone) / TURN,
      leapt = jumpsBy(beat) - jumpsBy(began);
    let stood = jumpsBy(began);
    for (let i = 0; i < parts; i++) {
      this.a += a / parts;
      this.coming = Math.min(1, this.coming + a / parts / COMES);
      const by = jumpsBy(began + ((beat - began) * (i + 1)) / parts);
      this.along(leapt > 1e-9 ? (b * (by - stood)) / leapt : b / parts);
      stood = by;
      this.press();
      // by where it comes down, and not by what is there, which may have been spoilt before
      if (this.inStep && this.down && this.under >= 0 && Math.abs(this.things[this.under].past) > CLEAN)
        this.spoilt = true;
    }
    if (atOnce)
      for (const one of this.things)
        if (one.live && one.past > 0.5) {
          one.marks = 1;
          one.who = this.served - Math.round(one.past);
          Object.assign(one.mark[0], WELL);
          if (one.past < 1.5) this.keep(one, one.mark[0]);
        }
    if (!this.inStep || !lit || this.heard || !this.down || this.under < 0) return;
    if (isWell(this.things[this.under])) this.heard = this.rang = true;
  }

  /** The row goes on, or back: what comes to the end of it goes over, what is taken back is out of sight, and another comes wherever there is a place for one. */
  private along(by: number) {
    const { behind, ahead } = this.way;
    this.b += by;
    const next = frac(this.b) - behind;
    let there = false;
    for (let i = 0; i < this.things.length; i++) {
      const one = this.things[i];
      if (!one.live || one.fell) continue;
      one.past += by;
      if (one.past >= ahead) one.fell = 1e-6;
      else if (one.past < -behind - 1e-6) one.live = false;
      else if (Math.abs(one.past - next) < 0.5) there = true;
      if ((!one.live || one.fell) && i === this.under) this.under = -1;
    }
    if (!there) this.come(next);
    if (!this.way.endless || by >= 0) return;
    // and at the far side of one that is taken back
    const last = frac(this.b) + Math.ceil(ahead - frac(this.b)) - 1;
    if (!this.things.some(({ live, fell, past }) => live && !fell && Math.abs(past - last) < 0.5)) this.come(last);
  }

  /** The stroke is where it is by now; and while it is down it leaves its mark on whatever is there, wherever that goes. */
  private press() {
    const { down: works, high, on } = this.way,
      u = Math.abs(astray(this.a, 1));
    this.up = Math.max(rise(works, high, u), rise(0, 1, this.aside));
    const down = u <= works && this.aside === 0;
    if (!down) {
      if (this.down) this.off();
      this.down = false;
      this.under = this.making = -1;
      return;
    }
    // another that has come under it since it was down is marked as well
    const i = this.things.findIndex(({ live, past, fell }) => live && !fell && Math.abs(past) <= on);
    if (i !== this.under || !this.down) {
      this.under = i;
      this.making = i < 0 ? -1 : this.begin(this.things[i]);
      if (i >= 0 && this.things[i].who < 0 && !this.down) this.things[i].who = this.served;
    }
    this.down = true;
    if (i < 0) return;
    const one = this.things[i],
      mark = one.mark[this.making],
      at = -one.past;
    if (at < mark.from) mark.from = at;
    if (at > mark.to) mark.to = at;
    // nobody gets on what is on the move
    if (one.who === this.served && !isClean(mark)) one.who = NOBODY;
    this.keep(one, mark);
  }

  /** A stroke is over: whoever set out while it was down is on, and the next of them comes up. */
  private off() {
    if (this.under < 0 || this.things[this.under].who !== this.served) return;
    this.served++;
    this.coming = 0;
  }

  /** What has just been done, kept for what is to show it after it has gone by. */
  private keep({ past, who }: Thing, { from, to, at, times }: Mark) {
    const { last } = this,
      [mark] = last.mark;
    last.which = Math.round(this.b - past);
    last.marks = 1;
    last.who = who;
    mark.from = from;
    mark.to = to;
    mark.at = at;
    mark.times = times;
  }

  /** Which of a thing's marks a stroke makes that comes down on it now: another, or one that is there already where it comes down on that, or there is no more room. */
  private begin(one: Thing): number {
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
    if (nearest >= 0 && (least < CLEAN || one.marks === MARKS)) {
      one.mark[nearest].times++;
      return nearest;
    }
    const mark = one.mark[one.marks];
    mark.from = mark.to = mark.at = at;
    mark.times = 1;
    return one.marks++;
  }

  /**
   * The stroke and the row brought to where they should be: a stroke to the middle of each wait, with a thing under it. Where
   * all is not well they are brought to where that is seen: a row that never waits has a thing go by under the stroke, one
   * that waits too seldom goes on under the second stroke of two, and one that waits too often is met by a stroke at a wait,
   * so that it is what goes by between them that has nothing done to it.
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
      this.shift(-astray(b - share * a - this.way.meets, under(share)) * by);
      return;
    }
    const share = jumps / strokes,
      hop = each / jumps,
      late =
        astray(beat - share * a - (share < 1 ? EARLY : share > 1 && this.way.crosses ? CROSSING : 0), under(share)) /
        share,
      rest = b - hop * jumpedBy(beat),
      amiss =
        share > 1 && Math.abs(hop) < 1 && this.way.crosses
          ? // two short jumps make a whole one, and it is not the harmless one of them that the stroke has to come in
            astray(
              b - hop * (jumpsBy(share * a + CROSSING) - jumpedBy(CROSSING)) - this.way.meets,
              under(each / strokes),
            )
          : astray(rest - (Math.abs(hop) < 1 ? 0.25 : 0), under(hop));
    this.inStep = right && Math.abs(late) < NEAR && Math.abs(amiss) < NEAR;
    this.a += late * by;
    this.shift(-amiss * by);
    this.inStep ||= right && by === 1;
  }

  /** Whether the last that a stroke was at is as it should be: somebody is on it, where that is what it was for, and it is no worse for another stroke. */
  get good(): boolean {
    return this.way.boards ? this.last.who >= 0 : this.way.crosses ? !isHit(this.last) : isWell(this.last);
  }

  /** The row slips on what takes it along, and all that is in it goes with it. */
  private shift(by: number) {
    this.b += by;
    for (const one of this.things) if (!one.fell) one.past += by;
  }

  /** What is wrong with it that never should be, whatever the two do. */
  amiss(): string[] {
    const out: string[] = [],
      { behind, ahead, on } = this.way;
    if (!Number.isFinite(this.a) || !Number.isFinite(this.b)) out.push('the stroke or the row under it is nowhere');
    if (!(this.up >= 0 && this.up <= 1)) out.push(`the stroke is ${this.up} of the way up`);
    if (this.spoilt) out.push('the two are in step, and a thing was spoilt');
    for (const { live, past, fell, marks, mark } of this.things) {
      if (!live) continue;
      if (!fell && !(past >= -behind - 0.01 && past <= ahead + 0.01)) out.push(`a thing is ${past} past the stroke`);
      for (let i = 0; i < marks; i++)
        if (!(mark[i].from >= -on && mark[i].from <= mark[i].to && mark[i].to <= on))
          out.push('there is a mark off the edge of a thing');
    }
    return out;
  }
}
