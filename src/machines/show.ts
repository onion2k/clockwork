/**
 * The picture show, seen from the side. The spring turns a shutter, half of it
 * there and half of it not, before a lamp. The last wheel takes a film up by
 * the light, and what is on it is thrown on a screen that is turned to those
 * who have come to see it, so that their faces are seen. Where the film stands
 * for the light it is a story, and they start at one part of it and laugh at
 * the next. Where it never waits, what is seen is all of the way that a picture
 * went while there was light on it, which is a smear, and they are sorry they came.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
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
  rise,
  shifted,
  VARNISH,
  type Dye,
} from '../carve';
import { frac } from '../acts/act';
import { cropped, each, lamp, PAINT, WARM } from '../craft';
import { PICTURE, pictures, type Cel } from '../films';
import type { Finish } from '../finishes';
import { WAYS } from '../halts';
import type { HaltPlan, Level } from '../level';
import type { Colour, Pool } from '../pool';
import { cut } from '../sheet';
import { moodOf, MOMENT, PARTS, partOf, sinceOf } from '../story';
import { plank, spun, trimmed } from './bakery';
import { boardsOf, type Make, type Put, type Write } from './boards';
import { body, head, HEAD, MOODS, type Folk } from './folk';
import { hub, lampsOf, toothed } from './shafts';

const { box: BOX } = WAYS.show,
  WIDE = BOX.w + 1,
  REACH = BOX.w / 2,
  TAU = Math.PI * 2;

// ---- where things are, by the rig's own measure and from the middle of the box ----

/** How high up the light goes over, from the lamp by the shutter and through the film to the screen. */
const LIGHT = 13.4;
/** Where the shutter's shaft is, by the level's own axles, and how far out it goes: over the light where it is up. */
const SHUTTER = [-19, 7.8] as const,
  DISC = 7;
/** How far it is from one picture on the film to the next, how large the wheel is that takes four of those by in a turn, and how many teeth it has. */
const NEXT = 6,
  WHEEL = (PARTS * NEXT) / TAU,
  TEETH = 16,
  TOOTH = (PARTS * NEXT) / TEETH;
/** The last wheel's shaft, by the level's own axles; and so the middle of the teeth down the side of the film, how wide that is, and its own middle. */
const BLUE = [-5, -17] as const,
  EDGE = BLUE[0] - WHEEL,
  BROAD = 7.4,
  FILM = EDGE - 0.7 - BROAD / 2,
  SMALL = 0.158;
/** The screen: its middle, and how large a picture is on it. It is turned to the seats, and its far side is nearer to us. */
export const SCREEN = [13.4, 13] as const;
const LARGE = 0.54,
  AT = 4.4;
const turned = ([x, y, z]: Vec3): Vec3 => [x * 0.97, y - 0.1 * x, z + 0.16 * x];
/** How many shapes there may be to a picture, and how far each is over the last: all of them under the frame. */
export const MOST_LAYERS = 30;
const LAYER = 0.045;
/** At how many places between one picture and the next a smear has another of it. */
const STEPS = 8;

const CREAM: Dye = [0.95, 0.82, 0.56],
  BAR: Dye = [0.02, 0.012, 0.01],
  DAMASK: Dye = [0.085, 0.045, 0.125],
  VELVET: Dye = [0.36, 0.05, 0.17];
/** What is lit from behind: it gives as much light as it is told to, of its own colours. */
const LIT: Finish = { albedo: [0.5, 0.5, 0.5], roughness: 1, surface: { glow: 1 } };
const PLAIN: Colour = [0.5, 0.5, 0.5];

type Bent = (at: Vec3) => Vec3;
/** Flat shapes with a colour to each, that face us, out of their corners: three to each. */
const flat = (shapes: readonly (readonly [corners: readonly Vec3[], dye: Dye])[], bent: Bent = (at) => at): Mesh =>
  mergeMeshes(
    shapes.map(([corners, dye]) => {
      const n = corners.length;
      return dyed(
        {
          positions: Float32Array.from(corners.flatMap(bent)),
          normals: Float32Array.from({ length: 3 * n }, (_, i) => Number(i % 3 === 2)),
          uvs: new Float32Array(2 * n),
          indices: Uint32Array.from({ length: n }, (_, i) => i),
        },
        dye,
        { glow: 1 },
      );
    }),
  );

