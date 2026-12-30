/** What Hint says first: which of what is on the plate is right, and that nothing is said of it until it is asked. */
import { describe, expect, it } from 'vitest';
import file from '../src/answers.json';
import type { Answers } from '../src/game';
import { holding, learnt } from '../src/gold';
import { SAID_FOR, type Game } from '../src/game';
import { LEVELS } from '../src/levels';
import { seeded } from '../src/random';
import { isChain, same, wheelsOf, type Piece } from '../src/train';
import { chain, LONG, newGame, on, play } from './helpers';
import { contentOf, PLATE_CONTENT, PLATES } from './plates';

/** The one answer to this plate: a stack in hole 3, and a 1 to each side of it. */
const NOTHING = [on(2, 0, 1), on(3, 0, 2), on(3, 1, 2), on(4, 0, 1)];
/** Its answer: a 2 with a 1 over it, and the chain from that to the dial's own wheel. */
const UPSTAIRS = [on(3, 0, 2), on(3, 1, 1), chain(1, 3, 1)];

/** A game on one of the plates, with these put on in turn. */
function with_(id: string, ...pieces: Piece[]) {
  const made = newGame();
  made.game.open(id);
  made.told.length = 0;
  for (const p of pieces) expect(made.game.place(p), JSON.stringify(p)).toBe(null);
  return made;
}
/** What is gold, with nothing to say of the order it is in. */
const gold = (game: Game) => game.gold.map((p) => JSON.stringify(p)).sort();
const as = (...pieces: Piece[]) => pieces.map((p) => JSON.stringify(p)).sort();

describe('what is learnt of a plate', () => {
  const a = [on(1, 0, 1), on(2, 0, 1)],
    b = [on(1, 0, 1), on(3, 0, 2), on(4, 0, 1)];

  it('is what is on and in the answer, of the one answer that has the most of it', () => {
    expect(learnt([on(2, 0, 1), on(4, 1, 1)], [], [a, b])).toEqual([on(2, 0, 1)]);
    expect(learnt([on(3, 0, 2), on(4, 0, 1), on(2, 0, 1)], [], [a, b])).toEqual([on(3, 0, 2), on(4, 0, 1)]);
    expect(learnt([on(4, 1, 1)], [], [a, b])).toEqual([]);
  });

  it('keeps to an answer that has all that is gold already, though another now has more on', () => {
    const now = [on(2, 0, 1), on(3, 0, 2), on(4, 0, 1)];
    expect(learnt(now, [on(2, 0, 1)], [a, b])).toEqual([on(2, 0, 1)]);
  });

  it('is free of one that has been taken off, and forgets it where the answer has not got it', () => {
    const now = [on(3, 0, 2), on(4, 0, 1)];
    expect(learnt(now, [on(2, 0, 1)], [a, b])).toEqual(now);
    // and remembers it where the answer has
    expect(learnt(now, [on(1, 0, 1)], [a, b])).toEqual(b);
  });

  it('is nothing on a level with no answers to go by', () => {
    expect(learnt([on(1, 0, 1)], [], [])).toEqual([]);
  });

  it('is asked of the answers that hold everything known, and of all of them with nothing known', () => {
    expect(holding([a, b], [])).toEqual([a, b]);
    expect(holding([a, b], [on(3, 0, 2)])).toEqual([b]);
    expect(holding([a, b], [on(2, 0, 1), on(3, 0, 2)])).toEqual([]);
  });
});

/** The three of these that are gone wrong with: two that are right, and a 3 where nothing goes. */
const WRONG = [on(2, 0, 1), on(4, 0, 1), on(4, 1, 3)];
const RIGHT = as(on(2, 0, 1), on(4, 0, 1));

