/**
 * Two fat goldfish in a stone pond, an orange one and a white one with a red cap, seen from above. Each is carried round by
 * a brass arm from a post in the middle, as they are in a clockwork pond: the shafts come in under the rim and along the
 * bottom to the foot of the post, the arms are on two sleeves that go round it, the one inside the other, and a light is in
 * a bowl on the top of it. The orange one goes round the outside by the first dial, and the white one inside that by the second. Where
 * there is only the one dial there is only the orange one, and it has the pond to itself.
 *
 * Each swims with its nose the way it should go, so that one that is wrong is seen to go backwards, and beats its tail once
 * to a beat. Lit, there is a light in the bowl and in the heart of each flower, and a ring goes out over the water from each of the fish as it beats.
 */
import type { Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, SURFACE_VERTEX, type Mesh } from 'artshape-render/mesh/types';
import {
  ball,
  dabbed,
  darker,
  DYE,
  dyed,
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
import { each, lamp, PAINT, SPRAY, WARM } from '../craft';
import { finished } from '../finishes';
import { part as share } from '../toy';
import { shafts, type Toymaker } from './box';

const TAU = Math.PI * 2;

/** Painted by where on it each place is, and which way that faces. */
function painted(mesh: Mesh, dye: (at: Vec3, faces: Vec3) => Dye): Mesh {
  if (!mesh.surface) dyed(mesh, DYE.ivory);
  const { positions: p, normals: n } = mesh,
    s = mesh.surface!;
  for (let v = 0; v < p.length; v += 3) {
    const to = dye([p[v], p[v + 1], p[v + 2]], [n[v], n[v + 1], n[v + 2]]);
    for (let i = 0; i < 3; i++) s[(v / 3) * SURFACE_VERTEX + i] = to[i] * 2;
  }
  return mesh;
}
/** From nought to one, and always the same for the same number. */
const uneven = (i: number) => (i * 0.618034) % 1;

// ---- the pond ----

/** How far out the water goes, how high the bottom of it is, and how high the pads lie. */
const EDGE = 7.75,
  BED = 0.5,
  AFLOAT = 7.2;
const SHALLOW: Dye = [0.012, 0.14, 0.155],
  DEEP: Dye = [0.003, 0.03, 0.05];
/** The bottom, which comes up to its side in a round, and the pebbles on it. */
const bed = (): Mesh =>
  mergeMeshes([
    painted(
      lathed(
        [
          [EDGE + 0.1, 4.6],
          [EDGE, 3],
          [EDGE - 0.4, 1.5],
          [EDGE - 1.3, BED + 0.25],
          [EDGE - 2.6, BED],
          [3.4, BED],
          [1.6, BED],
          [0, BED],
        ],
        2,
        44,
      ),
      ([x, y, z]) => mixed(mixed(SHALLOW, DEEP, rise(1, 7.4, Math.hypot(x, y))), [0.05, 0.11, 0.08], rise(1.5, 4.5, z)),
    ),
    each(16, (i) => {
      const a = i * 2.39996 + 0.4,
        r = 2.6 + 4.2 * uneven(i * 3 + 1),
        size = 0.26 + 0.34 * uneven(i);
      return dyed(
        shifted(tipped(ball(size * 1.3, size, size * 0.55, 8), 2, i), r * Math.cos(a), r * Math.sin(a), BED + 0.1),
        mixed([0.05, 0.13, 0.13], [0.26, 0.3, 0.24], uneven(i * 5 + 2)),
        { rough: 1.6 },
      );
    }),
  ]);
/** The rim, of stones laid in a round: each rounded over, no two of a colour, with moss in the joints. */
const STONES = 15;
const rim = (): Mesh =>
  each(STONES, (i) => {
    const from = (i / STONES) * TAU,
      wide = TAU / STONES,
      proud = 0.35 * uneven(i * 2 + 1),
      stain = mixed([0.27, 0.25, 0.21], [0.5, 0.45, 0.37], uneven(i * 3));
    return sheet(
      6,
      7,
      (u, v) => {
        // in at its joints, and round from down the side of the pond to under the frame
        const pinch = 1 - 0.55 * Math.abs(2 * u - 1) ** 4,
          b = v * 2.2,
          r = EDGE + 0.05 + 1.5 * (1 - Math.cos(b)) + 0.12 * (1 - pinch) - 0.2 * proud,
          a = from + wide * (1 - u);
        return [r * Math.cos(a), r * Math.sin(a), 4.2 + (2 + proud) * Math.sin(Math.min(b, 1.75)) * pinch];
      },
      (u, v) => mixed(darker(stain, 0.45 + 0.55 * v), [0.07, 0.13, 0.035], rise(0.62, 1, Math.abs(2 * u - 1)) * 0.85),
      { rough: 1.8 },
    );
  });

/** A lily pad, a shallow dish with a notch in it: where it is, how large, and which way the notch is. */
const PADS: readonly (readonly [number, number, number, number])[] = [
  [-3.6, 6.2, 1.95, 5],
  [4.5, -5.9, 1.95, 2],
  [-6.4, -3.4, 1.4, 0.4],
];
const pad = ([x, y, r, way]: (typeof PADS)[number], i: number): Mesh =>
  shifted(
    sheet(
      26,
      4,
      (u, v) => {
        const a = way + 0.24 + (1 - u) * (TAU - 0.48),
          out = r * (0.06 + 0.94 * v) * (1 + 0.03 * Math.sin(a * 5 + i));
        return [out * Math.cos(a), out * Math.sin(a), 0.32 * v ** 5 + 0.05 * Math.sin(a * 3 + i) * v];
      },
      (u, v) => {
        const vein = Math.abs(((u * 9) % 1) - 0.5) < 0.12 && v < 0.95;
        return v > 0.95
          ? [0.36, 0.5, 0.14]
          : mixed([0.05, 0.24, 0.07], vein ? [0.22, 0.46, 0.13] : [0.1, 0.33, 0.08], v);
      },
      { rough: 1.1 },
    ),
    x,
    y,
    AFLOAT - 0.35 * i * 0.3,
  );
/** Where the flowers are and how large: by two of the pads. */
const FLOWERS: readonly (readonly [number, number, number, number])[] = [
  [4.9, -5.6, AFLOAT + 0.1, 1.75],
  [-3.9, 6.3, AFLOAT + 0.1, 1.55],
];
const lotus = ([x, y, z, r]: (typeof FLOWERS)[number], n: number): Mesh => {
  const ring = (petals: number, long: number, open: number, dye: Dye, turn: number) =>
    each(petals, (i) =>
      tipped(
        sheet(
          4,
          6,
          (u, v) => {
            const wide = long * 0.3 * Math.sin(Math.PI * (0.06 + 0.94 * v) ** 0.85) ** 0.85,
              w = (0.5 - u) * 2;
            // out, and up at its end, and hollow along its length
            return [
              long * (0.12 + 0.88 * v) * Math.cos(open * v * v),
              wide * w,
              long * (0.12 + 0.88 * v) * Math.sin(open * v * v) + 0.16 * long * w * w,
            ];
          },
          (u, v) => darker(mixed([0.95, 0.8, 0.74], dye, rise(0.25, 1, v)), 0.8 + 0.2 * Math.sin(Math.PI * u)),
          { rough: 1.2 },
        ),
        2,
        turn + (i / petals) * TAU,
      ),
    );
  const pink: Dye = [0.86, 0.13, 0.27];
  return shifted(
    mergeMeshes([ring(8, r, 0.35, pink, n), ring(6, r * 0.7, 0.85, mixed(pink, [0.95, 0.6, 0.6], 0.6), n + 0.39)]),
    x,
    y,
    z,
  );
};
/** The post in the middle: the foot of it that the shafts go under, and the brass bowl on its head that a light is in. */
const post = (): Mesh =>
  mergeMeshes([
    dyed(
      lathed(
        [
          [1.35, BED],
          [1.3, BED + 0.8],
          [1.05, BED + 1.05],
          [0.6, BED + 1.15],
        ],
        2,
        24,
      ),
      darker(DYE.stone, 0.5),
    ),
    metalled(
      lathed(
        [
          [0.5, BED + 1],
          [0.4, 5.9],
          [0.95, 6.3],
          [1.2, 6.75],
          [1.16, 6.9],
          [1, 6.86],
          [0.8, 6.5],
          [0, 6.35],
        ],
        2,
        20,
      ),
      DYE.brass,
      0.8,
    ),
  ]);
/** What there is to light: where each is, and how large. The first is the post's. */
const HEARTS: readonly (readonly [number, number, number, number])[] = [
  [0, 0, 6.45, 0.78],
  ...FLOWERS.map(([x, y, z, r]) => [x, y, z + 0.2 * r, 0.31 * r] as const),
];

// ---- the fish ----

interface Coat {
  readonly back: Dye;
  readonly side: Dye;
  readonly belly: Dye;
  readonly fin: Dye;
  readonly hem: Dye;
  /** Where it is marked, and how large a mark. */
  readonly marks: readonly (readonly [Vec3, number])[];
  readonly mark: Dye;
}
const COATS: readonly [Coat, Coat] = [
  {
    back: [0.72, 0.11, 0.012],
    side: [0.95, 0.3, 0.025],
    belly: [0.95, 0.62, 0.25],
    fin: [0.9, 0.25, 0.03],
    hem: [0.95, 0.66, 0.34],
    marks: [],
    mark: DYE.ink,
  },
  {
    back: [0.96, 0.92, 0.84],
    side: [0.95, 0.9, 0.82],
    belly: [0.9, 0.78, 0.68],
    fin: [0.95, 0.86, 0.78],
    hem: [0.9, 0.34, 0.2],
    marks: [
      [[1, 0, 0.9], 1.05],
      [[-0.75, 0.55, 0.8], 0.85],
    ],
    mark: [0.8, 0.05, 0.02],
  },
];
/** A fin, a fan of so many rays from nought along x: how long it is, how wide it opens, and how deep the notch in its end is. */
const fan = (long: number, open: number, notch: number, rays: number, { fin, hem }: Coat, drape: number): Mesh =>
  sheet(
    rays * 2,
    5,
    (u, v) => {
      const w = 1 - 2 * u,
        a = w * open,
        reach = long * v * (1 - notch * Math.max(0, 1 - Math.abs(w)) ** 1.5) * (1 - 0.18 * w * w),
        fold = Math.cos(u * rays * TAU) * 0.11 * v;
      return [-reach * Math.cos(a), -reach * Math.sin(a), fold - drape * v * v];
    },
    (u, v) => darker(mixed(fin, hem, v * v), 0.78 + 0.22 * Math.cos(u * rays * TAU)),
    { rough: 1.6 },
  );
/** Its head and body, with its nose along x, and all that does not bend. */
function fore(coat: Coat): Mesh {
  const hide = (mesh: Mesh) => {
    painted(dyed(mesh, coat.side, { rough: 0.95 }), (_, [, , up]) =>
      mixed(mixed(coat.belly, coat.side, rise(-0.3, 0.35, up)), coat.back, rise(0.55, 1, up)),
    );
    for (const [at, r] of coat.marks) dabbed(dabbed(mesh, at, r, coat.mark), at, r, coat.mark);
    return mesh;
  };
  const both = (make: (s: number) => Mesh[]) => [...make(1), ...make(-1)];
  return mergeMeshes([
    hide(
      sized(
        limb(
          [
            [1.75, 0, 0],
            [1.1, 0, 0],
            [0.3, 0, 0],
            [-0.6, 0, 0],
            [-1.5, 0, 0],
          ],
          [0.55, 0.98, 1.2, 1.12, 0.72],
          18,
        ),
        1,
        1,
        0.92,
      ),
    ),
    ...both((s) => [
      // eyes that stand out from its head, each with a ring of gold
      hide(shifted(ball(0.44, 0.44, 0.44, 12), 1.35, 0.92 * s, 0.35)),
      metalled(shifted(ball(0.34, 0.34, 0.34, 12), 1.42, 1.02 * s, 0.5), DYE.gold, 0.8),
      dyed(shifted(ball(0.27, 0.27, 0.27, 12), 1.46, 1.09 * s, 0.59), DYE.ink, { rough: 0.6 }),
      shifted(tipped(fan(1.75, 0.62, 0.1, 4, coat, 0.35), 2, -0.95 * s), 0.45, 0.85 * s, -0.1),
    ]),
    // the fin along its back, which leans over
    sheet(
      10,
      3,
      (u, v) => {
        const x = 0.75 - 2.1 * u,
          tall = 0.75 * Math.sin(Math.PI * (0.15 + 0.8 * u) ** 0.7);
        return [x - 0.55 * v, 0.42 * v * v * tall, 1.0 - 0.32 * (u - 0.35) ** 2 + tall * v];
      },
      (u, v) => darker(mixed(coat.fin, coat.hem, v), 0.8 + 0.2 * Math.cos(u * 5 * TAU)),
      { rough: 1.1 },
    ),
  ]);
}
/** What is behind that, down to its tail, from where it bends. */
const aft = (coat: Coat): Mesh =>
  painted(
    sized(
      limb(
        [
          [0.5, 0, 0],
          [-0.3, 0, 0],
          [-1.15, 0, 0],
        ],
        [0.82, 0.68, 0.3],
        14,
      ),
      1,
      1,
      0.92,
    ),
    (_, [, , up]) => mixed(mixed(coat.belly, coat.side, rise(-0.3, 0.35, up)), coat.back, rise(0.55, 1, up)),
  );
/** Its veil: two wide lobes, and two that are smaller under them. */
const veil = (coat: Coat): Mesh =>
  mergeMeshes([
    shifted(fan(3, 0.95, 0.42, 7, coat, 0.3), 0.15, 0, 0.12),
    shifted(fan(2.1, 0.6, 0.3, 4, coat, 0.35), 0.1, 0, -0.1),
  ]);

/** How far out each swims, how large it is, how high, and how high its arm is on the post; and the one that swims alone. */
interface Swim {
  readonly r: number;
  readonly size: number;
  readonly z: number;
  readonly arm: number;
}
const TWO: readonly Swim[] = [
    { r: 5.4, size: 1.22, z: 4.3, arm: 2 },
    { r: 2.9, size: 0.96, z: 4.7, arm: 3.1 },
  ],
  ONE: readonly Swim[] = [{ r: 4.5, size: 1.45, z: 4.3, arm: 2 }];
/** An arm along x: its sleeve on the post, and out and up to what it carries. */
const arm = ({ r, size, z, arm: at }: Swim): Mesh =>
  metalled(
    mergeMeshes([
      shifted(
        lathed(
          [
            [0.75, 0],
            [0.85, 0.12],
            [0.85, 0.55],
            [0.7, 0.68],
            [0.45, 0.68],
          ],
          2,
          16,
        ),
        0,
        0,
        at - 0.3,
      ),
      limb(
        [
          [0.6, 0, at],
          [r * 0.6, 0, at],
          [r * 0.95, 0, at + 0.2],
          [r, 0, z - size * 0.8],
        ],
        0.17,
        7,
      ),
    ]),
    DYE.brass,
    0.8,
  );

export const draw: Toymaker = (box, last) => {
  const { set, part, show, shine } = box,
    drive = shafts(box, BED + 0.2, 1.2, 7.5),
    swims = last ? TWO : ONE;
  set(MATT, bed(), rim(), ...FLOWERS.map(lotus));
  set(VARNISH, post(), ...PADS.map(pad));
  const fishes = swims.map((swim, i) => ({
      ...swim,
      fore: part(fore(COATS[i]), VARNISH),
      aft: part(aft(COATS[i]), VARNISH),
      veil: part(veil(COATS[i]), VARNISH),
      arm: part(arm(swim), VARNISH),
    })),
    rings = part(
      finished(
        lathed(
          [
            [0.95, 0],
            [1, 0.03],
            [1.05, 0],
          ],
          2,
          40,
        ),
        1,
        1,
        1,
      ),
      PAINT.lamp,
      2,
      true,
    ),
    hearts = part(lamp(), PAINT.lamp, HEARTS.length, true);

  return (toy) => {
    drive(toy);
    for (let i = 0; i < fishes.length; i++) {
      const { r, size, z, fore, aft, veil, arm } = fishes[i],
        way = toy.facing[i],
        beat = toy.beat(i),
        a = toy.turned[i] + i * 2.6 + 0.7,
        // each part of it is further back round the ring, and swings the further and the later
        swing = Math.cos(beat * TAU),
        after = Math.cos(beat * TAU - 1),
        b = a - ((1.35 * size) / r) * way,
        c = a - ((2.45 * size) / r) * way,
        off = r - 0.18 * size * swing * way;
      show(arm, 0, 0, 0, a);
      show(fore, r * Math.cos(a), r * Math.sin(a), z, a + (Math.PI / 2) * way - 0.07 * swing, size);
      show(aft, r * Math.cos(b), r * Math.sin(b), z, b + (Math.PI / 2) * way + 0.2 * swing, size);
      show(veil, off * Math.cos(c), off * Math.sin(c), z, c + (Math.PI / 2) * way + 0.42 * after, size);
      const since = share(beat);
      if (toy.lamps === 1 && !toy.calm && since < 0.8) {
        // from where it was at the beat
        const from = a - ((since * TAU) / 4) * way;
        shine(rings, r * Math.cos(from), r * Math.sin(from), AFLOAT - 0.6, 0.8 + since * 3, SPRAY, 0.75 - 0.7 * since);
      }
    }
    for (let i = 0; i < HEARTS.length; i++) {
      const [x, y, z, size] = HEARTS[i];
      shine(hearts, x, y, z, size, WARM, 0.18 + 2.9 * toy.lamps);
    }
  };
};
