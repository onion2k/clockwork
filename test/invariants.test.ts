/** The rules that must always hold: each one is broken on purpose here and seen to be reported. */
import { describe, expect, it } from 'vitest';
import { Clues } from '../src/clue';
import { checkClues, checkInvariants, checkRig } from '../src/invariants';
import { UNDO_LIMIT } from '../src/game';
import { readLevel } from '../src/level';
import { TEETH } from '../src/phase';
import type { Part } from '../src/train';
import { chain, newGame, on, play, small } from './helpers';
import { SPRING_SPEED } from '../src/motion';
import { LEVELS } from '../src/levels';
import { Rig } from '../src/rig';
import { contentOf, garden, LACKING } from './plates';
import { dated } from './dated';

/** A game with a train turning on the fourth level, to be broken. */
function turning() {
  const made = newGame();
  made.game.open('two-on-one');
  for (const p of [on(2, 0, 2), on(2, 1, 1), on(1, 1, 2)]) expect(made.game.place(p)).toBe(null);
  play(made.game);
  expect(checkInvariants(made.game)).toEqual([]);
  return made.game;
}

const said = (game: ReturnType<typeof turning>) => checkInvariants(game).join('\n');
/** Reaching past the game's own rules, which is what a bug would do. */
const force = (game: object, key: string, value: unknown) => Object.assign(game, { [key]: value });

