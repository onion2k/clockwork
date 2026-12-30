/**
 * The hands: what a finger or a mouse does to the plate. It is told where
 * each pointer is on the screen, in CSS pixels, and of time, and knows
 * nothing of the page: what it works on is the game, and what it gives back
 * is what the picture needs to show of a hand at work.
 *
 * A press is on a size in the tray, a wheel on the plate, the chain in
 * either, the empty place of a wheel that is missing, or nothing. The spring's
 * wheel and a dial's do not come up, nor does the one that is not there, and
 * each says so. Moved far enough it is a drag, which carries what it is on; let go where
 * it is, a tap; held still on a stack, a look under its upper wheel.
 *
 * A chain is carried as a wheel is. Over the plate it shows itself round the
 * two wheels whose lane the finger is nearest, of all that would have it, and
 * goes round those when it is let go: there is no such thing as a chain on one
 * wheel, waiting for the other.
 */
import type { Game, HeldStep, HeldWheel, Kind, Refused } from './game';
import type { Point, Size } from './level';
import { planTray, type TrayPlan } from './tray';
import { allWheels, chainsOf, fixed, runs, same, SPRING, type Chain, type Part, type Tier } from './train';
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
/** How near a run of the chain a press is on it: enough of a finger's width either way, on the smallest screen. */
const RUN = 6;
/** How long a press on a stack is still before the upper wheel lifts, and how long the lifting takes. */
const HOLD = 0.35,
  PEEK = 0.2;

type On =
  | { readonly kind: 'tray'; readonly size: Kind }
  | { readonly kind: 'chain'; readonly chain: Chain }
  | {
      readonly kind: 'wheel';
      readonly hole: number;
      readonly tier: Tier;
      readonly stack: boolean;
    }
  /** The empty place of a wheel that the tray has lost. */
  | { readonly kind: 'lost' }
  /**
   * A wheel that is the level's own, the spring's, a dial's or one rusted on, which does not come up. `over` is the spring's
   * where it changes over, which a tap does.
   */
  | { readonly kind: 'fixed'; readonly why: 'stays' | 'rusted on'; readonly over?: true };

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
  /** Whether it has carried something off, and the hole, or the two wheels, that aims at. */
  carrying: boolean;
  aim: number | null;
  lane: Chain | null;
  still: number;
  peeked: boolean;
  /** Whether the plate was not what was looked at as it began: it is on nothing, and says nothing. */
  readonly blind: boolean;
}

const NONE: readonly Part[] = [];

interface Held {
  size: Size;
  x: number;
  y: number;
  tier: Tier;
  /** Whether it is the stepper, which is drawn as a 2 that ticks. */
  ticks: boolean;
}

/** How far a point is from the line between two others, and how far along that the nearest of it is, from 0 to 1. */
function toLine([x, y]: Point, [ax, ay]: Point, [bx, by]: Point): { along: number; away: number } {
  const dx = bx - ax,
    dy = by - ay;
  const along = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return { along, away: Math.hypot(x - ax - along * dx, y - ay - along * dy) };
}

export class Hands {
  /** With reduced motion asked for, the upper wheel of a stack is lifted and put back without easing. */
  calm = false;
  /** What in the tray has been tapped, to be placed by a tap. */
  armed: Kind | null = null;
  /** The first of the two wheels an armed chain is to go round, where the one tapped could go with several. */
  private first: number | null = null;
  /** Why the last thing done did not go on, until the next press. */
  said: Refused | null = null;
  /** The holes what is in the hand, or is armed, would go in: of a chain, those of the wheels it would go round. */
  readonly rings: number[] = [];
  /** Every pair of wheels that would have the chain in the hand, or armed. */
  private lanes: readonly Chain[] = [];
  // one of each, written into: nothing is made each frame
  private readonly carried: Held = { size: 1, x: 0, y: 0, tier: 0, ticks: false };
  private readonly slack: { x: number; y: number; on: Chain | null } = {
    x: 0,
    y: 0,
    on: null,
  };
  private snapped = false;
  private met: readonly Part[] = NONE;
  private readonly lifted = { hole: 0, amount: 0 };
  /**
   * The pointers that are down, which is a handful at most. Only one that comes down alone starts a press, so after
   * one is broken off nothing is read until every pointer is up.
   */
  private readonly pointers = new Map<number, [x: number, y: number]>();
  private press: Press | null = null;
  /** The easel is what is looked at, and nothing on the plate can be taken hold of. */
  blind = false;
  /** Where what turns the scene was as it took hold, and how far it has gone since: a finger, or the middle of two. */
  private grip: [x: number, y: number] | null = null;
  private readonly went = { x: 0, y: 0 };
  private eye: Eye = eyeFor(1, 1);
  private width = 1;
  private height = 1;
  /** How far above a finger a wheel is drawn on this screen, in pixels. */
  private lift = 0;
  private seen: Game['placed'];
  private level: Game['level'];
  private half: Game['half'];
  private tray: TrayPlan;

