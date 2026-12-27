/**
 * A level whose spring waits (`plans/waits.md`): the spring is held until the player lets it go, and nothing turns, is solved,
 * locked, gold or recorded until then. The plates are the tests' own, read again with `waits` on them.
 */
import { describe, expect, it } from 'vitest';
import { Game, RUNS_FOR } from '../src/game';
import { Clues } from '../src/clue';
import { checkClues, checkInvariants, turns } from '../src/invariants';
import { readLevel } from '../src/level';
import { Progress, memoryStore } from '../src/progress';
import { Tally } from '../src/tally';
import { Works } from '../src/works';
import { words } from '../src/words';
import { chain, newGame, on, play } from './helpers';
import { contentOf, level, waitingOn } from './plates';

const WAITS = waitingOn('turn-back', { chains: 1 });
/** The same plate where nothing waits, to be gone to and come back from. */
const RUNS = level('two-on-one');
const JAMS = waitingOn('locked');
/** And one with a wheel to be joined to its dial, for the arrows of a level that does not wait. */
const JOINED = readLevel({ ...level('turn-back'), id: 'turn-run' });
const CONTENT = contentOf([WAITS, JAMS, RUNS, JOINED, waitingOn('first-turn')]);

const RIGHT = [on(2, 0, 1), on(1, 0, 1)],
  WRONG = [chain(0, 3)],
  SHORT = [on(2, 0, 1)];

function begun(id = WAITS.id, json: string | null = null) {
  const made = newGame(json, CONTENT);
  made.game.open(id);
  made.told.length = 0;
  return made;
}
const put = (game: Game, pieces: readonly Parameters<Game['place']>[0][]) => {
  for (const piece of pieces) expect(game.place(piece)).toBe(null);
};
const line = (game: Game, going: 0 | 1 | null = null) => words(game, going);
/** How far round everything is. */
const where = (game: Game) => [
  game.motion.spring,
  ...[...RIGHT, ...game.level.dials].map((p) => game.motion.angle(p.hole, p.tier)),
  ...game.motion.dials.flatMap((d) => [d.hand, d.frame]),
];

describe('a level that waits, as it is read', () => {
  const raw = { ...level('first-turn') } as Record<string, unknown>;

  it('waits where it is written so, and not where it says nothing', () => {
    expect(readLevel({ ...raw, waits: true }).waits).toBe(true);
    expect(readLevel({ ...raw, waits: undefined }).waits).toBe(false);
    expect(readLevel(raw).waits).toBe(false);
  });

  it('is refused by name where that is neither true nor false', () => {
    expect(() => readLevel({ ...raw, id: 'x', waits: 1 })).toThrow('level x: whether its spring waits');
  });

  it('is refused with two dials, which have no one blue wheel to watch', () => {
    const two = { ...level('two-ways-at-once'), id: 'y' };
    expect(() => readLevel({ ...two, waits: true })).toThrow(
      'level y: its spring waits, and it has more than one dial',
    );
  });
});

describe('a spring that is held', () => {
  it('turns nothing, on a bare plate or with a train on it, and nothing is solved', () => {
    const { game, told } = begun();
    expect(game.waiting).toBe(true);
    for (const pieces of [[], RIGHT]) {
      put(game, pieces);
      const was = where(game);
      play(game, 600);
      expect(where(game)).toEqual(was);
      expect([game.solved, game.locked, game.reading(0), game.onward]).toEqual([false, false, 'still', false]);
      expect(game.gold).toEqual([]);
      expect(game.progress.save.solved[WAITS.id]).toBeUndefined();
      expect(checkInvariants(game)).toEqual([]);
    }
    expect(told.filter((t) => /solved|locked|ran|ended/.test(t))).toEqual([]);
  });

  it('keeps wheels in their teeth as they are put on while it waits', () => {
    const { game } = begun();
    put(game, RIGHT);
    expect(checkInvariants(game)).toEqual([]);
  });

  it('holds a jammed plate still and unlocked, with no shudder', () => {
    const { game, told } = begun(JAMS.id);
    put(game, [on(2, 0, 2), on(1, 0, 3)]);
    play(game);
    expect([game.locked, game.motion.shake]).toEqual([false, 0]);
    expect(told).not.toContain('locked');
  });

  it('is no matter to a level that does not wait', () => {
    const { game } = begun(RUNS.id);
    expect(game.waiting).toBe(false);
    put(game, [on(2, 0, 2)]);
    expect(game.run()).toBe(false);
  });

  it('keeps the machine round the plate still', () => {
    const { game } = begun();
    const works = new Works();
    works.opened();
    for (let f = 0; f < 120; f++) works.step(1 / 60, game, game.motion.spring);
    expect([works.bubbles, works.turned]).toEqual([0, 0]);
  });
});

