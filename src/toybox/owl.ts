/**
 * An owl on a branch, before a great low moon. It is carved in the round, as a
 * Black Forest clock's is, in rows of feathers that lie one over the next.
 *
 * Its eyes are two balls of glass in sockets, and look round as the shaft that
 * comes in behind its head goes: each by a shaft of its own, where there are
 * two, and the lid and the wing on that side with it. A lid is a shell that
 * turns over its ball, and a wing goes up and down on a pin at the shoulder. It
 * blinks at each beat, and lifts its wings.
 *
 * While its lamps are out it is half asleep, its lids heavy and its brows
 * down. When all is right it is wide awake, with a light behind the glass.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, SURFACE_VERTEX, type Mesh } from 'artshape-render/mesh/types';
import {
  ball,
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
  rise,
  sheet,
  shifted,
  sized,
  tipped,
  VARNISH,
  type Dye,
} from '../carve';
import { mirrored, through } from '../craft';
import type { Finish } from '../finishes';
import type { Pool } from '../pool';
import { part as share, shut } from '../toy';
import { lit, shafts, type Toymaker } from './box';

const TAU = Math.PI * 2;

// ---- its colours ----

const BARK: Dye = [0.13, 0.065, 0.032],
  DARK: Dye = [0.07, 0.028, 0.011],
  BROWN: Dye = [0.25, 0.105, 0.034],
  TAN: Dye = [0.5, 0.26, 0.09],
  BUFF: Dye = [0.72, 0.47, 0.21],
  PALE: Dye = [0.88, 0.73, 0.48],
  HORN: Dye = [0.62, 0.32, 0.07];
/** Carved wood that is oiled and not varnished, so that a feather is seen by its shape and not by its shine. */
const OILED: Finish = {
  albedo: [0.5, 0.5, 0.5],
  roughness: 0.62,
  surface: { coat: 0.3, coatRoughness: 0.42 },
  solid: true,
};

// ---- feathers ----

/** How far over one feather of a row a place in the row is: nought in the seam between two, and one along its quill. */
const over = (across: number): number => {
  const p = across - Math.floor(across);
  return 1 - (2 * p - 1) ** 2;
};
/**
 * A row of so many feathers, side by side and in one piece. `on` says where a place on what they lie on is, so far along
 * the row and so far out from it, and `dye` what is painted there: by how far out it is, and how near the quill.
 * They are laid from the one furthest off what grows them, so that each row covers the roots of the last.
 */
const row = (
  n: number,
  on: (along: number, out: number, lift: number) => Vec3,
  dye: (out: number, quill: number) => Dye,
  { root = 0, tip = 0.32, crown = 0.14, round = 0.3, shift = 0, across = 4, long = 3 } = {},
): Mesh =>
  sheet(
    n * across,
    long,
    (u, v) => {
      const c = over(u * n + shift),
        // the tips are round, and are what stands off
        out = v * (1 - round * (1 - Math.sqrt(c)));
      return on(u, out, root + (tip - root) * v + crown * c * (0.4 + 0.6 * v));
    },
    (u, v) => dye(v, over(u * n + shift)),
    { rough: 1.15 },
  );

// ---- its head ----

/** Its middle, and how far it goes to each side, up and forward. */
const HEAD = { y: 1.9, z: 3.4, rx: 6.35, ry: 4.95, rz: 3.55 } as const;
/** How high the front of the head is there. It is flatter than an egg, as an owl's is. */
const face = (x: number, y: number): number =>
  HEAD.z + HEAD.rz * Math.max(0, 1 - (x / HEAD.rx) ** 2 - ((y - HEAD.y) / HEAD.ry) ** 2) ** 0.42;
const EYE = { x: 2.4, y: 1.85, z: 5.95, r: 1.95 } as const;
/** How far out the round of feathers about an eye goes, and so how far the whole face does, each way from its own middle. */
const DISC = 3.55;
const faced = (a: number): number =>
  1 / (Math.abs(Math.cos(a) / 5.95) ** 2.7 + Math.abs(Math.sin(a) / 3.6) ** 2.7) ** (1 / 2.7);
/** Round a place on the face, from so far out to so far out, by which way it is from there. */
const about =
  (x: number, y: number, from: (a: number) => number, to: (a: number) => number) =>
  (along: number, out: number, lift: number): Vec3 => {
    const a = Math.PI / 2 - along * TAU,
      far = from(a) + (to(a) - from(a)) * out,
      [px, py] = [x + far * Math.cos(a), y + far * Math.sin(a)];
    return [px, py, face(px, py) + lift];
  };

