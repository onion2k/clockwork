/**
 * The stamp. The belt brings biscuits out of the oven and takes them to the
 * tin: it goes round a drum on the end of a blue shaft, which is the last
 * wheel's, and jumps and stands as that does. A sifter of sugar with a star
 * cut in its foot is on an arm that the spring's red rod lifts, and lets down.
 * What is on a biscuit is where the sifter was while it was down, so that one
 * that was drawn along under it has a smear on it and not a star.
 */
import type { Vec2 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import {
  ball,
  blocked,
  DYE,
  dyed,
  MATT,
  metalled,
  sheet,
  shifted,
  tipped,
  VARNISH,
  type Dye,
  type Gloss,
} from '../carve';
import { each, lamp, PAINT, WARM } from '../craft';
import type { Finish } from '../finishes';
import type { HaltPlan, Level } from '../level';
import type { Pool } from '../pool';
import { BISCUIT, MARKS, STAR, WAYS } from '../halts';
import { cut } from '../sheet';
import { FIRE, flame, glowing, IRON, oven, plank, spun, trimmed } from './bakery';
import { boardsOf, type Boards, type Make, type Put, type Write } from './boards';

const TAU = Math.PI * 2,
  { box: BOX, falls: FALLS } = WAYS.stamp;

// ---- where things are, by the rig's own measure: x from the middle of the box, y from the top of the belt along the middle of it ----

/** How far it is from one biscuit to the next, and where the stamp comes down. */
const PITCH = 10,
  STAMP = -3;
/** The belt lies tipped to the eye, so that what is on a biscuit is seen: how far, how wide it is to either side, and how far off the back of the well the middle of it is. */
const LAID = 1.03,
  HALF = 4.3,
  MIDST = 5.6,
  [C, S] = [Math.cos(LAID), Math.sin(LAID)],
  /** And how far up it is from the middle of the box, for the wheel at the side of it to be seen. */
  RAISED = 1.8;
/** The drum at the end of it: two biscuits go by to a turn. */
const END = 9.6,
  DRUM = (2 * PITCH) / TAU;
/** How many slats go by to a biscuit, and where the first of them is, out of sight in the oven. */
const SLATS = 6,
  SLAT = PITCH / SLATS,
  BEGINS = -19,
  /** How far round the drum they are seen. */
  ROUND = 2.2;
const MOST = Math.ceil((END - BEGINS + ROUND * DRUM) / SLAT) + 1;
/** How far the sifter is lifted, how large its foot is, and how far it leans to what it comes down on. */
const LIFT = 5.2,
  FOOT = BISCUIT * PITCH * 0.86,
  LEANS = 0.42;
/** Where the rod is that it is lifted by, behind the belt. */
const ROD = 2.5;
const R = BISCUIT * PITCH,
  THICK = 1.05;
/** The tin, and how far a biscuit falls to be in it. */
const TIN = 15.6,
  DROP = 9;
/** Where its lamps are. */
const LAMPS = 5,
  lampAt = (i: number) => -5.6 + i * 2.5,
  LOW = -4.6;
/** How far apart the stars are that a smear is drawn of. */
const FINE = 0.045;

const CRUST: Dye = [0.25, 0.09, 0.024],
  BAKE: Dye = [0.42, 0.18, 0.05],
  SUGAR: Dye = [1, 0.98, 0.93],
  CANVAS: Dye = [0.055, 0.042, 0.032];
const DRY: Gloss = { rough: 1.8, glow: 0.12 };
/** What is baked has a crumb to it, and no shine. */
const BAKED: Finish = {
  ...MATT,
  roughness: 0.75,
  surface: { relief: 3, scale: 1 / 9, slope: 0.5, cavity: 0.5, space: 'local', glow: 1.6 },
};

/** A star of five points, so large. */
const star = (r: number): Vec2[] =>
  Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * TAU + Math.PI / 2,
      out = i % 2 ? r * 0.46 : r;
    return [out * Math.cos(a), out * Math.sin(a)];
  });

