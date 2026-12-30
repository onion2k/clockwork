/** The days in the game: a day is a level like any other, beside the main ones, and what is kept of an old one is let go. */
import { describe, expect, it } from 'vitest';
import { daysAt } from '../src/days';
import { checkInvariants } from '../src/invariants';
import { Progress, memoryStore, type Save } from '../src/progress';
import { Game } from '../src/game';
import type { Part } from '../src/train';
import { dated, STORE, storeOf } from './dated';
import { newGame, on, play } from './helpers';
import { LACKING, level, PLATES } from './plates';

const saved = (json: string | null) => JSON.parse(json!) as Save;
const begun = (n: number, save?: Partial<Save>) =>
  newGame(save ? JSON.stringify({ solved: {}, plates: {}, at: '', ...save }) : null, dated(n));
/** What solves a day, put on. */
const solve = (game: Game) => {
  for (const piece of game.answers[game.level.id]![0]) expect(game.place(piece)).toBe(null);
};

describe('a day in the game', () => {
  it('is beside the levels and not among them, newest first', () => {
    const { game } = begun(2);
    expect(game.levels).toEqual(PLATES);
    expect(game.days.map(({ id }) => id)).toEqual(['day-3', 'day-2', 'day-1']);
    expect(game.marks().map(({ id }) => id)).toEqual(PLATES.map(({ id }) => id));
    expect(game.dayMarks().map(({ id, solved }) => [id, solved])).toEqual([
      ['day-3', false],
      ['day-2', false],
      ['day-1', false],
    ]);
  });

  it('opens, is solved and recorded, and is saved and restored as any level is', () => {
    const { game, store, told } = begun(2);
    expect(game.open('day-1')).toBe(true);
    expect(game.level.name).toBe(PLATES[0].name);
    solve(game);
    expect(game.solved).toBe(true);
    expect(told).toContain('solved day-1 1 true');
    expect(game.dayMarks()[2].solved).toBe(true);
    expect(saved(store.json)).toMatchObject({ at: 'day-1', solved: { 'day-1': 1 }, plates: { 'day-1': [[1, 0, 2]] } });
    const again = newGame(store.json, dated(2)).game;
    expect([again.level.id, again.solved]).toEqual(['day-1', true]);
    expect(checkInvariants(again)).toEqual([]);
    expect(again.undo()).toBe(false);
    again.restart();
    expect(again.undo()).toBe(true);
    expect(again.solved).toBe(true);
  });

  it('has hints and gold as any level does', () => {
    const { game } = begun(2);
    game.open('day-2');
    expect(game.hint()?.do).toBe('add');
    expect(game.shown).not.toBe(null);
  });

  it('is told of the two tiers, having been come to after them', () => {
    const { game } = begun(2);
    game.open('day-1');
    expect(game.tiered).toBe(true);
    game.open('first-turn');
    expect(game.tiered).toBe(false);
  });

  it('knows today’s from one before it', () => {
    const { game } = begun(2);
    expect(game.today).toBe(false);
    game.open('day-3');
    expect(game.today).toBe(true);
    game.open('day-2');
    expect(game.today).toBe(false);
    expect(newGame().game.today).toBe(false);
  });

  it('has no next, and nor has the last of the levels, though days come after them in nothing', () => {
    const { game } = begun(2);
    for (const id of ['day-3', 'day-1', PLATES.at(-1)!.id]) {
      game.open(id);
      expect(game.next(), id).toBe(false);
      expect(game.level.id).toBe(id);
    }
    game.open('first-turn');
    expect(game.next()).toBe(true);
    expect(game.level.id).toBe('turn-back');
  });

  it('is never what a save with nothing to open opens on', () => {
    expect(begun(2).game.level.id).toBe('first-turn');
    // one left on a day that has gone, or that there never was
    for (const at of ['day-1', 'day-999', 'gone']) expect(begun(40, { at }).game.level.id, at).toBe('first-turn');
    // and with every level solved it is the first, not a day
    const solved = Object.fromEntries(PLATES.map(({ id }) => [id, 9]));
    expect(begun(2, { solved }).game.level.id).toBe('first-turn');
  });

  it('keeps no record lower than the best there is of a day either', () => {
    const { game } = begun(2, { solved: { 'day-2': 1 } });
    expect(game.progress.save.solved['day-2']).toBe(2);
  });
});

