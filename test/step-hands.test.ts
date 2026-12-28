/**
 * The game's side of a wheel that ticks: how it is counted, taken up and put
 * down, said of, kept room for and checked. What it is, and what turns, is
 * held by `ticks.test.ts`.
 */
import { describe, expect, it } from 'vitest';
import { fuzz } from '../scripts/fuzzer';
import { Autopilot } from '../src/autopilot';
import { createApi, type DebugHost } from '../src/debug';
import { Hands } from '../src/drag';
import type { Game, Refused } from '../src/game';
import { checkInvariants } from '../src/invariants';
import { fraction, readLevel, type Level, type Point } from '../src/level';
import type { Reading } from '../src/motion';
import { memoryStore } from '../src/progress';
import { seeded } from '../src/random';
import { everyWheel } from '../src/room';
import { Tally } from '../src/tally';
import { fits, wheelsOf, type Part, type Piece } from '../src/train';
import { planTray } from '../src/tray';
import { PLATE, TRAY, UNIT, eyeFor, holeAt, seenAt } from '../src/view';
import { words, type Telling } from '../src/words';
import { DT, newGame, on } from './helpers';
import { contentOf } from './plates';

const stepper = (hole: number): Part => ({ hole, tier: 1, size: 2, ticks: true });

/** The spring at the foot, a hole three above it, one three above that, one out to the side and two further off. */
const HOLES: Point[] = [
  [0, 0],
  [0, 3],
  [0, 6],
  [3, 3],
  [3, 8],
  [0, 8],
];
const plate = (more: object = {}): Level =>
  readLevel({
    id: 'step',
    name: 'Step',
    holes: HOLES,
    dials: [{ hole: 2, want: { n: 1, d: 2 }, tier: 1, size: 1, beat: { n: 1, d: 1 } }],
    middle: [1.5, 4],
    tray: { kind: 'parts', sizes: [2, 2, 1] },
    steps: 1,
    ...more,
  });
/** A stepper, two plain 2s and a 1, and the dial in the teeth of a stepper on the hole over the spring. */
const STEP = plate();
/** The same with a chain, in a budget, and with a wheel rusted on where the stepper goes. */
const CHAINED = plate({ id: 'step-chain', chains: 1 });
const SPENT = plate({ id: 'step-budget', tray: { kind: 'budget', par: 2, cap: 3 } });
const RUSTED = plate({ id: 'step-rusted', rusted: [{ hole: 1, tier: 0, size: 2 }] });
/** And one that has none, to be refused on. */
const NONE = plate({ id: 'no-step', steps: 0, dials: [{ hole: 2, want: { n: 1, d: 2 }, tier: 1, size: 1 }] });
const CONTENT = contentOf([STEP, CHAINED, SPENT, RUSTED, NONE]);

function made(id = 'step', json: string | null = null) {
  const g = newGame(json, CONTENT);
  g.game.open(id);
  g.told.length = 0;
  return g;
}
const sound = (game: Game) => expect(checkInvariants(game)).toEqual([]);
const put = (game: Game, ...pieces: Piece[]) => {
  for (const piece of pieces) expect(game.place(piece), JSON.stringify(piece)).toBe(null);
};

