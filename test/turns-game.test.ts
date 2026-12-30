/**
 * The game's side of two wheels that tick and take turns: the turn of one, what is saved, told and said of it, the hands, the
 * tray, and what plays it by itself. The rules are held by `turns.test.ts`, and how they turn by `turns-motion.test.ts`.
 */
import { describe, expect, it } from 'vitest';
import { fuzz } from '../scripts/fuzzer';
import { Autopilot } from '../src/autopilot';
import { createApi, type DebugHost } from '../src/debug';
import { Hands } from '../src/drag';
import type { Game } from '../src/game';
import type { Level } from '../src/level';
import { checkInvariants } from '../src/invariants';
import { seeded } from '../src/random';
import type { Part, Piece } from '../src/train';
import { planTray } from '../src/tray';
import { eyeFor, holeAt, seenAt, TIER_Z, TRAY } from '../src/view';
import { words } from '../src/words';
import { DT, newGame, on, play } from './helpers';
import { contentOf, TURN_CONTENT, TURNS } from './plates';

const stepper = (hole: number, faces?: 0 | 1): Part => ({
  hole,
  tier: 1,
  size: 2,
  ticks: true,
  ...(faces !== undefined && { faces }),
});
const UNDER = [on(3, 0, 2), on(4, 0, 2)];
const AT_ONCE = 'Both go at once: tap a ticking wheel to turn it';

/** The fewest pieces with a hole more, so that both steppers go in odd holes and face the same way as they go on. */
const SAME: Level = {
  ...TURNS[0],
  id: 'turns-same',
  holes: [...TURNS[0].holes.slice(0, 4), [-4, 0], TURNS[0].holes[4]],
};

function made(id = 'turns-four', json: string | null = null) {
  const g = newGame(json, TURN_CONTENT);
  g.game.open(id);
  g.told.length = 0;
  return g;
}
const sound = (game: Game) => expect(checkInvariants(game)).toEqual([]);
const put = (game: Game, ...pieces: Piece[]) => {
  for (const piece of pieces) expect(game.place(piece), JSON.stringify(piece)).toBe(null);
};
/** Both on, facing the one way. */
function together() {
  const g = made();
  put(g.game, ...UNDER, stepper(3, 0), stepper(4, 0));
  g.told.length = 0;
  return g;
}

describe('a stepper put on a level with two', () => {
  it('faces as its hole has it, or as it was said to', () => {
    const { game } = made();
    put(game, ...UNDER, stepper(3), stepper(4));
    expect(game.placed.slice(2)).toEqual([stepper(3, 1), stepper(4, 0)]);
    expect([game.solved, game.atOnce, game.left('step'), game.spent]).toEqual([true, false, 0, 2]);
    sound(game);
  });

  it('faces as its new hole has it where it is moved or let go elsewhere, and keeps where it is put back', () => {
    const { game } = made();
    put(game, ...UNDER, stepper(3, 0));
    game.takeOff(3, 1);
    game.drop(3);
    expect(game.placed[2]).toEqual(stepper(3, 0));
    game.takeOff(3, 1);
    game.putBack();
    expect(game.placed[2]).toEqual(stepper(3, 0));
    expect(game.move({ hole: 3, tier: 1 }, { hole: 4, tier: 1 })).toBe(null);
    expect(game.placed[2]).toEqual(stepper(4, 0));
    game.takeOff(4, 1);
    game.drop(3);
    expect(game.placed[2]).toEqual(stepper(3, 1));
    sound(game);
    game.restart();
    put(game, ...UNDER);
    game.take('step');
    game.drop(3);
    expect(game.placed[2]).toEqual(stepper(3, 1));
    sound(game);
  });

  it('takes its new hole’s own where it had been turned from the old one’s', () => {
    const { game } = made();
    put(game, ...UNDER, stepper(3, 0));
    game.hint();
    expect(game.move({ hole: 3, tier: 1 }, { hole: 4, tier: 1 })).toBe(null);
    expect(game.placed[2]).toEqual(stepper(4, 0));
    game.takeOff(4, 1);
    game.drop(3);
    expect(game.placed[2]).toEqual(stepper(3, 1));
    expect(game.move({ hole: 3, tier: 1 }, { hole: 4, tier: 1 })).toBe(null);
    expect(game.placed[2]).toEqual(stepper(4, 0));
  });

  it('has no way it faces on a level with one', () => {
    const { game } = newGame(null, contentOf([{ ...TURNS[0], steps: 1 }]));
    put(game, on(3, 0, 2), stepper(3, 1));
    expect(game.placed[1]).toEqual(stepper(3));
    expect(game.face(3)).toBe(false);
    expect(game.placed[1]).toEqual(stepper(3));
    sound(game);
  });

  it('is counted to two', () => {
    const { game } = made();
    expect(game.left('step')).toBe(2);
    put(game, ...UNDER, stepper(3));
    expect(game.left('step')).toBe(1);
    game.take('step');
    expect(game.left('step')).toBe(0);
    sound(game);
  });
});

