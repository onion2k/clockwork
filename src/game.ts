/**
 * The game itself, without the picture or the page: the level that is open,
 * the wheels on its plate and the chain round two of them, what may be done
 * to them, and time, which turns them. There is no chance in it: the same
 * things done give the same game.
 *
 * What happens is told to `events`, for whoever shows it: the browser turns
 * it into sound and a picture; the fuzzer and the tests leave it out, or
 * keep a note of it. Nothing here waits on anything there, so the same game
 * runs in the page and in Node, and what the tests try is what is played.
 *
 * On a level whose spring's wheel changes over (`plans/shifting.md`) the plate goes one way with that wheel down and another
 * with it up. `level` is the level as it is listed, and `half` is it as the wheel now stands: what asks how the plate goes
 * now asks the half, and what asks what may go on, or what the answers are, may ask either.
 *
 * On a level with two steppers each faces one half of the beat or the other, which a tap turns, and the plate is solved only
 * where the two take turns.
 */
import answersFile from './answers.json';
import { numberOfDay } from './days';
import { deadEnd, GOLD_AFTER, holding, learnt } from './gold';
import { has, steps, type Step } from './hint';
import type { Level, Size } from './level';
import { LEVELS } from './levels';
import { Motion, SPRING_SPEED, type Reading, type Snapshot } from './motion';
import { asSaved, fromSaved, type Progress, type SavedPiece } from './progress';
import { runOf, Shuttle } from './shuttle';
import {
  allRight,
  allWheels,
  chainsOf,
  facesOf,
  fits,
  isChain,
  meshes,
  same,
  solved,
  wanted,
  wheelsOf,
  without,
  type Chain,
  type Part,
  type Piece,
  type Refusal,
  type Tier,
  type Wants,
} from './train';

/** `stays` is of a wheel that is the level's own, which is not to be taken up, and `rusted on` of one with no dial to it. */
export type Refused = Refusal | 'none left' | 'missing' | 'nothing there' | 'stays' | 'rusted on';

/** Every answer to every level, by its id. */
export type Answers = Readonly<Partial<Record<string, readonly (readonly Piece[])[]>>>;

/** The puzzles for the days that are shown, newest first, and their answers (`days.ts`). */
export interface Days {
  readonly levels: readonly Level[];
  readonly answers: Answers;
}

export interface Content {
  readonly levels: readonly Level[];
  readonly answers: Answers;
  /** Where there is a puzzle for each day, beside the levels and not among them. */
  readonly days?: Days;
}

/** The levels the game ships with, and their answers as the levels gate wrote them. */
export const CONTENT: Content = { levels: LEVELS, answers: answersFile as unknown as Answers };

/** A hole and a tier, which is where a wheel is. */
export interface Place {
  readonly hole: number;
  readonly tier: Tier;
}

/** What lies in the tray: wheels by their size, a chain, and a stepper, which is a 2 but is no answer to being asked for one. */
export type Kind = Size | 'chain' | 'step';

/** A wheel in the hand, and where on the plate it came from: null for the tray. */
export interface HeldWheel {
  readonly size: Size;
  readonly from: Place | null;
}
/** The chain in the hand, and the wheels it came off. */
export interface HeldChain {
  readonly size: 'chain';
  readonly from: Chain | null;
}
/** The stepper in the hand, and where it came off. */
export interface HeldStep {
  readonly size: 'step';
  readonly from: Place | null;
}
export type Held = HeldWheel | HeldChain | HeldStep;

/** What happens, for whoever shows it. Every one may be left out. */
export interface GameEvents {
  opened?(id: string): void;
  /** The spring of a level that waits has been let go, told before anything that comes of it. */
  ran?(): void;
  placed?(piece: Piece): void;
  /** `gold` where it was known to be right, and did not go only because its wheel did. */
  lifted?(piece: Piece, gold: boolean): void;
  /** The stepper in this hole has been turned to face the other half of the beat, or turned back by an undo. */
  faced?(hole: number): void;
  refused?(why: Refused): void;
  /** The spring's wheel has begun to change over, to the upper tier or back to the lower. */
  turned?(up: boolean): void;
  locked?(): void;
  freed?(): void;
  /** Something has been put on, and the plate can go no further: with how many on it are right (`gold.ts`). */
  ended?(right: number): void;
  /** `best` where it is fewer wheels than ever before on the level, the first time among them. */
  solved?(id: string, spent: number, best: boolean): void;
}

/** How many steps back can be taken: enough to undo any amount of trying, and a list that cannot grow for ever. */
export const UNDO_LIMIT = 200;

/** How long why the last thing did not go on is said, and how long after a level is solved the next is offered. */
export const SAID_FOR = 2.5,
  NEXT_AFTER = 1.2;
