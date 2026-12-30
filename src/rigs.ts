/**
 * How a level's rig is let into the plate: the window all of it is seen
 * through, the well under that and the lamp in it, and a short slot over each
 * of the two chains that drive it. One on an easel is let into that in the
 * same way, and its chains are seen going over to it. The thing itself is one
 * of the machines in `machines`, each a file of its own.
 *
 * It is made again with the level, in pools sized then, and written each
 * frame from what the rig is doing. Where everything stands is `seat.ts`.
 */
import type { Vec2 } from 'artshape-render/geom/types';
import type { Mesh } from 'artshape-render/mesh/types';
import { dyed, faded, POURED, shaded, walled, type Dye } from './carve';
import { wire } from './cogs';
import { FINISH, finished, type Finish } from './finishes';
import {
  halves,
  isBoxed,
  isCranked,
  isHalt,
  isStage,
  isTrio,
  isTurner,
  onEasel,
  type HaltKind,
  type Level,
  type Point,
  type Runner,
  type Step,
  type TrioKind,
  type TurnerKind,
} from './level';
import type { Make, Put, Write } from './machines/boards';
import { drawBand } from './machines/band';
import { drawFry } from './machines/fry';
import { drawCakes } from './machines/cakes';
import { drawDraughtsman } from './machines/draughtsman';
import { drawDrawing } from './machines/drawing';
import { drawSand } from './machines/sand';
import { HALF } from './machines/halves';
import { lay, runOf, type Run } from './machines/links';
import { drawTrains } from './machines/trains';
import { Pool } from './pool';
import { alongRun, type Rig } from './rig';
import { reach, seat, UNDER_Z, type Box, type Port, type Seat } from './seat';
import { cut } from './sheet';
import { drawStage } from './stages';
import { drawHen } from './machines/hen';
import { drawMilk } from './machines/milk';
import { drawSew } from './machines/sew';
import { drawBread } from './machines/bread';
import { drawStation } from './machines/station';
import { drawSwings } from './machines/swings';
import { drawTheatre } from './machines/theatre';
import { drawHoist } from './machines/hoist';
import { drawBridge } from './machines/bridge';
import { drawDoor } from './machines/door';
import { drawNest } from './machines/nest';
import { drawIcehole } from './machines/icehole';
import { drawBear } from './machines/bear';
import { drawDog } from './machines/fetch';
import { drawMole } from './machines/mole';
import { drawDucks } from './machines/ducks';
import { drawHeron } from './machines/heron';
import { drawWheel } from './machines/wheel';
import { drawShow } from './machines/show';
import { drawStamp } from './machines/stamp';
import { EASEL, PLATE, TILT } from './view';
import { aslant, DEEP, PLATE_THICK, deep } from './well';

/** A half's chain, which is seen in the dark under the plate and gives a little light of its own. */
const LINKS: readonly [Finish, Finish, Finish] = [
  { ...HALF[0], surface: { ...HALF[0].surface, glow: 0.95 } },
  { ...HALF[1], surface: { ...HALF[1].surface, glow: 0.7 } },
  { ...HALF[2], surface: { ...HALF[2].surface, glow: 0.8 } },
];
/** How far a chain under the plate is flattened. */
const FLAT = 0.7;
/** What is seen past a chain: the back of the machine, dimly lit, and how far down it is. */
const BACK: Finish = { albedo: [0.12, 0.055, 0.02], roughness: 1, surface: { metal: 0, glow: 0.55 } };
const BACK_Z = -9.95;
/** What a well is lined with: at its lip, and at its floor. */
const LIP: Dye = [0.3, 0.15, 0.065],
  LINING: Dye = [0.085, 0.045, 0.03];

/** The outline of the opening all of it is seen through, and of a port. */
export const outline = ({ window }: Seat, out = 0, up = 0): Vec2[] =>
  window.map(([x, y], i): Vec2 => {
    const [ax, ay] = window[(i || window.length) - 1],
      [bx, by] = window[(i + 1) % window.length],
      long = Math.hypot(bx - ax, by - ay);
    return [x + (out * (by - ay)) / long, y + up - (out * (bx - ax)) / long];
  });
export function slot({ from, to, r }: Port, out = 0, up = 0): Vec2[] {
  const along = Math.atan2(to[1] - from[1], to[0] - from[0]),
    n = 14;
  // round the far end from one side to the other, and round the near end back
  return [to, from].flatMap(([x, y], end) =>
    Array.from({ length: n + 1 }, (_, i): Vec2 => {
      const a = along + (end - 0.5 + i / n) * Math.PI;
      return [x + (r + out) * Math.cos(a), y + up + (r + out) * Math.sin(a)];
    }),
  );
}

/** How far up the plate a wall goes for each unit down, to be seen edge on; and one that is seen, but not much of it. */
const ALONG = Math.tan(TILT),
  SEEN = 0.5 * ALONG;

