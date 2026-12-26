/**
 * A sea serpent that swims across a carved sea at sundown, its back carried on a row of rods.
 *
 * Each of the two shafts has a wheel at its head with pegs hung from its rim, and they take round the pegs of a wheel on
 * the end of a crankshaft: the spring's red one lies along the front, and the last wheel's blue one behind it and a little
 * higher. The cranks take the rods up and down, a red one and a blue one by turns, and each a seventh of a turn after
 * the next, so that one long wave goes down its back. A cradle at the head of each rod holds a hump, and the head and the tail go
 * as the humps beside them do. A pin on the top of each wheel slides one row of waves to and fro.
 *
 * The sea is cut away in front, so that all of this is seen under it.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, SURFACE_VERTEX, type Mesh } from 'artshape-render/mesh/types';
import { HUMPS, LATER, type Serpent } from '../acts/serpent';
import {
  ball,
  blocked,
  carved,
  dabbed,
  darker,
  DYE,
  dyed,
  faded,
  lathed,
  limb,
  MATT,
  metalled,
  mixed,
  POURED,
  rise,
  sheet,
  shifted,
  sized,
  tipped,
  VARNISH,
  type Dye,
} from '../carve';
import { each, lamp, PAINT, WARM } from '../craft';
import { AXLES } from '../level';
import type { Colour } from '../pool';
import { STAGE } from '../stage';
import { floorAt, shaft, type Boards, type Play } from './boards';

const TAU = Math.PI * 2;

// ---- where it all is ----

/** A crankshaft: how high it lies and how far off the back of the well, and at which end of it the shaft is that turns it. */
interface Crank {
  readonly y: number;
  readonly z: number;
  readonly side: 1 | -1;
}
const CRANKS: readonly [Crank, Crank] = [
  { y: -3.15, z: 8.6, side: -1 },
  { y: -1.05, z: 6.2, side: 1 },
];
/** How far out a crank is; and how high the middle of the serpent is where a hump is half way up. */
const THROWN = 1.7,
  MIDDLE = 4.7;
/**
 * How far to the front of one crankshaft and to the back of the other the serpent is: as each is by how long its rods are, so
 * that a rod that leans loses as much of its height on the one as on the other, and the wave is as smooth as if there were one.
 */
const TALL = CRANKS.map(({ y }) => MIDDLE - y),
  APART = CRANKS[0].z - CRANKS[1].z,
  LEANS = TALL.map((t) => (APART * t) / (TALL[0] + TALL[1])),
  DEPTH = CRANKS[0].z - LEANS[0],
  /** How long each half's rods are, from the crank's pin to the middle of the serpent. */
  LONG = TALL.map((t, i) => t + (LEANS[i] ** 2 + THROWN ** 2 / 2) / (2 * t));
/** Where the humps are, from the tail on. */
const FIRST = -12.6,
  NEXT = 2.95,
  humpAt = (i: number) => FIRST + NEXT * i;

/** How high the middle of the serpent is held by a rod of one half, with its crank so many turns round from where it is at its highest. */
const rides = (i: number, turns: number) => {
  const { y, z, side } = CRANKS[i],
    turn = TAU * turns;
  return y + THROWN * Math.cos(turn) + Math.sqrt(LONG[i] ** 2 - (DEPTH - z - side * THROWN * Math.sin(turn)) ** 2);
};
/** The pegs of the wheels: how many, and how far out they meet. */
const PEGS = 10,
  MEET = 1.7,
  /** How far over a crankshaft the wheel is that turns it. */
  OVER = 2.35;
/** How far off the middle of its wheel the pin is that slides the waves. */
const SLIDE = 0.8;

const shaftAt = (i: number) => AXLES.serpent[i][0] * 10;
export const stands = [CRANKS[0].z, CRANKS[1].z] as const;

// ---- ways of making it ----

const IRON: Dye = [0.05, 0.058, 0.06],
  /** Wood that was never painted: the pegs. */
  PEG: Dye = [0.66, 0.42, 0.19];
const HALVES: readonly [Dye, Dye] = [DYE.red, DYE.blue];

/** Painted by which way it faces: so much of `dye` where it is turned to `way`, from none at `from` to all of it at `to`. */
function facing(mesh: Mesh, way: Vec3, from: number, to: number, dye: Dye): Mesh {
  const { normals: n } = mesh,
    s = mesh.surface!,
    long = Math.hypot(...way);
  for (let v = 0; v < n.length / 3; v++) {
    const k = rise(from, to, (n[v * 3] * way[0] + n[v * 3 + 1] * way[1] + n[v * 3 + 2] * way[2]) / long);
    for (let i = 0; i < 3; i++) s[v * SURFACE_VERTEX + i] += (dye[i] * 2 - s[v * SURFACE_VERTEX + i]) * k;
  }
  return mesh;
}
/** A round bar along x. */
const bar = (from: number, to: number, r: number, around = 8): Mesh =>
  shifted(lathed([[r, 0], [r, to - from]], 0, around), from, 0); // prettier-ignore

// ---- what drives it ----

/** A wooden peg, that stands on nought. */
const peg = (tall: number): Mesh =>
  dyed(lathed([[0.23, 0], [0.22, tall - 0.12], [0, tall]], 1, 6), PEG); // prettier-ignore

/** The two shafts, each with its wheel at its head: the pegs of it hang down, and the pin that slides the waves stands up. */
export const rods = (): readonly [Mesh, Mesh] => {
  const one = (i: 0 | 1) => {
    const { y, side } = CRANKS[i],
      head = y + OVER,
      dye = HALVES[i];
    return mergeMeshes([
      shaft(head, dye),
      dyed(
        shifted(
          lathed([[0, 0], [2.08, 0], [2.2, 0.12], [2.2, 0.5], [2.05, 0.62], [0, 0.62]], 1, 24), // prettier-ignore
          0,
          head,
        ),
        dye,
      ),
      each(PEGS, (k) => {
        const a = (k / PEGS) * TAU;
        return shifted(tipped(peg(0.85), 0, Math.PI), MEET * Math.cos(a), head, MEET * Math.sin(a));
      }),
      metalled(shifted(lathed([[0.26, 0], [0.26, 1.3], [0.36, 1.35], [0.3, 1.6], [0, 1.65]], 1, 8), -side * SLIDE, head + 0.6), DYE.steel, 0.8), // prettier-ignore
    ]);
  };
  return [one(0), one(1)];
};

