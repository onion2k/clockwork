/**
 * What the puppets put on: three plays of four scenes, which are a story and
 * come round again, each with a moment in its third that makes whoever is
 * watching jump. What is painted on the boards behind them and who they are is
 * a play's own, and nothing here knows of the theatre, only how wide a scene is.
 *
 * A puppet stands on nought in the middle of its scene, or to one side of it,
 * and is ten high, as everybody is who has a face in `folk.ts`.
 */
import type { Vec2 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { ball, carved, darker, DYE, dyed, limb, MATT, metalled, mixed, rise, shifted, tipped, VARNISH, type Dye } from '../carve'; // prettier-ignore
import type { Finish } from '../finishes';
import type { PlayKind } from '../level';
import type { Pool } from '../pool';
import { cut } from '../sheet';
import { spun } from './bakery';
import { body, head, HEAD, type Folk, type Mood } from './folk';

const TAU = Math.PI * 2;

/** One thing that is painted on the boards at the back, cut out and so far off them. */
export interface Board {
  readonly line: readonly Vec2[];
  readonly z: number;
  readonly dye: Dye;
}
/** Puts something in a scene where it is told, turned so far about each of the three: up, then round, then as a hand of a clock is. */
export type Place = (pool: Pool, x: number, y: number, z?: number, a?: number, ay?: number, ax?: number, scale?: number) => void; // prettier-ignore
export interface Play {
  readonly boards: readonly Board[];
  /** What colour the sky is in each scene. */
  readonly skies: readonly Dye[];
  /**
   * All that is on in one scene, which is so far through, from nought to one, and by a clock that is the spring's. Where
   * the scene never stands still they are `thrown` over, and do nothing but hold on.
   */
  readonly scene: (part: number, q: number, t: number, thrown: number, at: Place) => void;
}
export type Actor = (mesh: Mesh, finish: Finish, most?: number) => Pool;

// ---- what they are made of ----

const WHITE: Dye = [0.95, 0.94, 0.9],
  IVORY: Dye = [0.94, 0.9, 0.78],
  GULLET: Dye = [0.3, 0.02, 0.03];
/** Out and back again, from one place in a scene to another. */
const bump = (a: number, b: number, q: number) => Math.sin(Math.PI * Math.min(1, Math.max(0, (q - a) / (b - a))));

/** What a puppet is held up by, from under the boards. */
const stick = (): Mesh => dyed(shifted(spun(1, 10, [0.55, 0, 0.55, 4, 0, 4]), 0, -2.4), DYE.blue);

/** Something with long jaws, that looks to the left: the parts of it, about where its jaws are hinged, and what it stands on. */
interface Beast {
  readonly skin: Dye;
  readonly belly: Dye;
  /** Whether it has horns, and ridges, and wings. */
  readonly horned: boolean;
}
const NECK = 9.3;
const teeth = (n: number, up: 1 | -1): Mesh[] =>
  Array.from({ length: n }, (_, i) =>
    dyed(shifted(point(0.42, 0.95 * up), -1.7 - i * 1.05, up * 0.35, 1.5 - 0.06 * i), IVORY),
  );
/** A tooth or a horn: a point on nought, so wide at the foot, and as high as this or as deep. */
const point = (r: number, tall: number): Mesh =>
  spun(1, 8, tall > 0 ? [r, 0, r * 0.5, tall * 0.55, 0, tall] : [0, tall, r * 0.5, tall * 0.55, r, 0]);
const lower = ({ skin, belly }: Beast): Mesh =>
  mergeMeshes([
    dyed(shifted(ball(4.3, 0.85, 1.9, 16), -3.2, -0.75), skin),
    dyed(shifted(ball(3.7, 0.4, 1.5, 14), -3.1, -0.2, 0.15), GULLET),
    dyed(shifted(ball(2.6, 0.5, 1.5, 12), -2.4, -1.3, 0.3), belly),
    ...teeth(5, 1),
  ]);
const upper = ({ skin, belly, horned }: Beast, dizzy: boolean): Mesh =>
  mergeMeshes([
    dyed(shifted(ball(4.6, 1.15, 2, 18), -3.3, 0.95), skin),
    dyed(shifted(ball(2.5, 2.2, 2.2, 18), 0.3, 1.1, -0.2), skin),
    ...teeth(5, -1),
    // a nose with two holes to it
    dyed(shifted(ball(1.1, 0.75, 1.5, 12), -7, 1.5), skin),
    ...[0.5, -0.5].map((z) => dyed(shifted(ball(0.24, 0.26, 0.2, 8), -7.5, 1.9, 0.9 + z * 0.8), DYE.ink)),
    ...[-1.1, 1.3].flatMap((x) => [
      dyed(shifted(ball(1.15, 1.25, 1, 14), x, 3, 0.6), skin),
      dyed(shifted(ball(0.92, 1, 0.55, 14), x - 0.15, 3.1, 1.3), WHITE, { rough: 0.6 }),
      ...(dizzy
        ? [-1, 1].map((s) => dyed(limb([[x - 0.75, 3.1 - 0.55 * s, 1.85], [x + 0.45, 3.1 + 0.55 * s, 1.85]], 0.17, 5), DYE.ink)) // prettier-ignore
        : [
            dyed(shifted(ball(0.42, 0.6, 0.3, 10), x - 0.45, 3, 1.75), DYE.ink, { rough: 0.3 }),
            dyed(limb([[x - 1.1, 3.75, 1.4], [x + 0.8, 4.35, 1.3]], 0.22, 5), darker(skin, 0.35)), // prettier-ignore
          ]),
    ]),
    ...(horned
      ? [
          ...[-0.6, 1.4].map((x) => dyed(shifted(tipped(point(0.6, 3), 2, -0.5), x + 0.6, 3.4, -0.6), IVORY)),
          ...[0, 1, 2].map((i) => dyed(shifted(tipped(point(0.65, 1.3), 2, -0.5 - i * 0.4), 2 + i * 0.5, 2 - i * 1.4, -0.4), belly)), // prettier-ignore
        ]
      : []),
  ]);
const trunk = ({ skin, belly, horned }: Beast, fat = 1): Mesh =>
  mergeMeshes([
    dyed(shifted(ball(3 * fat, 4.6, 2.3, 20), 0.6, 4.1), skin),
    dyed(shifted(ball(1.9, 3, 1.9, 14), 0.6, 7.6), skin),
    dyed(shifted(ball(2.2 * fat, 3.8, 1.4, 18), -0.3, 3.9, 1.3), belly),
    ...[0, 1, 2].map((i) => dyed(limb([[-0.3 - 1.4 * fat, 2.2 + i * 1.6, 2.45], [-0.3, 2 + i * 1.6, 2.85], [-0.3 + 1.4 * fat, 2.2 + i * 1.6, 2.45]], 0.12, 5), darker(belly, 0.6))), // prettier-ignore
    // two short arms
    ...[-1, 1].map((s) => dyed(limb([[0.4 + s * 2.4 * fat, 5.6, 0.8], [s * 3.4 * fat - 0.4, 4.6, 2], [s * 2.6 * fat - 1.4, 4.8, 2.9]], [0.8, 0.65, 0.5], 9), skin)), // prettier-ignore
    ...(horned
      ? [dyed(shifted(carved([[0, 0], [0.8, 5], [2.8, 6.4], [2.7, 4.2], [4, 3.7], [3.1, 1.9], [4, 0.6], [2, -1]], -1.4, 0.7, { edge: 0.25, swell: 0.3, steps: 2 }), 1.6, 5), darker(skin, 0.6))] // prettier-ignore
      : []),
  ]);
/** One of those, put on: how far it has come up, how far its jaws are open, and which of its two faces it has. */
function beast(actor: Actor, kind: Beast) {
  const [thin, fat] = [1, 1.45].map((k) => actor(trunk(kind, k), MATT)),
    jaw = actor(lower(kind), MATT),
    skulls = [false, true].map((dizzy) => actor(upper(kind, dizzy), MATT));
  return (at: Place, x: number, y: number, open: number, { full = false, dizzy = false, a = 0, squash = 0 } = {}) => {
    const up = (NECK - squash) * Math.cos(a),
      over = (NECK - squash) * Math.sin(-a);
    at(full ? fat : thin, x, y, 0, a);
    at(jaw, x + over, y + up, 0.5, a + open * 0.45);
    at(skulls[dizzy ? 1 : 0], x + over, y + up, 0.5, a - open * 0.5);
  };
}

/** Somebody out of `folk.ts`, with as many of their faces as a play has a use for. */
function puppet(actor: Actor, who: Folk, moods: readonly Mood[], fur?: Dye, more: readonly Mesh[] = []) {
  const bodies = moods.map((mood) => actor(body(who, mood), MATT)),
    heads = moods.map((mood) => actor(mergeMeshes([head(who, mood, fur), ...more]), MATT)),
    sticks = actor(stick(), VARNISH);
  return (at: Place, mood: Mood, x: number, y: number, { a = 0, look = 0, nod = 0 } = {}) => {
    const k = Math.max(0, moods.indexOf(mood));
    at(sticks, x, y, 0, a);
    at(bodies[k], x, y, 0, a, look * 0.5);
    at(heads[k], x - HEAD * Math.sin(a), y + HEAD * Math.cos(a), 0.2, a, look, nod);
  };
}

/** What goes round the head of one that was hit. */
const star = (): Mesh =>
  dyed(cut(Array.from({ length: 10 }, (_, k): Vec2 => { const r = k % 2 ? 0.42 : 1, a = Math.PI / 2 + (k * Math.PI) / 5; return [r * Math.cos(a), r * Math.sin(a)]; }), 0, 0.4, 0.1), DYE.gold, { glow: 0.5 }); // prettier-ignore
const round = (at: Place, pool: Pool, n: number, x: number, y: number, t: number) => {
  for (let i = 0; i < n; i++) {
    const a = t + (i / n) * TAU;
    at(pool, x + 4 * Math.cos(a), y + 1.1 * Math.sin(a), 1.6 + 1.4 * Math.sin(-a), a * 0.5);
  }
};
const ground = (...tops: Vec2[]): Vec2[] => [...tops, [WIDE / 2, -3], [-WIDE / 2, -3]];
/** How wide a scene is, with the posts at its ends: this and what stands at the back go by together. */
export const WIDE = 24;
const box = (x: number, y: number, w: number, h: number): Vec2[] => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]]; // prettier-ignore
const wavy = (y: number, tall: number, k: number, by: number): Vec2[] =>
  Array.from({ length: 17 }, (_, i): Vec2 => {
    const x = -WIDE / 2 + (i * WIDE) / 16;
    return [x, y + tall * (0.5 + 0.5 * Math.sin(x * k + by))];
  });