/**
 * How far under its frame the opening in the plate goes. It goes no further, or the slope round its edge runs into a
 * slot's, and the plate cannot be cut.
 */
const UNDER_FRAME = 0.25;
/** Where the chains to an easel are seen: from just under the plate's edge to just under its own. */
const OVER: readonly [number, number] = [PLATE.x + PLATE.w / 2 - 3, EASEL.x - EASEL.w / 2 + 3];
/**
 * The side of a well. A stage's is a box, whose ceiling is seen. The others' goes down the way it is looked at once it is
 * past the plate, so that it is in front of nothing that stands at the edge of the window, and is drawn in at the foot
 * like a dish.
 */
const side = (at: Seat, shape: 'box' | 'dish' | 'open', down: number): Mesh => {
  /** So far out at this depth of a well in the plate, and as much deeper in a deeper one; and seen edge on. */
  const ring = (out: number, z: number): readonly [number, number, number] => {
    const at = (z * down) / DEEP;
    return [out, -at, at * ALONG];
  };
  return shaded(
    faded(
      walled(outline(at), [
        [UNDER_FRAME - 0.1, -0.1],
        [UNDER_FRAME - 0.1, -PLATE_THICK],
        ...(shape === 'box'
          ? ([[UNDER_FRAME, -down, down * SEEN]] as const)
          : shape === 'open'
            ? [ring(1.2, 7), [1.2, -down - 0.5, down * ALONG] as const]
            : [ring(1.2, 7), ring(1, 9), ring(0.1, 12), ring(-1.6, 13.6), ring(-3, DEEP)]),
      ]),
      2,
      -down,
      -2,
      LINING,
      LIP,
    ),
    2,
    -down,
    -4,
    0.45,
  );
};
/** The side of a slot: straight down past the chain, for nothing but the chain to be seen in it. */
const sleeve = (port: Port): Mesh =>
  faded(
    walled(slot(port), [
      [0.3, -0.2],
      [0.3, BACK_Z, -BACK_Z * ALONG],
    ]),
    2,
    BACK_Z,
    0,
    LINING,
    LIP,
  );

/** The side of a hole through the plate and no further. */
const hole = (port: Port): Mesh =>
  faded(
    walled(slot(port), [
      [0.3, -0.2],
      [0.3, -PLATE_THICK, PLATE_THICK * ALONG * 0.5],
    ]),
    2,
    -PLATE_THICK,
    0,
    LINING,
    LIP,
  );

/** What draws each of those that have to stop. */
const HALTING: Readonly<Record<HaltKind, typeof drawStamp>> = {
  stamp: drawStamp,
  show: drawShow,
  hen: drawHen,
  milk: drawMilk,
  sew: drawSew,
  bread: drawBread,
  wheel: drawWheel,
  station: drawStation,
  hoist: drawHoist,
  ducks: drawDucks,
  heron: drawHeron,
  theatre: drawTheatre,
};

/** And each of those who run out and home. */
const RUNNING: Readonly<Record<Runner, typeof drawDog>> = { dog: drawDog, mole: drawMole, bear: drawBear };
/** And each of those at which two rows take turns. */
const CROSSING: Readonly<Record<TurnerKind, typeof drawBridge>> = {
  bridge: drawBridge,
  door: drawDoor,
  nest: drawNest,
  icehole: drawIcehole,
};
/** And each of those with a part for each of two last wheels. */
const KEEPING: Readonly<Record<TrioKind, typeof drawBand>> = { band: drawBand, fry: drawFry, swings: drawSwings };

export class Rigs {
  pools: readonly Pool[] = [];
  /** The box that the window over it fills, for the well to be lit; null where there is no rig. */
  well: Box | null = null;
  private seat: Seat | null = null;
  private runs: readonly Run[] = [];
  /** Which half each of them is of. */
  private halves: readonly number[] = [];
  private thing: Write = () => undefined;
  /** How far round each wheel along each half is, written each frame. */
  private readonly angles: readonly number[][] = [[], [], []];
  private readonly turned: number[] = [0, 0, 0];
  private readonly from: number[] = [0, 0, 0];
  private steps: readonly (readonly Step[])[] = [];
  /** Where each begins, by the level's own measure, as its steps are. */
  private starts: readonly Point[] = [];