/** Half as wide as a crank is, along its shaft, and how thick each of its two webs is. */
const HALF = 0.78,
  WEB = 0.36;
/** One web of a crank, standing up from its shaft to its pin. */
const web = (): Mesh => {
  const [w, h] = [0.5, THROWN / 2 + 0.52];
  return carved(
    [[w, 0.35 - h], [w, h - 0.35], [w - 0.3, h], [0.3 - w, h], [-w, h - 0.35], [-w, 0.35 - h], [0.3 - w, -h], [w - 0.3, -h]], // prettier-ignore
    -WEB / 2,
    WEB,
    { edge: 0.08, swell: 0, steps: 1 },
  );
};
/** A crankshaft, about its own middle and along x, with the pegged wheel that turns it. */
function crankshaft(i: 0 | 1): Mesh {
  const { side } = CRANKS[i],
    dye = HALVES[i],
    dark = darker(dye, 0.55),
    wheel = shaftAt(i) - side * MEET,
    ends = i ? ([humpAt(1) - 1.7, wheel + 0.75] as const) : ([wheel - 0.75, humpAt(8) + 1.7] as const),
    mine = Array.from({ length: HUMPS }, (_, h) => h).filter((h) => h % 2 === i);
  const parts: Mesh[] = [];
  let from = ends[0];
  for (const h of mine) {
    const x = humpAt(h),
      // the two shafts are turned opposite ways about, and the wave has to go the same way down the back by both
      turn = side * TAU * LATER * h;
    parts.push(dyed(bar(from, x - HALF + WEB / 2, 0.34), dye));
    from = x + HALF - WEB / 2;
    for (const w of [-1, 1])
      parts.push(
        shifted(
          tipped(shifted(tipped(dyed(web(), dark), 1, Math.PI / 2), 0, THROWN / 2), 0, turn),
          x + w * (HALF - WEB / 2),
          0,
        ),
      );
    parts.push(
      metalled(
        shifted(bar(x - HALF, x + HALF, 0.3), 0, THROWN * Math.cos(turn), THROWN * Math.sin(turn)),
        DYE.steel,
        0.8,
      ),
    );
  }
  parts.push(dyed(bar(from, ends[1], 0.34), dye));
  // its wheel, whose pegs come between those of the one over it
  parts.push(
    dyed(
      shifted(lathed([[0, 0], [1.25, 0], [1.4, 0.12], [1.4, 0.88], [1.25, 1], [0, 1]], 0, 18), wheel - 0.5, 0), // prettier-ignore
      dye,
    ),
    each(PEGS, (k) => shifted(tipped(shifted(peg(0.95), 0, 1.25), 0, ((k + 0.5) / PEGS) * TAU), wheel, 0)),
  );
  return mergeMeshes(parts);
}

/** A rod: an eye round the pin of its crank, and a shank up into the cradle. */
function rod(i: 0 | 1): Mesh {
  const dye = HALVES[i];
  return mergeMeshes([
    dyed(shifted(lathed([[0.3, 0], [0.62, 0.06], [0.62, 0.54], [0.3, 0.6]], 0, 12), -0.3, 0), dye), // prettier-ignore
    dyed(
      lathed(
        [
          [0.38, 0.4],
          [0.3, 1.1],
          [0.3, LONG[i] - 0.6],
        ],
        1,
        8,
      ),
      dye,
    ),
  ]);
}
/** What holds the serpent at the head of a rod, where it is one across from its middle: a band under it, with a pin at the end of it. */
function cradle(i: 0 | 1): Mesh {
  const dye = HALVES[i],
    [from, to] = [-0.35, 1.25];
  // from behind it, under it, and up its near side
  const at = (u: number, x: number, r: number): Vec3 => {
    const a = from + (to - from) * u;
    return [x, -r * Math.cos(a), r * Math.sin(a)];
  };
  const HOLD = 0.19;
  return mergeMeshes([
    sheet(2, 9, (u, v) => at(v, (u * 2 - 1) * HOLD, 1.2 - 0.05 * (u * 2 - 1) ** 2), () => dye), // prettier-ignore
    // its hind edge, which is towards the lamp, and the other
    sheet(1, 9, (u, v) => at(v, -HOLD, 1.02 + 0.13 * u), () => mixed(dye, DYE.ivory, 0.18)), // prettier-ignore
    sheet(1, 9, (u, v) => at(v, HOLD, 1.15 - 0.13 * u), () => darker(dye, 0.5)), // prettier-ignore
    shifted(dabbed(dyed(lathed([[HOLD + 0.07, -0.1], [HOLD + 0.07, 0.15], [0.13, 0.22], [0, 0.22]], 2, 10), dye), [0, 0, 0.24], 0.32, [0.8, 0.5, 0.14]), ...at(1, 0, 1.1)), // prettier-ignore
    dyed(
      lathed(
        [
          [0.18, -1.7],
          [0.31, -1.5],
          [0.35, -1.3],
          [0.28, -1.1],
        ],
        1,
        8,
      ),
      dye,
    ),
  ]);
}

// ---- the serpent ----

const BACK: Dye = [0.012, 0.085, 0.045],
  FLANK: Dye = [0.06, 0.25, 0.05],
  GILT: Dye = [0.66, 0.43, 0.06],
  BELLY: Dye = [0.96, 0.62, 0.17],
  INSIDE: Dye = [0.04, 0.012, 0.014],
  FIN: Dye = [0.86, 0.38, 0.05],
  FINGER: Dye = [0.95, 0.66, 0.2];
