/**
 * The trial's levels, read from the file they were made into (`npm run make -- --trial`): plates that a script made and
 * chose, in steps. They go through the reader as the game's own do, and are listed, numbered and played by the same page.
 */
import type { Content } from '../game';
import { readLevel, type Level } from '../level';
import type { Part } from '../levels';
import type { Piece } from '../train';

/** A level as the file has it: all that a level is but its name, which is its step's, and its answers beside it. */
export interface MadeLevel extends Omit<Level, 'name' | 'tells'> {
  readonly answers: readonly (readonly Piece[])[];
  /** How many pieces the pretend player takes off again in a play. */
  readonly off: number;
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
