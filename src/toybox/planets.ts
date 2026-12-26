/**
 * An orrery: a gilt sun on a pillar, and three worlds that go round it on
 * bent brass arms, each at a height and a pace of its own. The shaft comes in
 * under them to a wheel at the pillar's foot, and each arm is on a sleeve
 * round the pillar, the one inside the other. The world on the longest is by
 * the other dial, where there is another.
 *
 * Behind it is the night, in a blue bowl with gilt stars let into it.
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
import { each, lamp, PAINT, SUN } from '../craft';
import { shafts, type Toymaker } from './box';

const TAU = Math.PI * 2;

// ---- the night behind it ----

const NIGHT: Dye = [0.02, 0.045, 0.15],
  DEEP: Dye = [0.008, 0.014, 0.05];
/** How high the bowl is, so far out: it is nearly flat, and turned up at its rim. */
const bowled = (r: number) => 0.12 + 2.1 * (r / 9) ** 3;
const night = (): Mesh =>
  faded(
    dyed(
      lathed(
        Array.from({ length: 13 }, (_, i): Vec2 => {
          const r = 9.1 * (1 - i / 12);
          return [r, bowled(r)];
        }),
        2,
        64,
      ),
      NIGHT,
    ),
    2,
    0.1,
    2.2,
    NIGHT,
    DEEP,
  );
/** A star of so many points. */
const star = (points: number, r: number, waist: number, tall: number): Mesh =>
  carved(
    Array.from({ length: points * 2 }, (_, i): Vec2 => {
      const a = (i / (points * 2)) * TAU,
        out = i % 2 ? r * waist : r;
      return [out * Math.cos(a), out * Math.sin(a)];
    }),
    0,
    tall,
    { edge: 0.05, swell: tall, steps: 1 },
  );
const STARS = 34;
const stars = (): Mesh =>
  metalled(
    each(STARS, (i) => {
      const a = i * 2.39996 + 0.7,
        r = 7.9 * Math.sqrt((i + 3) / (STARS + 3)),
        size = 0.17 + 0.26 * ((i * 0.618) % 1) ** 3;
      return shifted(tipped(star(4, size, 0.36, 0.05), 2, i), r * Math.cos(a), r * Math.sin(a), bowled(r));
    }),
    DYE.gold,
    0.7,
  );

/** Round the rim of the bowl, a hoop with the hours let into it: a long mark to each, and short ones between. */
const HOURS = 48;
const hoopOfHours = (): Mesh =>
  mergeMeshes([
    dyed(
      lathed(
        [
          [9.3, 2.2],
          [9.2, 2.62],
          [8.2, 2],
          [8.1, 1.6],
        ],
        2,
        72,
      ),
      darker(DYE.walnut, 0.8),
    ),
    metalled(
      each(HOURS, (i) => {
        const hour = i % 4 === 0,
          mark = tipped(blocked(hour ? 0.72 : 0.36, hour ? 0.2 : 0.11, 0, 0.1, 0.03), 1, -Math.atan2(0.62, 1));
        return tipped(shifted(mark, 8.72, 0, 2.3), 2, (i / HOURS) * TAU);
      }),
      DYE.gold,
      0.7,
    ),
  ]);

// ---- what drives it, and what it stands on ----

/**
 * How far out each world goes, how large it is, how high its arm is on the pillar, and how high its middle is: the further
 * out the lower, so that each goes clean over the next where they pass.
 */
const WORLDS = [
  { out: 4.05, r: 0.95, arm: 5.1, z: 7.6 },
  { out: 5.8, r: 1.3, arm: 3.5, z: 5.5 },
  { out: 6.8, r: 1.32, arm: 1.95, z: 3.1 },
] as const;
const stand = (): Mesh =>
  mergeMeshes([
    // a turned foot, with the wheel that the shaft is under let down into it
    dyed(
      lathed(
        [
          [2.5, 0.1],
          [2.5, 0.5],
          [2.25, 0.75],
          [1.9, 0.8],
          [1.75, 1.05],
          [1.15, 1.3],
        ],
        2,
        36,
      ),
      DYE.walnut,
    ),
    metalled(
      lathed(
        [
          [1.15, 1.2],
          [1.2, 1.7],
          [0.95, 1.9],
          [0.5, 2],
          [0.42, 6.2],
        ],
        2,
        24,
      ),
      DYE.brass,
      0.7,
    ),
  ]);

