/** The game without its picture: what may be done to the plate, what is told of it, and what is undone. */
import { describe, expect, it } from 'vitest';
import { Game, UNDO_LIMIT } from '../src/game';
import { readLevel } from '../src/level';
import { LEVELS } from '../src/levels';
import { Progress, type Save, type SaveStore } from '../src/progress';
import { DT, newGame, on, play, small } from './helpers';

const level = (id: string) => LEVELS.find((l) => l.id === id)!;
/** Everything of the game that a refusal has to leave alone. */
const whole = (g: Game, store: { json: string | null }, told: string[]) =>
  JSON.stringify([
    g.level.id,
    g.placed,
    g.t,
    g.locked,
    g.solved,
    g.undoDepth,
    g.shown,
    g.motion.spring,
    g.motion.dials,
    g.placed.map((p) => g.motion.angle(p.hole, p.tier)),
    g.progress.save,
    store.json,
    told,
  ]);

describe('where the game starts', () => {
  it('is the first level for a new player, and tells of nothing', () => {
    const { game, store, told } = newGame();
    expect(game.level.id).toBe('first-turn');
    expect(game.placed).toEqual([]);
    expect(told).toEqual([]);
    expect(store.json, 'loading alone does not write').toBe(null);
  });

  it('is the level the save was at, with the plate as it was left', () => {
    const save = { at: 'four-holes', plates: { 'four-holes': [[2, 0, 2]] } };
    const { game } = newGame(JSON.stringify(save));
    expect(game.level.id).toBe('four-holes');
    expect(game.placed).toEqual([on(2, 0, 2)]);
  });

  it('is the first unsolved where the save was at a level that has gone', () => {
    const { game } = newGame(JSON.stringify({ at: 'gone', solved: { 'first-turn': 1, 'turn-back': 2 } }));
    expect(game.level.id).toBe('big-in-the-middle');
  });

  it('is the first where all are solved', () => {
    const solved = Object.fromEntries(LEVELS.map((l) => [l.id, 8]));
    expect(newGame(JSON.stringify({ solved })).game.level.id).toBe('first-turn');
  });
});

describe('opening a level', () => {
  it('tells of it, writes it, and keeps each plate for when it is opened again', () => {
    const { game, store, told } = newGame();
    expect(game.open('turn-back')).toBe(true);
    expect(told).toEqual(['opened turn-back']);
    game.place(on(2, 0, 1));
    game.open('first-turn');
    expect(game.placed).toEqual([]);
    expect(JSON.parse(store.json!)).toMatchObject({ at: 'first-turn', plates: { 'turn-back': [[2, 0, 1]] } });
    game.open('turn-back');
    expect(game.placed).toEqual([on(2, 0, 1)]);
  });

  it('refuses an id that is not there and changes nothing', () => {
    const { game, store, told } = newGame();
    game.place(on(1, 0, 2));
    const was = whole(game, store, told);
    expect(game.open('no-such-level')).toBe(false);
    expect(whole(game, store, told)).toBe(was);
  });

  it('empties the undo list for another level, and not for the one that is open', () => {
    const { game } = newGame();
    game.place(on(1, 0, 2));
    game.open('first-turn');
    expect(game.undoDepth).toBe(1);
    game.open('turn-back');
    expect(game.undoDepth).toBe(0);
    expect(game.undo()).toBe(false);
  });

  it('tells of opened alone for one already solved or locked', () => {
    const save = {
      at: 'first-turn',
      plates: {
        'turn-back': [
          [1, 0, 1],
          [2, 0, 1],
        ],
        locked: [
          [2, 0, 2],
          [1, 0, 3],
        ],
      },
    };
    const { game, told } = newGame(JSON.stringify(save));
    game.open('turn-back');
    expect(game.solved).toBe(true);
    game.open('locked');
    expect(game.locked).toBe(true);
    expect(told).toEqual(['opened turn-back', 'opened locked']);
  });
});