describe('how a stepper is counted', () => {
  it('has the level’s own count, and is none of the wheels of a size, nor spent', () => {
    const { game } = made();
    expect([game.left('step'), game.left(2), game.spent]).toEqual([1, 2, 0]);
    put(game, on(1, 0, 2), stepper(1));
    expect([game.left('step'), game.left(2), game.spent]).toEqual([0, 1, 1]);
    sound(game);
  });

  it('is none of a budget’s wheels, which may all be spent beside it', () => {
    const { game } = made('step-budget');
    put(game, on(1, 0, 2), stepper(1));
    expect([game.left(2), game.spent, game.left('step')]).toEqual([2, 1, 0]);
    put(game, on(3, 0, 1));
    expect([game.left(1), game.spent]).toEqual([1, 2]);
    expect(game.take('step')).toBe('none left');
    sound(game);
  });

  it('takes none of a budget’s room, so that the last wheel still goes on beside it', () => {
    const two = plate({ id: 'step-two', tray: { kind: 'budget', par: 2, cap: 2 } });
    const { game } = newGame(null, contentOf([two]));
    put(game, on(1, 0, 2), stepper(1), on(3, 0, 1));
    expect([game.spent, game.left(1)]).toEqual([2, 0]);
  });

  it('is none of a record’s wheels, nor of the fewest an answer has', () => {
    const { game, told } = made();
    expect(game.fewest('step')).toBe(1);
    put(game, on(1, 0, 2), stepper(1));
    expect(game.solved).toBe(true);
    expect(game.progress.save.solved.step).toBe(1);
    expect(told).toContain('solved step 1 true');
  });

  it('is not had on a level with none, and not twice where there is one', () => {
    const none = made('no-step').game;
    expect(none.left('step')).toBe(0);
    expect(none.take('step')).toBe('none left');
    put(none, on(1, 0, 2));
    expect(none.place(stepper(1))).toBe('none left');
    const { game } = made();
    put(game, on(1, 0, 2), stepper(1), on(3, 0, 1));
    expect(game.place(stepper(3))).toBe('none left');
    sound(game);
  });

  it('is gone from the tray while it is in the hand, and the wheels are all there', () => {
    const { game } = made();
    expect(game.take('step')).toBe(null);
    expect([game.left('step'), game.left(2), game.left(1)]).toEqual([0, 2, 1]);
    sound(game);
    const spent = made('step-budget').game;
    spent.take('step');
    expect(spent.left(1)).toBe(3);
    sound(spent);
  });
});

