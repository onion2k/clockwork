/** The hands: what a press is on, and what a finger or a mouse does from there, on the screen it is on. */
import { describe, expect, it } from 'vitest';
import { Hands } from '../src/drag';
import type { Game } from '../src/game';
import { checkInvariants } from '../src/invariants';
import { readLevel, type Size } from '../src/level';
import { LEVELS } from '../src/levels';
import { CELL_W, planTray } from '../src/tray';

import { DIAL_Z, HELD_Z, PLATE, TIER_Z, TRAY, UNIT, eyeFor, holeAt, inFront, pointAt, seenAt } from '../src/view';
import { newGame, on, play } from './helpers';

const W = 390,
  H = 844;
const eye = eyeFor(W, H);
type At = [number, number];

function rig(id = 'four-holes') {
  const made = newGame();
  made.game.open(id);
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

/** Four holes with a 2 and a 1 on the second hole. */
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
      tap(hands, px(c.x + dx * CELL_W, TRAY.y + dy * TRAY.h));
      expect(hands.armed).toBe(c.size);
      expect(g.held).toBe(null);
    }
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
    for (const level of LEVELS) {
      const { game, hands } = rig(level.id);
      const size = planTray(level).cells[0].size;
      for (let h = 1; h < level.holes.length; h++) {
        if (typeof game.landing(size, h) !== 'number') continue;
        drag(hands, cell(game, size), hole(game, h));
        expect(game.placed, `${level.id}: hole ${h}`).toMatchObject([{ hole: h, size }]);
        game.restart();
      }
    }
  });

  it('takes a finger that has the wheel itself over the hole, on every hole of every level', () => {
    for (const level of LEVELS) {
      const { game, hands } = rig(level.id);
      const size = planTray(level).cells[0].size;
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
    for (const level of LEVELS)
      for (const touch of [true, false]) {
        const { game, hands } = rig(level.id);
        const size = planTray(level).cells[0].size;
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

  it('never takes the spring', () => {
    const { game, hands } = rig();
    drag(hands, hole(game, 0), over(game, 1));
    expect(game.held).toBe(null);
    expect(game.placed).toEqual([]);
  });
});

describe('a tap', () => {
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

  it('at a dial is read at its face as well as at its hole', () => {
    const { game, hands } = rig('first-turn');
    tap(hands, cell(game, 2));
    tap(hands, hole(game, 1, 16.2));
    expect(game.placed).toEqual([on(1, 0, 2)]);
  });

  it('that cannot place says why and stays armed', () => {
    const { game, hands } = rig();
    tap(hands, cell(game, 2));
    tap(hands, hole(game, 0));
    expect(hands.said).toBe('the spring');
    expect(hands.armed).toBe(2);
  });

  it('keeps a budget armed while there is room', () => {
    const { game, hands } = rig('your-own-way');
    tap(hands, cell(game, 1));
    tap(hands, hole(game, 2));
    expect(game.placed).toHaveLength(1);
    expect(hands.armed).toBe(1);
    for (const h of [2, 3, 3, 4, 4, 1, 1]) tap(hands, hole(game, h));
    expect(game.placed).toHaveLength(8);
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

  it('is disarmed by a drag', () => {
    const { game, hands } = rig();
    tap(hands, cell(game, 2));
    drag(hands, [5, 5], [50, 50]);
    expect(hands.armed).toBe(null);
  });

  it('is disarmed by another level, and by the last of its size going', () => {
    const { game, hands } = rig();
    tap(hands, cell(game, 2));
    game.place(on(2, 0, 2));
    wait(hands, 1 / 60);
    expect(hands.armed).toBe(null);
    tap(hands, cell(game, 1));
    game.open('first-turn');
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
    for (const level of LEVELS) {
      const { game, hands } = rig(level.id);
      for (const part of game.answers[level.id]![0]) game.place(part);
      game.lift(game.placed[0].hole, game.placed[0].tier);
      const plate = JSON.stringify(game.placed);
      const sources: At[] = [
        ...planTray(level)
          .cells.filter((c) => game.left(c.size) > 0)
          .map((c) => cell(game, c.size)),
        ...game.placed.map((p): At => hole(game, p.hole, TIER_Z[p.tier])),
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
      dials: [{ hole: 1, want: { n: 1, d: 1 } }],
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
    const [dx, dy] = holeAt(game.level, 1);
    tap(hands, cell(game, 2));
    tap(hands, px(dx, dy + 9, DIAL_Z));
    expect(game.placed).toEqual([on(1, 0, 2)]);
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
      expect(game.placed.map((p) => p.hole)).toEqual([dial]);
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
