/**
 * A butterfly on a flower: a wind-up toy of enamelled tin, with a body turned
 * and painted. Each wing is hinged along its own side of the body.
 *
 * The shaft comes in to a barrel over its head, and out of that come two little
 * cranks, one to a wing and each by a dial of its own where there are two. A
 * brass rod goes from the pin of each crank out to a lug on the front edge of
 * its wing, and pushes that up and draws it down again, once to a beat. The
 * beat is the bottom of the stroke, when the wings are spread. What is pale on
 * the wings is glass, with a lamp behind it.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, SURFACE_VERTEX, type Mesh } from 'artshape-render/mesh/types';
import {
  ball,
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
  tipped,
  VARNISH,
  type Dye,
} from '../carve';
import { each, mirrored } from '../craft';
import type { Finish } from '../finishes';
import { shafts, tinged, type Toymaker } from './box';

const TAU = Math.PI * 2;

// ---- how it goes ----

/** Where the hinge of the wing on the right is: how far to the side, and how high. */
const HINGE = { x: 0.55, z: 2.95 } as const;
/** How far from flat each wing goes, as angles: a little below it, and as far over as leaves its tip under the plate. */
const LOW = -0.08,
  HIGH = 0.83;
/** The lug on a wing: how far out along it from the hinge, and how far up the plate. */
const LUG = { out: 3.5, y: 6.35 } as const;
/** The middle of the crank on the right. */
const CRANK = { x: 1.05, z: 1.15 } as const;
/** How far the crank's middle is from the lug where the wing is so far round. */
const reach = (angle: number) =>
  Math.hypot(HINGE.x + LUG.out * Math.cos(angle) - CRANK.x, HINGE.z + LUG.out * Math.sin(angle) - CRANK.z);
/** So how far out the pin of the crank is and how long its rod: the two in one line are the one end of the stroke, and folded are the other. */
const THROW = (reach(HIGH) - reach(LOW)) / 2,
  ROD = (reach(HIGH) + reach(LOW)) / 2;
/** Which way the pin is from the crank's middle at the bottom of the stroke: straight away from the lug. */
const FIRST =
  Math.atan2(HINGE.z + LUG.out * Math.sin(LOW) - CRANK.z, HINGE.x + LUG.out * Math.cos(LOW) - CRANK.x) + Math.PI;
/** How far round a wing is by where the pin of its crank is: the third corner of the pin, the hinge and the lug. */
function lifted(turn: number): number {
  const x = CRANK.x + THROW * Math.cos(turn) - HINGE.x,
    z = CRANK.z + THROW * Math.sin(turn) - HINGE.z,
    far = Math.hypot(x, z),
    c = (LUG.out ** 2 + far ** 2 - ROD ** 2) / (2 * LUG.out * far);
  return Math.atan2(z, x) + Math.acos(Math.min(1, Math.max(-1, c)));
}

// ---- its wings ----

const BLACK: Dye = [0.03, 0.013, 0.008],
  ORANGE: Dye = [0.92, 0.1, 0.004],
  AMBER: Dye = [1, 0.27, 0.01];
/** Enamel over tin, a little of whose light is its own: how much is written each frame. */
const ENAMEL: Finish = {
  albedo: [0.5, 0.5, 0.5],
  roughness: 0.7,
  surface: { coat: 0.16, coatRoughness: 0.42, glow: 1 },
  solid: true,
};