/** How long the spring of a level that waits runs for a plate that is not right, in seconds of game time. */
export const RUNS_FOR = 3;
/** Which way the spring goes, as the sign of an angle: what turns is told as so much of a turn that way. */
const WAY = Math.sign(SPRING_SPEED);
/** A hair of slack, so that a time added up in sixtieths has arrived when it should. */
const HAIR = 1e-9;

/** How many are gold on a plate that has come to a dead end, as it is said. */
export type Told = 'none' | 'one' | 'some';

/** What the last time the spring was let go came to, where it did not solve the plate. */
export type Went = 'wrong' | 'nothing' | 'locked';

/** What the list of levels shows of one. `under` is whether it has been solved under par: null where it has none. */
export interface Mark {
  readonly id: string;
  readonly name: string;
  readonly solved: boolean;
  readonly under: boolean | null;
}

const at =
  (a: Place) =>
  (p: Piece): p is Part =>
    !isChain(p) && p.hole === a.hole && p.tier === a.tier;

const isPlace = (from: Place | Chain): from is Place => 'hole' in from;

/** A stepper in this hole, which is always a 2 and always on top. */
const stepper = (hole: number): Part => ({ hole, tier: 1, size: 2, ticks: true });

/** The wheels that are wheels of their size: a stepper is counted by itself, as a chain is. */
export const whole = (pieces: readonly Piece[]): Part[] => wheelsOf(pieces).filter((p) => !p.ticks);

/** How many steppers are on. */
const steppers = (pieces: readonly Piece[]) => wheelsOf(pieces).length - whole(pieces).length;

/** What is held, as it was on the plate; null for what came from the tray. */
export function asItWas(held: Held | null): Piece | null {
  if (!held?.from) return null;
  if (held.size === 'chain') return held.from;
  return held.size === 'step' ? stepper(held.from.hole) : { ...held.from, size: held.size };
}

export class Game {
  level: Level;
  /** What is on the plate, in the order it went on, so that a chain always comes after its wheels. */
  placed: readonly Piece[] = [];
  /** How many of it are wheels, which is what is spent: neither a chain nor a stepper is counted. */
  spent = 0;
  /** Game time, in seconds. */
  t = 0;
  locked = false;
  solved = false;
  /** Every dial right and the two steppers going at once, on a level with two: what is left to do is to turn one. */
  atOnce = false;
  motion: Motion;
  /** What is in the hand, which is off the plate and out of the tray until it is let go. */
  held: Held | null = null;
  /** The plate as it was before what is held was taken off it, and how the spring's wheel then stood. */
  private before: {
    placed: readonly Piece[];
    motion: Snapshot;
    solved: boolean;
    changes: number;
    changing: boolean;
  } | null = null;
  /** Whether the spring's wheel is on the upper tier, or on its way there; on every level it is down as the level is opened. */
  up = false;
  /** Where the dog is, on a level that has one to run; null on every other. */
  shuttle: Shuttle | null = null;
  /** How many change-overs there have been, so that a plate kept from before one is known to be from before it. */
  private changes = 0;
  /** Whether the plate was locked as the change-over began, which is what is told against once it lands. */
  private jammed = false;
  /** A change-over has landed with something in the hand, and the plate is to be asked about once that is let go. */
  private due = false;
  /** The step a hint is showing, until the plate changes. */
  shown: Step | null = null;
  private asked = 0;
  /** Why the last thing that was refused was, and when. */
  private why: Refused | null = null;
  private whyAt = 0;
  /** The wheel just let go, as a tap would have it on the other tier, and when it was let go. */
  private offer: Part | null = null;
  private offerAt = 0;
  /** What is known to be right on the level that is open, on the plate or off it: all of it part of one answer. */
  private known: readonly Piece[] = [];
  /** Those of them that are on the plate, which are gold; none on one that is solved, where all of it is right. */
  gold: readonly Piece[] = [];
  /** What is to be said of the dead end just come to, and when it was. */
  private end: Told | null = null;
  private endAt = 0;
  /** When the plate that is on was solved: long ago, for one opened that way. */
  private solvedAt = -Infinity;
  /** When the spring was let go on a level that waits, while it runs; null while it is held, and on any other. */
  private goAt: number | null = null;
  /** What the last go came to, until the plate changes or something else is pressed. */
  went: Went | null = null;
  /** What is asked of the wheels on the plate, and the plate it was worked out for. */
  private asks: { readonly placed: readonly Piece[]; readonly wants: Wants } | null = null;
  private readonly history: (readonly Piece[])[] = [];
  private reduced = false;
  readonly levels: readonly Level[];
  /** Today's puzzle and those of the days before it, newest first; none in a game that has no days. */
  days: readonly Level[] = [];
  /** Of every level and of every day shown, and of the open day where it is shown no longer. */
  answers: Answers;
  private readonly lasting: Answers;
  /** The first level that asks for the upper tier, and all after it. */
  private readonly upstairs: ReadonlySet<Level>;

