/**
 * How each level of the trial went, for its player to send: how long it took, what was put on and taken off by hand, which
 * buttons were pressed, and how it felt. It is told by the game's events and the page's buttons, and is no part of either.
 * It is a line to a level and never more, each stops at the first time the level is solved, and it goes nowhere by itself.
 */
import type { SaveStore } from './progress';
import { same, type Piece } from './train';

export const FEELS = ['easy', 'good', 'hard'] as const;
export type Felt = (typeof FEELS)[number];
/** What a button does that the tally counts, and by which it counts it. */
export type Pressed = 'clears' | 'undos' | 'hints';

/** How a level went, up to the first time it was solved, and how its player said it felt. */
export interface Went {
  /** In seconds, while the level was there to be played. */
  time: number;
  on: number;
  off: number;
  clears: number;
  undos: number;
  hints: number;
  /** How often it was told, by what the hand had put on, that the plate could go no further; and how many gold ones it took off. */
  stuck: number;
  gold: number;
  /** How often the spring of a level that waits was let go, up to and with the one that first solved it. */
  goes: number;
  solved: boolean;
  felt: Felt | null;
  /** Whether it was like one that had been played before. */
  again: boolean;
}

export const TALLY_KEY = 'clockwork-trial-tally-v1';
/** That of the levels whose spring waits, which are tried by themselves. */
export const SPRING_TALLY_KEY = 'clockwork-trial-spring-tally-v1';
/** And that of the levels with a wheel that ticks. */
export const STEP_TALLY_KEY = 'clockwork-trial-step-tally-v1';
/** And of those where a stamp comes down on a belt that has to stop for it. */
export const STAMP_TALLY_KEY = 'clockwork-trial-stamp-tally-v1';

const fields = (raw: unknown) => (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;

/** A level's line from what was kept, with nothing for what is not there or is the wrong shape. */
function read(raw: unknown): Went {
  const from = fields(raw);
  const count = (n: unknown) => (typeof n === 'number' && n > 0 ? n : 0);
  return {
    time: count(from.time),
    on: count(from.on),
    off: count(from.off),
    clears: count(from.clears),
    undos: count(from.undos),
    hints: count(from.hints),
    stuck: count(from.stuck),
    gold: count(from.gold),
    goes: count(from.goes),
    solved: from.solved === true,
    felt: FEELS.find((f) => f === from.felt) ?? null,
    again: from.again === true,
  };
}

export class Tally {
  private readonly went = new Map<string, Went>();
  private open = read(null);
  /** What was just taken off, which is only being looked under if it goes back where it was. */
  private up: { piece: Piece; gold: boolean } | null = null;
  private byHand = true;

  constructor(
    private readonly ids: readonly string[],
    private readonly store: SaveStore,
  ) {
    let kept: Record<string, unknown> = {};
    try {
      kept = fields(JSON.parse(store.load() ?? '{}'));
    } catch {
      /* what will not be read is begun again */
    }
    // by the levels there are, so that one that has gone is not kept for ever
    for (const id of ids) this.went.set(id, read(kept[id]));
  }

  /** How the open level has gone. */
  get now(): Readonly<Went> {
    return this.open;
  }

  opened(id: string) {
    this.open = this.went.get(id) ?? read(null);
    this.up = null;
  }

  placed(piece: Piece) {
    const back = this.up && same(this.up.piece, piece) ? this.up : null;
    this.up = null;
    if (!this.counting) return;
    if (back) {
      this.open.off--;
      if (back.gold) this.open.gold--;
    } else this.open.on++;
    this.keep();
  }

  /** `gold` where it was known to be right. */
  lifted(piece: Piece, gold = false) {
    if (!this.counting) return;
    this.up = { piece, gold };
    this.open.off++;
    if (gold) this.open.gold++;
    this.keep();
  }

  /** The plate can go no further, and it has been said. */
  ended() {
    if (!this.counting) return;
    this.open.stuck++;
    this.keep();
  }

  /** The spring of a level that waits has been let go. */
  ran() {
    if (this.open.solved) return;
    this.open.goes++;
    this.keep();
  }

  solved() {
    this.open.solved = true;
    this.keep();
  }

  /** A button's work done, and counted as that where it came to anything: what it puts on or takes off is not the hand's. */
  during(what: Pressed, does: () => boolean) {
    this.up = null;
    this.byHand = false;
    try {
      const counts = !this.open.solved;
      if (does() && counts) this.open[what]++;
    } finally {
      this.byHand = true;
    }
    this.keep();
  }

  step(dt: number) {
    if (!this.open.solved) this.open.time += dt;
  }

  feel(felt: Felt) {
    this.open.felt = this.open.felt === felt ? null : felt;
    this.keep();
  }

  seenBefore() {
    this.open.again = !this.open.again;
    this.keep();
  }

  keep() {
    this.store.store(JSON.stringify(Object.fromEntries(this.touched())));
  }

  /** All of it as it is sent: a line first, and then one to each level that was opened. */
  text(): string {
    const lines = this.touched().map(
      ([id, { time, on, off, clears, undos, hints, stuck, gold, goes, solved, felt, again }]) =>
        [
          this.ids.indexOf(id) + 1,
          id,
          solved ? 'solved' : 'open',
          `${Math.round(time)}s`,
          `on ${on} off ${off} clears ${clears} undos ${undos} hints ${hints}`,
          `stuck ${stuck} gold ${gold}`,
          // only where there were any, so that a text of the trials before these reads as it did
          ...(goes ? [`goes ${goes}`] : []),
          ...(felt ? [felt] : []),
          ...(again ? ['again'] : []),
        ].join(' '),
    );
    const done = this.touched().filter(([, { solved }]) => solved).length;
    return [`Clockwork trial: ${lines.length} of ${this.ids.length} levels opened, ${done} solved`, ...lines].join(
      '\n',
    );
  }

  private get counting() {
    return this.byHand && !this.open.solved;
  }

  /** The levels that something has happened on, in their order. */
  private touched(): [string, Went][] {
    return this.ids.flatMap((id): [string, Went][] => {
      const went = this.went.get(id);
      return went && Object.values(went).some(Boolean) ? [[id, went]] : [];
    });
  }
}