describe('the gold in a game', () => {
  it('is nowhere until it is asked for, however wrong the plate goes and however long it is left', () => {
    for (const [id, ...pieces] of [
      ['nothing-obvious', ...WRONG],
      ['first-turn', on(1, 1, 2)],
      ['locked', on(1, 0, 3), on(2, 0, 2)],
    ] as [string, ...Piece[]][]) {
      const { game, told } = with_(id, ...pieces);
      play(game, 600);
      expect([game.gold, game.told], id).toEqual([[], null]);
      expect(told.filter((e) => e.startsWith('gilded'))).toEqual([]);
    }
  });

  it('is on what is right and not on what is wrong, once it is asked for, and no step is shown with it', () => {
    const { game, told } = with_('nothing-obvious', ...WRONG);
    expect(game.ask()).toBe(true);
    expect(gold(game)).toEqual(RIGHT);
    expect([told.at(-1), game.shown, game.told]).toEqual(['gilded 2', null, 'some']);
  });

  it('may be asked for of a plate that is half built, and be all of it', () => {
    const { game } = with_('nothing-obvious', on(2, 0, 1), on(4, 0, 1));
    expect(game.ask()).toBe(true);
    expect(gold(game)).toEqual(RIGHT);
  });

  it('is on nothing where nothing is right, which is said all the same', () => {
    const { game, told } = with_('first-turn', on(1, 1, 2));
    expect(game.ask()).toBe(true);
    expect([game.gold, told.at(-1), game.told]).toEqual([[], 'gilded 0', 'none']);
  });

  it('is followed by the next step when it is asked again, and by the one after that', () => {
    const { game, told } = with_('nothing-obvious', ...WRONG);
    game.ask();
    told.length = 0;
    expect(game.ask()).toBe(false);
    expect(game.shown).toEqual({ do: 'add', part: on(3, 0, 2) });
    expect(gold(game), 'and what is gold is so still').toEqual(RIGHT);
    expect(game.ask()).toBe(false);
    expect(game.shown).toEqual({ do: 'lift', part: on(4, 1, 3) });
    expect(told).toEqual([]);
  });

  it('is not told of on a bare plate, which has the first step at once, nor on one that is solved', () => {
    const { game } = with_('nothing-obvious');
    expect(game.ask()).toBe(false);
    expect(game.shown?.do).toBe('add');
    for (const p of NOTHING) game.place(p);
    expect(game.solved).toBe(true);
    expect(game.ask()).toBe(false);
    expect([game.shown, game.gold, game.told]).toEqual([null, [], null]);
  });

  it('is asked about again once something is on that nothing has been said of, and not for one taken off', () => {
    const { game } = with_('nothing-obvious', ...WRONG);
    game.ask();
    game.lift(4, 1);
    expect(game.ask()).toBe(false);
    expect(game.place(on(4, 1, 2))).toBe(null);
    expect(gold(game), 'the new one is not said to be wrong or right').toEqual(RIGHT);
    expect(game.untold).toEqual([on(4, 1, 2)]);
    expect(game.ask()).toBe(true);
    expect([gold(game), game.untold]).toEqual([RIGHT, []]);
    expect(game.ask()).toBe(false);
  });

  it('is on what a hint had put on, so that one who plays by them is shown a step for each press', () => {
    for (const by of ['tap', 'hand'] as const) {
      const { game, told } = with_('upstairs');
      for (let n = 1; n <= 3; n++) {
        expect(game.ask(), `press ${n}`).toBe(false);
        const { part } = game.shown!;
        if (by === 'tap') expect(game.place(part)).toBe(null);
        else {
          expect(game.take(isChain(part) ? 'chain' : part.size)).toBe(null);
          expect(game.drop(isChain(part) ? part : part.hole)).toBe(null);
        }
        expect(game.gold).toHaveLength(game.solved ? 0 : n);
      }
      expect(game.solved).toBe(true);
      expect(told.filter((e) => e.startsWith('gilded'))).toEqual([]);
    }
  });

  it('is not on what was put anywhere but where the hint showed, nor on what is put there with no hint shown', () => {
    const { game } = with_('nothing-obvious');
    game.ask();
    const { part } = game.shown!;
    expect(part).toEqual(on(2, 0, 1));
    game.place(on(2, 1, 1));
    expect(game.gold).toEqual([]);
    game.lift(2, 1);
    game.place(on(2, 0, 1));
    expect(game.gold).toEqual([]);
    expect(game.untold).toEqual([on(2, 0, 1)]);
  });

  it('takes the place of a step that was being shown, and the next is the first again', () => {
    const { game } = with_('nothing-obvious', ...WRONG);
    game.hint();
    const first = game.shown;
    game.hint();
    expect(game.ask()).toBe(true);
    expect(game.shown).toBe(null);
    game.ask();
    expect(game.shown).toEqual(first);
  });

  it('is asked about afresh where another level has been open since, wrong as it was', () => {
    const { game } = with_('first-turn', on(1, 1, 2));
    game.ask();
    game.open('nothing-obvious');
    game.open('first-turn');
    expect(game.ask()).toBe(true);
    expect(game.told).toBe('none');
  });

  it('has what is in the hand put back first', () => {
    const { game } = with_('nothing-obvious', ...WRONG);
    game.takeOff(2, 0);
    expect(game.ask()).toBe(true);
    expect([game.held, gold(game)]).toEqual([null, RIGHT]);
  });

  it('is on a chain as on a wheel, and goes with it when its wheel is lifted', () => {
    const { game } = with_('upstairs', on(2, 0, 2), on(3, 1, 1), chain(1, 3, 1));
    game.ask();
    expect(gold(game)).toEqual(as(on(3, 1, 1), chain(1, 3, 1)));
    game.lift(3, 1);
    expect(game.gold).toEqual([]);
    game.place(on(3, 1, 1));
    expect(gold(game)).toEqual(as(on(3, 1, 1)));
    game.place(chain(1, 3, 1));
    expect(gold(game)).toEqual(as(on(3, 1, 1), chain(1, 3, 1)));
  });

  it('stays on when what was wrong is lifted, and comes back with a piece put back where it was', () => {
    const { game, told } = with_('nothing-obvious', ...WRONG);
    game.ask();
    game.lift(4, 1);
    expect(gold(game)).toEqual(RIGHT);
    game.lift(2, 0);
    expect(gold(game)).toEqual(as(on(4, 0, 1)));
    told.length = 0;
    game.place(on(2, 0, 1));
    expect(gold(game)).toEqual(RIGHT);
    expect(told, 'and nothing more is told').toEqual(['placed {"hole":2,"tier":0,"size":1}']);
  });

  it('is not on a piece moved to where it is wrong, nor on another size where one was right', () => {
    const { game } = with_('nothing-obvious', ...WRONG);
    game.ask();
    game.lift(4, 1);
    game.move({ hole: 2, tier: 0 }, { hole: 2, tier: 1 });
    expect(gold(game)).toEqual(as(on(4, 0, 1)));
    game.lift(4, 0);
    game.place(on(4, 0, 2));
    expect(game.gold).toEqual([]);
  });

  it('is told of with what comes off, by hand, by a move, or by a clear', () => {
    const { game, told } = with_('nothing-obvious', ...WRONG);
    game.ask();
    const off = () => told.splice(0).filter((e) => e.startsWith('lifted'));
    off();
    game.lift(4, 1);
    expect(off()).toEqual(['lifted {"hole":4,"tier":1,"size":3}']);
    game.takeOff(2, 0);
    game.drop(null);
    expect(off()).toEqual(['lifted {"hole":2,"tier":0,"size":1} gold']);
    game.move({ hole: 4, tier: 0 }, { hole: 4, tier: 1 });
    expect(off()).toEqual(['lifted {"hole":4,"tier":0,"size":1} gold']);
    game.move({ hole: 4, tier: 1 }, { hole: 4, tier: 0 });
    expect(off()).toEqual(['lifted {"hole":4,"tier":1,"size":1}']);
    game.restart();
    expect(off()).toEqual(['lifted {"hole":4,"tier":0,"size":1} gold']);
  });

  it('is not told of with a chain that only went with its wheel, and is with one taken off by itself', () => {
    const { game, told } = with_('upstairs', on(2, 0, 2), on(3, 1, 1), chain(1, 3, 1));
    game.ask();
    const off = () => told.splice(0).filter((e) => e.startsWith('lifted'));
    off();
    game.unchain();
    expect(off()).toEqual(['lifted {"tier":1,"from":1,"to":3} gold']);
    game.place(chain(1, 3, 1));
    off();
    game.lift(3, 1);
    expect(off().sort()).toEqual(['lifted {"hole":3,"tier":1,"size":1} gold', 'lifted {"tier":1,"from":1,"to":3}']);
  });

  it('is off a piece in the hand, and on it again where it is put back', () => {
    const { game } = with_('nothing-obvious', ...WRONG);
    game.ask();
    game.takeOff(2, 0);
    expect(gold(game)).toEqual(as(on(4, 0, 1)));
    game.putBack();
    expect(gold(game)).toEqual(RIGHT);
    game.takeOff(2, 0);
    game.drop(null);
    expect(gold(game)).toEqual(as(on(4, 0, 1)));
  });

  it('goes with an undo and a clear as the pieces do, and nothing more is said of it', () => {
    const { game, told } = with_('nothing-obvious', ...WRONG);
    game.ask();
    game.restart();
    expect(game.gold).toEqual([]);
    told.length = 0;
    game.undo();
    expect(gold(game)).toEqual(RIGHT);
    game.undo();
    expect(gold(game)).toEqual(RIGHT);
    expect(told.some((e) => e.startsWith('gilded'))).toBe(false);
  });

  it('is on nothing of a plate that is solved, and on what it was on when that is undone', () => {
    const { game } = with_('nothing-obvious', ...WRONG);
    game.ask();
    game.lift(4, 1);
    game.place(on(3, 0, 2));
    game.place(on(3, 1, 2));
    expect(game.solved).toBe(true);
    expect(game.gold).toEqual([]);
    game.lift(3, 1);
    expect(gold(game)).toEqual(RIGHT);
  });

  it('is forgotten when another level is opened, and is not there on a plate that was left with some', () => {
    const { game, told } = with_('nothing-obvious', ...WRONG);
    game.ask();
    game.open('first-turn');
    expect(game.gold).toEqual([]);
    told.length = 0;
    game.open('nothing-obvious');
    expect([game.gold, game.told, told]).toEqual([[], null, ['opened nothing-obvious']]);
    expect(game.ask()).toBe(true);
    expect(gold(game)).toEqual(RIGHT);
  });

  it('is not forgotten by opening the level that is open', () => {
    const { game } = with_('nothing-obvious', ...WRONG);
    game.ask();
    game.lift(4, 1);
    game.open('nothing-obvious');
    expect(gold(game)).toEqual(RIGHT);
  });

  it('is not in a save, nor there from one', () => {
    const { game, store } = with_('nothing-obvious', ...WRONG);
    game.ask();
    game.persist();
    const kept = store.load()!;
    expect(kept).not.toMatch(/gold/);
    const again = newGame(kept);
    expect([again.game.placed, again.game.gold, again.told]).toEqual([game.placed, [], []]);
  });
});