describe('what may be done with a stepper', () => {
  it('lands on top of a wheel, or says why not as the rules have it', () => {
    const { game } = made();
    expect(game.landing('step', 1)).toBe('nothing under');
    expect(game.landing('step', 0)).toBe('the spring');
    expect(game.landing('step', 2)).toBe('the dial');
    put(game, on(1, 0, 2));
    expect(game.landing('step', 1)).toBe(1);
  });

  it('is let go from the tray onto a wheel, and onto none goes back', () => {
    const { game } = made();
    put(game, on(1, 0, 2));
    game.take('step');
    expect(game.drop(1)).toBe(null);
    expect(game.placed).toEqual([on(1, 0, 2), stepper(1)]);
    game.restart();
    game.take('step');
    expect(game.drop(3)).toBe('nothing under');
    expect([game.placed, game.left('step')]).toEqual([[], 1]);
    sound(game);
  });

  it('is taken off the plate into the hand, and put back as it was', () => {
    const { game, told } = made();
    put(game, on(1, 0, 2), stepper(1));
    told.length = 0;
    expect(game.takeOff(1, 1)).toBe(null);
    expect(game.held).toEqual({ size: 'step', from: { hole: 1, tier: 1 } });
    sound(game);
    game.putBack();
    expect(game.placed).toEqual([on(1, 0, 2), stepper(1)]);
    expect(told.filter((t) => t.startsWith('placed'))).toEqual([`placed ${JSON.stringify(stepper(1))}`]);
    game.takeOff(1, 1);
    game.drop(null);
    expect(game.placed).toEqual([on(1, 0, 2)]);
    sound(game);
  });

  it('goes back to the tray with the wheel under it, and is there again where that is put back', () => {
    const { game } = made();
    put(game, on(1, 0, 2), stepper(1));
    game.takeOff(1, 0);
    expect([game.placed, game.left('step')]).toEqual([[], 1]);
    sound(game);
    game.drop(1);
    expect(game.placed).toEqual([on(1, 0, 2), stepper(1)]);
    game.lift(1, 0);
    expect([game.placed, game.left('step')]).toEqual([[], 1]);
    sound(game);
    game.undo();
    expect(game.placed).toEqual([on(1, 0, 2), stepper(1)]);
    game.move({ hole: 1, tier: 0 }, { hole: 3, tier: 0 });
    expect([game.placed, game.left('step')]).toEqual([[on(3, 0, 2)], 1]);
    sound(game);
  });

  it('keeps ticking where it is moved, and is not moved down', () => {
    const { game } = made();
    put(game, on(1, 0, 2), on(3, 0, 1), stepper(1));
    expect(game.move({ hole: 1, tier: 1 }, { hole: 3, tier: 1 })).toBe(null);
    expect(game.placed).toContainEqual(stepper(3));
    expect(game.move({ hole: 3, tier: 1 }, { hole: 1, tier: 0 })).toBe('stepper low');
    expect(game.placed).toContainEqual(stepper(3));
    sound(game);
  });

  it('is saved and read again, is cleared and undone, and comes back with its level', () => {
    const { game, store } = made();
    put(game, on(1, 0, 2), stepper(1));
    game.restart();
    expect(game.left('step')).toBe(1);
    game.undo();
    expect(game.placed).toEqual([on(1, 0, 2), stepper(1)]);
    game.open('step-chain');
    game.open('step');
    expect(game.placed).toEqual([on(1, 0, 2), stepper(1)]);
    const again = newGame(store.json, CONTENT).game;
    expect(again.placed).toEqual([on(1, 0, 2), stepper(1)]);
    sound(again);
  });

  it('is shown by a hint, which can be followed to the answer', () => {
    const { game } = made();
    expect(game.hint()).toEqual({ do: 'add', part: on(1, 0, 2) });
    put(game, on(1, 0, 2));
    expect(game.hint()).toEqual({ do: 'add', part: stepper(1) });
    put(game, stepper(1));
    expect(game.solved).toBe(true);
  });

  it('has no say in where a 2 goes, where a hint is showing it', () => {
    // a budget of one wheel, which the wheel under the stepper is, so that no other 2 may go on top of it
    const one = plate({ id: 'step-one', tray: { kind: 'budget', par: 1, cap: 1 } });
    const { game } = newGame(null, contentOf([one]));
    put(game, on(1, 0, 2));
    expect(game.hint()).toEqual({ do: 'add', part: stepper(1) });
    expect(game.landing(2, 1)).toBe('none left');
  });

  it('is never offered the other tier', () => {
    const { game } = made();
    expect(game.tiered).toBe(true);
    put(game, on(3, 0, 1), stepper(3));
    game.letGo({ hole: 3, tier: 1 });
    expect(game.offered).toBe(null);
    sound(game);
  });

  it('that goes because its wheel does is not said to have been gold and thrown away', () => {
    const { game, told } = made();
    put(game, on(1, 0, 2), stepper(1));
    game.restart();
    put(game, on(3, 0, 1), stepper(3));
    game.gold = [...game.placed];
    told.length = 0;
    game.lift(3, 0);
    expect(told.filter((t) => t.startsWith('lifted'))).toEqual([
      `lifted ${JSON.stringify(on(3, 0, 1))} gold`,
      `lifted ${JSON.stringify(stepper(3))}`,
    ]);
  });

  it('may go on a wheel that is rusted on, and comes off it', () => {
    const { game } = made('step-rusted');
    expect(game.landing('step', 1)).toBe(1);
    put(game, stepper(1));
    sound(game);
    expect(game.lift(1, 1)).toBe(null);
    expect(game.left('step')).toBe(1);
    sound(game);
  });

  it('leaves the tally as it was, where it is only looked at', () => {
    const tally = new Tally(['step'], memoryStore());
    tally.opened('step');
    tally.lifted(stepper(1));
    tally.placed(stepper(1));
    expect([tally.now.on, tally.now.off]).toEqual([0, 0]);
  });
});

const W = 390,
  H = 844;
const eye = eyeFor(W, H);
type At = [number, number];
const px = (x: number, y: number, z = 0): At => {
  const [u, v] = seenAt(eye, x, y, z);
  return [u * W, v * H];
};
const hole = (game: Game, h: number): At => px(...(holeAt(game.level, h) as At));
const LIFT = px(PLATE.x, PLATE.y)[1] - px(PLATE.x, PLATE.y + UNIT)[1];
const over = (game: Game, h: number): At => {
  const [x, y] = hole(game, h);
  return [x, y + LIFT / 2];
};
const tray = (game: Game, kind: 'step' | 1 | 2): At => {
  const plan = planTray(game.level);
  return px((kind === 'step' ? plan.step! : plan.cells.find((c) => c.size === kind)!).x, TRAY.y);
};
function rig(id = 'step') {
  const g = made(id);
  const hands = new Hands(g.game);
  hands.look(eye, W, H);
  return { ...g, hands };
}
const tap = (hands: Hands, [x, y]: At) => {
  hands.down(1, x, y, true);
  hands.up(1, x, y);
};
const drag = (hands: Hands, from: At, to: At) => {
  hands.down(1, from[0], from[1], true);
  hands.move(1, to[0], to[1]);
  hands.up(1, to[0], to[1]);
};