/** What its skin is at an angle from the top of its back, round to the middle of its belly at a half turn. */
const skin = (a: number): Dye => {
  const t = Math.abs(a) / Math.PI;
  return t < 0.44
    ? mixed(BACK, FLANK, rise(0.06, 0.44, t))
    : t < 0.64
      ? mixed(FLANK, GILT, rise(0.44, 0.64, t))
      : mixed(GILT, BELLY, rise(0.64, 0.7, t));
};
/** Paint with a wax over it and no varnish, which on so many small round things is so many small white lights. */
const WAXED = 0.62;

/**
 * One ring of its skin, a little cask whose hind edge goes over the ring behind it. It is one across from its middle, and is cut in
 * scales: `half` puts them half of one further round, so that those of two rings that meet are laid as slates are. Only so much of
 * it is made as is ever seen; and what is under the edge of the next is dark, and is seen only where its back is broken.
 */
function ring(half: boolean): Mesh {
  const SCALES = 6,
    [top, under] = [-0.35, Math.PI + 0.12],
    across = 18;
  // how far along it is, how far out, how much further back it goes at the middle of a scale, and how it is painted
  const steps: readonly (readonly [number, number, number])[] = [
    [-0.42, 1.06, 0.24],
    [-0.2, 1.04, 0.14],
    [0.14, 0.93, 0],
    [0.2, 0.2, 0],
  ];
  const lobe = (a: number) => {
    // its belly is in plates, and is not cut
    const s = (a / Math.PI) * SCALES + (half ? 0.5 : 0);
    return Math.sqrt(Math.abs(Math.sin(Math.PI * s))) * rise(0.78, 0.66, a / Math.PI);
  };
  return sheet(
    across,
    steps.length - 1,
    (u, v) => {
      const a = top + (under - top) * u,
        k = Math.min(steps.length - 2, Math.floor(v * (steps.length - 1))),
        t = v * (steps.length - 1) - k,
        [x, r, back] = steps[k].map((s, j) => s + (steps[k + 1][j] - s) * t);
      return [x - back * lobe(a), r * Math.cos(a), r * Math.sin(a)];
    },
    (u, v) => {
      const a = top + (under - top) * u,
        k = Math.round(v * (steps.length - 1)),
        dye = skin(a);
      return k === 0
        ? mixed(dye, a / Math.PI > 0.66 ? [0.98, 0.76, 0.34] : [0.5, 0.56, 0.1], 0.5)
        : k === 1
          ? dye
          : k === 2
            ? darker(dye, 0.2)
            : INSIDE;
    },
    { rough: WAXED },
  );
}
/** What stands up along its back. */
const thorn = (): Mesh =>
  faded(
    dyed(
      carved(
        [[0.36, 0.86], [0.2, 1.22], [-0.16, 1.56], [-0.72, 1.86], [-0.56, 1.42], [-0.6, 0.9]], // prettier-ignore
        -0.1,
        0.2,
        { edge: 0.07, swell: 0, steps: 1 },
      ),
      FIN,
      { rough: WAXED },
    ),
    1,
    0.95,
    1.75,
    darker(FIN, 0.4),
    FINGER,
  );

/** The line its neck and its tail lie along is through so many places: so many of its tail, from the tip on, its humps, and so many of its neck. */
const TAIL = 3,
  NECK = 4,
  PLACES = TAIL + HUMPS + NECK,
  LAST = TAIL + HUMPS - 1;
/**
 * Where each of those is that is not a hump: how far across from the last hump beside it, how high over the middle of them, which
 * place of the wave it goes by, counted in humps as they are, and how much of that it has.
 */
interface Place {
  readonly x: number;
  readonly y: number;
  readonly hump: number;
  readonly much: number;
}
const TAILS: readonly Place[] = [
    { x: -4.9, y: 3.5, hump: -2.2, much: 0.3 },
    { x: -4.5, y: 0.9, hump: -1.6, much: 0.4 },
    { x: -2.4, y: -0.6, hump: -0.85, much: 0.75 },
  ],
  NECKS: readonly Place[] = [
    { x: 2.7, y: 1.25, hump: 8.9, much: 0.75 },
    { x: 3.7, y: 3.4, hump: 9.2, much: 0.55 },
    { x: 3.3, y: 5.1, hump: 9.3, much: 0.45 },
    { x: 3.1, y: 6.2, hump: 9.3, much: 0.45 },
  ];
/** How far over the middle of them the spring's wave is at a hump, or at so much of the way to the next, where it has gone so many turns. */
const wave = (red: number, hump: number) => rides(0, red + hump * LATER) - MIDDLE;
/** How thick it is at each of them, from its middle. */
const THICK: readonly number[] = [0.42, 0.85, 1.2, 1.5, 1.66, 1.78, 1.87, 1.94, 1.99, 2.02, 2.03, 2.0, 1.92, 1.72, 1.5, 1.4]; // prettier-ignore
const thickAt = (t: number) => {
  const i = Math.min(PLACES - 2, Math.floor(t));
  return THICK[i] + (THICK[i + 1] - THICK[i]) * (t - i);
};
/** How far down a piece of its back hangs that is loose. */
const HANGS = 0.5;
/** How far one ring is from the next on its tail and its neck, where it is one across from its middle. */
const PITCH = 0.52;

/** Its head looks to the right, and a little to the front, and is made about where its neck comes into it. */
const YAW = -0.42,
  HINGE: Vec3 = [0.95, -0.5, 0],
  EYE: Vec3 = [1.8, 1.12, 1.02],
  /** The lamp that hangs before it. */
  LURE: Vec3 = [5.35, 1.6, 0.3];
/** How far its head goes back and forward, and which way its jaw hangs. */
const NODS = 0.17,
  JAW = -0.2;