/** The feathers about the eye on the right, in three rounds: they stop short where the two eyes' meet. */
function disc(): Mesh {
  const edge = (r: number) => (a: number) => Math.min(r, (EYE.x - 0.08) / Math.max(0.01, -Math.cos(a))),
    at = (from: number, to: number) => about(EYE.x, EYE.y, () => from, edge(to)),
    // the quill of each is a dark line, so that they are seen to go out from the eye
    pale = (v: number, c: number) => mixed(mixed(PALE, BROWN, rise(0.6, 0, c) * 0.55), BUFF, rise(0.5, 1, v) * 0.6);
  return mergeMeshes([
    row(22, at(2.3, DISC), pale, { root: 0.02, tip: 0.3, crown: 0.16, round: 0.16 }),
    row(18, at(1.8, 2.95), pale, { root: 0.24, tip: 0.5, crown: 0.16, round: 0.2, shift: 0.5 }),
    row(16, at(1.66, 2.16), (v, c) => mixed(DARK, BROWN, v * c), { root: 0.36, tip: 0.66, crown: 0.06, round: 0.3 }),
  ]);
}

/** The head itself, and the feathers from its face back over the crown of it. */
function head(): Mesh {
  const brim = (a: number) => (HEAD.ry * HEAD.rx) / Math.hypot(HEAD.ry * Math.cos(a), HEAD.rx * Math.sin(a)),
    between = (k: number) => (a: number) => faced(a) + (brim(a) - faced(a)) * k,
    // a feather is dark at its root, and its edge is pale
    brown = (v: number, c: number) =>
      mixed(mixed(DARK, BROWN, 0.2 + 0.8 * v * c), BUFF, rise(0.7, 1, v) * (0.25 + 0.55 * c));
  return mergeMeshes([
    dyed(
      sheet(32, 7, (u, v) => {
        const a = Math.PI / 2 - u * TAU,
          far = brim(a) * Math.min(1, v * 1.3) * 0.98,
          [x, y] = [far * Math.cos(a), HEAD.y + far * Math.sin(a)];
        return [x, y, v * 1.3 > 1 ? HEAD.z - (v * 1.3 - 1) * 7 : face(x, y) - 0.7];
      }),
      DARK,
    ),
    row(26, about(0, HEAD.y, between(0.55), between(1.16)), brown, { root: -0.6, tip: 0, crown: 0.24, shift: 0.5 }),
    row(26, about(0, HEAD.y, between(0.05), between(0.74)), brown, { root: -0.3, tip: 0.2, crown: 0.24 }),
    // the ruff all round its face, dark, that the pale of it is seen against
    row(
      34,
      about(0, HEAD.y, (a) => faced(a) * 0.88, between(0.2)),
      (v, c) => mixed(DARK, BROWN, rise(0.6, 1, v) * c),
      { root: -0.2, tip: 0.24, crown: 0.16, shift: 0.5 },
    ),
    // and a peak of them that comes down between the eyes to its beak
    ...[-0.42, 0.42, 0].map((x, i) =>
      shifted(
        tipped(
          tipped(plume(3.4 - 0.5 * Math.abs(x), 1.05, i === 2 ? BROWN : DARK, TAN, 0), 2, Math.PI + x * 0.5),
          0,
          -0.12,
        ),
        x * 1.5,
        5.2,
        6.75 + 0.16 * i,
      ),
    ),
  ]);
}

/** A beak with a hook to it, and dark at the tip. */
const beak = (): Mesh =>
  faded(
    dyed(
      limb(
        [
          [0, 2.05, 7.1],
          [0, 1.25, 7.95],
          [0, 0.25, 8.12],
          [0, -0.65, 7.85],
          [0, -1.2, 7.35],
        ],
        [0.3, 0.6, 0.68, 0.45, 0.07],
        12,
      ),
      HORN,
      { rough: 0.8 },
    ),
    1,
    -1.3,
    0.1,
    [0.16, 0.06, 0.015],
    HORN,
  );

