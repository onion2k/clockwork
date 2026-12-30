/**
 * Levels that are being tried, at an address of their own (`?trial=shift`): a dog who has to be run out for a stick and home
 * again (`plans/shifting.md`). It is the game with other levels in it and a save of its own. It asks nothing of whoever plays
 * it, and keeps no tally. The game fetches it only where it is asked for.
 */
import type { Content } from '../game';
import { readLevel, type Level } from '../level';
import { placing, type Part } from '../levels';
import { browserStore } from '../progress';
import type { Piece } from '../train';
import file from './shift.json';

/** A level as the file has it, with its answers beside it. */
interface TriedLevel extends Partial<Level> {
  readonly id: string;
  readonly answers: readonly (readonly Piece[])[];
}
interface TriedFile {
  readonly steps: readonly { readonly name: string; readonly levels: readonly TriedLevel[] }[];
}

const { steps } = file as unknown as TriedFile;

/** The levels go through the reader as the game's own do, and are listed, numbered and played by the same page. */
export const TRIED: readonly Part[] = [
  { name: 'Trial', chapters: steps.map(({ name, levels }) => ({ name, levels: levels.map((l) => readLevel(l)) })) },
];
export const TRIED_CONTENT: Content = {
  levels: TRIED.flatMap(({ chapters }) => chapters.flatMap(({ levels }) => levels)),
  answers: Object.fromEntries(steps.flatMap(({ levels }) => levels.map(({ id, answers }) => [id, answers]))),
};

export const trial = () => ({
  parts: TRIED,
  content: TRIED_CONTENT,
  placeOf: placing(TRIED),
  store: browserStore('clockwork-trial-shift-v1'),
});