const both = (make: (side: 1 | -1) => Mesh) => mergeMeshes([make(1), make(-1)]);
const hide = (mesh: Mesh): Mesh =>
  facing(
    facing(facing(dyed(mesh, FLANK, { rough: WAXED }), [0, 1, 0], 0.05, 0.85, BACK), [0, -1, 0], 0, 0.45, GILT),
    [0, -1, 0],
    0.4,
    0.75,
    BELLY,
  );
const MAW: Dye = [0.17, 0.03, 0.045];
/** A tooth, that points down. */
const tooth = (r: number, long: number): Mesh =>
  dyed(lathed([[0, -long], [r * 0.6, -long * 0.6], [r, 0]], 1, 6), DYE.ivory); // prettier-ignore

/** Its head. There is nothing on the far side of it but what comes up over it. */
function head(): Mesh {
  return mergeMeshes([
    hide(
      limb(
        [
          [-0.7, -0.5, 0],
          [0.6, 0.35, 0],
          [2, 0.62, 0],
          [3.4, 0.25, 0],
          [4.6, 0.2, 0],
        ],
        [1.3, 1.62, 1.4, 1, 0.86],
        15,
      ),
    ),
    // the roof of its mouth
    shifted(dyed(ball(2.3, 0.5, 0.9, 10), MAW), 2.7, -0.42, 0),
    // its nostrils, and what is over its eyes
    both((s) => shifted(hide(ball(0.5, 0.42, 0.42, 8)), 4.75, 0.82, s * 0.45)),
    shifted(dyed(ball(0.2, 0.17, 0.12, 6), DYE.ink), 4.95, 0.9, 0.76),
    dyed(
      limb(
        [
          [0.7, 1.75, 1.05],
          [1.75, 2.3, 1.15],
          [2.95, 1.66, 1.1],
        ],
        [0.2, 0.38, 0.14],
        6,
      ),
      FIN,
      { rough: WAXED },
    ),
    // what its lamp hangs from, over its nose
    metalled(
      limb(
        [
          [2.4, 1.7, 0.2],
          [3.5, 2.4, 0.25],
          [4.7, 2.3, 0.3],
          [LURE[0], LURE[1] + 0.3, LURE[2]],
        ],
        [0.17, 0.11, 0.09, 0.12],
        5,
      ),
      DYE.brass,
      0.9,
    ),
    // the eye that is seen
    shifted(hide(ball(1.02, 1, 0.5, 12)), EYE[0] - 0.05, EYE[1], EYE[2]),
    shifted(dyed(ball(0.78, 0.78, 0.78, 12), DYE.ivory), ...EYE),
    shifted(
      dyed(ball(0.5, 0.53, 0.34, 12), [0.8, 0.4, 0.03], { glow: 0.25 }),
      EYE[0] + 0.13,
      EYE[1] - 0.02,
      EYE[2] + 0.5,
    ),
    shifted(dyed(ball(0.23, 0.4, 0.2, 8), DYE.ink), EYE[0] + 0.2, EYE[1] - 0.02, EYE[2] + 0.68),
    shifted(dyed(ball(0.1, 0.1, 0.08, 6), DYE.ivory, { glow: 0.6 }), EYE[0] + 0.02, EYE[1] + 0.24, EYE[2] + 0.83),
    // its upper teeth
    ...[1.7, 2.45, 3.15, 3.8, 4.4].map((x, i) =>
      shifted(tooth(0.2, i === 4 ? 0.85 : 0.6), x, -0.42 + 0.02 * i, 0.98 - 0.09 * i),
    ),
    shifted(tooth(0.2, 0.85), 4.7, -0.34, -0.45),
    both(frill),
  ]);
}
/** The frill each side of its head, of so many rays with the skin drawn in between them. */
function frill(side: 1 | -1): Mesh {
  const RAYS = 6,
    FINE = 4;
  const ray = (u: number) => Math.abs(Math.cos(u * (RAYS - 1) * Math.PI));
  // it is seen from in front, whichever side of the head it is on
  return sheet(
    (RAYS - 1) * FINE,
    4,
    (u, v) => {
      const a = 3.75 - 1.95 * u,
        long = (1.75 + 1.05 * Math.sin(Math.PI * (0.12 + 0.76 * u))) * (0.78 + 0.22 * ray(u) ** 2),
        r = 0.7 + long * v;
      return [0.25 + r * Math.cos(a), 0.7 + r * Math.sin(a), side * (0.95 + 0.7 * v) + 0.16 * ray(u) * (0.4 + v)];
    },
    (u, v) => mixed(mixed([0.1, 0.17, 0.03], darker(FIN, 0.62), rise(0.1, 0.6, v)), FINGER, ray(u) ** 4 * rise(0, 0.3, v)), // prettier-ignore
    { rough: WAXED },
  );
}
/** The lid of its eye, about the middle of that: it is up behind it, and comes down over it as it is turned about x. */
const lid = (): Mesh =>
  sheet(
    8,
    5,
    (u, v) => {
      const a = Math.PI * u,
        b = 0.3 - 2.5 * v;
      return [-0.99 * Math.cos(a), 0.99 * Math.sin(a) * Math.cos(b), 0.99 * Math.sin(a) * Math.sin(b)];
    },
    (_, v) => (v ? FLANK : darker(FIN, 0.6)),
    { rough: WAXED },
  );
