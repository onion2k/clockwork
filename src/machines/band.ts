/**
 * The band. Three cams under the stage lift three rods, and each rod works the
 * arms of whoever stands over it: the spring's has the stick, and the blue one
 * and the yellow play. As a rod drops off its cam that is a beat, so that where
 * all of them are in time the three rods are seen to drop at once.
 *
 * A note goes up from whoever is in time and is of their colour. One that is not
 * comes out broken and falls on the boards, and whoever has the stick looks round.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { LASTS, type Band } from '../acts/band';
import { through } from '../craft';
import { ball, blocked, carved, darker, DYE, dyed, faded, limb, MATT, metalled, mixed, rise, shifted, tipped, VARNISH, type Dye } from '../carve'; // prettier-ignore
import type { Finish } from '../finishes';
import type { BillOf, Level, TrioPlan } from '../level';
import type { Colour, Pool } from '../pool';
import { cut } from '../sheet';
import { TRIO_BOX } from '../trio';
import { plank, spun, trimmed } from './bakery';
import { boardsOf, type Boards, type Make, type Put, type Write } from './boards';
import type { Folk } from './folk';
import { footing, hub, lampsOf, rider } from './shafts';
import { player } from './troupe';

const TAU = Math.PI * 2,
  WIDE = TRIO_BOX.w + 1;

// ---- where things are, by the rig's own measure and from the middle of the box ----

/** Where the three shafts are, by the level's own axles, the spring's first; and so where whoever is over each stands. */
const AT = [0, -15.8, 15.8] as const,
  SHAFT = -16.2;
/** How large a cam is where it lifts nothing, and how far it lifts. */
const LOW = 2.8,
  THROW = 3.6,
  ROLLER = 1.15;
/** The top of the boards, and of what each of the three stands on. */
const BOARDS = -6.6,
  STANDS = [BOARDS + 3.4, BOARDS + 0.9, BOARDS + 0.9] as const;
/** How large they are, how far off the back of the well, and how long their arms. */
const GROWN = 1.42,
  Z = 3,
  ARM = 5.4;
/** The front of the roof they play under, and how far down it comes. */
const ROOF = 17.4;

const HUES: readonly Dye[] = [DYE.red, DYE.blue, DYE.yellow];
/** What is left of one that was out of time. */
const SPOILT: Dye = [0.2, 0.19, 0.2];
/** A note of each of the two that play. */
const NOTES: readonly Colour[] = [mixed(DYE.blue, DYE.ivory, 0.16), mixed(DYE.yellow, DYE.ivory, 0.12)];
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** How far up a rod is, so far through a beat: it drops onto the beat, and is lifted again after it. */
export const raised = (beats: number): number => rise(0.03, 0.34, Math.abs(beats - Math.round(beats)));

/** A cam that lets its rod drop so many times to a turn. */
function cam(drops: number, dye: Dye): Mesh {
  const n = 24 * drops + 24;
  return mergeMeshes([
    dyed(
      carved(
        Array.from({ length: n }, (_, i): Vec2 => {
          const r = LOW + THROW * raised((i / n) * drops),
            a = Math.PI / 2 - (i / n) * TAU;
          return [r * Math.cos(a), r * Math.sin(a)];
        }),
        0,
        1.7,
        { edge: 0.4, swell: 0.2, steps: 2 },
      ),
      dye,
    ),
    shifted(hub(1.4, 0), 0, 0, 1.8),
  ]);
}