describe('the turn of one', () => {
  it('is one thing to undo, asks whether it is solved, and is told', () => {
    const { game, told } = together();
    expect([game.solved, game.atOnce]).toEqual([false, true]);
    const depth = game.undoDepth;
    expect(game.face(4)).toBe(true);
    expect([game.placed[3], game.solved, game.atOnce, game.undoDepth]).toEqual([stepper(4, 1), true, false, depth + 1]);
    expect(told).toEqual(['faced 4', 'solved turns-four 2 true']);
    expect(game.progress.save.solved['turns-four']).toBe(2);
    sound(game);
    told.length = 0;
    game.undo();
    expect([game.placed[3], game.solved, game.atOnce]).toEqual([stepper(4, 0), false, true]);
    expect(told[0]).toBe('faced 4');
    sound(game);
  });

  it('may be done to a plate that is solved, which then is not, and costs nothing', () => {
    const { game, told } = made();
    put(game, ...UNDER, stepper(3), stepper(4));
    told.length = 0;
    expect(game.face(3)).toBe(true);
    expect([game.solved, game.atOnce, game.spent]).toEqual([false, true, 2]);
    // a dead end, with everything in the answer to keep
    expect(game.gold).toHaveLength(4);
    expect(told).toEqual(['faced 3', 'ended 4']);
    sound(game);
  });

  it('takes back what was said of the last thing that would not go on', () => {
    const { game } = together();
    expect(game.place(on(0, 0, 2))).not.toBe(null);
    expect(words(game, null)).not.toBe(AT_ONCE);
    game.face(4);
    game.face(4);
    expect(words(game, null)).toBe(AT_ONCE);
  });

  it('is refused where there is none, and changes nothing', () => {
    const { game, told } = together();
    const [was, depth] = [game.placed, game.undoDepth];
    game.hint();
    for (const hole of [0, 1, 2, 9]) expect(game.face(hole)).toBe(false);
    expect([game.placed, game.undoDepth, told, game.shown?.do]).toEqual([was, depth, [], 'turn']);
    // nor is what is in the hand put back for one that is not there
    game.takeOff(3, 1);
    expect(game.face(9)).toBe(false);
    expect(game.held).not.toBeNull();
    expect(game.face(3)).toBe(true);
    expect([game.held, game.placed.length]).toEqual([null, 4]);
    sound(game);
  });

  it('clears the hint that was shown, which is followed by it', () => {
    const { game } = together();
    expect(game.hint()).toEqual({ do: 'turn', part: stepper(4, 0) });
    game.face(4);
    expect([game.shown, game.solved, game.hint()]).toEqual([null, true, null]);
  });

  it('is kept in the save, and read again', () => {
    const { game, store } = together();
    expect(game.progress.save.plates['turns-four']).toContainEqual(['step', 3, 0]);
    const again = newGame(store.json, TURN_CONTENT).game;
    expect([again.placed, again.atOnce, again.gold.length]).toEqual([game.placed, true, 4]);
    sound(again);
  });

  it('takes the hole’s own from a save that says none, or what is no way to face', () => {
    const save = {
      at: 'turns-four',
      plates: {
        'turns-four': [
          [3, 0, 2],
          [4, 0, 2],
          ['step', 3],
          ['step', 4, 5],
        ],
      },
    };
    const { game } = newGame(JSON.stringify(save), TURN_CONTENT);
    expect(game.placed.slice(2)).toEqual([stepper(3, 1), stepper(4, 0)]);
    sound(game);
  });
});

