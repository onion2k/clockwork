/**
 * The sewing machine. The spring's cam lifts a rod, and the lever over it puts
 * the needle down through a length of cloth, once to a stitch. The last wheel
 * takes the cloth along by the teeth on its hem. Where that stands for the
 * needle there is one straight stitch after another; where it never waits it is
 * dragged by the needle, and is puckered, with the thread all in loops.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { blocked, carved, dabbed, darker, DYE, dyed, limb, MATT, metalled, mixed, sheet, shifted, VARNISH, type Dye } from '../carve'; // prettier-ignore
import { each, mirrored, through } from '../craft';
import { isWell, WAYS } from '../halts';
import type { HaltPlan, Level } from '../level';
import { plank, spun, trimmed } from './bakery';
import { boardsOf, type Make, type Put, type Write } from './boards';
import { body, head, HEAD } from './folk';
import { along, cam, CAM, drives, footing, hub, lampsOf, lifted, LIFT, PITCH, rack, rider, seenOf, toothed, TEETH, TOOTH, WHEEL } from './shafts'; // prettier-ignore

const WAY = WAYS.sew,
  { box: BOX } = WAY,
  WIDE = BOX.w + 1,
  TAU = Math.PI * 2,
  /** How far out the cloth is seen to go. */
  REACH = BOX.w / 2,
  /** How far out anything may be at all, which is as wide as the board is round it. */
  OUT = REACH + 6;

// ---- where things are, by the rig's own measure and from the middle of the box ----

/** Where the needle comes down, and where the two shafts are: by the level's own axles. */
const NEEDLE = 0,
  [RED, BLUE, SHAFTS] = [-15, 11, -17];
/** The middle of the teeth on the hem, the foot of the cloth and the top of it, and what is sewn. */
const ROW = SHAFTS + WHEEL,
  [FOOT, TOP] = [ROW + 2.6, 0.8],
  SEAM = -2.9;
/** The cloth lies up the bed of the machine: how far off the back of the well the foot of it is, and the top. */
const [NEAR, FAR] = [8.2, 4.2],
  lies = (y: number) => NEAR + ((FAR - NEAR) * (y - FOOT)) / (TOP - FOOT),
  ON = lies(SEAM);
/** The lever: what it turns on, and how far off that each end of it is. */
const PIVOT = [-7.5, 18.4] as const,
  ARM = NEEDLE - PIVOT[0];
/** What the arm of the machine is as high as, and who sews stands on. */
const ARM_TOP = 15,
  BED = TOP - 0.6;

const LINEN: Dye = [0.93, 0.8, 0.58],
  THREAD: Dye = [0.62, 0.02, 0.22],
  BLACK: Dye = [0.02, 0.018, 0.024],
  LEAF: Dye = [0.1, 0.36, 0.2],
  WALL: Dye = [0.24, 0.13, 0.075];

