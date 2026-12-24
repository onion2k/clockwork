/**
 * The hands: what a finger or a mouse does to the plate. It is told where
 * each pointer is on the screen, in CSS pixels, and of time, and knows
 * nothing of the page: what it works on is the game, and what it gives back
 * is what the picture needs to show of a hand at work.
 *
 * A press is on a size in the tray, a wheel on the plate, or nothing. Moved
 * far enough it is a drag, which carries a wheel; let go where it is, a tap;
 * held still on a stack, a look under its upper wheel.
 */
import type { Game, Refused } from './game';
import type { Size } from './level';
import { CELL_W, planTray, type TrayPlan } from './tray';
import type { Tier } from './train';
import { DIAL_Z, HELD_Z, PLATE, TIER_Z, TRAY, UNIT, eyeFor, holeAt, inFront, pointAt, seenAt, type Eye } from './view';

/** How far a pointer may move, in pixels, and still be a tap or a hold. */
const SLOP = { finger: 8, mouse: 4 };
/**
 * How far above a finger the middle of the wheel it carries is drawn, in pixels, so that the finger does not hide it:
 * this, or a size's worth where that is less. What it aims with is halfway between the two, since some put the finger
 * on the hole and some the wheel, and either is near enough. Drawn further off, one of them would miss.
 */
const LIFT = 40;
/**
 * How near a hole, in the world's units, a press or a tap is on it; a carried wheel goes over it; and one that is over
 * it stays there, which is further, so that a slip as it is let go does not lose what was seen to be there.
 */
const TOUCH = 10,
  AIM = 12,
  KEEP = 14;
/** How long a press on a stack is still before the upper wheel lifts, and how long the lifting takes. */
const HOLD = 0.35,
  PEEK = 0.2;

type On =
  | { readonly kind: 'tray'; readonly size: Size }
  | { readonly kind: 'wheel'; readonly hole: number; readonly tier: Tier; readonly stack: boolean };

interface Press {
  readonly id: number;
  readonly touch: boolean;
  /** Where it began, and where it is. */
  readonly x0: number;
  readonly y0: number;
  x: number;
  y: number;
  on: On | null;
  dragging: boolean;
  /** Whether it has carried a wheel off, and the hole that wheel aims at. */
  carrying: boolean;
  aim: number | null;
  still: number;
  peeked: boolean;
}

interface Held {
  size: Size;
  x: number;
  y: number;
  tier: Tier;
}

export class Hands {
  /** With reduced motion asked for, the upper wheel of a stack is lifted and put back without easing. */
  calm = false;
  /** The size in the tray that has been tapped, to be placed by a tap. */
  armed: Size | null = null;
  /** Why the last thing done did not go on, until the next press. */
  said: Refused | null = null;
  /** The holes the wheel in the hand, or the armed size, would go in. */
  readonly rings: number[] = [];
  // one of each, written into: nothing is made each frame
  private readonly carried: Held = { size: 1, x: 0, y: 0, tier: 0 };
  private snapped = false;
  private readonly lifted = { hole: 0, amount: 0 };
  /**
   * The pointers that are down, which is a handful at most. Only one that comes down alone starts a press, so after
   * one is broken off nothing is read until every pointer is up.
   */
  private readonly pointers = new Set<number>();
  private press: Press | null = null;
  private eye: Eye = eyeFor(1, 1);
  private width = 1;
  private height = 1;
  /** How far above a finger a wheel is drawn on this screen, in pixels. */
  private lift = 0;
  private seen: Game['placed'];
  private level: Game['level'];
  private tray: TrayPlan;

  constructor(private readonly game: Game) {
    this.seen = game.placed;
    this.level = game.level;
    this.tray = planTray(game.level);
  }

  /** The wheel being carried, as the picture draws it. */
  get held(): Held | null {
    return this.press?.carrying && this.game.held ? this.carried : null;
  }

  /** The hole the wheel in the hand is drawn over, and goes in if it is let go; null where it is over none. */
  get over(): number | null {
    return this.held && this.snapped ? this.press!.aim : null;
  }

  /** The stack being looked into. */
  get peek(): { readonly hole: number; readonly amount: number } | null {
    return this.lifted.amount > 0 ? this.lifted : null;
  }

  /** The screen's size in CSS pixels, and the eye it is seen with. */
  look(eye: Eye, width: number, height: number) {
    this.eye = eye;
    this.width = width;
    this.height = height;
    const size = seenAt(eye, PLATE.x, PLATE.y)[1] - seenAt(eye, PLATE.x, PLATE.y + UNIT)[1];
    this.lift = Math.min(LIFT, size * height);
    if (this.press?.carrying) this.carry(this.press);
  }