// ---- the plays ----

/** A pig has a string of sausages, a crocodile has them off it, and the pig has a pan. */
function sausages(actor: Actor): Play {
  const pig = puppet(actor, 'pig', ['glad', 'startled', 'laughing']),
    croc = beast(actor, { skin: [0.12, 0.34, 0.055], belly: [0.78, 0.7, 0.34], horned: false }),
    links = actor(mergeMeshes([dyed(ball(1.15, 0.62, 0.62, 12), [0.62, 0.13, 0.07]), dyed(shifted(ball(0.2, 0.2, 0.2, 6), 1.2, 0), DYE.oak)]), VARNISH, 6), // prettier-ignore
    pan = actor(mergeMeshes([metalled(shifted(spun(2, 24, [2.5, 0, 2.7, 0.7, 2.3, 1, 0, 0.9]), 5.4, 0, -0.4), DYE.steel, 0.8), dyed(limb([[-0.6, 0, 0], [3, 0, 0]], 0.42, 8), DYE.walnut)]), VARNISH), // prettier-ignore
    stars = actor(star(), MATT, 5);
  /** A string of them from one place to another, that hangs by so much in the middle. */
  const string = (at: Place, x0: number, y0: number, x1: number, y1: number, sag: number, z = 2.6) => {
    for (let i = 0; i < 6; i++) {
      const u = (i + 0.5) / 6;
      at(links, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - sag * 4 * u * (1 - u), z, Math.atan2(y1 - y0 - sag * 4 * (1 - 2 * u), x1 - x0)); // prettier-ignore
    }
  };
  return {
    boards: [
      { line: ground(...wavy(2.4, 3.4, 0.42, 1)), z: 0.25, dye: [0.22, 0.42, 0.17] },
      { line: box(-6.6, 3, 7, 9), z: 0.5, dye: [0.82, 0.72, 0.5] },
      { line: [[-11.4, 7], [-6.6, 11.6], [-1.8, 7]], z: 0.8, dye: [0.74, 0.27, 0.07] }, // prettier-ignore
      { line: box(-6.6, 1.4, 2.6, 5.4), z: 0.85, dye: DYE.walnut },
      { line: ground(...wavy(-0.6, 1.2, 0.6, 0)), z: 1.1, dye: [0.13, 0.33, 0.08] },
    ],
    skies: [[0.32, 0.62, 0.76], [0.32, 0.62, 0.76], [0.86, 0.45, 0.24], [0.42, 0.3, 0.68]], // prettier-ignore
    scene(part, q, t, thrown, at) {
      const a = 0.42 * thrown,
        hold = thrown ? 0.12 * Math.sin(t * 19) : 0;
      if (part === 0) {
        // it hops about with them, and there are two eyes at the edge of the stage
        const hop = thrown ? 0 : Math.abs(Math.sin(q * TAU * 1.5)) * 1.3;
        pig(at, thrown ? 'startled' : 'glad', -5, 0.8 + hop, { a: a + hold, look: 0.35 });
        string(at, -1, 7.2 + hop - a * 4, 4.4, 3 + hop * 0.6, 1.4);
        croc(at, 8.4, -10.4 + 1.6 * rise(0.4, 0.8, q), 0.1, { a: -a * 0.5 });
      } else if (part === 1) {
        pig(at, thrown ? 'startled' : 'glad', -6, 0.8, { a: a + hold, look: -0.55 });
        string(at, -2, 7.4 - a * 4, 3.4, 3, 1.4);
        croc(at, 8, -10 + 10 * rise(0.05, 0.8, q), 0.95 * rise(0.3, 0.9, q), { a: -a + hold });
      } else if (part === 2) {
        const snap = thrown ? 0.6 : 0.35 + 0.35 * Math.cos(q * TAU * 3),
          jump = thrown ? 0 : 2 * bump(0, 0.3, q);
        pig(at, 'startled', -7, 0.8 + jump, { a: a + hold + 0.14, look: 0.5 });
        croc(at, 7.6 - 1.4 * q, 0, snap, { a: -a + hold });
        string(at, 0.2 - 1.4 * q, 8.6, 1.6 - 1.4 * q, 1 + snap, 0, 3.2);
      } else {
        const hit = thrown ? 0 : rise(0.3, 0.46, q),
          reels = hit === 1 ? 0.2 * Math.sin((q - 0.46) * 26) * (1 - q) : 0;
        pig(at, thrown ? 'startled' : hit ? 'laughing' : 'glad', -6.4, 0.8, { a: a + hold - 0.12 * hit, look: 0.45 });
        at(pan, -2.8 - a * 5, 7 + 1.6 * bump(0.1, 0.46, q), 2.7, 1.2 - 0.95 * hit + a);
        croc(at, 7, 0, 0.12 + 0.25 * bump(0.44, 0.7, q), { full: true, dizzy: hit === 1, a: -a + hold + reels, squash: 1.5 * bump(0.42, 0.62, q) }); // prettier-ignore
        if (hit === 1) round(at, stars, 5, 6.4, 14.2, q * 9);
      }
    },
  };
}

