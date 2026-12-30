/**
 * The puzzle for each day (`plans/days.md`): which day a date is, which plate of the store that day has, and which days
 * are shown. It keeps no clock: it is handed a date or a day's number, and `main.ts` alone reads the time.
 *
 * A day's plate is the store's entry at its number by the remainder of the store's length, which is a whole number of
 * weeks and begins on a Monday, so that a sort never slips off its weekday. New weeks are added at the end of the store,
 * and before it has gone round: a week put in once it has would move every day after it to another plate.
 */
import { readLevel, type Level } from './level';
import type { Days } from './game';
import type { Piece } from './train';

/** Monday 28 December 2026, which is day nought, as `Date.UTC` has it. */
const FIRST = Date.UTC(2026, 11, 28);
const A_DAY = 86_400_000;
/** How many days are shown: today and those before it, four weeks in all. */
export const SHOWN = 28;
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;

/**
 * The number of the day a date is, by the calendar where the player is: its year, month and date and no more, so that the
 * clocks going forward or back change nothing. A date before the first is the first.
 */
export function dayOf(date: Date): number {
  const at = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.max(0, (at - FIRST) / A_DAY);
}

export const dayOfMonth = (n: number): number => new Date(FIRST + n * A_DAY).getUTCDate();
export const weekdayOf = (n: number): string => WEEKDAYS[n % 7];

/**
 * A day's level is known by its day and not by its plate, so that when the store goes round again the same plate is a
 * new level, which is not solved.
 */
export const idOfDay = (n: number): string => `day-${n + 1}`;

/** The number of the day that an id is of; null for an id that is of no day. */
export function numberOfDay(id: string): number | null {
  const made = /^day-([1-9]\d*)$/.exec(id);
  return made ? Number(made[1]) - 1 : null;
}

/** The days shown on day `n`, newest first, and none before the first. */
export const shownAt = (n: number): number[] => Array.from({ length: Math.min(SHOWN, n + 1) }, (_, i) => n - i);

/** An entry of the store as it is written: a level but for its id, with its name, and its answers beside it. */
export interface StoredDay extends Omit<Level, 'id' | 'tells' | 'waits' | 'steps'> {
  readonly tells?: string;
  readonly waits?: boolean;
  readonly steps?: Level['steps'];
  readonly answers: readonly (readonly Piece[])[];
}

export interface DaysFile {
  readonly days: readonly StoredDay[];
}

/** An entry of the store, read. */
export interface Stored {
  readonly level: Level;
  readonly answers: readonly (readonly Piece[])[];
}

/** The store read through the reader, which refuses a bad plate by the id it would have the first time round. */
export const readDays = ({ days }: DaysFile): Stored[] =>
  days.map((made, i) => ({
    level: readLevel({ ...made, id: idOfDay(i), tells: made.tells ?? '' }),
    answers: made.answers,
  }));

/** The days shown on day `n` as the game is handed them: their levels, newest first, and their answers. */
export function daysAt(store: readonly Stored[], n: number): Days {
  const shown = (store.length ? shownAt(n) : []).map((day) => ({ day, entry: store[day % store.length] }));
  // looked up as they are asked for, since a store may find its answers only then, as the tests' do
  const answers: Record<string, Stored['answers']> = {};
  for (const { day, entry } of shown)
    Object.defineProperty(answers, idOfDay(day), { get: () => entry.answers, enumerable: true });
  return { levels: shown.map(({ day, entry }) => ({ ...entry.level, id: idOfDay(day) })), answers };
}