/** Half a stitch's length of the cloth, with a sprig on it. */
const cloth = (): Mesh => {
  const long = PITCH / 2;
  let one = dyed(
    sheet(
      12,
      16,
      (u, v): Vec3 => [(u - 0.5) * (long + 0.04), FOOT + (TOP - FOOT) * v, lies(FOOT + (TOP - FOOT) * v)],
      () => LINEN,
    ),
    LINEN,
  );
  for (const [x, y] of [
    [-1.2, TOP - 1.3],
    [1.6, FOOT + 1.2],
  ])
    one = dabbed(dabbed(one, [x, y, lies(y)], 0.95, LEAF), [x + 0.5, y + 0.4, lies(y + 0.4)], 0.5, DYE.gold);
  return mergeMeshes([
    one,
    // the hem, and the edge of it at the top
    dyed(plank(0, FOOT - 0.4, long + 0.02, 1.7, NEAR - 0.4, 0.7), DYE.blue),
    dyed(plank(0, TOP, long + 0.02, 0.5, FAR - 0.2, 0.5), darker(LINEN, 0.8)),
  ]);
};
/** Cloth that has been drawn up round a stitch, to one side of that: folds that all run to it, and the edge pulled up. */
function pucker(side: 1 | -1): Mesh {
  const out = 4.6;
  return sheet(
    16,
    22,
    (u, v): Vec3 => {
      const x = side * out * (side === 1 ? u : 1 - u),
        near = Math.exp(-((x / 2.6) ** 2)),
        y = FOOT + 0.5 + (TOP + 2.7 * near * (0.8 + 0.2 * Math.cos(x * 3)) - FOOT - 0.5) * v,
        far = Math.hypot(x, y - SEAM),
        fold = Math.cos(Math.atan2(y - SEAM, x) * 9) * Math.min(1, far / 1.6) * Math.exp(-((far / 4.4) ** 2)),
        // it goes down behind the cloth that lies flat at the end of it
        ends = Math.min(1, (out - Math.abs(x)) / 0.7);
      return [x, y, lies(Math.min(y, TOP)) - 0.5 + ends * (0.95 + 0.85 * fold)];
    },
    (u, v) => {
      const x = side * out * (side === 1 ? u : 1 - u),
        y = FOOT + (TOP - FOOT) * v;
      const fold = Math.cos(Math.atan2(y - SEAM, x) * 9);
      return mixed(darker(LINEN, 0.42), LINEN, 0.5 + 0.5 * fold);
    },
  );
}
/** Half of a stitch, from the hole that it comes out of to where it meets the other half: straight, or all in a loop. */
const stitch = (): Mesh => dyed(limb([[1, 0, -0.3], [1.5, 0, 0.5], [2.3, 0, 0.8], [PITCH / 2 + 0.05, 0, 0.8]], 0.66, 8), THREAD, { rough: 0.8 }); // prettier-ignore
const loop = (up: 1 | -1): Mesh =>
  dyed(
    limb(
      (
        [
          [0, 0, 0.6],
          [0.7, up * 2.4, 1.6],
          [2.6, up * 3.9, 2],
          [4.6, up * 2.9, 2],
          [5.2, up * 0.6, 1.8],
          [PITCH / 2 + 0.05, 0, 1.6],
        ] as Vec3[]
      ).map((p) => p),
      0.46,
      8,
    ),
    THREAD,
    { rough: 0.8 },
  );

/** The machine itself, that the needle comes down out of: black, with gilt on it. */
function black(): Mesh[] {
  // three of them, each seen the whole way round from its middle: its head, its arm and what that stands on
  const parts: Vec2[][] = [
    [[3.6, 5.8], [3.6, 11], [3, ARM_TOP], [-1.8, ARM_TOP], [-3.6, ARM_TOP - 1.8], [-3.6, 5.8]], // prettier-ignore
    [
      [1, 9],
      [1, ARM_TOP],
      [18.6, ARM_TOP],
      [21.6, ARM_TOP - 1.4],
      [21.6, 9],
    ],
    [[12, -8], [12, 11], [14, ARM_TOP - 1], [21, ARM_TOP - 1], [23, 11], [23, -8]], // prettier-ignore
  ];
  const gilt = (path: Vec2[]) =>
    metalled(
      limb(
        through(path, 4)
          .slice(0, -3)
          .map(([x, y]): Vec3 => [x, y, 3.75]),
        0.2,
        5,
      ),
      DYE.gold,
    );
  return [
    ...parts.map((line, i) => dyed(carved(line, 0.8, 2.8 - i * 0.12, { edge: 0.7, swell: 0.25, steps: 3 }), BLACK, { rough: 0.35 })), // prettier-ignore
    gilt([[5, 12], [8, 13.4], [11, 11.6], [14, 13.2], [17, 11.8], [14, 11.2], [11, 12.8], [8, 11]]), // prettier-ignore
    gilt([[17.4, 8.6], [19.4, 6.4], [16.4, 4.4], [18.8, 2.4], [17.4, 1.6], [15.6, 3.6], [18.6, 5.4], [16, 7.2]]), // prettier-ignore
    metalled(shifted(blocked(5.2, 7.2, 3, 1.2, 0.4), 0, ARM_TOP - 5.2), DYE.brass),
  ];
}

