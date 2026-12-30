/**
 * The levels that have been tried, read from the files they were made into (`npm run make -- --third`): plates that a script
 * made and chose, in steps. They go through the reader as the game's own do. There is no page for them any more; the files
 * are kept so that what players sent of them can still be read.
 */
import type { Content } from '../src/game';
import { readLevel, type Level } from '../src/level';
import type { Part } from '../src/levels';
import type { Piece } from '../src/train';
/** How hard a level is expected to be, by what its answer is made of: `scripts/grade.ts` says which is which. */
export type Grade = 'wheels' | 'gentle' | 'middling' | 'hard';

/** A level as the file has it: all that a level is but its name, which is its step's, and its answers beside it. */
export interface MadeLevel extends Omit<Level, 'name' | 'tells' | 'waits' | 'steps'> {
  /** Written only on one whose spring waits, and only on one with a wheel that ticks. */
  readonly waits?: boolean;
  readonly steps?: Level['steps'];
  readonly answers: readonly (readonly Piece[])[];
  /** How many pieces the pretend player takes off again in a play. */
  readonly off: number;
  /** Written where the level was chosen by its grade, so that what was expected of it is said before it is played. */
  readonly grade?: Grade;
}

export interface TrialFile {
  readonly steps: readonly { readonly name: string; readonly levels: readonly MadeLevel[] }[];
}

export function contentOf({ steps }: TrialFile): { parts: readonly Part[]; content: Content } {
  const chapters = steps.map(({ name, levels }) => ({
    name,
    levels: levels.map((made) => readLevel({ ...made, name })),
  }));
  return {
    parts: [{ name: 'Trial', chapters }],
    content: {
      levels: chapters.flatMap(({ levels }) => levels),
      answers: Object.fromEntries(steps.flatMap(({ levels }) => levels.map(({ id, answers }) => [id, answers]))),
    },
  };
}
