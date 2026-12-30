/** The hands: what a press is on, and what a finger or a mouse does from there, on the screen it is on. */
import { describe, expect, it } from 'vitest';
import { Hands } from '../src/drag';
import type { Game, Kind } from '../src/game';
import { checkInvariants } from '../src/invariants';
import { readLevel, type Level, type Size } from '../src/level';
import { LEVELS } from '../src/levels';
import { chainsOf, isChain, runs, same, wheelsOf, type Chain, type Piece } from '../src/train';
import { planTray } from '../src/tray';
import {
  DIAL_Z,
  HELD_Z,
  PLATE,
  TIER_Z,
  TRAY,
  UNIT,
  eyeFor,
  holeAt,
  inFront,
  leaned,
  pointAt,
  seenAt,
} from '../src/view';
import { chain, newGame, on, play } from './helpers';
import { contentOf, level, PLATES, waitingOn } from './plates';

const W = 390,
  H = 844;
const eye = eyeFor(W, H);
type At = [number, number];

/** Three holes with nothing in them, a wheel of each of three sizes, and the dial up out of the way of them all. */
const FREE = readLevel({
  id: 'free',
  name: 'Free',
  holes: [
    [0, 0],
    [3, 4],
    [3, 0],
    [0, 4],
    [0, 7],
  ],
  dials: [{ hole: 4, want: { n: 1, d: 6 }, tier: 0, size: 1 }],
  middle: [2, 3.3],
  tray: { kind: 'parts', sizes: [1, 2, 3] },
});
/** A budget that is spent when each of its free holes has two wheels. */
const SIX: Level = { ...level('your-own-way'), id: 'six', tray: { kind: 'budget', par: 4, cap: 6 } };
/** The same with the 3 it has lost, and with a 2 lost that it has one of. */
const SHY: Level = { ...FREE, id: 'shy', tray: { kind: 'parts', sizes: [1, 2], lost: 3 } };
const SPARE: Level = { ...FREE, id: 'spare', tray: { kind: 'parts', sizes: [1, 2, 3], lost: 2 } };
/** The levels there are, and the tests' own plates. */
const EVERY: readonly Level[] = [...LEVELS, ...PLATES];
/** Those with a wheel in the tray: one of them has only a chain. */
const WHEELED = EVERY.filter((l) => planTray(l).cells.length > 0);
/** The first cell of a tray with a wheel in it: the first there is may be the empty place of one that is missing. */
const stocked = ({ tray, ...level }: Level) =>
  planTray({ tray, ...level }).cells.find((c) => tray.kind === 'budget' || tray.sizes.includes(c.size))!;
const CONTENT = contentOf([FREE, SIX, SHY, SPARE, ...EVERY]);

function rig(id = 'free') {
  const made = newGame(null, CONTENT);
  made.game.open(id);
  const hands = new Hands(made.game);
  hands.look(eye, W, H);
  return { ...made, hands };
}

/** The hands on a level that is a test's own. */
function rusty(level: Level) {
  const made = newGame(null, { levels: [level], answers: {} });
  const hands = new Hands(made.game);
  hands.look(eye, W, H);
  return { ...made, hands };
}

/** Where on the screen a point of the world is. */
const px = (x: number, y: number, z = 0): At => {
  const [u, v] = seenAt(eye, x, y, z);
  return [u * W, v * H];
};
const hole = (g: Game, h: number, z = 0) => px(...(holeAt(g.level, h) as At), z);
const cell = (g: Game, size: Size): At => {
  const c = planTray(g.level).cells.find((c) => c.size === size)!;
  return px(c.x, TRAY.y);
};
/** How far above a finger the wheel it carries is drawn on this screen: a size's worth, since that is under 40 pixels. */
const LIFT = px(PLATE.x, PLATE.y)[1] - px(PLATE.x, PLATE.y + UNIT)[1];
/** Where a finger aims truest at a hole: under it by half the lift, so that the hole lies between it and the wheel. */
const over = (g: Game, h: number): At => {
  const [x, y] = hole(g, h);
  return [x, y + LIFT / 2];
};
const tap = (hands: Hands, [x, y]: At, touch = true) => {
  hands.down(1, x, y, touch);
  hands.up(1, x, y);
};
const drag = (hands: Hands, from: At, to: At, touch = true) => {
  hands.down(1, from[0], from[1], touch);
  hands.move(1, to[0], to[1]);
  hands.up(1, to[0], to[1]);
};
const wait = (hands: Hands, seconds: number) => {
  for (let f = 0; f < Math.round(seconds * 60); f++) hands.step(1 / 60);
};
const sound = (g: Game) => expect(checkInvariants(g)).toEqual([]);

/** A 2 and a 1 on the second hole. */
const stack = () => {
  const r = rig();
  r.game.place(on(2, 0, 2));
  r.game.place(on(2, 1, 1));
  return r;
};

describe('a drag from the tray', () => {
  it('takes the wheel past 8 pixels for a finger, and draws it a size’s worth above it', () => {
    const { game, hands } = rig();
    const [x, y] = cell(game, 2);
    hands.down(1, x, y, true);
    hands.move(1, x + 8, y);
    expect(game.held).toBe(null);
    hands.move(1, x + 9, y);
    expect(game.held).toEqual({ size: 2, from: null });
    const [u, v] = [(x + 9) / W, (y - LIFT) / H];
    const [wx, wy] = pointAt(eye, u, v, HELD_Z);
    expect(hands.held).toMatchObject({ size: 2, tier: 0 });
    expect(hands.held!.x).toBeCloseTo(wx, 9);
    expect(hands.held!.y).toBeCloseTo(wy, 9);
  });

  it('takes it past 4 pixels for a mouse, and draws it under the pointer', () => {
    const { game, hands } = rig();
    const [x, y] = cell(game, 2);
    hands.down(1, x, y, false);
    hands.move(1, x + 4, y);
    expect(game.held).toBe(null);
    hands.move(1, x + 5, y);
    expect(game.held).not.toBe(null);
    const [wx, wy] = pointAt(eye, (x + 5) / W, y / H, HELD_Z);
    expect(hands.held!.x).toBeCloseTo(wx, 9);
    expect(hands.held!.y).toBeCloseTo(wy, 9);
  });

  it('lights the holes it would go in, and draws it over the one it aims at', () => {
    const { game, hands } = rig();
    hands.down(1, ...cell(game, 2), true);
    hands.move(1, ...over(game, 2));
    expect(hands.rings).toEqual([1, 2, 3].filter((h) => typeof game.landing(2, h) === 'number'));
    expect(hands.rings.length).toBeGreaterThan(0);
    const [hx, hy] = holeAt(game.level, 2);
    const p = inFront(eye, hx, hy, TIER_Z[0], HELD_Z);
    expect(hands.held!.x).toBeCloseTo(p.x, 9);
    expect(hands.held!.y).toBeCloseTo(p.y, 9);
    hands.up(1, ...over(game, 2));
    expect(game.placed).toEqual([on(2, 0, 2)]);
    expect(hands.held).toBe(null);
    expect(hands.rings).toEqual([]);
    sound(game);
  });

  it('draws it where the finger has it over a hole it does not fit, and says why when let go there', () => {
    const { game, hands } = rig();
    game.place(on(2, 0, 2));
    game.place(on(2, 1, 1));
    const to = over(game, 2);
    hands.down(1, ...cell(game, 3), true);
    hands.move(1, ...to);
    const [wx, wy] = pointAt(eye, to[0] / W, (to[1] - LIFT) / H, HELD_Z);
    expect(hands.held!.x).toBeCloseTo(wx, 9);
    expect(hands.held!.y).toBeCloseTo(wy, 9);
    hands.up(1, ...to);
    expect(hands.said).toBe('taken');
    expect(game.placed).toHaveLength(2);
    expect(game.left(3)).toBe(1);
    hands.down(1, 5, 5, true);
    expect(hands.said).toBe(null);
  });

  it('puts it back where it is let go on no hole', () => {
    const { game, hands } = rig();
    drag(hands, cell(game, 2), [10, 300]);
    expect(game.held).toBe(null);
    expect(game.placed).toEqual([]);
    expect(hands.said).toBe(null);
  });

  it('takes nothing from a size there is none of', () => {
    const { game, hands } = rig();
    game.place(on(2, 0, 2));
    drag(hands, cell(game, 2), over(game, 1));
    expect(game.placed).toEqual([on(2, 0, 2)]);
  });

  it('takes the whole cell for the wheel in it', () => {
    const { game } = rig();
    const c = planTray(game.level).cells[0];
    for (const [dx, dy] of [
      [-0.49, -0.49],
      [0.49, 0.49],
    ]) {
      const { game: g, hands } = rig();
      tap(hands, px(c.x + dx * planTray(game.level).cellW, TRAY.y + dy * TRAY.h));
      expect(hands.armed).toBe(c.size);
      expect(g.held).toBe(null);
    }
  });
});

describe('the empty place in the tray', () => {
  /** Where the outline is, or the middle of its cell, which is the same for one the tray has none of. */
  const gap = (g: Game): At => px(planTray(g.level).lost!.x, TRAY.y);

  it('takes nothing when it is dragged from, says that the wheel is missing, and turns nothing', () => {
    const { game, hands } = rig('shy');
    hands.down(1, ...gap(game), true);
    hands.move(1, ...over(game, 1));
    expect(game.held).toBe(null);
    expect(hands.held).toBe(null);
    expect(hands.rings).toEqual([]);
    expect(hands.said).toBe('missing');
    expect(hands.turn).toBe(null);
    hands.up(1, ...over(game, 1));
    expect(game.placed).toEqual([]);
    sound(game);
  });

  it('says so of a tap, by finger and by mouse, and of a tap on a size that is used up where one is lost', () => {
    for (const touch of [true, false]) {
      const { game, hands } = rig('shy');
      tap(hands, gap(game), touch);
      expect(hands.said).toBe('missing');
      expect(hands.armed).toBe(null);
      expect(game.placed).toEqual([]);
    }
    const { game, hands } = rig('spare');
    // the one there is comes up as any does, from its own cell, and then the place is empty
    drag(hands, cell(game, 2), over(game, 1));
    expect(game.placed).toEqual([on(1, 0, 2)]);
    tap(hands, cell(game, 2));
    expect(hands.said).toBe('missing');
    expect(hands.armed).toBe(null);
    game.restart();
    tap(hands, cell(game, 2));
    expect(hands.armed).toBe(2);
  });

  it('leaves what is armed as a press on an empty part of the tray does', () => {
    const { game, hands } = rig('shy');
    tap(hands, cell(game, 1));
    drag(hands, gap(game), over(game, 1));
    expect(hands.armed).toBe(1);
    tap(hands, gap(game));
    expect(hands.armed).toBe(null);
    expect(game.placed).toEqual([]);
  });

  it('is nothing on a level that has lost nothing', () => {
    const { game, hands } = rig();
    game.place(on(1, 0, 2));
    tap(hands, cell(game, 2));
    expect(hands.said).toBe(null);
  });
});