/** Where a brow turns, at the end of it that is over the beak. */
const BROW: Vec3 = [0.55, 3.75, 7.15];
/** The brow on the right: feathers laid one on the next along an arch over the eye, the last of them up in the tuft that is taken for an ear. */
function browed(): Mesh {
  // where each begins, which way it points from straight up, how long it is and how wide
  const laid: readonly (readonly [number, number, number, number, number, number])[] = [
    [3.5, 0.4, -1.85, -0.52, 2.5, 1.3],
    [2.8, 0.6, -1.4, 0.06, 2.6, 1.3],
    [3.15, 0.45, -1.2, -0.24, 3.15, 1.45],
    [2.5, 0.42, -0.75, -0.7, 2.5, 1.4],
    [1.75, 0.38, -0.35, -0.98, 2.3, 1.35],
    [1, 0.22, -0.05, -1.12, 2.1, 1.25],
    [0.3, 0, 0.1, -1.18, 1.9, 1.1],
    [-0.3, -0.4, 0.1, -1.05, 1.6, 0.85],
  ];
  return mergeMeshes(
    laid.map(([x, y, z, lean, long, wide], i) =>
      shifted(
        tipped(tipped(plume(long, wide, mixed(BROWN, DARK, 0.25), BUFF, 0), 0, -0.14), 2, lean),
        x,
        y,
        z + 0.1 * i,
      ),
    ),
  );
}

/** A long feather by itself, up from nought along y, with so many pale bars across it. */
const plume = (long: number, wide: number, dye: Dye, bar: Dye, bars: number): Mesh =>
  sheet(
    6,
    8,
    (u, v) => {
      const s = 2 * u - 1,
        w =
          (wide / 2) * (0.5 + 0.5 * rise(0, 0.4, v)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.55) / 0.45) ** 2));
      return [w * s, long * v, 0.12 * (1 - Math.abs(s)) + 0.2 * wide * (1 - s * s)];
    },
    (u, v) => {
      const s = Math.abs(2 * u - 1),
        banded = bars
          ? rise(0.35, 0.75, Math.sin(v * bars * TAU - 1)) * rise(0.1, 0.35, s)
          : rise(0.3, 1, v) * rise(0.4, 1, s);
      return mixed(darker(dye, 0.7 + 0.6 * (1 - s)), bar, banded * 0.75);
    },
    { rough: 1.1 },
  );

// ---- its eyes ----

/** Glass: finer to the light than anything else there is, and what is behind it can be lit. */
const GLASS: Finish = {
  albedo: [0.5, 0.5, 0.5],
  roughness: 0.3,
  surface: { coat: 1, coatRoughness: 0.14, glow: 1 },
  solid: true,
};
/** How far round from the front of the ball its pupil goes, and its iris, as angles. */
const PUPIL = 0.5,
  IRIS = 1.08;
/** A ball of glass that looks at the player. How bright it is, and its light with it, is written each frame. */
function eyeball(): Mesh {
  const rings = [0, 0.3, PUPIL, PUPIL + 0.04, 0.66, 0.84, IRIS - 0.07, IRIS, IRIS + 0.05, 1.3, 1.6, 1.9],
    around = 32;
  const mesh = sheet(
    around,
    rings.length - 1,
    (u, v) => {
      const at = v * (rings.length - 1),
        i = Math.min(rings.length - 2, Math.floor(at)),
        b = rings[i] + (rings[i + 1] - rings[i]) * (at - i),
        a = -u * TAU;
      return [EYE.r * Math.sin(b) * Math.cos(a), EYE.r * Math.sin(b) * Math.sin(a), EYE.r * Math.cos(b)];
    },
    (u, v) => {
      const i = Math.round(v * (rings.length - 1)),
        b = rings[i],
        // rays in it, no two alike
        ray = 0.82 + 0.18 * Math.sin(u * TAU * 11) + 0.1 * Math.sin(u * TAU * 17 + 1);
      if (i <= 2) return DYE.ink;
      if (b < IRIS - 0.02) return darker(mixed([1, 0.58, 0.06], [0.8, 0.22, 0.01], rise(0.55, 1, b)), ray);
      return b < IRIS + 0.02 ? DARK : [0.72, 0.6, 0.42];
    },
    { rough: 0.6 },
  );
  // it faces straight out from its middle, which at the very front of it cannot be told from what is on each side
  mesh.positions.forEach((p, i) => (mesh.normals[i] = p / EYE.r));
  const s = mesh.surface!;
  for (let i = 0; i < rings.length; i++)
    for (let k = 0; k <= around; k++)
      s[(i * (around + 1) + k) * SURFACE_VERTEX + 7] = i <= 2 || rings[i] === IRIS ? 0 : rings[i] < IRIS ? 0.55 : 0.12;
  return mesh;
}
/** Part of a shell round a ball, from one height to another over the front of it, with a rim to the first. */
function shell(r: number, from: number, to: number, dye: (v: number) => Dye): Mesh {
  const at = (u: number, up: number, out = 0): Vec3 => {
    const a = Math.PI * (0.03 + 0.94 * u),
      far = (r + out) * Math.sin(a);
    return [-(r + out) * Math.cos(a), far * Math.sin(up), far * Math.cos(up)];
  };
  return mergeMeshes([
    sheet(
      14,
      6,
      (u, v) => at(u, from + (to - from) * v),
      (_, v) => dye(v),
      { rough: 1.2 },
    ),
    dyed(
      limb(
        Array.from({ length: 6 }, (_, i) => at(i / 5, from, 0.02)),
        0.14,
        5,
      ),
      DARK,
    ),
  ]);
}
const lid = (): Mesh => shell(EYE.r + 0.14, 0, 2.5, (v) => mixed(TAN, BROWN, rise(0.1, 0.7, v)));
const under = (): Mesh =>
  tipped(
    shell(EYE.r + 0.08, 0, 1.5, () => mixed(TAN, BUFF, 0.3)),
    2,
    Math.PI,
  );