/** What goes up and down: the bar that the lever has hold of, and the needle at the foot of it, whose point is on nought. */
const needle = (): Mesh =>
  mergeMeshes([
    metalled(spun(1, 12, [0, 0, 0.22, 1.2, 0.34, 6.4, 0, 6.4]), DYE.steel, 0.5),
    metalled(shifted(spun(1, 14, [0.9, 0, 1, 0.2, 1, 1.9, 0.6, 2.1, 0, 2.1]), 0, 6), DYE.brass),
    dyed(shifted(spun(1, 14, [0.7, 0, 0.7, PIVOT[1] - SEAM - 9.6, 0, PIVOT[1] - SEAM - 9.6]), 0, 7.6), DYE.red),
  ]);
const lever = (): Mesh => {
  const a = RED - PIVOT[0];
  return mergeMeshes([
    dyed(carved([[a - 1, 0.7], [a - 1, -0.7], [0, -1.4], [ARM + 1, -0.75], [ARM + 1, 0.75], [0, 1.4]], 4, 1.4, { edge: 0.4, swell: 0.2, steps: 2 }), DYE.red), // prettier-ignore
    ...[a, 0, ARM].map((x) => shifted(hub(x ? 0.75 : 1.1, 5.4), x, 0)),
  ]);
};

export function drawSew(level: Level, plan: HaltPlan, put: Put, pool: Make): Write {
  const boards = boardsOf(level, plan, put, pool),
    { set, actor, show, stretch } = boards;

  // ---- what stands still ----

  set(
    MATT,
    each(12, (i) => trimmed(dyed(plank(-WIDE / 2 + (i + 0.5) * (WIDE / 12), 8, WIDE / 12, 34, 0.05, 0.3), i % 2 ? WALL : darker(WALL, 0.72)), 0.5)), // prettier-ignore
    ...footing(ROW - 1.4, WIDE, BOX.foot),
    // the bed of the machine, that the cloth lies up
    dyed(plank(0, -5, WIDE, 11, 0.6, 2.6), DYE.walnut),
  );
  set(
    VARNISH,
    ...black(),
    dyed(shifted(blocked(2.2, 6, 2.6, 4, 0.4), PIVOT[0], PIVOT[1] + 2.4), DYE.walnut),
    // the reel, and the thread from it by way of a hook to the needle
    dyed(shifted(spun(1, 18, [1.3, 0, 1.3, 3.2, 0, 3.2]), 11, ARM_TOP + 0.6, 2.4), THREAD, { rough: 0.8 }),
    ...[0, 3.6].map((y) => dyed(shifted(spun(1, 18, [1.9, 0, 1.9, 0.6, 0, 0.6]), 11, ARM_TOP + y, 2.4), DYE.pine)),
    dyed(limb([[11, ARM_TOP + 2.4, 3.8], [4, ARM_TOP + 1, 4], [2.2, ARM_TOP - 1, 4.8], [1.5, 7.4, 5.4]], 0.17, 6), THREAD), // prettier-ignore
    // the foot that holds the cloth down
    metalled(
      limb(
        [
          [2.2, 6.4, 4.4],
          [2.2, 0.6, ON + 0.8],
          [2.6, SEAM + 1.6, ON + 0.9],
        ],
        0.4,
        8,
      ),
      DYE.steel,
      0.6,
    ),
    metalled(
      limb(
        [
          [1.3, SEAM + 1.5, ON + 0.9],
          [1.4, SEAM - 1.4, ON + 1.5],
        ],
        0.36,
        8,
      ),
      DYE.steel,
      0.6,
    ),
    metalled(
      limb(
        [
          [3, SEAM + 1.5, ON + 0.9],
          [3, SEAM - 1.4, ON + 1.5],
        ],
        0.36,
        8,
      ),
      DYE.steel,
      0.6,
    ),
  );
  const light = lampsOf(boards, 4, (i) => [15.2 + i * 2.3, 20.8, 1.2], 0.75);

  // ---- what moves ----

  const cloths = actor(cloth(), MATT, 11),
    racks = actor(rack(3.6, 3.4), VARNISH, 24),
    wheel = actor(toothed(WHEEL, TEETH, DYE.blue, 2.2), VARNISH),
    cams = actor(cam(WAY), VARNISH),
    riders = actor(rider(PIVOT[1] - SHAFTS - CAM - LIFT + 0.6), VARNISH),
    levers = actor(lever(), VARNISH),
    needles = actor(needle(), VARNISH),
    puckers = [actor(pucker(-1), MATT, 14), actor(pucker(1), MATT, 14)],
    holes = actor(dyed(shifted(spun(2, 12, [0.75, 0, 0.6, 0.3, 0, 0.3]), 0, 0), DYE.ink), MATT, 14),
    straight = [actor(mirrored(stitch()), MATT, 8), actor(stitch(), MATT, 8)],
    loops = [actor(mirrored(loop(-1)), MATT, 14), actor(loop(1), MATT, 14)],
    bodies = (['glad', 'sorry'] as const).map((mood) => actor(body('mouse', mood), MATT)),
    heads = (['glad', 'sorry'] as const).map((mood) => actor(head('mouse', mood), MATT));

  const piece = (x: number) => show(cloths, x, 0),
    tooth = (x: number) => show(racks, x, ROW);

  return ({ halt, lamps }) => {
    const { a, b, up, things, last, inStep } = halt!,
      stroke = a - Math.round(a),
      press = 1 - up;
    along(REACH, NEEDLE + PITCH / 4, b, piece, PITCH / 2);
    along(REACH, NEEDLE, b, tooth, TOOTH);
    show(wheel, BLUE, SHAFTS, 4.2, drives(BLUE - NEEDLE, b));

    // ---- the spring's half ----

    show(cams, RED, SHAFTS, 4.4, -stroke * TAU);
    show(riders, RED, SHAFTS + CAM + LIFT * Math.min(press, lifted(WAY, a)) + 1.15, 2);
    const lean = Math.asin(((0.5 - press) * LIFT) / ARM);
    show(levers, PIVOT[0], PIVOT[1], 0, lean);
    show(needles, NEEDLE, SEAM - 0.5 + LIFT / 2 + ARM * Math.sin(lean), ON + 0.9);

    // ---- what is sewn ----

    for (const one of things) {
      if (!one.live || !one.marks) continue;
      const well = isWell(one),
        at = NEEDLE + (one.past + one.mark[0].at) * PITCH;
      for (let i = 0; i < one.marks; i++) {
        const x = NEEDLE + (one.past + one.mark[i].at) * PITCH;
        if (!well) for (const [k, side] of [-1, 1].entries()) if (seenOf(side as 1 | -1, x, REACH)) show(puckers[k], x, 0); // prettier-ignore
        if (Math.abs(x) < REACH + 2) show(holes, x, SEAM, ON + (well ? 0.1 : 1));
      }
      // the thread from this to the one before it, a half from each
      const next = things.find((other) => other.live && other.marks && Math.abs(other.past - one.past - 1) < 0.5);
      if (!next) continue;
      const to = NEEDLE + (next.past + next.mark[0].at) * PITCH,
        long = Math.max(0.3, (to - at) / PITCH),
        kind = well && isWell(next) ? straight : loops;
      // a half goes no further out than what hides it there, so that a thread that is long may be seen to be broken
      const half = (PITCH / 2) * long;
      if (Math.abs(at + half / 2) < OUT - half / 2) stretch(kind[1], at, SEAM, ON, long, 1, 1);
      if (Math.abs(to - half / 2) < OUT - half / 2) stretch(kind[0], to, SEAM, ON, long, 1, 1);
    }

    // ---- who sews ----

    const mood = inStep || isWell(last) || !last.marks ? 0 : 1;
    show(bodies[mood], 16.6, BED + 0.1 * Math.sin(a * TAU), 5, 0, 0.92);
    show(heads[mood], 16.6 - mood * 0.4, BED + HEAD * 0.92 + 0.12 * Math.sin(a * TAU), 5.4, mood * 0.14, 0.92);
    light(lamps);
  };
}