  constructor(
    readonly progress: Progress,
    private readonly events: GameEvents = {},
    content: Content = CONTENT,
  ) {
    this.levels = content.levels;
    this.answers = this.lasting = content.answers;
    this.trim(this.levels);
    if (content.days) this.putDays(content.days);
    const records: Partial<Record<string, number>> = progress.save.solved;
    const first = this.levels.findIndex(({ id }) => this.answers[id]?.some((a) => a.some((p) => p.tier === 1)));
    this.upstairs = new Set(this.levels.slice(first < 0 ? this.levels.length : first));
    // a save with nothing to open opens a level and never a day
    this.level =
      this.levels.find((l) => l.id === progress.save.at) ??
      this.days.find((l) => l.id === progress.save.at) ??
      this.levels.find((l) => records[l.id] === undefined) ??
      this.levels[0];
    this.forgetDays();
    this.motion = new Motion(this.level);
    this.shuttle = this.homed();
    // nothing is written yet: loading alone never writes
    this.restore();
  }

  /** The level that is open as the spring's wheel now stands: itself, or itself turned over. */
  get half(): Level {
    return this.up ? this.level.over! : this.level;
  }

  /** A dog at home, for the level that is open, if it has one. */
  private homed(): Shuttle | null {
    return this.level.over ? new Shuttle(this.level, runOf(this.level)) : null;
  }

  /** A record lower than any answer is of a level that has since changed. */
  private trim(levels: readonly Level[]) {
    const records: Partial<Record<string, number>> = this.progress.save.solved;
    for (const { id } of levels) {
      const record = records[id];
      const best = this.fewest(id);
      if (record !== undefined && best !== undefined && record < best) records[id] = best;
    }
  }

  /**
   * The days that are shown, as they are once the date has changed. The level that is open stays as it is, with its
   * answers, whether or not it is still among them; what is kept of the others that have gone is let go.
   */
  setDays(days: Days) {
    this.putDays(days);
    this.forgetDays();
  }

  private putDays(days: Days) {
    // not yet, while the game is being made
    const open = this.level as Level | undefined;
    // the open day is the same level still, or opening it would lose what there is to undo
    this.days = days.levels.map((l) => (l.id === open?.id ? open : l));
    const answers = Object.create(this.lasting) as Record<string, Answers[string]>;
    for (const { id } of days.levels) Object.defineProperty(answers, id, { get: () => days.answers[id] });
    if (open && !this.levels.includes(open) && !this.days.includes(open))
      Object.defineProperty(answers, open.id, { value: this.answers[open.id] });
    this.answers = answers;
    this.trim(this.days);
  }

  /** What is kept of the days before those shown, but of the one that is open. */
  private forgetDays() {
    const oldest = this.days.at(-1);
    if (oldest) this.progress.forgetDays(numberOfDay(oldest.id)!, this.level.id);
  }

  /** Whether today's is open. */
  get today(): boolean {
    return this.days.length > 0 && this.days[0] === this.level;
  }

  /** Why the last thing did not go on, until it has been said for long enough or something else is pressed. */
  get said(): Refused | null {
    return this.t - this.whyAt < SAID_FOR - HAIR ? this.why : null;
  }

  /**
   * Something else has been pressed: nothing more is said of what was refused, or could be tapped, or is gold, or came of
   * the last go, unless the spring is still running it.
   */
  hush() {
    this.why = this.offer = this.end = null;
    if (this.goAt === null) this.went = null;
  }

  /** Whether the spring is held, which it is on a level that waits until it is let go. */
  get waiting(): boolean {
    return this.level.waits && this.goAt === null;
  }

  /**
   * The spring let go: what is in the hand goes back first. False, and nothing changed, where the level does not wait, where
   * it is running already, or where the player has put nothing on.
   */
  run(): boolean {
    if (!this.level.waits) return false;
    this.putBack();
    this.hush();
    if (this.goAt !== null || !this.placed.length) return false;
    this.goAt = this.t;
    this.motion.held = false;
    this.locked = this.motion.locked;
    this.solved = solved(this.level, this.placed);
    const reading = this.motion.reading(0);
    this.went = this.locked ? 'locked' : this.solved ? null : reading === 'still' ? 'nothing' : 'wrong';
    this.events.ran?.();
    if (this.locked) this.events.locked?.();
    if (this.solved) {
      this.solvedAt = this.t;
      const best = this.record();
      this.persist();
      this.events.solved?.(this.level.id, this.spent, best);
    }
    return true;
  }

  /**
   * The spring stopped because the player has taken hold of something, and what the last go came to is done with. Nothing on
   * a level that does not wait.
   */
  halt() {
    this.stop();
    this.went = null;
  }

  /** The spring held again, with everything left where it is: nothing was freed by it, and it is not said to have been. */
  private stop() {
    if (this.goAt === null) return;
    this.goAt = null;
    this.motion.held = true;
    this.solved = this.locked = false;
  }