describe('letting the spring go', () => {
  it('is not to be done with nothing put on, nor while it runs', () => {
    const { game, told } = begun();
    expect(game.run()).toBe(false);
    expect([game.waiting, told]).toEqual([true, []]);
    put(game, SHORT);
    expect(game.run()).toBe(true);
    expect(game.run()).toBe(false);
    expect(game.waiting).toBe(false);
  });

  it('solves a right plate then and not before, with its record, and goes on for ever', () => {
    const { game, told, store } = begun();
    put(game, RIGHT);
    told.length = 0;
    expect(game.run()).toBe(true);
    expect([game.solved, game.waiting, game.solvedFor]).toEqual([true, false, 0]);
    expect(told).toEqual(['ran', `solved ${WAITS.id} 2 true`]);
    expect(game.progress.save.solved[WAITS.id]).toBe(2);
    expect(store.json).toContain(`"${WAITS.id}":2`);
    play(game, 60 * (RUNS_FOR + 5));
    expect([game.solved, game.waiting, game.onward]).toEqual([true, false, true]);
    expect(checkInvariants(game)).toEqual([]);
  });

  it('turns a wrong plate for so long and no longer, and leaves everything on it', () => {
    const { game, told } = begun();
    put(game, WRONG);
    game.run();
    const from = game.motion.spring;
    play(game, 60 * RUNS_FOR - 1);
    expect([game.waiting, game.reading(0)]).toEqual([false, 'backwards']);
    expect(game.motion.spring).toBeLessThan(from);
    play(game, 1);
    expect([game.waiting, game.solved, game.reading(0)]).toEqual([true, false, 'still']);
    expect(game.placed).toEqual(WRONG);
    const was = where(game);
    play(game);
    expect(where(game)).toEqual(was);
    expect(told).not.toContain('freed');
    expect(game.progress.save.solved[WAITS.id]).toBeUndefined();
  });

  it('locks a jammed plate, and stops without saying that it was freed', () => {
    const { game, told } = begun(JAMS.id);
    put(game, [on(2, 0, 2), on(1, 0, 3)]);
    told.length = 0;
    game.run();
    expect([game.locked, told]).toEqual([true, ['ran', 'locked']]);
    expect(game.motion.shake).not.toBeUndefined();
    play(game, 60 * RUNS_FOR);
    expect([game.locked, game.waiting]).toEqual([false, true]);
    expect(told).toEqual(['ran', 'locked']);
    expect(checkInvariants(game)).toEqual([]);
  });

  it('runs for as long whenever it is let go, and a frame less is not enough', () => {
    const { game } = begun();
    play(game, 60);
    put(game, WRONG);
    game.run();
    play(game, 60 * RUNS_FOR - 1);
    expect(game.waiting).toBe(false);
    play(game, 1);
    expect(game.waiting).toBe(true);
  });

  it('tells nobody where there is nobody to tell', () => {
    const game = new Game(new Progress(memoryStore()), {}, CONTENT);
    for (const [id, pieces] of [
      [WAITS.id, RIGHT],
      [JAMS.id, [on(2, 0, 2), on(1, 0, 3)]],
    ] as const) {
      game.open(id);
      put(game, pieces);
      expect(game.run()).toBe(true);
    }
    expect(game.locked).toBe(true);
  });

  it('puts back what is in the hand first, and goes with it on', () => {
    const { game } = begun();
    put(game, RIGHT);
    game.takeOff(1, 0);
    expect(game.run()).toBe(true);
    expect([game.held, game.placed.length, game.solved]).toEqual([null, 2, true]);
  });

  it('takes away what was said of a refusal', () => {
    const { game } = begun();
    put(game, SHORT);
    game.place(on(0, 0, 1));
    expect(game.said).not.toBe(null);
    game.run();
    expect(game.said).toBe(null);
  });
});