/** A note, standing on the middle of its head; and one that has been broken, whose stem is bent and whose head is cracked. */
function note(broken: boolean): Mesh {
  const heads = broken
    ? [-1, 1].map((s) => shifted(tipped(ball(0.72, 0.95, 0.5, 10), 2, 0.5 + s * 0.35), s * 0.72, s * 0.3))
    : [tipped(ball(1.4, 1, 0.55, 16), 2, 0.4)];
  const stem: Vec3[] = broken
    ? [[1.2, 0.3, 0], [1.5, 1.9, 0], [0.7, 2.7, 0], [1.9, 3.7, 0]] // prettier-ignore
    : [[1.2, 0.3, 0], [1.2, 2.4, 0], [1.2, 4.6, 0]]; // prettier-ignore
  const [x, y] = stem.at(-1)!;
  return dyed(
    mergeMeshes([
      ...heads,
      ...stem.slice(1).map((to, i) => limb([stem[i], to], 0.27, 6)),
      limb(broken ? [[x, y, 0], [x + 0.9, y - 1.3, 0], [x + 0.6, y - 2.2, 0]] : [[x, y, 0], [x + 1.5, y - 1.1, 0], [x + 1.3, y - 2.5, 0]], [0.5, 0.42, 0.14], 6), // prettier-ignore
    ]),
    [0.5, 0.5, 0.5],
    { glow: broken ? 0 : 0.5 },
  );
}

/** What one of them plays, or beats time with: it is told how far up their rod is, and gives where each hand goes, the one at our left first. */
type Playing = (up: number, at: (side: 1 | -1, x: number, y: number, z: number) => void) => void;
type Plays = (boards: Boards, x: number, y: number) => Playing;

/** A stick to beat time with, and an open hand. */
const stick: Plays = ({ actor, show }, x, y) => {
  const sticks = actor(
    mergeMeshes([
      dyed(limb([[-0.6, 0, 0], [5.6, 0, 0]], [0.3, 0.17], 8), DYE.ivory), // prettier-ignore
      dyed(shifted(ball(0.62, 0.5, 0.5, 10), -0.7, 0), DYE.red),
    ]),
    VARNISH,
  );
  return (up, at) => {
    for (const s of [-1, 1] as const) at(s, s * lerp(5.6, 7.4, up), lerp(3.2, 9.4, up), 6.4);
    show(sticks, x - lerp(5.6, 7.4, up), y + lerp(3.2, 9.4, up), 7.2, lerp(2.75, 1.45, up));
  };
};

/** A big drum that is worn in front, and is beaten at both its ends. */
const drum: Plays = ({ set, actor, show }, x, y) => {
  const half = 4.1,
    r = 4;
  set(
    VARNISH,
    ...[
      dyed(shifted(spun(0, 32, [r, -half + 0.6, r + 0.25, 0, r, half - 0.6]), x, y + 3.6, 7), DYE.blue),
      ...[-1, 1].flatMap((s) => [
        dyed(
          shifted(spun(0, 32, [0, s * half, r * 0.96, s * half, r * 0.96, s * (half - 0.4)]), x, y + 3.6, 7),
          DYE.ivory,
        ),
        metalled(shifted(spun(0, 32, [r + 0.1, s * half - 0.42, r + 0.5, s * half - 0.3, r + 0.5, s * half + 0.3, r + 0.1, s * half + 0.42]), x, y + 3.6, 7), DYE.brass, 0.8), // prettier-ignore
      ]),
      // the cord that it is laced with, to and fro over the front of it
      ...Array.from({ length: 5 }, (_, i) => {
        const on = (k: number): Vec3 => {
          const a = -0.9 + k * 0.36;
          return [x + (k % 2 ? 1 : -1) * (half - 0.7), y + 3.6 + (r + 0.2) * Math.sin(a), 7 + (r + 0.25) * Math.cos(a)];
        };
        return dyed(limb([on(i), on(i + 1)], 0.2, 5), DYE.ivory);
      }),
    ].map((mesh) => squashed(mesh, 7)),
  );
  const beaters = actor(
    mergeMeshes([
      dyed(limb([[-0.4, 0, 0], [2.6, 0, 0]], 0.26, 8), DYE.pine), // prettier-ignore
      dyed(shifted(ball(1.25, 1.15, 1.1, 14), 3, 0), DYE.cream),
    ]),
    VARNISH,
    2,
  );
  return (up, at) => {
    for (const s of [-1, 1] as const) {
      const hx = s * lerp(7.6, 7.9, up),
        hy = lerp(3.1, 9.2, up),
        a = lerp(3.05, 1.25, up);
      at(s, hx, hy, 6.6);
      show(beaters, x + hx, y + hy, 7, s > 0 ? a : Math.PI - a);
    }
  };
};

