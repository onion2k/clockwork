/**
 * The puppet theatre. The spring turns a crank, whose rod lifts the curtain and
 * lets it down again, once to each turn. The last wheel takes a belt by along
 * the front of the stage, with a scene on each length of it, painted boards and
 * puppets and all. Where that stands while the curtain is up there is a play to
 * be seen, and there are two in the boxes who like it. Where it never waits the
 * curtain goes up on the ends of two scenes that are going by, and whoever is
 * in them has all they can do to hold on.
 */
import type { Vec2 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { ball, blocked, carved, darker, DYE, dyed, faded, GRAIN, limb, MATT, metalled, mixed, sheet, shifted, VARNISH, type Dye } from '../carve'; // prettier-ignore
import { cropped, each } from '../craft';
import { WAYS } from '../halts';
import type { HaltPlan, Level } from '../level';
import { cut } from '../sheet';
import { moodOf, partOf } from '../story';
import { plank, spun, trimmed } from './bakery';
import { boardsOf, type Make, type Put, type Write } from './boards';
import { figure, MOODS } from './folk';
import { PUT_ON, WIDE as LONG, type Place } from './plays';
import { along, drives, hub, lampsOf, PITCH, rack, TEETH, TOOTH, toothed, WHEEL } from './shafts';

const { box: BOX } = WAYS.theatre,
  WIDE = BOX.w + 1,
  REACH = BOX.w / 2,
  TAU = Math.PI * 2;

// ---- where things are, by the rig's own measure and from the middle of the box ----

/** Where the two shafts are, by the level's own axles; and so the middle of the teeth under the scenes, and the floor of those. */
const RED = [-12.2, -16.8] as const,
  BLUE = 12.4,
  ROW = -8.4,
  SHAFTS = ROW - WHEEL,
  FLOOR = ROW + 2.4;
/** How far it is from the middle of the stage to either side of it, how high it is open, and what the curtain hangs from. */
const SIDE = 11,
  OPEN = 9.6,
  HANGS = 10.6;
/** How far out the crank's pin is, and how long the rod from it: the shorter that is, the longer the curtain is down for. */
const CRANK = 6.6,
  ROD = 8.6;
/** How high the rod's end is where it is lowest, and the bar along the foot of the curtain. */
const LOWEST = RED[1] - CRANK + ROD,
  SHUT = FLOOR + 0.4;
/** How far off the back of the well the front wall is, and whoever is in a scene; and how large they are. */
const WALL = 6.4,
  STANDS = 2.4,
  GROWN = 0.92;
/** How far to the front anything in a scene may be, and how high up that there is stage to see it on, by the measure of the scenes. */
export const DEPTH = (WALL - STANDS) / GROWN,
  TALL = (2 * CRANK + 0.4) / GROWN;
/** The two boxes: how far out the middle of one is, and how wide it is. */
const LOGE = 19.8,
  SEAT = 9.2;

const DAMASK: Dye = [0.085, 0.02, 0.05],
  VELVET: Dye = [0.62, 0.05, 0.04],
  PLUM: Dye = [0.33, 0.05, 0.16],
  GILT: Dye = [0.92, 0.6, 0.2];

/** How high the end of the rod is, so far through a turn: at the top of it in the middle of a stroke. */
export const lifts = (strokes: number): number => {
  const a = strokes * TAU;
  return RED[1] + CRANK * Math.cos(a) + Math.sqrt(ROD * ROD - (CRANK * Math.sin(a)) ** 2);
};
/** How much of the stage is to be seen under the curtain, from nought to one. */
export const raised = (strokes: number): number => (lifts(strokes) - LOWEST) / (2 * CRANK);

/** The wheel that the crank is on. Nothing is in its rim, so it has no teeth. */
const crank = (): Mesh =>
  mergeMeshes([
    dyed(spun(2, 44, [7.4, 0, 7.4, 0.9, 7.2, 1.3, 6.1, 1.1, 6, 0.2]), DYE.red),
    ...Array.from({ length: 5 }, (_, i) => {
      const a = Math.PI / 2 + (i / 5) * TAU;
      return dyed(limb([[0, 0, 0.6], [6.4 * Math.cos(a), 6.4 * Math.sin(a), 0.6]], [0.9, 0.6], 8), DYE.red); // prettier-ignore
    }),
    shifted(hub(1.6, 0.6), 0, 0, 0.6),
    metalled(shifted(spun(2, 14, [0.8, 0, 0.8, 2.3, 0.5, 2.5, 0, 2.5]), 0, CRANK), DYE.brass),
  ]);
/** The rod from the pin of that, which is on nought, up to where it lifts. */
const rod = (): Mesh =>
  mergeMeshes([
    dyed(shifted(blocked(1.1, ROD, 0, 0.7, 0.3), 0, ROD / 2), DYE.red),
    ...[0, ROD].map((y) => dyed(shifted(spun(2, 18, [1.25, 0, 1.25, 0.7, 0, 0.7]), 0, y), DYE.red)),
  ]);
/** What the curtain is lifted by: a bar up the side of the stage from the end of the rod, and one across it with a fringe. */
const bar = (): Mesh => {
  const tall = SHUT - LOWEST;
  return mergeMeshes([
    dyed(shifted(blocked(1.3, tall + 1, 0, 0.8, 0.3), RED[0], -tall / 2), DYE.red),
    metalled(shifted(spun(2, 16, [1, 0, 1, 1.1, 0.7, 1.3, 0, 1.3]), RED[0], -tall), DYE.brass),
    dyed(shifted(blocked(SIDE - RED[0] + 1.2, 1.1, -0.2, 1.1, 0.35), (SIDE + RED[0]) / 2, 0), DYE.red),
    each(24, (i) => metalled(shifted(ball(0.3, 0.62, 0.3, 6), -SIDE + 0.5 + (i * (2 * SIDE - 1)) / 23, -0.95, -0.4), GILT, 1.1)), // prettier-ignore
  ]);
};
/** The curtain from what it hangs from down to one under that, to be made as long as it is wanted. */
const curtain = (): Mesh => {
  const folds = 11,
    /** How far forward it hangs in a fold, and as it is gathered from one cord to the next. */
    fold = (u: number, v: number) => 0.5 + 0.5 * Math.cos(u * TAU * folds) - 0.35 * Math.abs(Math.sin(v * Math.PI * 4));
  return sheet(
    66,
    10,
    (u, v) => [-SIDE + 2 * SIDE * u, v - 1, 0.7 * fold(u, v)],
    (u, v) => mixed(darker(VELVET, 0.22), VELVET, Math.max(0, fold(u, v))),
  );
};

/** What is cut out of a scene's boards for one length of it, so that no more of it goes by than there is a stage to see it on. */
const PIECES = 6,
  PIECE = LONG / PIECES;

/** The front of the house: all of it but the stage. */
function house(): Mesh[] {
  const across = REACH + 0.5 - SIDE,
    side = (s: number) => s * (SIDE + across / 2),
    wall = (x: number, y: number, w: number, h: number, dye: Dye) =>
      trimmed(dyed(plank(x, y, w, h, WALL, 0.5), dye), 0.6);
  const arch = (r: number, foot: number, spring: number): Vec2[] => [[r, foot], ...Array.from({ length: 13 }, (_, i): Vec2 => [r * Math.cos((i / 12) * Math.PI), spring + r * Math.sin((i / 12) * Math.PI)]), [-r, foot]]; // prettier-ignore
  return [
    // paper with a stripe in it to either side and over the top
    ...[-1, 1].flatMap(
      (s) =>
      Array.from({ length: 8 }, (_, i) => wall(side(s) + (i - 3.5) * (across / 8), (OPEN + FLOOR) / 2 - 0.4, across / 8 - 0.02, OPEN - FLOOR + 0.8, i % 2 ? DAMASK : darker(DAMASK, 0.66))), // prettier-ignore
    ),
    ...Array.from({ length: 28 }, (_, i) => wall((i - 13.5) * (WIDE / 28), (OPEN + 24) / 2, WIDE / 28 - 0.02, 24 - OPEN, i % 2 ? DAMASK : darker(DAMASK, 0.66))), // prettier-ignore
    // boards under the stage, which the wheels stand before
    ...Array.from({ length: 11 }, (_, i) => wall((i - 5) * (WIDE / 11), (BOX.foot - 1 + ROW + 1.4) / 2, WIDE / 11 - 0.12, ROW + 2.4 - BOX.foot, [0.05, 0.03, 0.03])), // prettier-ignore
    // the two boxes, with the dark at the back of each
    ...[-1, 1].flatMap((s) => [
      shifted(faded(cut(arch(SEAT / 2, -1, 9.4), WALL + 0.5, 0.1, 0.03), 1, 0, 14, [0.06, 0.015, 0.03], [0.012, 0.006, 0.012]), s * LOGE, 0), // prettier-ignore
      faded(
        shifted(carved(loge(), 9.4, 1, { edge: 0.6, swell: 0.4 }), s * LOGE, -1.6),
        1,
        -5,
        1.6,
        darker(PLUM, 0.35),
        PLUM,
      ),
    ]),
  ];
}
/** The front of a box, that swells to the foot of it. */
const loge = (): Vec2[] => [
  [5.4, 3],
  [-5.4, 3],
  [-5.2, 0.4],
  [-4.2, -2.4],
  [-1.6, -3.6],
  [1.6, -3.6],
  [4.2, -2.4],
  [5.2, 0.4],
];
/** All that is gilt: the arch over the stage and the posts it is on, and what goes round the boxes. */
function gilt(): Mesh[] {
  const over: Vec2[] = [
      ...Array.from({ length: 17 }, (_, i): Vec2 => {
        const x = 15 - (i / 16) * 30;
        return [x, 13.4 + 7 * Math.cos((x / 15) * (Math.PI / 2)) ** 1.2];
      }),
      [-15, OPEN + 0.4],
      ...Array.from({ length: 13 }, (_, i): Vec2 => {
        const x = -SIDE + (i / 12) * 2 * SIDE;
        return [x, OPEN - 0.5 + 1.1 * Math.cos((x / SIDE) * (Math.PI / 2))];
      }),
      [15, OPEN + 0.4],
    ],
    top = over.slice(0, 17);
  return [
    metalled(cut(over, 8.4, 1, 0.3), darker(GILT, 0.62), 1.1),
    metalled(limb(top.map(([x, y]) => [x, y, 9.2]), 0.6, 8), GILT, 0.8), // prettier-ignore
    metalled(limb(over.slice(18, 31).map(([x, y]) => [x, y, 9.3]), 0.45, 8), GILT, 0.8), // prettier-ignore
    ...[-1, 1].flatMap((s) => [
      metalled(shifted(blocked(2.5, OPEN - FLOOR + 1, WALL + 0.4, 1.7, 0.5), s * (SIDE + 1.25), (OPEN + FLOOR) / 2), darker(GILT, 0.75), 1), // prettier-ignore
      metalled(shifted(blocked(3.6, 1.3, WALL + 0.4, 2, 0.4), s * (SIDE + 1.25), OPEN - 0.2), GILT, 0.9),
      // a leaf at each end of it
      ...[0, 1, 2].map((i) => metalled(shifted(ball(0.7, 1.7 - i * 0.3, 0.5, 10), s * (13.8 - i * 1.5), 13 + i * 1.1, 9.4), GILT, 0.9)), // prettier-ignore
      metalled(limb([[s * LOGE + 4.6, -0.4, 7.2], ...Array.from({ length: 13 }, (_, i): [number, number, number] => [s * LOGE + 4.6 * Math.cos((i / 12) * Math.PI), 9.4 + 4.6 * Math.sin((i / 12) * Math.PI), 7.2]), [s * LOGE - 4.6, -0.4, 7.2]], 0.45, 8), GILT, 0.8), // prettier-ignore
      metalled(shifted(blocked(11.2, 1, 9.2, 1.6, 0.35), s * LOGE, 1.7), GILT, 0.8),
    ]),
    // a face over the middle of the stage, that is pleased with all of it
    metalled(shifted(ball(2.7, 3, 1.3, 24), 0, 15.2, 9.3), GILT, 0.8),
    ...[-1, 1].map((s) => dyed(limb([[s * 1.6, 15.7, 10.1], [s * 1, 16.2, 10.35], [s * 0.45, 15.7, 10.4]], 0.24, 6), DYE.ink)), // prettier-ignore
    dyed(
      limb(
        [
          [-1.4, 14.4, 10.15],
          [-0.7, 13.7, 10.35],
          [0.7, 13.7, 10.35],
          [1.4, 14.4, 10.15],
        ],
        0.3,
        6,
      ),
      DYE.ink,
    ),
    metalled(shifted(ball(0.45, 0.7, 0.5, 10), 0, 15, 10.45), GILT, 0.8),
  ];
}

export function drawTheatre(level: Level, plan: HaltPlan, put: Put, pool: Make): Write {
  const boards = boardsOf(level, plan, put, pool),
    { set, actor, show, pose, stretch, shine } = boards;

  // ---- what stands still ----

  set(MATT, ...house(), dyed(plank(0, 2, 2 * SIDE + 6, 18, 0, 0.1), DYE.ink));
  set(VARNISH, ...gilt().map((mesh) => trimmed(mesh)));
  set(GRAIN, dyed(shifted(blocked(4.4, 5, WALL + 0.4, 0.5, 0.3), BLUE, SHAFTS - 5), DYE.walnut));
  const light = lampsOf(boards, 6, (i) => { const x = -11.5 + i * 4.6; return [x, 12.4 + 6.2 * Math.cos((x / 15) * (Math.PI / 2)) ** 1.2 - (Math.abs(x) < 3 ? 1.2 : 0.4), 9.4]; }, 0.62); // prettier-ignore

  // ---- what moves ----

  // there are two scenes to be seen at once where the row never waits, and no puppet ever has its back to us
  const play = PUT_ON[plan.play!]((mesh, finish, most = 1) => actor(trimmed(mesh, -0.75), finish, 2 * most + 1)),
    skies = actor(plank(0, 5, PIECE + 0.02, 18, 0.1, 0.12), { ...MATT, albedo: [0.5, 0.5, 0.5] }, 12, true),
    // each length of the boards, cut out of the whole of them
    painted = Array.from({ length: PIECES }, (_, i) => {
      const from = i * PIECE - LONG / 2,
        middle = from + PIECE / 2;
      return actor(
        mergeMeshes([
          ...play.boards.flatMap(({ line, z, dye }) => {
            const some = cropped(cropped(line, 0, 1, from + PIECE), 0, -1, -from);
            return some.length > 2 ? [trimmed(dyed(cut(some.map(([x, y]): Vec2 => [x - middle, y]), z, 0.3, 0.02), dye), 0.3)] : []; // prettier-ignore
          }),
          // and the floor it is on
          dyed(plank(0, -0.45, PIECE + 0.02, 0.9, 0.2, WALL - 0.4), darker(DYE.blue, 0.7)),
        ]),
        MATT,
        3,
      );
    }),
    posts = actor(dyed(shifted(blocked(1.2, 18, 0.4, 5, 0.3), 0, 9), DYE.walnut), GRAIN, 3),
    racks = actor(rack(WALL + 0.6, 1.6), VARNISH, 26),
    wheel = actor(toothed(WHEEL, TEETH, DYE.blue, 1.8), VARNISH),
    cranks = actor(trimmed(crank()), VARNISH),
    rods = actor(trimmed(rod()), VARNISH),
    bars = actor(trimmed(bar()), VARNISH),
    drapes = actor(curtain(), MATT),
    // they are turned to the stage, so that a little more of the back of them is seen
    watching = (['dog', 'bear'] as const).map((who) =>
      MOODS.map((mood) => actor(trimmed(figure(who, mood), -0.6), MATT)),
    );

  /** The scene that is being drawn: how far it is from the middle of the stage. */
  let gone = 0;
  const at: Place = (to, x, y, z = 0, a = 0, ay = 0, ax = 0, scale = 1) => {
    const u = gone + x * GROWN;
    // what is behind the wall is not seen, and is not to be past the end of it
    if (Math.abs(u) < 19.5) pose(to, u, FLOOR + y * GROWN, STANDS + z * GROWN, ax, ay, a, GROWN * scale);
  };

  return ({ halt, lamps }) => {
    const { a, b, aside, things, last, inStep, good } = halt!,
      stroke = a - Math.round(a),
      thrown = last.marks && !inStep && !good ? 1 : 0;

    // ---- the belt, and the wheel that takes it along ----

    along(REACH, 0, b * 2, (x) => show(racks, x, ROW), TOOTH);
    show(wheel, BLUE, SHAFTS, WALL + 0.8, drives(BLUE, b * 2));

    // ---- the scenes ----

    for (const { live, past } of things) {
      if (!live) continue;
      gone = past * 2 * PITCH;
      const part = partOf(Math.round(b - past));
      for (let i = 0; i < PIECES; i++) {
        const x = gone + (i + 0.5) * PIECE - LONG / 2;
        if (Math.abs(x) > SIDE + PIECE / 2) continue;
        show(painted[i], x, FLOOR);
        shine(skies, x, FLOOR, 0, 1, play.skies[part], 1.25);
      }
      if (Math.abs(gone - LONG / 2) < SIDE + 2) show(posts, gone - LONG / 2, FLOOR);
      // it is played while the curtain is up on it, and is where it was left when that is down
      if (Math.abs(gone) < LONG * 0.95) play.scene(part, Math.abs(past) < 0.5 ? Math.min(1, Math.max(0, (stroke + 0.24) / 0.48)) : past > 0 ? 1 : 0, a * 4, thrown, at); // prettier-ignore
    }

    // ---- the curtain: it is let go of while a scene is brought to where it should be ----

    const angle = stroke * TAU,
      end = lifts(stroke),
      foot = SHUT + (end - LOWEST) * (1 - aside),
      pin = [RED[0] + CRANK * Math.sin(angle), RED[1] + CRANK * Math.cos(angle)] as const;
    show(cranks, RED[0], RED[1], WALL + 0.6, -angle);
    show(rods, pin[0], pin[1], WALL + 2.2, Math.atan2(pin[0] - RED[0], end - pin[1]));
    show(bars, 0, foot, WALL + 2.8);
    stretch(drapes, 0, HANGS, WALL + 0.8, 1, HANGS - foot, 1);

    // ---- the two who have come to see it ----

    const mood = moodOf(halt!),
      k = MOODS.indexOf(mood);
    watching.forEach((moods, i) => {
      const s = i ? 1 : -1,
        hop = mood === 'laughing' ? 0.5 * Math.abs(Math.sin(a * TAU * 3 + i)) : 0,
        // each looks in at the stage, and the sorry ones at us
        look = mood === 'sorry' ? 0.1 * Math.sin(a * TAU) : 0.42;
      pose(moods[k], s * LOGE, -0.2 + hop + 0.1 * Math.sin(a * TAU + i), 8.35, 0, -s * look, 0, 0.76);
    });
    light(lamps);
  };
}