// ---- its body ----

const BODY = { y: -2.1, z: 2.5, rx: 5.2, ry: 5, rz: 3.75 } as const;
/** A place on the breast: so far round to the right, and how high. */
const breast = (a: number, y: number, lift = 0): Vec3 => {
  const r = Math.sqrt(Math.max(0, 1 - ((y - BODY.y) / BODY.ry) ** 2));
  return [(BODY.rx * r + lift * 0.5) * Math.sin(a), y, BODY.z + (BODY.rz * r + lift) * Math.cos(a)];
};
const ROWS = [-5.5, -4.3, -3.1, -1.9, -0.7] as const,
  ROUND = 1.45;
const body = (): Mesh =>
  mergeMeshes([
    dyed(
      sheet(20, 12, (u, v) => breast((2 * u - 1) * 1.6, BODY.y - BODY.ry + 0.05 + (2 * BODY.ry - 1) * v, -0.2)),
      BROWN,
    ),
    ...ROWS.map((y, i) =>
      row(
        9,
        // they hang down, so what is out along one is down the breast, and right to left is the way that faces the player
        (along, out, lift) => breast((1 - 2 * along) * ROUND, y - 1.95 * out + 0.7, lift),
        (v, c) =>
          // dark at its root and pale at its edge, with a drop of brown let fall down the quill
          mixed(
            mixed(mixed(BROWN, mixed(TAN, BUFF, 0.4), rise(0, 0.55, v)), PALE, rise(0.75, 1, v) * 0.7),
            DARK,
            rise(0.7, 1, c) * rise(0.2, 0.7, v) * rise(1, 0.8, v),
          ),
        { root: -0.1, tip: 0.5, crown: 0.22, round: 0.5, shift: i % 2 ? 0.5 : 0, across: 6, long: 4 },
      ),
    ),
  ]);