/** What a player does and the first tests did not: they let the wheel go with it just over the hole, as nobody does. */
describe('letting go where it is seen to go', () => {
  const near = (g: Game, h: number, sizes: number, up = 0): At => {
    const [x, y] = holeAt(g.level, h);
    const [a, b] = px(x + sizes * UNIT, y);
    return [a, b + up];
  };

  it('takes a finger on the hole itself, on every hole of every level', () => {
    for (const level of WHEELED) {
      const { game, hands } = rig(level.id);
      const size = stocked(level).size;
      for (let h = 1; h < level.holes.length; h++) {
        if (typeof game.landing(size, h) !== 'number') continue;
        drag(hands, cell(game, size), hole(game, h));
        expect(game.placed, `${level.id}: hole ${h}`).toMatchObject([{ hole: h, size }]);
        game.restart();
      }
    }
  });

  it('takes a finger that has the wheel itself over the hole, on every hole of every level', () => {
    for (const level of WHEELED) {
      const { game, hands } = rig(level.id);
      const size = stocked(level).size;
      for (let h = 1; h < level.holes.length; h++) {
        if (typeof game.landing(size, h) !== 'number') continue;
        const [x, y] = hole(game, h);
        drag(hands, cell(game, size), [x, y + LIFT]);
        expect(game.placed, `${level.id}: hole ${h}`).toMatchObject([{ hole: h, size }]);
        game.restart();
      }
    }
  });

  it('takes a finger on the hole on a small screen, on its side, and on a tablet', () => {
    for (const [w, h] of [
      [320, 568],
      [844, 390],
      [768, 1024],
    ]) {
      const wide = eyeFor(w, h);
      const at = (x: number, y: number): At => {
        const [u, v] = seenAt(wide, x, y);
        return [u * w, v * h];
      };
      for (const id of ['turn-back', 'nothing-obvious']) {
        const { game, hands } = rig(id);
        hands.look(wide, w, h);
        for (let k = 1; k < game.level.holes.length; k++) {
          if (typeof game.landing(1, k) !== 'number') continue;
          const c = planTray(game.level).cells.find((c) => c.size === 1)!;
          drag(hands, at(c.x, TRAY.y), at(...(holeAt(game.level, k) as At)));
          expect(game.placed, `${id} at ${w}x${h}: hole ${k}`).toMatchObject([{ hole: k }]);
          game.restart();
        }
      }
    }
  });

  it('draws the wheel no more than 40 pixels above the finger, however big the screen', () => {
    const { hands, game } = rig();
    const big = eyeFor(1536, 2048);
    hands.look(big, 1536, 2048);
    const c = planTray(game.level).cells[0];
    const [u, v] = seenAt(big, c.x, TRAY.y);
    hands.down(1, u * 1536, v * 2048, true);
    hands.move(1, 60, 60);
    const [wx, wy] = pointAt(big, 60 / 1536, 20 / 2048, HELD_Z);
    expect(hands.held!.x).toBeCloseTo(wx, 9);
    expect(hands.held!.y).toBeCloseTo(wy, 9);
  });

  it('keeps a wheel over its hole through a slip as the button comes up', () => {
    const { game, hands } = rig();
    hands.down(1, ...cell(game, 2), false);
    hands.move(1, ...near(game, 1, 1.15));
    expect(hands.over).toBe(1);
    hands.up(1, ...near(game, 1, 1.35));
    expect(game.placed).toEqual([on(1, 0, 2)]);
  });

  it('goes where it was last seen, however the hand slips as it lets go', () => {
    // kept over the hole by a hair, and slipping out of its keeping
    const { game, hands } = rig();
    hands.down(1, ...cell(game, 2), false);
    hands.move(1, ...near(game, 1, 1.15));
    hands.move(1, ...near(game, 1, 1.39));
    expect(hands.over).toBe(1);
    hands.up(1, ...near(game, 1, 1.41));
    expect(game.placed).toEqual([on(1, 0, 2)]);
    // and seen in the hand by a hair, and slipping into reach
    const other = rig();
    other.hands.down(1, ...cell(other.game, 2), false);
    other.hands.move(1, ...near(other.game, 1, 1.21));
    expect(other.hands.over).toBe(null);
    other.hands.up(1, ...near(other.game, 1, 1.19));
    expect(other.game.placed).toEqual([]);
    expect(other.game.held).toBe(null);
  });

  it('shows the tier it goes to, and every wheel it would turn there, for as long as it is over a hole', () => {
    // the level this was asked for on: the 2 goes above, where it meets a 1 and the dial's 2, and not below with one
    const { game, hands } = rig('up-and-over');
    game.place(on(3, 0, 1));
    game.place(on(3, 1, 1));
    expect([hands.going, hands.links]).toEqual([null, []]);
    hands.down(1, ...cell(game, 2), false);
    hands.move(1, ...px(PLATE.x, TRAY.y + 60));
    expect([hands.going, hands.links], 'over no hole').toEqual([null, []]);
    hands.move(1, ...hole(game, 4));
    expect(hands.going).toBe(1);
    expect(hands.links).toMatchObject([on(1, 1, 2), on(3, 1, 1)]);
    hands.move(1, ...px(PLATE.x, TRAY.y + 60));
    expect([hands.going, hands.links], 'away from it again').toEqual([null, []]);
    hands.move(1, ...hole(game, 4));
    hands.up(1, ...hole(game, 4));
    expect([hands.going, hands.links], 'let go').toEqual([null, []]);
    expect(game.placed).toContainEqual(on(4, 1, 2));
    expect(game.solved).toBe(true);
    // taken off, it is over the hole it came from, and shown as it was there
    hands.down(1, ...hole(game, 4, TIER_Z[1]), false);
    hands.move(1, hole(game, 4, TIER_Z[1])[0] + 8, hole(game, 4, TIER_Z[1])[1]);
    expect([hands.going, hands.links.length]).toEqual([1, 2]);
    hands.cancel();
    expect([hands.going, hands.links]).toEqual([null, []]);
    sound(game);
  });

  it('offers the other tier of one let go or put on by a tap, and the tap takes it there', () => {
    const { game, hands } = rig('up-and-over');
    drag(hands, cell(game, 1), hole(game, 3), false);
    expect(game.placed).toEqual([on(3, 0, 1)]);
    expect(game.offered).toEqual(on(3, 1, 1));
    tap(hands, hole(game, 3), false);
    expect(game.placed).toEqual([on(3, 1, 1)]);
    expect(game.offered).toBe(null);
    tap(hands, cell(game, 1), false);
    tap(hands, hole(game, 2), false);
    expect(game.placed).toContainEqual(on(2, 0, 1));
    expect(game.offered).toEqual(on(2, 1, 1));
    // where it does not go on there is nothing to offer
    tap(hands, cell(game, 2), false);
    tap(hands, hole(game, 0), false);
    expect(game.offered).toBe(null);
  });

  it('goes where it was last seen, where nobody heard where it was let go', () => {
    const { game, hands } = rig();
    hands.down(1, ...cell(game, 2), false);
    hands.move(1, ...hole(game, 2));
    // a pointer that has nothing is nobody's
    hands.gone(2);
    expect(game.held).not.toBe(null);
    hands.gone(1);
    expect([game.held, game.placed]).toEqual([null, [on(2, 0, 2)]]);
    hands.gone(1);
    expect(game.placed).toEqual([on(2, 0, 2)]);
    // back to the tray, and as a tap where it has not moved
    hands.down(1, ...hole(game, 2), false);
    hands.move(1, ...cell(game, 2));
    hands.gone(1);
    expect(game.placed).toEqual([]);
    hands.down(1, ...cell(game, 2), false);
    hands.gone(1);
    expect(hands.armed).toBe(2);
    // and last seen off the screen, it is put back
    hands.down(1, ...cell(game, 3), false);
    hands.move(1, -5, 100);
    hands.gone(1);
    expect([game.held, game.placed]).toEqual([null, []]);
    sound(game);
  });

  it('goes where it is let go, where that is further from where it was last seen than a slip', () => {
    const { game, hands } = rig();
    hands.down(1, ...cell(game, 1), true);
    hands.move(1, W / 2, H * 0.6);
    hands.up(1, ...over(game, 2));
    expect(game.placed.map((p) => !isChain(p) && p.hole)).toEqual([2]);
  });

  it('does not go to a hole from as far as it is kept over one, and is let go of beyond that', () => {
    const { game, hands } = rig();
    hands.down(1, ...cell(game, 2), false);
    hands.move(1, ...near(game, 1, -1.35));
    expect(hands.over).toBe(null);
    hands.move(1, ...near(game, 1, -1.15));
    expect(hands.over).toBe(1);
    hands.move(1, ...near(game, 1, -1.45));
    expect(hands.over).toBe(null);
    hands.up(1, ...near(game, 1, -1.45));
    expect(game.placed).toEqual([]);
  });

  it('goes to another hole once that is clearly the nearer, and not for a slip between the two', () => {
    const { game, hands } = rig('turn-back');
    const [ax, ay] = holeAt(game.level, 1),
      [bx, by] = holeAt(game.level, 2);
    const along = (t: number): At => px(ax + (bx - ax) * t, ay + (by - ay) * t);
    hands.down(1, ...cell(game, 1), false);
    for (const [t, over] of [
      [0, 1],
      [0.53, 1],
      [0.6, 2],
      [0.47, 2],
      [0.4, 1],
    ]) {
      hands.move(1, ...along(t));
      expect(hands.over, `at ${t}`).toBe(over);
    }
  });

  it('is over nothing where it does not fit, and starts afresh with the next wheel', () => {
    const { game, hands } = stack();
    hands.down(1, ...cell(game, 3), false);
    hands.move(1, ...hole(game, 2));
    expect(hands.over).toBe(null);
    hands.move(1, ...near(game, 1, 0));
    const first = hands.over;
    hands.cancel();
    expect(hands.over).toBe(null);
    expect([null, 1]).toContain(first);
  });

  it('goes back to the tray from any hole of any level, wherever on the tray it is let go', () => {
    for (const level of WHEELED)
      for (const touch of [true, false]) {
        const { game, hands } = rig(level.id);
        const size = stocked(level).size;
        for (let h = 1; h < level.holes.length; h++) {
          const tier = game.landing(size, h);
          if (typeof tier !== 'number') continue;
          for (const dx of [-0.49, 0, 0.49])
            for (const dy of [-0.49, 0, 0.49]) {
              game.place(on(h, tier, size));
              const to = px(TRAY.x + dx * TRAY.w, TRAY.y + dy * TRAY.h);
              drag(hands, hole(game, h, TIER_Z[tier]), to, touch);
              expect(game.placed, `${level.id}: hole ${h} to ${dx}, ${dy}`).toEqual([]);
              expect(hands.said).toBe(null);
            }
        }
      }
  });
});