describe('placing and lifting', () => {
  it('places a part, in the order they go on, and says what was spent and what is left', () => {
    const { game, told } = newGame();
    game.open('turn-back');
    expect(game.left(1)).toBe(2);
    expect(game.place(on(2, 0, 1))).toBe(null);
    expect(game.placed).toEqual([on(2, 0, 1)]);
    expect(game.spent).toBe(1);
    expect(game.left(1)).toBe(1);
    expect(game.left(2)).toBe(0);
    expect(told).toContain(`placed ${JSON.stringify(on(2, 0, 1))}`);
    expect(game.lift(2, 0)).toBe(null);
    expect(game.placed).toEqual([]);
    expect(told).toContain(`lifted ${JSON.stringify(on(2, 0, 1))}`);
  });

  it('leaves a budget of what is left of the cap for every size', () => {
    const { game } = newGame();
    game.open('your-own-way');
    expect([1, 2, 3, 4].map((s) => game.left(s as 1))).toEqual([8, 8, 8, 8]);
    game.place(on(1, 0, 3));
    expect([1, 2, 3, 4].map((s) => game.left(s as 1))).toEqual([7, 7, 7, 7]);
  });

  it('refuses, and changes nothing at all, with why', () => {
    const { game, store, told } = newGame();
    game.open('turn-back');
    game.place(on(2, 0, 1));
    game.hint();
    play(game, 30);
    const refuses = (why: string, go: () => string | null) => {
      const was = whole(game, store, []);
      expect(go()).toBe(why);
      expect(whole(game, store, [])).toBe(was);
      expect(told.at(-1)).toBe(`refused ${why}`);
    };
    refuses('taken', () => game.place(on(2, 0, 1)));
    refuses('the spring', () => game.place(on(0, 1, 1)));
    refuses('no hole', () => game.place(on(9, 0, 1)));
    refuses('no hole', () => game.place({ hole: 1, tier: 2 as 0, size: 1 }));
    refuses('none left', () => game.place(on(1, 1, 2)));
    refuses('none left', () => game.place({ hole: 1, tier: 0, size: 5 as 4 }));
    refuses('nothing there', () => game.lift(1, 0));
    refuses('nothing there', () => game.lift(0, 0));
    refuses('nothing there', () => game.move({ hole: 1, tier: 0 }, { hole: 1, tier: 1 }));
    refuses('the spring', () => game.move({ hole: 2, tier: 0 }, { hole: 0, tier: 1 }));
    refuses('no hole', () => game.move({ hole: 2, tier: 0 }, { hole: 2, tier: 3 as 1 }));
  });

  it('has none left at the cap of a budget', () => {
    const l = level('two-hands');
    const { game } = newGame();
    game.open(l.id);
    let n = 0;
    for (let hole = 1; hole < l.holes.length; hole++)
      for (const tier of [0, 1] as const) if (game.place(on(hole, tier, 1)) === null) n++;
    expect(n).toBe(8);
    const free = [1, 2, 3, 4, 5].flatMap((hole) => [on(hole, 0, 1), on(hole, 1, 1)]);
    expect(free.map((p) => game.place(p))).toContain('none left');
    expect(game.left(1)).toBe(0);
  });

  it('moves a wheel, to its own hole’s other tier among others, as one thing to undo', () => {
    const { game, told } = newGame();
    game.open('turn-back');
    game.place(on(2, 0, 1));
    expect(game.move({ hole: 2, tier: 0 }, { hole: 2, tier: 1 })).toBe(null);
    expect(game.placed).toEqual([on(2, 1, 1)]);
    expect(told.filter((t) => t.startsWith('lifted'))).toHaveLength(1);
    expect(game.undoDepth).toBe(2);
    game.undo();
    expect(game.placed).toEqual([on(2, 0, 1)]);
  });

  it('does nothing for a wheel moved to where it is', () => {
    const { game, store, told } = newGame();
    game.place(on(1, 0, 2));
    const was = whole(game, store, told);
    expect(game.move({ hole: 1, tier: 0 }, { hole: 1, tier: 0 })).toBe(null);
    expect(whole(game, store, told)).toBe(was);
  });

  it('writes the save whenever the plate changes', () => {
    const { game, store } = newGame();
    game.place(on(1, 0, 2));
    expect((JSON.parse(store.json!) as Save).plates['first-turn']).toEqual([[1, 0, 2]]);
    game.lift(1, 0);
    expect((JSON.parse(store.json!) as Save).plates['first-turn']).toBeUndefined();
  });

  it('plays on with no storage, and with one that throws', () => {
    const throws: SaveStore = {
      load() {
        throw new Error('no');
      },
      store() {
        throw new Error('no');
      },
    };
    const game = new Game(new Progress(throws));
    expect(game.place(on(1, 0, 2))).toBe(null);
    expect(game.solved).toBe(true);
    expect(new Game(new Progress()).place(on(1, 0, 2))).toBe(null);
  });
});

