/** Which plates can go no further, and which of what is on one is then known to be right. */
import { describe, expect, it } from 'vitest';
import file from '../src/answers.json';
import type { Answers } from '../src/game';
import { deadEnd, GOLD_AFTER, holding, learnt } from '../src/gold';
import { SAID_FOR, type Game } from '../src/game';
import { readLevel, type Level } from '../src/level';
import { LEVELS } from '../src/levels';
import { seeded } from '../src/random';
import { fits, same, solved, wheelsOf, type Piece } from '../src/train';
import { chain, LONG, newGame, on, play } from './helpers';
import { contentOf, level, PLATE_CONTENT, PLATES } from './plates';

/** The one answer to this plate: a stack in hole 3, and a 1 to each side of it. */
const NOTHING = [on(2, 0, 1), on(3, 0, 2), on(3, 1, 2), on(4, 0, 1)];
const nothing = level('nothing-obvious');
const upstairs = level('upstairs');
/** Its answer: a 2 with a 1 over it, and the chain from that to the dial's own wheel. */
const UPSTAIRS = [on(3, 0, 2), on(3, 1, 1), chain(1, 3, 1)];

/** Two ways to the one dial, by the hole above or the hole below, and a 1 that goes over either. */
const forked: Level = readLevel({
  id: 'forked',
  name: 'Forked',
  holes: [
    [0, 0],
    [4, 0],
    [2, 0],
    [0, 4],
    [4, 4],
  ],
  dials: [{ hole: 1, want: { n: 1, d: 1 }, tier: 0, size: 1 }],
  middle: [2, 2],
  tray: { kind: 'budget', par: 4, cap: 4 },
});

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

describe('a dead end', () => {
  it('is a dial that goes wrong', () => {
    expect(deadEnd(nothing, [on(2, 0, 1), on(4, 0, 1), on(4, 1, 3)])).toBe(true);
  });

  it('is a train that is locked', () => {
    expect(deadEnd(level('locked'), [on(1, 0, 3), on(2, 0, 2)])).toBe(true);
  });

  it('is what is joined so that it can never come right, though the spring turns none of it and more would go on', () => {
    expect(deadEnd(nothing, [on(3, 0, 1), on(3, 1, 2), on(4, 0, 2), on(4, 1, 1)])).toBe(true);
  });

  it('is a plate that nothing left in the tray goes on, joined to nothing or not', () => {
    expect(deadEnd(level('first-turn'), [on(1, 1, 2)]), 'the tray is empty').toBe(true);
    expect(deadEnd(level('four-holes'), [on(2, 0, 2), on(3, 0, 1)]), 'and so is this one').toBe(true);
    // a 2 and a 3 are left, and there is no hole for either
    expect(deadEnd(nothing, [on(3, 0, 1), on(4, 0, 1), on(4, 1, 2)]), 'nowhere for what is left').toBe(true);
  });

  it('is not a plate with nothing on, nor one that is solved, nor one that something would still go on', () => {
    expect(deadEnd(nothing, [])).toBe(false);
    expect(deadEnd(nothing, NOTHING)).toBe(false);
    expect(deadEnd(nothing, NOTHING.slice(0, 2))).toBe(false);
    expect(deadEnd(level('turn-back'), [on(1, 1, 1)])).toBe(false);
  });

  it('is not a plate that only the chain would still go on', () => {
    const both = [on(3, 0, 2), on(3, 1, 1)];
    expect(fits(upstairs, both, chain(1, 3, 1))).toBe(null);
    expect(deadEnd(upstairs, both)).toBe(false);
    // and with nowhere for it, it is one
    expect(deadEnd(upstairs, [on(2, 0, 1), on(3, 0, 2)])).toBe(true);
  });

  it('is not one dial right and the other still, while there is more to go on; and is, with one wrong', () => {
    const two = level('two-ways-at-once'),
      right = [on(3, 0, 2)];
    expect(solved(two, right)).toBe(false);
    expect(deadEnd(two, right)).toBe(false);
    // the same plate with that dial asked to go the other way
    const [first, second] = two.dials,
      other: Level = { ...two, dials: [first, { ...second, want: { n: -1, d: 1 } }] };
    expect(deadEnd(other, right)).toBe(true);
  });

  it('is a budget at its cap with nothing right yet, whatever sizes there would be room for', () => {
    const few: Level = { ...forked, tray: { kind: 'budget', par: 1, cap: 1 } };
    expect(deadEnd(forked, [on(3, 0, 1)])).toBe(false);
    expect(deadEnd(few, [on(3, 0, 1)])).toBe(true);
  });
});