describe('what stops the spring', () => {
  const running = (pieces = SHORT) => {
    const made = begun();
    put(made.game, pieces);
    made.game.run();
    play(made.game, 30);
    return made;
  };
  const stops: [string, (game: Game) => unknown, typeof SHORT?][] = [
    ['a wheel taken from the tray', (g) => g.take(1)],
    ['a wheel picked up', (g) => g.takeOff(2, 0)],
    ['the chain picked up', (g) => g.takeChain(), [chain(0, 3)] as never],
    ['a wheel placed', (g) => g.place(on(1, 0, 1))],
    ['a wheel lifted', (g) => g.lift(2, 0)],
    ['the chain lifted', (g) => g.unchain(), [chain(0, 3)] as never],
    ['a wheel moved', (g) => g.move({ hole: 2, tier: 0 }, { hole: 1, tier: 0 })],
    ['an undo', (g) => g.undo()],
    ['a clearing', (g) => g.restart()],
    ['a hint', (g) => g.hint()],
    ['the level opened again', (g) => g.open(WAITS.id)],
    ['a tap on the tray', (g) => g.halt()],
  ];
  it.each(stops)('is %s', (_, does, pieces) => {
    const { game } = running(pieces);
    does(game);
    expect(game.waiting).toBe(true);
    const was = game.motion.spring;
    play(game, 30);
    expect(game.motion.spring).toBe(was);
    expect(checkInvariants(game)).toEqual([]);
  });

  it('is not the sound, the list or a look round, which hush and no more', () => {
    const { game } = running();
    game.hush();
    expect(game.waiting).toBe(false);
  });

  it('is a wheel picked up after it is solved, which put back leaves the plate waiting and unsolved', () => {
    const { game, told } = running(RIGHT);
    expect(game.solved).toBe(true);
    game.takeOff(1, 0);
    expect([game.waiting, game.solved]).toEqual([true, false]);
    game.putBack();
    expect([game.waiting, game.solved, game.placed.length]).toEqual([true, false, 2]);
    expect(checkInvariants(game)).toEqual([]);
    told.length = 0;
    expect(game.run()).toBe(true);
    expect(told).toEqual(['ran', `solved ${WAITS.id} 2`.concat(' false')]);
  });

  it('is not a hint asked for on a solved plate, which has nothing to show', () => {
    const { game } = running(RIGHT);
    expect(game.hint()).toBe(null);
    expect(game.solved).toBe(true);
  });

  it('is another level opened, one that waits or one that does not', () => {
    for (const id of [RUNS.id, JAMS.id]) {
      const { game } = running(RIGHT);
      game.open(id);
      expect(game.waiting).toBe(id === JAMS.id);
      game.open(WAITS.id);
      expect([game.waiting, game.solved, game.placed.length]).toEqual([true, false, 2]);
    }
  });
});

describe('a save of a level that waits', () => {
  it('has no new field, and opens waiting with a right plate, which gives nothing away', () => {
    const { game, store } = begun();
    put(game, RIGHT);
    const before = store.json;
    const again = newGame(before, CONTENT).game;
    expect([again.level.id, again.waiting, again.solved, again.progress.save.solved]).toEqual([
      WAITS.id,
      true,
      false,
      {},
    ]);
    game.run();
    const after = newGame(store.json, CONTENT).game;
    expect([after.waiting, after.solved, after.placed.length]).toEqual([true, false, 2]);
    expect(after.marks().find((m) => m.id === WAITS.id)!.solved).toBe(true);
    expect(Object.keys(JSON.parse(store.json!) as object)).toEqual(Object.keys(JSON.parse(before!) as object));
  });
});

describe('what is gold, and told', () => {
  it('is nothing: a dead end is not said, and nothing turns gold', () => {
    const { game, told } = begun();
    put(game, WRONG);
    game.run();
    play(game, 600);
    expect([game.gold, game.told]).toEqual([[], null]);
    expect(told.filter((t) => t.startsWith('ended'))).toEqual([]);
  });

  it('still has a hint, which is what it always was', () => {
    const { game } = begun();
    expect(game.hint()).toMatchObject({ do: 'add' });
    put(game, WRONG);
    expect(game.hint()).toEqual({ do: 'lift', part: chain(0, 3) });
  });
});