/** A shape so far up the frame and over what is under it, in three-cornered pieces about its own middle, with what goes past the frame at the top and the foot cut off. */
function cel({ line }: Cel, up: number, z: number): Vec3[] {
  const n = line.length,
    mean = (k: 0 | 1) => line.reduce((sum, p) => sum + p[k], 0) / n,
    middle: Vec2 = [mean(0), mean(1)],
    way = line.reduce((sum, [x, y], i) => sum + x * line[(i + 1) % n][1] - line[(i + 1) % n][0] * y, 0) > 0;
  return line.flatMap((p, i) => {
    const q = line[(i + 1) % n],
      three = (way ? [middle, p, q] : [middle, q, p]).map(([x, y]): Vec2 => [x, y + up]),
      left = cropped(cropped(three, 1, 1, PICTURE.h / 2), 1, -1, PICTURE.h / 2);
    return left.slice(2).flatMap((r, k) => [left[0], left[k + 1], r].map(([x, y]): Vec3 => [x * LARGE, y * LARGE, z]));
  });
}
/** What there is on the screen where the film has gone on by so many pictures: one of them, or some of two. A smear is of these, and pale, for the light has gone through more than one. */
function frame(film: readonly (readonly Cel[])[], gone: number, pale: number): Mesh {
  const shapes: [Vec3[], Dye][] = [];
  for (const n of [Math.floor(gone), Math.floor(gone) + 1]) {
    if (n - gone >= 1) continue;
    film[partOf(n)].forEach((one, layer) => {
      const corners = cel(one, (gone - n) * PICTURE.h, layer * LAYER);
      if (corners.length) shapes.push([corners, mixed(one.dye, CREAM, pale)]);
    });
  }
  return flat(shapes, turned);
}
/** A picture as it is on the film, very small. */
const print = (cels: readonly Cel[]): Mesh =>
  flat(cels.map((one, layer) => [cel(one, 0, 0).map(([x, y]): Vec3 => [(x / LARGE) * SMALL, (y / LARGE) * SMALL, layer * 0.03]), one.dye])); // prettier-ignore

/** Anything made flat, on the screen as it is turned. */
const onScreen = (mesh: Mesh): Mesh => {
  const { positions: p } = mesh;
  for (let i = 0; i < p.length; i += 3) p.set(turned([p[i], p[i + 1], p[i + 2]]), i);
  return mesh;
};

/** A tooth's length of the film: dark behind the pictures, with a hole at either side of it and the teeth down its edge. */
const strip = (): Mesh =>
  mergeMeshes([
    dyed(plank(FILM, 0, BROAD, TOOTH + 0.02, 3.4, 0.5), DYE.blue),
    ...[-1, 1].map((s) => dyed(plank(FILM + s * (BROAD / 2 - 0.45), 0, 0.42, 0.7, 3.9, 0.04), [0.006, 0.01, 0.022], { rough: 2 })), // prettier-ignore
    dyed(plank(EDGE - 0.75, 0, 0.7, TOOTH + 0.02, 3.4, 1.7), DYE.blue),
    dyed(cut([[-0.29, 0.5], [0.13, -0.5], [-0.13, -0.5], [0.29, 0.5]].sort(([a], [b]) => a - b).map(([y, x]): Vec2 => [EDGE - x, y * TOOTH]), 3.4, 1.7, 0.12), DYE.blue), // prettier-ignore
  ]);