/** Half a wing: where all of it spreads from, and the end of each rib of it round its edge, on the plate and from the hinge. */
interface Leaf {
  readonly root: Vec2;
  readonly ribs: readonly Vec2[];
  readonly z: number;
  /** The great spot on it, and how large that is. */
  readonly eye: Vec3;
}
const FORE: Leaf = {
  root: [0.1, 1.1],
  ribs: [
    [0.1, 2.3],
    [2.9, 5.4],
    [5.2, 7.1],
    [6.9, 6.3],
    [7.5, 4.3],
    [6.9, 2.2],
    [0.2, 0.2],
  ],
  z: 0.25,
  eye: [4.9, 4.55, 0.85],
};
const HIND: Leaf = {
  root: [0.1, -0.4],
  ribs: [
    [0.2, 0.5],
    [6.2, 1.1],
    [7.1, -1.1],
    [6.6, -3.6],
    [5, -5.8],
    [2.9, -6.5],
    [1.3, -4.6],
    [0.1, -1.6],
  ],
  z: -0.05,
  eye: [4.4, -2.6, 0.85],
};
/** How high a wing is over its hinge, so far out: it is arched. */
const arched = (x: number) => 1.15 * Math.sin((Math.min(1, x / 7.6) ** 0.8 * Math.PI) / 1.05);
/** A place on the edge, so far along it, in ribs. */
function edge({ ribs }: Leaf, s: number): Vec2 {
  const n = ribs.length - 1,
    i = Math.max(0, Math.min(n - 1, Math.floor(s))),
    t = s - i,
    [a, b, c, d] = [ribs[Math.max(0, i - 1)], ribs[i], ribs[i + 1], ribs[Math.min(n, i + 2)]];
  return [0, 1].map(
    (k) =>
      0.5 *
      (2 * b[k] +
        (c[k] - a[k]) * t +
        (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
        (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t),
  ) as [number, number];
}
/** How many strips are between one rib and the next; and how far out each step is, the last of which is its edge turned down. */
const BETWEEN = 6,
  STEPS = [0, 0.16, 0.34, 0.52, 0.7, 0.81, 0.835, 0.92, 0.98, 1, 1] as const;
function leaf(part: Leaf): Mesh {
  const cells = part.ribs.length - 1,
    last = STEPS.length - 1,
    /** One in the middle between two ribs, and nought on one. */
    mid = (u: number) => {
      const p = u * cells - Math.floor(u * cells);
      return 1 - (2 * p - 1) ** 2;
    };
  const out = (u: number, v: number) => {
    const at = v * last,
      i = Math.min(last - 1, Math.floor(at)),
      k = STEPS[i] + (STEPS[i + 1] - STEPS[i]) * (at - i),
      // the coloured part of each is round at its end, and the edge dips a little at each rib
      c = mid(Math.min(1 - 1e-9, Math.max(0, u)));
    return k * (1 - 0.035 * (1 - c)) - (i === 4 || i === 5 ? 0.06 * (1 - c) : 0);
  };
  const mesh = sheet(
    cells * BETWEEN,
    last,
    (u, v) => {
      const [x, y] = edge(part, (1 - u) * cells),
        k = out(1 - u, v),
        px = part.root[0] + (x - part.root[0]) * k,
        py = part.root[1] + (y - part.root[1]) * k,
        down = v > 1 - 0.5 / last ? 0.4 : 0;
      return [px, py, part.z + arched(px) + 0.13 * mid(1 - u) * Math.min(1, k * 2) - down];
    },
    (u, v) => {
      const at = Math.round(v * last),
        k = STEPS[at],
        a = 1 - u,
        c = mid(a);
      if (at >= 6 || a < 0.5 / cells / BETWEEN || a > 1 - 0.5 / cells / BETWEEN) return BLACK;
      // the ribs are fine where they are close together, or they would be all there is to see there
      return mixed(BLACK, mixed(AMBER, ORANGE, rise(0.25, 0.8, k)), Math.max(1 - rise(0.15, 0.75, k), rise(0, 0.4, c)));
    },
    { rough: 0.9, glow: 0.42 },
  );
  // what is black gives no light
  const s = mesh.surface!;
  for (let v = 0; v < s.length; v += SURFACE_VERTEX) if (s[v] < 0.3) s[v + 7] = 0;
  return mesh;
}
/** A round of glass that is let into a wing. */
const glass = (r: number): Mesh =>
  dyed(
    lathed(
      [
        [r, 0],
        [r * 0.8, r * 0.26],
        [r * 0.42, r * 0.42],
        [0, r * 0.46],
      ],
      2,
      18,
    ),
    [0.95, 0.95, 0.95],
    { glow: 0.7, rough: 0.8 },
  );
/** Laid on the arch of a wing, at a place on it. */
const onto = (mesh: Mesh, { z }: Leaf, x: number, y: number): Mesh =>
  shifted(tipped(mesh, 1, -Math.atan((arched(x + 0.05) - arched(x - 0.05)) / 0.1)), x, y, z + arched(x) + 0.12);
const wing = (): Mesh =>
  mergeMeshes([
    leaf(HIND),
    leaf(FORE),
    // a ring of black round each great spot
    ...[FORE, HIND].map((part) =>
      onto(
        dyed(
          lathed(
            [
              [part.eye[2] * 1.5, -0.1],
              [part.eye[2] * 1.42, 0.1],
              [part.eye[2] * 0.95, 0.16],
            ],
            2,
            22,
          ),
          BLACK,
          { rough: 0.9 },
        ),
        part,
        part.eye[0],
        part.eye[1],
      ),
    ),
    // the lug, out from the front edge of it to where the rod is
    metalled(
      limb(
        [
          [LUG.out - 0.3, LUG.y - 1.1, 0.95],
          [LUG.out - 0.05, LUG.y - 0.4, 0.4],
          [LUG.out, LUG.y + 0.3, 0],
        ],
        [0.3, 0.26, 0.24],
        7,
      ),
      DYE.brass,
      0.8,
    ),
  ]);
/** All that is glass in the wing: a great spot on each half of it, and a bead at the end of each of its colours. */
const spots = (): Mesh =>
  mergeMeshes(
    [FORE, HIND].flatMap((part) => {
      const { root, ribs, eye } = part;
      return [
        onto(glass(eye[2]), part, eye[0], eye[1]),
        ...Array.from({ length: ribs.length - 4 }, (_, i) => {
          const [x, y] = edge(part, i + 2.5),
            at = (k: 0 | 1) => root[k] + ([x, y][k] - root[k]) * 0.905;
          return onto(glass(0.36), part, at(0), at(1));
        }),
      ];
    }),
  );

// ---- its body ----

const FUR: Dye = [0.075, 0.032, 0.016],
  GILT: Dye = [0.86, 0.5, 0.12];
/** How many joints its tail has, and how far down each is. */
const JOINTS = 6,
  JOINT = 0.84;
function body(): Mesh {
  // turned in joints, each a little less than the last, with a hoop of gold round the thick of it
  const joints = Array.from({ length: JOINTS }, (_, i) => {
    const thick = 0.86 * Math.cos((i / JOINTS) * 1.15),
      at = (k: number, out: number): Vec2 => [thick * out, -JOINT * (i + k)],
      turned = (profile: Vec2[], dye: Dye) => dyed(lathed(profile, 1, 14), dye);
    return mergeMeshes([
      turned([at(1.06, 0.7), at(0.96, 0.84), at(0.72, 0.99)], FUR),
      turned([at(0.72, 0.99), at(0.5, 1.03), at(0.3, 0.99)], GILT),
      turned([at(0.3, 0.99), at(0.08, 0.84), at(-0.04, 0.7)], FUR),
    ]);
  });
  const tail = tipped(
    mergeMeshes([...joints, dyed(shifted(ball(0.36, 0.42, 0.36, 8), 0, -JOINT * JOINTS), FUR)]),
    0,
    0.07,
  );
  return shifted(
    mergeMeshes([
      tail,
      faded(
        dyed(shifted(ball(0.98, 1.5, 0.95, 16), 0, 1.35, 0.1), FUR, { rough: 1.5 }),
        2,
        0,
        1,
        FUR,
        [0.3, 0.12, 0.03],
      ),
      dyed(shifted(ball(0.74, 0.7, 0.72, 14), 0, 3.05, 0.15), FUR),
      ...[-1, 1].flatMap((s) => [
        dyed(shifted(ball(0.4, 0.44, 0.42, 10), s * 0.52, 3.3, 0.42), DYE.ink, { rough: 0.5 }),
        dyed(
          limb(
            [
              [s * 0.25, 3.6, 0.5],
              [s * 0.55, 4.6, 1.2],
              [s * 1.5, 5.6, 1.5],
            ],
            [0.13, 0.1, 0.12],
            5,
          ),
          BLACK,
        ),
        dyed(shifted(ball(0.28, 0.32, 0.26, 8), s * 1.62, 5.68, 1.5), GILT),
      ]),
    ]),
    0,
    0,
    HINGE.z,
  );
}

// ---- what drives it ----

/** The barrel that the shafts come into and the cranks out of: how far up the plate its middle is, and how thick it is. */
const GEARS = 8.2,
  BARREL = 1.05;
const gears = (): Mesh => {
  const hoop = (x: number) =>
    metalled(
      shifted(
        lathed(
          [
            [BARREL - 0.1, -0.24],
            [BARREL + 0.12, -0.2],
            [BARREL + 0.12, 0.2],
            [BARREL - 0.1, 0.24],
          ],
          0,
          20,
        ),
        x,
        GEARS,
        CRANK.z,
      ),
      DYE.brass,
      0.8,
    );
  return mergeMeshes([
    shifted(
      dyed(
        lathed(
          [
            [0, -2.5],
            [0.6, -2.45],
            [BARREL - 0.08, -2.2],
            [BARREL, 0],
            [BARREL - 0.08, 2.2],
            [0.6, 2.45],
            [0, 2.5],
          ],
          0,
          20,
        ),
        [0.27, 0.115, 0.04],
        { rough: 1.3 },
      ),
      0,
      GEARS,
      CRANK.z,
    ),
    ...[-2, -CRANK.x, CRANK.x, 2].map(hoop),
  ]);
};
/** A crank, along y about nought, with its pin out along x where the rods are. */
const crank = (): Mesh =>
  mergeMeshes([
    metalled(
      limb(
        [
          [0, GEARS - 0.8, 0],
          [0, LUG.y + 0.75, 0],
        ],
        0.26,
        8,
      ),
      DYE.steel,
    ),
    metalled(
      shifted(
        lathed(
          [
            [0, 0],
            [THROW + 0.35, 0],
            [THROW + 0.35, 0.28],
            [0, 0.28],
          ],
          1,
          18,
        ),
        0,
        LUG.y + 0.5,
      ),
      DYE.steel,
      0.9,
    ),
    metalled(
      limb(
        [
          [THROW, LUG.y + 0.5, 0],
          [THROW, LUG.y - 0.25, 0],
        ],
        0.2,
        7,
      ),
      DYE.brass,
    ),
  ]);
/** The rod from a crank to its wing, along x from nought, with an eye at each end. */
const rod = (): Mesh => {
  const eye = (x: number) =>
    shifted(
      lathed(
        [
          [0, -0.22],
          [0.46, -0.22],
          [0.46, 0.22],
          [0, 0.22],
        ],
        1,
        12,
      ),
      x,
      0,
    );
  return metalled(
    mergeMeshes([
      limb(
        [
          [0, 0, 0],
          [ROD, 0, 0],
        ],
        0.24,
        7,
      ),
      eye(0),
      eye(ROD),
    ]),
    DYE.brass,
    0.7,
  );
};

// ---- what it is on ----

const DUSK: Dye = [0.012, 0.045, 0.034],
  NIGHT: Dye = [0.004, 0.014, 0.012];
/** How much further down the plate the well is for each unit it is higher: it is cut aslant, for the eye. */
const ASLANT = 0.153;
/** The green dark that it is all in, which goes up the side of the well. */
function shade(): Mesh {
  const mesh = lathed(
    [
      [9.9, 7.4],
      [9.85, 5],
      [9.55, 3],
      [8.9, 1.5],
      [7.8, 0.55],
      [6.2, 0.1],
      [0.01, 0.05],
    ],
    2,
    48,
  );
  faded(dyed(mesh, DUSK), 2, 0, 6, DUSK, NIGHT);
  const p = mesh.positions;
  for (let i = 0; i < p.length; i += 3) p[i + 1] -= ASLANT * p[i + 2];
  return mesh;
}
/** A petal or a leaf, out along y from nought: so long and so wide, cupped along its middle, and turned up at the end by `lift`. */
const blade = (long: number, wide: number, lift: number, dye: (u: number, v: number) => Dye): Mesh =>
  sheet(
    6,
    8,
    (u, v) => {
      const s = 2 * u - 1,
        w = (wide / 2) * Math.sin(Math.PI * Math.min(1, 0.08 + 0.92 * v) ** 0.8) ** 0.75;
      return [w * s, long * v, 0.35 * s * s + lift * v * v + 0.1 * Math.cos(s * 9) * v];
    },
    (u, v) => dye(Math.abs(2 * u - 1), v),
    { rough: 1.2 },
  );
const PETALS = 9;
const LILAC: Dye = [0.34, 0.17, 0.4],
  PLUM: Dye = [0.12, 0.03, 0.15];
const flower = (): Mesh =>
  mergeMeshes([
    each(PETALS, (i) =>
      tipped(
        shifted(
          blade(5.6, 3.6, 0.5, (s, v) => mixed(PLUM, LILAC, rise(0.2, 0.95, v) * (0.7 + 0.3 * s))),
          0,
          1.2,
          0.75 + (i % 2) * 0.22,
        ),
        2,
        (i / PETALS) * TAU + 0.2,
      ),
    ),
    dyed(shifted(ball(1.9, 1.9, 0.9, 18), 0, 0, 0.9), [0.6, 0.34, 0.06]),
  ]);
const leaves = (): Mesh =>
  mergeMeshes(
    [0.5, 1.6, 2.7, 3.9, 5.1].map((a) =>
      tipped(
        shifted(
          blade(5, 3.4, 1.4, (s, v) =>
            mixed([0.02, 0.065, 0.025], [0.08, 0.2, 0.05], rise(0.1, 0.6, s) * 0.8 + 0.2 * v),
          ),
          0,
          4,
          0.35,
        ),
        2,
        a,
      ),
    ),
  );

/** How far up the plate all of it is from where it is made: what is deep is seen low. */
const UP = 0.35;

export const draw: Toymaker = (box, last) => {
  const { set, part, pose } = box,
    drive = shafts(box, 1.1, GEARS - 0.4, 8.6),
    // the shaft that comes in further to the right has the right wing
    right = Math.cos(box.shafts[last]) > Math.cos(box.shafts[0]) ? last : 0,
    left = right ? 0 : last;
  set(MATT, shade(), shifted(mergeMeshes([leaves(), flower()]), 0, UP));
  set(VARNISH, shifted(mergeMeshes([gears(), body()]), 0, UP));
  const sides = (mesh: Mesh) => [mesh, mirrored(mergeMeshes([mesh]))].map((one) => part(one, ENAMEL, 1, true)),
    wings = sides(wing()),
    lamps = sides(spots()),
    cranks = part(crank(), VARNISH, 2),
    rods = part(rod(), VARNISH, 2);

  return (toy) => {
    const lit = toy.lamps;
    drive(toy);
    for (let i = 0; i < 2; i++) {
      const side = i ? -1 : 1,
        turn = FIRST - TAU * toy.beat(i ? left : right),
        up = lifted(turn),
        // where the pin is, and the lug
        px = CRANK.x + THROW * Math.cos(turn),
        pz = CRANK.z + THROW * Math.sin(turn),
        lx = HINGE.x + LUG.out * Math.cos(up),
        lz = HINGE.z + LUG.out * Math.sin(up),
        body = 0.5 + 0.4 * lit,
        k = 0.11 + 1.25 * lit;
      tinged(wings[i], body, body, body);
      pose(wings[i], side * HINGE.x, UP, HINGE.z, 0, -side * up);
      tinged(lamps[i], k, k * (0.85 - 0.25 * lit), k * (0.6 - 0.42 * lit));
      pose(lamps[i], side * HINGE.x, UP, HINGE.z, 0, -side * up);
      pose(cranks, side * CRANK.x, UP, CRANK.z, 0, i ? turn - Math.PI : -turn);
      pose(rods, side * px, LUG.y + UP, pz, 0, -Math.atan2(lz - pz, side * (lx - px)));
    }
  };
};
