/**
 * The hen and her egg box. The spring's cam lifts a rod, and the lever at the
 * top of that presses the hen, who lays an egg. The last wheel takes a long box
 * by under her, a cup at a time. Where that stands for each egg there is one
 * whole in every cup; where it never waits an egg comes down on the side of a
 * cup that is on the move, and breaks.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import {
  ball,
  blocked,
  carved,
  dabbed,
  darker,
  DYE,
  dyed,
  faded,
  GRAIN,
  limb,
  MATT,
  metalled,
  shifted,
  sized,
  tipped,
  VARNISH,
  type Dye,
} from '../carve';
import { cropped, each, mirrored, through } from '../craft';
import { isWell, WAYS } from '../halts';
import type { HaltPlan, Level } from '../level';
import { cut } from '../sheet';
import { plank, spun, trimmed } from './bakery';
import { boardsOf, type Make, type Put, type Write } from './boards';
import {
  along,
  cam,
  drives,
  footing,
  hub,
  lampsOf,
  lifted,
  LIFT,
  PITCH,
  rack,
  rider,
  seenOf,
  toothed,
  TEETH,
  TOOTH,
  WHEEL,
} from './shafts';

const WAY = WAYS.hen,
  { box: BOX } = WAY,
  WIDE = BOX.w + 1,
  /** How far out the box is seen to go. */
  REACH = BOX.w / 2;

// ---- where things are, by the rig's own measure and from the middle of the box ----

/** Where she lays, and where the two shafts are: by the level's own axles. */
const HOLE = -0.5,
  [RED, BLUE, SHAFTS] = [-15, 11, -17];
/** The middle of the box's teeth, what an egg stands on in it, and the shelf she sits on. */
const ROW = SHAFTS + WHEEL,
  SEAT = ROW + 5.6,
  SHELF = 3.4;
/** How large she is, against what she is carved to. */
const GROWN = 0.9;
/** How far off the back of the well an egg is, and how far down she goes as she is pressed. */
const MID = 5.6,
  GIVES = 1.5;
/** The lever: what it turns on, and how far off that each end of it is. */
const PIVOT = [-9, 17.6] as const,
  ARMS = [RED - PIVOT[0], 5.6] as const;
/** How long before it is down an egg is let go, in strokes. */
const DROPS = 0.17;

/** The middle of the window. */
const WINDOW = [18.2, 11.6] as const;

const PLUME: Dye = [0.86, 0.72, 0.5],
  BUFF: Dye = [0.62, 0.34, 0.14],
  RUST: Dye = [0.3, 0.115, 0.04],
  COMB: Dye = [0.86, 0.2, 0.08],
  SHELL: Dye = [0.9, 0.66, 0.44],
  STRAW: Dye = [0.78, 0.52, 0.16],
  YOLK: Dye = [1, 0.5, 0.03],
  WHITE: Dye = [0.95, 0.93, 0.86],
  BARN: Dye = [0.07, 0.125, 0.075];

/** An egg, standing on nought. */
const egg = (r = 2.7): Mesh => {
  const n = 9;
  return faded(
    dyed(
      spun(
        1,
        22,
        Array.from({ length: n + 1 }, (_, i) => {
          const a = -Math.PI / 2 + (i / n) * Math.PI,
            up = Math.sin(a);
          return [i % n ? r * Math.cos(a) * (1 - 0.13 * up) : 0, r * 1.32 * (1 + up)];
        }).flat(),
      ),
      SHELL,
      { rough: 1.1 },
    ),
    1,
    0,
    r * 1.6,
    darker(SHELL, 0.62),
    SHELL,
  );
};
/**
 * What there is of one that has broken, to one side of where it did: the white of it over the edge of the box and down the front,
 * half its shell, and the yolk with the left of them. It is in two for the reason that a row is in pieces.
 */
