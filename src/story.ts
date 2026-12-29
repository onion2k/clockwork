/**
 * What somebody makes of a story that is told to them in four parts, a film or
 * a play, one to a stroke of whatever tells it: they are glad of it, start at
 * the third part, and laugh at the last. Where it cannot be made out they are
 * sorry they came. The picture show and the theatre have it from here, and
 * neither says of itself how it is going.
 */
import { frac } from './acts/act';
import { WAYS, type Halt } from './halts';
import type { Mood } from './machines/folk';

/** How many parts there are to one. */
export const PARTS = 4;
/** Which part of a story it is, that so many have gone by before it, or are to come. */
export const partOf = (n: number): number => ((n % PARTS) + PARTS) % PARTS;
/** The part that they start at, and the one they laugh at. */
export const MOMENT = 2,
  AFTER = 3;
/** How long it is before they have seen what it is, in strokes. */
const SOON = 0.07;

/** How long it is since the last part was begun, from nought to one: as soon as there is light on it, or the curtain is up. */
export const sinceOf = ({ a, plan }: Pick<Halt, 'a' | 'plan'>): number => frac(a + WAYS[plan.kind].down);

export function moodOf(halt: Pick<Halt, 'a' | 'plan' | 'last' | 'inStep' | 'good'>): Mood {
  const { last, inStep, good } = halt;
  if (last.marks && !inStep && !good) return 'sorry';
  const part = last.marks ? partOf(last.which) : 0;
  if (part === AFTER) return 'laughing';
  return part === MOMENT && sinceOf(halt) > SOON ? 'startled' : 'glad';
}