  /** How many are gold, said for as long as anything is, from when they turn; null the rest of the time. */
  get told(): Told | null {
    const since = this.t - this.endAt - (this.reduced ? 0 : GOLD_AFTER) + HAIR;
    return since >= 0 && since < SAID_FOR ? this.end : null;
  }

  /** How the wheels joined to a dial would have to turn for it to come right, until the spring turns them. */
  get wants(): Wants {
    // it is asked every frame, and every plate is a list of its own; a change-over, which asks other things of the same
    // plate, throws away what was worked out
    if (this.asks?.placed !== this.placed) this.asks = { placed: this.placed, wants: wanted(this.half, this.placed) };
    return this.asks.wants;
  }

  /** Whether a player has come to the two tiers yet: before that nothing is said of them. */
  get tiered(): boolean {
    // and whoever opens a day's has: it may be any level there is
    return this.upstairs.has(this.level) || !this.levels.includes(this.level);
  }

  /**
   * The wheel just let go as a tap would have it, on the other tier, where it would go there: until it has been said
   * for long enough, or the plate has changed.
   */
  get offered(): Part | null {
    return this.t - this.offerAt < SAID_FOR - HAIR ? this.offer : null;
  }

  /** A wheel has been let go in this hole on this tier: whether it would go on the other is worked out, to be said. */
  letGo(place: Place) {
    const there = this.placed.find(at(place));
    // a stepper is never offered anything: the wheel under it has the only other tier
    if (!there || !this.tiered) return;
    const other: Part = { hole: there.hole, tier: there.tier ? 0 : 1, size: there.size };
    if (this.refusal(without(this.placed, there), other)) return;
    this.offer = other;
    this.offerAt = this.t;
  }

  /** How long it has stood solved, in seconds: always, where it was before it was opened, and -1 where it is not. */
  get solvedFor(): number {
    return this.solved ? this.t - this.solvedAt : -1;
  }

  /** Whether the next level is offered: once this one has stood solved for a moment. */
  get onward(): boolean {
    return this.solvedFor >= NEXT_AFTER - HAIR;
  }

  /** The level after this one opened; false, and nothing changed, on the last, and on a day's, which has none. */
  next(): boolean {
    const at = this.levels.indexOf(this.level);
    return at >= 0 && at + 1 < this.levels.length && this.open(this.levels[at + 1].id);
  }

  /** What the list shows of each level. */
  marks(): Mark[] {
    return this.marked(this.levels);
  }

  /** And of each day, newest first. */
  dayMarks(): Mark[] {
    return this.marked(this.days);
  }

  private marked(levels: readonly Level[]): Mark[] {
    const records: Partial<Record<string, number>> = this.progress.save.solved;
    return levels.map(({ id, name, tray }) => {
      const record = records[id];
      const under = tray.kind === 'budget' ? record !== undefined && record < tray.par : null;
      return { id, name, solved: record !== undefined, under };
    });
  }

  get undoDepth() {
    return this.history.length;
  }

  /** Whether there is to be no shudder and no easing, for a player who has asked for less motion. */
  get calm() {
    return this.reduced;
  }

  set calm(on: boolean) {
    this.reduced = on;
    this.motion.calm = on;
  }

  /**
   * How many of this the tray still has; in a budget, for a wheel, what is left of the cap, whatever its size. What
   * is in the hand is gone from it. A chain comes back to it as soon as a wheel it was on is taken up, and a stepper as
   * soon as the wheel under it is.
   */
  left(kind: Kind): number {
    const { tray, chains, steps: most } = this.level;
    const inHand = this.held?.size;
    if (kind === 'chain') return chains - chainsOf(this.placed).length - (inHand === 'chain' ? 1 : 0);
    if (kind === 'step') return most - steppers(this.placed) - (inHand === 'step' ? 1 : 0);
    if (tray.kind === 'budget') return tray.cap - this.spent - (typeof inHand === 'number' ? 1 : 0);
    let left = inHand === kind ? -1 : 0;
    for (const size of tray.sizes) if (size === kind) left++;
    for (const p of whole(this.placed)) if (p.size === kind) left--;
    return left;
  }

  /** A wheel, the chain or the stepper, taken into the hand from the tray; null, or why not. */
  take(size: Kind): Refused | null {
    this.putBack();
    if (!(this.left(size) > 0)) return this.refuse('none left');
    this.halt();
    this.held = { size, from: null };
    return null;
  }

  /**
   * A wheel taken into the hand off the plate: the train is at once without it, and the save, the undo list and the
   * hint are not touched until it is let go.
   */
  takeOff(hole: number, tier: Tier): Refused | null {
    this.putBack();
    const there = this.placed.find(at({ hole, tier }));
    if (!there) return this.refuse('nothing there');
    const from = { hole, tier };
    this.takeUp(there, there.ticks ? { size: 'step', from } : { size: there.size, from });
    return null;
  }