/** A cat has come to fight a dragon, which has other ideas, and is put out. */
function dragon(actor: Actor): Play {
  const helm = mergeMeshes([
      metalled(shifted(spun(1, 20, [3.15, -0.2, 3.2, 0.5, 2.7, 1.9, 1.5, 2.9, 0, 3.2]), 0, 1, -0.3), DYE.steel, 0.7),
      dyed(limb([[0, 4, -0.4], [-0.6, 5.4, -0.6], [-2.4, 5.8, -0.9]], [0.5, 0.75, 0.3], 8), DYE.plum), // prettier-ignore
    ]),
    cat = puppet(actor, 'cat', ['glad', 'startled', 'laughing'], undefined, [helm]),
    burnt = puppet(actor, 'cat', ['startled'], [0.03, 0.028, 0.03], [helm]),
    beastly = beast(actor, { skin: [0.27, 0.09, 0.5], belly: [0.86, 0.55, 0.2], horned: true }),
    sword = actor(mergeMeshes([dyed(cut([[0, -0.45], [5.4, -0.4], [6.4, 0], [5.4, 0.4], [0, 0.45]], 0, 0.5, 0.12), DYE.pine), dyed(limb([[0, -1.3, 0.25], [0, 1.3, 0.25]], 0.4, 8), DYE.walnut), dyed(limb([[-1.4, 0, 0.25], [0, 0, 0.25]], 0.4, 8), DYE.walnut)]), MATT), // prettier-ignore
    fire = actor(mergeMeshes([dyed(ball(1.9, 1.2, 0.8, 12), [0.95, 0.3, 0.03], { glow: 1 }), dyed(shifted(ball(1.2, 0.7, 0.7, 10), -0.2, 0, 0.4), [1, 0.72, 0.16], { glow: 1.2 })]), MATT, 7), // prettier-ignore
    bucket = actor(mergeMeshes([dyed(spun(1, 18, [0, 0, 1.6, 0, 2.2, 3.4, 1.9, 3.4, 1.5, 0.6]), DYE.pine), ...[0.8, 2.6].map((y) => metalled(shifted(spun(1, 18, [1.68 + y * 0.17, 0, 1.78 + y * 0.18, 0.25, 1.72 + y * 0.18, 0.5]), 0, y), DYE.iron))]), MATT), // prettier-ignore
    water = actor(dyed(ball(0.95, 0.75, 0.6, 10), [0.4, 0.66, 0.82], { rough: 0.3 }), VARNISH, 9),
    steam = actor(dyed(ball(1.2, 1, 0.9, 12), [0.8, 0.8, 0.84]), MATT, 4);
  return {
    boards: [
      { line: ground(...wavy(2, 4.4, 0.3, 2.4)), z: 0.25, dye: [0.3, 0.2, 0.27] },
      // the wall of a castle, with a tower at the end of it
      { line: ground([12, 5], [12, 7.4], [9.6, 7.4], [9.6, 6], [7.6, 6], [7.6, 7.4], [5.2, 7.4], [5.2, 6], [3.2, 6], [3.2, 7.4], [0.8, 7.4], [0.8, 6], [-1.4, 6], [-1.4, 7.4], [-3.6, 7.4], [-3.6, 6], [-12, 6]), z: 0.5, dye: [0.4, 0.36, 0.35] }, // prettier-ignore
      { line: box(-8.4, 5, 6.6, 16), z: 0.8, dye: [0.5, 0.45, 0.43] },
      { line: [[-12, 12.4], [-8.4, 17], [-4.8, 12.4]], z: 1, dye: [0.13, 0.3, 0.3] }, // prettier-ignore
      { line: box(-8.4, 8.4, 1.6, 3.4), z: 1.1, dye: DYE.ink },
      { line: ground(...wavy(-0.8, 1, 0.5, 1)), z: 1.2, dye: [0.24, 0.3, 0.1] },
    ],
    skies: [[0.36, 0.62, 0.74], [0.84, 0.52, 0.26], [0.72, 0.2, 0.1], [0.36, 0.62, 0.74]], // prettier-ignore
    scene(part, q, t, thrown, at) {
      const a = 0.42 * thrown,
        hold = thrown ? 0.12 * Math.sin(t * 19) : 0;
      if (part === 0) {
        // it shows what it can do with a sword, and has not looked behind it
        const waves = 0.5 * Math.sin(q * TAU * 2);
        cat(at, thrown ? 'startled' : 'glad', -4.6, 0.8, { a: a + hold, look: -0.3 });
        at(sword, -0.6 - a * 5, 7, 3, 1.1 + (thrown ? 0 : waves));
        beastly(at, 8.4, -10.2 + 1.8 * rise(0.3, 0.8, q), 0.05, { a: -a * 0.5 });
      } else if (part === 1) {
        cat(at, 'startled', -6.4, 0.8, { a: a + hold + (thrown ? 0 : 0.05 * Math.sin(t * 40) * rise(0.4, 0.7, q)), look: 0.5, nod: -0.2 }); // prettier-ignore
        at(sword, -2.4 - a * 5, 6.6, 3, 0.8 - 1.9 * rise(0.4, 0.9, q));
        beastly(at, 7.4, -10 + 10 * rise(0, 0.6, q), 0.8 * rise(0.4, 0.8, q), { a: -a + hold });
      } else if (part === 2) {
        const breath = thrown ? 0 : rise(0.05, 0.2, q) * (1 - rise(0.6, 0.75, q));
        beastly(at, 8, 0, 0.35 + 0.65 * breath, { a: -a + hold });
        // what is left of it, when that is over
        if (thrown || q < 0.25) cat(at, 'startled', -7, 0.8, { a: a + hold + 0.12, look: 0.5 });
        else burnt(at, 'startled', -7, 0.8, { a: 0.12, look: 0.2 * rise(0.7, 0.9, q) });
        if (breath > 0.05)
          for (let i = 0; i < 7; i++) {
            const u = (i / 7 + t * 2.4) % 1;
            at(
              fire,
              0.4 - u * 8.6,
              9.4 + 1.1 * Math.sin(u * 9 + t * 20) - 1.4 * u,
              3.2,
              0,
              0,
              0,
              breath * (0.5 + 0.9 * u),
            );
          }
      } else {
        const throws = thrown ? 0 : rise(0.12, 0.34, q),
          wet = !thrown && q > 0.42;
        cat(at, thrown ? 'startled' : wet ? 'laughing' : 'glad', -6.8, 0.8, { a: a + hold, look: 0.4 });
        at(bucket, -3.2 - a * 5, 4.6 + 2 * throws, 2, -1.5 * throws + a);
        beastly(at, 7.6, 0, wet ? 0.06 : 0.5, { dizzy: wet, a: -a + hold + (wet ? 0.05 * Math.sin(t * 30) : 0) });
        if (throws > 0.5 && q < 0.8)
          for (let i = 0; i < 9; i++) {
            const u = (q - 0.22) * 3.4 - i * 0.06;
            if (u > 0 && u < 1) at(water, -1.6 + 9 * u, 7.4 + 9 * u - 7.6 * u * u + 0.9 * Math.sin(i * 2.4), 3.4 + 0.5 * Math.sin(i), 0, 0, 0, 1 - 0.4 * u); // prettier-ignore
          }
        if (wet) for (let i = 0; i < 4; i++) { const u = (t * 1.3 + i / 4) % 1; at(steam, 1 - u * 1.4 + Math.sin(i * 3), 10.8 + u * 4, 2.6, 0, 0, 0, (0.4 + 0.7 * u) * (1 - u ** 4)); } // prettier-ignore
      }
    },
  };
}