describe('the hand with a stepper', () => {
  it('drags it from the tray over the rings onto a wheel, drawn as a 2 that ticks', () => {
    const { game, hands } = rig();
    put(game, on(1, 0, 2), on(3, 0, 1));
    hands.down(1, ...tray(game, 'step'), true);
    const [x, y] = over(game, 1);
    hands.move(1, x, y);
    expect(game.held).toEqual({ size: 'step', from: null });
    expect(hands.rings).toEqual([1, 3]);
    expect(hands.held).toMatchObject({ size: 2, ticks: true, tier: 1 });
    expect([hands.over, hands.going]).toEqual([1, 1]);
    expect(hands.links).toEqual(game.links(stepper(1)));
    hands.up(1, x, y);
    expect(game.placed).toContainEqual(stepper(1));
    sound(game);
  });

  it('carries it above the finger as it does a wheel, and on top where it is over nothing', () => {
    const { game, hands } = rig();
    hands.down(1, ...tray(game, 'step'), true);
    hands.move(1, 40, 300);
    const stepped = { ...hands.held! };
    hands.cancel();
    hands.down(1, ...tray(game, 2), true);
    hands.move(1, 40, 300);
    expect(hands.held!.ticks).toBe(false);
    expect([stepped.x, stepped.y]).toEqual([hands.held!.x, hands.held!.y]);
    expect([stepped.tier, hands.held!.tier]).toEqual([1, 0]);
  });

  it('drags it off the plate and into the tray, and off the screen, which puts it back', () => {
    const { game, hands } = rig();
    put(game, on(1, 0, 2), stepper(1));
    hands.down(1, ...hole(game, 1), true);
    hands.move(1, 200, 300);
    hands.up(1, -5, 300);
    expect(game.placed).toContainEqual(stepper(1));
    drag(hands, hole(game, 1), tray(game, 'step'));
    expect(game.placed).toEqual([on(1, 0, 2)]);
    sound(game);
  });

  it('is armed by a tap in the tray and placed by a tap on a wheel, once', () => {
    const { game, hands } = rig();
    put(game, on(1, 0, 2), on(3, 0, 1));
    tap(hands, tray(game, 'step'));
    expect(hands.armed).toBe('step');
    expect(hands.rings).toEqual([1, 3]);
    tap(hands, hole(game, 1));
    expect(game.placed).toContainEqual(stepper(1));
    expect(hands.armed).toBe(null);
    sound(game);
  });

  it('says why where it is tapped onto nothing, and on a budget too', () => {
    const { game, hands } = rig('step-budget');
    tap(hands, tray(game, 'step'));
    tap(hands, hole(game, 3));
    expect([hands.said, game.placed]).toEqual(['nothing under', []]);
    // it stays armed, as a wheel that was refused does
    expect(hands.armed).toBe('step');
    put(game, on(1, 0, 2));
    tap(hands, hole(game, 1));
    expect([hands.armed, game.left('step')]).toEqual([null, 0]);
    sound(game);
  });

  it('refuses a tap on one that is on the plate, and changes nothing', () => {
    const { game, hands, told } = rig();
    put(game, on(1, 0, 2), stepper(1));
    const depth = game.undoDepth;
    told.length = 0;
    tap(hands, hole(game, 1));
    expect([hands.said, game.undoDepth, told]).toEqual(['stepper low', depth, ['refused stepper low']]);
    expect(game.placed).toEqual([on(1, 0, 2), stepper(1)]);
  });

  it('is looked under by a finger held still, and the wheel taken from there takes it to the tray', () => {
    const { game, hands } = rig();
    put(game, on(1, 0, 2), stepper(1));
    hands.down(1, ...hole(game, 1), true);
    for (let f = 0; f < 60; f++) hands.step(DT);
    expect(hands.peek?.hole).toBe(1);
    hands.move(1, 200, 300);
    expect(game.held).toEqual({ size: 2, from: { hole: 1, tier: 0 } });
    expect([game.placed, game.left('step')]).toEqual([[], 1]);
    sound(game);
  });

  it('never takes the stepper for the tray’s 2, nor the other way', () => {
    const { game, hands } = rig();
    put(game, on(1, 0, 2), on(3, 0, 1));
    tap(hands, tray(game, 2));
    expect(hands.armed).toBe(2);
    tap(hands, hole(game, 1));
    // on top of a wheel the tray's 2 goes on as any 2 does, and the stepper is still in the tray
    expect(game.placed).toContainEqual(on(1, 1, 2));
    expect(game.left('step')).toBe(1);
    game.lift(1, 1);
    hands.cancel();
    drag(hands, tray(game, 'step'), over(game, 1));
    expect(wheelsOf(game.placed).filter((p) => p.ticks)).toEqual([stepper(1)]);
    expect([game.left(2), game.left('step')]).toEqual([1, 0]);
    sound(game);
  });

  it('is not armed by a tap where it was in the tray, once it is on the plate', () => {
    const { game, hands } = rig();
    put(game, on(1, 0, 2), stepper(1));
    tap(hands, tray(game, 'step'));
    expect(hands.armed).toBe(null);
    // it is a tap on nothing, as one on any place that is empty is
    tap(hands, tray(game, 2));
    tap(hands, tray(game, 'step'));
    expect(hands.armed).toBe(null);
  });

  it('has no place in the tray to press where the level has none', () => {
    const { game } = rig('no-step');
    expect(planTray(game.level).step).toBe(null);
  });
});