  /** The level's rig made, what of it stands still, and the openings it wants in the plate. */
  still(level: Level): { pools: Pool[]; openings: readonly (readonly Vec2[])[] } {
    const at = (this.seat = seat(level)),
      plan = level.rig,
      gap = onEasel(level) ? OVER : undefined;
    this.pools = this.runs = [];
    this.thing = () => undefined;
    this.well = at && reach(at);
    if (!at || !plan) return { pools: [], openings: [] };
    const k = at.scale,
      down = deep(plan),
      still: Pool[] = [],
      moving: Pool[] = [];
    /** Lets down what is made to stand on the plate. */
    const sunk = (pool: Pool) => Object.assign(pool, { down, aslant: aslant(plan) });
    const put: Put = (mesh, finish, places, z = 0) => {
      const pool = sunk(new Pool(mesh, finish, places.length));
      for (const [x, y, angle] of places) pool.add(x, y, z * k, angle, k);
      still.push(pool);
    };
    const under: Make = (mesh, finish, most, tinted = false) => {
      const made = new Pool(mesh, finish, most, tinted);
      moving.push(made);
      return made;
    };
    const pool: Make = (mesh, finish, most, tinted) => sunk(under(mesh, finish, most, tinted));

    this.steps = halves(plan);
    this.starts = [level.holes[0], ...level.dials.map(({ hole }) => level.holes[hole])];

    // ---- the chains under the plate, and the slots they are seen through ----

    this.halves = at.under.map(({ half }) => half);
    this.runs = at.under.map(({ from, to, teeth: [n, m], half }, i) =>
      runOf(under, LINKS[half], [from, n], [to, m], {
        z: UNDER_Z[half],
        flat: FLAT,
        scale: at.links,
        port: at.ports[i],
        gap,
      }),
    );
    const ports = [...at.ports, at.rod].filter((port) => port !== null);
    for (const port of ports) {
      still.push(whole(sleeve(port), POURED));
      // what is this far down is seen that much further up
      still.push(whole(cut(slot(port, 0.3, -BACK_Z * ALONG), BACK_Z, 0.05), BACK));
      still.push(whole(finished(wire(slot(port, 0.4), 0.55, 0.1, 6), 1, 1), FINISH.bronze));
    }

    // what is seen through one of these is as deep as the rig is, and goes on under the plate all round it
    for (const eye of at.eyes) {
      still.push(whole(hole(eye), POURED));
      still.push(whole(cut(slot(eye, 7, down * ALONG), -down, 0.05), BACK));
      still.push(whole(finished(wire(slot(eye, 0.45), 0.6, 0.1, 6), 1, 1), FINISH.bronze));
    }

    // ---- the well, and the thing in it ----

    // round a slate that has levers come up past it the floor is seen, and goes on past the foot of the side
    const open = plan.kind === 'draughtsman',
      box = isBoxed(plan) || isTrio(plan) || plan.kind === 'fetch' || isTurner(plan);
    still.push(whole(side(at, box ? 'box' : open ? 'open' : 'dish', down), POURED));
    if (!box) still.push(whole(dyed(cut(outline(at, open ? 3 : -2.9, down * ALONG), -down, 0.05), LINING), POURED));
    still.push(whole(finished(wire(outline(at), 0.85, 0.2, 8), 1, 1), FINISH.bronze));

    this.thing =
      plan.kind === 'cakes'
        ? drawCakes(at.cakes!, plan, put, pool)
        : plan.kind === 'fetch'
          ? RUNNING[plan.who](level, plan, at.rod, put, pool, under)
          : isTurner(plan)
            ? CROSSING[plan.kind](level, plan, put, pool)
            : isHalt(plan)
              ? HALTING[plan.kind](level, plan, put, pool)
              : isTrio(plan)
                ? KEEPING[plan.kind](level, plan, put, pool)
                : isStage(plan)
                  ? drawStage(level, plan, put, pool)
                  : isCranked(plan)
                    ? (plan.garden ? drawSand : drawDrawing)(at.middles[0], level, plan, put, pool)
                    : plan.kind === 'draughtsman'
                      ? drawDraughtsman(at.middles[0], level, plan, put, pool)
                      : drawTrains(at, plan.red.at(-1)!.to, put, pool);
    this.pools = moving;
    return { pools: still, openings: [outline(at, UNDER_FRAME), ...[...ports, ...at.eyes].map((port) => slot(port))] };
  }

  /** Everything of it that moves: with the spring and each last wheel this far round. */
  write(rig: Rig, spring: number, last: number, other: number) {
    if (!this.seat || !rig.kind) return;
    const { from } = this;
    from[0] = spring;
    from[1] = last;
    from[2] = other;
    for (let half = 0; half < this.steps.length; half++) {
      alongRun(this.starts[half], this.steps[half], from[half], this.angles[half]);
      this.turned[half] = this.angles[half][this.steps[half].length - 1] ?? 0;
    }
    this.thing(rig, this.turned);
    for (let i = 0; i < this.runs.length; i++) lay(this.runs[i], from[this.halves[i]]);
  }
}

/** Something made where it stands. */
const whole = (mesh: Mesh, finish: Finish): Pool => {
  const pool = new Pool(mesh, finish, 1);
  pool.add(0, 0, 0);
  return pool;
};