describe('the line that says so', () => {
  it('is there at once, for as long as anything is said, and says how many', () => {
    const { game } = with_('nothing-obvious', ...WRONG);
    expect(game.told).toBe(null);
    game.ask();
    expect(game.told).toBe('some');
    play(game, SAID_FOR * 60 - 1);
    expect(game.told).toBe('some');
    play(game, 1);
    expect(game.told).toBe(null);
  });

  it('says one, and none', () => {
    const one = with_('locked', on(1, 0, 3), on(2, 0, 2)).game;
    one.ask();
    expect(one.told).toBe('one');
    const none = with_('first-turn', on(1, 1, 2)).game;
    none.ask();
    expect(none.told).toBe('none');
  });

  it('is gone with the next thing done to the plate, with the next pressed, and with the step asked for after it', () => {
    const { game } = with_('nothing-obvious', ...WRONG);
    game.ask();
    game.lift(4, 1);
    expect(game.told).toBe(null);
    game.place(on(4, 1, 2));
    game.ask();
    expect(game.told).toBe('some');
    game.hush();
    expect(game.told).toBe(null);
    game.lift(4, 1);
    game.place(on(3, 0, 2));
    game.ask();
    expect(game.told).toBe('some');
    game.ask();
    expect(game.told).toBe(null);
  });
});

