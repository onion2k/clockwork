/**
 * What must stay bounded over a long game, and the tool that watches it.
 * The run itself is too long for a unit test — `npm run leaks` does that —
 * so what is tested here is the measuring: that the sizes are read off the
 * game properly, and that the thing which decides what is growing says so
 * when it is, and holds its tongue when it is not.
 */
import { describe, expect, it } from 'vitest';
import { WATCH, grew, leakRun, sizes, trouble } from '../scripts/leaks';
import { LEVELS } from '../src/levels';
import { answers } from '../src/solve';
import { dated } from './dated';
import { newGame, on } from './helpers';

describe('what must stay bounded', () => {
  it('reads the sizes off a game, and has a ceiling for every one', () => {
    const { game } = newGame();
    const now = sizes(game);
    for (const key of ['wheels', 'undo', 'save bytes', 'heap MB']) {
      expect(Object.keys(now), `${key} measured`).toContain(key);
      expect(Number.isFinite(now[key])).toBe(true);
      expect(Object.keys(WATCH), `a ceiling for ${key}`).toContain(key);
    }
    game.place(on(1, 0, 2));
    const then = sizes(game);
    expect(then.wheels).toBe(1);
    expect(then.undo).toBe(1);
    expect(then['save bytes']).toBeGreaterThan(now['save bytes']);
  });

  it('counts a wheel that ticks by itself, and not as a chain', () => {
    // one that has both: they were counted together, and came to more chains than a level may have
    const level = LEVELS.find((l) => l.steps && l.chains)!,
      { game } = newGame(null, { levels: [level], answers: {} });
    for (const piece of answers(level)[0]) game.place(piece);
    expect(game.solved).toBe(true);
    expect(sizes(game)).toMatchObject({ wheels: game.spent, chains: 1, steppers: 1 });
    // two at the most, where a level has two that take turns
    expect(trouble({ steppers: [1, 2] })).toEqual([]);
    expect(trouble({ steppers: [2, 3] }).join()).toMatch(/steppers went to 3/);
  });

  it('plays the autopilot and finds nothing growing in a few minutes', () => {
    const run = leakRun({ seed: 1, minutes: 3 });
    expect(run.problems).toEqual([]);
    expect(Math.max(...run.samples['save bytes'])).toBeGreaterThan(50);
    // the days are played too, and midnight comes often enough for more of them to go than are ever shown
    expect(Math.max(...run.samples['days kept'])).toBeGreaterThan(3);
    expect(run.samples.day.at(-1)).toBeGreaterThan(28);
    for (const key of Object.keys(run.samples))
      if (key !== 'day') expect(Object.keys(WATCH), `a ceiling for ${key}`).toContain(key);
  });

  it('counts the days that are kept, and has a ceiling of those shown and the open one', () => {
    const { game } = newGame(null, dated(40));
    expect(sizes(game)['days kept']).toBe(0);
    game.open('day-41');
    game.place(game.answers['day-41']![0][0]);
    expect(sizes(game)['days kept']).toBe(1);
    expect(trouble({ 'days kept': [30] }).join()).toMatch(/days kept went to 30, over its ceiling of 29/);
  });

  it('knows a size that grows from one that wanders', () => {
    expect(grew([10, 10, 10, 10, 10, 10, 10, 10, 10])).toBe(false);
    expect(grew([10, 12, 9, 11, 10, 12, 9, 11, 10])).toBe(false);
    expect(grew([0, 20, 40, 60, 50, 50, 50, 50, 50]), 'filled up early and settled').toBe(false);
    expect(grew([10, 20, 30, 40, 50, 60, 70, 80, 90]), 'creeping all the way through').toBe(true);
    expect(grew([1, 2, 3]), 'too short to say').toBe(false);
  });

  it('reports a size over its ceiling, and a steady one still climbing', () => {
    expect(trouble({ wheels: [1, 2, 3] })).toEqual([]);
    expect(trouble({ wheels: [1, 10_000, 1] }).join('\n')).toMatch(/wheels went to 10000/);
    expect(trouble({ 'heap MB': [10, 40, 70, 100, 130, 160, 190, 220, 250] }).join('\n')).toMatch(/grew all the way/);
    // a size that only ever climbs is held by its ceiling alone
    expect(trouble({ undo: [1, 2, 3, 4, 5, 6, 7, 8, 9] })).toEqual([]);
  });
});