/** Its lower jaw, about its hinge: it hangs from a pin by its own weight. */
function jaw(): Mesh {
  return mergeMeshes([
    hide(
      limb(
        [
          [-0.2, -0.1, 0],
          [1.2, -0.55, 0],
          [2.6, -0.5, 0],
          [3.55, -0.25, 0],
        ],
        [0.8, 0.78, 0.66, 0.5],
        12,
      ),
    ),
    shifted(dyed(ball(1.75, 0.3, 0.62, 10), MAW), 1.95, -0.02, 0),
    shifted(dyed(ball(1.35, 0.22, 0.34, 8), [0.5, 0.17, 0.14]), 2.2, 0.2, 0),
    ...[1.3, 2, 2.7, 3.35].map((x, i) => shifted(sized(tooth(0.17, 0.5), 1, -1, 1), x, 0.06 * i, 0.68 - 0.09 * i)),
    // the pin it hangs from, and its whiskers
    shifted(metalled(lathed([[0.3, 0], [0.3, 0.1], [0.2, 0.18], [0, 0.18]], 2, 10), DYE.brass, 0.8), 0.1, -0.1, 1.12), // prettier-ignore
    both((s) =>
      dyed(
        limb(
          [
            [3.2, -0.6, s * 0.3],
            [3.25, -1.35, s * 0.45],
            [2.75, -1.95, s * 0.5],
            [2.95, -2.6, s * 0.45],
          ],
          [0.2, 0.17, 0.12, 0.04],
          4,
        ),
        FIN,
        { rough: WAXED },
      ),
    ),
  ]);
}
/** What it swims with, at the tip of its tail: two blades with rays to them, about where they come out of it and away along x. */
function fluke(): Mesh {
  const RAYS = 4;
  const ray = (u: number) => Math.abs(Math.cos(u * RAYS * Math.PI));
  const blade = (way: 1 | -1) =>
    sheet(
      RAYS * 4,
      4,
      (w, v) => {
        // round from the edge between the two to the one in front
        const u = way > 0 ? w : 1 - w,
          a = Math.PI - way * (0.1 + 1.12 * u),
          long = (1.5 + 2.1 * u ** 0.8 * (1 - 0.22 * rise(0.75, 1, u))) * (0.84 + 0.16 * ray(u) ** 2),
          r = 0.15 + long * v;
        // each blade is drawn back at its tip
        return [r * Math.cos(a) - 0.25 * u * v * v, r * Math.sin(a), 0.42 + 0.2 * ray(u) * v - 0.5 * v * v];
      },
      (w, v) => {
        const u = way > 0 ? w : 1 - w;
        return mixed(mixed([0.1, 0.19, 0.03], darker(FIN, 0.7), rise(0.05, 0.6, v)), FINGER, ray(u) ** 4 * rise(0, 0.4, v)); // prettier-ignore
      },
      { rough: WAXED },
    );
  return mergeMeshes([blade(1), blade(-1), shifted(dyed(ball(0.6, 0.48, 0.55, 10), GILT, { rough: WAXED }), 0.1, 0)]);
}

// ---- the sea ----

const DEEP: Dye = [0.012, 0.05, 0.056],
  TEAL: Dye = [0.04, 0.17, 0.175],
  PALE: Dye = [0.2, 0.36, 0.32],
  CREST: Dye = [0.78, 0.7, 0.52];
/** A row of waves carved out of one board, that lean as they go. */
interface Waves {
  readonly from: number;
  readonly to: number;
  /** How high the foot of the board is, and the middle of its crests; how far up and down those go; and how far off the back it stands. */
  readonly foot: number;
  readonly high: number;
  readonly swell: number;
  readonly z: number;
  /** How thick it is, how far it is from crest to crest, and where the first is. */
  readonly thick: number;
  readonly each: number;
  readonly first: number;
  /** How bright it is, and how white its crests are. */
  readonly lit: number;
  readonly foamed?: number;
  /** How many steps it is made in from crest to crest, and up. */
  readonly fine?: number;
  readonly rows?: number;
}
function waves({
  from,
  to,
  foot,
  high,
  swell,
  z,
  thick,
  each: long,
  first,
  lit,
  foamed = 1,
  fine = 11,
  rows = 8,
}: Waves): Mesh {
  const at = (u: number, v: number): Vec3 => {
    const x = from + (to - from) * u,
      p = ((x - first) / long) * TAU,
      c = Math.cos(p),
      // drawn up to a sharp crest that hangs over the way the wave goes
      crest = Math.max(0, c) ** 3;
    return [
      x + swell * (1.05 * crest * v - 0.9 * Math.sin(p)) * v * v,
      foot + (high - foot + swell * c) * v - 0.12 * swell * crest * v ** 6,
      // hollow under the crest and round over it, and cut in long grooves that go as it does
      z + thick * (0.25 + 0.75 * Math.sqrt(1 - Math.max(0, (v - 0.72) / 0.28) ** 2) - 0.34 * Math.sin(Math.PI * Math.min(1, v / 0.75)) ** 2 - 0.12 * groove(v)), // prettier-ignore
    ];
  };
  return sheet(
    Math.round(((to - from) / long) * fine),
    rows,
    at,
    (u, v) => {
      const p = ((from + (to - from) * u - first) / long) * TAU,
        body = mixed(mixed(DEEP, TEAL, rise(0, 0.6, v)), PALE, 0.7 * (1 - groove(v)) * rise(0.2, 0.8, v)),
        foam = foamed * rise(0.8, 0.92, v + 0.05 * Math.cos(p));
      return darker(mixed(body, CREST, foam), lit);
    },
    { rough: 0.6 },
  );
}
/** The grooves that are cut along a wave: how deep one is, so far up it. */
const groove = (v: number) => 0.5 + 0.5 * Math.cos(v * TAU * 3);

// ---- what is behind it ----

/** How high the far sea is where it meets the sky; and where the sun is, low over it, and the colour of its light. */
const LEVEL = 6.6,
  SUN: Vec2 = [-4.6, 12.4],
  SUNLIT: Colour = [1, 0.36, 0.05];