describe('a drag from the plate', () => {
  it('takes the wheel off to the tray, as one thing to undo', () => {
    const { game, hands } = rig();
    game.place(on(2, 0, 2));
    drag(hands, hole(game, 2), [10, 700]);
    expect(game.placed).toEqual([]);
    game.undo();
    expect(game.placed).toEqual([on(2, 0, 2)]);
  });

  it('moves it to another hole', () => {
    const { game, hands } = rig();
    game.place(on(2, 0, 2));
    drag(hands, hole(game, 2), over(game, 3));
    expect(game.placed).toEqual([on(3, 0, 2)]);
  });

  it('keeps the tier it had over the hole it came from', () => {
    const { game, hands } = stack();
    game.lift(2, 0);
    hands.down(1, ...hole(game, 2, TIER_Z[1]), true);
    hands.move(1, ...over(game, 2));
    expect(hands.rings).toContain(2);
    expect(hands.held!.tier).toBe(1);
    hands.up(1, ...over(game, 2));
    expect(game.placed).toEqual([on(2, 1, 1)]);
  });

  it('takes the wheel whose disc is under the finger, away from its hole, and the upper one of two there', () => {
    const { game, hands } = rig();
    game.place(on(1, 1, 3));
    const [x, y] = holeAt(game.level, 1);
    const off = px(x - 2.5 * UNIT, y, TIER_Z[1]);
    hands.down(1, ...off, true);
    hands.move(1, off[0], off[1] + 20);
    expect(game.held).toEqual({ size: 3, from: { hole: 1, tier: 1 } });
  });

  it("never takes the spring's wheel or a dial's, and says that it stays, once and as it is pulled at", () => {
    for (const h of [0, 4]) {
      const { game, hands, told } = rig();
      hands.down(1, ...hole(game, h, TIER_Z[0]), true);
      expect(hands.said).toBe(null);
      hands.move(1, ...over(game, 1));
      hands.move(1, ...over(game, 2));
      expect([hands.said, game.said, game.held, hands.held]).toEqual(['stays', 'stays', null, null]);
      hands.up(1, ...over(game, 2));
      expect(told.filter((t) => t.startsWith('refused'))).toEqual(['refused stays']);
      expect([game.placed, game.undoDepth]).toEqual([[], 0]);
    }
  });

  it("takes a dial's for what it is anywhere on its disc, and not a wheel that is under it", () => {
    // an upper 3 over most of the plate, with a 2 on the hole beside it
    const { game, hands } = rig('four-holes');
    game.place(on(2, 0, 2));
    const [x, y] = holeAt(game.level, 1);
    const off = px(x - 2.5 * UNIT, y, TIER_Z[1]);
    drag(hands, off, [10, 700]);
    expect(hands.said).toBe('stays');
    expect(game.placed).toEqual([on(2, 0, 2)]);
  });
});

describe('a tap', () => {
  /** The middle of a target and 22 pixels each way from it: 44 across, which is the least a finger is sure of. */
  const round = ([x, y]: At): At[] => [
    [x - 22, y],
    [x + 22, y],
    [x, y - 22],
    [x, y + 22],
  ];

  // The browser taps two levels of each chapter so, and says of every one that these are the places its page has them.
  it('is on each cell of the tray for 22 pixels each way from its middle, on every level', () => {
    for (const level of EVERY) {
      const { game, hands } = rig(level.id);
      const { cells, step, chain: coil } = planTray(level);
      const targets: { kind: Kind; x: number }[] = [
        ...cells.map(({ size, x }) => ({ kind: size, x })),
        ...(step ? [{ kind: 'step' as const, x: step.x }] : []),
        ...(coil ? [{ kind: 'chain' as const, x: coil.x }] : []),
      ].filter(({ kind }) => game.left(kind) > 0);
      expect(targets.length, level.id).toBeGreaterThan(0);
      for (const { kind, x } of targets)
        for (const near of round(px(x, TRAY.y))) {
          tap(hands, near);
          expect(hands.armed, `${level.id}: the cell of ${kind}`).toBe(kind);
          // tapped again, to disarm
          tap(hands, near);
          expect(hands.armed, `${level.id}: the cell of ${kind}`).toBe(null);
        }
    }
  });

  it('is on each hole for 22 pixels each way from its middle, on every level: it puts a wheel there, or says why not', () => {
    for (const level of WHEELED) {
      const { game, hands } = rig(level.id);
      const { size } = stocked(level);
      level.holes.forEach((_, h) => {
        for (const near of round(hole(game, h))) {
          tap(hands, cell(game, size));
          tap(hands, near);
          // only a tap on nothing does neither
          if (game.placed.length) expect(game.placed, `${level.id}: hole ${h}`).toMatchObject([{ hole: h }]);
          else expect(hands.said, `${level.id}: hole ${h}`).not.toBe(null);
          game.restart();
          if (hands.armed !== null) tap(hands, cell(game, size));
        }
      });
    }
  });

  it('in the tray arms a size and takes nothing; again disarms it, and another arms that', () => {
    const { game, hands } = rig();
    tap(hands, cell(game, 2));
    expect(hands.armed).toBe(2);
    expect(game.held).toBe(null);
    expect(hands.rings).toContain(2);
    tap(hands, cell(game, 3));
    expect(hands.armed).toBe(3);
    tap(hands, cell(game, 3));
    expect(hands.armed).toBe(null);
    expect(hands.rings).toEqual([]);
  });

  it('in the tray stops the spring of a level that waits, for it takes hold of something', () => {
    const { game, hands } = rusty(waitingOn('turn-back', { chains: 1 }));
    game.place(on(2, 0, 1));
    expect(game.run()).toBe(true);
    tap(hands, cell(game, 1));
    expect(hands.armed).toBe(1);
    expect(game.waiting).toBe(true);
  });

  it('that shakes by 6 pixels is still a tap', () => {
    const { game, hands } = rig();
    const [x, y] = cell(game, 2);
    hands.down(1, x, y, true);
    hands.move(1, x + 6, y);
    hands.up(1, x + 6, y);
    expect(hands.armed).toBe(2);
    expect(game.placed).toEqual([]);
  });

  it('on nothing disarms', () => {
    const { game, hands } = rig();
    tap(hands, cell(game, 2));
    tap(hands, [5, 5]);
    expect(hands.armed).toBe(null);
  });

  it('within 10 of a hole places the armed size there, and a tray of parts then disarms', () => {
    const { game, hands } = rig();
    tap(hands, cell(game, 2));
    const [x, y] = holeAt(game.level, 2);
    tap(hands, px(x + 9.5, y));
    expect(game.placed).toEqual([on(2, 0, 2)]);
    expect(hands.armed).toBe(null);
  });

  it('at a dial is read at its face as well as at its hole: its wheel stays, and nothing goes on it', () => {
    for (const z of [0, 16.2]) {
      const { game, hands } = rig('first-turn');
      tap(hands, hole(game, 2, z));
      expect([hands.said, game.said]).toEqual(['stays', 'stays']);
      tap(hands, cell(game, 2));
      expect(hands.rings).toEqual([1]);
      tap(hands, hole(game, 2, z));
      expect([hands.said, hands.armed, game.placed]).toEqual(['the dial', 2, []]);
    }
    // and to the edge of the face as it is seen, all the way round
    const { game, hands } = rig('first-turn');
    const [x, y] = holeAt(game.level, 2);
    tap(hands, cell(game, 2));
    for (let a = 0; a < 16; a++) {
      const [c, s] = [Math.cos((a * Math.PI) / 8), Math.sin((a * Math.PI) / 8)];
      tap(hands, px(5, 5));
      if (hands.armed === null) tap(hands, cell(game, 2));
      tap(hands, px(x + 9.9 * c, y + 9.9 * s, DIAL_Z));
      expect(hands.said, `${a}`).toBe('the dial');
    }
  });

  it('on either dial of two says that it stays', () => {
    const { game, hands } = rig('two-hands');
    for (const h of [1, 2]) {
      tap(hands, hole(game, h, DIAL_Z));
      expect(hands.said, `${h}`).toBe('stays');
    }
  });

  it('that cannot place says why and stays armed', () => {
    const { game, hands } = rig();
    tap(hands, cell(game, 2));
    tap(hands, hole(game, 0));
    expect(hands.said).toBe('the spring');
    expect(hands.armed).toBe(2);
  });

  it('keeps a budget armed while there is room', () => {
    const { game, hands } = rig('six');
    tap(hands, cell(game, 1));
    tap(hands, hole(game, 2));
    expect(game.placed).toHaveLength(1);
    expect(hands.armed).toBe(1);
    for (const h of [2, 3, 3, 4, 4]) tap(hands, hole(game, h));
    expect(game.placed).toHaveLength(6);
    expect(hands.armed).toBe(null);
  });

  it('on a wheel moves it to the other tier of its hole, or says why not', () => {
    const { game, hands } = rig();
    game.place(on(2, 0, 2));
    tap(hands, hole(game, 2));
    expect(game.placed).toEqual([on(2, 1, 2)]);
    game.place(on(2, 0, 1));
    tap(hands, hole(game, 2, TIER_Z[1]));
    expect(hands.said).toBe('taken');
  });

  it('is disarmed by a drag that takes something up', () => {
    const { game, hands } = rig();
    tap(hands, cell(game, 2));
    drag(hands, cell(game, 1), [50, 50]);
    expect(hands.armed).toBe(null);
  });

  it('is disarmed by another level, and by the last of its size going', () => {
    const { game, hands } = rig();
    tap(hands, cell(game, 2));
    game.place(on(2, 0, 2));
    wait(hands, 1 / 60);
    expect(hands.armed).toBe(null);
    tap(hands, cell(game, 1));
    // a level that has one of that size too, so that it is the level and not the tray that puts it down
    game.open('your-own-way');
    expect(game.left(1)).toBeGreaterThan(0);
    wait(hands, 1 / 60);
    expect(hands.armed).toBe(null);
  });
});

