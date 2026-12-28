/** A chosen level as `src/trial/levels.json` has it, which the page is built to read. */
import type { Level } from '../src/level';
import type { Grade } from '../src/trial/content';
import { hashed } from './pool';
import type { Choice } from './steps';
import type { Chosen } from './twenty';

export interface Entry extends Pick<
  Level,
  'id' | 'holes' | 'dials' | 'middle' | 'tray' | 'chains' | 'crossed' | 'rusted' | 'toy' | 'rig'
> {
  /** Written only on one with a wheel that ticks. */
  readonly steps?: Level['steps'];
  readonly answers: Choice['answers'];
  /** Pieces taken off in a play, to one place. */
  readonly off: number;
  /** On a level chosen by its grade: what was expected of it, written before it is played. */
  readonly grade?: Grade;
}

export interface Trial {
  readonly steps: readonly { readonly name: string; readonly levels: readonly Entry[] }[];
}

/**
 * An id made from the plate itself, so that a plate that changes is a new level to a save. Everything that makes it the
 * plate it is goes in, and nothing that is only said of it. A stepper goes in where there is one, so that those made before
 * there were any keep the ids they were played under.
 */
export function idOf({ holes, dials, middle, tray, chains, crossed, rusted, steps, toy, rig }: Level): string {
  const plate = JSON.stringify([
    ...[holes, dials, middle, tray, chains, crossed, rusted, toy, rig],
    ...(steps ? [steps] : []),
  ]);
  return `t-${hashed(plate).toString(16).padStart(8, '0')}`;
}

export function entryOf({ level, answers, off }: Choice): Entry {
  const { holes, dials, middle, tray, chains, crossed, rusted, steps, toy, rig } = level;
  return {
    id: idOf(level),
    holes,
    dials,
    middle,
    tray,
    chains,
    crossed,
    rusted,
    ...(steps ? { steps } : {}),
    toy,
    rig,
    answers,
    off: Math.round(off * 10) / 10,
  };
}

export const trialOf = (steps: readonly (readonly Choice[])[]): Trial => ({
  steps: steps.map((levels, i) => ({ name: `Step ${i + 1}`, levels: levels.map(entryOf) })),
});

/** A set of twenty in one step of that name, each with the grade it was chosen by. */
export const twentyOf = (levels: readonly Chosen[], name: string): Trial => ({
  steps: [{ name, levels: levels.map((c) => ({ ...entryOf(c), grade: c.grade })) }],
});