  constructor(private readonly game: Game) {
    this.seen = game.placed;
    this.level = game.level;
    this.half = game.half;
    this.tray = planTray(game.level);
  }

  /**
   * How far a drag that has hold of nothing has gone, or two fingers wherever they are, in shares of the lesser side of
   * the screen: it is for a look round, and touches nothing on the plate. Null where there is none.
   */
  get turn(): { readonly x: number; readonly y: number } | null {
    return this.grip && this.went;
  }

  /** The wheel being carried, as the picture draws it. */
  get held(): Held | null {
    const held = this.press?.carrying && this.game.held;
    return held && held.size !== 'chain' ? this.carried : null;
  }

  /** The chain being carried: where the finger has it, and the two wheels it is drawn round and will go on. */
  get heldChain(): {
    readonly x: number;
    readonly y: number;
    readonly on: Chain | null;
  } | null {
    return this.press?.carrying && this.game.held?.size === 'chain' ? this.slack : null;
  }

  /** The hole the wheel in the hand is drawn over, and goes in if it is let go; null where it is over none. */
  get over(): number | null {
    return this.held && this.snapped ? this.press!.aim : null;
  }

  /** The tier it goes to there; and the wheels it would turn there, or be turned by. */
  get going(): Tier | null {
    return this.over === null ? null : this.carried.tier;
  }