describe('a hold', () => {
  it('lifts the upper wheel after 0.35 s, in about 0.2 s, and lets it back when let go, without a tap', () => {
    const { game, hands } = stack();
    const [x, y] = hole(game, 2);
    hands.down(1, x, y, true);
    wait(hands, 0.33);
    expect(hands.peek).toBe(null);
    wait(hands, 0.05);
    expect(hands.peek!.hole).toBe(2);
    expect(hands.peek!.amount).toBeGreaterThan(0);
    expect(hands.peek!.amount).toBeLessThan(1);
    wait(hands, 0.2);
    expect(hands.peek!.amount).toBe(1);
    const placed = game.placed;
    hands.up(1, x, y);
    expect(game.placed).toBe(placed);
    wait(hands, 0.1);
    expect(hands.peek!.amount).toBeLessThan(1);
    wait(hands, 0.2);
    expect(hands.peek).toBe(null);
  });

  it('dragged from there brings the lower wheel, and the upper settles back', () => {
    const { game, hands } = stack();
    const [x, y] = hole(game, 2);
    hands.down(1, x, y, true);
    wait(hands, 0.6);
    hands.move(1, x, y + 40);
    expect(game.held).toEqual({ size: 2, from: { hole: 2, tier: 0 } });
    wait(hands, 0.3);
    expect(hands.peek).toBe(null);
  });

  it('dragged before it brings the upper wheel', () => {
    const { game, hands } = stack();
    const [x, y] = hole(game, 2);
    hands.down(1, x, y, true);
    wait(hands, 0.2);
    hands.move(1, x, y + 40);
    expect(game.held!.from).toEqual({ hole: 2, tier: 1 });
  });

  it('does not ease when calm', () => {
    const { game, hands } = stack();
    hands.calm = true;
    const [x, y] = hole(game, 2);
    hands.down(1, x, y, true);
    wait(hands, 0.36);
    expect(hands.peek!.amount).toBe(1);
    hands.up(1, x, y);
    wait(hands, 1 / 60);
    expect(hands.peek).toBe(null);
  });

  it('on a single wheel lifts nothing, and is still a tap', () => {
    const { game, hands } = rig();
    game.place(on(2, 0, 2));
    const [x, y] = hole(game, 2);
    hands.down(1, x, y, true);
    wait(hands, 1);
    expect(hands.peek).toBe(null);
    hands.up(1, x, y);
    expect(game.placed).toEqual([on(2, 1, 2)]);
  });
});

describe('broken off', () => {
  const carrying = () => {
    const r = rig();
    r.game.place(on(2, 0, 2));
    play(r.game, 10);
    const was = r.game.placed;
    r.hands.down(1, ...hole(r.game, 2), true);
    r.hands.move(1, ...over(r.game, 3));
    expect(r.game.held).not.toBe(null);
    return { ...r, was };
  };

  it('by a second finger, and nothing is read until both are up', () => {
    const { game, hands, was } = carrying();
    hands.down(2, ...cell(game, 3), true);
    expect(game.held).toBe(null);
    expect(game.placed).toBe(was);
    expect(hands.held).toBe(null);
    expect(hands.rings).toEqual([]);
    hands.move(1, ...over(game, 1));
    hands.up(1, ...over(game, 1));
    hands.down(3, ...cell(game, 3), true);
    hands.up(3, ...cell(game, 3));
    expect(hands.armed).toBe(null);
    hands.up(2, ...cell(game, 3));
    tap(hands, cell(game, 3));
    expect(hands.armed).toBe(3);
    expect(game.placed).toBe(was);
    sound(game);
  });

  it('by cancel, after which a new press is read', () => {
    const { game, hands, was } = carrying();
    hands.cancel();
    expect(game.placed).toBe(was);
    expect(hands.held).toBe(null);
    hands.up(1, ...over(game, 3));
    expect(game.placed).toBe(was);
    tap(hands, cell(game, 3));
    expect(hands.armed).toBe(3);
  });

  it('by a finger let go outside the screen, on every side', () => {
    for (const [x, y] of [
      [-1, 100],
      [W + 1, 100],
      [100, -1],
      [100, H + 1],
    ]) {
      const { game, hands, was } = carrying();
      hands.up(1, x, y);
      expect(game.placed).toBe(was);
      expect(game.held).toBe(null);
    }
  });

  it('makes nothing of a pointer never seen, or an up twice', () => {
    const { game, hands } = rig();
    hands.up(7, 1, 1);
    hands.move(7, 100, 100);
    tap(hands, cell(game, 2));
    hands.up(1, ...cell(game, 2));
    expect(hands.armed).toBe(2);
  });

  it('starts afresh for a pointer pressed again with no up', () => {
    const { game, hands } = carrying();
    tap(hands, cell(game, 3));
    expect(game.held).toBe(null);
    expect(hands.armed).toBe(3);
  });

  it('ends where something else puts the wheel back', () => {
    const { game, hands } = carrying();
    game.restart();
    wait(hands, 1 / 60);
    expect(hands.held).toBe(null);
    hands.up(1, ...over(game, 3));
    expect(game.placed).toEqual([]);
  });
});

describe('every hole of every level', () => {
  it('takes a wheel dragged through it, none lost or doubled, and lights exactly those that will have it', () => {
    for (const level of WHEELED) {
      const { game, hands } = rig(level.id);
      for (const part of game.answers[level.id]![0]) game.place(part);
      const first = wheelsOf(game.placed).at(0);
      // all but one, where there is one
      if (first) game.lift(first.hole, first.tier);
      const plate = JSON.stringify(game.placed);
      const sources: At[] = [
        ...planTray(level)
          .cells.filter((c) => game.left(c.size) > 0)
          .map((c) => cell(game, c.size)),
        ...wheelsOf(game.placed).map((p): At => hole(game, p.hole, TIER_Z[p.tier])),
      ];
      for (const from of sources) {
        const accepts: number[] = [];
        let lit: number[] = [];
        for (let h = 0; h < level.holes.length; h++) {
          hands.down(1, ...from, true);
          // well away first, since a hole can be within a shake of where the finger went down
          hands.move(1, 5, 5);
          for (let k = 0; k <= h; k++) {
            hands.move(1, ...over(game, k));
            sound(game);
          }
          lit = [...hands.rings];
          const depth = game.undoDepth;
          hands.up(1, ...over(game, h));
          sound(game);
          if (hands.said === null) accepts.push(h);
          if (game.undoDepth > depth) game.undo();
          expect(JSON.stringify(game.placed), `${level.id} after hole ${h}`).toBe(plate);
        }
        expect(lit, level.id).toEqual(accepts);
      }
    }
  });
});