/** What a biscuit is from its foot up the side of it, over the edge and in to the middle: how far out, and how high. */
const SIDE: readonly Vec2[] = [
  [0.96, 0],
  [1, 0.45],
  [0.98, 0.8],
  [0.9, 1],
  [0.8, 0.93],
  [0.4, 0.96],
  [0, 1],
];
/** One, flat on nought and looked down on: fluted round its edge, and browner there. */
function biscuit(): Mesh {
  const flutes = 14,
    steps = SIDE.length - 1;
  return sheet(
    flutes * 6,
    steps,
    (u, v) => {
      const i = Math.min(steps - 1, Math.floor(v * steps)),
        t = v * steps - i,
        [out, z] = [0, 1].map((k) => SIDE[i][k] + (SIDE[i + 1][k] - SIDE[i][k]) * t),
        r = R * out * (0.955 + 0.045 * Math.cos(TAU * flutes * u));
      return [r * Math.cos(TAU * u), r * Math.sin(TAU * u), z * THICK];
    },
    (_, v) => (v < 0.4 ? CRUST : v < 0.55 ? [0.33, 0.13, 0.036] : BAKE),
    { rough: 1.4 },
  );
}

/** A wheel with teeth to it, and five round holes: it is seen to turn, and to stand. */
function toothed(r: number, n: number): Mesh {
  const teeth = Array.from({ length: n * 4 }, (_, i): Vec2 => {
    const a = ((i + 0.5) / (n * 4)) * TAU,
      out = i % 4 < 2 ? r + 0.42 : r - 0.42;
    return [out * Math.cos(a), out * Math.sin(a)];
  });
  return mergeMeshes([
    dyed(cut(teeth, 0, 0.8, 0.14), DYE.blue),
    each(5, (i) => {
      const a = (i / 5) * TAU;
      return dyed(shifted(spun(2, 12, [0.62, 0, 0.62, 0.1, 0, 0.1]), r * 0.62 * Math.cos(a), r * 0.62 * Math.sin(a), 0.8), [0.012, 0.03, 0.09]); // prettier-ignore
    }),
    metalled(shifted(spun(2, 14, [0.75, 0, 0.7, 0.5, 0.4, 0.7, 0, 0.7]), 0, 0, 0.8), DYE.brass),
  ]);
}

/** The sifter, standing on its foot: red, with the star it makes in gilt on the front, and full of sugar. */
const sifter = (): Mesh[] => [
  metalled(spun(1, 30, [FOOT - 0.2, 0, FOOT, 0.12, FOOT, 0.7, FOOT - 0.35, 0.95]), DYE.brass, 0.8),
  dyed(spun(1, 30, [FOOT - 0.5, 0.9, FOOT - 0.7, 1.3, FOOT - 0.5, 3.4, FOOT - 0.28, 3.6, FOOT - 0.4, 3.85]), DYE.red),
  dyed(shifted(ball(FOOT - 0.65, 1.15, FOOT - 0.65, 18), 0, 3.75), SUGAR, DRY),
  dyed(tipped(shifted(cut(star(1.25), 0, 0.3, 0.1), 0, 0), 0, -0.13), DYE.gold, { metal: 0.6, rough: 0.7 }),
];

