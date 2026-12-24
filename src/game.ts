/**
 * The game itself, without the picture or the page: the level that is open,
 * the wheels on its plate, what may be done to them, and time, which turns
 * them. There is no chance in it: the same things done give the same game.
 *
 * What happens is told to `events`, for whoever shows it: the browser turns
 * it into sound and a picture; the fuzzer and the tests leave it out, or
 * keep a note of it. Nothing here waits on anything there, so the same game
 * runs in the page and in Node, and what the tests try is what is played.
 */
import answersFile from './answers.json';
import { steps, type Step } from './hint';
import type { Level, Size } from './level';
import { LEVELS } from './levels';
import { Motion, type Reading, type Snapshot } from './motion';
import type { Progress, SavedPart } from './progress';
import { fits, meshes, solved, type Part, type Refusal, type Tier } from './train';

export type Refused = Refusal | 'none left' | 'nothing there';

/** Every answer to every level, by its id. */
export type Answers = Readonly<Partial<Record<string, readonly (readonly Part[])[]>>>;

export interface Content {
  readonly levels: readonly Level[];
  readonly answers: Answers;
}

/** The levels the game ships with, and their answers as the levels gate wrote them. */
const CONTENT: Content = { levels: LEVELS, answers: answersFile as unknown as Answers };

/** A hole and a tier, which is where a wheel is. */
export interface Place {
  readonly hole: number;
  readonly tier: Tier;
}

/** A wheel in the hand, and where on the plate it came from: null for the tray. */
export interface Held {
  readonly size: Size;
  readonly from: Place | null;
}

/** What happens, for whoever shows it. Every one may be left out. */
export interface GameEvents {
  opened?(id: string): void;
  placed?(part: Part): void;
  lifted?(part: Part): void;
  refused?(why: Refused): void;
  locked?(): void;
  freed?(): void;
  /** `best` where it is fewer wheels than ever before on the level, the first time among them. */
  solved?(id: string, spent: number, best: boolean): void;
}

/** How many steps back can be taken: enough to undo any amount of trying, and a list that cannot grow for ever. */
export const UNDO_LIMIT = 200;

/** How long why the last thing did not go on is said, and how long after a level is solved the next is offered. */
export const SAID_FOR = 2.5,
  NEXT_AFTER = 1.2;
/** A hair of slack, so that a time added up in sixtieths has arrived when it should. */
const HAIR = 1e-9;

/** What the list of levels shows of one. `under` is whether it has been solved under par: null where it has none. */
export interface Mark {
  readonly id: string;
  readonly name: string;
  readonly solved: boolean;
  readonly under: boolean | null;
}

const SPRING: Part = { hole: 0, tier: 0, size: 1 };
const same = (a: Part, b: Part) => a.hole === b.hole && a.tier === b.tier && a.size === b.size;
const at = (a: Place) => (p: Part) => p.hole === a.hole && p.tier === a.tier;
const asSaved = ({ hole, tier, size }: Part): SavedPart => [hole, tier, size];

export class Game {
  level: Level;
  /** The wheels on the plate, in the order they went on. */
  placed: readonly Part[] = [];
  /** Game time, in seconds. */
  t = 0;
  locked = false;
  solved = false;
  motion: Motion;
  /** The wheel in the hand, which is off the plate and out of the tray until it is let go. */
  held: Held | null = null;
  /** The plate as it was before the held wheel was taken off it. */
  private before: { placed: readonly Part[]; motion: Snapshot; solved: boolean } | null = null;
  /** The step a hint is showing, until the plate changes. */
  shown: Step | null = null;
  private asked = 0;
  /** Why the last thing that was refused was, and when. */
  private why: Refused | null = null;
  private whyAt = 0;
  /** When the plate that is on was solved: long ago, for one opened that way. */
  private solvedAt = -Infinity;
  private readonly history: (readonly Part[])[] = [];
  private reduced = false;
  readonly levels: readonly Level[];
  readonly answers: Answers;

  constructor(
    readonly progress: Progress,
    private readonly events: GameEvents = {},
    content: Content = CONTENT,
  ) {
    this.levels = content.levels;
    this.answers = content.answers;
    // a record lower than any answer is of a level that has since changed
    const records: Partial<Record<string, number>> = progress.save.solved;
    for (const { id } of this.levels) {
      const record = records[id];
      const best = this.answers[id]?.[0]?.length;
      if (record !== undefined && best !== undefined && record < best) records[id] = best;
    }
    this.level =
      this.levels.find((l) => l.id === progress.save.at) ??
      this.levels.find((l) => records[l.id] === undefined) ??
      this.levels[0];
    this.motion = new Motion(this.level);
    // nothing is written yet: loading alone never writes
    this.restore();
  }