describe('the tray with a stepper in it', () => {
  it('lays it past the biggest wheel and before the chain, the size of a 2, with a cup of its own', () => {
    const { cells, step, chain: coil, cups, cellW } = planTray(CHAINED);
    const big = cells[cells.length - 1];
    expect(step!.x - big.x).toBeCloseTo(cellW, 9);
    expect(coil!.x - step!.x).toBeCloseTo(cellW, 9);
    expect(step!.r).toBeCloseTo(cells.find((c) => c.size === 2)!.r, 9);
    expect(step!.y).toBe(big.y);
    expect(cups.map((c) => c.size)).toEqual([1, 2, 2, 'step', 'chain']);
    expect(cups.find((c) => c.size === 'step')!.x).toBeCloseTo(step!.x, 9);
  });

  it('counts as a thing in a budget’s row, which keeps its cups for the cap', () => {
    const plan = planTray(SPENT);
    expect(plan.step!.x).toBeGreaterThan(plan.cells[3].x);
    expect(plan.cellW).toBeCloseTo(84 / 5, 9);
    expect(plan.cups).toHaveLength(3);
  });

  it('is nowhere on a level that has none', () => {
    const plan = planTray(NONE);
    expect(plan.step).toBe(null);
    expect(plan.cellW).toBe(21);
    expect(plan.cups.map((c) => c.size)).toEqual([1, 2, 2]);
  });
});

const say = (more: Partial<Telling> & { readings?: Reading[] } = {}) =>
  words(
    {
      level: { ...STEP, tells: '' },
      said: null,
      shown: null,
      solved: false,
      spent: 1,
      locked: false,
      offered: null,
      tiered: true,
      reading: (i) => (more.readings ?? ['still'])[i],
      wants: { never: false },
      told: null,
      went: null,
      ...more,
    },
    null,
  );
const crossed = { ...CHAINED, crossed: true };

