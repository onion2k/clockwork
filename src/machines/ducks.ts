/**
 * Ducks that cross a road. The spring takes the carts along it by the teeth
 * under them, one to every turn. The last wheel brings the ducks out of the
 * hedge and down over the road on a blue walk. Where they stand for each cart
 * it goes by between two of them; where they never wait they walk out under it,
 * and are bumped back over the kerb to see stars.
 */
import type { Vec2 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { ball, blocked, carved, darker, DYE, dyed, faded, GRAIN, limb, MATT, metalled, rise, shifted, tipped, VARNISH, type Dye } from '../carve'; // prettier-ignore
import { each } from '../craft';
import { isHit, WAYS } from '../halts';
import type { HaltPlan, Level } from '../level';
import { cut } from '../sheet';
import { plank, spun, trimmed } from './bakery';
import { boardsOf, type Make, type Put, type Write } from './boards';
import { head } from './folk';
import { along, footing, lampsOf, PITCH, rack, TEETH, toothed, TOOTH, WHEEL } from './shafts';

const WAY = WAYS.ducks,
  { box: BOX } = WAY,
  WIDE = BOX.w + 1,
  TAU = Math.PI * 2,
  REACH = BOX.w / 2;

// ---- where things are, by the rig's own measure and from the middle of the box ----

/** Where the ducks cross, how wide what they walk on is, and the middle of the teeth down the side of that. */
const X = 2.4,
  WALK = 8.4,
  EDGE = X - WALK / 2 - 0.9;
/** The middle of the road, of the teeth that take the carts along it, and how far down the board the walk begins. */
const ROAD = -3.4,
  ROW = ROAD - 4.4,
  ARCH = 13;
/** The two shafts, which are at one height, with a wheel of the same size on each: by the level's own axles. */
const SHAFTS = ROW - WHEEL,
  [RED, BLUE] = [13.4, EDGE - WHEEL];
/** Where the feet are of one that waits for a cart: the space before her is over the road then. */
const KERB = ROAD + PITCH / 2;
/** How far off the back of the well the first of them is, and how much nearer us each is that has come so far down. */
const [FAR, NEARER] = [2.8, 0.38];
/** A cart in so many pieces, each so long, and how far it goes in a stroke, which is once round for what takes it. */
const PIECES = 3,
  PIECE = 4.5,
  ROUND = 4 * PITCH;

const YELLOW: Dye = [0.92, 0.6, 0.05],
  WHITE: Dye = [0.9, 0.87, 0.78],
  BEAK: Dye = [0.92, 0.27, 0.02],
  GRASS: Dye = [0.1, 0.24, 0.05],
  HEDGE: Dye = [0.035, 0.12, 0.03],
  GREY: Dye = [0.15, 0.145, 0.15];

/** A duck, on her feet and looking at us: the second sort is white, and has a hat on. One that was bumped has her wings out and her beak open. */
function duck(coat: Dye, hat: boolean, bumped: boolean): Mesh {
  return mergeMeshes([
    ...[-1, 1].flatMap((s) => [
      dyed(shifted(ball(1.05, 0.35, 1.1, 10), s * 1.1, 0.35, 0.8), BEAK),
      dyed(shifted(tipped(ball(0.8, 1.7, 1.1, 12), 2, s * (bumped ? 1.5 : 0.25)), s * (bumped ? 3.4 : 2.5), bumped ? 3.4 : 2.5, 0), darker(coat, 0.86)), // prettier-ignore
      dyed(shifted(ball(0.52, 0.66, 0.3, 10), s * 0.92, 6.5, 1.55), [0.95, 0.94, 0.9], { rough: 0.6 }),
      dyed(shifted(ball(0.32, 0.44, 0.25, 8), s * (bumped ? 0.7 : 0.88), bumped ? 6.75 : 6.45, 1.8), DYE.ink, { rough: 0.3 }), // prettier-ignore
    ]),
    dyed(shifted(ball(2.5, 2.3, 1.7, 18), 0, 2.6), coat),
    dyed(shifted(ball(2.05, 1.95, 1.6, 18), 0, 6), coat),
    dyed(shifted(ball(1.15, bumped ? 0.32 : 0.42, 0.9, 12), 0, bumped ? 5.5 : 5.2, 1.7), BEAK),
    ...(bumped ? [dyed(shifted(ball(0.95, 0.34, 0.7, 12), 0, 4.65, 1.6), darker(BEAK, 0.7))] : []),
    ...(hat
      ? [
          dyed(shifted(ball(2.1, 0.5, 1.7, 14), 0, 7.4, 0.1), DYE.plum),
          dyed(shifted(ball(1.2, 0.9, 1.1, 12), 0, 8, 0.1), DYE.plum),
        ]
      : [dyed(limb([[0, 7.7, 0], [0.1, 8.6, 0.1], [0.7, 8.9, 0.2]], [0.3, 0.25, 0.1], 6), coat)]), // prettier-ignore
  ]);
}
/** What goes round the head of one that was bumped. */
const stars = (): Mesh =>
  each(3, (i) => {
    const a = (i / 3) * TAU,
      line = Array.from({ length: 10 }, (_, k): Vec2 => {
        const r = k % 2 ? 0.42 : 1,
          at = Math.PI / 2 + (k * Math.PI) / 5;
        return [r * Math.cos(at), r * Math.sin(at)];
      });
    return dyed(shifted(cut(line, 0, 0.4, 0.1), 3 * Math.cos(a), 0.9 * Math.sin(a), 1.4 * Math.sin(-a)), DYE.gold, { glow: 0.5 }); // prettier-ignore
  });

/** A piece of a cart from the back of it, on the road and about its own middle: what it is loaded with, and then who drives it. */
function piece(i: number): Mesh {
  const front = i === PIECES - 1,
    side: Vec2[] = front
      ? [[-PIECE / 2, 1.4], [PIECE / 2 - 0.6, 1.4], [PIECE / 2, 2.2], [PIECE / 2, 3], [0.2, 3.2], [-PIECE / 2, 4]] // prettier-ignore
      : [[-PIECE / 2, 1.4], [PIECE / 2, 1.4], [PIECE / 2, 4.2], [-PIECE / 2, 4.2]]; // prettier-ignore
  const load = i ? DYE.leaf : ([0.86, 0.3, 0.03] as Dye);
  return mergeMeshes([
    dyed(cut(side, 3, 2.9, 0.12), DYE.red),
    ...(front
      ? [dyed(shifted(ball(1.3, 1.5, 1.1, 12), -0.4, 4, 4.2), DYE.oak)]
      : [[-1.1, 4.4], [1.1, 4.4], [0, 5.9]].map(([x, y]) => dyed(shifted(ball(1.35, 1.15, 1.2, 12), x, y, 4.4), load))), // prettier-ignore
    // the teeth under it are what it is taken along by, and this is what holds it to those
    dyed(plank(0, 0.2, 1.4, 2.6, 3.4, 1.4), darker(DYE.red, 0.7)),
  ]);
}
const rolls = (): Mesh =>
  mergeMeshes([
    metalled(spun(2, 18, [1.2, 0.2, 1.2, 0.6, 1.55, 0.6, 1.65, 0.3, 1.65, 0]), DYE.brass, 0.7),
    dyed(spun(2, 14, [1.25, 0.15, 0, 0.15]), DYE.walnut),
    ...[0, 1].map((i) => metalled(carved([[-1.3, -0.2], [1.3, -0.2], [1.3, 0.2], [-1.3, 0.2]].map(([x, y]): Vec2 => (i ? [y, x] : [x, y])), 0.15, 0.3, { edge: 0.08, swell: 0, steps: 1 }), DYE.brass, 0.7)), // prettier-ignore
  ]);

/** Leaves, so many of them over so wide a bank, from so far up to so far. */
const bank = (x0: number, x1: number, y0: number, y1: number, z: number, n: number, r = 2.6): Mesh =>
  each(n, (i) => {
    const u = (i * 0.618) % 1,
      v = (i + 0.5) / n;
    return dyed(shifted(ball(r * (0.8 + 0.3 * ((i * 0.37) % 1)), r * 0.8, 0.9, 9), x0 + r + (x1 - x0 - 2 * r) * u, y1 - r * 0.6 + (y0 - y1 + r) * v, z), darker(HEDGE, 0.8 + 1.5 * (1 - v) * (0.5 + ((i * 0.71) % 1)))); // prettier-ignore
  });

export function drawDucks(level: Level, plan: HaltPlan, put: Put, pool: Make): Write {
  const boards = boardsOf(level, plan, put, pool),
    { set, actor, show } = boards;

  // ---- what stands still ----

  const arch: Vec2[] = Array.from({ length: 13 }, (_, i) => [
    X + 5.4 * Math.cos((i / 12) * Math.PI),
    ARCH + 4.6 + 5 * Math.sin((i / 12) * Math.PI),
  ]);
  set(
    MATT,
    // the hill, the road over it, and the kerbs of that
    faded(plank(0, 3, WIDE, 40, 0, 0.2), 1, -8, 14, darker(GRASS, 1.1), darker(GRASS, 0.7)),
    trimmed(dyed(plank(0, ROAD, WIDE, 8.4, 0.2, 0.3), GREY)),
    ...[ROAD + 4.6, ROAD - 4.6].map((y) => each(9, (i) => dyed(shifted(blocked(WIDE / 9 - 0.2, 1, 0.3, 0.9, 0.2), -WIDE / 2 + (i + 0.5) * (WIDE / 9), y), DYE.stone))), // prettier-ignore
    // flowers in the grass, and the hedge along the top with a way through it
    ...[[-19, 6], [-13, 9.4], [-9.4, 4.4], [12, 9], [20.6, 4.6], [-17.4, 11]].map(([x, y], i) => mergeMeshes([dyed(shifted(ball(0.75, 0.75, 0.25, 8), x, y, 0.5), i % 2 ? WHITE : [0.8, 0.36, 0.5]), dyed(shifted(ball(0.3, 0.3, 0.3, 6), x, y, 0.7), DYE.gold)])), // prettier-ignore
    dyed(cut([[X + 5.4, ARCH - 0.4], ...arch, [X - 5.4, ARCH - 0.4]], 0.2, 0.4, 0.05), [0.006, 0.012, 0.006]),
    bank(-REACH - 1, X - 4.6, ARCH, 24, 1.6, 26),
    bank(X + 4.6, REACH + 1, ARCH, 24, 1.6, 20),
    ...footing(ROW - 1.5, WIDE, BOX.foot),
    // what they go down behind, and what one that was bumped sits on
    bank(X - 7.4, X + 7.4, BOX.foot, -13.6, 9.9, 16, 2.4),
    dyed(shifted(ball(4.6, 1.5, 1.4, 14), 17, KERB + 1.2, 0.9), darker(GRASS, 1.6)),
  );
  set(
    GRAIN,
    metalled(limb([[X - 6, ARCH - 0.4, 2], ...arch.map(([x, y]): [number, number, number] => [x + (x - X) * 0.1, y + 0.3, 2]).reverse(), [X + 6, ARCH - 0.4, 2]], 0.4, 8), DYE.oak, 1), // prettier-ignore
  );
  const light = lampsOf(boards, 5, (i) => [i < 3 ? -20 + i * 4.6 : 13 + (i - 3) * 5.6, 20.6, 3.4], 0.8);

  // ---- what moves ----

  const slats = actor(trimmed(dyed(shifted(blocked(WALK, TOOTH - 0.3, 0.7, 0.8, 0.15), 0, 0), DYE.blue)), VARNISH, 20), // prettier-ignore
    teeth = actor(tipped(rack(0.7, 1.6), 2, -Math.PI / 2), VARNISH, 20),
    wheel = actor(toothed(WHEEL, TEETH, DYE.blue, 1.6), VARNISH),
    reds = actor(toothed(WHEEL, TEETH, DYE.red, 1.6), VARNISH),
    rails = actor(rack(3.4, 1.4, DYE.red), VARNISH, 24),
    carts = Array.from({ length: PIECES }, (_, i) => actor(piece(i), VARNISH, 3)),
    drivers = (['glad', 'sorry'] as const).map((mood) => actor(head('dog', mood), MATT, 2)),
    wheels = actor(rolls(), VARNISH, 6),
    flock = [false, true].map((hat) => actor(duck(hat ? WHITE : YELLOW, hat, false), MATT, 5)),
    bumped = [false, true].map((hat) => actor(duck(hat ? WHITE : YELLOW, hat, true), MATT)),
    dizzy = actor(stars(), MATT);
  /** Whether it is the one in three of them that has a hat. */
  const hatted = (which: number) => (((which % 3) + 3) % 3 === 0 ? 1 : 0);

  return ({ halt, lamps }) => {
    const { a, b, things, last, inStep, good } = halt!,
      stroke = a - Math.round(a),
      gone = (b - Math.floor(b)) * PITCH;
    // the walk goes down, with its teeth on the side that the wheel is at
    for (let y = ARCH + 3 - (gone % TOOTH); y > BOX.foot - TOOTH; y -= TOOTH) {
      if (y < ARCH + 1) show(slats, X, y);
      if (y < ARCH) show(teeth, EDGE, y);
    }
    show(wheel, BLUE, SHAFTS, 0.7, (ARCH + 3 - gone - SHAFTS) / WHEEL + TAU / (2 * TEETH));
    along(REACH, X, a * 4, (x) => show(rails, x, ROW), TOOTH);
    show(reds, RED, SHAFTS, 3.4, Math.PI / 2 + TAU / (2 * TEETH) - (a * 4 * PITCH - (RED - X)) / WHEEL);

    // ---- the carts: one is over the walk in the middle of every stroke ----

    const glad = inStep || good || !last.marks;
    for (const k of [-1, 0, 1]) {
      const x = X + (stroke + k) * ROUND;
      for (let i = 0; i < PIECES; i++) {
        const at = x + (i - (PIECES - 1) / 2) * PIECE;
        if (Math.abs(at) < REACH + PIECE / 2) show(carts[i], at, ROAD - 3.4);
        if (i === PIECES - 1 && Math.abs(at) < REACH + 2.4) show(drivers[glad ? 0 : 1], at - 0.2, ROAD + 3.2, 3.7, 0, 0.72); // prettier-ignore
      }
      for (const off of [-4.4, 4.2]) if (Math.abs(x + off) < REACH + 2) show(wheels, x + off, ROAD - 2, 5.9, -(a * ROUND) / 1.65); // prettier-ignore
    }

    // ---- the ducks ----

    for (const one of things) {
      const { live, past } = one,
        y = KERB - past * PITCH,
        which = Math.round(b - past);
      if (!live || isHit(one) || y > BOX.top + 2) continue;
      const jogs = Math.sin(b * TAU * 2);
      show(flock[hatted(which)], X, y + 0.35 * Math.abs(jogs), FAR + NEARER * Math.max(0, Math.min(PITCH, KERB - y)), 0.07 * jogs * (which % 2 ? 1 : -1)); // prettier-ignore
    }
    if (last.marks && isHit(last)) {
      // since the cart was at her: over the kerb, on her tail, and off behind the bank before the next
      const since = stroke < -0.16 ? stroke + 1 : stroke,
        fly = rise(-0.16, 0.14, since),
        sink = rise(0.66, 0.8, since),
        from = Math.max(ROAD - 2, KERB + last.mark[0].at * PITCH);
      const x = X + (17 - X) * fly,
        y = from + (KERB + 2 - from) * fly + 7 * Math.sin(Math.PI * fly) - 9 * sink;
      if (sink < 1) show(bumped[hatted(last.which)], x, y, 6.6 - 4.6 * rise(0.6, 1, fly), -TAU * fly, 1 - 0.7 * sink);
      if (fly === 1 && !sink) show(dizzy, x, y + 9.4, 3.4, 0.25 * Math.sin(a * TAU * 2));
    }
    light(lamps);
  };
}