describe('what must always hold', () => {
  it('holds of a new game, a solved one and a locked one', () => {
    const { game } = newGame();
    expect(checkInvariants(game)).toEqual([]);
    game.place(on(1, 0, 2));
    expect(checkInvariants(game)).toEqual([]);
    game.open('locked');
    game.place(on(2, 0, 2));
    game.place(on(1, 0, 3));
    play(game);
    expect(checkInvariants(game)).toEqual([]);
  });

  it('holds with the plate at its cap and the undo list at its limit', () => {
    // four holes about the spring, and two wheels in each
    const l = small(-1, 1, [[-2, 0], [0, -2], [0, 2]]); // prettier-ignore
    const { game } = newGame(null, { levels: [l], answers: {} });
    for (const hole of [1, 3, 4, 5]) for (const tier of [0, 1] as const) game.place(on(hole, tier, 1));
    expect(game.spent).toBe(8);
    for (let i = 0; i < UNDO_LIMIT; i++) {
      game.lift(4, 1);
      game.place(on(4, 1, 1));
    }
    expect(game.undoDepth).toBe(UNDO_LIMIT);
    expect(checkInvariants(game)).toEqual([]);
  });

  it('counts every size in a tray, and says nothing of a level with no answers on file', () => {
    const l = readLevel({
      id: 'big',
      name: 'Big',
      holes: [
        [0, 0],
        [0, 5],
        [3, 0],
      ],
      dials: [{ hole: 2, want: { n: -1, d: 4 }, tier: 0, size: 1 }],
      middle: [0, 2.5],
      tray: { kind: 'parts', sizes: [1] },
    });
    const { game } = newGame(JSON.stringify({ solved: { big: 1 } }), { levels: [l], answers: {} });
    expect(checkInvariants(game)).toEqual([]);
    force(game, 'placed', [on(1, 0, 4)]);
    expect(said(game)).toMatch(/1 wheels of size 4, and the tray has 0/);
  });

  it('reports a part that does not fit with the others', () => {
    const game = turning();
    force(game, 'placed', [...game.placed, on(2, 0, 1)]);
    expect(said(game)).toMatch(/does not fit/);
  });

  it('reports a tap offered of a wheel that is not there, or that would not go', () => {
    const { game } = newGame();
    game.open('your-own-way');
    const offer = () => {
      game.restart();
      game.take(1);
      game.drop(4);
      expect(game.offered).toEqual(on(4, 1, 1));
      expect(checkInvariants(game)).toEqual([]);
    };
    // none at all, one in another hole, one of another size, and one that is there already
    for (const placed of [[], [on(3, 0, 1)], [on(4, 0, 2)], [on(4, 1, 1)]]) {
      offer();
      force(game, 'placed', placed);
      expect(said(game)).toMatch(/offered a 1 at hole 4 tier 1, and there is none to tap/);
    }
    offer();
    force(game, 'placed', [...game.placed, on(4, 1, 1)]);
    expect(said(game)).toMatch(/offered a 1 at hole 4 tier 1, which does not go there: taken/);
  });

  it('reports a wheel asked for what it does already, or for what no answer has it do', () => {
    const game = turning();
    const ask = (hole: number, n: number, never = false) =>
      force(game, 'asks', {
        placed: game.placed,
        wants: { speeds: game.level.holes.map((_, i) => (i === hole ? { n, d: 1 } : null)), of: [], never },
      });
    ask(2, 1);
    expect(said(game)).toMatch(/hole 2 turns, and is asked to/);
    game.restart();
    game.place(on(1, 1, 2));
    expect(checkInvariants(game)).toEqual([]);
    ask(1, 3);
    expect(said(game)).toMatch(/hole 1 is asked for 3\/1, and an answer has it otherwise/);
    ask(0, 1, true);
    expect(said(game)).toMatch(/part of an answer, and is said never to come right/);
  });

  it('reports gold that is not on the plate, or not all of one answer, or on a plate that is solved', () => {
    const { game } = newGame();
    game.open('nothing-obvious');
    for (const p of [on(2, 0, 1), on(4, 0, 1), on(4, 1, 3)]) game.place(p);
    expect(game.gold).toHaveLength(2);
    expect(checkInvariants(game)).toEqual([]);
    const { gold } = game;
    force(game, 'gold', [...gold, on(3, 0, 2)]);
    expect(said(game)).toContain('a 2 at hole 3 tier 0 is gold, and is not on the plate');
    force(game, 'gold', [...gold, on(4, 1, 3)]);
    expect(said(game)).toContain('no one answer has all that is gold');
    force(game, 'gold', gold.slice(1));
    expect(said(game)).toContain('at a dead end, a 1 at hole 2 tier 0 is right and is not gold');
    game.open('first-turn');
    game.place(on(1, 0, 2));
    expect(game.solved).toBe(true);
    force(game, 'gold', [on(1, 0, 2)]);
    expect(said(game)).toContain('something is gold on a plate that is solved');
  });

  it('reports a dead end that is all of it gold, and a hint to take a gold one off', () => {
    const { game } = newGame();
    game.open('nothing-obvious');
    for (const p of [on(2, 0, 1), on(4, 0, 1), on(4, 1, 3)]) game.place(p);
    force(game, 'shown', { do: 'lift', part: on(2, 0, 1) });
    expect(said(game)).toContain('a hint would take off a 1 at hole 2 tier 0, which is gold');
    // an answer that has all of a dead end in it is not one
    const wrong = newGame(null, {
      levels: [game.level],
      answers: { [game.level.id]: [[on(2, 0, 1), on(4, 0, 1), on(4, 1, 3)]] },
    }).game;
    for (const p of [on(2, 0, 1), on(4, 0, 1), on(4, 1, 3)]) wrong.place(p);
    expect(said(wrong)).toContain('a dead end is all of it gold');
  });

  it('asks nothing of the gold on a level that has no answers written, nor of an answer that has more on than the gold one', () => {
    const { game } = newGame();
    game.open('nothing-obvious');
    const { level } = game;
    const at = (answers: Record<string, Part[][]>) => {
      const made = newGame(null, { levels: [level], answers }).game;
      for (const p of [on(2, 0, 1), on(4, 0, 1), on(4, 1, 3)]) made.place(p);
      return made;
    };
    expect(said(at({}))).not.toMatch(/gold/);
    // one was taken off that only the first of these has, and what is on is nearer the second now, which is no fault
    const two = at({
      [level.id]: [
        [on(4, 0, 1), on(3, 0, 2)],
        [on(4, 0, 1), on(2, 0, 1), on(1, 0, 2)],
      ],
    });
    force(two, 'gold', [on(4, 0, 1)]);
    expect(said(two)).not.toMatch(/gold/);
  });

  it('reports a tray overdrawn and a cap passed', () => {
    const game = turning();
    const three = [on(1, 0, 1), on(1, 1, 1), on(2, 0, 1)] as Part[];
    force(game, 'placed', three);
    expect(said(game)).toMatch(/the tray has/);
    const { game: budget } = newGame();
    budget.open('two-hands');
    force(
      budget,
      'placed',
      [1, 2, 3, 4, 5].flatMap((h) => [on(h, 0, 1), on(h, 1, 1)]),
    );
    expect(checkInvariants(budget).join('\n')).toMatch(/over the cap/);
  });

  it('counts no more of a lost size than the tray had, however the plate came to have them', () => {
    const made = newGame(null, { levels: [LACKING], answers: {} });
    // the tray has one 2 and has lost one: with two on, it is overdrawn
    force(made.game, 'placed', [on(1, 0, 2), on(2, 0, 2)]);
    expect(said(made.game)).toMatch(/2 wheels of size 2, and the tray has 1/);
    expect(made.game.left(2)).toBeLessThan(1);
  });

  it('reports locked and solved that are not what the plate says', () => {
    const game = turning();
    force(game, 'locked', true);
    expect(said(game)).toMatch(/locked is true/);
    force(game, 'locked', false);
    force(game, 'solved', false);
    expect(said(game)).toMatch(/solved is false/);
  });

  it('reports an angle that is not a finite number', () => {
    const game = turning();
    game.motion.spring = NaN;
    expect(said(game)).toMatch(/not a number/);
    const other = turning();
    other.motion.dials[0].frame = Infinity;
    expect(said(other)).toMatch(/not a number/);
    const hand = turning();
    hand.motion.dials[0].hand = NaN;
    expect(said(hand)).toMatch(/not a number/);
  });

  it('reports a wheel out of its driver’s teeth', () => {
    const game = turning();
    const was = game.motion.angle.bind(game.motion);
    game.motion.angle = (hole, tier) => was(hole, tier) + (hole === 2 && tier === 0 ? (0.1 * Math.PI) / TEETH : 0);
    expect(said(game)).toMatch(/out of its teeth/);
  });

  it('reports the same of two wheels that nothing turns', () => {
    const { game } = newGame();
    game.open('four-holes');
    game.place(on(1, 1, 3));
    game.place(on(2, 1, 1));
    expect(checkInvariants(game)).toEqual([]);
    const was = game.motion.angle.bind(game.motion);
    game.motion.angle = (hole, tier) => was(hole, tier) + (hole === 2 ? (0.1 * Math.PI) / TEETH : 0);
    expect(said(game)).toMatch(/out of its teeth/);
  });

  it('reports an undo list over its limit', () => {
    const game = turning();
    Object.defineProperty(game, 'undoDepth', { value: 201 });
    expect(said(game)).toMatch(/undo/);
  });

  it('reports a save without the plate on the table', () => {
    const game = turning();
    game.progress.save.plates['two-on-one'] = [];
    expect(said(game)).toMatch(/save/);
    delete game.progress.save.plates['two-on-one'];
    expect(said(game)).toMatch(/save/);
    const at = turning();
    at.progress.save.at = 'locked';
    expect(said(at)).toMatch(/save/);
  });

  it('reports a level recorded as solved with fewer wheels than can solve it', () => {
    const game = turning();
    game.progress.save.solved['two-on-one'] = 2;
    expect(said(game)).toMatch(/record/);
  });
});