/** Two cymbals that are clapped together in front. */
const cymbals: Plays = ({ actor, pose }, x, y) => {
  const discs = actor(
    mergeMeshes([
      // as deep as a dish, with its hollow side along x
      metalled(spun(0, 32, [0, -0.75, 1.1, -0.65, 1.5, -0.2, 4.3, 0.18, 4.4, 0.3, 4.2, 0.36, 1.4, 0.05, 0, -0.35]), DYE.yellow, 0.6), // prettier-ignore
      dyed(shifted(ball(0.6, 0.8, 0.8, 8), -0.9, 0), DYE.walnut),
    ]),
    VARNISH,
    2,
  );
  return (up, at) => {
    for (const s of [-1, 1] as const) {
      const hx = s * lerp(1.1, 6.2, up),
        hy = lerp(5.6, 6.4, up);
      at(s, hx + s * 0.4, hy, 6);
      pose(discs, x + hx, y + hy, 6.55, 0, s > 0 ? Math.PI - lerp(0.05, 0.75, up) : lerp(0.05, 0.75, up), 0);
    }
  };
};

/** A squeeze box, that is drawn out by its two ends and let go together on the beat. */
const concertina: Plays = ({ actor, show, stretch }, x, y) => {
  const folds = 9,
    line = Array.from({ length: 2 * folds + 1 }, (_, i) => [i % 2 ? 2.7 : 3.3, i / folds - 1]).flat(),
    bellows = actor(
      faded(squashed(spun(0, 6, line), 0), 1, -3.3, 3.3, darker(DYE.blue, 0.5), mixed(DYE.blue, DYE.ivory, 0.12)),
      VARNISH,
    ),
    ends = actor(
      mergeMeshes([
        dyed(squashed(spun(0, 6, [0, -0.5, 3.5, -0.5, 3.7, 0, 3.5, 0.5, 0, 0.5]), 0), DYE.ivory),
        ...[-1, 1].map((s) => metalled(squashed(spun(0, 6, [3.5, s * 0.5 - 0.12, 3.9, s * 0.5, 3.5, s * 0.5 + 0.12]), 0), DYE.brass)), // prettier-ignore
      ]),
      VARNISH,
      2,
    );
  return (up, at) => {
    const half = lerp(1.5, 5.8, up),
      high = lerp(3.5, 4.4, up);
    stretch(bellows, x, y + high, 7.2, half, 1, 1);
    for (const s of [-1, 1] as const) {
      show(ends, x + s * (half + 0.4), y + high, 7.2);
      at(s, s * (half + 1.3), high, 6.8);
    }
  };
};