describe('what a change tells of', () => {
  const changes = (told: string[], from: number) => told.slice(from).filter((t) => /^(placed|lifted)/.test(t));
  const line = (what: string, part: object) => `${what} ${JSON.stringify(part)}`;

  it('is only what went on and what came off, however it was done', () => {
    const { game, told } = newGame();
    game.open('your-own-way');
    game.place(on(2, 0, 1));
    let from = told.length;
    game.place(on(2, 1, 1));
    expect(changes(told, from)).toEqual([line('placed', on(2, 1, 1))]);
    from = told.length;
    // the upper of the two, and not the one under it
    expect(game.lift(2, 1)).toBe(null);
    expect(game.placed).toEqual([on(2, 0, 1)]);
    expect(changes(told, from)).toEqual([line('lifted', on(2, 1, 1))]);
    from = told.length;
    expect(game.move({ hole: 2, tier: 0 }, { hole: 3, tier: 0 })).toBe(null);
    expect(changes(told, from)).toEqual([line('lifted', on(2, 0, 1)), line('placed', on(3, 0, 1))]);
    from = told.length;
    game.undo();
    expect(changes(told, from)).toEqual([line('lifted', on(3, 0, 1)), line('placed', on(2, 0, 1))]);
  });

  it('may go untold: a game with nothing listening does everything', () => {
    const game = new Game(new Progress({ load: () => null, store: () => {} }), {});
    game.open('locked');
    expect(game.lift(1, 0)).toBe('nothing there');
    game.place(on(2, 0, 2));
    game.place(on(1, 0, 3));
    game.undo();
    game.open('first-turn');
    game.place(on(1, 0, 2));
    expect(game.solved).toBe(true);
  });

  it('refuses any size at the cap of a budget', () => {
    const l = readLevel({
      id: 'one',
      name: 'One',
      holes: [
        [0, 0],
        [2, 0],
        [0, 4],
      ],
      dials: [{ hole: 1, want: { n: 1, d: 1 } }],
      middle: [1, 2],
      tray: { kind: 'budget', par: 1, cap: 1 },
    });
    const { game } = newGame(null, { levels: [l], answers: {} });
    expect(game.place(on(1, 0, 1))).toBe(null);
    expect(game.place(on(2, 0, 2))).toBe('none left');
  });
});

describe('the record', () => {
  it('keeps one that is no better than can be, as it is', () => {
    const { game } = newGame(JSON.stringify({ solved: { 'turn-back': 8, 'first-turn': 1 } }));
    expect(game.progress.save.solved).toEqual({ 'turn-back': 8, 'first-turn': 1 });
  });

  it('is made for a plate that is loaded already solved', () => {
    const { game } = newGame(JSON.stringify({ at: 'first-turn', plates: { 'first-turn': [[1, 0, 2]] } }));
    expect(game.progress.save.solved['first-turn']).toBe(1);
  });
});

describe('undo and restart', () => {
  it('brings back exactly the plate there was after each kind of thing', () => {
    const { game } = newGame();
    game.open('your-own-way');
    const seen: string[] = [];
    const does = (go: () => unknown) => {
      seen.push(JSON.stringify(game.placed));
      go();
    };
    does(() => game.place(on(1, 0, 3)));
    does(() => game.place(on(2, 0, 1)));
    does(() => game.move({ hole: 1, tier: 0 }, { hole: 1, tier: 1 }));
    does(() => game.lift(2, 0));
    does(() => game.restart());
    does(() => game.place(on(3, 0, 1)));
    for (const was of seen.reverse()) {
      expect(game.undo()).toBe(true);
      expect(JSON.stringify(game.placed)).toBe(was);
    }
    expect(game.undo()).toBe(false);
  });

  it('restart clears the plate, and says whether it did anything', () => {
    const { game } = newGame();
    expect(game.restart()).toBe(false);
    expect(game.undoDepth).toBe(0);
    game.place(on(1, 0, 2));
    expect(game.restart()).toBe(true);
    expect(game.placed).toEqual([]);
  });

  it('keeps at most 200 steps, the oldest dropped', () => {
    expect(UNDO_LIMIT).toBe(200);
    const { game } = newGame();
    for (let i = 0; i < 150; i++) {
      game.place(on(1, 0, 2));
      game.lift(1, 0);
    }
    expect(game.undoDepth).toBe(UNDO_LIMIT);
    let n = 0;
    while (game.undo()) n++;
    expect(n).toBe(UNDO_LIMIT);
  });
});