function broken(side: 1 | -1): Mesh {
  const run: Vec2[] = [
    [-4.6, 0.6],
    [-3.4, 1.7],
    [-1, 2],
    [1.6, 1.8],
    [4.2, 1.3],
    [4.9, 0],
    [3.9, -1.3],
    [3.5, -4.6],
    [2.7, -5.2],
    [2.1, -4.3],
    [1.7, -2],
    [0.6, -2.4],
    [0.2, -6.2],
    [-0.7, -7],
    [-1.4, -6],
    [-1.5, -2.6],
    [-2.6, -2],
    [-3, -3.7],
    [-3.8, -3.9],
    [-4.2, -1.6],
  ];
  /** Half a shell, with a broken edge to it, lying open to one side. */
  const half = () => {
    const cup = spun(1, 14, [0, 0, 1.5, 0.45, 2.3, 1.5, 2.5, 2.8, 2.25, 2.7, 1.9, 1.4, 0, 0.9]),
      { positions: p } = cup;
    for (let i = 0; i < p.length; i += 3) if (p[i + 1] > 2) p[i + 1] += 0.55 * Math.sin(Math.atan2(p[i + 2], p[i]) * 7);
    return shifted(tipped(dyed(cup, SHELL), 2, side * -0.95), side * 2.95, 1, -1.7);
  };
  return mergeMeshes([
    dyed(
      carved(cropped(through(run, 3), 0, side === 1 ? -1 : 1, 0), 0, 0.35, { edge: 0.3, swell: 0.25, steps: 2 }),
      WHITE,
      { rough: 0.5 },
    ),
    ...(side === 1
      ? []
      : [
          dyed(shifted(ball(2, 1.75, 1.3, 18), 0.4, 0.5, 0.75), YOLK, { rough: 0.5, glow: 0.12 }),
          dyed(shifted(ball(0.75, 1.5, 0.6, 10), -0.55, -4.9, 0.5), YOLK, { rough: 0.5, glow: 0.12 }),
        ]),
    half(),
  ]);
}

/** Half a cup of the box, from the ridge between it and the last to the middle of it, about its own: a wall before and one behind, each dipping to the middle. */
function cup(): Mesh {
  const long = PITCH / 2,
    wall = (foot: number, low: number, high: number, z: number, tall: number, dye: Dye) =>
      dyed(
        cut(
          [
            [-long / 2 + 0.12, foot],
            [long / 2, foot],
            ...Array.from({ length: 8 }, (_, i): Vec2 => {
              const u = i / 7;
              return [long / 2 - (long - 0.12) * u, low + ((high - low) * (1 - Math.cos(Math.PI * u))) / 2];
            }),
          ],
          z,
          tall,
          0.2,
        ),
        dye,
      );
  return mergeMeshes([
    wall(0.9, 6.6, 9.4, 1.6, 1.2, darker(DYE.blue, 0.55)),
    // what an egg stands in, seen over the front
    dyed(plank(0, 3.6, long + 0.02, 5.4, 1.4, 0.4), darker(DYE.blue, 0.25)),
    wall(0.9, 4, 7.6, 7.3, 1.3, DYE.blue),
    dyed(shifted(blocked(0.75, 7.4, 2.6, 6.2, 0.2), -long / 2 + 0.47, 4.5), darker(DYE.blue, 0.8)),
    // a gilt line along the front of it
    metalled(shifted(blocked(long + 0.02, 0.45, 8.5, 0.3, 0.1), 0, 1.7), DYE.brass, 0.85),
  ]);
}