  get links(): readonly Part[] {
    return this.over === null ? NONE : this.met;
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
    this.pointers.set(id, [x, y]);
    if (this.pointers.size > 1) {
      this.drop();
      if (this.pointers.size === 2) this.grasp();
      return;
    }
    this.said = null;
    this.game.hush();
    const on = this.blind ? null : this.under(x, y);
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
      lane: null,
      still: 0,
      peeked: false,
      blind: this.blind,
    };
  }

  move(id: number, x: number, y: number) {
    this.sync();
    const at = this.pointers.get(id);
    if (at) [at[0], at[1]] = [x, y];
    this.moved(id, x, y);
    this.turned();
  }

  /** What the finger that began the press does by going there. */
  private moved(id: number, x: number, y: number) {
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

  /** What turns the scene has hold of it from here: where it is now, if nothing else is said. */
  private grasp(from = this.middle()) {
    this.grip = from;
    this.went.x = this.went.y = 0;
  }
  /** Where on its way a press had gone too far to be a slip: a finger may go a long way in its first move, and that is counted. */
  private slipped({ x0, y0, x, y, touch }: Press): [x: number, y: number] {
    const far = (touch ? SLOP.finger : SLOP.mouse) / Math.hypot(x - x0, y - y0);
    return [x0 + (x - x0) * far, y0 + (y - y0) * far];
  }
  /** How far what has hold of the scene has gone, if anything has. */
  private turned() {
    const { grip } = this;
    if (!grip) return;
    const [x, y] = this.middle(),
      side = Math.min(this.width, this.height);
    this.went.x = (x - grip[0]) / side;
    this.went.y = (y - grip[1]) / side;
  }
  /** The middle of the first two pointers that are down, or where the only one is. */
  private middle(): [x: number, y: number] {
    const [a, b = a] = this.pointers.values();
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  }

  up(id: number, x: number, y: number) {
    const two = [...this.pointers.keys()].indexOf(id);
    this.pointers.delete(id);
    // one of those that had hold of the scene
    if (two === 0 || two === 1) this.grip = null;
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
    if (press.carrying) this.said = this.letGo(press);
    else if (!press.dragging && !press.peeked) this.tap(press);
    this.refresh();
  }

  /** A pointer is up, and where was not heard: it was let go where it was last seen, since that is what was drawn. */
  gone(id: number) {
    const { x, y } = this.press ?? { x: 0, y: 0 };
    this.up(id, x, y);
  }

  private letGo(press: Press): Refused | null {
    const { game } = this;
    if (game.held?.size !== 'chain') return game.drop(press.aim);
    if (press.lane) return game.drop(press.lane);
    // over the plate and round nothing, it says why of the two wheels it was nearest
    const why = this.inTray(press.x, press.y) ? null : this.noLane(press.x, press.y);
    game.drop(null);
    return why && game.refuse(why);
  }

  /** Every pointer is gone: what is held goes back. */
  cancel() {
    this.drop();
    this.pointers.clear();
    this.grip = null;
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
    const turned = game.half !== this.half;
    this.half = game.half;
    // something else has put back what was being carried
    if (this.press?.carrying && !game.held) this.press = null;
    else if (game.placed === this.seen && game.level === this.level) {
      // the spring's wheel has changed over under a finger that is still, and what is carried may now go elsewhere
      if (turned && this.press?.carrying) this.carry(this.press);
      return;
    }
    if (game.level !== this.level) {
      this.level = game.level;
      this.tray = planTray(game.level);
      this.disarm();
      this.lifted.amount = 0;
      // a press begun on the level that was is nothing on this one
      this.press = this.grip = null;
    }
    if (this.armed !== null && game.left(this.armed) <= 0) this.disarm();
    // the wheel it was to go round first may have gone
    this.first = null;
    this.refresh();
  }

  /** The rings for what is in the hand or armed. */
  private refresh() {
    const { game } = this;
    this.seen = game.placed;
    this.rings.length = 0;
    this.lanes = [];
    const size = this.press?.carrying ? game.held?.size : this.armed;
    if (!size) return;
    if (size === 'chain') {
      this.lanes = game.lanes();
      const { first } = this;
      for (const { from, to } of this.lanes)
        for (const hole of [from, to])
          if (hole !== first && (first === null || from === first || to === first) && !this.rings.includes(hole))
            this.rings.push(hole);
      return;
    }
    for (let hole = 0; hole < game.level.holes.length; hole++)
      if (typeof game.landing(size, hole) === 'number') this.rings.push(hole);
  }

  private disarm() {
    this.armed = this.first = null;
  }

  /** A press moved far enough is a drag, and takes up what it was on. */
  private begin(press: Press) {
    press.dragging = true;
    const { on } = press;
    if (!on) {
      // what was tapped in the tray is ready still: it was only a look round, or, where it is up already, not even that
      if (this.pointers.size) this.grasp(this.slipped(press));
      return;
    }
    // there is nothing there to take, and what is ready in the tray stays so, as it does at any empty part of it
    if (on.kind === 'lost') {
      this.said = this.game.refuse('missing');
      return;
    }
    this.disarm();
    if (on.kind === 'fixed') this.said = this.game.refuse(on.why);
    else press.carrying = this.take(on, press.peeked) === null;
    this.refresh();
  }

  private take(on: Exclude<On, { kind: 'fixed' | 'lost' }>, peeked: boolean): Refused | null {
    const { game } = this;
    if (on.kind === 'tray') return game.take(on.size);
    if (on.kind === 'chain') return game.takeChain();
    // from under a lifted wheel it is the lower one that comes, since that is what the finger is on
    // a stack that has been looked into gives the lower of its two, unless that one is rusted on
    const lower = peeked && !game.level.rusted.some((w) => w.hole === on.hole);
    return game.takeOff(on.hole, lower ? 0 : on.tier);
  }

  /** What is carried where the finger has it, or over the hole, or round the wheels, it aims at, where they will have it. */
  private carry(press: Press) {
    const held = this.game.held!;
    const { x } = press;
    const lift = press.touch ? this.lift : 0;
    const y = press.y - lift;
    if (held.size === 'chain') {
      press.lane = this.laneNear(x, press.y - lift / 2, press.lane);
      this.slack.on = press.lane;
      [this.slack.x, this.slack.y] = pointAt(this.eye, x / this.width, y / this.height, HELD_Z);
      return;
    }
    this.carryWheel(press, held, x, y, lift);
  }

  private carryWheel(press: Press, { size, from }: HeldWheel | HeldStep, x: number, y: number, lift: number) {
    press.aim = this.aimAt(x, press.y - lift / 2, this.over);
    let tier: Tier | Refused | null = null;
    // over the hole it came from it goes back as it was, whatever else it might fit
    if (press.aim !== null) tier = from?.hole === press.aim ? from.tier : this.game.landing(size, press.aim);
    const held = this.carried;
    const ticks = size === 'step',
      across = size === 'step' ? 2 : size;
    held.size = across;
    held.ticks = ticks;
    this.snapped = typeof tier === 'number';
    if (typeof tier === 'number') {
      const [hx, hy] = holeAt(this.game.level, press.aim!);
      const p = inFront(this.eye, hx, hy, TIER_Z[tier], HELD_Z);
      held.x = p.x;
      held.y = p.y;
      held.tier = tier;
      this.met = this.game.links({ hole: press.aim!, tier, size: across });
    } else {
      [held.x, held.y] = pointAt(this.eye, x / this.width, y / this.height, HELD_Z);
      // the stepper is on top wherever it is
      held.tier = from?.tier ?? (ticks ? 1 : 0);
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
    if (press.blind) return;
    const { game } = this;
    const { on } = press;
    if (on?.kind === 'tray') {
      const again = this.armed === on.size;
      this.disarm();
      if (!again) this.armed = on.size;
      // taken hold of, which stops the spring of a level that waits
      game.halt();
      const why = this.armed === 'chain' ? this.nowhere() : null;
      if (why) this.said = game.refuse(why);
      return;
    }
    if (on?.kind === 'lost') {
      // puts down what is ready, as a tap on any empty part of the tray does
      this.disarm();
      this.said = game.refuse('missing');
      return;
    }
    if (this.armed === 'chain') this.tapChain(press.x0, press.y0);
    else if (this.armed !== null) {
      const hole = this.holeNear(press.x0, press.y0, TOUCH);
      if (hole === null) {
        this.disarm();
        return;
      }
      const size = this.armed;
      const tier = game.landing(size, hole);
      if (typeof tier === 'string') this.said = game.refuse(tier);
      else {
        this.said = game.place(size === 'step' ? { hole, tier, size: 2, ticks: true } : { hole, tier, size });
        game.letGo({ hole, tier });
      }
      // a budget stays armed while it has room, since any size may be taken again
      if (!this.said && (game.level.tray.kind !== 'budget' || game.left(size) <= 0)) this.disarm();
    } else if (on?.kind === 'chain') {
      const { tier, from, to } = on.chain;
      this.said = game.moveChain({ tier: tier ? 0 : 1, from, to });
    } else if (on?.kind === 'fixed') {
      // a spring's wheel that changes over does so for a tap, and says why not only where it will not
      if (!on.over || (!game.swap() && game.solved)) this.said = game.refuse(on.why);
    } else if (on) {
      const { hole, tier } = on;
      // on a level with two steppers a tap turns one to the other half of the beat; with one there is nowhere to turn it to
      if (game.level.steps !== 2 || tier !== 1 || !game.face(hole))
        this.said = game.move({ hole, tier }, { hole, tier: tier ? 0 : 1 });
    }
  }

  /**
   * A tap with the chain armed. Between two wheels, it goes round those; on one that could go with only one other, it
   * goes round the two; and on one that could go with several, the next tap says which.
   */
  private tapChain(x: number, y: number) {
    const { game, first } = this;
    const hole = this.holeNear(x, y, TOUCH);
    const on = this.lanes.filter(({ from, to }) => hole === from || hole === to);
    const both = on.filter(({ from, to }) => first !== null && (first === from || first === to));
    const others = new Set(on.map(({ from, to }) => (from === hole ? to : from)));
    if (hole !== null && others.size > 1 && !both.length) {
      this.first = hole;
      return;
    }
    const these = both.length ? both : on;
    const lane = these.length ? (these.find((l) => this.hinted(l)) ?? these[0]) : this.laneNear(x, y, null);
    if (lane) this.said = game.place(lane);
    else {
      const why = this.inTray(x, y) ? null : this.noLane(x, y);
      // where there is somewhere for it to go, a tap elsewhere only puts it down
      if (why && !this.lanes.length) this.said = game.refuse(why);
    }
    this.disarm();
  }

  /** The tier of the highest wheel in a hole, or null where there is none. */
  private top(hole: number): Tier | null {
    let top: Tier | null = null;
    for (const p of allWheels(this.game.half, this.game.placed))
      if (p.hole === hole && (top === null || p.tier > top)) top = p.tier;
    return top;
  }

  private inTray(x: number, y: number): boolean {
    return pointAt(this.eye, x / this.width, y / this.height)[1] < TRAY.y + TRAY.h / 2;
  }

  /** The size of the wheel in a hole, on a tier, of one that a chain is or would be round. */
  private sizeAt(hole: number, tier: Tier): Size {
    return allWheels(this.game.half, this.game.placed).find((p) => p.hole === hole && p.tier === tier)?.size ?? 1;
  }

  /**
   * How far a point of the screen is from the line between two wheels, and how far outside a chain round them. It is
   * told on the lower tier's plane whichever they are on, so that two over the same two holes are as near as each other.
   */
  private fromLane({ tier, from, to }: Chain, x: number, y: number): { middle: number; outside: number } {
    const { level } = this.game;
    const p = pointAt(this.eye, x / this.width, y / this.height, TIER_Z[0]);
    const a = holeAt(level, from),
      b = holeAt(level, to);
    const { along, away } = toLine(p, a, b);
    const ra = this.sizeAt(from, tier),
      rb = this.sizeAt(to, tier);
    return { middle: away, outside: away - (ra + (rb - ra) * along) * UNIT };
  }

  /**
   * The pair a carried chain aims at: of those whose loop is in reach, the one whose middle line is nearest. One it is
   * drawn round already has it as a hole has a wheel, until it is out of that one's keeping or another is nearer by
   * as much as the keeping is longer than the reach. Of two as near as each other the lower comes first. But the two a
   * hint shows have it anywhere near the line between them, or another chain that crosses there would be had instead.
   */
  private laneNear(x: number, y: number, over: Chain | null): Chain | null {
    const shown = this.lanes.find((l) => this.hinted(l));
    if (shown && this.fromLane(shown, x, y).middle <= TOUCH) return shown;
    let near: Chain | null = null,
      best = Infinity;
    for (const lane of this.lanes) {
      const { middle, outside } = this.fromLane(lane, x, y);
      if (outside > AIM || middle >= best) continue;
      near = lane;
      best = middle;
    }
    const still = over && this.lanes.find((l) => same(l, over));
    if (!still) return near;
    const { middle, outside } = this.fromLane(still, x, y);
    if (outside > KEEP) return near;
    return near === null || middle - best <= KEEP - AIM ? still : near;
  }

  private hinted(lane: Chain): boolean {
    const part = this.game.shown?.part;
    return !!part && same(part, lane);
  }

  /** Why the chain can go nowhere on the plate as it is, of the first two wheels there are; null where it can. */
  private nowhere(): Refused | null {
    const { game } = this;
    const whys = game.pairs().map((pair) => game.whyNot(pair));
    return whys.includes(null) ? null : (whys[0] ?? 'no wheels');
  }

  /** Why the chain does not go where it is let go: of the two wheels nearest, or that there are no two. */
  private noLane(x: number, y: number): Refused | null {
    const { game } = this;
    let why: Refused = 'no wheels',
      best = Infinity,
      any = false;
    for (const lane of game.pairs()) {
      any = true;
      const { middle, outside } = this.fromLane(lane, x, y);
      if (outside > AIM || middle >= best) continue;
      best = middle;
      why = game.whyNot(lane) ?? why;
    }
    // away from every pair there is, it has only been put down
    return any && best === Infinity ? null : why;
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
    const stands = !level.rig && level.dials.some((d) => d.hole === hole) ? DIAL_Z : top === null ? 0 : TIER_Z[top];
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

  /** How far a point of the screen is from the nearer run of a chain on the plate. */
  private fromRuns(chain: Chain, x: number, y: number): number {
    const { level } = this.game;
    const [px, py] = pointAt(this.eye, x / this.width, y / this.height, TIER_Z[chain.tier]);
    // the runs are in the level's own sizes, and so is the point
    const p: Point = [(px - PLATE.x) / UNIT + level.middle[0], (py - PLATE.y) / UNIT + level.middle[1]];
    const both = runs(level, chain, this.sizeAt(chain.from, chain.tier), this.sizeAt(chain.to, chain.tier));
    return UNIT * Math.min(...both.map(([ax, ay, bx, by]) => toLine(p, [ax, ay], [bx, by]).away));
  }

  /** What a press here is on. */
  private under(x: number, y: number): On | null {
    const { game } = this;
    const [wx, wy] = pointAt(this.eye, x / this.width, y / this.height);
    const { cells, step, chain: coil, cellW, lost } = this.tray;
    const inCell = (cell: { readonly x: number }) =>
      Math.abs(wx - cell.x) <= cellW / 2 && Math.abs(wy - TRAY.y) <= TRAY.h / 2;
    for (const cell of cells) if (inCell(cell) && game.left(cell.size) > 0) return { kind: 'tray', size: cell.size };
    if (step && inCell(step) && game.left('step') > 0) return { kind: 'tray', size: 'step' };
    if (coil && inCell(coil) && game.left('chain') > 0) return { kind: 'tray', size: 'chain' };
    // once any there are of that size have gone, the cell is that of the one that never was
    if (lost && cells.some((cell) => cell.size === lost.size && inCell(cell))) return { kind: 'lost' };

    const own = fixed(game.half),
      wheels = allWheels(game.half, game.placed);
    const { rusted } = game.level;
    // the player's may be over one that is rusted on, and is the only thing there to be lifted
    const wheel = (hole: number, tier: Tier): On =>
      own.some((w) => w.hole === hole && w.tier === tier)
        ? {
            kind: 'fixed',
            why: rusted.some((w) => w.hole === hole) ? 'rusted on' : 'stays',
            ...(game.level.over && hole === SPRING.hole && { over: true }),
          }
        : { kind: 'wheel', hole, tier, stack: wheels.filter((p) => p.hole === hole).length > 1 };
    const near = this.holeNear(x, y, TOUCH);
    const top = near === null ? null : this.top(near);
    const [chain] = chainsOf(game.placed) as [Chain?];
    const run = chain ? this.fromRuns(chain, x, y) : Infinity;
    // a chain over a wheel is what is seen there, unless the finger is nearer the wheel's middle
    if (top !== null && !(chain && chain.tier > top && run < RUN && run < this.fromHole(near!, x, y)))
      return wheel(near!, top);

    // or else the topmost disc under the finger, each read at the height it stands at; two on a tier never overlap
    for (const tier of [1, 0] as const) {
      for (const p of wheels)
        if (p.tier === tier && this.away(x, y, TIER_Z[tier], holeAt(game.level, p.hole)) <= p.size * UNIT)
          return wheel(p.hole, tier);
      if (chain?.tier === tier && run <= RUN) return { kind: 'chain', chain };
    }
    return null;
  }
}
