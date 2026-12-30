/**
 * What the player has done, and where it is kept: the level they are at,
 * what is on each plate and how few wheels each level has been solved with,
 * in the browser's storage or, for the game run without a page, anywhere.
 * The save is read with suspicion, a piece at a time: whatever is not the
 * right shape takes its default, and what the game does not know, a level
 * that is not one of its own, is left alone.
 */
import { numberOfDay } from './days';
import type { Size } from './level';
import { isChain, type Piece, type Tier } from './train';

/** A wheel on a plate: its hole, its tier and its size. */
export type SavedPart = [hole: number, tier: Tier, size: Size];
/** A chain on one: its tier and its two holes. */
export type SavedChain = ['chain', tier: Tier, from: number, to: number];
/** A stepper: its hole, since its tier and size are always the same, and on a level with two, which half it faces. */
export type SavedStep = ['step', hole: number, faces?: 0 | 1];
export type SavedPiece = SavedPart | SavedChain | SavedStep;

export function asSaved(piece: Piece): SavedPiece {
  if (isChain(piece)) return ['chain', piece.tier, piece.from, piece.to];
  if (!piece.ticks) return [piece.hole, piece.tier, piece.size];
  return piece.faces === undefined ? ['step', piece.hole] : ['step', piece.hole, piece.faces];
}

export function fromSaved(saved: SavedPiece): Piece {
  if (saved[0] === 'chain') return { tier: saved[1], from: saved[2], to: saved[3] };
  if (saved[0] === 'step') {
    const [, hole, faces] = saved;
    // one that is neither is left off, and the game gives it the one its hole has
    return { hole, tier: 1, size: 2, ticks: true, ...(isTier(faces) && { faces }) };
  }
  const [hole, tier, size] = saved;
  return { hole, tier, size };
}

export interface Save {
  /** The level that is open. */
  at: string;
  /** The fewest wheels each level has been solved with: none, where a chain alone will do it. */
  solved: Record<string, number>;
  plates: Record<string, SavedPiece[]>;
  /** Whether the player has turned the sound off. */
  muted: boolean;
  /** The master volume, from 0 to 1. */
  volume: number;
}

/** Where the save is kept. */
export interface SaveStore {
  load(): string | null;
  store(json: string): void;
}

export const KEY = 'clockwork-save-v1';

/** The browser's storage, and nothing at all where there is none, or it will not be written. */
export function browserStore(key = KEY): SaveStore {
  return {
    load() {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    store(json) {
      try {
        localStorage.setItem(key, json);
      } catch {
        /* fine */
      }
    },
  };
}

/** A save kept in memory, starting from `json` if given: for the game run without a page. */
export function memoryStore(json: string | null = null): SaveStore & { json: string | null } {
  return {
    json,
    load() {
      return this.json;
    },
    store(next) {
      this.json = next;
    },
  };
}

const fresh = (): Save => ({ at: '', solved: {}, plates: {}, muted: false, volume: 1 });

/** The fields of something that may be anything at all; what is not a plain object has none. */
const fields = (raw: unknown): [string, unknown][] =>
  typeof raw === 'object' && raw !== null && !Array.isArray(raw) ? Object.entries(raw) : [];

const whole = (raw: unknown): raw is number => Number.isInteger(raw);

const isTier = (raw: unknown): raw is Tier => raw === 0 || raw === 1;

function savedPiece(raw: unknown): raw is SavedPiece {
  if (!Array.isArray(raw)) return false;
  if (raw[0] === 'chain') {
    const [, tier, from, to] = raw as unknown[];
    return raw.length === 4 && isTier(tier) && whole(from) && from >= 0 && whole(to) && to >= 0;
  }
  if (raw[0] === 'step') {
    const [, hole] = raw as unknown[];
    return (raw.length === 2 || raw.length === 3) && whole(hole) && hole >= 0;
  }
  const [hole, tier, size] = raw as unknown[];
  return raw.length === 3 && whole(hole) && hole >= 0 && isTier(tier) && whole(size) && size >= 1 && size <= 4;
}

function read(raw: unknown): Save {
  const save = fresh();
  const from = Object.fromEntries(fields(raw));
  if (typeof from.at === 'string') save.at = from.at;
  save.solved = Object.fromEntries(
    fields(from.solved).filter((entry): entry is [string, number] => whole(entry[1]) && entry[1] >= 0),
  );
  save.plates = Object.fromEntries(
    fields(from.plates)
      .map(([id, plate]): [string, SavedPiece[]] => [id, Array.isArray(plate) ? plate.filter(savedPiece) : []])
      .filter(([, plate]) => plate.length > 0),
  );
  if (typeof from.muted === 'boolean') save.muted = from.muted;
  if (typeof from.volume === 'number' && from.volume >= 0 && from.volume <= 1) save.volume = from.volume;
  return save;
}

export class Progress {
  readonly save: Save;

  /** Loaded from the store; loading alone never writes. */
  constructor(private readonly saves: SaveStore = browserStore()) {
    this.save = fresh();
    try {
      const json = saves.load();
      if (json !== null) this.save = read(JSON.parse(json));
    } catch {
      /* a save that will not be read is a new player's */
    }
  }

  /** The sound turned off or on, and the save written at once, since nothing else will write it. */
  setMuted(muted: boolean) {
    this.save.muted = muted;
    this.persist();
  }

  /**
   * What is kept of the days before this one is let go, but of the one that is `open`, so that the save does not grow by a
   * plate for ever. In memory only: it is written when something else is, since loading alone never writes. What is of no day
   * is left alone, and so is one of a day still to come, which a clock that has been put back would have lost.
   */
  forgetDays(before: number, open: string) {
    for (const kept of [this.save.solved, this.save.plates])
      for (const id of Object.keys(kept)) if ((numberOfDay(id) ?? before) < before && id !== open) delete kept[id];
  }

  /** Written, where the store will take it: a game that cannot save still plays. */
  persist() {
    try {
      this.saves.store(JSON.stringify(this.save));
    } catch {
      /* fine */
    }
  }
}