/** A rabbit goes through a house at night with a candle, and there is somebody behind it. */
function ghost(actor: Actor): Play {
  const PALE: Dye = [0.72, 0.8, 0.94],
    /** A sheet with somebody under it, that has two holes for them to see out of. */
    sheeted = (): Mesh => {
      const n = 30,
        profile = Array.from({ length: 11 }, (_, i): Vec2 => { const u = i / 10; return [u < 0.5 ? 4.4 - 1.5 * u * 2 : 2.9 * Math.sqrt(Math.max(0, 1 - ((u - 0.5) * 2) ** 2.4)), u * 11.6]; }), // prettier-ignore
        mesh = spun(1, n, profile.flat()),
        { positions: p } = mesh;
      // it hangs in folds, and more so the lower
      for (let i = 0; i < p.length; i += 3) {
        const a = Math.atan2(p[i], p[i + 2]),
          k = 1 + 0.13 * Math.max(0, 1 - p[i + 1] / 8) * Math.cos(a * 9);
        p[i] *= k;
        p[i + 2] *= k * 0.62;
        p[i + 1] += 0.5 * Math.max(0, 1 - p[i + 1] / 3) * Math.cos(a * 9);
      }
      return mergeMeshes([
        dyed(mesh, PALE, { glow: 0.12 }),
        ...[-1, 1].map((s) => dyed(shifted(ball(0.62, 0.95, 0.3, 12), s * 1.15, 8.6, 1.75), DYE.ink)),
        dyed(shifted(ball(0.7, 1, 0.3, 12), 0, 6.3, 1.85), DYE.ink),
      ]);
    },
    rabbit = puppet(actor, 'rabbit', ['glad', 'startled', 'laughing']),
    sheet = actor(sheeted(), MATT),
    arms = actor(mergeMeshes([dyed(limb([[0, 0, 0], [0, 2.4, 0.4], [0.3, 4.6, 0.6]], [1.5, 1.1, 0.75], 10), PALE, { glow: 0.12 })]), MATT, 2), // prettier-ignore
    mouse = puppet(actor, 'mouse', ['laughing', 'startled']),
    heap = actor(mergeMeshes([[0, 0, 3.4, 1.3], [-2.2, -0.2, 2.2, 0.9], [2, -0.2, 2.4, 1], [0.6, 0.8, 1.8, 0.9]].map(([x, y, w, h], i) => dyed(shifted(ball(w, h, 1.4, 14), x, y + 0.7, 0.4 * (i % 2)), mixed(PALE, [0.3, 0.36, 0.55], (i % 2) * 0.3)))), MATT), // prettier-ignore
    candle = actor(mergeMeshes([dyed(spun(1, 12, [0.6, 0, 0.55, 2.6, 0, 2.8]), WHITE), metalled(spun(1, 16, [0, -0.3, 1.5, -0.2, 1.7, 0.3, 0.6, 0.1]), DYE.brass), dyed(shifted(ball(0.62, 1.15, 0.5, 12), 0, 4), [1, 0.62, 0.14], { glow: 1.6 })]), MATT); // prettier-ignore
  return {
    boards: [
      // paper on the wall, and a window with the moon in it
      ...[-10, -6, -2, 2, 6, 10].map((x): Board => ({ line: box(x, 5, 1.8, 18), z: 0.2, dye: [0.1, 0.07, 0.19] })),
      { line: box(6.6, 9, 6.4, 8), z: 0.5, dye: DYE.walnut },
      { line: box(6.6, 9, 5.2, 6.8), z: 0.75, dye: [0.09, 0.13, 0.32] },
      { line: Array.from({ length: 18 }, (_, i): Vec2 => [7.4 + 1.5 * Math.cos((i / 18) * TAU), 10 + 1.5 * Math.sin((i / 18) * TAU)]), z: 0.9, dye: [0.95, 0.9, 0.66] }, // prettier-ignore
      { line: box(6.6, 9, 0.5, 6.8), z: 1, dye: DYE.walnut },
      { line: box(6.6, 8.6, 5.2, 0.5), z: 1, dye: DYE.walnut },
      { line: box(0, -1.2, 24, 3), z: 1.1, dye: [0.12, 0.06, 0.03] },
    ],
    skies: [[0.17, 0.13, 0.3], [0.17, 0.13, 0.3], [0.13, 0.22, 0.4], [0.3, 0.17, 0.3]], // prettier-ignore
    scene(part, q, t, thrown, at) {
      const a = 0.42 * thrown,
        hold = thrown ? 0.12 * Math.sin(t * 19) : 0,
        lit = (x: number, y: number) => {
          at(candle, x - a * 5, y, 2.4, a + 0.06 * Math.sin(t * 9));
        };
      /** It with its arms so far up, and as large as this. */
      const looms = (x: number, y: number, up: number, lean = 0) => {
        at(sheet, x, y, 0, lean);
        for (const s of [-1, 1]) at(arms, x + s * 2.3, y + 6, 1, lean - s * (2.2 - 1.6 * up), 0, 0);
      };
      if (part === 0) {
        const walk = thrown ? 0 : q * 1.6;
        rabbit(at, thrown ? 'startled' : 'glad', -5.4 + walk, 0.5 + 0.5 * Math.abs(Math.sin(q * TAU * 2)), { a: a + hold, look: 0.2 }); // prettier-ignore
        lit(-1.4 + walk, 6);
        looms(7.4, -9 + 2.6 * rise(0.3, 0.8, q), 0, -a * 0.5);
      } else if (part === 1) {
        rabbit(at, thrown ? 'startled' : 'glad', -6, 0.5, { a: a + hold, look: -0.6 });
        lit(-2, 6);
        looms(6.4 - 1.6 * q, -9 + 9.6 * rise(0, 0.7, q), 0.3 * q, -a + hold + 0.04 * Math.sin(t * 6));
      } else if (part === 2) {
        const jump = thrown ? 0 : 1.7 * bump(0, 0.35, q) + 0.7 * Math.abs(Math.sin(q * 22)) * rise(0.3, 0.5, q);
        rabbit(at, 'startled', -7, 0.5 + jump, { a: a + hold + 0.16, look: 0.5 });
        lit(-3, 6 + jump * 1.4);
        looms(4.8 - 0.8 * bump(0, 0.3, q), 0.6 + 0.5 * Math.sin(t * 9), 1, -a + hold + 0.1 * Math.sin(t * 7));
      } else {
        rabbit(at, thrown ? 'startled' : 'laughing', -6, 0.5, { a: a + hold, look: 0.4 });
        lit(-2.4, 5.6);
        at(heap, 5.6, -0.4, 1.4);
        mouse(at, thrown ? 'startled' : 'laughing', 5.6, 1.4 + (thrown ? 0 : 0.8 * Math.abs(Math.sin(q * TAU * 2))), { a: -a + hold, look: -0.35 }); // prettier-ignore
      }
    },
  };
}

export const PUT_ON: Readonly<Record<PlayKind, (actor: Actor) => Play>> = { sausages, dragon, ghost };