/** The half of the shutter that is there, about its shaft: it is down at nought, and the light goes over it. */
function shutter(): Mesh {
  const n = 26,
    arc = Array.from({ length: n + 1 }, (_, i): Vec2 => {
      const a = Math.PI + (i / n) * Math.PI;
      return [DISC * Math.cos(a), DISC * Math.sin(a)];
    });
  return mergeMeshes([
    dyed(carved([...arc, [2.2, 0], [1.6, 1.6], [0, 2.2], [-1.6, 1.6], [-2.2, 0]], 0, 0.9, { edge: 0.35, swell: 0.15, steps: 2 }), DYE.red), // prettier-ignore
    metalled(
      limb(
        arc.map(([x, y]) => [x * 0.98, y * 0.98, 0.7]),
        0.26,
        6,
      ),
      DYE.brass,
    ),
    shifted(hub(1.6, 0), 0, 0, 1),
  ]);
}

/** The lamp in its house, on a post, and the lens on the far side of the film from it. */
const lantern = (): Mesh[] => [
  metalled(shifted(blocked(5.4, 9.4, 1, 4.6, 0.9), -22.9, LIGHT), DYE.brass, 1),
  metalled(shifted(spun(1, 16, [1.3, 0, 1.3, 2.6, 2, 2.8, 2, 3.4, 0, 3.6]), -22.9, LIGHT + 4.6, 3.2), DYE.iron, 1.4),
  metalled(shifted(spun(2, 22, [2.3, 0, 2.5, 0.5, 2.1, 0.8, 1.9, 0.4]), -22.9, LIGHT, 5.5), darker(DYE.brass, 0.7)),
  // the lens, in two barrels
  metalled(shifted(spun(0, 20, [2.1, 0, 2.5, 0.3, 2.5, 2, 1.8, 2.3, 1.8, 3.8, 2.1, 4, 2.1, 4.6, 1.5, 4.6]), EDGE + 0.9, LIGHT, 4), DYE.brass), // prettier-ignore
];
/** The bars that hold the film flat where the light goes by. */
const gate = (): Mesh[] =>
  [-1, 1].map((s) => metalled(shifted(blocked(BROAD + 2.2, 1, 3, 2.4, 0.3), FILM + 0.3, LIGHT + s * 2.9), DYE.brass));

/** Who has come, where each of them sits, and how large they all are. The middle one has something to eat, and the ears of the last want the most room. */
const ROW: readonly (readonly [who: Folk, x: number, y: number])[] = [
    ['dog', 2.6, -16.2],
    ['pig', 11, -17.2],
    ['mouse', 19, -18.2],
  ],
  GROWN = 1.34,
  SITS = 4.6;
/** A seat, from behind whoever is in it and from before them, about where they sit. */
const seatBack = (): Mesh =>
  faded(carved(rounded(8.6, 13), 0.9, 1.2, { edge: 0.8, swell: 0.4 }), 1, -6, 6, darker(VELVET, 0.4), darker(VELVET, 1.1)); // prettier-ignore
const seatFront = (): Mesh =>
  faded(carved(rounded(8.2, 9.4), 8.7, 1, { edge: 0.8, swell: 0.4 }), 1, -5, 5, darker(VELVET, 0.35), VELVET);
function rounded(w: number, h: number): Vec2[] {
  const r = 2;
  return [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([sx, sy], corner) => Array.from({ length: 5 }, (_, i): Vec2 => { const a = ((corner + i / 4) * Math.PI) / 2; return [sx * (w / 2 - r) + r * Math.cos(a), sy * (h / 2 - r) + r * Math.sin(a)]; })); // prettier-ignore
}
/** What there is to eat, in its tub. */
const TUB = [15.4, -11.4, 9.4] as const,
  KERNEL: Dye = [0.97, 0.88, 0.62];
const kernel = (): Mesh =>
  mergeMeshes([dyed(ball(0.5, 0.42, 0.42, 8), KERNEL), dyed(shifted(ball(0.3, 0.32, 0.3, 6), 0.4, 0.22), KERNEL)]);