describe('a hint, with something gold', () => {
  it('has the gold stay where it is through any amount of trying, on every level with more answers than one', () => {
    const all = file as unknown as Answers,
      many = LEVELS.filter(({ id }) => all[id]!.length > 1),
      random = seeded(5);
    const any = <T>(of: readonly T[]) => of[Math.floor(random() * of.length)];
    let seen = 0;
    for (const l of many) {
      const { game } = newGame(null, { levels: [l], answers: all });
      for (let n = 0; n < 4000; n++) {
        const was = game.gold,
          { placed } = game;
        // mostly what is in some answer, so that there is something to be right
        if (random() < 0.7)
          game.place(
            random() < 0.6
              ? any(any(all[l.id]!))
              : on(1 + Math.floor(random() * (l.holes.length - 1)), random() < 0.5 ? 0 : 1, any([1, 2, 3, 4] as const)),
          );
        else if (placed.length) {
          const p = any(wheelsOf(placed));
          game.lift(p.hole, p.tier);
        }
        if (game.solved) {
          game.restart();
          continue;
        }
        if (random() < 0.3) game.ask();
        for (const p of was)
          if (game.placed.some((q) => same(p, q)))
            expect(
              game.gold.some((q) => same(p, q)),
              `${l.id}: gold was taken back`,
            ).toBe(true);
        expect(all[l.id]!.some((answer) => game.gold.every((p) => answer.some((q) => same(p, q))))).toBe(true);
        const { gold } = game,
          step = game.hint()!;
        expect(step.do === 'lift' && gold.some((p) => same(p, step.part)), `${l.id}: a gold one is to come off`).toBe(
          false,
        );
        if (gold.length) seen++;
      }
    }
    expect(many).toHaveLength(8);
    expect(seen).toBeGreaterThan(1000);
  });

  it('never has a gold piece off, from any two pieces that have been asked about, on any level', LONG, () => {
    const all = { ...(file as unknown as Answers) };
    const every = [...LEVELS, ...PLATES];
    const { levels, answers } = contentOf(PLATES);
    let some = 0;
    for (const l of every) {
      const found = levels.includes(l) ? answers[l.id]! : all[l.id]!;
      const game = newGame(null, { levels: [l], answers: { [l.id]: found } }).game;
      const pieces: Piece[] = [];
      for (let hole = 1; hole < l.holes.length; hole++)
        for (const tier of [0, 1] as const) for (const size of [1, 2, 3] as const) pieces.push(on(hole, tier, size));
      for (const a of pieces)
        for (const b of pieces) {
          game.restart();
          if (game.place(a) || game.place(b) || !game.ask()) continue;
          const { gold } = game;
          if (gold.length) some++;
          expect(found.some((answer) => gold.every((p) => answer.some((q) => same(p, q))))).toBe(true);
          const step = game.hint()!;
          expect(step.do === 'lift' && gold.some((p) => same(p, step.part)), l.id).toBe(false);
        }
    }
    expect(some).toBeGreaterThan(150);
  });
});

it('the plates of these tests have the answers they are taken to have', () => {
  expect(PLATE_CONTENT.answers['nothing-obvious']).toEqual([NOTHING]);
  expect(PLATE_CONTENT.answers.upstairs).toEqual([UPSTAIRS]);
});