  /** The chain taken into the hand off its wheels, as a wheel is off its hole. */
  takeChain(): Refused | null {
    this.putBack();
    const [there] = chainsOf(this.placed) as [Chain?];
    if (!there) return this.refuse('nothing there');
    this.takeUp(there, { size: 'chain', from: there });
    return null;
  }

  private takeUp(there: Piece, held: Held) {
    this.halt();
    const was = this.locked,
      gold = has(this.gold, there);
    this.before = {
      placed: this.placed,
      motion: this.motion.snapshot(),
      solved: this.solved,
      changes: this.changes,
      changing: this.motion.changing,
    };
    this.held = held;
    this.table(without(this.placed, there));
    this.events.lifted?.(there, gold);
    this.tellTrain(was);
  }

  /**
   * What is held let go: a wheel over a hole, a chain round two wheels, or either over nothing. It goes on where it
   * fits; else it goes to the tray, which for one that came off the plate is a lift. Over the very place it came from
   * it goes back as it was.
   */
  drop(over: number | Chain | null): Refused | null {
    const held = this.held;
    if (!held) return 'nothing there';
    const { from } = held;
    if (from && over !== null && (isPlace(from) ? over === from.hole : typeof over !== 'number' && same(over, from))) {
      this.putBack();
      if (isPlace(from)) this.letGo(from);
      return null;
    }
    let why: Refused | null = null,
      next = this.placed,
      put: Piece | null = null;
    if (over !== null) {
      const piece = this.landed(held, over);
      if (typeof piece === 'string') why = piece;
      else next = [...next, (put = piece)];
    }
    const before = this.before;
    this.held = this.before = null;
    if (why) this.refuse(why);
    // from the tray and onto nothing, nothing has happened
    if (before) this.commit(next, before.placed, before.solved);
    else if (next !== this.placed) this.commit(next);
    if (put && !isChain(put)) this.letGo(put);
    if (this.due) this.ask();
    return why;
  }

  /** The piece that what is held would be, let go there; or why it does not go. */
  private landed(held: Held, over: number | Chain): Piece | Refused {
    if (held.size === 'chain') return typeof over === 'number' ? 'no wheels' : (this.whyNot(over) ?? over);
    if (typeof over !== 'number') return 'no hole';
    const tier = this.landing(held.size, over);
    if (typeof tier === 'string') return tier;
    return held.size === 'step' ? this.fitted(stepper(over)) : { hole: over, tier, size: held.size };
  }

  /**
   * A piece as it goes onto this level's plate: a stepper faces one half or the other where there are two, the one its hole
   * has where it was not said, and neither where there is one.
   */
  private fitted(piece: Piece): Piece {
    if (isChain(piece) || !piece.ticks) return piece;
    const { faces, ...bare } = piece;
    if (this.level.steps !== 2) return faces === undefined ? piece : bare;
    return faces === 0 || faces === 1 ? piece : { ...bare, faces: facesOf(bare) };
  }

  /** What is held back where it came from, as though it had never been taken. */
  putBack() {
    const { held, before } = this;
    this.held = this.before = null;
    if (held?.from && before) {
      const was = this.locked;
      // what was kept of how far round everything was is of no use where the spring's wheel has moved since, or was moving
      if (before.changes === this.changes && !before.changing && !this.motion.changing) {
        this.lay(before.placed);
        this.motion.restore(before.motion);
        this.locked = !this.waiting && this.motion.locked;
        this.solved = !this.waiting && before.solved;
        this.judge();
        this.gild();
      } else this.table(before.placed);
      this.events.placed?.(asItWas(held)!);
      this.tellTrain(was);
    }
    if (this.due) this.ask();
  }

  /**
   * The tier a wheel not on the plate would take in this hole: of those it fits, the one where it would mesh with the
   * most wheels, the level's own included, and the lower where that is as many; a hint being shown for this size in this
   * hole says instead. Where it fits on neither, why. A stepper has only the upper to go to.
   */
  landing(size: Size | 'step', hole: number): Tier | Refused {
    if (size === 'step') return this.refusal(this.placed, stepper(hole)) ?? 1;
    // a step being hinted says which tier, so that one who does what it shows is not taken elsewhere
    const step = this.shown;
    if (
      step?.do === 'add' &&
      !isChain(step.part) &&
      !step.part.ticks &&
      step.part.hole === hole &&
      step.part.size === size
    )
      if (!this.refusal(this.placed, step.part)) return step.part.tier;
    const lower: Part = { hole, tier: 0, size },
      upper: Part = { hole, tier: 1, size };
    const parts = [lower, upper];
    const why = parts.map((p) => this.refusal(this.placed, p));
    const open = parts.filter((_, i) => !why[i]);
    if (!open.length) return why[0] === 'taken' ? why[1]! : why[0]!;
    if (open.length === 2 && this.links(upper).length > this.links(lower).length) return 1;
    return open[0].tier;
  }