const tub = (): Mesh[] => {
  const n = 8,
    [low, high, tall] = [1.3, 1.9, 3.8];
  return [
    each(n, (i) => {
      // only the half of it that is to be seen
      const side = (k: number, r: number) => r * -Math.cos(((i + k) / n) * Math.PI),
        out = (k: number) => 0.9 * Math.sin(((i + k) / n) * Math.PI);
      return dyed(cut([[side(0, low), -tall], [side(1, low), -tall], [side(1, high), 0], [side(0, high), 0]], out(0.5) - 0.8, 0.8, 0.02), i % 2 ? [0.95, 0.93, 0.86] : DYE.plum); // prettier-ignore
    }),
    each(9, (i) => shifted(kernel(), -1.4 + (i % 5) * 0.7, 0.1 + 0.5 * Math.floor(i / 5) + 0.12 * (i % 3), -0.2 + 0.3 * (i % 2))), // prettier-ignore
  ].map((mesh) => shifted(mesh, ...TUB));
};
/** How many go up out of it, where each of them goes to, and how fast. */
const FLIES = 13;
const flung = (i: number): readonly [number, number] => [((i * 0.618) % 1) * 17 - 10.5, 29 + ((i * 0.382) % 1) * 15];

export function drawShow(level: Level, plan: HaltPlan, put: Put, pool: Make): Write {
  const boards = boardsOf(level, plan, put, pool),
    { set, actor, show, pose, shine } = boards,
    [w, h] = [(PICTURE.w * LARGE) / 2, (PICTURE.h * LARGE) / 2];

  // ---- what stands still ----

  const stripes = (n: number, make: (x: number, broad: number, dye: Dye) => Mesh) =>
    each(n, (i) => make((i + 0.5 - n / 2) * (WIDE / n), WIDE / n - 0.02, i % 2 ? DAMASK : darker(DAMASK, 0.62)));
  set(
    MATT,
    stripes(18, (x, broad, dye) => trimmed(dyed(plank(x, 0, broad, 48, 0.05, 0.3), dye), 0.5)),
    // the floor of the house, that goes down to the front of it
    faded(cut([[EDGE + 4, -6.2], [REACH, -9.4], [REACH, BOX.foot - 0.6], [EDGE + 4, BOX.foot - 0.6]], 0.35, 0.3, 0.05), 1, BOX.foot, -6, [0.03, 0.012, 0.02], [0.13, 0.045, 0.07]), // prettier-ignore
    ...ROW.map(([, x, y]) => shifted(seatBack(), x, y + 2.8)),
    // what the light comes from is on a post, from the floor of the room behind
    dyed(shifted(blocked(2, LIGHT - BOX.foot - 4, 1.4, 2.4, 0.5), -22.9, (LIGHT - 4 + BOX.foot) / 2), DYE.walnut),
  );
  set(
    VARNISH,
    ...lantern(),
    ...gate(),
    shifted(
      onScreen(
        mergeMeshes([
          dyed(plank(0, 0, 2 * w + 1, 2 * h + 1, -0.5, 0.4), DYE.soot),
          ...[-1, 1].flatMap((s) => [
            metalled(shifted(blocked(2 * w + 2.6, 1.3, -0.8, 2.6, 0.4), 0, s * (h + 0.6)), DYE.brass),
            metalled(shifted(blocked(1.3, 2 * h + 2.6, -0.8, 2.6, 0.4), s * (w + 0.6), 0), DYE.brass),
          ]),
        ]),
      ),
      ...SCREEN,
      AT,
    ),
  );
  set(GRAIN, dyed(shifted(blocked(4.6, 5, 1, 1.6, 0.4), BLUE[0], BOX.foot + 1.6), DYE.walnut));
  const front = actor(mergeMeshes([...tub(), ...ROW.map(([, x, y]) => shifted(seatFront(), x, y - 4.4))]), MATT);
  const light = lampsOf(
    boards,
    4,
    (i) => {
      const x = SCREEN[0] - 9 + i * 6;
      return [x, SCREEN[1] - h - 2.7 - 0.1 * (x - SCREEN[0]), 1.2];
    },
    0.7,
  );

  // ---- what moves ----

  const film = pictures(plan.film!),
    whole = film.map((_, n) => actor(frame(film, n, 0), LIT, 1, true)),
    ghosts = Array.from({ length: PARTS * STEPS }, (_, n) => actor(frame(film, n / STEPS, 0.42), LIT, 1, true)),
    bar = actor(onScreen(dyed(plank(0, 0, 2 * w, 1.1, MOST_LAYERS * LAYER, 0.05), BAR)), LIT, 2, true),
    blank = actor(onScreen(dyed(plank(0, 0, 2 * w, 2 * h, 0, 0.05), CREAM, { glow: 1 })), LIT, 1, true),
    prints = film.map((cels) => actor(print(cels), LIT, 4, true)),
    strips = actor(strip(), VARNISH, 40),
    wheel = actor(toothed(WHEEL, TEETH, DYE.blue, 2, 4), VARNISH),
    disc = actor(shutter(), VARNISH),
    // the light on its way: on the wall behind it, for there is nothing else for it to be seen on
    beam = actor(
      mergeMeshes([
        dyed(cut([[-20.9, LIGHT - 2.1], [FILM, LIGHT - 1.5], [FILM, LIGHT + 1.5], [-20.9, LIGHT + 2.1]], 2.4, 0.3, 0.05), CREAM, { glow: 1 }), // prettier-ignore
        faded(
          dyed(cut([[EDGE + 5, LIGHT - 1.4], [SCREEN[0] - w + 0.6, SCREEN[1] - h + 1], [SCREEN[0] - w + 0.6, SCREEN[1] + h + 1], [EDGE + 5, LIGHT + 1.4]], 0.5, 0.1, 0.02), CREAM, { glow: 1 }), // prettier-ignore
          0,
          EDGE + 5,
          SCREEN[0] - w,
          mixed(DAMASK, CREAM, 0.75),
          mixed(DAMASK, CREAM, 0.2),
        ),
      ]),
      LIT,
      1,
      true,
    ),
    bulb = actor(lamp(), PAINT.lamp, 1, true),
    bodies = ROW.map(([who]) => MOODS.map((mood) => actor(body(who, mood), MATT))),
    heads = ROW.map(([who]) => MOODS.map((mood) => actor(head(who, mood), MATT))),
    popcorn = actor(kernel(), MATT, FLIES);

  const onTo = (pool: Pool, over: number, bright: number, jump = 0) => {
    shine(pool, SCREEN[0] + jump, SCREEN[1] + jump * 0.6, AT + over, 1, PLAIN, bright);
  };

  return ({ halt, lamps }) => {
    const { a, b, up, last, inStep, good } = halt!,
      stroke = a - Math.round(a),
      lit = 1 - up,
      since = sinceOf(halt!);

    // ---- the film, and the picture in the gate with the lamp behind it ----

    const gone = (((b * NEXT) % TOOTH) + TOOTH) % TOOTH;
    for (let y = BOX.foot - 1 + gone; y < BOX.top + 1; y += TOOTH) show(strips, 0, y);
    // it goes up by the side of the wheel, with a tooth of the wheel's between every two of its own
    const teeth = Math.round((BLUE[1] - (BOX.foot - 1)) / TOOTH) * TOOTH + BOX.foot - 1;
    show(wheel, BLUE[0], BLUE[1], 3, Math.PI - (b * NEXT + teeth - BLUE[1] + TOOTH / 2) / WHEEL);
    for (let n = Math.ceil(b - (BOX.top - LIGHT) / NEXT - 0.4); LIGHT + (b - n) * NEXT > BOX.foot - 2; n++) {
      const y = LIGHT + (b - n) * NEXT,
        there = Math.max(0, 1 - Math.abs(b - n) * 2.2);
      if (y < BOX.top - 1) shine(prints[partOf(n)], FILM, y, 3.95, 1, PLAIN, 0.24 + 0.5 * lit * there);
    }
    show(disc, SHUTTER[0], SHUTTER[1], 6.4, -stroke * TAU);
    if (lit > 0) shine(beam, 0, 0, 0, 1, PLAIN, 0.12 + 0.45 * lit);
    shine(bulb, -22.9, LIGHT, 5.6, 1.9, WARM, 0.5 + 1.6 * lit);

    // ---- the screen: the last that there was light on, for as long as there is not another ----

    const bright = 0.3 + 0.36 * lit,
      [{ from, to }] = last.mark,
      mood = moodOf(halt!),
      // it shakes them in their seats
      shakes = mood === 'startled' && since < 0.3 ? 0.3 * Math.sin(a * TAU * 24) * (1 - since / 0.3) : 0;
    if (!last.marks) onTo(blank, 0, 0.3);
    else if (to - from < 0.02 && Math.abs(from + to) < 0.04) onTo(whole[partOf(last.which)], 0, bright, shakes);
    else {
      // a mark is how far the film had yet to go to that picture, or below nought how far past it had gone
      const first = Math.floor(from * STEPS),
        n = Math.max(1, Math.min(STEPS + 1, Math.ceil(to * STEPS) - first + 1)),
        shown = to - from < 0.02 ? 1 : n;
      for (let i = 0; i < shown; i++) {
        // the middle of it is over the ends, and is the darkest
        const near = shown > 1 ? 1 - Math.abs((2 * i) / (shown - 1) - 1) : 0.4,
          q = last.which * STEPS - (first + i);
        onTo(ghosts[((q % ghosts.length) + ghosts.length) % ghosts.length], (near + (i / shown) * 0.1) * LAYER * 0.7, bright * (1.2 - 0.5 * near)); // prettier-ignore
      }
      // one that stood still between two pictures has the bar there is between those across it
      if (shown === 1) {
        const y = (frac(-first / STEPS) - 0.5) * 2 * h;
        if (Math.abs(y) < h - 0.6) shine(bar, SCREEN[0], SCREEN[1] + y, AT, 1, PLAIN, 0.4);
      }
    }

    // ---- those who have come to see it ----

    const k = MOODS.indexOf(mood),
      part = partOf(last.which),
      // how far down in their seats they have gone, and how far out of them they are brought
      ducks = mood === 'startled' ? rise(0.12, 0.26, since) - 0.9 * Math.sin(Math.PI * rise(0.06, 0.17, since)) : 0,
      calm = last.marks > 0 && (inStep || good);
    ROW.forEach(([, x, y], i) => {
      const hop = mood === 'laughing' ? 0.8 * Math.abs(Math.sin(a * TAU * 3 + i)) : 0,
        // at the part before it they are at the edge of them
        leans = calm && part === MOMENT - 1 ? 0.12 * Math.min(1, since * 3) : 0,
        sinks = -1.8 * ducks + hop + 0.12 * Math.sin(a * TAU + i * 2),
        shy = mood === 'sorry';
      show(bodies[i][k], x, y + sinks * 0.8, SITS, mood === 'startled' ? 0.05 * Math.sin(a * TAU * 18 + i) : 0, GROWN);
      pose(
        heads[i][k],
        x + (shy ? 0 : 0.3) + leans * 3,
        y + HEAD * GROWN + sinks,
        SITS + 0.3,
        shy ? 0.16 : -0.3 + 0.16 * hop,
        // the sorry ones look at one another, and the rest up at the screen
        shy ? (i ? -0.5 : 0.5) + 0.12 * Math.sin(a * TAU + i) : 0.3 - 0.25 * i,
        shy ? 0 : -0.05 * i + 0.07 * hop * (i % 2 ? 1 : -1),
        GROWN,
      );
    });
    show(front, 0, 0);
    if (mood === 'startled')
      for (let i = 0; i < FLIES; i++) {
        const t = since * 1.5 - (i % 4) * 0.03,
          [over, high] = flung(i),
          y = TUB[1] + high * t - 34 * t * t;
        if (t > 0 && y > TUB[1] - 7) pose(popcorn, TUB[0] + over * t, y, 9.4 + 0.4 * Math.sin(i), t * 9, t * 7, i, 1.5);
      }
    light(lamps);
  };
}