/** The sky: rays of two colours carved out from the sun, each with a ridge down it, and duller the further out. */
function sky(): Mesh {
  const RAYS = 34,
    REACH = 34;
  const one: Dye = [0.235, 0.105, 0.03],
    other: Dye = [0.115, 0.04, 0.022];
  const dusk = sheet(
    1,
    1,
    (u, v) => [(u * 2 - 1) * 22, 3 + 18 * v, 0.08],
    () => darker(other, 0.7),
  );
  const rays = each(RAYS, (i) =>
    sheet(
      2,
      6,
      (u, v) => {
        const a = ((i + 1 - u) / RAYS) * Math.PI * 1.44 - 0.22 * Math.PI,
          r = 2.4 + REACH * v * v;
        return [
          Math.max(-22, Math.min(22, SUN[0] + r * Math.cos(a))),
          Math.max(3, Math.min(21, SUN[1] + r * Math.sin(a))),
          0.15 + 0.35 * (1 - Math.abs(2 * u - 1)) * Math.min(1, v * 3),
        ];
      },
      (u, v) => darker(i % 2 ? one : other, (1.15 - 0.85 * rise(0, 0.75, v)) * (0.8 + 0.3 * u)),
    ),
  );
  return mergeMeshes([dusk, rays]);
}
/** The hoop that is round the sun, which itself gives light. */
const hoop = (): Mesh =>
  shifted(dyed(lathed([[2.75, 0.2], [2.85, 0.6], [3.2, 0.6], [3.35, 0.2]], 2, 26), [0.3, 0.125, 0.03]), ...SUN); // prettier-ignore

/** A ship that comes home, a long way off and against the light: her stern is to the left, where her lanterns are. */
const SHIP: Vec3 = [5.9, 7.7, 1.2];
function ship(): Mesh {
  const wood: Dye = [0.05, 0.022, 0.012],
    cloth: Dye = [0.34, 0.19, 0.08];
  /** A sail, filled from behind: its middle, how wide it is at its head and its foot, and how tall. */
  const sail = (x: number, y: number, w: number, foot: number, tall: number) =>
    sheet(
      4,
      3,
      (u, v) => {
        const half = (foot + (w - foot) * v) / 2,
          full = Math.sin(Math.PI * v) * 0.35;
        return [x + (u * 2 - 1) * half + full, y + tall * (v - 0.5) + 0.12 * (1 - v) * (2 * u - 1) ** 2, 0.25 + full * Math.sin(Math.PI * Math.min(1, Math.max(0, u)))]; // prettier-ignore
      },
      (u, v) => darker(cloth, 0.5 + 0.4 * v + 0.35 * (1 - u)),
    );
  const mast = (x: number, high: number) => dyed(shifted(lathed([[0.12, 0], [0.05, high]], 1, 5), x, 0.6), wood); // prettier-ignore
  return shifted(
    mergeMeshes([
      faded(
        dyed(
          carved([[-3.1, 2.2], [-3, 0.9], [-2.3, -0.6], [2, -0.6], [2.9, 0.9], [3.9, 1.6], [2.3, 1.1], [1.2, 0.75], [-1.1, 0.75], [-1.5, 1.5]], 0, 0.45, { edge: 0.2, swell: 0.25, steps: 1 }), // prettier-ignore
          wood,
        ),
        1,
        0,
        1.8,
        darker(wood, 0.6),
        [0.15, 0.065, 0.025],
      ),
      mast(-1.9, 4.2),
      mast(0.1, 6.1),
      mast(1.9, 4.8),
      sail(-1.9, 2.9, 1.3, 1.7, 1.7),
      sail(0.1, 2.6, 1.9, 2.3, 1.8),
      sail(0.1, 4.5, 1.2, 1.7, 1.5),
      sail(0.1, 5.9, 0.7, 1.05, 0.9),
      sail(1.95, 2.6, 1.5, 1.9, 1.5),
      sail(1.95, 4.15, 0.9, 1.3, 1.2),
    ]),
    ...SHIP,
  );
}

/** The bed of the sea, over the boards: dark, so that the works are seen before it. */
function bed(): Mesh {
  const w = STAGE.w / 2 - 0.6;
  return sheet(
    16,
    6,
    (u, v) => {
      const z = 9.65 - 9 * v;
      return [(u * 2 - 1) * w, floorAt(z) + 0.12 + 0.1 * Math.sin(u * 37 + v * 9), z];
    },
    (u, v) => darker([0.09, 0.075, 0.042], (1 - 0.8 * v) * (0.75 + 0.35 * Math.sin(u * 23 + v * 14))),
  );
}

/** What lies about on it: two starfish. */
const strewn = (): Mesh =>
  mergeMeshes(
    [
      [-7.6, 0.95, 0.4],
      [4.4, 0.7, 1.1],
    ].map(([x, r, turn]) => {
      const z = 9.2,
        arms = Array.from({ length: 10 }, (_, i): Vec2 => {
          const a = turn + (i / 10) * TAU,
            far = i % 2 ? r * 0.42 : r;
          return [far * Math.cos(a), far * Math.sin(a)];
        });
      // laid back as the bed goes up
      return shifted(
        tipped(dyed(carved(arms, 0, 0.2, { edge: 0.12, swell: 0.18, steps: 1 }), [0.5, 0.2, 0.06]), 0, -0.86),
        x,
        floorAt(z) + 0.2,
        z,
      );
    }),
  );

/** What carries a crankshaft: an iron leg from the bed of the sea, with a brass bearing at its head. */
function bearing(x: number, i: 0 | 1): Mesh[] {
  const { y, z } = CRANKS[i],
    foot = floorAt(z);
  return [
    shifted(dyed(lathed([[0.95, 0], [0.9, 0.25], [0.5, 0.45], [0.34, 0.9], [0.32, y - foot]], 1, 9), IRON), x, foot, z), // prettier-ignore
    shifted(metalled(lathed([[0.35, -0.32], [0.68, -0.26], [0.68, 0.26], [0.35, 0.32]], 0, 12), DYE.brass, 0.9), x, y, z), // prettier-ignore
  ];
}

/** What a shaft comes up out of, over the plate that is round its foot. */
const rock = (x: number, z: number): Mesh => {
  const stone: Dye = [0.075, 0.08, 0.07];
  return mergeMeshes([
    shifted(faded(dyed(ball(1.75, 1.35, 1.35, 9), stone), 1, -1, 1.3, darker(stone, 0.4), [0.17, 0.17, 0.12]), x, floorAt(z) + 0.35, z + 0.2), // prettier-ignore
    shifted(dyed(ball(0.9, 0.7, 0.8, 7), stone), x + 1.75, floorAt(z + 0.3) + 0.3, z + 0.3),
  ]);
};