  /** The wheels on the plate, the level's own among them, that this one would turn or be turned by if it were there. */
  links(part: Part): Part[] {
    return allWheels(this.half, this.placed).filter((w) => meshes(this.level, part, w));
  }

  /** The fewest wheels any answer to a level has, which is what a record is held to: a chain is not counted. */
  fewest(id: string): number | undefined {
    const best = this.answers[id]?.[0];
    return best && whole(best).length;
  }

  /**
   * Every two wheels on one tier, the level's own among them, whether or not a chain would go round them; of the same
   * two holes, the lower tier's first.
   */
  pairs(): Chain[] {
    const wheels = allWheels(this.half, this.placed).sort((a, b) => a.hole - b.hole || a.tier - b.tier);
    return wheels.flatMap((a) =>
      wheels
        .filter((b) => b.hole > a.hole && b.tier === a.tier)
        .map((b) => ({ tier: a.tier, from: a.hole, to: b.hole })),
    );
  }

  /** Those of them that would have the chain in the hand, or the tray's. */
  lanes(): Chain[] {
    return this.pairs().filter((chain) => !this.whyNot(chain));
  }

  /** Why the chain does not go there; null where it does. */
  whyNot(chain: Chain): Refused | null {
    return this.refusal(this.placed, chain);
  }

  /** The level with this id, with its plate as it was left; false, and nothing changed, where there is none. */
  open(id: string): boolean {
    const level =
      this.levels.find((l) => l.id === id) ??
      this.days.find((l) => l.id === id) ??
      (id === this.level.id ? this.level : undefined);
    if (!level) return false;
    this.putBack();
    this.halt();
    this.hush();
    if (level !== this.level) {
      this.level = level;
      this.up = this.due = false;
      this.shuttle = this.homed();
      this.motion = new Motion(level);
      this.motion.calm = this.reduced;
      this.history.length = 0;
      this.asked = 0;
      this.shown = null;
      this.restore();
    } else this.progress.save.at = id;
    if (this.solved) this.solvedAt = -Infinity;
    // a day that has gone is kept for as long as it is open, and no longer
    this.forgetDays();
    this.persist();
    this.events.opened?.(id);
    return true;
  }

  /** A wheel, or the chain, put on the plate; null, or why not. */
  place(part: Piece): Refused | null {
    this.putBack();
    const why = this.refusal(this.placed, part);
    if (why) return this.refuse(why);
    this.commit([...this.placed, this.fitted(part)]);
    return null;
  }

  lift(hole: number, tier: Tier): Refused | null {
    this.putBack();
    const there = this.placed.find(at({ hole, tier }));
    if (!there) return this.refuse('nothing there');
    this.commit(without(this.placed, there));
    return null;
  }

  /** The chain taken off the plate. */
  unchain(): Refused | null {
    this.putBack();
    const [there] = chainsOf(this.placed) as [Chain?];
    if (!there) return this.refuse('nothing there');
    this.commit(without(this.placed, there));
    return null;
  }

  /** The chain from its two wheels to another two, as one thing to undo. */
  moveChain(to: Chain): Refused | null {
    this.putBack();
    const [there] = chainsOf(this.placed) as [Chain?];
    if (!there) return this.refuse('nothing there');
    if (same(there, to)) return null;
    const rest = without(this.placed, there);
    const why = this.refusal(rest, to);
    if (why) return this.refuse(why);
    this.commit([...rest, to]);
    return null;
  }

  /** A wheel from one place to another, as one thing to undo; a chain on it comes off. */
  move(from: Place, to: Place): Refused | null {
    this.putBack();
    const there = this.placed.find(at(from));
    if (!there) return this.refuse('nothing there');
    if (from.hole === to.hole && from.tier === to.tier) return null;
    const rest = without(this.placed, there);
    // as it is, so that one that ticks does so still; but one that goes to another hole faces as that hole has it
    let part: Part = { ...there, hole: to.hole, tier: to.tier };
    if (there.ticks && to.hole !== from.hole) part = this.fitted({ ...stepper(to.hole), tier: to.tier }) as Part;
    const why = this.refusal(rest, part);
    if (why) return this.refuse(why);
    this.commit([...rest, part]);
    return null;
  }

  /**
   * The stepper in this hole turned to face the other half of the beat, as a tap on it does, and one thing to undo. False,
   * and nothing changed, where there is none there or the level has not two. It may be done to a plate that is solved,
   * which then is not, as a lift may.
   */
  face(hole: number): boolean {
    const here = (p: Piece) => !isChain(p) && !!p.ticks && p.hole === hole;
    if (this.level.steps !== 2 || !(this.before?.placed ?? this.placed).some(here)) return false;
    this.putBack();
    this.commit(this.placed.map((p) => (here(p) ? { ...(p as Part), faces: facesOf(p as Part) ? 0 : 1 } : p)));
    return true;
  }