describe('doing by hand what the hints show', () => {
  it('puts each thing where it was shown, on every level, by finger and by mouse, seen halfway or not', () => {
    for (const { id } of EVERY)
      for (const touch of [true, false])
        for (const halfway of [true, false]) {
          const { game, hands } = rig(id);
          for (let n = 0; !game.solved; n++) {
            expect(n, `${id}: still not solved`).toBeLessThan(12);
            const { do: what, part } = game.hint()!;
            // where both go at once and all else is right, one of the two that tick is turned by a tap
            if (what === 'turn' && !isChain(part)) {
              tap(hands, px(...(holeAt(game.level, part.hole) as At)), touch);
              continue;
            }
            const chained = isChain(part);
            const from = chained
              ? px(planTray(game.level).chain!.x, TRAY.y)
              : part.ticks
                ? px(planTray(game.level).step!.x, TRAY.y)
                : cell(game, part.size);
            const at = (h: number) => holeAt(game.level, h) as At;
            const [a, b] = chained ? [at(part.from), at(part.to)] : [at(part.hole), at(part.hole)];
            const to = px((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
            hands.down(1, ...from, touch);
            if (halfway) hands.move(1, (from[0] + to[0]) / 2, (from[1] + to[1]) / 2);
            hands.move(1, ...to);
            hands.up(1, ...to);
            expect(
              game.placed.some((p) => same(p, part)),
              `${id}, by ${touch ? 'finger' : 'mouse'}`,
            ).toBe(true);
          }
          sound(game);
        }
  });
});

describe('the screen', () => {
  it('turned round, is read by the new eye', () => {
    const { game, hands } = rig();
    const wide = eyeFor(1280, 800);
    hands.look(wide, 1280, 800);
    const c = planTray(game.level).cells[0];
    const [u, v] = seenAt(wide, c.x, TRAY.y);
    tap(hands, [u * 1280, v * 800], false);
    expect(hands.armed).toBe(c.size);
  });
});

describe('what a press is on', () => {
  it('is nothing for a size there is none of, which a tap does not arm', () => {
    const { game, hands, told } = rig();
    game.place(on(2, 0, 2));
    told.length = 0;
    tap(hands, cell(game, 2));
    expect(hands.armed).toBe(null);
    drag(hands, cell(game, 2), over(game, 1));
    expect(told).toEqual([]);
  });

  it('is the upper wheel of a stack, whichever went on first', () => {
    const { game, hands } = rig();
    game.place(on(2, 1, 1));
    game.place(on(2, 0, 2));
    drag(hands, hole(game, 2), [10, 300]);
    expect(game.placed).toEqual([on(2, 0, 2)]);
  });

  it('is the upper of two discs under the finger, away from both holes, and the lower where it is alone', () => {
    const { game, hands } = rig();
    game.place(on(2, 0, 2));
    game.place(on(1, 1, 3));
    // below the first hole and above the second, inside both discs
    const [x, y] = holeAt(game.level, 1);
    const both = px(x, y - 2.5 * UNIT, TIER_Z[1]);
    hands.down(1, ...both, true);
    hands.move(1, both[0] + 20, both[1]);
    expect(game.held!.from).toEqual({ hole: 1, tier: 1 });
    hands.cancel();
    const [lx, ly] = holeAt(game.level, 2);
    const low = px(lx + 1.6 * UNIT, ly, TIER_Z[0]);
    hands.down(1, ...low, true);
    hands.move(1, low[0] + 20, low[1]);
    expect(game.held!.from).toEqual({ hole: 2, tier: 0 });
  });

  it('is the wheel of a hole the finger is on, under another wheel that covers it', () => {
    const covered = readLevel({
      id: 'covered',
      name: 'Covered',
      holes: [
        [0, 0],
        [0, 8],
        [0, 4],
        [2, 4],
      ],
      dials: [{ hole: 1, want: { n: 1, d: 1 }, tier: 0, size: 1 }],
      middle: [1, 4],
      tray: { kind: 'budget', par: 4, cap: 8 },
    });
    const { game } = newGame(null, { levels: [covered], answers: {} });
    expect(game.place(on(2, 0, 1))).toBe(null);
    expect(game.place(on(3, 1, 3))).toBe(null);
    const hands = new Hands(game);
    hands.look(eye, W, H);
    drag(hands, hole(game, 2, TIER_Z[0]), [10, 300]);
    expect(game.placed).toEqual([on(3, 1, 3)]);
  });

  it('is read at the height of what stands in a hole, and at the plate too', () => {
    const [x, y] = holeAt(rig().game.level, 2);
    for (const at of [px(x, y + 9, TIER_Z[1]), px(x, y - 9)]) {
      const { game, hands } = rig();
      game.place(on(2, 1, 2));
      tap(hands, at);
      expect(game.placed).toEqual([on(2, 0, 2)]);
    }
    const { game, hands } = rig('first-turn');
    const [dx, dy] = holeAt(game.level, 2);
    tap(hands, px(dx, dy + 9, DIAL_Z));
    expect(hands.said).toBe('stays');
  });

  it('lifts nothing where each hole has one wheel', () => {
    const { game, hands } = rig();
    game.place(on(2, 0, 2));
    game.place(on(1, 1, 3));
    hands.down(1, ...hole(game, 2), true);
    wait(hands, 1);
    expect(hands.peek).toBe(null);
  });
});

describe('the hands and what else changes the game', () => {
  it('start with nothing lit, and show nothing of a wheel they did not take', () => {
    const { game, hands } = rig();
    expect(hands.rings).toEqual([]);
    game.take(2);
    expect(hands.held).toBe(null);
  });

  it('keep a size armed while the tray still has it, and light the holes afresh', () => {
    const { game, hands } = rig('your-own-way');
    tap(hands, cell(game, 1));
    expect(hands.rings).toContain(2);
    expect(game.place(on(2, 0, 1))).toBe(null);
    expect(game.place(on(2, 1, 1))).toBe(null);
    wait(hands, 1 / 60);
    expect(hands.armed).toBe(1);
    expect(hands.rings).not.toContain(2);
  });

  it('disarm a tray of parts even where more of the size are left', () => {
    const { game, hands } = rig('two-on-one');
    tap(hands, cell(game, 2));
    tap(hands, hole(game, 2));
    expect(game.placed).toHaveLength(1);
    expect(hands.armed).toBe(null);
  });

  it('read a new level at once, and forget the size armed and the stack looked into', () => {
    const { game, hands } = stack();
    tap(hands, cell(game, 3));
    hands.down(1, ...hole(game, 2), true);
    wait(hands, 1);
    game.open('two-on-one');
    wait(hands, 1 / 60);
    expect(hands.armed).toBe(null);
    expect(hands.peek).toBe(null);
    hands.up(1, ...hole(game, 2));
    game.open('your-own-way');
    tap(hands, cell(game, 4));
    expect(hands.armed).toBe(4);
  });

  it('make nothing of a press whose level has gone', () => {
    const { game, hands } = rig();
    const at = cell(game, 1);
    hands.down(1, ...at, true);
    game.open('two-on-one');
    hands.up(1, ...at);
    expect(hands.armed).toBe(null);
  });

  it('carry nothing where the wheel pressed has gone', () => {
    const { game, hands } = rig();
    game.place(on(2, 0, 2));
    hands.down(1, ...hole(game, 2), true);
    game.restart();
    hands.move(1, ...over(game, 1));
    expect(hands.held).toBe(null);
    hands.up(1, ...over(game, 1));
    expect(game.placed).toEqual([]);
  });

  it('aim again when the screen turns under a drag', () => {
    const { game, hands } = rig();
    hands.down(1, ...cell(game, 2), true);
    hands.move(1, 100, 400);
    const was = { ...hands.held! };
    hands.look(eyeFor(844, 390), 844, 390);
    expect(hands.held).not.toEqual(was);
  });
});

describe('the edges', () => {
  it('take a finger let go at the very edge of the screen as on it', () => {
    for (const [x, y] of [
      [0, 100],
      [W, 100],
      [100, 0],
      [100, H],
    ]) {
      const { game, hands } = rig();
      game.place(on(2, 0, 2));
      hands.down(1, ...hole(game, 2), true);
      hands.move(1, x, y);
      hands.up(1, x, y);
      expect(game.placed).toEqual([]);
    }
  });

  it('take an up far from the press as a drag', () => {
    const { game, hands } = rig();
    hands.down(1, ...cell(game, 2), true);
    hands.up(1, ...over(game, 2));
    expect(game.placed).toEqual([on(2, 0, 2)]);
  });

  it('say nothing of a move when a look is let go', () => {
    const { game, hands } = stack();
    hands.down(1, ...hole(game, 2), true);
    wait(hands, 1);
    hands.up(1, ...hole(game, 2));
    expect(hands.said).toBe(null);
  });

  it('start the lifting on the 21st sixtieth, and not before', () => {
    const { game, hands } = stack();
    hands.down(1, ...hole(game, 2), true);
    wait(hands, 20 / 60);
    expect(hands.peek).toBe(null);
    wait(hands, 1 / 60);
    expect(hands.peek).not.toBe(null);
  });

  it('read a new finger after a cancel, whatever its number', () => {
    const { game, hands } = rig();
    hands.down(1, ...cell(game, 2), true);
    hands.cancel();
    hands.down(5, ...cell(game, 2), true);
    hands.up(5, ...cell(game, 2));
    expect(hands.armed).toBe(2);
  });
});

describe('pointers coming and going', () => {
  it('reads a second finger’s turn once the first is up', () => {
    const { game, hands } = rig();
    tap(hands, cell(game, 2));
    hands.down(5, ...cell(game, 3), true);
    hands.up(5, ...cell(game, 3));
    expect(hands.armed).toBe(3);
  });

  it('is not ended by the up of a pointer never seen', () => {
    const { game, hands } = rig();
    hands.down(1, ...cell(game, 2), true);
    hands.move(1, ...over(game, 2));
    hands.up(7, 5, 5);
    expect(game.held).not.toBe(null);
    hands.up(1, ...over(game, 2));
    expect(game.placed).toEqual([on(2, 0, 2)]);
  });

  it('works the rings out when something changes, and not every frame', () => {
    const { game, hands } = rig();
    tap(hands, cell(game, 2));
    let asked = 0;
    const landing = game.landing.bind(game);
    game.landing = (size, h) => (asked++, landing(size, h));
    wait(hands, 1);
    expect(asked).toBe(0);
  });
});

describe('where a hole is on the screen', () => {
  it('is at the top of the wheel in it for an armed tap too', () => {
    const { game, hands } = rig('your-own-way');
    game.place(on(2, 1, 1));
    tap(hands, cell(game, 1));
    const [x, y] = holeAt(game.level, 2);
    tap(hands, px(x, y + 9, TIER_Z[1]));
    expect(game.placed).toContainEqual(on(2, 0, 1));
  });

  it('is read at each dial’s face on a plate with two', () => {
    for (const dial of [1, 2]) {
      const { game, hands } = rig('two-hands');
      tap(hands, cell(game, 1));
      const [x, y] = holeAt(game.level, dial);
      tap(hands, px(x, y + 9, DIAL_Z));
      expect(hands.said).toBe('the dial');
    }
  });
});

describe('what the game says of a hand', () => {
  it('forgets why the last thing did not go on at the next press', () => {
    const { game, hands } = rig();
    game.place(on(0, 0, 1));
    expect(game.said).toBe('the spring');
    hands.down(1, 5, 5, true);
    expect(game.said).toBe(null);
  });

  it('tells the game why a wheel tapped onto a hole did not go on', () => {
    const { game, hands, told } = rig();
    game.place(on(2, 0, 2));
    game.place(on(2, 1, 1));
    tap(hands, cell(game, 3));
    tap(hands, hole(game, 2));
    expect(hands.said).not.toBe(null);
    expect(game.said).toBe(hands.said);
    expect(told).toContain(`refused ${hands.said}`);
  });
});

/** Holes far enough apart for a chain between any two of them, and wheels of 1 for them all. */
const SPREAD = readLevel({
  id: 'spread',
  name: 'Spread',
  holes: [
    [0, 0],
    [0, 4],
    [4, 4],
    [4, 0],
    [0, -2],
  ],
  // by itself on the upper tier, so that no chain goes to it unless another wheel is up there
  dials: [{ hole: 4, want: { n: 3, d: 1 }, tier: 1, size: 1 }],
  middle: [2, 2],
  tray: { kind: 'budget', par: 7, cap: 7 },
  chains: 1,
});

describe('a chain in the hand', () => {
  const spread = (...pieces: Piece[]) => {
    const made = newGame(null, { levels: [SPREAD], answers: {} });
    for (const p of pieces) expect(made.game.place(p)).toBe(null);
    const hands = new Hands(made.game);
    hands.look(eye, W, H);
    return { ...made, hands };
  };
  const coil = (g: Game): At => px(planTray(g.level).chain!.x, TRAY.y);
  /** Part of the way from one of a chain's holes to the other, and for a finger, under it by half the lift. */
  const along = (g: Game, { from, to }: Chain, t = 0.5, touch = true): At => {
    const [ax, ay] = holeAt(g.level, from),
      [bx, by] = holeAt(g.level, to);
    const [x, y] = px(ax + (bx - ax) * t, ay + (by - ay) * t);
    return [x, y + (touch ? LIFT / 2 : 0)];
  };
  /** The middle of one of the two runs of the chain that is on. */
  const run = (g: Game, side: 0 | 1 = 0): At => {
    const [c] = chainsOf(g.placed);
    const size = (hole: number) => wheelsOf(g.placed).find((p) => p.hole === hole && p.tier === c.tier)?.size ?? 1;
    const [ax, ay, bx, by] = runs(g.level, c, size(c.from), size(c.to))[side];
    const [mx, my] = g.level.middle;
    return px(PLATE.x + ((ax + bx) / 2 - mx) * UNIT, PLATE.y + ((ay + by) / 2 - my) * UNIT, TIER_Z[c.tier]);
  };
  const ONES = [on(1, 0, 1), on(2, 0, 1), on(3, 0, 1)];

  it('lights the wheels it would go round, is loose until it is near two, and goes round the two it is seen on', () => {
    const { game, hands } = spread(...ONES);
    const [x, y] = coil(game);
    hands.down(1, x, y, true);
    hands.move(1, x, y - 20);
    expect(game.held).toEqual({ size: 'chain', from: null });
    expect([...hands.rings].sort()).toEqual([0, 1, 2, 3]);
    expect([hands.held, hands.over]).toEqual([null, null]);
    const [wx, wy] = pointAt(eye, x / W, (y - 20 - LIFT) / H, HELD_Z);
    expect(hands.heldChain).toEqual({ x: wx, y: wy, on: null });
    hands.move(1, ...along(game, chain(1, 2)));
    expect(hands.heldChain!.on).toEqual(chain(1, 2));
    sound(game);
    hands.up(1, ...along(game, chain(1, 2)));
    expect(game.placed).toEqual([...ONES, chain(1, 2)]);
    expect([hands.said, hands.heldChain, hands.rings]).toEqual([null, null, []]);
    sound(game);
  });

  it('goes round the two whose line it is nearest, for a mouse where the mouse is', () => {
    for (const c of [chain(0, 1), chain(0, 3), chain(1, 2), chain(2, 3)])
      for (const t of [0.35, 0.5, 0.65]) {
        const { game, hands } = spread(...ONES);
        drag(hands, coil(game), along(game, c, t, false), false);
        expect(chainsOf(game.placed), `${JSON.stringify(c)} at ${t}`).toEqual([c]);
      }
  });

  it('stays round two until another is clearly the nearer, and off them all goes loose', () => {
    const { game, hands } = spread(...ONES);
    hands.down(1, ...coil(game), false);
    const [cx, cy] = [holeAt(game.level, 1), holeAt(game.level, 2)].reduce(([ax, ay], [bx, by]) => [
      (ax + bx) / 2,
      (ay + by) / 2,
    ]);
    // as high as the wheels stand, which is where the chain is
    const above = (sizes: number): At => px(cx, cy + sizes * UNIT, TIER_Z[0]);
    // the chain is a size either side of the line, so it is had to 1.2 sizes beyond that and kept to 1.4
    for (const [sizes, is] of [
      [2.3, null],
      [2.1, chain(1, 2)],
      [2.3, chain(1, 2)],
      [2.5, null],
      [2.3, null],
    ] as const) {
      hands.move(1, ...above(sizes));
      expect(hands.heldChain!.on, `at ${sizes}`).toEqual(is);
    }
  });

  /** A place in the level's own sizes, as high as the lower tier, which is where the hands look for a chain. */
  const spot = (g: Game, x: number, y: number): At =>
    px(PLATE.x + (x - g.level.middle[0]) * UNIT, PLATE.y + (y - g.level.middle[1]) * UNIT, TIER_Z[0]);

  it('stays round two through a slip toward another two, and goes to those once they are clearly the nearer', () => {
    const { game, hands } = spread(on(1, 0, 1), on(2, 0, 1));
    hands.down(1, ...coil(game), false);
    // by the corner where the two pairs meet: so far from the one going up to it, and from the one going along
    for (const [up, across, is] of [
      [0, 2, chain(0, 1)],
      [0.6, 0.5, chain(0, 1)],
      [0.8, 0.5, chain(1, 2)],
      [0.5, 0.6, chain(1, 2)],
      [0.5, 0.8, chain(0, 1)],
    ] as const) {
      hands.move(1, ...spot(game, up, 4 - across));
      expect(hands.heldChain!.on, `${up} from one and ${across} from the other`).toEqual(is);
    }
  });

  it('is had from as far beyond the loop as another, whatever the sizes of the two wheels', () => {
    // a big wheel at one end and a small one at the other, each way about, over a wheel that is not the chain's
    for (const [from, to] of [
      [2, 1],
      [1, 2],
    ] as const) {
      const { game, hands } = spread(on(2, 0, from === 1 ? 2 : 1), on(2, 1, from), on(3, 1, to));
      hands.down(1, ...coil(game), false);
      for (const t of [0.1, 0.9]) {
        const half = from + (to - from) * t;
        // past it, the wheel underneath may have the chain instead, with the spring's
        for (const beyond of [1.1, 1.5]) {
          hands.move(1, ...spot(game, 4 + half + beyond, 4 - 4 * t));
          const { on: round } = hands.heldChain!;
          const what = `${from} to ${to}, ${t} along, ${beyond} beyond`;
          expect(round !== null && same(round, chain(2, 3, 1)), what).toBe(beyond === 1.1);
        }
      }
      hands.cancel();
    }
  });

  it('is left where it was last seen by a slip as it is let go', () => {
    const { game, hands } = spread(...ONES);
    hands.down(1, ...coil(game), false);
    const [ax, ay] = holeAt(game.level, 1);
    const above = (sizes: number): At => px(ax + 2 * UNIT, ay + sizes * UNIT, TIER_Z[0]);
    hands.move(1, ...above(0));
    hands.move(1, ...above(2.39));
    expect(hands.heldChain!.on).toEqual(chain(1, 2));
    hands.up(1, ...above(2.41));
    expect(chainsOf(game.placed)).toEqual([chain(1, 2)]);
  });

  it('goes back to the tray from the open, the tray and off the screen, and nothing is said', () => {
    for (const to of [px(PLATE.x, PLATE.y + 52), 'tray', [-3, 300] as At] as const) {
      const { game, hands, told } = spread(on(1, 0, 1));
      drag(hands, coil(game), to === 'tray' ? px(TRAY.x - 20, TRAY.y) : to, false);
      expect([game.held, game.placed, game.said]).toEqual([null, [on(1, 0, 1)], null]);
      expect(told.some((t) => t.startsWith('refused'))).toBe(false);
      expect(game.left('chain')).toBe(1);
    }
  });

  it('says why where the two it is let go over will not have it, and where there are no two', () => {
    // the two 2s are in each other's teeth, so that a chain goes round neither
    const { game, hands, told } = spread(on(1, 0, 2), on(2, 0, 2));
    drag(hands, coil(game), along(game, chain(1, 2)));
    expect(game.said).toBe('in the teeth');
    expect(told.at(-1)).toBe('refused in the teeth');
    expect([game.held, chainsOf(game.placed)]).toEqual([null, []]);
    const bare = spread();
    drag(bare.hands, coil(bare.game), along(bare.game, chain(1, 2)));
    expect(bare.game.said).toBe('no wheels');
  });

  it('says it of the two it is nearest, where others in reach will not have it either', () => {
    const level = readLevel({
      ...SPREAD,
      id: 'both',
      // the spring's wheel is in the teeth of the next, and a dial stands in the way of the two in the row above
      holes: [
        [0, 4],
        [2, 4],
        [-1, 7],
        [5, 7],
        [2, 8],
      ],
      dials: [{ hole: 4, want: { n: 1, d: 1 }, tier: 1, size: 1 }],
      middle: [2, 6],
    });
    for (const [y, why] of [
      [4.9, 'in the teeth'],
      [6.9, 'in the way'],
    ] as const) {
      const { game } = newGame(null, { levels: [level], answers: {} });
      for (const p of [on(1, 0, 1), on(2, 0, 1), on(3, 0, 1)]) expect(game.place(p)).toBe(null);
      const hands = new Hands(game);
      hands.look(eye, W, H);
      drag(hands, coil(game), spot(game, 1, y), false);
      expect(game.said, `at ${y}`).toBe(why);
    }
  });

  it('is only put down in the tray, and is refused just over it, where there are no two wheels at all', () => {
    const edge = TRAY.y + TRAY.h / 2;
    for (const [y, why] of [
      [TRAY.y, null],
      [edge - 1, null],
      [edge + 1, 'no wheels'],
    ] as const) {
      const { game, hands, told } = spread();
      drag(hands, coil(game), px(TRAY.x - 20, y), false);
      expect([hands.said, game.said, game.left('chain')], `at ${y}`).toEqual([why, why, 1]);
      expect(told.filter((t) => t.startsWith('refused'))).toHaveLength(why ? 1 : 0);
    }
  });

  it('goes on the lower tier of two alike, and on the upper where a hint shows it there', () => {
    const both = [on(1, 0, 1), on(1, 1, 1), on(2, 0, 1), on(2, 1, 1)];
    const { game, hands } = spread(...both);
    drag(hands, coil(game), along(game, chain(1, 2)));
    expect(chainsOf(game.placed)).toEqual([chain(1, 2)]);

    const made = newGame(null, { levels: [SPREAD], answers: { spread: [[...both, chain(1, 2, 1)]] } });
    for (const p of both) made.game.place(p);
    const other = new Hands(made.game);
    other.look(eye, W, H);
    expect(made.game.hint()).toEqual({ do: 'add', part: chain(1, 2, 1) });
    drag(other, coil(made.game), along(made.game, chain(1, 2)));
    expect(chainsOf(made.game.placed)).toEqual([chain(1, 2, 1)]);
    made.game.unchain();
    made.game.hint();
    tap(other, coil(made.game));
    tap(other, along(made.game, chain(1, 2), 0.5, false));
    expect(chainsOf(made.game.placed)).toEqual([chain(1, 2, 1)]);
    made.game.unchain();
    made.game.hint();
    tap(other, coil(made.game));
    for (const h of [1, 2]) tap(other, hole(made.game, h));
    expect(chainsOf(made.game.placed)).toEqual([chain(1, 2, 1)]);
  });

  it('is put back by a second finger, and by a hand that is cancelled', () => {
    for (const end of [(h: Hands) => h.down(2, 10, 10, true), (h: Hands) => h.cancel()]) {
      const { game, hands } = spread(...ONES, chain(1, 2));
      const was = game.placed;
      hands.down(1, ...run(game), true);
      hands.move(1, W / 2, 20);
      expect(game.held).toEqual({ size: 'chain', from: chain(1, 2) });
      end(hands);
      expect([game.held, hands.heldChain]).toEqual([null, null]);
      expect(game.placed).toBe(was);
    }
  });

  describe('that is on the plate', () => {
    it('is taken by either run, and moved to another two as one thing to undo', () => {
      for (const side of [0, 1] as const) {
        const { game, hands } = spread(...ONES, chain(1, 2));
        const was = [...game.placed],
          depth = game.undoDepth;
        drag(hands, run(game, side), along(game, chain(0, 3)));
        expect(chainsOf(game.placed), `run ${side}`).toEqual([chain(0, 3)]);
        expect(game.undoDepth).toBe(depth + 1);
        game.undo();
        expect(game.placed).toEqual(was);
      }
    });

    it('goes back to the tray when it is dragged there, and stays where it is when it is hardly moved', () => {
      const { game, hands } = spread(...ONES, chain(1, 2));
      const was = game.placed,
        [x, y] = run(game);
      drag(hands, [x, y], [x + 12, y]);
      expect(game.placed).toBe(was);
      drag(hands, run(game), px(TRAY.x - 20, TRAY.y));
      expect([game.placed, game.left('chain'), game.said]).toEqual([ONES, 1, null]);
    });

    it('goes to the other tier when a run is tapped, and says why it cannot', () => {
      const { game, hands } = spread(...ONES, on(1, 1, 1), on(2, 1, 1), chain(1, 2));
      tap(hands, run(game));
      expect(chainsOf(game.placed)).toEqual([chain(1, 2, 1)]);
      tap(hands, run(game, 1));
      expect(chainsOf(game.placed)).toEqual([chain(1, 2)]);
      game.lift(2, 1);
      tap(hands, run(game));
      expect(chainsOf(game.placed)).toEqual([chain(1, 2)]);
      expect(game.said).toBe('no wheels');
    });

    it('leaves its wheels to be taken by their middles, and takes the chain off with one', () => {
      const { game, hands } = spread(...ONES, chain(1, 2));
      hands.down(1, ...hole(game, 1, TIER_Z[0]), true);
      hands.move(1, W / 2, 20);
      expect(game.held).toEqual({ size: 1, from: { hole: 1, tier: 0 } });
      expect(game.placed).toEqual(ONES.slice(1));
      hands.cancel();
      expect(game.placed).toEqual([...ONES, chain(1, 2)]);
    });

    it('is not taken by a press on the open plate, on either tier', () => {
      for (const tier of [0, 1] as const) {
        const { game, hands } = spread(on(1, tier, 1), on(2, tier, 1), chain(1, 2, tier));
        const was = game.placed;
        hands.down(1, ...spot(game, 2, 2), true);
        hands.move(1, W / 2, 20);
        expect([game.held, game.placed], `tier ${tier}`).toEqual([null, was]);
        hands.cancel();
        tap(hands, spot(game, 2, 2));
        expect([game.placed, game.said], `tier ${tier}`).toEqual([was, null]);
      }
    });

    it('is taken where it passes over a lower wheel, unless the wheel’s middle is the nearer', () => {
      const level = readLevel({
        ...SPREAD,
        id: 'over',
        holes: [
          [0, 0],
          [-2, 4],
          [4, 4],
          [1, 5],
          [1, -2],
        ],
        middle: [1, 2],
      });
      const { game } = newGame(null, { levels: [level], answers: {} });
      // the 1 is under the upper run, which passes over its middle
      for (const p of [on(1, 1, 1), on(2, 1, 1), on(3, 0, 1), chain(1, 2, 1)]) expect(game.place(p)).toBe(null);
      const hands = new Hands(game);
      hands.look(eye, W, H);
      const held = (dy: number) => {
        const [x, y] = holeAt(level, 3);
        hands.down(1, ...px(x, y + dy, TIER_Z[1]), false);
        hands.move(1, 5, 5);
        const { size } = game.held!;
        hands.cancel();
        return size;
      };
      expect(held(0.5)).toBe('chain');
      expect(held(-5)).toBe(1);
    });
  });

  describe('that is armed', () => {
    it('goes round the two that a tap is between', () => {
      const { game, hands } = spread(...ONES);
      tap(hands, coil(game));
      expect(hands.armed).toBe('chain');
      expect([...hands.rings].sort()).toEqual([0, 1, 2, 3]);
      tap(hands, along(game, chain(2, 3), 0.5, false));
      expect(chainsOf(game.placed)).toEqual([chain(2, 3)]);
      expect([hands.armed, hands.rings]).toEqual([null, []]);
    });

    it('goes round a wheel tapped and the only other it could, at once', () => {
      const { game, hands } = spread(on(2, 0, 1));
      tap(hands, coil(game));
      tap(hands, hole(game, 2));
      expect(chainsOf(game.placed)).toEqual([chain(0, 2)]);
    });

    it('waits for the second of two wheels tapped where there are several, lighting those', () => {
      const { game, hands } = spread(...ONES);
      const all = game.lanes();
      tap(hands, coil(game));
      tap(hands, hole(game, 1));
      expect(chainsOf(game.placed)).toEqual([]);
      expect(hands.armed).toBe('chain');
      expect([...hands.rings].sort()).toEqual(
        [0, 2, 3].filter((h) => all.some((c) => c.from + c.to === h + 1 && (c.from === 1 || c.to === 1))),
      );
      tap(hands, hole(game, 2));
      expect(chainsOf(game.placed)).toEqual([chain(1, 2)]);
      expect([hands.armed, hands.rings]).toEqual([null, []]);
    });

    it('lights only the wheels it could go on to from the first, whichever that is, and goes round the two', () => {
      const level = readLevel({
        ...SPREAD,
        id: 'row',
        // three in a row, so that it goes from an end to the middle and not past it, and the spring under them
        holes: [
          [3, 0],
          [0, 4],
          [3, 4],
          [6, 4],
          [3, -2],
        ],
        middle: [3, 2],
      });
      const onTo = [
        [1, 2, 3],
        [0, 2],
        [0, 1, 3],
        [0, 2],
      ];
      for (const [first, seconds] of onTo.entries())
        for (const second of seconds) {
          const { game } = newGame(null, { levels: [level], answers: {} });
          for (const p of ONES) expect(game.place(p)).toBe(null);
          const hands = new Hands(game);
          hands.look(eye, W, H);
          tap(hands, coil(game));
          tap(hands, hole(game, first));
          expect([...hands.rings].sort(), `from ${first}`).toEqual(seconds);
          expect(chainsOf(game.placed)).toEqual([]);
          tap(hands, hole(game, second));
          expect(chainsOf(game.placed)).toEqual([chain(Math.min(first, second), Math.max(first, second))]);
        }
    });

    it('is only put down by a tap on two that will not have it, where it could go elsewhere, and in the tray', () => {
      // the two 2s are in each other's teeth, and the spring's wheel and the 1 are free
      const { game, hands, told } = spread(on(1, 0, 2), on(2, 0, 2), on(3, 0, 1));
      expect(game.lanes()).toEqual([chain(0, 3)]);
      tap(hands, coil(game));
      tap(hands, spot(game, 2, 4));
      expect([hands.armed, game.said, chainsOf(game.placed)]).toEqual([null, null, []]);
      expect(told.some((t) => t.startsWith('refused'))).toBe(false);
      const bare = spread();
      tap(bare.hands, coil(bare.game));
      // at the very end of the tray, past the last of what lies in it
      tap(bare.hands, px(TRAY.x + TRAY.w / 2 - 0.5, TRAY.y));
      expect([bare.hands.armed, bare.game.said]).toEqual([null, null]);
      // it said why as it was armed, and says nothing more for being put down
      expect(bare.told.filter((t) => t.startsWith('refused'))).toHaveLength(1);
    });

    it('begins again from the first wheel when it is armed again', () => {
      const { game, hands } = spread(...ONES);
      tap(hands, coil(game));
      tap(hands, hole(game, 1));
      tap(hands, coil(game));
      expect([hands.armed, hands.rings]).toEqual([null, []]);
      tap(hands, coil(game));
      expect([...hands.rings].sort()).toEqual([0, 1, 2, 3]);
    });

    it('is put down by a tap away from it all, and says why where there is nowhere for it at all', () => {
      const { game, hands } = spread(...ONES);
      tap(hands, coil(game));
      tap(hands, px(PLATE.x, PLATE.y + 52));
      expect([hands.armed, game.said, chainsOf(game.placed)]).toEqual([null, null, []]);
      const bare = spread();
      tap(bare.hands, coil(bare.game));
      tap(bare.hands, along(bare.game, chain(1, 2)));
      expect([bare.hands.armed, bare.game.said]).toEqual([null, 'no wheels']);
    });

    it('says at once why it can go nowhere, when it is tapped in the tray, and nothing where it can', () => {
      const bare = spread();
      tap(bare.hands, coil(bare.game));
      expect([bare.hands.armed, bare.hands.said, bare.game.said]).toEqual(['chain', 'no wheels', 'no wheels']);
      // put down again, there is nothing to say
      tap(bare.hands, coil(bare.game));
      expect([bare.hands.armed, bare.game.said]).toEqual([null, null]);
      // the two 2s are in each other's teeth, and one of them is in the spring's wheel's way
      const meshed = spread(on(1, 0, 2), on(2, 0, 2));
      expect(meshed.game.lanes()).toEqual([]);
      tap(meshed.hands, coil(meshed.game));
      expect(meshed.game.said).toBe('in the teeth');
      const free = spread(...ONES);
      tap(free.hands, coil(free.game));
      expect([free.hands.armed, free.hands.said, free.game.said]).toEqual(['chain', null, null]);
    });

    it('is nothing to arm once it is on', () => {
      const { game, hands } = spread(...ONES, chain(1, 2));
      tap(hands, coil(game));
      expect(hands.armed).toBe(null);
      expect(game.placed.filter(isChain)).toHaveLength(1);
    });
  });

  it('goes round the two a hint shows anywhere near the line between them, though another chain is nearer', () => {
    // the middle of the spring's chain to the far wheel is over the dial that the other two are nearest
    const l = readLevel({
      ...SPREAD,
      id: 'by',
      holes: [
        [5, 0],
        [5, 4],
        [2, 0],
        [-1, 0],
      ],
      dials: [
        { hole: 1, want: { n: 1, d: 1 }, tier: 1, size: 1 },
        { hole: 2, want: { n: 1, d: 1 }, tier: 1, size: 2 },
      ],
      middle: [2, 2],
    });
    const round = [chain(1, 2, 1), chain(0, 3)];
    const go = (hint: boolean) => {
      const { game } = newGame(null, { levels: [l], answers: { by: [[on(3, 0, 1), chain(0, 3)]] } });
      expect(game.place(on(3, 0, 1))).toBe(null);
      if (hint) expect(game.hint()).toEqual({ do: 'add', part: round[1] });
      const hands = new Hands(game);
      hands.look(eye, W, H);
      hands.down(1, ...coil(game), false);
      // along the other's line, down to where the two cross and back
      return [1.1, 0.9, 0, 0.9, 1.1].map((up) => {
        hands.move(1, ...spot(game, 2 + up * 0.75, up));
        return hands.heldChain!.on;
      });
    };
    expect(go(false)).toEqual([round[0], round[0], round[0], round[0], round[0]]);
    expect(go(true)).toEqual([round[0], round[1], round[1], round[1], round[0]]);
  });

  it('can be put everywhere it would go on every level, by a finger, with its answer’s wheels on', () => {
    let some = 0;
    for (const level of EVERY.filter((l) => l.chains))
      for (const touch of [true, false]) {
        const { game, hands } = rig(level.id);
        for (const p of wheelsOf(game.answers[level.id]![0])) expect(game.place(p)).toBe(null);
        for (const lane of game.lanes()) {
          drag(hands, coil(game), along(game, lane, 0.5, touch), touch);
          expect(chainsOf(game.placed), `${level.id} ${JSON.stringify(lane)}`).toEqual([lane]);
          sound(game);
          game.unchain();
          some++;
        }
      }
    expect(some).toBeGreaterThanOrEqual(16);
  });
});

describe('a wheel that is rusted on, under a finger', () => {
  const RUSTED = readLevel({
    id: 'rusted',
    name: 'Rusted',
    holes: [
      [0, 0],
      [4, 4],
      [3, 0],
      [0, 4],
    ],
    dials: [{ hole: 1, want: { n: 1, d: 1 }, tier: 0, size: 1 }],
    middle: [2, 2],
    tray: { kind: 'parts', sizes: [1, 2] },
    rusted: [{ hole: 2, tier: 0, size: 2 }],
  });
  const made = () => rusty(RUSTED);

  it('is not taken up, and the press says why, which is not what is said of a dial’s', () => {
    const { game, hands } = made();
    tap(hands, hole(game, 2, TIER_Z[0]));
    expect([game.placed, game.said]).toEqual([[], 'rusted on']);
    tap(hands, hole(game, 1, TIER_Z[0]));
    expect(game.said).toBe('stays');
    drag(hands, hole(game, 2, TIER_Z[0]), px(TRAY.x, TRAY.y));
    expect([game.held, game.placed]).toEqual([null, []]);
  });

  it('gives up the wheel that is over it, by a drag to the tray and by a press held on the two', () => {
    const { game, hands } = made();
    expect(game.place(on(2, 1, 1))).toBe(null);
    hands.down(1, ...hole(game, 2, TIER_Z[1]), true);
    wait(hands, 1);
    hands.move(1, W / 2, 20);
    // held long enough, a stack gives the lower of its two, and here that is not to be had
    expect(game.held).toEqual({ size: 1, from: { hole: 2, tier: 1 } });
    hands.cancel();
    expect(game.placed).toEqual([on(2, 1, 1)]);
    drag(hands, hole(game, 2, TIER_Z[1]), px(TRAY.x - 20, TRAY.y));
    expect(game.placed).toEqual([]);
  });

  it('does not change what a stack elsewhere gives, which held long enough is the lower of its two', () => {
    const { game, hands } = made();
    for (const p of [on(3, 0, 2), on(3, 1, 1)]) expect(game.place(p)).toBe(null);
    hands.down(1, ...hole(game, 3, TIER_Z[1]), true);
    wait(hands, 1);
    hands.move(1, W / 2, 20);
    expect(game.held).toEqual({ size: 2, from: { hole: 3, tier: 0 } });
  });

  it('has a wheel put on over it from the tray, by a drag and by two taps', () => {
    const { game, hands } = made();
    drag(hands, cell(game, 1), over(game, 2));
    expect(game.placed).toEqual([on(2, 1, 1)]);
    game.lift(2, 1);
    tap(hands, cell(game, 1));
    tap(hands, hole(game, 2));
    expect(game.placed).toEqual([on(2, 1, 1)]);
  });
});

describe('a belt under a finger', () => {
  const BELTED: Level = { ...SPREAD, id: 'belted', crossed: true };
  const spread = () => {
    const made = rusty(BELTED);
    for (const p of [on(1, 0, 1), on(2, 0, 1), on(3, 0, 1), chain(1, 2)]) expect(made.game.place(p)).toBe(null);
    return made;
  };
  /** So far along one of the two runs of the belt that is on, from one wheel to the other. */
  const at = (g: Game, side: 0 | 1, t: number): At => {
    const [c] = chainsOf(g.placed);
    const [ax, ay, bx, by] = runs(g.level, c, 1, 1)[side];
    const [mx, my] = g.level.middle;
    return px(PLATE.x + (ax + (bx - ax) * t - mx) * UNIT, PLATE.y + (ay + (by - ay) * t - my) * UNIT, TIER_Z[c.tier]);
  };

  it('is taken by either run, near a wheel and where the two cross, and goes back to the tray', () => {
    for (const side of [0, 1] as const)
      for (const t of [0.25, 0.5, 0.75]) {
        const { game, hands } = spread();
        drag(hands, at(game, side, t), px(TRAY.x - 20, TRAY.y));
        expect([chainsOf(game.placed), game.left('chain')], `run ${side} at ${t}`).toEqual([[], 1]);
      }
  });
});

describe('a drag that has hold of nothing', () => {
  /** A bare place: the corner of the plate, clear of every hole. */
  const BARE = px(PLATE.x - PLATE.w / 2 + 4, PLATE.y + PLATE.h / 2 - 4);
  const least = Math.min(W, H);

  it('is said for a look round, in shares of the lesser side, from where it began to be one', () => {
    for (const touch of [true, false]) {
      const { game, hands } = rig();
      const slop = touch ? 8 : 4,
        [x, y] = BARE;
      hands.down(1, x, y, touch);
      expect(hands.turn).toBe(null);
      hands.move(1, x + slop, y);
      expect(hands.turn).toBe(null);
      // nothing jumps: it is counted from there
      hands.move(1, x + slop + 1, y);
      expect(hands.turn!.x).toBeCloseTo(1 / least, 9);
      expect(hands.turn!.y).toBeCloseTo(0, 9);
      hands.move(1, x + slop + least / 10, y + least / 5);
      expect(hands.turn!.x).toBeCloseTo(0.1, 9);
      expect(hands.turn!.y).toBeCloseTo(0.2, 9);
      hands.up(1, x + slop + least / 10, y + least / 5);
      expect(hands.turn).toBe(null);
      expect([game.placed, game.said, hands.said]).toEqual([[], null, null]);
      sound(game);
    }
  });

  it('is not one that began on a wheel, the tray or the spring, whatever became of it', () => {
    const { game, hands } = rig();
    game.place(on(2, 0, 2));
    for (const from of [hole(game, 2), hole(game, 0), cell(game, 1)]) {
      hands.down(1, ...from, true);
      hands.move(1, from[0] + 30, from[1] - 30);
      hands.move(1, ...BARE);
      expect(hands.turn).toBe(null);
      hands.cancel();
    }
  });

  it('leaves what was tapped in the tray ready, and a tap is a tap still', () => {
    const { game, hands } = rig();
    tap(hands, cell(game, 2));
    drag(hands, BARE, [BARE[0] + 60, BARE[1] + 20]);
    expect(hands.armed).toBe(2);
    tap(hands, BARE);
    expect(hands.armed).toBe(null);
  });

  it('counts all of a first move that is a long one, but for the slip that made it a drag', () => {
    const { hands } = rig();
    hands.down(1, ...BARE, true);
    hands.move(1, BARE[0] + 100, BARE[1]);
    const once = hands.turn!.x;
    hands.move(1, BARE[0] + 200, BARE[1]);
    // so far again is as much again, and the slip
    const slip = hands.turn!.x - 2 * once;
    expect(once).toBeGreaterThan(0.1);
    expect(slip).toBeGreaterThan(0);
    expect(slip).toBeLessThan(0.05);
    hands.up(1, ...BARE);
    // the slip is along the way it went, whichever that is
    for (const [dx, dy] of [
      [60, -80],
      [-30, 40],
      [0, 50],
    ]) {
      hands.down(1, ...BARE, true);
      hands.move(1, BARE[0] + dx, BARE[1] + dy);
      const left = 1 - 8 / Math.hypot(dx, dy);
      expect(hands.turn!.x).toBeCloseTo((dx * left) / least, 9);
      expect(hands.turn!.y).toBeCloseTo((dy * left) / least, 9);
      hands.up(1, ...BARE);
    }
  });

  it('is none where the first that is seen of it is its being let go', () => {
    const { game, hands } = rig();
    hands.down(1, ...BARE, true);
    hands.up(1, BARE[0] + 90, BARE[1] + 90);
    expect(hands.turn).toBe(null);
    hands.step(1 / 60);
    expect([hands.turn, hands.said, game.placed]).toEqual([null, null, []]);
  });

  it('ends when the pointer is cancelled, or goes unheard, or another level is opened', () => {
    const begin = () => {
      const r = rig();
      r.hands.down(1, ...BARE, true);
      r.hands.move(1, BARE[0] + 50, BARE[1]);
      expect(r.hands.turn).not.toBe(null);
      return r;
    };
    const a = begin();
    a.hands.cancel();
    expect(a.hands.turn).toBe(null);
    const b = begin();
    b.hands.gone(1);
    expect(b.hands.turn).toBe(null);
    const c = begin();
    c.game.open('six');
    c.hands.step(1 / 60);
    expect(c.hands.turn).toBe(null);
  });

  it('is two fingers’ anywhere, by the middle of them, and what was in the hand goes back', () => {
    const { game, hands } = rig();
    game.place(on(2, 0, 2));
    const from = hole(game, 2);
    hands.down(1, ...from, true);
    hands.move(1, from[0] + 40, from[1]);
    expect(game.held).not.toBe(null);
    hands.down(2, from[0] + 100, from[1], true);
    expect(game.held).toBe(null);
    expect(game.placed).toHaveLength(1);
    expect(hands.turn).toEqual({ x: 0, y: 0 });
    // one of them going twice as far is the middle going as far
    hands.move(2, from[0] + 100 + least / 5, from[1]);
    expect(hands.turn!.x).toBeCloseTo(0.1, 9);
    hands.move(1, from[0] + 40, from[1] + least / 5);
    expect(hands.turn!.y).toBeCloseTo(0.1, 9);
    // a third is nobody's
    hands.down(3, 5, 5, true);
    hands.move(3, 50, 50);
    expect(hands.turn!.x).toBeCloseTo(0.1, 9);
    hands.up(1, from[0] + 40, from[1] + least / 5);
    expect(hands.turn).toBe(null);
    // and what is left of them takes nothing up until all are off
    hands.move(2, ...from);
    expect([hands.turn, game.held]).toEqual([null, null]);
    hands.up(2, ...from);
    hands.up(3, 50, 50);
    drag(hands, from, cell(game, 2));
    expect(game.placed).toHaveLength(0);
    sound(game);
  });

  it('ends with whichever of two fingers is lifted, and not with another', () => {
    for (const lifted of [1, 2, 3]) {
      const { hands } = rig();
      hands.down(1, ...BARE, true);
      hands.down(2, BARE[0] + 80, BARE[1] + 80, true);
      hands.down(3, BARE[0] + 20, BARE[1] + 90, true);
      hands.up(lifted, ...BARE);
      expect(hands.turn === null, `${lifted}`).toBe(lifted < 3);
    }
  });

  it('is all there is while the plate is not what is looked at', () => {
    const { game, hands } = rig();
    game.place(on(2, 0, 2));
    hands.blind = true;
    const from = hole(game, 2);
    tap(hands, from);
    tap(hands, cell(game, 1));
    expect([game.placed, hands.armed, hands.said]).toEqual([[on(2, 0, 2)], null, null]);
    hands.down(1, ...from, true);
    hands.move(1, from[0] + 20, from[1]);
    hands.move(1, from[0] + 40, from[1]);
    expect(game.held).toBe(null);
    expect(hands.turn!.x).toBeCloseTo(32 / least, 9);
    hands.up(1, from[0] + 40, from[1]);
    // what was made ready before stays so, and is put nowhere
    hands.blind = false;
    tap(hands, cell(game, 1));
    hands.blind = true;
    tap(hands, hole(game, 1));
    expect([game.placed, hands.armed]).toEqual([[on(2, 0, 2)], 1]);
    hands.blind = false;
    tap(hands, cell(game, 1));
    expect(hands.armed).toBe(null);
    hands.blind = true;
    // nor does looking back at it make a press of one that began before
    hands.down(1, ...from, true);
    hands.blind = false;
    hands.up(1, ...from);
    expect(game.placed).toEqual([on(2, 0, 2)]);
  });
});

describe('the hands with the scene turned', () => {
  it('take up and put down what is seen under the finger', () => {
    for (const [side, up] of [
      [0.4, 0.2],
      [-0.4, -0.2],
    ]) {
      const { game, hands } = rig();
      const round = leaned({ ...eye, position: [...eye.position], target: [...eye.target] }, side, up);
      hands.look(round, W, H);
      const at = (x: number, y: number, z = 0): At => {
        const [u, v] = seenAt(round, x, y, z);
        return [u * W, v * H];
      };
      const c = planTray(game.level).cells.find((cell) => cell.size === 2)!;
      const [hx, hy] = holeAt(game.level, 2);
      const [x, y] = at(hx, hy);
      drag(hands, at(c.x, TRAY.y), [x, y + LIFT / 2]);
      expect(game.placed).toEqual([on(2, 0, 2)]);
      tap(hands, at(hx, hy, TIER_Z[0]));
      expect(game.placed).toEqual([on(2, 1, 2)]);
    }
  });
});