describe('what is said of a stepper', () => {
  it.each([
    ['stepper low', 'The ticking wheel sits on another'],
    ['nothing under', 'The ticking wheel sits on another'],
    ['no chain on a stepper', 'No chain goes round the ticking wheel'],
    ['stepper full', 'The ticking wheel turns only one'],
  ] as [Refused, string][])('says for %s: %s', (said, line) => {
    expect(say({ said })).toBe(line);
  });

  it('calls the chain a belt where it is one', () => {
    expect(say({ said: 'no chain on a stepper', level: crossed })).toBe('No belt goes round the ticking wheel');
  });

  it.each([
    ['steady', 'Should tick'],
    ['ticking', 'Should not tick'],
    ['often', 'Ticks too often'],
    ['seldom', 'Ticks too seldom'],
  ] as [Reading, string][])('says of a dial that reads %s: %s', (reading, line) => {
    expect(say({ readings: [reading] })).toBe(line);
  });

  it('says it after the dial’s name where there are two', () => {
    const two = readLevel({
      ...STEP,
      dials: [
        { hole: 2, want: { n: 1, d: 2 }, tier: 1, size: 1, beat: { n: 1, d: 1 } },
        { hole: 4, want: { n: 1, d: 2 }, tier: 1, size: 1 },
      ],
    });
    expect(say({ level: two, readings: ['often', 'ticking'] })).toBe(
      'Left dial: ticks too often, right dial: should not tick',
    );
  });

  it.each([
    [1, 'in one jump'],
    [2, 'in two jumps'],
    [3, 'in three jumps'],
    [4, 'in four jumps'],
  ])('says how many jumps a still dial with a beat of %i should go in', (beat, jumps) => {
    const level = { ...STEP, tells: '', dials: [{ ...STEP.dials[0], beat: fraction(beat, 1) }] };
    expect(say({ level })).toBe(`Dial: the same way, half as fast, ${jumps}`);
    const back = { ...level, dials: [{ ...level.dials[0], want: fraction(-1, 1) }] };
    expect(say({ level: back })).toBe(`Dial: the other way, the same speed, ${jumps}`);
  });

  it('says only that it is still of a beat it has no words for', () => {
    for (const beat of [fraction(5, 1), fraction(1, 2), fraction(3, 2)]) {
      const level = { ...STEP, tells: '', dials: [{ ...STEP.dials[0], beat }] };
      expect(say({ level })).toBe('Still');
    }
    const odd = { ...STEP, tells: '', dials: [{ ...STEP.dials[0], want: fraction(7, 5) }] };
    expect(say({ level: odd })).toBe('Still');
  });
});

describe('the room a stepper is given', () => {
  it('keeps room for a 2 on top wherever one may ever go', () => {
    for (const level of [STEP, RUSTED]) {
      const kept = everyWheel(level);
      for (let h = 0; h < level.holes.length; h++)
        for (const size of [1, 2, 3, 4] as const)
          if (!fits(level, [on(h, 0, size)], stepper(h))) expect(kept, `${level.id} ${h}`).toContainEqual(on(h, 1, 2));
    }
  });
});

