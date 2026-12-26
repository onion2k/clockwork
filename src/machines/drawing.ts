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
import {
  blocked,
  dabbed,
  darker,
  DYE,
  dyed,
  GRAIN,
  lathed,
  MATT,
  metalled,
  POURED,
  shifted,
  tipped,
  VARNISH,
  type Dye,
} from '../carve';
import { each } from '../craft';
import { Drawing, type Swung } from '../drawing';
import type { Finish } from '../finishes';
import {
  armOf,
  bedTurns,
  CASE,
  fineR,
  holdOf,
  pinionR,
  SLATE,
  type ChalkDye,
  type DrawnPlan,
  type Level,
  type Pen,
  type Point,
  type RollPlan,
  type SlatePlan,
} from '../level';
import { TEETH } from '../phase';
import type { Colour, Pool } from '../pool';
import { cut } from '../sheet';
import { MODULE, toothOutline } from '../teeth';
import type { Make, Put, Write } from './boards';
import { HALF } from './halves';
import { lay, runOf, type Run } from './links';

const TAU = Math.PI * 2;

/** How high the face of what is drawn on is, what is painted on it, and the chalk on that. */
const FACE = 5,
  PAINTED = FACE + 0.07,
  CHALKED = FACE + 0.16;
/** How much higher one colour lies than another that it crosses, so that the two never flicker. */
const OVER = 0.035;
/** How high a crank goes round, the arm it hangs from, and the chain that runs along that. */
const CRANK = 7.4,
  ARM = 8.9,
  CHAIN = 10.6;
/** How wide a line of chalk is, and one that is painted for it: as fine as can be made out on a phone. */
const WIDE = 0.27,
  UNDER = 0.36;
/** How large the chain along an arm is against the rig's own. */
const FINE = 0.42;

/** Chalk gives a little light of its own, for it to be the brightest thing there. */
const CHALK: Finish = { albedo: [1, 1, 1], roughness: 1, surface: { metal: 0, glow: 0.5 } };
/** Paint gives a very little, so as to be made out in the shade of the plate. */
const PAINTED_ON: Finish = { albedo: [1, 1, 1], roughness: 1, surface: { metal: 0, glow: 0.12 } };
/** What each stick draws, what is painted for it to go over, and the stick. The paint is a shade over the slate and no more: it is there for who looks for it. */
const TINT: Readonly<Record<ChalkDye, { line: Colour; paint: Dye; stick: Dye }>> = {
  white: { line: [1, 0.94, 0.8], paint: [0.058, 0.061, 0.057], stick: [0.9, 0.86, 0.74] },
  rose: { line: [1, 0.42, 0.5], paint: [0.062, 0.043, 0.047], stick: [0.9, 0.4, 0.46] },
  lemon: { line: [1, 0.72, 0.14], paint: [0.05, 0.049, 0.036], stick: [0.92, 0.7, 0.16] },
  sky: { line: [0.36, 0.74, 1], paint: [0.032, 0.054, 0.07], stick: [0.36, 0.68, 0.92] },
};
const LACQUER: readonly Dye[] = [DYE.red, DYE.blue, [0.82, 0.48, 0.03]];
const BOARD: Dye = [0.022, 0.034, 0.036],
  CLOTH: Dye = [0.018, 0.04, 0.032],
  FELT: Dye = [0.74, 0.55, 0.26],
  DUST: Dye = [0.06, 0.074, 0.074],
  WALNUT: Dye = [0.2, 0.09, 0.04];

/** A line painted along these places, which come back to where they begin, `w` wide and with no thickness: it lies on nought. */
function painted(at: readonly Vec2[], w: number, dye: Dye): Mesh {
  const n = at.length,
    positions: number[] = [],
    normals: number[] = [],
    indices: number[] = [];
  at.forEach(([x, y], i) => {
    const [ax, ay] = at[i ? i - 1 : n - 2],
      [bx, by] = at[i < n - 1 ? i + 1 : 1],
      long = Math.hypot(bx - ax, by - ay) || 1,
      [u, v] = [((ay - by) / long) * (w / 2), ((bx - ax) / long) * (w / 2)];
    positions.push(x + u, y + v, 0, x - u, y - v, 0);
    normals.push(0, 0, 1, 0, 0, 1);
    if (i) indices.push(2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i - 2, 2 * i + 1, 2 * i);
  });
  return dyed(
    {
      positions: Float32Array.from(positions),
      normals: Float32Array.from(normals),
      uvs: new Float32Array(n * 4),
      indices: Uint32Array.from(indices),
    },
    dye,
    { glow: 0.12 },
  );
}
/** One mark, a unit wide and a little over a unit long, to go over the end of the next. There are a thousand and more: it is two triangles. */
function mark(): Mesh {
  const outline: Vec2[] = [
    [0.56, -0.5],
    [0.56, 0.5],
    [-0.56, 0.5],
    [-0.56, -0.5],
  ];
  return {
    positions: Float32Array.from(outline.flatMap(([x, y]) => [x, y, 0])),
    normals: Float32Array.from(outline.flatMap(() => [0, 0, 1])),
    uvs: new Float32Array(outline.length * 2),
    indices: Uint32Array.from(outline.slice(2).flatMap((_, i) => [0, i + 1, i + 2])),
  };
}