/** A bass as tall as whoever plays it, and the bow that is drawn over it. */
const bass: Plays = ({ set, actor, show }, x, y) => {
  const lean = -0.17,
    [bx, by] = [x + 2.2, y + 3.6],
    side: Vec2[] = [[0.9, -3.7], [2.9, -3.1], [3.8, -1], [3.1, 0.8], [2, 1.9], [2.3, 3.2], [2.8, 4.3], [2, 5.7], [0.7, 6.3]], // prettier-ignore
    line = through([...side, ...side.map(([u, v]): Vec2 => [-u, v]).reverse()], 3),
    string = (u: number) => metalled(limb([[u, -1.9, 2.5], [u, 0.4, 2.9], [u * 0.6, 12.2, 2.2]], 0.09, 4), DYE.steel); // prettier-ignore
  set(
    VARNISH,
    ...[
      dyed(carved(line, 0, 2, { edge: 0.6, swell: 0.4, steps: 2 }), DYE.yellow),
      dyed(limb([[0, 5.4, 1.7], [0, 12.6, 1.6]], [0.62, 0.45], 8), DYE.walnut), // prettier-ignore
      dyed(shifted(ball(0.85, 1.1, 0.8, 14), 0, 13.2, 1.7), DYE.walnut),
      ...[-1, 1].flatMap((s) => [
        dyed(limb([[s * 1.5, 1.9, 2.15], [s * 1.35, 0.7, 2.3], [s * 1.75, -0.6, 2.2]], 0.17, 5), DYE.ink), // prettier-ignore
        dyed(limb([[s * 0.5, 12.6, 1.7], [s * 1.5, 12.9, 1.7]], 0.27, 6), DYE.ivory), // prettier-ignore
      ]),
      dyed(shifted(blocked(1.8, 0.5, 2.1, 0.7, 0.12), 0, 0.4), DYE.pine),
      dyed(shifted(blocked(1.1, 1.6, 2, 0.5, 0.2), 0, -2.3), DYE.ink),
      ...[-0.45, 0, 0.45].map(string),
    ].map((mesh) => shifted(tipped(mesh, 2, lean), bx, by, 5.6)),
  );
  const bows = actor(
    mergeMeshes([
      dyed(limb([[0, 0.55, 0], [4.6, 0.95, 0], [9.4, 0.2, 0]], 0.24, 6), DYE.walnut), // prettier-ignore
      dyed(limb([[0.4, 0, 0], [9.2, 0, 0]], 0.16, 5), DYE.ivory), // prettier-ignore
    ]),
    VARNISH,
  );
  return (up, at) => {
    const u = lerp(-3.4, -7.4, up),
      v = lerp(4.9, 4.1, up);
    show(bows, x + u, y + v, 9.3, 0.08);
    at(-1, u, v + 0.3, 8.6);
    // the other is on its neck
    at(1, 3.9, 11.4, 7);
  };
};

/** Half as deep as it is wide, so that a round thing stands in front of somebody and is still under the plate. */
function squashed(mesh: Mesh, about: number, by = 0.55): Mesh {
  const { positions: p, normals: n } = mesh;
  for (let i = 0; i < p.length; i += 3) {
    p[i + 2] = about + (p[i + 2] - about) * by;
    const z = n[i + 2] / by,
      long = Math.hypot(n[i], n[i + 1], z) || 1;
    n[i] /= long;
    n[i + 1] /= long;
    n[i + 2] = z / long;
  }
  return mesh;
}

/** Who is in each band, the spring's first, and what each has. */
const BANDS: Readonly<Record<BillOf<'band'>, readonly (readonly [Folk, Plays])[]>> = {
  march: [
    ['bear', stick],
    ['rabbit', drum],
    ['mouse', cymbals],
  ],
  serenade: [
    ['badger', stick],
    ['dog', concertina],
    ['cat', bass],
  ],
};

/** A shirt front and a tie, for the one that has the stick; and a cap for each that plays. */
const dressed = (): Mesh =>
  mergeMeshes([
    dyed(shifted(ball(1.1, 2, 0.5, 14), 0, 3.5, 1.65), DYE.ivory),
    ...[-1, 1].map((s) => dyed(shifted(tipped(ball(0.75, 0.42, 0.3, 8), 2, s * 0.35), s * 0.6, 4.75, 2), DYE.ink)),
  ]);
const cap = (dye: Dye): Mesh =>
  mergeMeshes([
    dyed(shifted(spun(1, 20, [1.5, 0, 1.75, 1.35, 1.6, 1.6, 0, 1.6]), 0, 2.35, 0.6), dye),
    metalled(shifted(spun(1, 20, [1.52, 0, 1.68, 0.05, 1.7, 0.4, 1.56, 0.42]), 0, 2.35, 0.6), DYE.brass),
    dyed(shifted(ball(1.3, 0.2, 0.9, 12), 0, 2.4, 2), DYE.ink, { rough: 0.5 }),
  ]);