describe('the rules that hold of a stepper', () => {
  const broken = (id: string, ...pieces: Piece[]) => {
    const { game } = made(id);
    game.placed = pieces;
    return checkInvariants(game).join('\n');
  };

  it('counts it', () => {
    const { game } = made();
    put(game, on(1, 0, 2), stepper(1));
    game.left = ((was) => (kind: Parameters<Game['left']>[0]) => (kind === 'step' ? 1 : was(kind)))(
      game.left.bind(game),
    );
    expect(checkInvariants(game)).toEqual(['1 steppers on the plate, 0 in the hand and 1 left, and the tray holds 1']);
  });

  it('has no more of them than the level', () => {
    expect(broken('step', on(1, 0, 2), stepper(1), on(3, 0, 1), stepper(3))).toContain(
      '2 steppers, and the level has 1',
    );
    // and one in the hand is one of them
    const { game } = made();
    put(game, on(1, 0, 2));
    expect(game.take('step')).toBe(null);
    game.placed = [on(1, 0, 2), stepper(1)];
    expect(checkInvariants(game)).toContain('2 steppers, and the level has 1');
  });

  it('has each on a wheel, and on top', () => {
    expect(broken('step', stepper(1))).toContain('the stepper at hole 1 is on no wheel');
    expect(broken('step', on(1, 0, 2), { ...stepper(3), tier: 0 })).toContain('the stepper at hole 3 is underneath');
  });

  it('has one wheel only in its teeth', () => {
    expect(broken('step', on(1, 0, 2), stepper(1), on(3, 1, 1))).toContain(
      'the stepper at hole 1 has 2 wheels in its teeth',
    );
  });

  /** What is said once what is on in this hole has been put round by so much. */
  const nudged = (game: Game, hole: number, by: number) => {
    const { motion } = game,
      angle = motion.angle.bind(motion);
    motion.angle = (h, tier) => angle(h, tier) + (h === hole && tier === 1 ? by : 0);
    const said = checkInvariants(game);
    motion.angle = angle;
    return said;
  };

  it('has the wheel in its teeth in them, wherever in its jump the two are', () => {
    // the dial's own is a 1 on the first, and a 2 on the other, whose teeth are half as far apart
    const larger = plate({
      holes: [
        [0, 0],
        [0, 3],
        [0, 7],
      ],
      dials: [{ hole: 2, want: { n: 1, d: 4 }, tier: 1, size: 2, beat: { n: 1, d: 1 } }],
      middle: [0, 4],
      tray: { kind: 'parts', sizes: [2] },
    });
    for (const size of [1, 2]) {
      const { game } = size === 1 ? made() : newGame(null, contentOf([larger]));
      put(game, on(1, 0, 2), stepper(1));
      for (let i = 0; i < 400; i++) {
        game.step(DT);
        expect(checkInvariants(game)).toEqual([]);
      }
      // a hundredth of a tooth is let by, and a tenth is not, either way
      const tooth = (Math.PI * 2) / (16 * size);
      expect(nudged(game, 2, 0.005 * tooth)).toEqual([]);
      for (const by of [0.1, -0.1])
        expect(nudged(game, 2, by * tooth)).toEqual([
          `a ${size} at hole 2 tier 1 is 0.10 of a tooth out of its teeth with the stepper at hole 1`,
        ]);
    }
  });

  it('has the wheel in its teeth in them where neither turns, for that one passes no gap', () => {
    // a 2 and the stepper on it, and a 1 in its teeth, all of them away from the spring
    const apart = plate({
      holes: [
        [0, 0],
        [0, 8],
        [4, 3],
        [4, 6],
      ],
      dials: [{ hole: 1, want: { n: 1, d: 2 }, tier: 1, size: 1 }],
      middle: [2, 4],
      tray: { kind: 'parts', sizes: [2, 1] },
    });
    const { game } = newGame(null, contentOf([apart]));
    put(game, on(2, 0, 2), stepper(2), on(3, 1, 1));
    expect(checkInvariants(game)).toEqual([]);
    expect(nudged(game, 3, 0.1 * ((Math.PI * 2) / 16))).toEqual([
      'a 1 at hole 3 tier 1 is 0.10 of a tooth out of its teeth with the stepper at hole 2',
    ]);
  });

  it('has its gap toward one that turns while it does not', () => {
    // the 2 on the spring's turns the 2 over it, which is four from a stepper on a 1 that nothing turns
    const wide = plate({
      holes: [
        [0, 0],
        [0, 3],
        [4, 3],
        [0, 6],
      ],
      dials: [{ hole: 3, want: { n: 1, d: 2 }, tier: 0, size: 1 }],
      middle: [2, 3],
      tray: { kind: 'parts', sizes: [1, 2, 2] },
    });
    const { game } = newGame(null, contentOf([wide]));
    put(game, on(1, 0, 2), on(1, 1, 2), on(2, 0, 1), stepper(2));
    expect(checkInvariants(game)).toEqual([]);
    const said = ['the stepper at hole 2 has not its gap toward a 2 at hole 1 tier 1, which turns'];
    // from the middle of its gap to the first of its teeth is an eighth of a turn less a tooth
    const free = Math.PI / 4 - (Math.PI * 2) / 32;
    for (const way of [1, -1]) {
      for (const off of [-0.02, 0, 0.005]) expect(nudged(game, 2, way * (free + off)), `${off}`).toEqual([]);
      expect(nudged(game, 2, way * (free + 0.02))).toEqual(said);
      // half a turn on is its other gap
      expect(nudged(game, 2, way * Math.PI)).toEqual([]);
    }
  });
});