const spun = (dye: Dye, metal: boolean, around: number, ...p: number[]): Mesh => {
  const profile = Array.from({ length: p.length / 2 }, (_, i): Vec2 => [p[2 * i], p[2 * i + 1]]),
    mesh = lathed(profile, 2, around);
  return metal ? metalled(mesh, dye, 0.8) : dyed(mesh, dye);
};
/** Something round turned on a lathe with a hole through it: from one radius to another, its upper edges taken off round. */
const collar = (dye: Dye, inner: number, outer: number, z: number, tall: number, around = 72, metal = false): Mesh => {
  const e = Math.min(tall / 2, (outer - inner) / 3);
  return spun(
    dye,
    metal,
    around,
    ...[outer, z, outer, z + tall - e, outer - e * 0.35, z + tall - e * 0.35, outer - e, z + tall],
    ...[inner + e, z + tall, inner + e * 0.35, z + tall - e * 0.35, inner, z + tall - e, inner, z + tall / 2],
  );
};

/** The crank: a hoop with a bar across it, a boss where it is hung, and a stick of chalk in a brass holder at each pen. */
function crank(pens: readonly Pen[], lacquer: Dye): Mesh {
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
/** The arm a crank is hung from, along x from its axle to `long`: a bar of iron, and a brass bearing. */
const arm = (long: number): Mesh =>
  mergeMeshes([
    dyed(shifted(blocked(long, 1.9, 0, 0.9, 0.3), long / 2, 0, ARM - 0.45), DYE.iron),
    spun(DYE.brass, true, 28, 2.1, ARM - 0.7, 2.1, ARM + 0.55, 1.8, ARM + 0.8, 0, ARM + 0.8),
  ]);
/** The small wheel at the end of a crank's axle, that the chain along its arm turns. */
const sprocket = (r: number, lacquer: Dye): Mesh =>
  mergeMeshes([
    spun(lacquer, false, 24, r, CHAIN - 0.35, r, CHAIN + 0.1, r - 0.25, CHAIN + 0.25, 0, CHAIN + 0.25),
    spun(DYE.brass, true, 16, 0.7, CHAIN, 0.7, CHAIN + 0.6, 0.45, CHAIN + 0.8, 0, CHAIN + 0.8),
    dyed(shifted(blocked(r * 1.5, 0.34, 0, 0.12, 0.05), 0, 0, CHAIN + 0.24), darker(lacquer, 0.45)),
  ]);

/** Something that is drawn by one crank or by two: what is of the cranks is the same for a slate and for a cloth. */
function cranked(plan: DrawnPlan, [x0, y0]: Point, put: Put, pool: Make) {
  const k = plan.scale;
  return plan.cranks.map((of, i) => {
    const [[ax, ay], [px, py]] = armOf(plan, of),
      way = Math.atan2(py - ay, px - ax),
      at: Point = [x0 + ax * k, y0 + ay * k],
      lacquer = LACQUER[i + 1],
      small = FINE * k;
    put(arm(Math.hypot(px - ax, py - ay)), POURED, [[...at, way]]);
    const run: Run = runOf(pool, HALF[i + 1], [[x0 + px * k, y0 + py * k], of.arm[0]], [at, of.arm[1]], {
      z: CHAIN * k,
      flat: 0.5,
      scale: small,
      port: undefined,
      fine: true,
    });
    return {
      at,
      run,
      hoop: pool(crank(of.pens, lacquer), VARNISH, 1),
      wheel: pool(sprocket(((of.arm[1] / TEETH) * 10 - 1.2) * FINE, lacquer), VARNISH, 1),
    };
  });
}
type Cranked = ReturnType<typeof cranked>[number];

const show = ({ at: [x, y], run, hoop, wheel }: Cranked, angle: number, turned: number, k: number) => {
  hoop.add(x, y, 0, angle, k);
  wheel.add(x, y, 0, angle, k);
  lay(run, turned);
};

/** How much brighter the drawing is for the light, and as it is finished: the brightness goes up and down once. */
const lit = (light: number, finished: number) =>
  1 + 0.35 * light + (finished >= 0 && finished < 1.4 ? 1.1 * Math.sin((finished / 1.4) * Math.PI) : 0);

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

export function drawDrawing(at: Point, level: Level, plan: DrawnPlan, put: Put, pool: Make): Write {
  const { cranks } = new Drawing(plan, level);
  return plan.kind === 'slate' ? drawSlate(at, plan, cranks, put, pool) : drawRoll(at, plan, cranks, put, pool);
}

// ---- the slate ----

/** The slate itself, with old chalk on it that never quite came off. */
function board(): Mesh {
  const face = spun(
    BOARD,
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
/**
 * The outline of a wheel whose teeth are as fine as those of a slate's rim, its first tooth's middle on +x. They are as
 * tall and as wide as the player's own for their size, and so small that the flank of one is straight.
 */
const fine = (teeth: number): Vec2[] => {
  const r = fineR(teeth),
    module = (2 * r) / teeth,
    half = (Math.PI / 2 - 0.22) / teeth;
  return Array.from({ length: teeth }, (_, i) => (i / teeth) * TAU).flatMap((a) =>
    (
      [
        [-1.5, -1.25],
        [-0.55, 1],
        [0.55, 1],
        [1.5, -1.25],
      ] as const
    ).map(([w, up]): Vec2 => {
      const at = r + up * module;
      return [at * Math.cos(a + w * half), at * Math.sin(a + w * half)];
    }),
  );
};
/** The hoop it is held in, which is the spring's, with teeth cut round it, and the pin it goes round on. */
const hoop = (): Mesh =>
  mergeMeshes([
    // it is a whole disc, and so lies under the slate's face
    dyed(cut(fine(SLATE.teeth), FACE - 2.6, 2.3, 0.2), DYE.red),
    spun(
      DYE.red,
      false,
      72,
      ...[SLATE.r + 0.5, FACE - 0.4, SLATE.r + 0.5, FACE + 0.9, SLATE.r + 0.3, FACE + 1.1, SLATE.r - 0.3, FACE + 1.1],
    ),
    collar(DYE.brass, SLATE.r - 0.8, SLATE.r - 0.2, FACE - 1, 1.75, 72, true),
    spun(DYE.brass, true, 20, 1, FACE - 0.1, 1, FACE + 0.3, 0.7, FACE + 0.5, 0, FACE + 0.5),
  ]);
/** The wheel that has hold of those teeth, of which no more is seen than comes out from under the edge of the plate. */
const holder = (teeth: number): Mesh => {
  const r = fineR(teeth);
  return mergeMeshes([
    dyed(cut(fine(teeth), FACE - 2.4, 2.2, 0.2), DYE.red),
    collar(DYE.red, r * 0.5, r - 1.5, FACE - 0.3, 0.7, 36),
    each(6, (i) => {
      const a = (i / 6) * TAU,
        at = r - 1.1 - (r * 0.5 - 1.5) / 2;
      return shifted(
        spun(DYE.brass, true, 8, 0.6, FACE + 0.3, 0.45, FACE + 0.7, 0, FACE + 0.85),
        at * Math.cos(a),
        at * Math.sin(a),
      );
    }),
  ]);
};
/** How far round the wheel at a slate's rim has to be for its teeth to be between the slate's, which is this far round itself. */
const between = ({ rim: { teeth, toward } }: SlatePlan, angle: number) => {
  const at = (toward * Math.PI) / 180;
  return at + Math.PI + ((at - angle) * SLATE.teeth + Math.PI) / teeth;
};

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
    cranks = cranked(plan, at, put, pool);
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

/** From one tooth of the pinion to the next, and so from one of the cloth's to the next. */
const PITCH = Math.PI * MODULE;
/** One of the teeth along the foot of the cloth, hanging from nought, where those of the pinion meet it. */
const tooth = (): Mesh =>
  dyed(
    cut(
      [
        [-1.45, 1.5],
        [-1.2, 0.9],
        [-0.55, -1.05],
        [0.55, -1.05],
        [1.2, 0.9],
        [1.45, 1.5],
      ],
      FACE - 1.7,
      1.55,
    ),
    DYE.red,
  );
/** The pinion that has hold of them. */
const pinion = (teeth: number): Mesh => {
  const r = (teeth * MODULE) / 2;
  return mergeMeshes([
    dyed(cut(toothOutline(teeth / TEETH), FACE - 1.9, 1.7, 0.22), DYE.red),
    dyed(
      cut(
        toothOutline(teeth / TEETH).map(([x, y]): Vec2 => [x * 0.62, y * 0.62]),
        FACE - 0.3,
        0.25,
      ),
      darker(DYE.red, 0.55),
    ),
    spun(DYE.brass, true, 24, r * 0.34, FACE - 0.3, r * 0.34, FACE + 0.5, r * 0.26, FACE + 0.8, 0, FACE + 0.8),
  ]);
};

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
    { wide, tall, along } = plan,
    foot = -tall / 2,
    open = wide - 2 * CASE + 2,
    ends = [-1, 1].map((side) => (side * (wide - CASE)) / 2);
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
  put(
    mergeMeshes([
      // the hem at the head and at the foot, which is the spring's as the teeth on it are
      ...[-foot - 0.8, foot + 2].map((y) =>
        dyed(shifted(blocked(open, 1.6, 0, 0.3, 0.12), 0, y, FACE - 0.05), DYE.red),
      ),
      ...ends.flatMap((x) =>
        [-1, 1].map((side) =>
          metalled(shifted(blocked(CASE + 0.7, 1.5, 0, 6.1, 0.6), x, side * (tall / 2 - 0.4), FACE - 2.6), DYE.brass),
        ),
      ),
    ]),
    VARNISH,
    [at],
  );
  // a case at each end, that the cloth comes out of and goes into
  put(
    mergeMeshes(
      ends
        .map(() => dyed(tipped(shifted(blocked(tall, CASE, 0, 6, 1.7, 0.4), 0, 0, FACE - 2.6), 2, Math.PI / 2), WALNUT))
        .map((mesh, i) => shifted(mesh, ends[i], 0)),
    ),
    GRAIN,
    [at],
  );
  const teeth = Math.ceil(open / PITCH) + 1,
    studs = Math.ceil(open / (2 * PITCH)) + 1,
    racks = pool(tooth(), VARNISH, teeth),
    eyes = pool(spun(DYE.brass, true, 12, 0.5, FACE + 0.2, 0.4, FACE + 0.5, 0, FACE + 0.55), VARNISH, studs),
    pinions = pool(pinion(plan.pinion), VARNISH, 1),
    [{ again, plan: of }] = drawn,
    swing = Math.max(...of.pens.map((pen) => pen.swing)),
    pieces = Math.ceil((open + 2 * swing) / again) + 1,
    dabs = loopOf(drawn[0]),
    paints = pool(mark(), PAINTED_ON, pieces * dabs.length, true),
    marks = pool(mark(), CHALK, drawn[0].marks.most, true),
    [crank] = cranked(plan, at, put, pool);
  return ({ drawing, lamps }, turned) => {
    const now = drawing!,
      [chalk] = now.cranks,
      { gone } = now;
    // the first of each is as far to the left as is seen, and they go on from there
    const first = along + PITCH / 2 + gone,
      left = -open / 2 + mod(first + open / 2, PITCH);
    for (let i = 0; i < teeth; i++) racks.add(x0 + (left + (i - 0.5) * PITCH) * k, y0 + foot * k, 0, 0, k);
    const far = -open / 2 + mod(gone + open / 2, 2 * PITCH);
    for (let i = 0; i < studs; i++) eyes.add(x0 + (far + (i - 0.5) * 2 * PITCH) * k, y0 - (foot + 0.8) * k, 0, 0, k);
    // a tooth of it is at the top where two of the cloth's stand to each side of that
    pinions.add(x0 + along * k, y0 + (foot - pinionR(plan)) * k, 0, Math.PI / 2 - gone / pinionR(plan), k);
    const begin = -open / 2 - swing + mod(chalk.laid + gone + open / 2 + swing, again);
    for (let i = 0; i < pieces; i++)
      for (const { x, y, way, long, over, paint } of dabs) {
        const u = begin + i * again + x;
        // none past where the cloth goes into its cases: it would be seen beyond the plate
        if (Math.abs(u) > open / 2) continue;
        paints.dab(x0 + u * k, y0 + y * k, (PAINTED + over * OVER) * k, way, long * k, UNDER * k, paint, 1);
      }
    chalked(marks, now, at, k, 0, gone, lamps);
    show(crank, chalk.angle, turned[1], k);
  };
}
const mod = (v: number, by: number) => ((v % by) + by) % by;