describe('the line of a level that waits', () => {
  const AIM = 'Turn the blue wheel the way its arrow points';

  it('says where to turn the blue wheel, bare or not, until the spring is let go', () => {
    const { game } = begun();
    expect(line(game)).toBe(AIM);
    put(game, RIGHT);
    expect(line(game)).toBe(AIM);
  });

  it.each([
    ['The blue wheel turned the wrong way', WRONG],
    ['Nothing turned the blue wheel', SHORT],
  ])('says %s, while it runs and after it has stopped, until the plate changes', (said, pieces) => {
    const { game } = begun();
    put(game, pieces);
    game.run();
    expect(line(game)).toBe(said);
    play(game, 60 * RUNS_FOR);
    expect(game.waiting).toBe(true);
    expect(line(game)).toBe(said);
    game.restart();
    expect(line(game)).toBe(AIM);
  });

  it('says no more of a go once something else is pressed after it has stopped, and still does while it runs', () => {
    const { game } = begun();
    put(game, SHORT);
    game.run();
    game.hush();
    expect(line(game)).toBe('Nothing turned the blue wheel');
    play(game, 60 * RUNS_FOR);
    game.hush();
    expect(line(game)).toBe(AIM);
  });

  it('says it is locked, while it runs and after', () => {
    const { game } = begun(JAMS.id);
    put(game, [on(2, 0, 2), on(1, 0, 3)]);
    expect(line(game)).toBe(AIM);
    game.run();
    expect(line(game)).toBe('Locked');
    play(game, 60 * RUNS_FOR);
    expect(line(game)).toBe('Locked');
  });

  it('says it is solved, and never the goal, what is never right, or anything gold', () => {
    const { game } = begun();
    put(game, RIGHT);
    game.run();
    expect(line(game)).toBe('Solved');
  });

  it('says a refusal, the tier, a hint and a wheel to be tapped before any of it', () => {
    const { game } = begun();
    put(game, SHORT);
    game.run();
    play(game, 60 * RUNS_FOR);
    game.refuse('taken');
    expect(line(game)).toBe('There is a wheel there already');
    play(game, 200);
    game.run();
    game.place(on(0, 0, 1));
    expect(line(game)).toBe('Nothing goes on the spring');
    game.hush();
    game.hint();
    expect(line(game)).toBe('This one goes here');
    expect(words({ ...shim(game), tiered: true }, 1)).toBe('Goes on top');
    expect(words({ ...shim(game), shown: null, offered: on(1, 1, 1) }, null)).toBe('Tap it to move it up');
  });
});
/** A game as the line reads it, so that one thing of it can be said otherwise. */
const shim = (game: Game) => ({
  level: game.level,
  said: game.said,
  shown: game.shown,
  solved: game.solved,
  spent: game.spent,
  locked: game.locked,
  told: game.told,
  tiered: game.tiered,
  offered: game.offered,
  wants: game.wants,
  went: game.went,
  reading: (i: number) => game.reading(i),
});

describe('the arrows of a level that waits', () => {
  const step = (clues: Clues, game: Game, seconds: number) => {
    for (let f = 0; f < seconds * 60; f++) {
      game.step(1 / 60);
      clues.step(1 / 60, [game.reading(0) === 'right'], game.wants);
    }
  };
  const opened = (game: Game) => {
    const clues = new Clues();
    clues.opened([game.level.dials[0].hole], 'pressed', game.level.waits);
    return clues;
  };

  it('are the spring’s and the blue wheel’s, bright for as long as it is not solved, and out when it is', () => {
    const { game } = begun();
    const clues = opened(game);
    put(game, [on(1, 0, 1)]);
    step(clues, game, 30);
    expect([clues.spring, clues.each[0]]).toEqual([1, 1]);
    expect(clues.joined.every((b) => b === 0)).toBe(true);
    expect(checkClues(clues, game.level)).toEqual([]);
    game.restart();
    put(game, RIGHT);
    game.run();
    step(clues, game, 1);
    expect([clues.spring, clues.each[0]]).toEqual([0, 0]);
  });

  it('are as they ever were on a level that does not wait', () => {
    const { game } = begun(JOINED.id);
    put(game, [on(1, 0, 1)]);
    const clues = opened(game);
    step(clues, game, 30);
    expect(clues.each[0]).toBeLessThan(1);
    expect(clues.joined.some((b) => b > 0)).toBe(true);
  });
});