/** A feather: long, round at its end, and with the light along the middle of it. */
const feather = (long: number, wide: number, at: Vec3, lean: number, dye: Dye): Mesh => {
  const line = through(
    [
      [0, -wide * 0.4],
      [long * 0.55, -wide],
      [long, -wide * 0.25],
      [long, wide * 0.35],
      [long * 0.5, wide],
      [0, wide * 0.4],
    ],
    4,
  );
  return shifted(tipped(faded(carved(line, 0, 0.4, { edge: 0.4, swell: 0.5, steps: 2 }), 0, 0, long, dye, darker(dye, 0.45)), 2, lean), ...at); // prettier-ignore
};
/** All of her but her head, about the middle of her foot. */
function body(): Mesh {
  const breast = dabbed(
    faded(shifted(sized(ball(1, 1, 1, 30), 8.6, 5.9, 4), 0, 6), 1, 0.5, 9, darker(PLUME, 0.5), PLUME),
    [5.5, 4.5, 3.5],
    5.5,
    [0.96, 0.86, 0.68],
    0.8,
  );
  return mergeMeshes([
    ...[
      [2.35, 7.6],
      [2.72, 8.6],
      [3.05, 7.4],
    ].map(([lean, long], i) => feather(long, 1.7, [-5.2, 7.4 + i * 0.2, 2.6 - i * 0.7], lean, i % 2 ? BUFF : RUST)),
    breast,
    // the neck, wide where it comes out of the breast
    faded(limb([[4.2, 7, 0.4], [6, 10.4, 0.8], [6.9, 13.6, 1]], [4.1, 2.9, 2.1], 16), 1, 6, 14, PLUME, [0.95, 0.84, 0.65]), // prettier-ignore
    // her wing, in three rows of feathers
    ...[0, 1, 2].flatMap((row) =>
      Array.from(
        { length: 4 - row },
        (_, i) =>
        feather(4.6 - row * 0.5, 1.15, [1.4 - row * 0.1 - i * 0.5, 7.9 - i * 1.25 - row * 0.35, 3.3 + row * 0.32], 3.36 + i * 0.1, [BUFF, RUST, BUFF][row]), // prettier-ignore
      ),
    ),
    dyed(shifted(sized(ball(1, 1, 1, 16), 2.4, 2.9, 1), 0.9, 6.7, 4), BUFF),
  ]);
}
/** Her head, about where it is on her neck, looking to the right and a little to the front. */
const head = (): Mesh =>
  mergeMeshes([
    dyed(shifted(ball(2.9, 2.8, 2.6, 20), 0, 1.6), [0.95, 0.84, 0.65]),
    dyed(shifted(tipped(spun(0, 12, [1.15, 0, 0.85, 1.2, 0, 3.4]), 2, -0.12), 2.2, 1.3, 0.6), [0.95, 0.5, 0.06], { rough: 0.7 }), // prettier-ignore
    ...[
      [-1.7, 3.9, 1.1],
      [-0.1, 4.7, 1.35],
      [1.5, 4.1, 1.05],
    ].map(([x, y, r]) => dyed(shifted(ball(r, r * 1.25, 0.8, 14), x, y, 0.2), COMB)),
    dyed(shifted(ball(0.75, 1.5, 0.7, 12), 2.1, -1, 1), COMB),
    dyed(shifted(ball(1.25, 1.35, 0.7, 16), 0.75, 2, 2.05), WHITE, { rough: 0.6 }),
  ]);
/** The shelf she sits on, with a hole through it for the eggs, and the straw on that. */
function nest(): Mesh[] {
  const seed = (i: number) => {
    const v = Math.sin(i * 127.1 + 11.7) * 43758.5453;
    return v - Math.floor(v);
  };
  return [
    dyed(shifted(blocked(21, 1.5, 0.6, 9, 0.3), HOLE, SHELF), DYE.oak),
    ...[-7.5, 7.5].map(
      (x) =>
      metalled(limb([[HOLE + x, SHELF - 0.6, 7], [HOLE + x * 0.96, SHELF - 2.2, 6], [HOLE + x * 0.8, SHELF - 3, 2]], 0.45, 8), DYE.brass), // prettier-ignore
    ),
    ...Array.from({ length: 46 }, (_, i) => {
      const x = HOLE - 9 + 18 * seed(i),
        lean = 1.2 * (seed(i + 60) - 0.5) + (x - HOLE) * 0.05;
      return dyed(
        shifted(tipped(blocked(0.34, 3.4 + 1.6 * seed(i + 9), 0, 0.3, 0.1), 2, -lean), x, SHELF + 1.9, 2.4 + 5.6 * seed(i + 31)), // prettier-ignore
        darker(STRAW, 0.6 + 0.6 * seed(i + 77)),
      );
    }),
  ];
}
/** The lever, about what it turns on: thick there, with an eye at the one end, and at the other what presses her. */
const lever = (): Mesh => {
  const [a, b] = ARMS;
  return mergeMeshes([
    dyed(
      carved(
        [[a - 1, 0.7], [a - 1, -0.7], [0, -1.5], [b + 0.6, -0.8], [b + 0.6, 0.8], [0, 1.5]], // prettier-ignore
        5.8,
        1.5,
        { edge: 0.4, swell: 0.2, steps: 2 },
      ),
      DYE.red,
    ),
    ...[a, 0].map((x) => shifted(hub(x ? 0.8 : 1.15, 7.3), x, 0)),
  ]);
};
const pad = (): Mesh =>
  mergeMeshes([
    dyed(spun(1, 20, [0, -3.2, 2.6, -3.1, 2.8, -2.6, 2.2, -2, 0.7, -1.7, 0.6, 0.3, 0, 0.3]), DYE.red),
    shifted(hub(0.75, 0.6), 0, 0),
  ]);