/** What each bill is played in: the sky from the hills up, the hills, and the two colours of the roof. */
const PARKS: Readonly<Record<BillOf<'band'>, { sky: readonly [Dye, Dye]; hill: Dye; roof: readonly [Dye, Dye] }>> = {
  march: { sky: [[0.95, 0.86, 0.6], [0.14, 0.45, 0.7]], hill: [0.2, 0.4, 0.13], roof: [[0.06, 0.24, 0.16], [0.82, 0.74, 0.55]] }, // prettier-ignore
  serenade: { sky: [[0.2, 0.13, 0.3], [0.012, 0.018, 0.07]], hill: [0.035, 0.075, 0.1], roof: [[0.2, 0.04, 0.14], [0.72, 0.6, 0.44]] }, // prettier-ignore
};
/** A park, seen from under the roof of a bandstand: in the afternoon, or with the moon up. */
function park(bill: BillOf<'band'>): Mesh[] {
  const { sky, hill: green } = PARKS[bill];
  const hill = (x: number, y: number, w: number, h: number, z: number, by: number) =>
    trimmed(faded(shifted(ball(w, h, 0.2, 26), x, y, z), 1, y, y + h, darker(green, by * 0.6), darker(green, by)), 0.2);
  return [
    faded(plank(0, 6, WIDE, 36, 0, 0.1), 1, -2, 18, ...sky),
    hill(-19, -6, 17, 13, 0.4, 0.85),
    hill(15, -7, 22, 11, 0.6, 1),
    hill(-3, -9, 19, 9, 0.8, 0.7),
    ...(bill === 'serenade'
      ? [
          dyed(shifted(ball(2.6, 2.6, 0.2, 24), 8.4, 12.4, 0.4), [1, 0.93, 0.74], { glow: 0.8 }),
          ...Array.from({ length: 16 }, (_, i) => {
            const [u, v] = [(i * 0.618) % 1, (i * 0.755 + 0.2) % 1];
            return dyed(shifted(ball(0.16 + 0.1 * (i % 3), undefined, 0.1, 6), (u - 0.5) * 48, 5 + v * 11, 0.4), DYE.ivory, { glow: 1 }); // prettier-ignore
          }),
        ]
      : []),
  ];
}
/** The boards, the two posts, and the front of the roof, with its edge cut in a scallop under every stripe. */
function stand([one, other]: readonly [Dye, Dye]): Mesh[] {
  const stripes = 13,
    w = WIDE / stripes;
  return [
    ...Array.from({ length: stripes }, (_, i) => {
      const edge: Vec2[] = Array.from({ length: 9 }, (_, j) => {
        const a = Math.PI + (j / 8) * Math.PI;
        return [(w / 2) * Math.cos(a), ROOF + (w / 2) * 0.8 * Math.sin(a)];
      });
      return trimmed(shifted(dyed(cut([...edge, [w / 2, 24.4], [-w / 2, 24.4]], 7.4, 0.9, 0.12), i % 2 ? one : other), (i - 6) * w, 0)); // prettier-ignore
    }),
    ...[-1, 1].map((s) => dyed(shifted(blocked(1.5, 26, 6, 1.6, 0.4), s * 25.4, 6), DYE.ivory)),
    dyed(plank(0, BOARDS - 0.9, WIDE, 1.8, 2, 7.6), [0.36, 0.2, 0.09]),
    ...Array.from({ length: 13 }, (_, i) => dyed(plank((i - 6) * w, BOARDS - 0.9, 0.18, 1.8, 9.6, 0.08), DYE.walnut)),
  ];
}