export function drawStamp(level: Level, plan: HaltPlan, put: Put, pool: Make): Write {
  const boards = boardsOf(level, plan, put, pool),
    { set, actor, show, pose, shine } = boards,
    WIDE = BOX.w + 1,
    LEFT = -BOX.w / 2 - 0.6,
    RIGHT = LEFT + 9.4;
  /** A thing of the belt's, made with the top of that flat and the front of it to the eye, laid as it lies. */
  const laid = (mesh: Mesh) => shifted(tipped(mesh, 0, LAID), 0, RAISED, MIDST);

  // ---- what stands still ----

  set(
    MATT,
    // tiles, no brighter than they need be to be seen
    each(9 * 6, (i) => {
      const [x, y] = [(i % 9) * 4.3 - 17, Math.floor(i / 9) * 4.3 - 5],
        k = 0.85 + 0.3 * (((i * 7) % 5) / 5);
      return trimmed(dyed(plank(x, y, 4.1, 4.1, 0.05, 0.4), [0.045 * k, 0.07 * k, 0.055 * k]), 0.5);
    }),
    ...oven(LEFT, RIGHT, 8.6).map((mesh) => shifted(mesh, 0, -3, 0)),
    // the flour on the floor of it
    dyed(plank(0, -8.4, WIDE, 3, 0.2, 9.4), DYE.walnut),
  );
  set(
    VARNISH,
    dyed(shifted(blocked(RIGHT - LEFT + 0.6, 0.8, 1, 9.9, 0.25), (LEFT + RIGHT) / 2, 5.6), IRON),
    dyed(shifted(spun(1, 14, [1.5, 0, 1.5, 0.9, 1.1, 1.1, 1.1, 12]), LEFT + 3.6, 5.8, 2.3), IRON),
    // what the belt runs in, front and back, and what that stands on
    laid(
      dyed(shifted(blocked(END - RIGHT + 1, 0.9, HALF + 0.1, 0.5, 0.12), (END + RIGHT) / 2 - 0.5, -0.85), DYE.walnut),
    ),
    laid(
      dyed(shifted(blocked(END - RIGHT + 1, 1.3, -HALF - 0.6, 0.5, 0.12), (END + RIGHT) / 2 - 0.5, -0.4), DYE.walnut),
    ),
    // what the slats are on, or what is behind would be seen between them
    laid(
      dyed(
        shifted(
          tipped(blocked(END - RIGHT + 3, 2 * HALF - 0.3, 0, 0.2, 0.1), 0, -Math.PI / 2),
          (END + RIGHT) / 2 - 1.5,
          -0.75,
        ),
        CANVAS,
      ),
    ),
    // the guide that the rod goes up through
    metalled(shifted(blocked(3, 1.3, 0.4, 2.6, 0.3), ROD, 5.6), DYE.brass, 0.85),
    ...Array.from({ length: LAMPS }, (_, i) => metalled(shifted(spun(2, 16, [1, 0, 1.1, 0.4, 0.85, 0.6, 0.7, 0.3]), lampAt(i), LOW, 9.4), DYE.brass, 0.8)), // prettier-ignore
    // the tin, with what goes in it on the front
    dyed(shifted(spun(1, 32, [2.9, 0, 3, 0.2, 3, 5, 2.9, 5.2]), TIN, -7, 6.6), DYE.cream),
    metalled(shifted(spun(1, 32, [3.05, 0, 3.2, 0.2, 3.2, 0.6, 3.05, 0.8]), TIN, -2.3, 6.6), DYE.brass, 0.8),
    dyed(shifted(cut(star(1.5), 0, 0.2, 0.08), TIN, -4.3, 9.5), DYE.gold, { metal: 0.5, rough: 0.8 }),
  );

  // ---- what moves ----

  const slat = (dye: Dye) => dyed(blocked(SLAT - 0.14, 2 * HALF, -0.5, 0.5, 0.08, 0.06), dye),
    slats = [actor(slat(CANVAS), MATT, MOST), actor(slat(DYE.oak), MATT, Math.ceil(MOST / SLATS) + 1)],
    biscuits = actor(biscuit(), BAKED, 7),
    stars = actor(dyed(cut(star(STAR * PITCH), 0, 0.12, 0.05), SUGAR, DRY), MATT, 7 * MARKS * 9),
    drum = actor(shifted(toothed(DRUM + 0.55, 14), 0, 0, HALF + 0.4), VARNISH),
    // the back half of it is behind the belt, and is not made
    ends = actor(dyed(spun(2, 24, [DRUM - 0.5, 0, DRUM - 0.5, HALF, 0, HALF]), DYE.blue), VARNISH),
    [metal, ...rest] = sifter(),
    sifters = actor(
      tipped(mergeMeshes([metal, ...rest.slice(0, 2), shifted(rest[2], 0, 2.35, FOOT - 0.62)]), 0, LEANS),
      VARNISH,
    ),
    rods = actor(
      mergeMeshes([
        dyed(shifted(spun(1, 14, [0.75, 0, 0.75, 20, 0, 20]), 0, -14.5), DYE.red),
        // out over the belt from the head of the rod, and down on to the sifter
        dyed(shifted(blocked(Math.abs(STAMP - ROD) + 2.4, 1.5, -0.7, 1.5, 0.35), (STAMP - ROD) / 2, 4.8), DYE.red),
        metalled(shifted(spun(2, 14, [0.9, 0, 0.85, 0.5, 0.5, 0.75, 0, 0.75]), 0, 4.8, 0.8), DYE.brass),
      ]),
      VARNISH,
    ),
    fires = actor(glowing(RIGHT - LEFT - 1, 8), PAINT.lamp, 1, true),
    flames = actor(flame(), PAINT.lamp, 2, true),
    lamps = actor(lamp(), PAINT.lamp, LAMPS, true);

  /** How a thing on the belt is turned that is rolled so far over the end of it: written here, and not made each time. */
  const lies = { ax: 0, ay: 0, az: 0 };
  const roll = (by: number) => {
    const [c, s] = [Math.cos(by), Math.sin(by)];
    lies.ay = Math.asin(S * s);
    lies.ax = Math.atan2(S * c, C) - Math.PI / 2;
    lies.az = Math.atan2(-C * s, c);
  };
  /**
   * Puts something on the belt, so far along it and so far off it; what is past the end has gone round the drum. What is on a
   * biscuit is `on` from the middle of that and goes as it does, `down` and rolled `more` where it has gone over.
   */
  const lay = (to: Pool, along: number, off: number, on = 0, down = 0, more = 0) => {
    const by = Math.max(0, along - END) / DRUM,
      [c, s] = [Math.cos(by + more), Math.sin(by + more)],
      up = DRUM * (Math.cos(by) - 1) + off * c - on * s;
    roll(by + more);
    pose(
      to,
      Math.min(along, END) + DRUM * Math.sin(by) + off * s + on * c + more * 1.6,
      up * C + RAISED - down,
      up * S + MIDST,
      lies.ax,
      lies.ay,
      lies.az,
    );
  };
  return ({ halt, lamps: light }) => {
    const { b, up, things } = halt!,
      gone = b * SLATS,
      first = Math.floor(gone);
    for (let i = 0; i < MOST; i++) {
      const along = BEGINS + (i + gone - first) * SLAT,
        which = (((i - first) % SLATS) + SLATS) % SLATS;
      if (along - END < ROUND * DRUM) lay(slats[which ? 0 : 1], along, -0.02);
    }
    for (const { live, past, fell, marks, mark } of things) {
      if (!live) continue;
      const t = Math.min(1, fell / FALLS),
        along = STAMP + past * PITCH,
        down = DROP * t * t,
        more = 1.5 * t;
      lay(biscuits, along, 0, 0, down, more);
      for (let m = 0; m < marks; m++) {
        // one star where the belt stood, and as many as it takes to be a smear where it did not
        const { from, to } = mark[m],
          n = Math.round((to - from) / FINE);
        for (let i = 0; i <= n; i++)
          lay(
            stars,
            along,
            THICK + 0.02 + 0.012 * i,
            (n ? from + (i / n) * (to - from) : (from + to) / 2) * PITCH,
            down,
            more,
          );
      }
    }
    const round = -(b / 2) * TAU;
    // the drum goes as the belt does, on the last wheel's own shaft
    pose(ends, END, RAISED - DRUM * C, MIDST - DRUM * S, LAID, 0, 0);
    turn(pose, drum, END, -DRUM, round);

    show(sifters, STAMP, RAISED + LIFT * up, MIDST + THICK * S);
    show(rods, ROD, RAISED + LIFT * up, 2.2);
    for (let i = 0; i < 2; i++)
      shine(flames, (LEFT + RIGHT) / 2 + (i ? 1.6 : -1), -2.2, 1 + i * 0.1, 0.8 + i * 0.3, FIRE, 0.5 + 0.8 * light);
    shine(fires, (LEFT + RIGHT) / 2 + 0.4, -3, 0.7, 1, FIRE, 0.12 + 0.2 * light);
    for (let i = 0; i < LAMPS; i++) shine(lamps, lampAt(i), LOW, 9.6, 0.75, WARM, 0.12 + 2 * light);
  };
}

/** Turns a wheel that stands at the side of the belt, with its face to the front of that. */
function turn(pose: Boards['pose'], to: Pool, x: number, up: number, by: number) {
  const [c, s] = [Math.cos(by), Math.sin(by)];
  pose(to, x, up * C + RAISED, up * S + MIDST, Math.atan2(S * c, C), Math.asin(-S * s), Math.atan2(C * s, c));
}