/** How high the rail is that the near waves slide on, and what holds it up at each end. */
const RAIL = -1.25;
function rail(): Mesh {
  const wood = darker(DYE.walnut, 0.9),
    half = 14.7,
    foot = floorAt(9.7) - 0.1,
    tall = RAIL - foot;
  const post = lathed([[0.55, 0], [0.55, 0.5], [0.3, 0.75], [0.42, tall * 0.45], [0.26, tall - 0.9], [0.48, tall - 0.6], [0.3, tall]], 1, 10); // prettier-ignore
  const board = carved([[half, -0.22], [half, 0.22], [-half, 0.22], [-half, -0.22]], 10, 0.7, { edge: 0.1, swell: 0, steps: 1 }); // prettier-ignore
  return dyed(
    mergeMeshes([
      shifted(board, 0, RAIL),
      shifted(post, -14.1, foot, 10.1),
      // the same again at the other end
      shifted(mergeMeshes([post]), 14.1 * 2, 0),
    ]),
    wood,
  );
}
/** The fork at the end of a row of waves, that the pin on a wheel goes to and fro in: about the pin at the middle of its way, and as far to the front as the waves are. */
const fork = (dye: Dye, to: number, near: number, far: number): Mesh =>
  mergeMeshes([
    ...[-0.52, 0.52].map((x) => shifted(dyed(blocked(0.34, 0.42, near, far - near, 0.08), dye), x, 0)),
    shifted(dyed(blocked(Math.abs(to) + 0.7, 0.42, to < 0 ? near - 0.4 : far - 0.4, 0.4, 0.08), dye), to / 2, 0),
  ]);

// ---- how it goes ----