/** Where a wing is pinned at the shoulder, on the right. */
const SHOULDER: Vec3 = [4.95, -1.1, 3.6];
/** The wing on the right, hung from its pin. */
function wing(): Mesh {
  const wide = (y: number) => 1.75 * Math.sqrt(Math.max(0, 1 - ((y + 1.9) / 3.3) ** 2)),
    on = (along: number, out: number, lift: number, y: number): Vec3 => {
      const down = y - 1.7 * out,
        s = 1 - 2 * along,
        w = wide(Math.max(-3.6, down)) + 0.12;
      return [0.25 + 0.12 * down + s * w, down, 0.5 + 1.1 * Math.sqrt(Math.max(0, 1 - s * s * 0.9)) * (w / 1.8) + lift];
    };
  const quills = [0, 1, 2, 3, 4].map((i) =>
    shifted(
      tipped(plume(5.1 - i * 0.42, 1.35, mixed(DARK, BROWN, 0.55), BUFF, 3), 2, Math.PI + 0.12 - i * 0.13),
      0.75 - i * 0.42,
      -1.6,
      0.2 + i * 0.16,
    ),
  );
  const dye = (v: number, c: number) => mixed(mixed(DARK, BROWN, 0.9 * v), BUFF, rise(0.72, 1, v) * (0.3 + 0.5 * c));
  const hung = mergeMeshes([
    ...quills,
    row(4, (a, o, l) => on(a, o, l, -1.9), dye, { root: 0, tip: 0.3, round: 0.4 }),
    row(4, (a, o, l) => on(a, o, l, -0.7), dye, { root: 0.05, tip: 0.35, round: 0.4, shift: 0.5 }),
    row(3, (a, o, l) => on(a, o, l, 0.45), dye, { root: 0.1, tip: 0.4, round: 0.4 }),
    shifted(dyed(ball(1.35, 1, 0.9, 12), mixed(DARK, BROWN, 0.7)), 0.15, 0.3, 0.75),
  ]);
  return mergeMeshes([
    shifted(hung, -0.2, 1),
    // the head of the pin it goes up and down on
    metalled(shifted(ball(0.4, 0.4, 0.24, 10), 0, 0, 1.95), DYE.brass, 0.9),
  ]);
}

// ---- what it sits on ----

/** How high the branch is there, along its middle. */
const bough = (x: number): number => -6.95 + 0.07 * x + 0.14 * Math.sin(x * 0.8);
const FEET = 1.85;
/** Its toes, three to a foot, over the front of the branch, and black where they are claws. */
const perch = (): Mesh =>
  mergeMeshes(
    [-1, 1].flatMap((s) =>
      [-0.95, 0, 0.95].map((d) => {
        const x = s * FEET + d,
          top = bough(x);
        return faded(
          dyed(
            limb(
              [
                [x - d * 0.6, top + 1.45, 5.6],
                [x, top + 0.95, 6.25],
                [x + d * 0.1, top + 0.2, 6.55],
                [x + d * 0.15, top - 0.4, 6.45],
                [x + d * 0.15, top - 0.95, 6],
              ],
              [0.4, 0.5, 0.38, 0.19, 0.05],
              8,
            ),
            HORN,
          ),
          1,
          top - 0.05,
          top + 0.1,
          DYE.ink,
          HORN,
        );
      }),
    ),
  );
/** The branch: knotted, with a stump of another on it, and gone in at both sides. */
function branch(): Mesh {
  const line = Array.from({ length: 8 }, (_, i): Vec3 => {
    const x = -5.75 + i * 1.64;
    return [x, bough(x), 4.95 - 0.02 * x * x];
  });
  const limbs = [
    limb(
      line,
      line.map((_, i) => 0.84 + 0.1 * Math.sin(i * 2.3)),
      12,
    ),
    limb(
      [
        [4.6, bough(4.6), 4.8],
        [5.8, bough(5.8) + 1, 5.4],
        [6.6, bough(6.6) + 1.9, 5.5],
      ],
      [0.55, 0.42, 0.3],
      9,
    ),
  ];
  // the lines of its bark run along it
  const bark = mergeMeshes(limbs),
    p = bark.positions;
  dyed(bark, BARK, { rough: 1.1 });
  for (let v = 0; v < p.length / 3; v++) {
    const k = 0.75 + 0.5 * Math.sin(p[v * 3 + 1] * 9 + p[v * 3 + 2] * 7 + Math.sin(p[v * 3] * 1.7));
    for (let i = 0; i < 3; i++) bark.surface![v * SURFACE_VERTEX + i] *= k;
  }
  return bark;
}
/** An oak's leaf, along x from its stalk, with a rib down it. */
function leaf(long: number, dye: Dye): Mesh {
  const lobes: Vec2[] = [
    [0, 0.06],
    [0.2, 0.16],
    [0.3, 0.13],
    [0.45, 0.27],
    [0.55, 0.19],
    [0.72, 0.27],
    [0.82, 0.15],
    [1, 0.04],
  ];
  const outline = through([...lobes, ...lobes.map(([x, y]): Vec2 => [x, -y]).reverse()], 2).map(([x, y]): Vec2 => [
    x * long,
    y * long * 1.15,
  ]);
  return mergeMeshes([
    faded(
      dyed(carved(outline, 0, 0.16, { edge: 0.12, swell: 0.22, steps: 1 }), dye),
      0,
      0,
      long,
      darker(dye, 0.5),
      dye,
    ),
    dyed(
      limb(
        [
          [-0.5, 0, 0.1],
          [long * 0.5, 0, 0.42],
          [long * 0.92, 0, 0.2],
        ],
        [0.09, 0.08, 0.03],
        5,
      ),
      mixed(dye, TAN, 0.5),
    ),
  ]);
}
const GREEN: Dye = [0.11, 0.2, 0.05],
  RUST: Dye = [0.34, 0.15, 0.03];