describe('what must hold with a wheel in the hand', () => {
  it('holds with one from the tray and with one from the plate, in parts and in a budget', () => {
    const { game } = newGame();
    game.open('four-holes');
    game.place(on(2, 0, 2));
    game.take(1);
    expect(checkInvariants(game)).toEqual([]);
    game.takeOff(2, 0);
    expect(checkInvariants(game)).toEqual([]);
    game.open('your-own-way');
    game.place(on(2, 0, 1));
    game.take(3);
    expect(checkInvariants(game)).toEqual([]);
    game.takeOff(2, 0);
    expect(checkInvariants(game)).toEqual([]);
  });

  it('reports a wheel lost or doubled', () => {
    const { game } = newGame();
    game.open('four-holes');
    game.take(2);
    game.left = () => 1;
    expect(checkInvariants(game).join()).toMatch(/tray holds/);
    const budget = newGame().game;
    budget.open('two-hands');
    budget.take(2);
    budget.left = () => 8;
    expect(checkInvariants(budget).join()).toMatch(/cap/);
  });

  it('reports a held wheel that is on the plate too', () => {
    const { game } = newGame();
    game.open('four-holes');
    game.place(on(2, 0, 2));
    game.takeOff(2, 0);
    Object.assign(game, { placed: [on(2, 0, 2)] });
    expect(checkInvariants(game).join()).toMatch(/in the hand and on the plate/);
  });

  it('reports a save that is not the plate from before the wheel was taken', () => {
    const { game } = newGame();
    game.open('four-holes');
    game.place(on(2, 0, 2));
    game.takeOff(2, 0);
    game.progress.save.plates['four-holes'] = [];
    expect(checkInvariants(game).join()).toMatch(/save/);
    const other = newGame().game;
    other.open('four-holes');
    other.take(1);
    other.progress.save.plates['four-holes'] = [[2, 0, 1]];
    expect(checkInvariants(other).join()).toMatch(/save/);
  });

  it('counts the one in the hand against the tray, and says it once for a budget', () => {
    const { game } = newGame();
    game.open('four-holes');
    game.take(2);
    Object.assign(game, { placed: [on(2, 0, 2)] });
    expect(checkInvariants(game).join('\n')).toContain('2 wheels of size 2, and the tray has 1');
    const budget = newGame().game;
    budget.open('two-hands');
    budget.take(1);
    Object.assign(budget, { placed: [1, 2, 3, 4].flatMap((h) => [on(h, 0, 1), on(h, 1, 1)]) });
    expect(checkInvariants(budget).filter((l) => l.includes('cap'))).toEqual(['9 wheels, over the cap of 8']);
  });
});

