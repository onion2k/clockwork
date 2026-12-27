/**
 * What is the same of every machine whose last wheel swings something over what is drawn on, be it chalk over a slate or
 * a rake over sand: the arm the crank is hung from and the chain along it, the hoop that a round one is held in and what
 * turns that, and the cases and the teeth of a long one that goes by.
 *
 * It is all in the rig's own measure, from the middle of what is drawn on, whose face is at `FACE`.
 */
import type { Vec2 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { blocked, darker, DYE, dyed, GRAIN, metalled, POURED, shifted, tipped, VARNISH, type Dye } from '../carve';
import { each } from '../craft';
import {
  armOf,
  CASE,
  fineR,
  pinionR,
  SLATE,
  type Crank,
  type CrankedPlan,
  type Point,
  type RollPlan,
  type SlatePlan,
} from '../level';
import { TEETH } from '../phase';
import { cut } from '../sheet';
import { MODULE, toothOutline } from '../teeth';
import type { Make, Put } from './boards';
import { collar, LACQUER, spun } from './chalk';
import { HALF } from './halves';
import { lay, runOf, type Run } from './links';

const TAU = Math.PI * 2;

/** How high the face of what is drawn on is, the arm a crank hangs from, and the chain that runs along that. */
export const FACE = 5;
const ARM = 8.9,
  CHAIN = 10.6;
/** How large the chain along an arm is against the rig's own. */
const FINE = 0.42;
/** How far from the axle that chain comes from it is under the plate, and is not drawn: the opening's edge is further on yet. */
const HIDDEN = 2;
const WALNUT: Dye = [0.2, 0.09, 0.04];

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

/** What is of the cranks, one or two: it is the same for a slate and for a cloth, and `head` is what each has on the end of it. */
export function cranked(
  plan: CrankedPlan,
  [x0, y0]: Point,
  put: Put,
  pool: Make,
  head: (of: Crank, lacquer: Dye) => Mesh,
  /** How much higher than is said here its arm and its chain are, for what has to go under them. */
  raised = 0,
) {
  const k = plan.scale;
  return plan.cranks.map((of, i) => {
    const [[ax, ay], [px, py]] = armOf(plan, of),
      way = Math.atan2(py - ay, px - ax),
      at: Point = [x0 + ax * k, y0 + ay * k],
      lacquer = LACQUER[i + 1],
      small = FINE * k;
    put(arm(Math.hypot(px - ax, py - ay)), POURED, [[...at, way]], raised * k);
    const run: Run = runOf(pool, HALF[i + 1], [[x0 + px * k, y0 + py * k], of.arm[0]], [at, of.arm[1]], {
      z: (CHAIN + raised) * k,
      flat: 0.5,
      scale: small,
      port: undefined,
      from: HIDDEN * k,
      fine: true,
    });
    return {
      at,
      run,
      head: pool(head(of, lacquer), VARNISH, 1),
      wheel: pool(shifted(sprocket(((of.arm[1] / TEETH) * 10 - 1.2) * FINE, lacquer), 0, 0, raised), VARNISH, 1),
    };
  });
}
export type Cranked = ReturnType<typeof cranked>[number];

/** One of them as it is now: so far round, with the wheel that turns it so far round as well. */
export const show = ({ at: [x, y], run, head, wheel }: Cranked, angle: number, turned: number, k: number) => {
  head.add(x, y, 0, angle, k);
  wheel.add(x, y, 0, angle, k);
  lay(run, turned);
};

// ---- a round one ----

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
/** The hoop it is held in, which is the spring's, with teeth cut round it, and the pin it goes round on, unless that is under what is on it. */
export const hoop = (pin = true): Mesh =>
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
    ...(pin ? [spun(DYE.brass, true, 20, 1, FACE - 0.1, 1, FACE + 0.3, 0.7, FACE + 0.5, 0, FACE + 0.5)] : []),
  ]);
/** The wheel that has hold of those teeth, of which no more is seen than comes out from under the edge of the plate. */
export const holder = (teeth: number): Mesh => {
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
export const between = ({ rim: { teeth, toward } }: SlatePlan, angle: number) => {
  const at = (toward * Math.PI) / 180;
  return at + Math.PI + ((at - angle) * SLATE.teeth + Math.PI) / teeth;
};

// ---- one that goes by ----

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

/** How much of one that goes by is seen between its cases, and a little more. */
export const openOf = ({ wide }: RollPlan) => wide - 2 * CASE + 2;
/**
 * What one that goes by is held in: a case at each end that it comes out of and goes into, a hem at the head and the foot,
 * and the teeth along the foot, which a pinion has hold of. It is written with how far along it has gone.
 */
export function cased([x0, y0]: Point, plan: RollPlan, put: Put, pool: Make): (gone: number) => void {
  const k = plan.scale,
    { wide, tall, along } = plan,
    foot = -tall / 2,
    open = openOf(plan),
    ends = [-1, 1].map((side) => (side * (wide - CASE)) / 2);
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
    [[x0, y0]],
  );
  // a case at each end, that the cloth comes out of and goes into
  put(
    mergeMeshes(
      ends
        .map(() => dyed(tipped(shifted(blocked(tall, CASE, 0, 6, 1.7, 0.4), 0, 0, FACE - 2.6), 2, Math.PI / 2), WALNUT))
        .map((mesh, i) => shifted(mesh, ends[i], 0)),
    ),
    GRAIN,
    [[x0, y0]],
  );
  const teeth = Math.ceil(open / PITCH) + 1,
    studs = Math.ceil(open / (2 * PITCH)) + 1,
    racks = pool(tooth(), VARNISH, teeth),
    eyes = pool(spun(DYE.brass, true, 12, 0.5, FACE + 0.2, 0.4, FACE + 0.5, 0, FACE + 0.55), VARNISH, studs),
    pinions = pool(pinion(plan.pinion), VARNISH, 1);
  return (gone) => {
    // the first of each is as far to the left as is seen, and they go on from there
    const first = along + PITCH / 2 + gone,
      left = -open / 2 + mod(first + open / 2, PITCH);
    for (let i = 0; i < teeth; i++) racks.add(x0 + (left + (i - 0.5) * PITCH) * k, y0 + foot * k, 0, 0, k);
    const far = -open / 2 + mod(gone + open / 2, 2 * PITCH);
    for (let i = 0; i < studs; i++) eyes.add(x0 + (far + (i - 0.5) * 2 * PITCH) * k, y0 - (foot + 0.8) * k, 0, 0, k);
    // a tooth of it is at the top where two of the cloth's stand to each side of that
    pinions.add(x0 + along * k, y0 + (foot - pinionR(plan)) * k, 0, Math.PI / 2 - gone / pinionR(plan), k);
  };
}
export const mod = (v: number, by: number) => ((v % by) + by) % by;