describe('the test API of a stepper', () => {
  it('reads it back, ticking, with what is left of it', () => {
    const { game, hands } = rig();
    put(game, on(1, 0, 2), stepper(1));
    const api = createApi({
      game,
      frame: () => 0,
      paused: () => true,
      hand: () => hands,
    } as unknown as DebugHost);
    const state = api.state();
    expect(state.stepLeft).toBe(0);
    expect(state.placed).toEqual([on(1, 0, 2), stepper(1)]);
    expect(state.wheels.map((w) => w.ticks)).toEqual([undefined, true]);
    expect(api.answers()[0]).toContainEqual(stepper(1));
    game.restart();
    expect(api.state().stepLeft).toBe(1);
    hands.down(1, ...tray(game, 'step'), true);
    hands.move(1, 200, 300);
    expect(api.hand().held).toMatchObject({ size: 2, ticks: true });
  });
});

describe('the scripts that play it', () => {
  const content = contentOf([STEP, CHAINED, SPENT, RUSTED]);

  it('the fuzzer places it, drags, taps, arms, moves and lifts it, and lifts the wheel from under it', () => {
    const done: Record<string, number> = {},
      happened: Record<string, number> = {};
    for (const seed of [1, 2, 3]) {
      const r = fuzz(seed, 20_000, content);
      expect(r.failure, JSON.stringify(r.failure)).toBe(null);
      for (const [what, n] of Object.entries(r.done)) done[what] = (done[what] ?? 0) + n;
      for (const [what, n] of Object.entries(r.happened)) happened[what] = (happened[what] ?? 0) + n;
    }
    for (const what of ['stepper', 'lift stepper', 'move stepper', 'lift from under', 'stepper hint by hand'])
      expect(done[what], what).toBeGreaterThan(0);
    for (const what of ['stepper taken', 'stepper dropped', 'stepper armed', 'stepper tapped on', 'stepper peeked'])
      expect(happened[what], what).toBeGreaterThan(0);
  });

  it.each([1, 2, 3])('the autopilot puts it on wrongly and rightly from seed %i, breaking no rule', (seed) => {
    const { game, told } = newGame(null, content);
    const pilot = new Autopilot(game, seeded(seed));
    for (let f = 0; f < 60 * 90; f++) {
      pilot.step(DT);
      if (f % 30 === 0) sound(game);
    }
    expect(told.filter((t) => t.startsWith('refused'))).toEqual([]);
    expect(told.filter((t) => t.startsWith('solved')).length).toBeGreaterThan(5);
    expect(told.some((t) => t.startsWith('placed') && t.includes('ticks'))).toBe(true);
  });

  it('the autopilot puts a stepper on wrongly as well as where an answer has it', () => {
    const { game, told } = newGame(null, contentOf([STEP]));
    const pilot = new Autopilot(game, seeded(4));
    for (let f = 0; f < 60 * 600; f++) pilot.step(DT);
    const holes = told.filter((t) => t.startsWith('placed') && t.includes('"ticks":true')).map((t) => t.slice(7));
    expect(new Set(holes).size).toBeGreaterThan(1);
    expect(told.filter((t) => t.startsWith('refused'))).toEqual([]);
  });

  it('the autopilot never takes the place an answer has it in for a wrong one', () => {
    // on the one the wheel it goes on is there from the start, and on the other a wrong one may be put there
    const { game, told } = newGame(null, contentOf([RUSTED, STEP]));
    const right = JSON.stringify(stepper(1));
    const pilot = new Autopilot(game, seeded(4));
    for (let f = 0; f < 60 * 1200; f++) pilot.step(DT);
    const rounds = told.join('\n').split('opened').slice(1, -1);
    expect(rounds.length).toBeGreaterThan(30);
    // as a wrong one it would be put on and taken off again before the answer is played
    for (const round of rounds) expect(round.split(`placed ${right}`)).toHaveLength(2);
  });
});