  /** One step back, however the plate was got to. */
  undo(): boolean {
    this.putBack();
    this.hush();
    const was = this.history.pop();
    if (!was) return false;
    this.change(was);
    return true;
  }

  /** The plate cleared. */
  restart(): boolean {
    this.putBack();
    this.hush();
    if (!this.placed.length) return false;
    this.commit([]);
    return true;
  }

  reading(dial: number): Reading {
    return this.motion.reading(dial);
  }

  /** The share of the dials that are right, from 0 to 1. */
  get right(): number {
    let n = 0;
    for (let i = 0; i < this.level.dials.length; i++) if (this.reading(i) === 'right') n++;
    return n / this.level.dials.length;
  }

  /** Every answer to the level that is open. */
  private get found(): readonly (readonly Piece[])[] {
    return this.answers[this.level.id] ?? [];
  }

  /** The next step to show: the first, then the one after for each ask, and round again. Null when solved. */
  hint(): Step | null {
    this.putBack();
    // a solved plate has nothing to be shown, and is left running
    if (!this.solved) this.halt();
    this.hush();
    // to an answer that has what is known in it, so that one that is gold is never to come off
    const way = this.solved ? [] : steps(this.level, this.placed, holding(this.found, this.known));
    this.shown = way.length ? way[this.asked++ % way.length] : null;
    return this.shown;
  }

  /**
   * The spring's wheel changed over, as a tap on it does. False, and nothing changed, where the level has none that does,
   * where it is on its way already, or where the plate is solved, which the dog then sees to by himself.
   */
  swap(): boolean {
    if (!this.level.over || this.motion.changing) return false;
    this.putBack();
    if (this.solved) return false;
    this.hush();
    this.changeOver();
    return true;
  }

  private changeOver() {
    this.jammed = this.locked;
    this.up = !this.up;
    this.changes++;
    this.motion.turnOver(this.half);
    this.asks = null;
    this.locked = false;
    // what was said of the plate was said of the other half
    this.end = null;
    this.events.turned?.(this.up);
  }

  /** The change-over is done, and the plate is now what it is in this half: as though something had just been put on. */
  private settled() {
    this.locked = this.motion.locked;
    this.tellTrain(this.jammed);
    this.due = true;
    if (!this.held) this.ask();
  }

  /** The plate asked whether it has come to a dead end, without anything having been put on it, and told of if it has. */
  private ask() {
    this.due = false;
    if (!this.learn()) return;
    this.tellGold();
    this.events.ended?.(this.gold.length);
  }

  /** What is to be said of the gold on a plate that has just come to a dead end. */
  private tellGold() {
    this.end = !this.gold.length ? 'none' : this.gold.length > 1 ? 'some' : 'one';
    this.endAt = this.t;
  }

  step(dt: number) {
    this.t += dt;
    // read off the first dial's hand, which is the blue wheel's on a level with a dog, before and after it moves
    const dial = this.motion.dials[0],
      stood = dial.hand,
      { changing } = this.motion;
    this.motion.step(dt);
    if (changing && !this.motion.changing) this.settled();
    if (this.shuttle?.step((WAY * (dial.hand - stood)) / (Math.PI * 2), this.up, this.solved)) this.changeOver();
    // a right plate goes on for ever
    if (this.goAt !== null && !this.solved && this.t - this.goAt >= RUNS_FOR - HAIR) this.stop();
  }

  /** Something that could not be done, told and kept to be said. */
  refuse(why: Refused): Refused {
    this.why = why;
    this.whyAt = this.t;
    this.events.refused?.(why);
    return why;
  }

  /** The save written now. */
  persist() {
    this.progress.persist();
  }

  /** Why this cannot go on a plate holding `placed`; null where it can. */
  private refusal(placed: readonly Piece[], piece: Piece): Refused | null {
    if (isChain(piece))
      // a level with no chain has none left, whatever wheels there are for one
      return chainsOf(placed).length < this.level.chains ? fits(this.level, placed, piece) : 'none left';
    const part = piece;
    // what comes from outside the types: a tier or a size there is no such thing as
    const { tier, size }: { tier: number; size: number } = part;
    if (tier !== 0 && tier !== 1) return 'no hole';
    if (![1, 2, 3, 4].includes(size)) return 'none left';
    // as with a chain: a level with no stepper has none left, whatever wheels there are for one
    if (part.ticks) return steppers(placed) < this.level.steps ? fits(this.level, placed, part) : 'none left';
    const why = fits(this.level, placed, part);
    if (why) return why;
    const { tray } = this.level;
    const held = whole(placed).filter((p) => tray.kind === 'budget' || p.size === part.size).length;
    const most = tray.kind === 'budget' ? tray.cap : tray.sizes.filter((s) => s === part.size).length;
    return held < most ? null : 'none left';
  }