export function drawBand(level: Level, plan: TrioPlan, put: Put, pool: Make): Write {
  const boards = boardsOf(level, plan, put, pool),
    { set, actor, show, shine } = boards,
    bill = plan.bill as BillOf<'band'>;

  // ---- what stands still ----

  set(MATT, ...park(bill), ...footing(BOARDS - 1.6, WIDE, TRIO_BOX.foot).map((mesh) => shifted(mesh, 0, 0, 1)));
  set(
    VARNISH,
    ...stand(PARKS[bill].roof),
    // a tub under each of them, of the colour of what works them
    ...AT.map((x, i) => {
      const tall = STANDS[i] - BOARDS;
      return squashed(dyed(shifted(spun(1, 28, [5.4, 0, 5.2, tall - 0.3, 4.9, tall, 0, tall]), x, BOARDS, Z + 1), darker(HUES[i], 0.8)), Z + 1); // prettier-ignore
    }),
  );
  const light = lampsOf(boards, 6, (i) => [(i - 2.5) * 8.15, ROOF + 2.2, 8.6], 0.85);

  // ---- what moves ----

  const cams = plan.parts.map(({ beats }, i) => actor(cam(beats, HUES[i]), VARNISH)),
    rods = HUES.map((dye) => actor(rider(6.4, dye), VARNISH)),
    /** Which way round each goes as it goes on. */
    ways = [1, Math.sign(level.dials[0].want.n), Math.sign(level.dials[1].want.n)];
  const players = BANDS[bill].map(([who, plays], i) => ({
    ...player(boards, who, {
      z: Z,
      grown: GROWN,
      long: ARM,
      ...(i ? { on: cap(HUES[i]) } : { over: dressed() }),
    }),
    plays: plays(boards, AT[i], STANDS[i]),
  }));
  const plain: Finish = { ...MATT, albedo: [0.5, 0.5, 0.5] },
    notes: Pool = actor(note(false), plain, 14, true),
    broken: Pool = actor(note(true), plain, 14, true);

  return ({ trio, lamps }) => {
    const { a, b, act, made } = trio!,
      { look, notes: played } = act as Band;
    for (let now = 0; now < 3; now++) {
      const beats = now ? b[now - 1] : a,
        up = raised(beats),
        x = AT[now],
        { stands, hand, plays } = players[now];
      show(cams[now], x, SHAFT, 3, (-ways[now] * beats * TAU) / plan.parts[now].beats);
      show(rods[now], x, SHAFT + LOW + THROW * up + ROLLER, 3);

      const wrong = now ? made[now - 1] < 0 : Math.abs(look) > 0.3,
        turned = now ? (now === 1 ? 0.3 : -0.3) : look * 0.8;
      stands(x, STANDS[now], wrong ? 1 : 0, turned, 0.25 * up);
      plays(up, hand);
    }

    // ---- the notes: which of them is told by its place in all there have been, so that no two go the same way ----

    for (const { of, age, fine, which } of played) {
      if (of < 0) continue;
      const t = age / LASTS,
        side = which % 2 ? 1 : -1,
        // the one toward the edge of the board goes up nearer to whoever played it, or it is seen past the frame
        from = AT[of + 1] + side * (side * AT[of + 1] > 0 ? 2.6 : 5.2),
        size = 1.25 * rise(0, 0.12, t) * (1 - rise(0.8, 1, t));
      if (fine)
        shine(notes, from + 1.2 * Math.sin(t * 5 + which), lerp(7, 20, t), 8.4, size, NOTES[of], 1); // prettier-ignore
      else {
        // it is up in the air for a moment, and then on the boards
        const fall = Math.min(1, t / 0.62),
          y = lerp(7, BOARDS + 1.4, fall * fall) + 3.4 * fall * (1 - fall);
        shine(broken, from + side * 1.4 * fall, y, 8.4, size, SPOILT, 1);
      }
    }
    light(lamps);
  };
}