  down(id: number, x: number, y: number, touch: boolean) {
    // a pointer pressed again was let go without our hearing of it
    if (this.pointers.has(id)) this.cancel();
    this.sync();
    this.pointers.add(id);
    if (this.pointers.size > 1) {
      this.drop();
      return;
    }
    this.said = null;
    this.game.hush();
    const on = this.under(x, y);
    this.press = {
      id,
      touch,
      x0: x,
      y0: y,
      x,
      y,
      on,
      dragging: false,
      carrying: false,
      aim: null,
      still: 0,
      peeked: false,
    };
  }

  move(id: number, x: number, y: number) {
    this.sync();
    const press = this.press;
    if (press?.id !== id) return;
    press.x = x;
    press.y = y;
    if (!press.dragging) {
      if (Math.hypot(x - press.x0, y - press.y0) <= (press.touch ? SLOP.finger : SLOP.mouse)) return;
      this.begin(press);
    }
    if (press.carrying) this.carry(press);
  }

  up(id: number, x: number, y: number) {
    this.pointers.delete(id);
    if (this.press?.id !== id) return;
    if (x < 0 || y < 0 || x > this.width || y > this.height) {
      this.drop();
      return;
    }
    // A hand slips a little as it lets go. What is carried goes where it was last seen, and that slip moves nothing;
    // further than that, where it is let go is where it last moved to.
    const { carrying, touch, x: seenX, y: seenY } = this.press;
    if (carrying && Math.hypot(x - seenX, y - seenY) <= (touch ? SLOP.finger : SLOP.mouse)) this.sync();
    else this.move(id, x, y);
    // either may have found that the level has gone, and the press with it
    const press = this.press as Press | null;
    if (!press) return;
    this.press = null;
    if (press.carrying) this.said = this.game.drop(press.aim);
    else if (!press.dragging && !press.peeked) this.tap(press);
    this.refresh();
  }

  /** Every pointer is gone: what is held goes back. */
  cancel() {
    this.drop();
    this.pointers.clear();
  }

  step(dt: number) {
    this.sync();
    const press = this.press;
    if (press && !press.dragging && !press.peeked && press.on?.kind === 'wheel' && press.on.stack) {
      press.still += dt;
      // a hair of slack, so that 0.35 s of sixtieths is 0.35 s
      if (press.still >= HOLD - 1e-9) {
        press.peeked = true;
        this.lifted.hole = press.on.hole;
      }
    }
    const up = !!this.press?.peeked && !this.press.dragging;
    const by = this.calm ? 1 : dt / PEEK;
    this.lifted.amount = up ? Math.min(1, this.lifted.amount + by) : Math.max(0, this.lifted.amount - by);
  }

  /** The press over, and the wheel it carried put back. */
  private drop() {
    if (this.press?.carrying) this.game.putBack();
    this.press = null;
    this.refresh();
  }

  /** Whatever the game has done by itself since it was last looked at. */
  private sync() {
    const { game } = this;
    // something else has put back what was being carried
    if (this.press?.carrying && !game.held) this.press = null;
    else if (game.placed === this.seen && game.level === this.level) return;
    if (game.level !== this.level) {
      this.level = game.level;
      this.tray = planTray(game.level);
      this.armed = null;
      this.lifted.amount = 0;
      // a press begun on the level that was is nothing on this one
      this.press = null;
    }
    if (this.armed !== null && game.left(this.armed) <= 0) this.armed = null;
    this.refresh();
  }

  /** The rings for what is in the hand or armed. */
  private refresh() {
    const { game } = this;
    this.seen = game.placed;
    this.rings.length = 0;
    const size = this.press?.carrying ? game.held?.size : this.armed;
    if (!size) return;
    for (let hole = 0; hole < game.level.holes.length; hole++)
      if (typeof game.landing(size, hole) === 'number') this.rings.push(hole);
  }

  /** A press moved far enough is a drag, and takes up the wheel it was on. */
  private begin(press: Press) {
    press.dragging = true;
    this.armed = null;
    const { on } = press;
    if (on) {
      // from under a lifted wheel it is the lower one that comes, since that is what the finger is on
      const why = on.kind === 'tray' ? this.game.take(on.size) : this.game.takeOff(on.hole, press.peeked ? 0 : on.tier);
      press.carrying = why === null;
    }
    this.refresh();
  }