/** Where each leaf is from: along, up, out; which way it points, how large it is, and its colour. */
const LEAVES: readonly (readonly [number, number, number, number, number, Dye])[] = [
  [5.5, -5.6, 5.9, 0.35, 2.3, GREEN],
  [6.4, -4.7, 5.7, 1.45, 2.3, RUST],
  [4.3, -6.9, 6, -0.2, 2.2, GREEN],
  [-5.2, -6.7, 6, 2.3, 2.4, GREEN],
  [-4.6, -7.2, 5.9, 3.2, 2, RUST],
];

// ---- the night ----

const NIGHT: Dye = [0.03, 0.07, 0.17],
  DEEP: Dye = [0.01, 0.018, 0.055];
/** How much further down the plate the well is for each unit it is higher: it is cut aslant, for the eye. */
const ASLANT = 0.153;
/** The sky, which goes up the side of the well as far as it is seen. */
function sky(): Mesh {
  const mesh = lathed(
    [
      [9.9, 7.4],
      [9.85, 5],
      [9.55, 3],
      [8.9, 1.5],
      [7.8, 0.55],
      [6.2, 0.15],
      [0.01, 0.12],
    ],
    2,
    64,
  );
  faded(dyed(mesh, NIGHT), 2, 0.2, 6.5, NIGHT, DEEP);
  const p = mesh.positions;
  for (let i = 0; i < p.length; i += 3) p[i + 1] -= ASLANT * p[i + 2];
  return mesh;
}
const star = (r: number): Mesh =>
  carved(
    Array.from({ length: 8 }, (_, i): Vec2 => {
      const a = (i / 8) * TAU,
        out = i % 2 ? r * 0.36 : r;
      return [out * Math.cos(a), out * Math.sin(a)];
    }),
    0,
    0.06,
    { edge: 0.05, swell: 0.08, steps: 1 },
  );
/** The stars there is room for, where they are seen, and how large. */
const STARS: readonly (readonly [number, number, number])[] = [
  [7.6, 3.2, 0.5],
  [6.4, 5.9, 0.36],
  [8.1, 0.6, 0.3],
  [7.2, -1.8, 0.42],
  [3.4, 7.9, 0.3],
  [-7.7, -3.4, 0.36],
  [-6.5, -5.2, 0.28],
  [4.9, 7.2, 0.24],
];
const STAR_Z = 2.2;

/** The moon: how large, where it is seen, and how far off the floor it is. */
const MOON = { x: -1.5, y: 3.5, z: 1.7, r: 6.7 } as const;
/** What gives light by how bright it is written to be: the moon is of this. */
const LUNAR: Finish = { albedo: [0.5, 0.5, 0.5], roughness: 0.95, surface: { glow: 1 }, solid: true };
function moon(): Mesh {
  const seas: readonly (readonly [number, number, number])[] = [
    [-4.6, 2.2, 2],
    [-3.2, 4.3, 1.5],
    [-5.2, -0.6, 1.4],
    [0.6, 5.3, 1.3],
    [-4.2, -3.2, 1.7],
    [-1.6, 5.9, 0.8],
  ];
  const ivory: Dye = [0.66, 0.66, 0.62],
    mesh = dyed(
      sheet(48, 7, (u, v) => {
        const a = -u * TAU,
          r = MOON.r * v;
        return [r * Math.cos(a), r * Math.sin(a), 0.7 * Math.sqrt(Math.max(0, 1 - v * v))];
      }),
      ivory,
      { glow: 0.4 },
    );
  for (const [x, y, r] of seas) dabbed(mesh, [x, y, 0.4], r, [0.4, 0.42, 0.44], 0.8);
  return mesh;
}