describe('what a dial reads', () => {
  const read = (n: number, d: number, size: 1 | 2 | null) => {
    const { game } = newGame(null, { levels: [small(n, d)], answers: {} });
    if (size) game.place(on(1, 0, size === 1 ? 1 : 1));
    return game.reading(0);
  };

  it('is still, right, backwards, slow or fast', () => {
    expect(read(-1, 1, null)).toBe('still');
    expect(read(-1, 1, 1)).toBe('right');
    expect(read(1, 1, 1)).toBe('backwards');
    expect(read(-2, 1, 1)).toBe('slow');
    expect(read(-1, 2, 1)).toBe('fast');
    // a fraction on each side
    expect(read(-3, 2, 1)).toBe('slow');
    expect(read(1, 2, 1)).toBe('backwards');
  });

  it('is locked when the train is', () => {
    const { game } = newGame();
    game.open('locked');
    game.place(on(2, 0, 2));
    game.place(on(1, 0, 3));
    expect(game.reading(0)).toBe('locked');
  });
});

describe('hints', () => {
  it('gives the first step, then the one after, then starts again', () => {
    const { game } = newGame();
    game.open('four-holes');
    const first = game.hint();
    expect(first).toEqual({ do: 'add', part: on(2, 0, 2) });
    expect(game.shown).toEqual(first);
    expect(game.hint()).toEqual({ do: 'add', part: on(2, 1, 1) });
    expect(game.hint()).toEqual({ do: 'add', part: on(1, 1, 3) });
    expect(game.hint()).toEqual(first);
    expect(game.placed, 'asking places nothing').toEqual([]);
  });

  it('forgets how many were asked, and shows nothing, once the plate changes', () => {
    const { game } = newGame();
    game.open('four-holes');
    game.hint();
    game.hint();
    game.place(on(2, 0, 2));
    expect(game.shown).toBe(null);
    expect(game.hint()).toEqual({ do: 'add', part: on(2, 1, 1) });
    game.open('first-turn');
    expect(game.shown).toBe(null);
  });

  it('is null when solved', () => {
    const { game } = newGame();
    game.place(on(1, 0, 2));
    expect(game.hint()).toBe(null);
    expect(game.shown).toBe(null);
  });
});

describe('what is told as it becomes so', () => {
  it('locked and freed, once each', () => {
    const { game, told } = newGame();
    game.open('locked');
    game.place(on(2, 0, 2));
    game.place(on(1, 0, 3));
    game.place(on(3, 1, 2));
    game.lift(1, 0);
    expect(told.filter((t) => t === 'locked')).toHaveLength(1);
    expect(told.filter((t) => t === 'freed')).toHaveLength(1);
  });

  it('solved, with what was spent and whether it is the best yet', () => {
    const { game, told } = newGame();
    game.open('your-own-way');
    const best = [on(1, 0, 3), on(2, 0, 1), on(3, 0, 1)];
    const spare = on(4, 1, 1);
    expect(game.place(spare)).toBe(null);
    for (const p of best) expect(game.place(p)).toBe(null);
    const solves = () => told.filter((t) => t.startsWith('solved'));
    expect(solves()).toEqual(['solved your-own-way 4 true']);
    // a spare lifted leaves it solved: nothing is told, and the record is the fewer
    game.lift(4, 1);
    expect(solves()).toHaveLength(1);
    expect(game.progress.save.solved['your-own-way']).toBe(3);
    // solved again with as many is not the best yet
    game.restart();
    for (const p of best) game.place(p);
    expect(solves().at(-1)).toBe('solved your-own-way 3 false');
    game.restart();
    game.place(spare);
    for (const p of best) game.place(p);
    expect(solves().at(-1)).toBe('solved your-own-way 4 false');
    expect(game.progress.save.solved['your-own-way']).toBe(3);
  });
});

describe('time', () => {
  it('steps the game and its motion', () => {
    const { game } = newGame();
    game.place(on(1, 0, 2));
    play(game, 60);
    expect(game.t).toBeCloseTo(1, 12);
    expect(game.motion.spring).toBeCloseTo(-0.9, 12);
    game.step(DT);
    expect(game.motion.dials[0].hand).toBeGreaterThan(0);
  });

  it('keeps reduced motion across levels', () => {
    const { game } = newGame();
    game.calm = true;
    game.open('turn-back');
    expect(game.calm).toBe(true);
    expect(game.motion.calm).toBe(true);
    game.calm = false;
    expect(game.motion.calm).toBe(false);
  });
});
