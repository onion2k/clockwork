/**
 * The levels, in the order they are played: the toys, the drawings, and those with a wheel that ticks, in plans/full.md, a
 * chapter to each thing that is brought in, and each of those chapters easy again where it begins. They were found by search, and plans/dials.md and
 * plans/more.md say what was looked for. Every one goes through the reader, so that a level that will not do stops the game, and the tests, by name.
 *
 * The last two chapters of the toys bring nothing in, and nor do the six of the drawings between the first of them and the gardens. They are levels
 * that a script made and Chris liked (plans/liked.md), or that had a toy until there were as many drawings as toys, and go from few pieces to many.
 * What is asked of a chapter that teaches is not asked of them.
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
import { clean } from './chapters/clean';
import { crossing } from './chapters/crossing';
import { doodles } from './chapters/doodles';
import { evenings } from './chapters/evenings';
import { fine } from './chapters/fine';
import { finishing } from './chapters/finishing';
import { flourishes } from './chapters/flourishes';
import { hand } from './chapters/hand';
import { hen } from './chapters/hen';
import { bread } from './chapters/bread';
import { fair } from './chapters/fair';
import { late } from './chapters/late';
import { sewing } from './chapters/sew';
import { station } from './chapters/station';
import { lift } from './chapters/lift';
import { ducks } from './chapters/ducks';
import { heron } from './chapters/heron';
import { milk } from './chapters/milk';
import { rusted } from './chapters/rusted';
import { show } from './chapters/show';
import { small } from './chapters/small';
import { stopping } from './chapters/stopping';
import { together } from './chapters/together';
import { wheels } from './chapters/wheels';
import { zen } from './chapters/zen';

/** A lot of the levels that bring in one thing. */
export interface Chapter {
  readonly name: string;
  readonly levels: readonly Level[];
}

/** A part of the levels, whose chapters are numbered together. */
export interface Part {
  readonly name: string;
  readonly chapters: readonly Chapter[];
}

/**
 * The three parts of the game: the levels that set a toy or a machine going; those that draw, in sand or in chalk; and those
 * whose machine has to stop for something. None is shut, and no chapter of them is: a player who is stuck on one can go on to the next.
 */
export const PARTS: readonly Part[] = [
  {
    name: 'Toys',
    chapters: [
      { name: 'Wheels', levels: wheels },
      { name: 'The chain', levels: linked },
      { name: 'Rusted on', levels: rusted },
      { name: 'The crossing', levels: crossing },
      { name: 'All together', levels: together },
      { name: 'Small jobs', levels: small },
      { name: 'Long evenings', levels: evenings },
    ],
  },
  {
    name: 'Drawings',
    chapters: [
      { name: 'First drawings', levels: chalk },
      { name: 'Doodles', levels: doodles },
      { name: 'Clean slate', levels: clean },
      { name: 'Steady hand', levels: hand },
      { name: 'Flourishes', levels: flourishes },
      { name: 'Fine lines', levels: fine },
      { name: 'Finishing touches', levels: finishing },
      { name: 'Zen garden', levels: zen },
    ],
  },
  {
    name: 'Stop and start',
    chapters: [
      { name: 'The picture show', levels: show },
      { name: 'The hen', levels: hen },
      { name: 'The milk round', levels: milk },
      { name: 'The stamp', levels: stopping },
      { name: 'The sewing room', levels: sewing },
      { name: 'The bread knife', levels: bread },
      { name: 'The big wheel', levels: fair },
      { name: 'The late show', levels: late },
      { name: 'The station', levels: station },
      { name: 'The lift', levels: lift },
      { name: 'The duck crossing', levels: ducks },
      { name: 'The heron', levels: heron },
    ],
  },
];

export const CHAPTERS: readonly Chapter[] = PARTS.flatMap(({ chapters }) => chapters);
export const LEVELS: readonly Level[] = CHAPTERS.flatMap(({ levels }) => levels);

/** Which a level is of its own part, from one, and of how many. */
export interface Place {
  readonly number: number;
  readonly of: number;
}
/** What says where each level of these parts is. It is worked out once, since it is asked for every frame. */
export function placing(parts: readonly Part[]): (level: Level) => Place {
  const places: ReadonlyMap<string, Place> = new Map(
    parts.flatMap(({ chapters }) =>
      chapters
        .flatMap(({ levels }) => levels)
        .map(({ id }, i, { length }): [string, Place] => [id, { number: i + 1, of: length }]),
    ),
  );
  return ({ id }) => places.get(id)!;
}