export function play(boards: Boards): Play {
  const { set, actor, show, pose, shine } = boards;
  set(MATT, sky(), hoop(), ship(), bed(), strewn(), waves({ from: -21, to: 21, foot: 0, high: LEVEL, swell: 0.32, z: 1, thick: 0.6, each: 3.1, first: 0.4, lit: 0.42, foamed: 0.6, fine: 8, rows: 6 })); // prettier-ignore
  set(
    POURED,
    ...stands.map((z, i) => rock(shaftAt(i), z)),
    ...bearing(-14.1, 0),
    ...bearing(12.4, 0),
    ...bearing(13.6, 1),
    ...bearing(-10.9, 1),
  );

  const shafts = [actor(crankshaft(0), VARNISH), actor(crankshaft(1), VARNISH)] as const,
    shanks = [actor(rod(0), VARNISH, 5), actor(rod(1), VARNISH, 4)] as const,
    cradles = [actor(cradle(0), VARNISH, 5), actor(cradle(1), VARNISH, 4)] as const;
  set(VARNISH, rail());
  const near = actor(
      mergeMeshes([
        waves({ from: -13.7, to: 14.3, foot: -1, high: 1.45, swell: 0.9, z: 9.95, thick: 0.95, each: 5.6, first: 1.2, lit: 1 }), // prettier-ignore
        shifted(fork(darker(DYE.red, 0.7), 3.6, 7.6, 10.3), shaftAt(0), 0.1),
      ]),
      MATT,
    ),
    far = actor(
      mergeMeshes([
        waves({ from: -23, to: 23, foot: -2, high: 3.4, swell: 0.95, z: 2.7, thick: 1.2, each: 6.6, first: -1.5, lit: 0.55, foamed: 0.8 }), // prettier-ignore
        shifted(fork(darker(DYE.blue, 0.7), -1, 3.4, 7.3), shaftAt(1), 2.2),
      ]),
      MATT,
    );

  // the places its tail and its neck lie through, across and up, and what was last asked of that line
  const px = Float64Array.from({ length: PLACES }, (_, i) => humpAt(i - TAIL)),
    py = new Float64Array(PLACES).fill(MIDDLE),
    line = { x: 0, y: 0, angle: 0 };
  /**
   * Its tail and its neck go as the humps beside them do, which are both the spring's: so many turns of it. The wave comes down
   * from its head and goes on out through its tail, and is so much the less at either end.
   */
  const follow = (red: number) => {
    const first = px[TAIL],
      last = px[LAST];
    py[TAIL] = MIDDLE + wave(red, 0);
    py[TAIL + 1] = MIDDLE + wave(red, 1);
    py[LAST - 1] = MIDDLE + wave(red, HUMPS - 2);
    py[LAST] = MIDDLE + wave(red, HUMPS - 1);
    for (let i = 0; i < TAIL; i++) {
      const at = TAILS[i];
      px[i] = first + at.x;
      py[i] = MIDDLE + at.y + at.much * wave(red, at.hump);
    }
    // its neck leans back as its chest comes up
    const leans = py[LAST] - py[LAST - 1];
    for (let i = 0; i < NECK; i++) {
      const at = NECKS[i];
      px[LAST + 1 + i] = last + at.x - 0.1 * i * leans;
      py[LAST + 1 + i] = MIDDLE + at.y + at.much * wave(red, at.hump);
    }
  };
  /** Where that line is, so far along it, and which way it goes there. */
  const along = (t: number) => {
    const i = Math.min(PLACES - 2, Math.max(0, Math.floor(t))),
      u = t - i,
      a = Math.max(0, i - 1),
      d = Math.min(PLACES - 1, i + 2),
      // as much of each of the four
      ka = ((-u + 2) * u - 1) * u * 0.5,
      kb = ((3 * u - 5) * u * u + 2) * 0.5,
      kc = ((-3 * u + 4) * u + 1) * u * 0.5,
      kd = (u - 1) * u * u * 0.5,
      da = (-3 * u * u + 4 * u - 1) * 0.5,
      db = (9 * u * u - 10 * u) * 0.5,
      dc = (-9 * u * u + 8 * u + 1) * 0.5,
      dd = (3 * u * u - 2 * u) * 0.5;
    line.x = px[a] * ka + px[i] * kb + px[i + 1] * kc + px[d] * kd;
    line.y = py[a] * ka + py[i] * kb + py[i + 1] * kc + py[d] * kd;
    line.angle = Math.atan2(
      py[a] * da + py[i] * db + py[i + 1] * dc + py[d] * dd,
      px[a] * da + px[i] * db + px[i + 1] * dc + px[d] * dd,
    );
  };
  /**
   * And where its back is there. So much of it as is about a hump is held by the cradle of that one's rod and goes by it alone:
   * by the spring's wave or by the last wheel's, which are one where the two are in step. Where they are not, it is broken between.
   */
  const held = (t: number, now: Serpent, jolt: number) => {
    const h = Math.round(t - TAIL);
    if (t <= TAIL || t >= LAST) {
      along(t);
      return;
    }
    const i = h % 2,
      by = now.round(h) + (t - TAIL - h) * LATER,
      // a piece that is loose hangs from the pins of its cradle, with the end of it that is to the head down
      x = humpAt(t - TAIL) - humpAt(h),
      top = rides(i, now.round(h)),
      y = rides(i, by) - top,
      hung = -HANGS * now.loose - 0.12 * jolt,
      c = Math.cos(hung),
      s = Math.sin(hung);
    line.x = humpAt(h) + x * c - y * s;
    line.y = top + x * s + y * c;
    line.angle = hung + Math.atan2(rides(i, by + 0.05 * LATER) - rides(i, by - 0.05 * LATER), 0.1 * NEXT);
  };
  /** Where something is that is on its head, which is so far back. */
  const spot = { x: 0, y: 0, z: 0 };
  const on = (place: Vec3, nod: number) => {
    const far = place[0] * Math.cos(YAW) + place[2] * Math.sin(YAW);
    spot.x = line.x + far * Math.cos(nod) - place[1] * Math.sin(nod);
    spot.y = line.y + far * Math.sin(nod) + place[1] * Math.cos(nod);
    spot.z = DEPTH + place[2] * Math.cos(YAW) - place[0] * Math.sin(YAW);
  };
  follow(0);
  // three rings or four to a hump, evenly to each side of its cradle; and as they come on its tail and its neck
  const places: number[] = [];
  const spaced = (from: number, to: number) => {
    along(from);
    let { x, y } = line,
      far = 0;
    for (let t = from; t < to; t += 0.01) {
      along(t);
      far += Math.hypot(line.x - x, line.y - y) / (PITCH * thickAt(t));
      ({ x, y } = line);
      if (far < 1) continue;
      far = 0;
      places.push(t);
    }
  };
  spaced(0, TAIL - 0.55);
  for (let h = 0; h < HUMPS; h++) {
    const n = h < 2 ? 4 : 3;
    for (let k = 0; k < n; k++) places.push(TAIL + h + (k + 0.5) / n - 0.5);
  }
  spaced(LAST + 0.3, PLACES - 1);
  const RINGS = places.length,
    rings = [actor(mergeMeshes([ring(false), thorn()]), MATT, RINGS), actor(ring(true), MATT, RINGS)] as const,
    heads = actor(head(), MATT),
    jaws = actor(jaw(), MATT),
    flukes = actor(fluke(), MATT),
    lids = actor(lid(), MATT),
    lamps = actor(lamp(), PAINT.lamp, 4, true);

  return ({ act, jolt }, light, red, blue) => {
    const now = act as Serpent;
    shine(lamps, SUN[0], SUN[1], 0.6, 2.9, SUNLIT, 0.17 + 0.24 * light);
    for (let i = 0; i < 2; i++)
      shine(lamps, SHIP[0] - 2.75 + 0.75 * i, SHIP[1] + 1.65 - 0.5 * i, SHIP[2] + 0.75, 0.2, WARM, 0.2 + 1.6 * light);
    // the two crankshafts, turned by the wheels at the heads of the shafts
    for (let i = 0; i < 2; i++) {
      const { y, z, side } = CRANKS[i];
      pose(shafts[i], 0, y, z, side * TAU * (i ? blue : red), 0);
    }
    show(near, SLIDE * Math.cos(TAU * red), 0);
    show(far, -SLIDE * Math.cos(TAU * blue), 0);

    // each rod from its crank's pin to where the serpent is over it
    for (let h = 0; h < HUMPS; h++) {
      const i = h % 2,
        { y, z, side } = CRANKS[i],
        turn = TAU * now.round(h),
        out = z + side * THROWN * Math.sin(turn),
        lean = Math.asin((DEPTH - out) / LONG[i]);
      pose(shanks[i], humpAt(h), y + THROWN * Math.cos(turn), out, lean, 0);
      pose(cradles[i], humpAt(h), rides(i, now.round(h)), DEPTH, lean, 0, 0, THICK[TAIL + h]);
    }
    follow(red);
    for (let k = 0; k < RINGS; k++) {
      held(places[k], now, jolt);
      show(rings[k % 2], line.x, line.y, DEPTH, line.angle, thickAt(places[k]));
    }
    along(0);
    show(flukes, line.x, line.y, DEPTH, line.angle);
    // its head goes back as its chest comes up, and its jaw hangs as it did and so is opened
    along(PLACES - 1);
    const back = Math.sin(TAU * now.round(HUMPS - 1)),
      nod = 0.03 - NODS * back + 0.14 * jolt;
    pose(heads, line.x, line.y, DEPTH, 0, YAW, nod);
    on(HINGE, nod);
    pose(jaws, spot.x, spot.y, spot.z, 0, YAW, Math.min(nod - 0.02, JAW + 0.25 * nod));
    on(EYE, nod);
    pose(lids, spot.x, spot.y, spot.z, 2.1 * now.shut, YAW, nod);
    on(LURE, nod);
    shine(lamps, spot.x, spot.y, spot.z, 0.36, WARM, 0.3 + 1.8 * light);
  };
}