describe('the goes of the tally', () => {
  const counted = () => {
    const store = memoryStore();
    const tally = new Tally(['t-1'], store);
    tally.opened('t-1');
    return { tally, store };
  };
  const text = (tally: Tally) => tally.text().split('\n')[1];

  it('are counted up to and with the one that first solved it, and said after the gold', () => {
    const { tally } = counted();
    tally.ran();
    tally.ran();
    tally.solved();
    tally.ran();
    expect(tally.now.goes).toBe(2);
    expect(text(tally)).toMatch(/ stuck 0 gold 0 goes 2$/);
  });

  it('are not said where there were none, so a text of the other trials is as it was', () => {
    const { tally } = counted();
    tally.placed(on(1, 0, 1));
    expect(text(tally)).toBe('1 t-1 open 0s on 1 off 0 clears 0 undos 0 hints 0 stuck 0 gold 0');
  });

  it('are kept, and a tally kept before there were any has none', () => {
    const { tally, store } = counted();
    tally.ran();
    const back = new Tally(['t-1'], store);
    back.opened('t-1');
    expect(back.now.goes).toBe(1);
    const old = new Tally(['t-1'], memoryStore('{"t-1":{"time":3,"on":1,"solved":true}}'));
    old.opened('t-1');
    expect(old.now.goes).toBe(0);
  });
});

describe('with less motion asked for', () => {
  it('waits and runs as it does, and a locked one stands without a shudder', () => {
    const { game } = begun(JAMS.id);
    game.calm = true;
    put(game, [on(2, 0, 2), on(1, 0, 3)]);
    game.run();
    play(game, 10);
    expect([game.locked, game.motion.shake]).toEqual([true, 0]);
    play(game, 60 * RUNS_FOR);
    expect(game.waiting).toBe(true);
  });
});

describe('the rules of a level that waits, broken on purpose', () => {
  const held = () => {
    const made = begun();
    put(made.game, RIGHT);
    return made.game;
  };
  const force = (game: object, key: string, value: unknown) => Object.assign(game, { [key]: value });

  it.each([
    ['solved while the spring is held', 'solved', true, 'solved is true'],
    ['locked while it is held', 'locked', true, 'locked is true'],
    ['gold', 'gold', [on(1, 0, 1)], 'gold on a level that waits'],
  ])('reports %s', (_, key, value, said) => {
    const game = held();
    force(game, key, value);
    expect(checkInvariants(game).join('\n')).toContain(said);
  });

  it('reports a dial that goes while the spring is held', () => {
    const game = held();
    game.motion.held = false;
    expect(checkInvariants(game).join('\n')).toContain('dial 0 goes while the spring waits');
  });

  it.each([
    ['a dial’s axle that goes', 'turning', () => 1],
    ['a dial that reads as if it went', 'reading', () => 'slow'],
  ])('reports %s, by itself, while it is held', (_, key, value) => {
    const game = held();
    force(game.motion, key, value);
    expect(checkInvariants(game)).toEqual(['dial 0 goes while the spring waits']);
  });

  it('reports a shudder while it is held, and not a locked one while it runs', () => {
    const game = held();
    expect(checkInvariants(game)).toEqual([]);
    Object.defineProperty(game.motion, 'shake', { value: 0.1 });
    expect(checkInvariants(game)).toEqual(['the plate shudders while the spring waits']);
  });

  it('goes by everything that turns: the spring, each wheel, and a dial’s hand and frame', () => {
    const game = held();
    game.run();
    play(game, 7);
    const { motion } = game,
      [dial] = motion.dials;
    const all = [motion.spring, motion.angle(2, 0), motion.angle(1, 0), dial.hand, dial.frame];
    expect(all).not.toContain(0);
    expect(turns(game)).toEqual(expect.arrayContaining(all));
  });

  it('tells a frame that turned something from one that did not', () => {
    const game = held();
    const was = turns(game);
    play(game, 1);
    expect(turns(game)).toEqual(was);
    game.run();
    play(game, 1);
    expect(turns(game)).not.toEqual(was);
  });

  it('reports an arrow on a joined wheel', () => {
    const clues = new Clues();
    clues.opened([3], 'pressed', true);
    expect(checkClues(clues, WAITS)).toEqual([]);
    clues.joined[1] = 1;
    expect(checkClues(clues, WAITS).join()).toContain('not the spring’s or the last wheel’s');
    clues.joined[1] = 0;
    expect(checkClues(clues, WAITS)).toEqual([]);
    // nor one that is lit for a last wheel there is not
    clues.each[1] = 1;
    expect(checkClues(clues, WAITS).join()).toContain('not the spring’s or the last wheel’s');
  });
});
