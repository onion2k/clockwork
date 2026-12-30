/** The levels being tried at `?trial=shift`: what is asked of a level in the game, asked of these. */
import { describe, expect, it } from 'vitest';
import { copies, faults, homeAgain, idle, work, type Answers } from '../scripts/levels';
import known from '../src/answers.json';
import { fetchTurns, type FetchPlan } from '../src/level';
import { LEVELS } from '../src/levels';
import { SPRING_SPEED } from '../src/motion';
import { amiss } from '../src/seat';
import { runOf } from '../src/shuttle';
import { trial, TRIED_CONTENT } from '../src/trial';

const { levels, answers } = TRIED_CONTENT,
  DOGS = levels.filter(({ over }) => over);

describe('the levels being tried', () => {
  it('are five with a dog, numbered from one, by names that no level of the game has', () => {
    const { placeOf, parts } = trial();
    expect(DOGS).toHaveLength(5);
    expect(levels.map((l) => placeOf(l).number)).toEqual(levels.map((_, i) => i + 1));
    expect(parts.map(({ name }) => name)).toEqual(['Trial']);
    const taken = new Set(LEVELS.flatMap(({ id, name }) => [id, name]));
    expect(levels.filter(({ id, name }) => taken.has(id) || taken.has(name))).toEqual([]);
    // the first says what no other does, and nothing else is said of it
    expect(levels.filter(({ tells }) => tells).map(({ id }) => id)).toEqual([levels[0].id]);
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
      ...levels.flatMap((level) => amiss(level)),
    ]).toEqual([]);
    // and none is three quarters another, or a level of the game
    const found = figures.map((f) => f.answers);
    expect(copies(levels, found, LEVELS, known as unknown as Answers)).toEqual([]);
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
});
