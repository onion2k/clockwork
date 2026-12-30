/** The levels being tried at `?trial=shift`, the dog's and the goats': what is asked of a level in the game, asked of these. */
import { describe, expect, it } from 'vitest';
import { copies, faults, homeAgain, idle, needless, work, type Answers } from '../scripts/levels';
import known from '../src/answers.json';
import { fetchTurns, type FetchPlan } from '../src/level';
import { LEVELS } from '../src/levels';
import { SPRING_SPEED } from '../src/motion';
import { amiss } from '../src/seat';
import { runOf } from '../src/shuttle';
import { facesOf, isChain, type Part } from '../src/train';
import { trial, TRIED_CONTENT } from '../src/trial';

const { levels, answers } = TRIED_CONTENT,
  DOGS = levels.filter(({ over }) => over),
  GOATS = levels.filter(({ steps }) => steps === 2);

describe('the levels being tried', () => {
  it('are five with a dog and five with goats, numbered from one, by names that no level of the game has but for the dog’s, which are in it now', () => {
    const { placeOf, parts } = trial();
    expect([DOGS.length, GOATS.length, levels.length]).toEqual([5, 5, 10]);
    expect(levels.map((l) => placeOf(l).number)).toEqual(levels.map((_, i) => i + 1));
    expect(parts.map(({ name }) => name)).toEqual(['Trial']);
    const taken = new Set(LEVELS.flatMap(({ id, name }) => [id, name]));
    expect(levels.filter(({ id, name }) => taken.has(id) || taken.has(name)).map(({ id }) => id)).toEqual([
      'dog-1',
      'dog-3',
      'dog-4',
    ]);
    // the first of each says what no other does
    expect(levels.filter(({ tells }) => tells).map(({ id }) => id)).toEqual([DOGS[0].id, GOATS[0].id]);
  });

  it('have the answers in their file and no other, and nothing the levels gate refuses', { timeout: 60_000 }, () => {
    const figures = levels.map(work);
    figures.forEach((found, i) => {
      expect(found.answers, levels[i].id).toEqual(answers[levels[i].id]);
    });
    expect([
      ...faults(levels, figures),
      ...idle(levels),
      ...homeAgain(levels),
      ...levels.flatMap((level) => needless(level)),
      ...levels.flatMap((level) => amiss(level)),
    ]).toEqual([]);
    // and none is three quarters another, or a level of the game, but for the chapter that the five with a dog went into
    const found = figures.map((f) => f.answers),
      others = LEVELS.filter(({ over }) => !over);
    expect(copies(levels, found, others, known as unknown as Answers)).toEqual([]);
    const plate = (l: (typeof levels)[number]) =>
      JSON.stringify([l.holes, l.dials, l.middle, l.tray, l.chains, l.crossed]);
    expect(DOGS.map((dog) => LEVELS.find((l) => plate(l) === plate(dog))?.name)).toEqual([
      'Fetch',
      'Rooting about',
      'The long way home',
      'Good dog',
      'Sticky paws',
    ]);
  });

  it('have him three to twelve seconds on his way, both ways, and out by as far as his picture goes', () => {
    for (const level of DOGS) {
      const run = runOf(level);
      expect(run).toBe(fetchTurns(level.rig as FetchPlan));
      for (const { want } of [level.dials[0], level.over!.dials[0]]) {
        const seconds = (run * Math.PI * 2 * want.d) / (Math.abs(want.n) * Math.abs(SPRING_SPEED));
        expect(seconds, level.id).toBeGreaterThan(3);
        expect(seconds, level.id).toBeLessThan(12);
      }
    }
  });

  it('have the goats to be turned on the first of theirs, the third and the last, and taking turns at once on the rest', () => {
    const atOnce = GOATS.map((level) => {
      const ticking = answers[level.id]![0].filter((p) => !isChain(p) && p.ticks) as Part[];
      expect(ticking).toHaveLength(2);
      return facesOf(ticking[0]) === facesOf(ticking[1]);
    });
    expect(atOnce).toEqual([true, false, true, false, true]);
  });
});