/** The side of a barn: boards, with the night at a window in it. */
function barn(): Mesh[] {
  const [x, y] = WINDOW;
  return [
    each(
      13,
      (i) =>
      trimmed(dyed(plank(-WIDE / 2 + (i + 0.5) * (WIDE / 13), 6, WIDE / 13 - 0.2, 36, 0.1, 0.5), darker(BARN, 0.8 + 0.4 * ((i * 7) % 5) * 0.25)), 0.5), // prettier-ignore
    ),
    dyed(plank(x, y, 8.6, 9.6, 0.5, 0.5), DYE.walnut),
  ];
}

export function drawHen(level: Level, plan: HaltPlan, put: Put, pool: Make): Write {
  const boards = boardsOf(level, plan, put, pool),
    { set, actor, show } = boards;

  // ---- what stands still ----

  const [wx, wy] = WINDOW;
  set(
    MATT,
    ...barn(),
    ...footing(ROW - 1.4, WIDE, BOX.foot),
    // what is seen through the window: a sky with the morning coming, and a hill
    faded(plank(wx, wy, 7, 8, 1, 0.1), 1, wy - 3, wy + 4, [0.95, 0.5, 0.22], [0.12, 0.2, 0.42]),
    dyed(cut([[-3.5, -4], [3.5, -4], [3.5, -2.4], [1, -1.5], [-3.5, -2.6]].map(([a, b]): Vec2 => [wx + a, wy + b]), 1.1, 0.1), DYE.leaf), // prettier-ignore
  );
  set(
    GRAIN,
    ...[
      [0, 0, 0.7, 8.4],
      [0, 0, 7.4, 0.7],
      [0, 4.4, 8.8, 1],
      [0, -4.4, 9.6, 1.2],
      [-4, 0, 1, 9.4],
      [4, 0, 1, 9.4],
    ].map(([a, b, w, h]) => dyed(plank(wx + a, wy + b, w, h, 1.1, 0.9), DYE.oak)),
    // what the lever is hung from
    dyed(shifted(blocked(2.2, 7, 2.6, 2.6, 0.4), PIVOT[0], PIVOT[1] + 3), DYE.walnut),
    ...nest(),
  );
  const light = lampsOf(boards, 5, (i) => [9 + i * 2.9, 20.4, 2]);

  // ---- what moves ----

  const lefts = actor(cup(), VARNISH, 5),
    rights = actor(mirrored(cup()), VARNISH, 5),
    studs = actor(metalled(spun(2, 12, [0.7, 0, 0.6, 0.35, 0, 0.45]), DYE.brass, 0.85), VARNISH, 5),
    racks = actor(rack(3.6, 3.4), VARNISH, 24),
    wheel = actor(toothed(WHEEL, TEETH, DYE.blue, 2.2), VARNISH),
    cams = actor(cam(WAY), VARNISH),
    riders = actor(rider(PIVOT[1] - SHAFTS - 3.4 - LIFT), VARNISH),
    levers = actor(lever(), VARNISH),
    pads = actor(pad(), VARNISH),
    hens = actor(body(), MATT),
    heads = actor(head(), MATT),
    pupils = actor(dyed(ball(0.62, 0.66, 0.34, 12), DYE.ink, { rough: 0.3 }), VARNISH),
    lids = actor(dyed(sized(ball(1, 1, 1, 14), 1.4, 1.45, 0.8), BUFF), MATT),
    eggs = actor(egg(), VARNISH, 7),
    wrecks = [actor(broken(-1), VARNISH, 14), actor(broken(1), VARNISH, 14)];

  const half = PITCH / 2,
    left = (x: number) => show(lefts, x, ROW),
    right = (x: number) => show(rights, x, ROW),
    stud = (x: number) => show(studs, x, ROW + 2.9, 8.5),
    tooth = (x: number) => show(racks, x, ROW);

  return ({ halt, lamps }) => {
    const { a, b, up, aside, things, last } = halt!;
    along(REACH, HOLE - half / 2, b, left, PITCH, half);
    along(REACH, HOLE + half / 2, b, right, PITCH, half);
    along(REACH, HOLE, b, stud, PITCH, 1.4);
    along(REACH, HOLE, b, tooth, TOOTH);
    show(wheel, BLUE, SHAFTS, 4.2, drives(BLUE - HOLE, b));

    // ---- the spring's half: the cam goes round for ever, and what rides on it is held up while the two are brought into step ----

    const press = 1 - up;
    show(cams, RED, SHAFTS, 4.4, -(a - Math.round(a)) * Math.PI * 2);
    const rides = SHAFTS + 3.4 + LIFT * Math.min(press, lifted(WAY, a)) + 1.15;
    show(riders, RED, rides, 4.2);
    const lean = Math.asin(((press - 0.5) * LIFT) / ARMS[0]);
    show(levers, PIVOT[0], PIVOT[1], 0, lean);
    show(pads, PIVOT[0] + ARMS[1] * Math.cos(lean), PIVOT[1] + ARMS[1] * Math.sin(lean), 5.4);

    // ---- the hen ----

    const y = SHELF + 0.8 - GIVES * press,
      well = isWell(last),
      // she looks at what she has laid, where that is not as it should be
      down = halt!.inStep || well ? 0 : 1;
    show(hens, HOLE - 0.6, y, 4.2, 0, GROWN);
    const [hx, hy] = [HOLE - 0.6 + 7.2 * GROWN, y + (14 - 0.9 * press) * GROWN];
    const nod = -0.32 * down - 0.1 * press,
      [c, s] = [Math.cos(nod) * GROWN, Math.sin(nod) * GROWN];
    show(heads, hx, hy, 5.2, nod, GROWN);
    const eye = (x: number, v: number): readonly [number, number] => [hx + x * c - v * s, hy + x * s + v * c];
    if (press > 0.6) show(lids, ...eye(0.75, 2), 7, 0, GROWN);
    else show(pupils, ...eye(1.15, 2 - 0.35 * down), 7.6, 0, GROWN);

    // ---- the eggs ----

    const into = a - Math.floor(a) - (1 - WAY.down - DROPS);
    if (aside === 0 && into > 0 && into < DROPS) {
      const t = into / DROPS;
      show(eggs, HOLE, SHELF - 3 - (SHELF - 3 - SEAT) * t * t, MID);
    }
    for (const one of things)
      if (one.live)
        for (let i = 0; i < one.marks; i++) {
          const x = HOLE + (one.past + one.mark[i].at) * PITCH;
          if (isWell(one)) {
            if (Math.abs(x) < REACH + 3) show(eggs, x, SEAT, MID);
          } else if (i < 2) {
            if (seenOf(-1, x, REACH)) show(wrecks[0], x, SEAT + 1.6, 8.7);
            if (seenOf(1, x, REACH)) show(wrecks[1], x, SEAT + 1.6, 8.7);
          }
        }
    light(lamps);
  };
}