describe('what is learnt at one', () => {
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

describe('the gold in a game', () => {
  it('is nowhere while the plate can go on, and then on what is right and not on what is wrong', () => {
    const { game, told } = with_('nothing-obvious', on(2, 0, 1), on(4, 0, 1));
    expect(game.gold).toEqual([]);
    expect(told.filter((e) => e.startsWith('ended'))).toEqual([]);
    game.place(on(4, 1, 3));
    expect(gold(game)).toEqual(as(on(2, 0, 1), on(4, 0, 1)));
    expect(told.at(-1)).toBe('ended 2');
  });

  it('is nowhere at a dead end with nothing right, which is told all the same', () => {
    const { game, told } = with_('first-turn', on(1, 1, 2));
    expect(game.gold).toEqual([]);
    expect(told.at(-1)).toBe('ended 0');
  });

  it('is on one alone, and is told after the lock where there is one', () => {
    const { game, told } = with_('locked', on(1, 0, 3), on(2, 0, 2));
    expect(gold(game)).toEqual(as(on(2, 0, 2)));
    expect(told.slice(-2)).toEqual(['locked', 'ended 1']);
  });

  it('is on a chain as on a wheel, and goes with it when its wheel is lifted', () => {
    const { game } = with_('upstairs', on(2, 0, 2), on(3, 1, 1), chain(1, 3, 1));
    expect(gold(game)).toEqual(as(on(3, 1, 1), chain(1, 3, 1)));
    game.lift(3, 1);
    expect(game.gold).toEqual([]);
    game.place(on(3, 1, 1));
    expect(gold(game)).toEqual(as(on(3, 1, 1)));
    game.place(chain(1, 3, 1));
    expect(gold(game)).toEqual(as(on(3, 1, 1), chain(1, 3, 1)));
  });

  it('stays on when what was wrong is lifted, and comes back with a piece put back where it was', () => {
    const { game, told } = with_('nothing-obvious', on(2, 0, 1), on(4, 0, 1), on(4, 1, 3));
    game.lift(4, 1);
    expect(gold(game)).toEqual(as(on(2, 0, 1), on(4, 0, 1)));
    game.lift(2, 0);
    expect(gold(game)).toEqual(as(on(4, 0, 1)));
    told.length = 0;
    game.place(on(2, 0, 1));
    expect(gold(game)).toEqual(as(on(2, 0, 1), on(4, 0, 1)));
    expect(told, 'and nothing more is told, the plate being no dead end').toEqual([
      'placed {"hole":2,"tier":0,"size":1}',
    ]);
  });

  it('is not on a piece moved to where it is wrong, nor on another size where one was right', () => {
    const { game } = with_('nothing-obvious', on(2, 0, 1), on(4, 0, 1), on(4, 1, 3));
    game.lift(4, 1);
    game.move({ hole: 2, tier: 0 }, { hole: 2, tier: 1 });
    expect(gold(game)).toEqual(as(on(4, 0, 1)));
    game.lift(4, 0);
    game.place(on(4, 0, 2));
    expect(game.gold).toEqual([]);
  });

  it('is told of with what comes off, by hand, by a move, or by a clear', () => {
    const { game, told } = with_('nothing-obvious', on(2, 0, 1), on(4, 0, 1), on(4, 1, 3));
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
    const { game } = with_('nothing-obvious', on(2, 0, 1), on(4, 0, 1), on(4, 1, 3));
    game.takeOff(2, 0);
    expect(gold(game)).toEqual(as(on(4, 0, 1)));
    game.putBack();
    expect(gold(game)).toEqual(as(on(2, 0, 1), on(4, 0, 1)));
    game.takeOff(2, 0);
    game.drop(null);
    expect(gold(game)).toEqual(as(on(4, 0, 1)));
  });

  it('goes with an undo and a clear as the pieces do, and is told of again at a dead end come back to', () => {
    const { game, told } = with_('nothing-obvious', on(2, 0, 1), on(4, 0, 1), on(4, 1, 3));
    game.restart();
    expect(game.gold).toEqual([]);
    told.length = 0;
    game.undo();
    expect(gold(game)).toEqual(as(on(2, 0, 1), on(4, 0, 1)));
    expect(told.at(-1)).toBe('ended 2');
    told.length = 0;
    game.undo();
    expect(gold(game)).toEqual(as(on(2, 0, 1), on(4, 0, 1)));
    expect(told.some((e) => e.startsWith('ended'))).toBe(false);
  });

  it('is told of once for each thing put on, and not again for one taken off a plate that is no better for it', () => {
    const { game, told } = with_('locked', on(1, 0, 3), on(2, 0, 2), on(2, 1, 2));
    expect(told.filter((e) => e.startsWith('ended'))).toEqual(['ended 1', 'ended 2']);
    told.length = 0;
    game.lift(2, 1);
    expect(game.locked).toBe(true);
    expect(told.some((e) => e.startsWith('ended'))).toBe(false);
  });

  it('is on nothing of a plate that is solved, and on what it was on when that is undone', () => {
    const { game } = with_('nothing-obvious', on(2, 0, 1), on(4, 0, 1), on(4, 1, 3));
    game.lift(4, 1);
    game.place(on(3, 0, 2));
    game.place(on(3, 1, 2));
    expect(game.solved).toBe(true);
    expect(game.gold).toEqual([]);
    game.lift(3, 1);
    expect(gold(game)).toEqual(as(on(2, 0, 1), on(4, 0, 1)));
  });

  it('is forgotten when another level is opened, and is there at once on a plate that was left at a dead end', () => {
    const { game, told } = with_('nothing-obvious', on(2, 0, 1), on(4, 0, 1), on(4, 1, 3));
    game.open('first-turn');
    expect(game.gold).toEqual([]);
    told.length = 0;
    game.open('nothing-obvious');
    expect(gold(game)).toEqual(as(on(2, 0, 1), on(4, 0, 1)));
    expect(told).toEqual(['opened nothing-obvious']);
    expect(game.told).toBe(null);
    game.lift(4, 1);
    game.open('first-turn');
    game.open('nothing-obvious');
    expect(game.gold, 'half built, there is nothing to go by').toEqual([]);
  });

  it('is not worked out again by opening the level that is open', () => {
    const { game } = with_('nothing-obvious', on(2, 0, 1), on(4, 0, 1), on(4, 1, 3));
    game.lift(4, 1);
    game.open('nothing-obvious');
    expect(gold(game)).toEqual(as(on(2, 0, 1), on(4, 0, 1)));
  });

  it('is there from a save, and nothing is written for it', () => {
    const { game, store } = with_('nothing-obvious', on(2, 0, 1), on(4, 0, 1), on(4, 1, 3));
    const kept = store.load()!;
    expect(kept).not.toMatch(/gold/);
    const again = newGame(kept);
    expect(gold(again.game)).toEqual(gold(game));
    expect(again.told).toEqual([]);
  });
});

describe('the line that says so', () => {
  it('is there half a second after, for as long as anything is said, and says how many', () => {
    const { game } = with_('nothing-obvious', on(2, 0, 1), on(4, 0, 1), on(4, 1, 3));
    expect(game.told).toBe(null);
    play(game, GOLD_AFTER * 60 - 1);
    expect(game.told).toBe(null);
    play(game, 1);
    expect(game.told).toBe('some');
    play(game, SAID_FOR * 60 - 1);
    expect(game.told).toBe('some');
    play(game, 1);
    expect(game.told).toBe(null);
  });

  it('says one, and none', () => {
    const one = with_('locked', on(1, 0, 3), on(2, 0, 2)).game;
    play(one, 60);
    expect(one.told).toBe('one');
    const none = with_('first-turn', on(1, 1, 2)).game;
    play(none, 60);
    expect(none.told).toBe('none');
  });

  it('is there at once for one who has asked for less motion', () => {
    const { game } = with_('first-turn');
    game.calm = true;
    game.place(on(1, 1, 2));
    expect(game.told).toBe('none');
    play(game, SAID_FOR * 60);
    expect(game.told).toBe(null);
  });

  it('is gone with the next thing done to the plate, and with the next pressed', () => {
    const { game } = with_('nothing-obvious', on(2, 0, 1), on(4, 0, 1), on(4, 1, 3));
    play(game, 60);
    game.lift(4, 1);
    expect(game.told).toBe(null);
    game.place(on(4, 1, 3));
    play(game, 60);
    expect(game.told).toBe('some');
    game.hush();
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
    expect(many).toHaveLength(4);
    expect(seen).toBeGreaterThan(1000);
  });

  it('never has a gold piece off, from any dead end of two pieces, on any level', LONG, () => {
    const all = { ...(file as unknown as Answers) };
    const every = [...LEVELS, ...PLATES];
    const { levels, answers } = contentOf(PLATES);
    let ends = 0;
    for (const l of every) {
      const found = levels.includes(l) ? answers[l.id]! : all[l.id]!;
      const game = newGame(null, { levels: [l], answers: { [l.id]: found } }).game;
      const pieces: Piece[] = [];
      for (let hole = 1; hole < l.holes.length; hole++)
        for (const tier of [0, 1] as const) for (const size of [1, 2, 3] as const) pieces.push(on(hole, tier, size));
      for (const a of pieces)
        for (const b of pieces) {
          game.restart();
          if (game.place(a) || game.place(b) || !deadEnd(l, game.placed)) continue;
          ends++;
          const { gold } = game;
          expect(gold.length, `${l.id}: all of a dead end is gold`).toBeLessThan(game.placed.length);
          expect(found.some((answer) => gold.every((p) => answer.some((q) => same(p, q))))).toBe(true);
          const step = game.hint()!;
          expect(step.do === 'lift' && gold.some((p) => same(p, step.part)), l.id).toBe(false);
        }
    }
    expect(ends).toBeGreaterThan(150);
  });
});

it('the plates of these tests have the answers they are taken to have', () => {
  expect(PLATE_CONTENT.answers['nothing-obvious']).toEqual([NOTHING]);
  expect(PLATE_CONTENT.answers.upstairs).toEqual([UPSTAIRS]);
});
