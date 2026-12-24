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
import { Motion, type Reading } from './motion';
import type { Progress, SavedPart } from './progress';
import { fits, solved, type Part, type Refusal, type Tier } from './train';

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
  /** The step a hint is showing, until the plate changes. */
  shown: Step | null = null;
  private asked = 0;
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

  /** How many of this size the tray still has; in a budget, what is left of the cap, whatever the size. */
  left(size: Size): number {
    const { tray } = this.level;
    if (tray.kind === 'budget') return tray.cap - this.placed.length;
    return tray.sizes.filter((s) => s === size).length - this.placed.filter((p) => p.size === size).length;
  }

  /** The level with this id, with its plate as it was left; false, and nothing changed, where there is none. */
  open(id: string): boolean {
    const level = this.levels.find((l) => l.id === id);
    if (!level) return false;
    if (level !== this.level) {
      this.level = level;
      this.motion = new Motion(level);
      this.motion.calm = this.reduced;
      this.history.length = 0;
      this.asked = 0;
      this.shown = null;
      this.restore();
    } else this.progress.save.at = id;
    this.persist();
    this.events.opened?.(id);
    return true;
  }

  /** A wheel put on the plate; null, or why not. */
  place(part: Part): Refused | null {
    const why = this.refusal(this.placed, part);
    if (why) return this.refuse(why);
    this.commit([...this.placed, part]);
    return null;
  }

  lift(hole: number, tier: Tier): Refused | null {
    const there = this.placed.find(at({ hole, tier }));
    if (!there) return this.refuse('nothing there');
    this.commit(this.placed.filter((p) => p !== there));
    return null;
  }

  /** A wheel from one place to another, as one thing to undo. */
  move(from: Place, to: Place): Refused | null {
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
    const was = this.history.pop();
    if (!was) return false;
    this.change(was);
    return true;
  }

  /** The plate cleared. */
  restart(): boolean {
    if (!this.placed.length) return false;
    this.commit([]);
    return true;
  }

  reading(dial: number): Reading {
    return this.motion.reading(dial);
  }

  /** The next step to show: the first, then the one after for each ask, and round again. Null when solved. */
  hint(): Step | null {
    const way = this.solved ? [] : steps(this.level, this.placed, this.answers[this.level.id] ?? []);
    this.shown = way.length ? way[this.asked++ % way.length] : null;
    return this.shown;
  }

  step(dt: number) {
    this.t += dt;
    this.motion.step(dt);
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

  private refuse(why: Refused): Refused {
    this.events.refused?.(why);
    return why;
  }

  /** A change that can be undone. */
  private commit(next: readonly Part[]) {
    this.history.push(this.placed);
    if (this.history.length > UNDO_LIMIT) this.history.shift();
    this.change(next);
  }

  /** The plate becomes `next`: everything that follows from it is worked out, saved and told. */
  private change(next: readonly Part[]) {
    const was = this.placed,
      wasLocked = this.locked,
      wasSolved = this.solved;
    this.apply(next);
    const best = this.solved && this.record();
    this.asked = 0;
    this.shown = null;
    this.persist();
    for (const p of was) if (!next.some((q) => same(p, q))) this.events.lifted?.(p);
    for (const p of next) if (!was.some((q) => same(p, q))) this.events.placed?.(p);
    if (this.locked && !wasLocked) this.events.locked?.();
    if (!this.locked && wasLocked) this.events.freed?.();
    if (this.solved && !wasSolved) this.events.solved?.(this.level.id, this.spent, best);
  }

  /** The plate set and the save's copy of it, in memory. */
  private apply(next: readonly Part[]) {
    this.placed = next;
    this.motion.set(next);
    this.locked = this.motion.locked;
    this.solved = solved(this.level, next);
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