/** An arm: its sleeve on the pillar, a bend out to its world, and what balances it on the other side. */
function arm(i: number): Mesh {
  const { out, r, arm: at, z } = WORLDS[i],
    wide = 0.75 + i * 0.12,
    foot = z - r;
  return mergeMeshes([
    metalled(
      shifted(
        lathed(
          [
            [wide, 0],
            [wide + 0.12, 0.12],
            [wide + 0.12, 0.5],
            [wide, 0.62],
            [0.42, 0.62],
          ],
          2,
          24,
        ),
        0,
        0,
        at - 0.3,
      ),
      DYE.brass,
      0.6,
    ),
    metalled(
      limb(
        [
          [-1.7, 0, at],
          [-0.8, 0, at],
          [0.8, 0, at],
          [out * 0.55, 0, at - 0.14],
          [out * 0.9, 0, at - 0.1],
          [out, 0, Math.min(at + 0.3, foot - 0.1)],
          [out, 0, foot],
        ],
        [0.24, 0.24, 0.24, 0.21, 0.19, 0.17, 0.14],
        8,
      ),
      DYE.brass,
      0.55,
    ),
    metalled(shifted(ball(0.48, 0.48, 0.48, 14), -1.95, 0, at), DYE.brass, 0.6),
    // the cup its world sits in
    metalled(
      shifted(
        lathed(
          [
            [0.16, 0],
            [0.42, 0.18],
            [0.4, 0.24],
          ],
          2,
          14,
        ),
        out,
        0,
        foot - 0.12,
      ),
      DYE.gold,
      0.7,
    ),
  ]);
}

// ---- the sun ----

/** Where its middle is, how large it is, and how far its rays go. */
const SUN_Z = 6.7,
  ROUND = 1.85,
  RAYS = 3.05;
/** A ray that is straight, and one that is a flame, along x. */
const ray = (flame: boolean): Mesh => {
  const n = 7,
    side = (s: number) =>
      Array.from({ length: n + 1 }, (_, i): Vec2 => {
        const t = i / n,
          bend = flame ? 0.2 * Math.sin(t * TAU * 0.95) : 0;
        return [ROUND * 0.86 + (RAYS - (flame ? 0.05 : 0.3) - ROUND * 0.86) * t, bend + s * 0.36 * (1 - t) ** 0.85];
      });
  return carved([...side(-1), ...side(1).slice(0, n).reverse()], 0, 0.22, { edge: 0.08, swell: 0.12, steps: 1 });
};
/** A gilt face, carved: brows, a nose, cheeks, and a mouth that smiles. */
function sun(): Mesh {
  const gilt: Dye = [0.95, 0.58, 0.14],
    face = (x: number, y: number, up = 0): Vec3 => [
      x,
      y,
      Math.sqrt(Math.max(0, 1 - (x / ROUND) ** 2 - (y / ROUND) ** 2)) * ROUND * 0.62 + up,
    ];
  const parts: Mesh[] = [
    metalled(sized(ball(1, 1, 1, 32), ROUND, ROUND, ROUND * 0.62), gilt, 1.1),
    metalled(
      each(16, (i) => tipped(ray(i % 2 === 1), 2, (i / 16) * TAU)),
      gilt,
      0.9,
    ),
    // the nose, and the brows that run into it
    metalled(limb([face(0, 0.42), face(0, 0.02, 0.12), face(0, -0.22, 0.16)], [0.1, 0.15, 0.2], 8), gilt, 1.1),
  ];
  for (const s of [-1, 1])
    parts.push(
      metalled(
        limb([face(0.1 * s, 0.42), face(0.42 * s, 0.66, 0.05), face(0.88 * s, 0.52)], [0.08, 0.11, 0.05], 7),
        gilt,
        1.1,
      ),
      metalled(shifted(ball(0.36, 0.3, 0.2, 14), ...face(0.78 * s, -0.24, -0.04)), [0.95, 0.42, 0.12], 1.2),
      dyed(shifted(ball(0.2, 0.15, 0.1, 12), ...face(0.52 * s, 0.24, -0.01)), DYE.ink, { rough: 0.5 }),
    );
  parts.push(
    dyed(limb([face(-0.5, -0.56), face(0, -0.82, 0.02), face(0.5, -0.56)], [0.05, 0.11, 0.05], 7), [0.35, 0.07, 0.03]),
  );
  return dabbed(mergeMeshes(parts), [0, -ROUND, 0], 1.2, [0.7, 0.28, 0.05], 0.6);
}

// ---- the worlds ----

/** A ball that is painted by how far round it and how far up it. */
const painted = (r: number, across: number, dye: (u: number, v: number) => Dye): Mesh =>
  sheet(
    across,
    Math.round(across * 0.6),
    (u, v) => {
      const a = u * TAU,
        b = (v - 0.5) * Math.PI;
      return [r * Math.cos(b) * Math.cos(a), r * Math.cos(b) * Math.sin(a), r * Math.sin(b)];
    },
    dye,
  );
/** Unevenness that comes round to itself, from -1 to 1. */
const rough = (u: number, v: number, n: number) =>
  Math.sin(u * TAU * n + 5 * v) * 0.5 +
  Math.sin(u * TAU * (n + 1) - 9 * v + 1.3) * 0.3 +
  Math.sin(u * TAU * (2 * n + 1) + 14 * v + 0.6) * 0.2;