describe('what is kept of a day that has gone', () => {
  const was = {
    at: 'first-turn',
    solved: { 'first-turn': 1, 'the-lost-level': 3, 'day-1': 1, 'day-13': 9, 'day-99': 1 },
    plates: { 'day-1': [[1, 0, 2]], 'day-14': [[1, 0, 2]], 'the-lost-level': [[1, 0, 1]] },
  } as unknown as Partial<Save>;

  it('is let go of in memory as the game is made, and written only when something else is', () => {
    const { game, store } = begun(40, was);
    // day 40 shows 40 down to 13, which are day-41 to day-14
    expect(Object.keys(game.progress.save.solved)).toEqual(['first-turn', 'the-lost-level', 'day-99']);
    expect(Object.keys(game.progress.save.plates)).toEqual(['day-14', 'the-lost-level']);
    expect(saved(store.json).solved['day-1'], 'loading alone never writes').toBe(1);
    game.persist();
    expect(Object.keys(saved(store.json).solved)).toEqual(['first-turn', 'the-lost-level', 'day-99']);
    expect(checkInvariants(game)).toEqual([]);
  });

  it('is let go of as other days are put in', () => {
    const { game, store } = begun(2);
    game.open('day-1');
    solve(game);
    game.open('first-turn');
    const written = store.json;
    game.setDays(daysAt(STORE, 40));
    expect(game.progress.save.solved['day-1']).toBe(undefined);
    expect(game.progress.save.plates['day-1']).toBe(undefined);
    expect(store.json).toBe(written);
    expect(game.days).toHaveLength(28);
  });

  it('is of the days before those shown, and never of those after, where the clock has been put back', () => {
    const { game } = begun(40, {
      solved: { 'day-1': 9, 'day-13': 9, 'day-41': 9 },
      plates: { 'day-40': [[1, 0, 2]] },
    });
    game.setDays(daysAt(STORE, 30));
    // day 30 shows 30 down to 3
    expect(game.days.map(({ id }) => id)).not.toContain('day-41');
    expect(checkInvariants(game)).toEqual([]);
    game.setDays(daysAt(STORE, 40));
    expect(game.progress.save.solved).toEqual({ 'day-41': 9 });
    expect(game.progress.save.plates['day-40']).toEqual([[1, 0, 2]]);
  });

  it('is never the open one’s, which stays open and is saved until another is opened', () => {
    const { game, store } = begun(2);
    game.open('day-1');
    game.place(on(1, 0, 2));
    const open = game.level;
    game.setDays(daysAt(STORE, 40));
    expect(game.days.map(({ id }) => id)).not.toContain('day-1');
    expect(game.level).toBe(open);
    expect([game.today, game.solved, game.next()]).toEqual([false, true, false]);
    expect(game.progress.save.solved['day-1']).toBe(1);
    // and can still be played: its answers are with it
    expect(game.undo()).toBe(true);
    expect(game.hint()?.do).toBe('add');
    expect(saved(store.json).at).toBe('day-1');
    expect(game.open('day-1'), 'the open one is still opened').toBe(true);
    game.place(on(1, 0, 2));
    expect(checkInvariants(game)).toEqual([]);
    game.open('turn-back');
    expect(game.progress.save.solved['day-1']).toBe(undefined);
    expect(saved(store.json).solved['day-1']).toBe(undefined);
    expect(saved(store.json).plates['day-1']).toBe(undefined);
    expect(game.open('day-1')).toBe(false);
    expect(checkInvariants(game)).toEqual([]);
  });

  it('keeps the open day the same level as days are put in, with a wheel in the hand or not', () => {
    const { game } = begun(2);
    game.open('day-3');
    const [first] = game.answers['day-3']![0] as [Part];
    game.place(first);
    expect(game.takeOff(first.hole, first.tier)).toBe(null);
    const open = game.level,
      depth = game.undoDepth;
    game.setDays(daysAt(STORE, 3));
    expect(game.level).toBe(open);
    expect(game.days[1]).toBe(open);
    expect([game.held !== null, game.undoDepth, game.today]).toEqual([true, depth, false]);
    game.putBack();
    expect(checkInvariants(game)).toEqual([]);
  });

  it('is left alone, with all else, by a game that has no days', () => {
    const store = memoryStore(JSON.stringify(was));
    const game = new Game(new Progress(store), {}, { levels: [LACKING], answers: {} });
    game.persist();
    expect(saved(store.json).solved).toEqual(was.solved);
  });

  it('is a new level and not solved when the store has gone round to its plate again', () => {
    const store = storeOf([level('first-turn'), level('turn-back')]);
    const game = newGame(null, dated(0, undefined, store)).game;
    game.open('day-1');
    solve(game);
    game.setDays(daysAt(store, 2));
    game.open('day-3');
    expect([game.level.name, game.solved, game.dayMarks()[0].solved]).toEqual(['first-turn', false, false]);
    play(game, 1);
  });
});
