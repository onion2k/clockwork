/**
 * The machines that draw: a round slate that the spring turns under a crank with chalk in it, and a cloth without an end
 * that it draws along under one. What each is to draw is painted on it already, and turns or goes by with it.
 *
 * The spring's half is what is drawn on: the slate's hoop and the wheel in its teeth, and the pinion and the toothed edge
 * of the cloth. The last
 * wheel's is the crank, by a chain along the arm that holds it over the work. A sponge lies on the slate until the plate
 * is right, and is drawn out of the way then through the side of the well.
 *
 * It is all in the rig's own measure, from the middle of what is drawn on, whose face is at `FACE`.
 */
import type { Vec2 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { blocked, dabbed, darker, DYE, dyed, GRAIN, MATT, metalled, shifted, VARNISH, type Dye } from '../carve';
import { Drawing, type Swung } from '../drawing';
import type { Finish } from '../finishes';
import {
  bedTurns,
  holdOf,
  SLATE,
  type Crank,
  type CrankedPlan,
  type Level,
  type Point,
  type RollPlan,
  type SlatePlan,
} from '../level';
import type { Pool } from '../pool';
import { cut } from '../sheet';
import type { Make, Put, Write } from './boards';
import { CHALK, collar, DUST, lit, mark, OVER, painted, PAINTED_ON, SLATY, spun, TINT, UNDER, WIDE } from './chalk';
import { between, cased, cranked, FACE, holder, hoop, mod, openOf, show } from './cranked';

const TAU = Math.PI * 2;

/** How high what is painted on it is, and the chalk on that; and how high a crank goes round. */
const PAINTED = FACE + 0.07,
  CHALKED = FACE + 0.16,
  CRANK = 7.4;

const CLOTH: Dye = [0.018, 0.04, 0.032],
  FELT: Dye = [0.74, 0.55, 0.26],
  WALNUT: Dye = [0.2, 0.09, 0.04];

/** The crank: a hoop with a bar across it, a boss where it is hung, and a stick of chalk in a brass holder at each pen. */
function crank({ pens }: Crank, lacquer: Dye): Mesh {
  const r = Math.max(...pens.map(({ swing }) => swing)) + 1.5;
  return mergeMeshes([
    collar(lacquer, r - 0.95, r, CRANK - 0.5, 1),
    dyed(shifted(blocked(2 * r - 1, 1, 0, 0.9, 0.25), 0, 0, CRANK - 0.45), lacquer),
    dyed(shifted(blocked(1, 2 * r - 1, 0, 0.7, 0.25), 0, 0, CRANK - 0.45), darker(lacquer, 0.8)),
    spun(DYE.brass, true, 24, 1.7, CRANK - 0.8, 1.7, CRANK + 0.5, 1.3, CRANK + 0.9, 0, CRANK + 0.9),
    ...pens.flatMap(({ swing, dye, across }) => {
      const x = across ? -swing : swing;
      return [
        shifted(
          spun(DYE.brass, true, 18, 1.25, CRANK - 1, 1.25, CRANK + 0.7, 1.05, CRANK + 0.95, 0.75, CRANK + 0.95),
          x,
          0,
        ),
        shifted(
          spun(
            TINT[dye].stick,
            false,
            14,
            0.5,
            FACE + 0.1,
            0.78,
            FACE + 0.7,
            0.78,
            CRANK + 2,
            0.6,
            CRANK + 2.3,
            0,
            CRANK + 2.35,
          ),
          x,
          0,
        ),
      ];
    }),
  ]);
}
/** What one crank is to draw on a slate, each line of it in the colour that goes under its chalk. */
const paintedFor = (crank: Swung): Mesh => {
  const n = Math.ceil((TAU / crank.again) * 56);
  return mergeMeshes(
    crank.plan.pens.map((pen, over) =>
      shifted(
        painted(
          Array.from({ length: n + 1 }, (_, i): Vec2 => [...crank.painted(pen, (i / n) * TAU)]),
          UNDER,
          TINT[pen.dye].paint,
        ),
        0,
        0,
        over * OVER,
      ),
    ),
  );
};

/** All the marks of a drawing that are to be seen, with what is drawn on turned this far and moved along. */
function chalked(pool: Pool, now: Drawing, [x0, y0]: Point, k: number, angle: number, along: number, light: number) {
  const c = Math.cos(angle) * k,
    s = Math.sin(angle) * k,
    bright = lit(light, now.finished);
  for (let n = 0; n < now.cranks.length; n++) {
    const crank = now.cranks[n],
      { x, y, long, along: way, pen, most } = crank.marks,
      { pens } = crank.plan;
    for (let i = 0; i < most; i++) {
      const b = now.bright(crank, i);
      if (b <= 0) continue;
      const u = x[i] + along;
      pool.dab(
        x0 + u * c - y[i] * s,
        y0 + u * s + y[i] * c,
        (CHALKED + (n + pen[i]) * OVER) * k,
        angle + way[i],
        long[i] * k,
        // no line of chalk is all of one width
        WIDE * k * (0.86 + 0.28 * ((i * 0.618) % 1)),
        TINT[pens[pen[i]].dye].line,
        b * bright,
      );
    }
  }
}

export function drawDrawing(at: Point, level: Level, plan: CrankedPlan, put: Put, pool: Make): Write {
  const { cranks } = new Drawing(plan, level);
  return plan.kind === 'slate' ? drawSlate(at, plan, cranks, put, pool) : drawRoll(at, plan, cranks, put, pool);
}

// ---- the slate ----

/** The slate itself, with old chalk on it that never quite came off. */
function board(): Mesh {
  const face = spun(
    SLATY,
    false,
    72,
    SLATE.r,
    FACE - 2,
    SLATE.r,
    FACE,
    23,
    FACE,
    19,
    FACE,
    15,
    FACE,
    11,
    FACE,
    7,
    FACE,
    3,
    FACE,
    0,
    FACE,
  );
  for (const [x, y, r] of [
    [9, 7, 12],
    [-11, 3, 11],
    [2, -13, 12],
    [-6, 16, 8],
    [17, -7, 9],
  ] as const)
    dabbed(face, [x, y, FACE], r, DUST, 0.55);
  return face;
}
/** The sponge on its stick, lying from near the middle to the hoop along x, a finish at a time; and the pin past the hoop that it swings on. */
const SPONGE = { from: 5, to: 24.8, pin: 30.5 } as const;
const sponge = (): (readonly [Mesh, Finish])[] => {
  const long = SPONGE.to - SPONGE.from,
    x = (SPONGE.from + SPONGE.to) / 2;
  return [
    [dyed(shifted(blocked(long, 3.6, 0, 1.9, 0.7), x, 0, FACE + 0.12), FELT), MATT],
    [dyed(shifted(blocked(long + 1, 2.4, 0, 1.1, 0.3), x, 0, FACE + 2), WALNUT), GRAIN],
    [
      mergeMeshes([
        metalled(shifted(blocked(9, 0.9, 0, 0.8, 0.3), SPONGE.pin - 3.6, 0, FACE + 3), DYE.brass),
        ...[0.2, 0.8].map((t) =>
          shifted(spun(DYE.brass, true, 12, 0.6, 0, 0.45, 0.35, 0, 0.45), SPONGE.from + t * long * 0.8, 0, FACE + 3.05),
        ),
      ]),
      VARNISH,
    ],
  ];
};
/** How far round the sponge swings to be off the slate and out of sight under the plate, and how far up on its way. */
const AWAY = 1.9,
  UP = 1.2;

function drawSlate(at: Point, plan: SlatePlan, drawn: readonly Swung[], put: Put, pool: Make): Write {
  const k = plan.scale,
    [x0, y0] = at,
    toward = (plan.sponge * Math.PI) / 180,
    way = Math.sign(bedTurns(plan)),
    slates = pool(board(), MATT, 1),
    hoops = pool(hoop(), VARNISH, 1),
    holders = pool(holder(plan.rim.teeth), VARNISH, 1),
    [[hx, hy]] = holdOf(plan),
    paints = drawn.map((crank) => pool(paintedFor(crank), MATT, 1)),
    marks = pool(
      mark(),
      CHALK,
      drawn.reduce((n, crank) => n + crank.marks.most, 0),
      true,
    ),
    sponges = sponge().map(([mesh, finish]) => pool(mesh, finish, 1)),
    cranks = cranked(plan, at, put, pool, crank);
  return ({ drawing, lamps }, turned) => {
    const now = drawing!,
      angle = -(now.at % TAU);
    slates.add(x0, y0, 0, angle, k);
    hoops.add(x0, y0, 0, angle, k);
    holders.add(x0 + hx * k, y0 + hy * k, 0, between(plan, angle), k);
    for (let i = 0; i < cranks.length; i++) {
      paints[i].add(x0, y0, (PAINTED + i * OVER) * k, angle + now.cranks[i].laid, k);
      show(cranks[i], now.cranks[i].angle, turned[i + 1], k);
    }
    chalked(marks, now, at, k, angle, 0, lamps);
    if (now.lifted > 0.98) return;
    // it swings away from the crank, which is on the side of it that the slate goes to
    const a = toward - way * now.lifted * AWAY,
      out = SPONGE.pin * k;
    for (const part of sponges)
      part.add(
        x0 + out * (Math.cos(toward) - Math.cos(a)),
        y0 + out * (Math.sin(toward) - Math.sin(a)),
        now.lifted * UP * k,
        a,
        k,
      );
  };
}

// ---- the cloth ----

/** What is painted on a cloth, a loop of it, as so many short marks: a cloth goes by, and what is past its ends is left out. */
const loopOf = (crank: Swung) =>
  crank.plan.pens.flatMap((pen, over) => {
    const n = 56,
      { paint } = TINT[pen.dye];
    return Array.from({ length: n }, (_, i) => {
      const [ax, ay] = crank.painted(pen, (i / n) * crank.again),
        [bx, by] = crank.painted(pen, ((i + 1) / n) * crank.again);
      const [dx, dy] = [bx - ax, by - ay];
      return { x: (ax + bx) / 2, y: (ay + by) / 2, way: Math.atan2(dy, dx), long: Math.hypot(dx, dy), over, paint };
    });
  });

function drawRoll(at: Point, plan: RollPlan, drawn: readonly Swung[], put: Put, pool: Make): Write {
  const k = plan.scale,
    [x0, y0] = at,
    foot = -plan.tall / 2,
    open = openOf(plan);
  put(
    dyed(
      cut(
        [
          [-open / 2, foot + 1.3],
          [open / 2, foot + 1.3],
          [open / 2, -foot],
          [-open / 2, -foot],
        ],
        FACE - 0.5,
        0.5,
        0.05,
      ),
      CLOTH,
    ),
    MATT,
    [at],
  );
  const frame = cased(at, plan, put, pool),
    [{ again, plan: of }] = drawn,
    swing = Math.max(...of.pens.map((pen) => pen.swing)),
    pieces = Math.ceil((open + 2 * swing) / again) + 1,
    dabs = loopOf(drawn[0]),
    paints = pool(mark(), PAINTED_ON, pieces * dabs.length, true),
    marks = pool(mark(), CHALK, drawn[0].marks.most, true),
    [swung] = cranked(plan, at, put, pool, crank);
  return ({ drawing, lamps }, turned) => {
    const now = drawing!,
      [chalk] = now.cranks,
      { gone } = now;
    frame(gone);
    const begin = -open / 2 - swing + mod(chalk.laid + gone + open / 2 + swing, again);
    for (let i = 0; i < pieces; i++)
      for (const { x, y, way, long, over, paint } of dabs) {
        const u = begin + i * again + x;
        // none past where the cloth goes into its cases: it would be seen beyond the plate
        if (Math.abs(u) > open / 2) continue;
        paints.dab(x0 + u * k, y0 + y * k, (PAINTED + over * OVER) * k, way, long * k, UNDER * k, paint, 1);
      }
    chalked(marks, now, at, k, 0, gone, lamps);
    show(swung, chalk.angle, turned[1], k);
  };
}