describe('the line', () => {
  it('says that both go at once, before anything of the dead end', () => {
    const { game } = together();
    play(game, 60);
    expect(game.told).toBe('some');
    expect(words(game, null)).toBe(AT_ONCE);
    game.face(3);
    expect(words(game, null)).toBe('Solved');
  });

  it('is a dead end with a wheel to spare and somewhere for it to go, as much as with none', () => {
    const spare: Level = {
      ...TURNS[0],
      id: 'turns-spare',
      holes: [...TURNS[0].holes, [3, 0]],
      tray: { kind: 'parts', sizes: [2, 2, 1] },
    };
    const { game } = newGame(null, contentOf([spare]));
    put(game, ...UNDER, stepper(3, 0), stepper(4, 0));
    play(game, 60);
    expect([game.atOnce, game.told, game.gold.length]).toEqual([true, 'some', 4]);
  });

  it('says the same of the hint to turn one, and nothing of it with a wheel in the hand or one right', () => {
    const { game } = together();
    game.hint();
    expect(words(game, null)).toBe(AT_ONCE);
    game.takeOff(3, 1);
    expect(game.atOnce).toBe(false);
    game.putBack();
    expect(game.atOnce).toBe(true);
    game.lift(3, 1);
    expect([game.atOnce, words(game, null) === AT_ONCE]).toEqual([false, false]);
  });

  it('says why a wheel would be in the teeth of two', () => {
    const { game } = made();
    game.refuse('two steppers');
    expect(words(game, null)).toBe('No wheel is turned by two of those');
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
const hole = (game: Game, h: number): At => px(...holeAt(game.level, h), TIER_Z[1]);
const tap = (hands: Hands, [x, y]: At) => {
  hands.down(1, x, y, true);
  hands.up(1, x, y);
};
function rig() {
  const g = together();
  const hands = new Hands(g.game);
  hands.look(eye, W, H);
  return { ...g, hands };
}

describe('the hand', () => {
  it('turns one with a tap', () => {
    const { game, hands } = rig();
    tap(hands, hole(game, 4));
    expect([game.placed[3], game.solved, hands.said]).toEqual([stepper(4, 1), true, null]);
    tap(hands, hole(game, 4));
    expect([game.placed[3], game.solved]).toEqual([stepper(4, 0), false]);
    sound(game);
  });

  it('says why with a wheel armed, and turns nothing', () => {
    const { game, hands } = rig();
    game.lift(3, 1);
    game.lift(3, 0);
    const step = planTray(game.level).step!;
    tap(hands, px(step.x, TRAY.y));
    expect(hands.armed).toBe('step');
    const faced = game.placed.find((p) => 'ticks' in p);
    tap(hands, hole(game, 4));
    expect(game.placed.find((p) => 'ticks' in p)).toEqual(faced);
    sound(game);
  });

  it('has a tray with a cup for each of two, in one cell', () => {
    const one = planTray({ ...TURNS[0], steps: 1 }),
      two = planTray(TURNS[0]);
    expect(two.step).toEqual(one.step);
    const cups = two.cups.filter((c) => c.size === 'step');
    expect(cups.map((c) => +(c.x - two.step!.x).toFixed(9))).toEqual([-2.2, 2.2]);
    expect(one.cups.filter((c) => c.size === 'step').map((c) => c.x)).toEqual([one.step!.x]);
    // and a chain past them in the next cell, however many there are
    const [chained, single] = [planTray(TURNS[2]), planTray({ ...TURNS[2], steps: 1 })];
    expect(chained.chain).toEqual(single.chain);
  });
});

describe('what plays it', () => {
  it('is the debug API, which turns one and says how each faces', () => {
    const { game } = together();
    const api = createApi({ game, frame: () => 0, paused: () => true } as unknown as DebugHost);
    expect(api.state().placed).toContainEqual(stepper(3, 0));
    expect(api.face(3)).toBe(true);
    expect(api.state().placed).toContainEqual(stepper(3, 1));
    expect(api.face(9)).toBe(false);
  });

  it.each([1, 2, 3])('is the autopilot from seed %i, which solves them and breaks no rule', (seed) => {
    const { game, told } = newGame(null, TURN_CONTENT);
    const pilot = new Autopilot(game, seeded(seed));
    for (let f = 0; f < 60 * 120; f++) {
      pilot.step(DT);
      if (f % 30 === 0) sound(game);
    }
    expect(told.filter((t) => t.startsWith('refused'))).toEqual([]);
    expect(told.filter((t) => t.startsWith('solved')).length).toBeGreaterThan(5);
  });

  it('is the autopilot turning one where the answer leaves them together', () => {
    const { game, told } = newGame(null, contentOf([SAME]));
    const pilot = new Autopilot(game, seeded(1));
    for (let f = 0; f < 60 * 120; f++) {
      pilot.step(DT);
      if (f % 30 === 0) sound(game);
    }
    expect(told.filter((t) => t.startsWith('faced')).length).toBeGreaterThan(5);
    expect(told.filter((t) => t.startsWith('solved')).length).toBeGreaterThan(5);
  });

  it('is the fuzzer, which turns one by the call, by a tap and by a hint', { timeout: 120_000 }, () => {
    const done: Record<string, number> = {},
      happened: Record<string, number> = {};
    for (const seed of [1, 2, 3, 4]) {
      const r = fuzz(seed, 20_000, contentOf([...TURNS, SAME]));
      expect(r.failure, JSON.stringify(r.failure)).toBe(null);
      for (const [what, n] of Object.entries(r.done)) done[what] = (done[what] ?? 0) + n;
      for (const [what, n] of Object.entries(r.happened)) happened[what] = (happened[what] ?? 0) + n;
    }
    for (const what of ['face', 'tap to turn', 'stepper hint turned']) expect(done[what], what).toBeGreaterThan(0);
    expect(happened['stepper faced']).toBeGreaterThan(0);
  });
});