/** How high a lid's edge is over the middle of its eye when it is open, and how much lower when it is shut, as angles. */
const OPEN = 1,
  SHUTS = 1.86;
/** How far off straight an eye looks, how far down when it is half asleep, and how much of a beat a wing takes to go up and down. */
const GAZE = 0.46,
  DROWSY = 0.2,
  FLAP = 0.42;

/** How much larger the owl and what it sits on are than they are made, and from how high: it fills its window, and is still under the plate. */
const GROWN = 1.1,
  FROM = 0.8;
const grown = (mesh: Mesh): Mesh => sized(shifted(mesh, 0, 0, -FROM), GROWN);

/** The one on the left of what is made for the right, and the two of them together. */
const other = (mesh: Mesh): Mesh => mirrored(mergeMeshes([mesh]));
const both = (mesh: Mesh): Mesh => mergeMeshes([mesh, other(mesh)]);

export const draw: Toymaker = (box, last) => {
  const { set, part } = box,
    drive = shafts(box, 3, 3.5, 9),
    // the shaft that comes in further to the right has the right eye, so that neither crosses the other
    right = Math.cos(box.shafts[last]) > Math.cos(box.shafts[0]) ? last : 0,
    left = right ? 0 : last,
    feathered = browed(),
    pinned = wing();
  set(MATT, sky(), grown(branch()));
  set(OILED, grown(mergeMeshes([head(), both(disc()), body()])));
  set(
    VARNISH,
    ...STARS.map(([x, y, r]) => metalled(shifted(star(r), x, y + 0.31 * (5 - STAR_Z), STAR_Z - 0.4), DYE.gold, 0.8)),
    grown(
      mergeMeshes([
        beak(),
        both(shifted(tipped(under(), 0, 0.68), EYE.x, EYE.y, EYE.z)),
        perch(),
        ...LEAVES.map(([x, y, z, a, long, dye]) => shifted(tipped(tipped(leaf(long, dye), 0, 0.25), 2, a), x, y, z)),
      ]),
    ),
  );
  const moons = part(moon(), LUNAR, 1, true),
    balls = part(eyeball(), GLASS, 2, true),
    glints = part(dyed(ball(0.36, 0.36, 0.1, 10), DYE.ivory, { glow: 0.8 }), VARNISH, 2),
    lids = part(lid(), OILED, 2),
    brows = [part(feathered, OILED), part(other(feathered), OILED)],
    wings = [part(pinned, OILED), part(other(pinned), OILED)];
  /** Puts what moves of the owl where it is by the owl's own measure. */
  const pose = (pool: Pool, x: number, y: number, z: number, ax: number, ay: number, az = 0) =>
    box.pose(pool, x * GROWN, y * GROWN, (z - FROM) * GROWN, ax, ay, az, GROWN);

  return (toy) => {
    const { lamps } = toy;
    drive(toy);
    lit(moons, 0.36 + 0.75 * lamps);
    box.show(moons, MOON.x, MOON.y, MOON.z);
    for (let i = 0; i < 2; i++) {
      const side = i ? -1 : 1,
        dial = i ? left : right,
        beat = toy.beat(dial),
        // it begins by looking down at who is looking up at it
        a = toy.turned[dial] - Math.PI / 2,
        up = share(beat) / FLAP,
        flap = up < 1 ? Math.sin(up * Math.PI) ** 2 : 0;
      lit(balls, 0.34 + 1.5 * lamps);
      // under a heavy lid it does not look up so far, or there would be nothing of it to see
      const down = DROWSY * (1 - lamps) - GAZE * Math.sin(a) * (0.4 + 0.6 * lamps);
      pose(balls, side * EYE.x, EYE.y, EYE.z, down, GAZE * Math.cos(a));
      pose(glints, side * EYE.x - 0.68, EYE.y + 0.7, EYE.z + 1.7, -0.38, -0.36);
      pose(lids, side * EYE.x, EYE.y, EYE.z, SHUTS * shut(beat, lamps) ** 1.3 - OPEN, 0, side * -0.12 * (1 - lamps));
      pose(brows[i], side * BROW[0], BROW[1] + 0.5 * lamps, BROW[2], 0, 0, side * (0.07 * lamps - 0.2));
      pose(wings[i], side * SHOULDER[0], SHOULDER[1], SHOULDER[2], 0, 0, side * (0.12 + 0.2 * lamps) * flap);
    }
  };
};