  /** How many wheels are on the plate. */
  get spent() {
    return this.placed.length;
  }

  /** Why the last thing did not go on, until it has been said for long enough or something else is pressed. */
  get said(): Refused | null {
    return this.t - this.whyAt < SAID_FOR - HAIR ? this.why : null;
  }

  /** Something else has been pressed: nothing more is said of what was refused. */
  hush() {
    this.why = null;
  }

  /** Whether the next level is offered: once this one has stood solved for a moment. */
  get onward(): boolean {
    return this.solved && this.t - this.solvedAt >= NEXT_AFTER - HAIR;
  }

  /** The level after this one opened; false, and nothing changed, on the last. */
  next(): boolean {
    const after = this.levels.indexOf(this.level) + 1;
    return after < this.levels.length && this.open(this.levels[after].id);
  }

  marks(): Mark[] {
    const records: Partial<Record<string, number>> = this.progress.save.solved;
    return this.levels.map(({ id, name, tray }) => {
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
   * How many of this size the tray still has; in a budget, what is left of the cap, whatever the size. The wheel in
   * the hand is gone from it.
   */
  left(size: Size): number {
    const { tray } = this.level;
    if (tray.kind === 'budget') return tray.cap - this.placed.length - (this.held ? 1 : 0);
    const inHand = this.held?.size === size ? 1 : 0;
    return tray.sizes.filter((s) => s === size).length - this.placed.filter((p) => p.size === size).length - inHand;
  }

  /** A wheel taken into the hand from the tray; null, or why not. */
  take(size: Size): Refused | null {
    this.putBack();
    if (!(this.left(size) > 0)) return this.refuse('none left');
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
    const was = this.locked;
    this.before = { placed: this.placed, motion: this.motion.snapshot(), solved: this.solved };
    this.held = { size: there.size, from: { hole, tier } };
    this.table(this.placed.filter((p) => p !== there));
    this.events.lifted?.(there);
    this.tellTrain(was);
    return null;
  }

  /**
   * The held wheel let go over a hole, or over none. It goes on where it fits; else it goes to the tray, which for
   * one that came off the plate is a lift. Over the very hole it came from it goes back as it was.
   */
  drop(hole: number | null): Refused | null {
    const held = this.held;
    if (!held) return 'nothing there';
    if (held.from && hole === held.from.hole) {
      this.putBack();
      return null;
    }
    let why: Refused | null = null,
      next = this.placed;
    if (hole !== null) {
      const tier = this.landing(held.size, hole);
      if (typeof tier === 'string') why = tier;
      else next = [...next, { hole, tier, size: held.size }];
    }
    const before = this.before;
    this.held = this.before = null;
    if (why) this.refuse(why);
    // from the tray and onto nothing, nothing has happened
    if (before) this.commit(next, before.placed, before.solved);
    else if (next !== this.placed) this.commit(next);
    return why;
  }

  /** The held wheel back where it came from, as though it had never been taken. */
  putBack() {
    const { held, before } = this;
    this.held = this.before = null;
    if (!held?.from || !before) return;
    const was = this.locked;
    this.placed = before.placed;
    this.motion.restore(before.motion);
    this.locked = this.motion.locked;
    this.solved = before.solved;
    this.events.placed?.({ ...held.from, size: held.size });
    this.tellTrain(was);
  }

  /**
   * The tier a wheel not on the plate would take in this hole: of those it fits, the one where it would mesh with
   * something, the spring included, and the lowest where that is both or neither; a hint being shown for this size
   * in this hole says instead. Where it fits on neither, why.
   */
  landing(size: Size, hole: number): Tier | Refused {
    // a step being hinted says which tier, so that one who does what it shows is not taken elsewhere
    const step = this.shown;
    if (step?.do === 'add' && step.part.hole === hole && step.part.size === size)
      if (!this.refusal(this.placed, step.part)) return step.part.tier;
    const lower: Part = { hole, tier: 0, size },
      upper: Part = { hole, tier: 1, size };
    const parts = [lower, upper];
    const why = parts.map((p) => this.refusal(this.placed, p));
    const open = parts.filter((_, i) => !why[i]);
    if (!open.length) return why[0] === 'taken' ? why[1]! : why[0]!;
    const meshing = open.filter((p) => [SPRING, ...this.placed].some((w) => meshes(this.level, p, w)));
    return (meshing.length === 1 ? meshing : open)[0].tier;
  }

  /** The level with this id, with its plate as it was left; false, and nothing changed, where there is none. */
  open(id: string): boolean {
    const level = this.levels.find((l) => l.id === id);
    if (!level) return false;
    this.putBack();
    this.hush();
    if (level !== this.level) {
      this.level = level;
      this.motion = new Motion(level);
      this.motion.calm = this.reduced;
      this.history.length = 0;
      this.asked = 0;
      this.shown = null;
      this.restore();
    } else this.progress.save.at = id;
    if (this.solved) this.solvedAt = -Infinity;
    this.persist();
    this.events.opened?.(id);
    return true;
  }

  /** A wheel put on the plate; null, or why not. */
  place(part: Part): Refused | null {
    this.putBack();
    const why = this.refusal(this.placed, part);
    if (why) return this.refuse(why);
    this.commit([...this.placed, part]);
    return null;
  }

  lift(hole: number, tier: Tier): Refused | null {
    this.putBack();
    const there = this.placed.find(at({ hole, tier }));
    if (!there) return this.refuse('nothing there');
    this.commit(this.placed.filter((p) => p !== there));
    return null;
  }

  /** A wheel from one place to another, as one thing to undo. */
  move(from: Place, to: Place): Refused | null {
    this.putBack();
    const there = this.placed.find(at(from));
    if (!there) return this.refuse('nothing there');
    if (from.hole === to.hole && from.tier === to.tier) return null;
    const rest = this.placed.filter((p) => p !== there);
    const part = { hole: to.hole, tier: to.tier, size: there.size };
    const why = this.refusal(rest, part);
    if (why) return this.refuse(why);
    this.commit([...rest, part]);
    return null;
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

  /** The next step to show: the first, then the one after for each ask, and round again. Null when solved. */
  hint(): Step | null {
    this.putBack();
    this.hush();
    const way = this.solved ? [] : steps(this.level, this.placed, this.answers[this.level.id] ?? []);
    this.shown = way.length ? way[this.asked++ % way.length] : null;
    return this.shown;
  }

  step(dt: number) {
    this.t += dt;
    this.motion.step(dt);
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
  private refusal(placed: readonly Part[], part: Part): Refused | null {
    // what comes from outside the types: a tier or a size there is no such thing as
    const { tier, size }: { tier: number; size: number } = part;
    if (tier !== 0 && tier !== 1) return 'no hole';
    if (![1, 2, 3, 4].includes(size)) return 'none left';
    const why = fits(this.level, placed, part);
    if (why) return why;
    const { tray } = this.level;
    const held = placed.filter((p) => tray.kind === 'budget' || p.size === part.size).length;
    const most = tray.kind === 'budget' ? tray.cap : tray.sizes.filter((s) => s === part.size).length;
    return held < most ? null : 'none left';
  }

  /** A change that can be undone, to the plate as it was: which, with a wheel in the hand, is not as it is. */
  private commit(next: readonly Part[], was = this.placed, wasSolved = this.solved) {
    this.history.push(was);
    if (this.history.length > UNDO_LIMIT) this.history.shift();
    this.change(next, wasSolved);
  }

  /** The plate becomes `next`: everything that follows from it is worked out, saved and told. */
  private change(next: readonly Part[], wasSolved = this.solved) {
    const was = this.placed,
      wasLocked = this.locked;
    this.apply(next);
    if (this.solved && !wasSolved) this.solvedAt = this.t;
    const best = this.solved && this.record();
    this.asked = 0;
    this.shown = null;
    this.persist();
    for (const p of was) if (!next.some((q) => same(p, q))) this.events.lifted?.(p);
    for (const p of next) if (!was.some((q) => same(p, q))) this.events.placed?.(p);
    this.tellTrain(wasLocked);
    if (this.solved && !wasSolved) this.events.solved?.(this.level.id, this.spent, best);
  }

  private tellTrain(wasLocked: boolean) {
    if (this.locked && !wasLocked) this.events.locked?.();
    if (!this.locked && wasLocked) this.events.freed?.();
  }

  /** The plate set, and everything that follows from it; the save is not touched. */
  private table(next: readonly Part[]) {
    this.placed = next;
    this.motion.set(next);
    this.locked = this.motion.locked;
    this.solved = solved(this.level, next);
  }

  /** The plate set and the save's copy of it, in memory. */
  private apply(next: readonly Part[]) {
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
    const plate: Part[] = [];
    const plates: Partial<Record<string, SavedPart[]>> = this.progress.save.plates;
    for (const [hole, tier, size] of plates[this.level.id] ?? []) {
      const part = { hole, tier, size };
      if (!this.refusal(plate, part)) plate.push(part);
    }
    this.apply(plate);
    if (this.solved) this.record();
  }
}