describe('what must hold of a chain', () => {
  const chained = () => {
    const { game } = newGame();
    game.open('upstairs');
    for (const p of [on(3, 0, 2), on(3, 1, 1), chain(1, 3, 1)]) expect(game.place(p)).toBe(null);
    play(game);
    expect(checkInvariants(game)).toEqual([]);
    return game;
  };

  it('holds with one in the hand, from the tray and from the plate, and with a wheel it was on', () => {
    const game = chained();
    game.takeChain();
    expect(checkInvariants(game)).toEqual([]);
    game.takeOff(3, 1);
    expect(checkInvariants(game)).toEqual([]);
    game.drop(null);
    game.take('chain');
    expect(checkInvariants(game)).toEqual([]);
  });

  it('reports one that does not fit, by its holes', () => {
    const game = chained();
    force(game, 'placed', [on(3, 0, 2), chain(1, 3, 1)]);
    expect(said(game)).toMatch(/the chain from hole 1 to hole 3 tier 1 does not fit: no wheels/);
  });

  it('reports one too many, one lost and one doubled', () => {
    const many = chained();
    force(many, 'placed', [...many.placed, chain(0, 3)]);
    expect(said(many)).toMatch(/2 chains on the plate, 0 in the hand and -1 left, and the tray holds 1/);
    const lost = chained();
    lost.takeChain();
    const left = lost.left.bind(lost);
    lost.left = (kind) => left(kind) + (kind === 'chain' ? 1 : 0);
    expect(said(lost)).toMatch(/0 chains on the plate, 1 in the hand and 1 left/);
  });

  it('reports a count of wheels that is not what is on the plate', () => {
    const game = chained();
    game.spent = 4;
    expect(said(game)).toMatch(/4 are spent, and 2 wheels are on the plate/);
  });

  it('reports a wheel out of the chain, either end of it', () => {
    for (const out of [1, 3]) {
      const game = chained();
      const was = game.motion.angle.bind(game.motion);
      game.motion.angle = (hole, tier) => was(hole, tier) + (hole === out && tier === 1 ? (0.1 * Math.PI) / TEETH : 0);
      expect(said(game)).toMatch(/out of the chain/);
    }
  });

  it('reports a save that is not the plate from before the chain, or a wheel of it, was taken', () => {
    const game = chained();
    game.takeChain();
    game.progress.save.plates.upstairs.pop();
    expect(said(game)).toMatch(/the save has not what is in the hand, the chain from hole 1/);
    const wheel = chained();
    wheel.takeOff(3, 1);
    // the save has the wheel and the chain on it still; without the chain it is another plate
    wheel.progress.save.plates.upstairs = wheel.progress.save.plates.upstairs.filter((p) => p[2] !== 2);
    expect(said(wheel)).toMatch(/the save has \[/);
  });
});

describe('the stones marked in a garden', () => {
  const stones = garden('stones'),
    { game } = newGame(null, contentOf([stones]));
  const STONE = 'a stone is marked as run over';
  /** A rig stepped so far, at this speed, and with the plate right or not. */
  const stepped = (speed: number, right = false) => {
    const rig = new Rig();
    rig.opened(stones);
    for (let i = 1; i <= 60; i++) rig.step(1 / 60, (i * SPRING_SPEED) / 60, speed, right ? 0 : -1, 0);
    return rig;
  };
  const found = (rig: Rig) => checkRig(rig, { ...game, level: stones, solved: rig.drawing!.right } as typeof game);

  it('are no fault under a wheel that turns and is wrong', () => {
    const rig = stepped(2);
    rig.drawing!.over[0] = true;
    expect(found(rig)).toEqual([]);
  });
  it('are a fault on a plate that is right', () => {
    const rig = stepped(1, true);
    expect(found(rig)).toEqual([]);
    rig.drawing!.over[0] = true;
    expect(found(rig)).toEqual([`${STONE}, and the plate is right`]);
  });
  it('are a fault where no last wheel turns a rake', () => {
    const rig = stepped(0);
    rig.drawing!.over[1] = true;
    expect(found(rig)).toEqual([`${STONE}, and no last wheel turns a rake`]);
  });
  it('are no fault where one of two rakes stands and the other turns', () => {
    const two = LEVELS.find((l) => l.id === 'snowflake')!,
      rig = new Rig();
    rig.opened(two);
    for (let i = 1; i <= 60; i++) rig.step(1 / 60, (i * SPRING_SPEED) / 60, 0, -1, 2);
    rig.drawing!.over[0] = true;
    expect(checkRig(rig, { ...game, level: two, solved: false } as typeof game)).toEqual([]);
  });
});

describe('the arrows in a garden that has nothing but its stones', () => {
  const LIT = ['an arrow is lit, in a garden that has nothing but its stones to go by'];
  const lit = (which: 'spring' | 'each' | 'joined') => {
    const clues = new Clues();
    if (which === 'spring') clues.spring = 0.1;
    else clues[which][1] = 0.1;
    return clues;
  };

  it('are a fault if any one is lit', () => {
    for (const which of ['spring', 'each', 'joined'] as const)
      expect(checkClues(lit(which), garden('stones')), which).toEqual(LIT);
    expect(checkClues(new Clues(), garden('stones'))).toEqual([]);
  });
  it('are none anywhere else', () => {
    for (const level of [garden('arrows'), garden('pressed'), garden()])
      expect(checkClues(lit('each'), level)).toEqual([]);
  });
});

describe('what the days must always hold', () => {
  it('is that nothing is kept of a day from before those shown, but the open one', () => {
    const { game } = newGame(null, dated(40));
    expect(checkInvariants(game)).toEqual([]);
    game.progress.save.solved['day-1'] = 2;
    expect(checkInvariants(game)).toEqual(['the save keeps day-1, which has gone and is not open']);
    delete game.progress.save.solved['day-1'];
    game.progress.save.plates['day-13'] = [[1, 0, 2]];
    expect(checkInvariants(game)).toEqual(['the save keeps day-13, which has gone and is not open']);
    delete game.progress.save.plates['day-13'];
    // one from a day to come is there where the clock has been put back
    game.progress.save.solved['day-60'] = 2;
    expect(checkInvariants(game)).toEqual([]);
  });

  it('is nothing of a game with no days, which leaves them alone', () => {
    const { game } = newGame();
    game.progress.save.solved['day-1'] = 2;
    expect(checkInvariants(game)).toEqual([]);
  });
});
