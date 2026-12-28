/**
 * The picture show. The spring turns a shutter, half of it there and half of it
 * not, before a lamp. The last wheel takes a film by between the two. Where the
 * film stands for the light, each picture is seen on the screen, and is
 * followed by the next: it is a story. Where it never waits, what is seen is
 * all of the way that a picture went while the light was on it, which is a smear.
 */
import type { Vec2 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import {
  ball,
  blocked,
  carved,
  darker,
  DYE,
  dyed,
  faded,
  GRAIN,
  limb,
  MATT,
  metalled,
  mixed,
  sheet,
  shifted,
  VARNISH,
  type Dye,
} from '../carve';
import { each } from '../craft';
import { PICTURE, pictures, pictureOf, type Cel } from '../films';
import type { Finish } from '../finishes';
import { isWell, WAYS } from '../halts';
import type { HaltPlan, Level } from '../level';
import type { Colour, Pool } from '../pool';
import { plank, spun, trimmed } from './bakery';
import { boardsOf, type Make, type Put, type Write } from './boards';
import { along, drives, footing, hub, lampsOf, PITCH, rack, TEETH, TOOTH, toothed, WHEEL } from './shafts';

const { box: BOX } = WAYS.show,
  WIDE = BOX.w + 1,
  TAU = Math.PI * 2;

// ---- where things are, by the rig's own measure and from the middle of the box ----

/** Where the shutter's shaft is and the last wheel's, by the level's own axles, and how far out the shutter goes. */
const SHUTTER = [0, -14.2] as const,
  BLUE = [16.5, -19.5] as const,
  DISC = 11.6;
/** The screen: its middle, and how large a picture is on it and on the film, of what it is drawn to. */
const SCREEN = 10.6,
  LARGE = 0.8,
  SMALL = 0.27;
/** The middle of the film's teeth, of its pictures, and the top of it. */
const ROW = BLUE[1] + WHEEL,
  FILM = ROW + 6,
  TOP = FILM + 4.55;
/** How far it is on the screen from one picture to the next, with the bar between them. */
const NEXT = PICTURE.w + 2;
/** How far off the back of the well the screen is, and the walls to either side of it, which are over whatever of a smear goes past its frame. */
const AT = 1;
export const WALL = 2.6;
/** How many shapes there may be to a picture, and how far each is over the last: all of them under the walls. */
export const MOST_LAYERS = 30;
const LAYER = 0.05;
/** How many of a picture there are to a smear, at the most. */
const COPIES = 13;

const CREAM: Dye = [0.95, 0.82, 0.56],
  BAR: Dye = [0.02, 0.012, 0.01],
  DAMASK: Dye = [0.15, 0.028, 0.062],
  VELVET: Dye = [0.42, 0.03, 0.12];
/** What is lit from behind: it gives as much light as it is told to, of its own colours. */
const LIT: Finish = { albedo: [0.5, 0.5, 0.5], roughness: 1, surface: { glow: 1 } };
const PLAIN: Colour = [0.5, 0.5, 0.5];

/** A picture cut out, each of its shapes a layer over the last, with the bar at either end of it; mixed with the light of the screen by as much as this. */
function picture(cels: readonly Cel[], pale = 0): Mesh {
  const [w, h] = [PICTURE.w / 2, PICTURE.h / 2],
    bar = (x: number): Cel => ({ line: [[x - 1, -h], [x + 1, -h], [x + 1, h], [x - 1, h]], dye: BAR }); // prettier-ignore
  return mergeMeshes(
    // a bar that goes by is not seen in a smear, or it would be nothing but bars
    [...cels, ...(pale ? [] : [bar(-w - 1), bar(w + 1)])].map(({ line, dye }, layer) => {
      const n = line.length,
        z = layer * LAYER,
        way = line.reduce((sum, [x, y], i) => sum + x * line[(i + 1) % n][1] - line[(i + 1) % n][0] * y, 0) > 0;
      const mean = (k: 0 | 1) => line.reduce((sum, p) => sum + p[k], 0) / n;
      return dyed(
        {
          positions: Float32Array.from([mean(0), mean(1), z, ...line.flatMap(([x, y]) => [x, y, z])]),
          normals: Float32Array.from({ length: 3 * n + 3 }, (_, i) => Number(i % 3 === 2)),
          uvs: new Float32Array(2 * n + 2),
          indices: Uint32Array.from(
            line.flatMap((_, i) => [0, ...(way ? [i + 1, ((i + 1) % n) + 1] : [((i + 1) % n) + 1, i + 1])]),
          ),
        },
        mixed(dye, CREAM, pale),
        { glow: 1 },
      );
    }),
  );
}

/** A tooth's length of the film: dark behind the pictures, with a hole at the top of it. It is no higher than what hides it past the edge of the board. */
const strip = (): Mesh =>
  mergeMeshes([
    dyed(plank(0, (0.8 + TOP - ROW) / 2, TOOTH + 0.02, TOP - ROW - 0.8, 2.9, 0.5), DYE.blue),
    dyed(plank(0, TOP - ROW - 0.45, 1, 0.5, 3.4, 0.04), [0.006, 0.01, 0.022], { rough: 2 }),
    rack(2.8, 1.6),
  ]);

/** The half of the shutter that is there, about its shaft: it is down at nought, and the light comes over it. */
function shutter(): Mesh {
  const n = 26,
    arc = Array.from({ length: n + 1 }, (_, i): Vec2 => {
      const a = Math.PI + (i / n) * Math.PI;
      return [DISC * Math.cos(a), DISC * Math.sin(a)];
    });
  return mergeMeshes([
    dyed(carved([...arc, [2.6, 0], [1.9, 1.9], [0, 2.6], [-1.9, 1.9], [-2.6, 0]], 0, 1, { edge: 0.35, swell: 0.15, steps: 2 }), DYE.red), // prettier-ignore
    metalled(
      limb(
        [...arc].map(([x, y]) => [x * 0.985, y * 0.985, 0.8]),
        0.28,
        6,
      ),
      DYE.brass,
    ),
    shifted(hub(1.9, 0), 0, 0, 1.1),
  ]);
}

/** One side of the curtain, from the screen out to the wall: it hangs in folds, and is drawn in to where it is tied. */
function curtain(side: number): Mesh {
  const [from, to, foot, top, tie] = [16.9, 26.6, SCREEN - 11.7, BOX.top + 0.4, SCREEN - 6];
  /** How far in it is drawn, so high up. */
  const drawn = (y: number) => 0.55 * Math.exp(-(((y - tie) / 5.4) ** 2));
  return mergeMeshes([
    sheet(
      46,
      14,
      (u, v) => {
        const y = foot + (top - foot) * v,
          fold = Math.cos(u * Math.PI * 2 * 4.5),
          x = to - (to - from) * u * (1 - drawn(y));
        return [side * x, y, 3.9 + 0.75 * fold];
      },
      (u) => mixed(darker(VELVET, 0.3), VELVET, 0.5 + 0.5 * Math.cos(u * Math.PI * 2 * 4.5)),
    ),
    metalled(limb([[side * 26.4, tie + 0.8, 4.4], [side * 23.6, tie - 0.3, 5.4], [side * 21.6, tie + 0.5, 5]], 0.42, 8), DYE.brass), // prettier-ignore
  ]);
}
/** What it hangs from: a row of swags with a gilt edge to them. */
const pelmet = (): Mesh =>
  each(5, (i) => {
    const w = WIDE / 5,
      x = (i - 2) * w,
      hang = Array.from({ length: 13 }, (_, k): Vec2 => {
        const u = 1 - k / 6;
        return [x + (u * w) / 2, BOX.top - 1.1 - 2.2 * (1 - u * u)];
      });
    return mergeMeshes([
      dyed(carved([[x - w / 2, BOX.top + 1], [x + w / 2, BOX.top + 1], ...hang], 4.9, 0.7, { edge: 0.4, swell: 0.3, steps: 2 }), VELVET), // prettier-ignore
      metalled(
        limb(
          hang.map(([u, v]) => [u, v, 5.6]),
          0.24,
          6,
        ),
        DYE.brass,
      ),
    ]);
  });

/** Someone who has come to see it, from behind, and their face on the other side of them. */
function head(fur: Dye, r: number, ear: number, wide: number): Mesh {
  const face = (x: number, y: number) => -Math.sqrt(Math.max(0.1, 1 - (x / r) ** 2 - (y / r) ** 2)) * r * 0.86,
    pale = mixed(fur, [1, 0.94, 0.82], 0.65);
  return mergeMeshes([
    dyed(ball(r, r * 0.96, r * 0.86, 20), fur),
    ...[-1, 1].flatMap((side) => [
      dyed(shifted(ball(ear, ear, 0.5, 16), side * r * wide, r * 0.86, 0), fur),
      dyed(shifted(ball(ear * 0.66, ear * 0.66, 0.3, 12), side * r * wide, r * 0.84, -0.38), [0.8, 0.4, 0.36]),
      dyed(shifted(ball(0.84, 0.96, 0.4, 12), side * r * 0.4, r * 0.2, face(r * 0.4, r * 0.2)), [0.95, 0.94, 0.9]),
      dyed(shifted(ball(0.44, 0.5, 0.3, 10), side * r * 0.38, r * 0.14, face(r * 0.38, r * 0.14) - 0.28), DYE.ink),
      // the brows, that go up in the middle
      dyed(limb([[side * r * 0.62, r * 0.46, face(r * 0.6, r * 0.46) - 0.2], [side * r * 0.2, r * 0.66, face(r * 0.2, r * 0.66) - 0.2]], 0.17, 5), darker(fur, 0.25)), // prettier-ignore
    ]),
    dyed(shifted(ball(r * 0.42, r * 0.34, 0.8, 14), 0, -r * 0.32, face(0, -r * 0.32)), pale),
    dyed(shifted(ball(0.5, 0.4, 0.4, 10), 0, -r * 0.18, face(0, -r * 0.2) - 0.7), DYE.ink),
    // and its mouth, that goes down
    dyed(limb([[r * 0.2, -r * 0.54, face(0, -r * 0.5) - 0.62], [0, -r * 0.43, face(0, -r * 0.45) - 0.78], [-r * 0.2, -r * 0.54, face(0, -r * 0.5) - 0.62]], 0.13, 5), DYE.ink), // prettier-ignore
  ]);
}

export function drawShow(level: Level, plan: HaltPlan, put: Put, pool: Make): Write {
  const boards = boardsOf(level, plan, put, pool),
    { set, actor, show, pose, shine } = boards;

  // ---- what stands still ----

  const seats = [-22, -14.9];
  set(
    MATT,
    each(18, (i) => trimmed(dyed(plank((i - 8.5) * 3, 3, 2.98, 44, 0.05, 0.3), i % 2 ? DAMASK : darker(DAMASK, 0.6)), 0.5)), // prettier-ignore
    ...footing(ROW - 1.6, WIDE, BOX.foot),
    curtain(-1),
    curtain(1),
    pelmet(),
    // the backs of two seats, that whoever is in them is seen over
    ...seats.map(
      (x) =>
      faded(shifted(dyed(ball(3.7, 4.2, 1.5, 20), VELVET), x, BOX.foot + 0.2, 8.2), 1, BOX.foot, BOX.foot + 4, darker(VELVET, 0.4), VELVET), // prettier-ignore
    ),
  );
  const [w, h] = [(PICTURE.w * LARGE) / 2, (PICTURE.h * LARGE) / 2];
  set(
    VARNISH,
    // the frame round the screen, and the gate that the film goes through
    ...[-1, 1].flatMap((s) => [
      metalled(shifted(blocked(2 * w + 2.6, 1.3, 0.5, 3, 0.4), 0, SCREEN + s * (h + 0.6)), DYE.brass),
      metalled(shifted(blocked(1.3, 2 * h + 2.6, 0.5, 3, 0.4), s * (w + 0.6), SCREEN), DYE.brass),
      metalled(shifted(blocked(1.1, TOP - ROW + 0.4, 4.6, 0.9, 0.3), s * 6.3, FILM + 0.3), DYE.brass),
    ]),
    metalled(shifted(blocked(13.7, 0.9, 4.6, 0.9, 0.3), 0, TOP - 0.2), DYE.brass),
  );
  set(MATT, ...[-1, 1].map((s) => trimmed(dyed(plank(s * (w + 6), SCREEN - 0.6, 10.4, 2 * h + 4, WALL, 0.3), darker(DAMASK, 0.8)), 0.5))); // prettier-ignore
  set(GRAIN, dyed(shifted(blocked(4.6, 5.4, 2.4, 1.4, 0.4), BLUE[0] - 0.2, BOX.foot + 1.5), DYE.walnut));
  const light = lampsOf(boards, 6, (i) => [-13.75 + i * 5.5, BOX.top - 1.6, 5.4], 0.7);

  // ---- what moves ----

  const film = pictures(plan.film!),
    solid = film.map((cels) => actor(picture(cels), LIT, 10, true)),
    ghosts = film.map((cels) => actor(picture(cels, 0.42), LIT, COPIES + 1, true)),
    blank = actor(dyed(plank(0, 0, 2 * w, 2 * h, 0, 0.05), CREAM, { glow: 1 }), LIT, 1, true),
    strips = actor(strip(), VARNISH, 26),
    wheel = actor(toothed(WHEEL, TEETH, DYE.blue, 2), VARNISH),
    disc = actor(shutter(), VARNISH),
    knobs = actor(metalled(spun(2, 14, [0.9, 0, 0.8, 0.6, 0, 0.8]), DYE.brass), VARNISH),
    heads = [
      actor(head([0.3, 0.27, 0.31], 2.7, 1.75, 0.92), MATT),
      actor(head([0.3, 0.13, 0.05], 3.1, 1.15, 0.72), MATT),
    ];

  /** One of the pictures on the screen, and whatever of the next to it is seen beside it: so far along, in pictures, and so far over the back. */
  const thrown = (pools: readonly Pool[], which: number, along: number, over: number, bright: number) => {
    for (let n = -1; n <= 1; n++) {
      const x = (along + n) * NEXT;
      if (Math.abs(x) > (PICTURE.w + NEXT) / 2 - 1) continue;
      shine(pools[pictureOf(which - n)], x * LARGE, SCREEN, AT + over, LARGE, PLAIN, bright); // prettier-ignore
    }
  };

  const frame = (x: number) => show(strips, x, ROW);

  return ({ halt, lamps }) => {
    const { a, b, up, things, last, inStep } = halt!,
      stroke = a - Math.round(a),
      lit = 1 - up;

    // ---- the film, and the picture in the gate with the lamp behind it ----

    along(BOX.w / 2, 0, b, frame, TOOTH);
    show(wheel, BLUE[0], BLUE[1], 3, drives(BLUE[0], b));
    show(knobs, BLUE[0], BLUE[1], 5.6);
    for (const { live, past } of things) {
      if (!live) continue;
      const which = Math.round(b - past),
        there = Math.max(0, 1 - Math.abs(past) * 2.2);
      shine(solid[pictureOf(which)], past * PITCH, FILM, 3.5, SMALL, PLAIN, 0.22 + 0.5 * lit * there); // prettier-ignore
    }
    show(disc, SHUTTER[0], SHUTTER[1], 7.4, -stroke * TAU);

    // ---- the screen: the last that there was light on, for as long as there is not another ----

    const bright = 0.32 + 0.33 * lit,
      [{ from, to }] = last.mark,
      long = to - from;
    if (!last.marks) shine(blank, 0, SCREEN, 0.6, 1, PLAIN, 0.3);
    else if (long < 0.02) thrown(solid, last.which, (from + to) / 2, 0, bright);
    else {
      const n = Math.min(COPIES, 2 + Math.floor(long / 0.03));
      for (let i = 0; i < n; i++) {
        // the middle of it is over the ends, and is the darkest
        const u = i / (n - 1),
          near = 1 - Math.abs(2 * u - 1);
        thrown(ghosts, last.which, from + long * u, (near + u * 0.1) * LAYER * 0.7, bright * (1.2 - 0.5 * near)); // prettier-ignore
      }
    }

    // ---- the two who have come to see it: where there is nothing to see they look round, as soon as the light is off ----

    const round = inStep || isWell(last) || !last.marks ? 0 : up;
    for (let i = 0; i < seats.length; i++)
      pose(heads[i], seats[i], BOX.foot + 6 + 0.25 * Math.sin(a * TAU + i), 5.2, 0, (i ? -1 : 1) * Math.PI * round);
    light(lamps);
  };
}