  /** A change that can be undone, to the plate as it was: which, with a wheel in the hand, is not as it is. */
  private commit(next: readonly Piece[], was = this.placed, wasSolved = this.solved) {
    this.history.push(was);
    if (this.history.length > UNDO_LIMIT) this.history.shift();
    this.change(next, wasSolved);
  }

  /** The plate becomes `next`: everything that follows from it is worked out, saved and told. */
  private change(next: readonly Piece[], wasSolved = this.solved) {
    this.halt();
    const was = this.placed,
      wasLocked = this.locked,
      { gold } = this;
    this.apply(next);
    if (this.solved && !wasSolved) this.solvedAt = this.t;
    // the steppers that face the other way than they did, which is all that a turn changes
    const faced = wheelsOf(next).filter((p) => p.ticks && was.some((q) => same(p, q) && (q as Part).faces !== p.faces));
    // only something put on or turned, or a change-over, can bring a plate to a dead end or have anything new to tell of one
    const ended = (this.due || faced.length > 0 || next.some((p) => !has(was, p))) && this.learn();
    this.due = false;
    if (ended) this.tellGold();
    else this.end = null;
    // what would not go on before is no longer what there is to say
    this.why = null;
    const best = this.solved && this.record();
    this.asked = 0;
    this.shown = null;
    this.persist();
    const gone = was.filter((p) => !has(next, p));
    // a chain or a stepper that goes with anything goes because its wheel does, and was not thrown away, whatever was
    // known of it
    for (const p of gone) this.events.lifted?.(p, has(gold, p) && !((isChain(p) || p.ticks) && gone.length > 1));
    for (const p of next) if (!was.some((q) => same(p, q))) this.events.placed?.(p);
    for (const { hole } of faced) this.events.faced?.(hole);
    this.tellTrain(wasLocked);
    if (ended) this.events.ended?.(this.gold.length);
    if (this.solved && !wasSolved) this.events.solved?.(this.level.id, this.spent, best);
  }

  private tellTrain(wasLocked: boolean) {
    // in the middle of a change-over it is not yet known, and is told as it lands
    if (this.motion.changing) return;
    if (this.locked && !wasLocked) this.events.locked?.();
    if (!this.locked && wasLocked) this.events.freed?.();
  }

  private lay(next: readonly Piece[]) {
    this.placed = next;
    this.offer = null;
    this.spent = whole(next).length;
  }

  /** The plate set, and everything that follows from it; the save is not touched. */
  private table(next: readonly Piece[]) {
    this.lay(next);
    this.motion.set(next);
    this.locked = !this.waiting && this.motion.locked;
    this.solved = !this.waiting && solved(this.level, next);
    this.judge();
    this.gild();
  }

  /** Asked as the plate changes, and not as the line is read, which is every frame. */
  private judge() {
    this.atOnce = this.level.steps === 2 && !this.solved && allRight(this.level, this.placed);
  }

  /** Those on the plate that are known to be right are gold. */
  private gild() {
    this.gold = this.solved ? [] : this.placed.filter((p) => has(this.known, p));
  }

  /**
   * What there is to be learnt from the plate as it stands; false, and nothing changed, where it is no dead end. A level
   * that waits tells of none, and nothing on it is gold: what was wrong is said as the spring stops.
   */
  private learn(): boolean {
    // of a plate whose spring's wheel is between the tiers there is nothing to say until it is there
    if (this.level.waits || this.motion.changing || !deadEnd(this.half, this.placed)) return false;
    this.known = learnt(this.placed, this.known, this.found);
    this.gild();
    return true;
  }

  /** The plate set and the save's copy of it, in memory. */
  private apply(next: readonly Piece[]) {
    this.table(next);
    const { save } = this.progress;
    save.at = this.level.id;
    if (next.length) save.plates[this.level.id] = next.map(asSaved);
    else delete save.plates[this.level.id];
  }

  /** The record kept where this solving is the fewest wheels yet; whether it was. */
  private record(): boolean {
    const records: Partial<Record<string, number>> = this.progress.save.solved;
    const was = records[this.level.id];
    if (was !== undefined && was <= this.spent) return false;
    records[this.level.id] = this.spent;
    return true;
  }

  /** The plate as the save left it, part by part through the rules: what no longer goes on is left out. */
  private restore() {
    const plate: Piece[] = [];
    const plates: Partial<Record<string, SavedPiece[]>> = this.progress.save.plates;
    for (const saved of plates[this.level.id] ?? []) {
      const piece = this.fitted(fromSaved(saved));
      if (!this.refusal(plate, piece)) plate.push(piece);
    }
    this.known = [];
    this.apply(plate);
    // one left at a dead end has its gold at once, and nothing is said of it
    this.learn();
    if (this.solved) this.record();
  }
}