/** A small red one with craters, one of seas and lands with ice at its ends, and a great one in bands. */
const [SMALL, EARTH, GREAT] = WORLDS.map(({ r }) => r);
const small = (): Mesh => {
  const rust: Dye = [0.62, 0.2, 0.07];
  let mesh = painted(SMALL, 20, (u, v) => mixed(darker(rust, 0.65), [0.85, 0.4, 0.16], 0.5 + 0.7 * rough(u, v, 2)));
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      b = 0.9 * Math.sin(i * 1.7);
    mesh = dabbed(
      mesh,
      [SMALL * Math.cos(b) * Math.cos(a), SMALL * Math.cos(b) * Math.sin(a), SMALL * Math.sin(b)],
      0.34,
      darker(rust, 0.32),
      0.8,
    );
  }
  return mesh;
};
const earth = (): Mesh =>
  painted(EARTH, 36, (u, v) => {
    const land = rough(u, v, 2) + 0.12,
      ice = Math.abs(v - 0.5) * 2,
      sea = mixed([0.02, 0.2, 0.36], [0.05, 0.34, 0.46], land + 0.6),
      ground = mixed([0.16, 0.34, 0.07], [0.5, 0.4, 0.16], rise(0.2, 0.7, land));
    return mixed(mixed(sea, ground, rise(0.02, 0.12, land)), DYE.ivory, rise(0.76, 0.84, ice + 0.05 * rough(u, v, 4)));
  });
const great = (): Mesh =>
  painted(GREAT, 28, (_, v) => {
    const band = Math.sin(v * 31) * 0.5 + Math.sin(v * 17 + 1) * 0.5;
    return mixed([0.62, 0.36, 0.15], [0.92, 0.78, 0.5], 0.5 + 0.6 * band);
  });
/** The ring of the great one: broad and thin, with a gap in it. */
const hoop = (): Mesh => {
  const band = (from: number, to: number, dye: Dye) =>
    metalled(
      lathed(
        [
          [from, 0.05],
          [from, -0.05],
          [to, -0.05],
          [to, 0.05],
          [from, 0.05],
        ],
        2,
        44,
      ),
      dye,
      0.8,
    );
  return mergeMeshes([band(1.55, 1.75, [0.7, 0.42, 0.18]), band(1.82, 2.15, DYE.gold)]);
};
/** How far off the second its moon is. */
const MOON = 1.85;
/** How far each leans from upright. */
const LEAN = [0.1, 0.41, 0.52] as const;

export const draw: Toymaker = (box, last) => {
  const { set, part, show, pose, shine } = box,
    drive = shafts(box, 0.9, 1.9, 6.6);
  set(MATT, night());
  set(
    VARNISH,
    stars(),
    hoopOfHours(),
    // a line for each to go by, inlaid
    ...WORLDS.map(({ out }) =>
      metalled(
        lathed(
          [
            [out + 0.08, bowled(out) - 0.02],
            [out + 0.05, bowled(out) + 0.06],
            [out - 0.05, bowled(out) + 0.06],
            [out - 0.08, bowled(out) - 0.02],
          ],
          2,
          72,
        ),
        DYE.gold,
        0.9,
      ),
    ),
    stand(),
    shifted(sun(), 0, 0, SUN_Z),
  );
  const arms = WORLDS.map((_, i) => part(arm(i), VARNISH)),
    worlds = [small(), earth(), great()].map((mesh) => part(mesh, VARNISH)),
    ring = part(hoop(), VARNISH),
    moon = part(
      mergeMeshes([
        dyed(ball(0.36, 0.36, 0.36, 14), DYE.ivory),
        metalled(
          limb(
            [
              [-MOON, 0, 0],
              [-1, 0, -0.3],
              [0, 0, -0.2],
            ],
            0.06,
            5,
          ),
          DYE.brass,
        ),
      ]),
      VARNISH,
    ),
    // the light is behind the sun, and is seen between its rays
    glow = part(lamp(), PAINT.lamp, 1, true);

  return (toy) => {
    drive(toy);
    shine(glow, 0, 0, SUN_Z - 0.72, 2.45, SUN, 0.05 + 2.6 * toy.lamps);
    for (let i = 0; i < WORLDS.length; i++) {
      // the inner go round the quicker, and the outermost by the other dial, where there is another
      const { out, z } = WORLDS[i],
        turned = toy.turned[i === 2 ? last : 0],
        a = turned * (3 - i) + i * 2.2 + 0.6,
        x = out * Math.cos(a),
        y = out * Math.sin(a);
      show(arms[i], 0, 0, 0, a);
      pose(worlds[i], x, y, z, LEAN[i], 0, turned * 5);
      if (i === 2) pose(ring, x, y, z, LEAN[2], 0.2);
      if (i === 1) {
        const about = toy.turned[0] * 7;
        show(moon, x + MOON * Math.cos(about), y + MOON * Math.sin(about), z, about);
      }
    }
  };
};