  /** The carried wheel where the finger has it, or over the hole it aims at, where that will have it. */
  private carry(press: Press) {
    const { size, from } = this.game.held!;
    const { x } = press;
    const lift = press.touch ? this.lift : 0;
    const y = press.y - lift;
    press.aim = this.aimAt(x, press.y - lift / 2, this.over);
    let tier: Tier | Refused | null = null;
    // over the hole it came from it goes back as it was, whatever else it might fit
    if (press.aim !== null) tier = from?.hole === press.aim ? from.tier : this.game.landing(size, press.aim);
    const held = this.carried;
    held.size = size;
    this.snapped = typeof tier === 'number';
    if (typeof tier === 'number') {
      const [hx, hy] = holeAt(this.game.level, press.aim!);
      const p = inFront(this.eye, hx, hy, TIER_Z[tier], HELD_Z);
      held.x = p.x;
      held.y = p.y;
      held.tier = tier;
    } else {
      [held.x, held.y] = pointAt(this.eye, x / this.width, y / this.height, HELD_Z);
      held.tier = from?.tier ?? 0;
    }
  }

  /**
   * The hole a carried wheel aims at: the nearest in reach. One it is drawn over already has it until it is out of
   * that one's keeping, or another is nearer by as much as the keeping is longer than the reach.
   */
  private aimAt(x: number, y: number, over: number | null): number | null {
    const near = this.holeNear(x, y, AIM);
    if (over === null) return near;
    const away = this.fromHole(over, x, y);
    if (away > KEEP) return near;
    return near === null || away - this.fromHole(near, x, y) <= KEEP - AIM ? over : near;
  }

  private tap(press: Press) {
    const { game } = this;
    const { on } = press;
    if (on?.kind === 'tray') {
      this.armed = this.armed === on.size ? null : on.size;
      return;
    }
    if (this.armed !== null) {
      const hole = this.holeNear(press.x0, press.y0, TOUCH);
      if (hole === null) {
        this.armed = null;
        return;
      }
      const size = this.armed;
      const tier = game.landing(size, hole);
      this.said = typeof tier === 'string' ? game.refuse(tier) : game.place({ hole, tier, size });
      // a budget stays armed while it has room, since any size may be taken again
      if (!this.said && (game.level.tray.kind !== 'budget' || game.left(size) <= 0)) this.armed = null;
    } else if (on) {
      const { hole, tier } = on;
      this.said = game.move({ hole, tier }, { hole, tier: tier ? 0 : 1 });
    }
  }

  /** The tier of the highest wheel in a hole, or null where there is none. */
  private top(hole: number): Tier | null {
    let top: Tier | null = null;
    for (const p of this.game.placed) if (p.hole === hole && (top === null || p.tier > top)) top = p.tier;
    return top;
  }

  /** How far, on the screen's point read at height `z`, from a place on the plate. */
  private away(x: number, y: number, z: number, [hx, hy]: readonly [number, number]): number {
    const [wx, wy] = pointAt(this.eye, x / this.width, y / this.height, z);
    return Math.hypot(wx - hx, wy - hy);
  }

  /**
   * How far a point of the screen is from a hole. A hole is seen both at the plate and at whatever stands in it, a
   * dial's face well above its hole, so the point is read at both and the nearer counts.
   */
  private fromHole(hole: number, x: number, y: number): number {
    const { level } = this.game;
    const top = this.top(hole);
    const stands = level.dials.some((d) => d.hole === hole) ? DIAL_Z : top === null ? 0 : TIER_Z[top];
    const at = holeAt(level, hole);
    return Math.min(this.away(x, y, 0, at), this.away(x, y, stands, at));
  }

  /** The hole nearest a point of the screen, within `reach`. */
  private holeNear(x: number, y: number, reach: number): number | null {
    let near: number | null = null,
      best = reach;
    for (let hole = 0; hole < this.game.level.holes.length; hole++) {
      const away = this.fromHole(hole, x, y);
      if (away <= best) {
        near = hole;
        best = away;
      }
    }
    return near;
  }

  /** What a press here is on. */
  private under(x: number, y: number): On | null {
    const { game } = this;
    const [wx, wy] = pointAt(this.eye, x / this.width, y / this.height);
    for (const cell of this.tray.cells)
      if (Math.abs(wx - cell.x) <= CELL_W / 2 && Math.abs(wy - TRAY.y) <= TRAY.h / 2 && game.left(cell.size) > 0)
        return { kind: 'tray', size: cell.size };

    const wheel = (hole: number, tier: Tier): On => ({
      kind: 'wheel',
      hole,
      tier,
      stack: game.placed.filter((p) => p.hole === hole).length > 1,
    });
    const near = this.holeNear(x, y, TOUCH);
    const top = near === null ? null : this.top(near);
    if (top !== null) return wheel(near!, top);

    // or else the topmost disc under the finger, each read at the height it stands at; two on a tier never overlap
    for (const tier of [1, 0] as const)
      for (const p of game.placed)
        if (p.tier === tier && this.away(x, y, TIER_Z[tier], holeAt(game.level, p.hole)) <= p.size * UNIT)
          return wheel(p.hole, tier);
    return null;
  }
}
