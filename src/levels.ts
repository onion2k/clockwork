/**
 * The levels, in the order they are played: a chapter to each thing that is brought in, and each chapter easy again
 * where it begins. They were found by search, and plans/dials.md and plans/more.md say what was looked for. Every one
 * goes through the reader, so that a level that will not do stops the game, and the tests, by name.
 *
 * Each sets something going: a rig, half of which the spring drives and half the last wheel, by plans/machines.md and
 * plans/more.md; or a toy, which its dials drive, by plans/mechanisms.md. Where a rig stands was found by search too,
 * and `amiss` in seat.ts holds that it is clear of everything there could be on the plate.
 *
 * The holes are the spring's, then the dials', then the rest, those with a rusted wheel first of them. A level is kept
 * in the save by its id, which is made from its name, so a level that is renamed is a new level to an old save.
 */
import type { Level } from './level';
import { linked } from './chapters/chain';
import { chalk } from './chapters/chalk';
import { crossing } from './chapters/crossing';
import { rusted } from './chapters/rusted';
import { together } from './chapters/together';
import { wheels } from './chapters/wheels';

/** The levels, by what each lot of them brings in. No chapter is shut: a player who is stuck on one can go on to the next. */
export const CHAPTERS: readonly { readonly name: string; readonly levels: readonly Level[] }[] = [
  { name: 'Wheels', levels: wheels },
  { name: 'The chain', levels: linked },
  { name: 'Rusted on', levels: rusted },
  { name: 'The crossing', levels: crossing },
  { name: 'All together', levels: together },
  { name: 'Chalk', levels: chalk },
];

export const LEVELS: readonly Level[] = CHAPTERS.flatMap(({ levels }) => levels);
