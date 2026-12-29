/** The game without its picture: what may be done to the plate, what is told of it, and what is undone. */
import { describe, expect, it } from 'vitest';
import { Game, SAID_FOR, UNDO_LIMIT } from '../src/game';
import { readLevel, type Size } from '../src/level';
import { LEVELS } from '../src/levels';
import { memoryStore, Progress, type Save, type SaveStore } from '../src/progress';
import { wheelsOf } from '../src/train';
import { DT, chain, newGame, on, play, small } from './helpers';
import { contentOf, level, PLATES, PLATE_CONTENT } from './plates';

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
    wheelsOf(g.placed).map((p) => g.motion.angle(p.hole, p.tier)),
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
    expect(game.level.id).toBe('two-on-one');
  });

  it('is one there is where the save was at any of the eight levels that were taken out, and what it says of them is kept', () => {
    // no level may have one of these names again: it would come with a record, and a plate, that are not its own
    const OUT =
      'in-between one-at-rest tug-of-war crossed middle-ground fair-shares the-slow-hand split-the-difference';
    for (const at of OUT.split(' ')) {
      expect(LEVELS.map(({ id }) => id)).not.toContain(at);
      const save = { at, solved: { 'the-gap': 1, [at]: 2 }, plates: { [at]: [[2, 0, 1]] }, muted: false, volume: 1 };
      const store = memoryStore(JSON.stringify(save)),
        game = new Game(new Progress(store));
      expect(game.level.id).toBe('odd-and-even');
      expect(game.placed).toEqual([]);
      game.open('the-gap');
      expect(JSON.parse(store.json!)).toMatchObject({ solved: save.solved, plates: save.plates });
    }
  });

  it('is the first where all are solved', () => {
    const solved = Object.fromEntries(PLATES.map((l) => [l.id, 8]));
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

  it('is of the levels the game ships, unless it is given others', () => {
    const game = new Game(new Progress({ load: () => null, store: () => {} }));
    expect(game.levels).toBe(LEVELS);
    expect(game.level).toBe(LEVELS[0]);
    expect(LEVELS.every((l) => game.answers[l.id]!.length > 0)).toBe(true);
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
    game.place(on(2, 0, 1));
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
    refuses('the dial', () => game.place(on(3, 1, 1)));
    refuses('the dial', () => game.move({ hole: 2, tier: 0 }, { hole: 3, tier: 0 }));
    refuses('nothing there', () => game.lift(3, 0));
    refuses('no hole', () => game.place(on(9, 0, 1)));
    refuses('no hole', () => game.place({ hole: 1, tier: 2 as 0, size: 1 }));
    refuses('none left', () => game.place({ hole: 1, tier: 0, size: 5 as 4 }));
    refuses('nothing there', () => game.lift(1, 0));
    refuses('nothing there', () => game.lift(0, 0));
    refuses('nothing there', () => game.move({ hole: 1, tier: 0 }, { hole: 1, tier: 1 }));
    refuses('the spring', () => game.move({ hole: 2, tier: 0 }, { hole: 0, tier: 1 }));
    refuses('no hole', () => game.move({ hole: 2, tier: 0 }, { hole: 2, tier: 3 as 1 }));
  });

  it('refuses a size the tray never had', () => {
    const { game } = newGame();
    expect(game.place(on(1, 0, 1))).toBe('none left');
    expect(game.placed).toEqual([]);
  });

  it('has none left at the cap of a budget', () => {
    // five holes about the spring and the dial
    const l = small(-1, 1, [[-2, 0], [0, -2], [0, 2], [-2, -2]]); // prettier-ignore
    const { game } = newGame(null, { levels: [l], answers: {} });
    let n = 0;
    for (let hole = 1; hole < l.holes.length; hole++)
      for (const tier of [0, 1] as const) if (game.place(on(hole, tier, 1)) === null) n++;
    expect(n).toBe(8);
    const free = [1, 3, 4, 5, 6].flatMap((hole) => [on(hole, 0, 1), on(hole, 1, 1)]);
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
    const game = new Game(new Progress(throws), {}, PLATE_CONTENT);
    expect(game.place(on(1, 0, 2))).toBe(null);
    expect(game.solved).toBe(true);
    expect(new Game(new Progress(), {}, PLATE_CONTENT).place(on(1, 0, 2))).toBe(null);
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
    const game = new Game(new Progress({ load: () => null, store: () => {} }), {}, PLATE_CONTENT);
    game.open('locked');
    expect(game.lift(1, 0)).toBe('nothing there');
    game.place(on(2, 0, 2));
    game.place(on(1, 0, 3));
    game.undo();
    game.open('first-turn');
    game.place(on(1, 0, 2));
    expect(game.solved).toBe(true);
    game.takeOff(1, 0);
    game.putBack();
    expect(game.placed).toEqual([on(1, 0, 2)]);
  });

  it('refuses any size at the cap of a budget', () => {
    const l = readLevel({
      id: 'one',
      name: 'One',
      holes: [
        [0, 0],
        [2, 0],
        [0, 4],
        [4, 4],
      ],
      dials: [{ hole: 3, want: { n: 1, d: 1 }, tier: 0, size: 1 }],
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
    does(() => game.place(on(4, 0, 1)));
    does(() => game.place(on(2, 0, 1)));
    does(() => game.move({ hole: 4, tier: 0 }, { hole: 4, tier: 1 }));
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

  it('says what share of the dials are right: none, one of two whichever it is, and both', () => {
    // a dial along each way from the spring, and a hole on the way to each
    const dial = (hole: number) => ({ hole, want: { n: 1, d: 1 }, tier: 0, size: 1 });
    const two = readLevel({
      id: 'two',
      name: 'Two',
      holes: [
        [0, 0],
        [2, 0],
        [4, 0],
        [0, 2],
        [0, 4],
      ],
      dials: [dial(2), dial(4)],
      middle: [2, 2],
      tray: { kind: 'budget', par: 4, cap: 8 },
    });
    const { game } = newGame(null, { levels: [two], answers: {} });
    expect(game.right).toBe(0);
    game.place(on(1, 0, 1));
    expect(game.right).toBe(0.5);
    game.place(on(3, 0, 1));
    expect(game.right).toBe(1);
    game.lift(1, 0);
    expect(game.right).toBe(0.5);
    game.lift(3, 0);
    expect(game.right).toBe(0);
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
    game.place(on(2, 1, 2));
    game.lift(1, 0);
    expect(told.filter((t) => t === 'locked')).toHaveLength(1);
    expect(told.filter((t) => t === 'freed')).toHaveLength(1);
  });

  it('solved, with what was spent and whether it is the best yet', () => {
    const { game, told } = newGame();
    game.open('your-own-way');
    const best = [on(2, 0, 1), on(3, 0, 1)];
    const spare = on(4, 1, 1);
    expect(game.place(spare)).toBe(null);
    for (const p of best) expect(game.place(p)).toBe(null);
    const solves = () => told.filter((t) => t.startsWith('solved'));
    expect(solves()).toEqual(['solved your-own-way 3 true']);
    // a spare lifted leaves it solved: nothing is told, and the record is the fewer
    game.lift(4, 1);
    expect(solves()).toHaveLength(1);
    expect(game.progress.save.solved['your-own-way']).toBe(2);
    // solved again with as many is not the best yet
    game.restart();
    for (const p of best) game.place(p);
    expect(solves().at(-1)).toBe('solved your-own-way 2 false');
    game.restart();
    game.place(spare);
    for (const p of best) game.place(p);
    expect(solves().at(-1)).toBe('solved your-own-way 3 false');
    expect(game.progress.save.solved['your-own-way']).toBe(2);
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
    expect(game.motion.dials[0].hand).toBeLessThan(0);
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

/** Everything of a game in hand, to the figures, the angles rounded so that a hair of float is no difference. */
const everything = (g: Game, store: { json: string | null }) => {
  const near = (n: number) => Math.round(n * 1e9) / 1e9;
  return {
    level: g.level.id,
    placed: g.placed.map((p) => ({ ...p })),
    held: g.held,
    left: [1, 2, 3, 4].map((s) => g.left(s as 1)),
    chainLeft: g.left('chain'),
    locked: g.locked,
    solved: g.solved,
    undo: g.undoDepth,
    shown: g.shown,
    spring: near(g.motion.spring),
    shake: near(g.motion.shake),
    angles: wheelsOf(g.placed).map((p) => near(g.motion.angle(p.hole, p.tier))),
    hands: g.motion.dials.map((d) => near(d.hand)),
    readings: g.level.dials.map((_, i) => g.reading(i)),
    save: JSON.stringify(g.progress.save),
    stored: store.json,
  };
};

/** Four holes with its answer on: a 2 and a 1 on the second hole, and the dial's own 3 on the first. */
const stacked = () => {
  const made = newGame();
  made.game.open('four-holes');
  for (const p of [on(2, 0, 2), on(2, 1, 1)]) expect(made.game.place(p)).toBe(null);
  play(made.game, 45);
  made.told.length = 0;
  return made;
};

describe('a wheel in the hand, from the tray', () => {
  it('counts as gone from the tray, and nothing else is touched', () => {
    const { game, store, told } = newGame();
    game.open('four-holes');
    game.hint();
    const was = everything(game, store);
    told.length = 0;
    expect(game.take(2)).toBe(null);
    expect(game.held).toEqual({ size: 2, from: null });
    expect(game.left(2)).toBe(0);
    expect(everything(game, store)).toEqual({ ...was, held: game.held, left: [1, 0, 0, 0] });
    expect(told).toEqual([]);
  });

  it('is refused where there is none', () => {
    const { game, told } = newGame();
    expect(game.take(1)).toBe('none left');
    expect(game.take(5 as 4)).toBe('none left');
    expect(game.held).toBe(null);
    expect(told.at(-1)).toBe('refused none left');
  });

  it('counts against the cap of a budget', () => {
    const { game } = newGame();
    game.open('your-own-way');
    game.take(3);
    expect([1, 2, 3, 4].map((s) => game.left(s as 1))).toEqual([7, 7, 7, 7]);
  });

  it('goes on where it is dropped, as one thing to undo, and is then saved', () => {
    const { game, store, told } = newGame();
    game.take(2);
    expect(game.drop(1)).toBe(null);
    expect(game.held).toBe(null);
    expect(game.placed).toEqual([on(1, 0, 2)]);
    expect(game.undoDepth).toBe(1);
    expect((JSON.parse(store.json!) as Save).plates['first-turn']).toEqual([[1, 0, 2]]);
    expect(told).toEqual([`placed ${JSON.stringify(on(1, 0, 2))}`, 'solved first-turn 1 true']);
    game.undo();
    expect(game.placed).toEqual([]);
  });

  it('goes back where it is dropped on nothing, and nothing has happened', () => {
    const { game, store, told } = newGame();
    game.hint();
    const was = everything(game, store);
    game.take(2);
    expect(game.drop(null)).toBe(null);
    expect(everything(game, store)).toEqual(was);
    expect(told).toEqual([]);
  });

  it('goes back where it does not fit, and says why', () => {
    const { game, store, told } = newGame();
    const was = everything(game, store);
    game.take(2);
    expect(game.drop(0)).toBe('the spring');
    expect(everything(game, store)).toEqual(was);
    expect(told).toEqual(['refused the spring']);
  });

  it('drops nothing where nothing is held', () => {
    const { game, told } = newGame();
    expect(game.drop(1)).toBe('nothing there');
    expect(told).toEqual([]);
  });
});

describe('a wheel in the hand, from the plate', () => {
  it('is off the plate at once, with the save, the undo list and the hint as they were', () => {
    const { game, store, told } = stacked();
    game.restart();
    game.place(on(2, 0, 2));
    game.hint();
    told.length = 0;
    const was = everything(game, store);
    expect(game.takeOff(2, 0)).toBe(null);
    expect(game.held).toEqual({ size: 2, from: { hole: 2, tier: 0 } });
    expect(game.placed).toEqual([]);
    expect(game.left(2)).toBe(0);
    expect(game.motion.reading(0)).toBe('still');
    expect(game.undoDepth).toBe(was.undo);
    expect(game.shown).toEqual(was.shown);
    expect(JSON.stringify(game.progress.save)).toBe(was.save);
    game.persist();
    expect(store.json).toBe(was.stored);
    expect(told).toEqual([`lifted ${JSON.stringify(on(2, 0, 2))}`]);
  });

  it('is refused where there is nothing', () => {
    const { game, told } = newGame();
    expect(game.takeOff(1, 0)).toBe('nothing there');
    expect(game.held).toBe(null);
    expect(told).toEqual(['refused nothing there']);
  });

  it('tells of locked and freed as they become so', () => {
    const { game, told } = newGame();
    game.open('locked');
    game.place(on(2, 0, 2));
    game.place(on(1, 0, 3));
    told.length = 0;
    game.takeOff(1, 0);
    expect(game.locked).toBe(false);
    expect(told).toContain('freed');
    game.putBack();
    expect(game.locked).toBe(true);
    expect(told.at(-1)).toBe('locked');
  });

  it('goes on elsewhere as one step to undo', () => {
    const { game, told } = stacked();
    const before = [...game.placed];
    const depth = game.undoDepth;
    game.takeOff(2, 1);
    expect(game.drop(3)).toBe(null);
    expect(wheelsOf(game.placed).at(-1)!.hole).toBe(3);
    expect(game.undoDepth).toBe(depth + 1);
    expect(told.filter((t) => t.startsWith('placed'))).toHaveLength(1);
    game.undo();
    expect(game.placed).toEqual(before);
  });

  it('is a lift, one step to undo, where it is dropped on nothing or where it does not fit', () => {
    for (const [hole, why] of [
      [null, null],
      [0, 'the spring'],
      [1, 'the dial'],
    ] as const) {
      const { game, store, told } = stacked();
      const before = [...game.placed];
      const depth = game.undoDepth;
      game.takeOff(2, 1);
      expect(game.drop(hole)).toBe(why);
      expect(game.placed).toEqual(wheelsOf(before).filter((p) => !(p.hole === 2 && p.tier === 1)));
      expect(game.undoDepth).toBe(depth + 1);
      expect((JSON.parse(store.json!) as Save).plates['four-holes']).toHaveLength(1);
      expect(told.filter((t) => t.startsWith('placed'))).toEqual([]);
      game.undo();
      expect(game.placed).toEqual(before);
    }
  });

  it('goes back on the tier it had where it is dropped on the hole it came from, and nothing has happened', () => {
    const { game, store, told } = stacked();
    const was = everything(game, store);
    game.takeOff(2, 0);
    expect(game.drop(2)).toBe(null);
    expect(everything(game, store)).toEqual(was);
    expect(told).toEqual([`lifted ${JSON.stringify(on(2, 0, 2))}`, `placed ${JSON.stringify(on(2, 0, 2))}`]);
  });
});

describe('putting it back', () => {
  it('gives back the whole game as it was, field by field, however long it was held', () => {
    for (const [hole, tier] of [
      [2, 0],
      [2, 1],
    ] as const) {
      const a = stacked(),
        b = stacked();
      // which wheels are in the train is the motion's own affair, and it decides which of two gives to the other later
      const inTrain = () => [...(a.game.motion as unknown as { inTrain: boolean[] }).inTrain];
      const stood = inTrain();
      a.game.takeOff(hole, tier);
      play(a.game, 90);
      play(b.game, 90);
      a.game.putBack();
      expect(inTrain()).toEqual(stood);
      play(a.game, 1);
      play(b.game, 1);
      expect(everything(a.game, a.store)).toEqual(everything(b.game, b.store));
    }
  });

  it('gives back a locked train as it stood', () => {
    const { game, store } = newGame();
    game.open('locked');
    game.place(on(2, 0, 2));
    game.place(on(1, 0, 3));
    play(game, 20);
    const was = everything(game, store);
    game.takeOff(2, 0);
    play(game, 60);
    game.putBack();
    expect(everything(game, store)).toEqual(was);
  });

  it('tells nothing of a solving for a plate that was solved before', () => {
    const { game, told } = stacked();
    game.takeOff(2, 1);
    expect(game.solved).toBe(false);
    game.putBack();
    expect(game.solved).toBe(true);
    expect(told.filter((t) => t.startsWith('solved'))).toEqual([]);
  });

  it('has the dials where they would be at once, before a step is taken', () => {
    const a = stacked(),
      b = stacked();
    for (const { game } of [a, b]) {
      game.restart();
      play(game, 30);
      game.place(on(2, 0, 2));
      game.place(on(2, 1, 1));
    }
    a.game.takeOff(2, 0);
    play(a.game, 30);
    play(b.game, 30);
    a.game.putBack();
    expect(a.game.motion.dials.map((d) => d.hand)).toEqual(b.game.motion.dials.map((d) => d.hand));
  });

  it('does nothing with nothing held', () => {
    const { game, store, told } = stacked();
    const was = everything(game, store);
    game.putBack();
    expect(everything(game, store)).toEqual(was);
    expect(told).toEqual([]);
  });

  it('is done first by everything else that changes the plate or the level, and by a hint', () => {
    const others: [string, (g: Game) => unknown][] = [
      ['place', (g) => g.place(on(3, 0, 4))],
      ['lift', (g) => g.lift(2, 0)],
      ['move', (g) => g.move({ hole: 2, tier: 1 }, { hole: 3, tier: 0 })],
      ['undo', (g) => g.undo()],
      ['restart', (g) => g.restart()],
      ['open', (g) => g.open('first-turn')],
      ['open the same', (g) => g.open('four-holes')],
      ['hint', (g) => g.hint()],
      ['take', (g) => g.take(2)],
      ['takeOff', (g) => g.takeOff(3, 0)],
    ];
    for (const [what, go] of others) {
      const a = stacked(),
        b = stacked();
      a.game.takeOff(2, 1);
      go(a.game);
      go(b.game);
      expect(everything(a.game, a.store), what).toEqual(everything(b.game, b.store));
    }
  });

  it('is not needed for a level that is not there', () => {
    const { game } = stacked();
    game.takeOff(2, 1);
    expect(game.open('no-such-level')).toBe(false);
    expect(game.held).not.toBe(null);
  });
});

describe('what a solving in the hand tells', () => {
  it('is told when the wheel is let go, and not before, and never if it is put back', () => {
    const { game, told } = newGame();
    game.open('your-own-way');
    game.place(on(2, 0, 1));
    told.length = 0;
    game.take(1);
    game.drop(3);
    expect(told.filter((t) => t.startsWith('solved'))).toHaveLength(1);
  });

  it('is told of a drop that leaves it solved by taking a wheel away, and then recorded', () => {
    // a 3 above solves it, and one below that meshes with both the 2 and the spring locks it
    const locks = readLevel({ ...level('locked'), id: 'locks', tray: { kind: 'budget', par: 4, cap: 8 } });
    const { game, told } = newGame(null, { levels: [locks], answers: {} });
    for (const p of [on(1, 0, 3), on(2, 0, 2), on(2, 1, 2), on(1, 1, 3)]) expect(game.place(p)).toBe(null);
    expect(game.locked).toBe(true);
    told.length = 0;
    game.takeOff(1, 0);
    expect(game.solved).toBe(true);
    expect(told.filter((t) => t.startsWith('solved'))).toEqual([]);
    expect(game.progress.save.solved.locks).toBeUndefined();
    game.drop(null);
    expect(told.filter((t) => t.startsWith('solved'))).toEqual(['solved locks 3 true']);
    expect(game.progress.save.solved.locks).toBe(3);
  });
});

describe('where a wheel would land', () => {
  it('is the tier where it meshes, the spring among what it meshes with', () => {
    const { game } = newGame();
    expect(game.landing(2, 1)).toBe(0);
  });

  it('is the tier where it meshes with a wheel, over the lower', () => {
    const { game } = newGame();
    game.open('your-own-way');
    game.place(on(3, 1, 1));
    expect(game.landing(1, 4)).toBe(1);
    // a dial's own wheel as much as one that was put on: here it is an upper 3, four away
    game.open('four-holes');
    expect(game.landing(1, 2)).toBe(1);
  });

  it('is the tier where it meshes with the most, and the lower where that is as many', () => {
    const { game } = newGame();
    game.open('your-own-way');
    // below, the dial's 3; above, a 1 on either side
    game.place(on(2, 1, 1));
    expect(game.landing(1, 3), 'one each').toBe(0);
    game.place(on(4, 1, 1));
    expect(game.landing(1, 3), 'one below and two above').toBe(1);
    game.place(on(2, 0, 1));
    expect(game.landing(1, 3), 'two each').toBe(0);
    expect(game.links(on(3, 0, 1))).toMatchObject([on(1, 0, 3), on(2, 0, 1)]);
    expect(game.links(on(3, 1, 1))).toMatchObject([on(2, 1, 1), on(4, 1, 1)]);
    // a wheel in the hand is not on the plate, and the spring is one that is met
    game.takeOff(4, 1);
    expect(game.links(on(3, 1, 1))).toMatchObject([on(2, 1, 1)]);
    game.drop(4);
    expect(game.links(on(2, 0, 1))).toMatchObject([on(0, 0, 1)]);
  });

  it('is the lowest where neither tier meshes, or both do', () => {
    const { game } = newGame();
    game.open('your-own-way');
    expect(game.landing(1, 4)).toBe(0);
    for (const p of [on(2, 0, 1), on(2, 1, 1)]) game.place(p);
    expect(game.landing(1, 3)).toBe(0);
  });

  it('counts a mesh with the spring against one with a wheel on the other tier, and takes the lower', () => {
    const { game } = newGame();
    game.open('two-on-one');
    game.place(on(1, 1, 1));
    expect(game.landing(2, 2)).toBe(0);
  });

  it('gives the reason of the lower tier where the upper is the one taken', () => {
    const { game } = newGame();
    game.open('your-own-way');
    game.place(on(3, 1, 1));
    // below, a 2 there would run into the dial's 3
    expect(game.landing(2, 3)).toBe('hits a wheel');
  });

  it('gives the reason of the tier that is not taken, and taken where both are', () => {
    const { game } = newGame();
    game.open('turn-back');
    expect(game.landing(1, 0)).toBe('the spring');
    expect(game.landing(1, 3)).toBe('the dial');
    expect(game.landing(1, 9)).toBe('no hole');
    game.place(on(2, 0, 1));
    expect(game.landing(4, 2)).not.toBe('taken');
    game.place(on(2, 1, 1));
    expect(game.landing(1, 2)).toBe('taken');
  });
});

describe('the other tier, offered of a wheel let go', () => {
  /** A bare plate with a hole that has room for a 1 on either tier. */
  const bare = () => {
    const made = newGame();
    made.game.open('your-own-way');
    return made;
  };
  const drop = (game: Game, size: Size, hole: number) => {
    expect(game.take(size)).toBe(null);
    expect(game.drop(hole)).toBe(null);
  };

  it('is the wheel as a tap would have it, up from the lower tier and down from the upper', () => {
    const { game } = bare();
    expect(game.offered).toBe(null);
    drop(game, 1, 4);
    expect(game.placed).toEqual([on(4, 0, 1)]);
    expect(game.offered).toEqual(on(4, 1, 1));
    expect(game.move({ hole: 4, tier: 0 }, { hole: 4, tier: 1 })).toBe(null);
    expect(game.offered, 'it has been taken').toBe(null);
    game.place(on(3, 1, 1));
    game.lift(4, 1);
    drop(game, 1, 4);
    expect(game.placed).toContainEqual(on(4, 1, 1));
    expect(game.offered).toEqual(on(4, 0, 1));
  });

  it('is not made where the wheel does not go on the other', () => {
    const { game } = bare();
    game.place(on(4, 0, 1));
    drop(game, 1, 4);
    expect(game.placed).toContainEqual(on(4, 1, 1));
    expect(game.offered).toBe(null);
    // nor of one that did not go on at all
    game.take(1);
    expect(game.drop(4)).toBe('taken');
    expect(game.offered).toBe(null);
  });

  it('is made of one put back in the hole it came from, which may be to have it on the other tier', () => {
    const { game } = bare();
    game.place(on(4, 0, 1));
    expect(game.offered, 'nobody let that go').toBe(null);
    game.takeOff(4, 0);
    expect(game.drop(4)).toBe(null);
    expect(game.offered).toEqual(on(4, 1, 1));
  });

  it('is there for two and a half seconds, and gone with the next thing done', () => {
    const { game } = bare();
    drop(game, 1, 4);
    play(game, SAID_FOR * 60 - 1);
    expect(game.offered).not.toBe(null);
    play(game, 1);
    expect(game.offered).toBe(null);
    const gone: Record<string, () => unknown> = {
      pressed: () => game.hush(),
      undone: () => game.undo(),
      cleared: () => game.restart(),
      'taken up': () => game.takeOff(4, 0),
      'another put on': () => game.place(on(2, 0, 1)),
      'another level': () => game.open('two-hands'),
      hinted: () => game.hint(),
    };
    for (const [what, go] of Object.entries(gone)) {
      game.open('your-own-way');
      game.restart();
      drop(game, 1, 4);
      expect(game.offered, what).not.toBe(null);
      go();
      expect(game.offered, what).toBe(null);
    }
  });

  it('is not made of a chain, nor before the first level that asks for the upper tier', () => {
    const { game } = newGame();
    // the two before it have answers of the lower tier alone
    const tiered = game.levels.map(({ id }) => (game.open(id), game.tiered));
    expect(tiered.slice(0, 3)).toEqual([false, false, true]);
    expect(tiered.slice(3).every(Boolean), 'and every one after').toBe(true);
    game.open('first-turn');
    drop(game, 2, 1);
    expect(game.offered).toBe(null);
    game.open('a-long-reach');
    game.take('chain');
    expect(game.drop(chain(0, 1))).toBe(null);
    expect(game.offered).toBe(null);
  });

  it('is of no level where none asks for the upper tier, and of the first where that does', () => {
    const tiered = (...ids: string[]) => newGame(null, contentOf(ids.map(level))).game.tiered;
    expect(tiered('first-turn', 'turn-back')).toBe(false);
    expect(tiered('turn-back')).toBe(false);
    expect(tiered('two-on-one', 'first-turn')).toBe(true);
    // one answer that does is enough, whatever the others do
    const answers = { 'first-turn': [[on(1, 0, 2)], [on(1, 1, 2)]] };
    expect(newGame(null, { levels: [level('first-turn')], answers }).game.tiered).toBe(true);
  });
});

describe('a step being hinted', () => {
  // locked: with two 2s stacked on hole 2, the hint has the 3 go above on hole 1, and left to itself it goes below
  const hinting = () => {
    const made = newGame();
    made.game.open('locked');
    made.game.place(on(2, 0, 2));
    made.game.place(on(2, 1, 2));
    return made;
  };

  it('takes a wheel of its size into its hole on its tier, where landing would give another', () => {
    const { game } = hinting();
    expect(game.landing(3, 1), 'before it is asked for').toBe(0);
    expect(game.hint()).toEqual({ do: 'add', part: on(1, 1, 3) });
    expect(game.landing(3, 1)).toBe(1);
    game.take(3);
    expect(game.drop(1)).toBe(null);
    expect(game.placed).toContainEqual(on(1, 1, 3));
  });

  it('is over a hole and of a size: another of either lands as it always did', () => {
    const { game } = hinting();
    const sizes = [game.landing(2, 1), game.landing(3, 3)];
    game.hint();
    expect([game.landing(2, 1), game.landing(3, 3)]).toEqual(sizes);
  });

  it('does nothing for a wheel that is to be lifted', () => {
    const { game } = hinting();
    game.shown = { do: 'lift', part: on(1, 1, 3) };
    expect(game.landing(3, 1)).toBe(0);
  });

  it('is not held to where it no longer fits', () => {
    const { game } = newGame();
    game.open('locked');
    // a wheel already where the hint's would go
    expect(game.place(on(1, 1, 2))).toBe(null);
    game.shown = { do: 'add', part: on(1, 1, 3) };
    expect(game.landing(3, 1)).toBe(0);
  });
});

describe('why the last thing did not go on', () => {
  it('is kept for two and a half seconds of the game', () => {
    const { game } = newGame();
    expect(game.said).toBe(null);
    game.place(on(0, 0, 1));
    expect(game.said).toBe('the spring');
    play(game, 149);
    expect(game.said).toBe('the spring');
    play(game, 1);
    expect(game.said).toBe(null);
  });

  it('is not said once something has gone on after it, or come off', () => {
    const { game } = newGame();
    game.open('turn-back');
    game.place(on(0, 0, 1));
    game.place(on(1, 0, 1));
    expect(game.said).toBe(null);
    game.place(on(0, 0, 1));
    expect(game.said).toBe('the spring');
    game.lift(1, 0);
    expect(game.said).toBe(null);
  });

  it('is kept as long for a refusal made late in the game', () => {
    const { game } = newGame();
    play(game, 600);
    game.place(on(0, 0, 1));
    play(game, 149);
    expect(game.said).toBe('the spring');
    play(game, 1);
    expect(game.said).toBe(null);
  });

  it('is told of by refuse, as any refusal is', () => {
    const { game, told } = newGame();
    expect(game.refuse('taken')).toBe('taken');
    expect(game.said).toBe('taken');
    expect(told).toEqual(['refused taken']);
  });

  it.each([
    ['hush', (g: Game) => g.hush()],
    ['undo', (g: Game) => g.undo()],
    ['restart', (g: Game) => g.restart()],
    ['hint', (g: Game) => g.hint()],
    ['open', (g: Game) => g.open('turn-back')],
  ])('is forgotten at the next press: %s', (_, press) => {
    const { game } = newGame();
    game.place(on(0, 0, 1));
    press(game);
    expect(game.said).toBe(null);
  });
});

describe('going on to the next level', () => {
  it('is offered 1.2 seconds after a level is solved, and gone as soon as it is not', () => {
    const { game } = newGame();
    expect(game.onward).toBe(false);
    play(game, 200);
    game.place(on(1, 0, 2));
    play(game, 71);
    expect(game.onward).toBe(false);
    play(game, 1);
    expect(game.onward).toBe(true);
    game.takeOff(1, 0);
    expect(game.onward).toBe(false);
    game.putBack();
    expect(game.onward, 'it was solved all along').toBe(true);
    game.lift(1, 0);
    expect(game.onward).toBe(false);
  });

  it('says how long it has stood solved, from the start or from always, and not at all where it is not', () => {
    const { game } = newGame();
    expect(game.solvedFor).toBe(-1);
    game.place(on(1, 0, 2));
    expect(game.solvedFor).toBe(0);
    play(game, 30);
    expect(game.solvedFor).toBeCloseTo(0.5, 9);
    game.open('turn-back');
    expect(game.solvedFor).toBe(-1);
    game.open('first-turn');
    expect(game.solvedFor, 'solved before it was opened').toBe(Infinity);
  });

  it('starts counting again when it is solved again', () => {
    const { game } = newGame();
    game.place(on(1, 0, 2));
    play(game, 100);
    game.undo();
    game.place(on(1, 0, 2));
    expect(game.onward).toBe(false);
  });

  it('is offered at once on a level opened already solved, and on one come back to', () => {
    const save = { at: 'first-turn', plates: { 'first-turn': [[1, 0, 2]] } };
    const { game } = newGame(JSON.stringify(save));
    expect(game.onward).toBe(true);
    game.open('turn-back');
    expect(game.onward).toBe(false);
    game.open('first-turn');
    expect(game.onward).toBe(true);
  });

  it('stays offered while a solved plate is changed and solved still', () => {
    const { game } = newGame();
    game.open('your-own-way');
    for (const part of game.answers['your-own-way']![0]) game.place(part);
    play(game, 80);
    // one wheel to spare, wherever one will go and leave it solved
    const spare = [1, 2, 3, 4].flatMap((hole) => [on(hole, 0, 1), on(hole, 1, 1)]);
    expect(spare.some((p) => game.place(p) === null)).toBe(true);
    expect(game.solved).toBe(true);
    expect(game.onward).toBe(true);
  });

  it('is offered at once on coming back to a level only just solved', () => {
    const { game } = newGame();
    game.place(on(1, 0, 2));
    game.open('turn-back');
    game.open('first-turn');
    expect(game.onward).toBe(true);
  });

  it('opens the level after, and says where there is none', () => {
    const { game } = newGame();
    expect(game.next()).toBe(true);
    expect(game.level.id).toBe('turn-back');
    const last = PLATES.at(-1)!.id;
    game.open(last);
    expect(game.next()).toBe(false);
    expect(game.level.id).toBe(last);
  });
});

describe('the marks in the list', () => {
  it('give each level, whether it is solved, and on a budget whether under par', () => {
    const solved = { 'first-turn': 1, 'your-own-way': 3, 'two-hands': 4 };
    const { game } = newGame(JSON.stringify({ solved }));
    const marks = game.marks();
    expect(marks.map((m) => m.id)).toEqual(PLATES.map((l) => l.id));
    expect(marks[0]).toEqual({ id: 'first-turn', name: 'first-turn', solved: true, under: null });
    expect(marks[1]).toEqual({ id: 'turn-back', name: 'turn-back', solved: false, under: null });
    expect(marks[5]).toMatchObject({ solved: true, under: true });
    expect(marks[6]).toMatchObject({ solved: true, under: false });
    expect(newGame().game.marks()[5]).toMatchObject({ solved: false, under: false });
  });
});

/** Upstairs with its answer on: the chain joins the dial's own wheel, in hole 1, and the upper one of hole 3. */
const UPSTAIRS = [on(3, 0, 2), on(3, 1, 1), chain(1, 3, 1)];
const upstairs = () => {
  const made = newGame();
  made.game.open('upstairs');
  for (const p of UPSTAIRS) expect(made.game.place(p)).toBe(null);
  return made;
};

describe('a chain', () => {
  it('goes round two wheels, solves a level that wheels alone do not, and is not counted in what is spent', () => {
    const { game, told } = newGame();
    game.open('a-long-reach');
    expect(game.left('chain')).toBe(1);
    expect(game.solved).toBe(false);
    // the two are the spring's and the dial's own
    expect(game.place(chain(0, 1))).toBe(null);
    expect(game.placed).toEqual([chain(0, 1)]);
    expect([game.solved, game.spent, game.left('chain')]).toEqual([true, 0, 0]);
    expect(told).toContain(`placed ${JSON.stringify(chain(0, 1))}`);
    expect(told).toContain('solved a-long-reach 0 true');
    expect(game.progress.save.solved['a-long-reach']).toBe(0);
  });

  it('is refused, and changes nothing at all, with why', () => {
    const { game, store, told } = newGame();
    game.open('two-ways-at-once');
    const refused = (piece: Parameters<typeof game.place>[0], why: string) => {
      const was = whole(game, store, told);
      expect(game.place(piece)).toBe(why);
      expect(told.pop()).toBe(`refused ${why}`);
      expect(whole(game, store, told)).toBe(was);
    };
    refused(chain(1, 3, 1), 'no wheels');
    refused(chain(3, 1, 1), 'no hole');
    for (const p of [on(3, 1, 2), on(3, 0, 2)]) game.place(p);
    refused(chain(0, 3), 'in the teeth');
    game.place(chain(1, 3, 1));
    refused(chain(1, 3, 1), 'none left');
    game.lift(3, 0);
    // the dial's wheel has the chain on it, and is three away
    refused(on(4, 1, 2), 'in the teeth');
  });

  it('is none left on a level that has none, whatever wheels there are for it', () => {
    const { game } = newGame();
    game.open('your-own-way');
    for (const h of [2, 3, 4]) game.place(on(h, 1, 1));
    expect(game.left('chain')).toBe(0);
    expect(game.lanes()).toEqual([]);
    expect(game.place(chain(2, 3, 1))).toBe('none left');
    expect(game.take('chain')).toBe('none left');
  });

  it('comes off with a wheel it is on, however that goes, and one undo puts both back', () => {
    for (const go of [
      (g: Game) => g.lift(3, 1),
      (g: Game) => g.move({ hole: 3, tier: 1 }, { hole: 2, tier: 1 }),
      (g: Game) => g.takeOff(3, 1) ?? g.drop(null),
      (g: Game) => g.takeOff(3, 1) ?? g.drop(2),
    ]) {
      const { game } = upstairs();
      const depth = game.undoDepth;
      expect(go(game), String(go)).toBe(null);
      expect(wheelsOf(game.placed), String(go)).toEqual(game.placed);
      expect(game.left('chain')).toBe(1);
      expect(game.undoDepth).toBe(depth + 1);
      game.undo();
      expect(game.placed, String(go)).toEqual(UPSTAIRS);
    }
  });

  it('stays on when a wheel it is not on is lifted', () => {
    const { game } = upstairs();
    game.lift(3, 0);
    expect(game.placed).toEqual([on(3, 1, 1), chain(1, 3, 1)]);
  });

  it('is taken off alone, and put round another two or on the other tier, each as one thing to undo', () => {
    const { game, told } = upstairs();
    const before = game.undoDepth;
    expect(game.unchain()).toBe(null);
    expect(game.placed).toEqual(UPSTAIRS.slice(0, 2));
    expect(told).toContain(`lifted ${JSON.stringify(chain(1, 3, 1))}`);
    expect(game.unchain()).toBe('nothing there');
    expect(game.moveChain(chain(0, 1))).toBe('nothing there');
    game.undo();
    // a move that will not go leaves it where it is, and one to where it is does nothing
    expect(game.moveChain(chain(0, 1))).toBe('no wheels');
    expect(game.moveChain(chain(0, 3))).toBe('in the teeth');
    expect(game.moveChain(chain(1, 3, 1))).toBe(null);
    expect([game.placed, game.undoDepth]).toEqual([UPSTAIRS, before]);

    // and it stays where only the wheel over the one it is on is lifted
    game.open('two-ways-at-once');
    for (const p of [on(4, 0, 2), on(4, 1, 2), chain(2, 4)]) expect(game.place(p)).toBe(null);
    const depth = game.undoDepth;
    expect(game.lift(4, 1)).toBe(null);
    expect(chainsIn(game)).toEqual([chain(2, 4)]);
    expect(game.undoDepth).toBe(depth + 1);
  });

  it('says of every two wheels on a tier whether it would go round them, the lower of two alike first', () => {
    const { game } = newGame();
    game.open('two-ways-at-once');
    // the spring's and a dial's, on the lower tier, and the other dial's by itself on the upper
    expect(game.pairs()).toEqual([chain(0, 2)]);
    for (const p of [on(3, 1, 2), on(3, 0, 2)]) expect(game.place(p)).toBe(null);
    expect(game.pairs()).toEqual([chain(0, 2), chain(0, 3), chain(1, 3, 1), chain(2, 3)]);
    expect(game.lanes()).toEqual(game.pairs().filter((c) => game.whyNot(c) === null));
    expect(game.lanes()).toContainEqual(chain(1, 3, 1));
    game.place(chain(1, 3, 1));
    expect(game.lanes()).toEqual([]);

    // in the order of the holes, however they were put on
    game.open('your-own-way');
    for (const p of [on(4, 1, 1), on(2, 1, 1), on(4, 0, 1), on(2, 0, 1)]) expect(game.place(p)).toBe(null);
    expect(game.pairs()).toEqual([
      chain(0, 1),
      chain(0, 2),
      chain(0, 4),
      chain(1, 2),
      chain(1, 4),
      chain(2, 4),
      chain(2, 4, 1),
    ]);
  });

  it('counts what an answer spends by its wheels', () => {
    const { game } = newGame();
    expect(['four-holes', 'a-long-reach', 'upstairs', 'gone'].map((id) => game.fewest(id))).toEqual([
      2,
      0,
      2,
      undefined,
    ]);
  });
});

const chainsIn = (g: Game) => g.placed.filter((p) => 'from' in p);

describe('the chain in the hand', () => {
  it('counts as gone from the tray, and no wheel does, on a budget either', () => {
    const { game } = upstairs();
    game.unchain();
    expect(game.take('chain')).toBe(null);
    expect(game.held).toEqual({ size: 'chain', from: null });
    expect(game.left('chain')).toBe(0);
    expect(game.left(2)).toBe(0);
    const level = readLevel({
      id: 'free',
      name: 'Free',
      holes: [
        [0, 0],
        [0, 5],
      ],
      dials: [{ hole: 1, want: { n: 1, d: 1 }, tier: 0, size: 1 }],
      middle: [0, 2],
      tray: { kind: 'budget', par: 2, cap: 3 },
      chains: 1,
    });
    const free = newGame(null, { levels: [level], answers: {} }).game;
    free.take('chain');
    expect([free.left('chain'), free.left(1)]).toEqual([0, 3]);
    free.putBack();
    free.take(1);
    expect([free.left('chain'), free.left(1)]).toEqual([1, 2]);
  });

  it('goes round two wheels where it is dropped, as one thing to undo, and is then saved', () => {
    const { game, store } = upstairs();
    game.unchain();
    const depth = game.undoDepth;
    game.take('chain');
    expect(game.drop(chain(1, 3, 1))).toBe(null);
    expect(game.placed).toEqual(UPSTAIRS);
    expect([game.held, game.undoDepth]).toEqual([null, depth + 1]);
    expect((JSON.parse(store.json!) as Save).plates.upstairs.at(-1)).toEqual(['chain', 1, 1, 3]);
  });

  it('goes back to the tray from a hole, from two wheels that will not have it, and from nothing', () => {
    const { game } = upstairs();
    game.unchain();
    const depth = game.undoDepth;
    for (const [over, why] of [
      [1, 'no wheels'],
      [chain(0, 3), 'in the teeth'],
      [null, null],
    ] as const) {
      game.take('chain');
      expect(game.drop(over)).toBe(why);
      expect([game.held, game.placed, game.undoDepth]).toEqual([null, UPSTAIRS.slice(0, 2), depth]);
    }
    // and a wheel does not go round two others
    game.lift(3, 1);
    game.take(1);
    expect(game.drop(chain(1, 3, 1))).toBe('no hole');
    expect(wheelsOf(game.placed)).toEqual([on(3, 0, 2)]);
  });

  it('is off the plate at once, with the save as it was, and put back is as though it had never been taken', () => {
    for (const back of [(g: Game) => g.putBack(), (g: Game) => g.drop(chain(1, 3, 1))]) {
      const { game, store, told } = upstairs();
      play(game, 40);
      const was = everything(game, store);
      expect(game.takeChain()).toBe(null);
      expect(game.held).toEqual({ size: 'chain', from: chain(1, 3, 1) });
      expect([game.placed, game.solved, store.json]).toEqual([UPSTAIRS.slice(0, 2), false, was.stored]);
      expect(told.at(-1)).toBe(`lifted ${JSON.stringify(chain(1, 3, 1))}`);
      game.step(DT);
      back(game);
      expect(told.at(-1)).toBe(`placed ${JSON.stringify(chain(1, 3, 1))}`);
      const now = everything(game, store);
      expect(now.placed).toEqual(was.placed);
      expect([now.solved, now.undo, now.stored, now.chainLeft]).toEqual([true, was.undo, was.stored, 0]);
    }
  });

  it('is a lift where it is let go of over nothing, and refused where there is none to take', () => {
    const { game } = upstairs();
    const depth = game.undoDepth;
    game.takeChain();
    expect(game.drop(null)).toBe(null);
    expect([game.placed, game.undoDepth]).toEqual([UPSTAIRS.slice(0, 2), depth + 1]);
    expect(game.takeChain()).toBe('nothing there');
    expect(game.held).toBe(null);
  });

  it('goes back on with the wheel it came off with, when that is put back', () => {
    const { game, store } = upstairs();
    const was = everything(game, store);
    game.takeOff(3, 1);
    expect([game.held, game.left('chain')]).toEqual([{ size: 1, from: { hole: 3, tier: 1 } }, 1]);
    expect(game.drop(3)).toBe(null);
    expect(everything(game, store)).toEqual(was);
  });
});

describe('the chain, with something already in the hand', () => {
  const full = () => {
    const made = newGame();
    made.game.open('upstairs');
    for (const p of UPSTAIRS) expect(made.game.place(p)).toBe(null);
    return made.game;
  };

  it('is taken up once a wheel in the hand has gone back', () => {
    const game = full();
    game.takeOff(3, 0);
    expect(game.takeChain()).toBe(null);
    expect(game.held).toEqual({ size: 'chain', from: chain(1, 3, 1) });
    expect(game.placed).toEqual(UPSTAIRS.slice(0, 2));
  });

  it('is taken off, or moved, from where it was though it is the chain that is in the hand', () => {
    const off = full();
    off.takeChain();
    expect(off.unchain()).toBe(null);
    expect([off.held, off.placed]).toEqual([null, UPSTAIRS.slice(0, 2)]);
    const moved = full();
    moved.takeChain();
    expect(moved.moveChain(chain(1, 3, 1))).toBe(null);
    expect([moved.held, moved.placed]).toEqual([null, UPSTAIRS]);
  });
});

describe('a chain in the save', () => {
  const plate = (pieces: unknown[]) => newGame(JSON.stringify({ at: 'upstairs', plates: { upstairs: pieces } })).game;

  it('comes back round its wheels', () => {
    const { store } = upstairs();
    const { game } = newGame(store.json);
    expect([game.placed, game.solved]).toEqual([UPSTAIRS, true]);
  });

  it('is left out where its wheels are not there or it does not go, and the wheels are kept', () => {
    const link = ['chain', 1, 1, 3];
    const under = [3, 0, 2],
      over = [3, 1, 1];
    expect(plate([under, link]).placed).toEqual([on(3, 0, 2)]);
    expect(plate([link, over]).placed).toEqual([on(3, 1, 1)]);
    expect(plate([over, ['chain', 1, 3, 1]]).placed).toEqual([on(3, 1, 1)]);
    expect(plate([over, link, link]).placed).toEqual([on(3, 1, 1), chain(1, 3, 1)]);
  });

  it('is round the wheel a dial has of its own where one that was put on it, by an older game, is left out', () => {
    const game = plate([
      [1, 1, 2],
      [3, 1, 1],
      ['chain', 1, 1, 3],
    ]);
    expect(game.placed).toEqual([on(3, 1, 1), chain(1, 3, 1)]);
    expect(game.spent).toBe(1);
  });
});

describe('a hint with a chain', () => {
  it('shows the chain last, and takes a wheel to its own hole as it always did', () => {
    const { game } = newGame();
    game.open('upstairs');
    const asked = [game.hint(), game.hint(), game.hint()];
    expect(asked).toEqual([on(3, 0, 2), on(3, 1, 1), chain(1, 3, 1)].map((part) => ({ do: 'add', part })));
    // the hint is for the chain, and a wheel is still a wheel
    expect(game.landing(1, 3)).toBe(0);
    game.place(on(3, 0, 2));
    game.place(on(3, 1, 1));
    expect(game.hint()).toEqual({ do: 'add', part: chain(1, 3, 1) });
  });
});
