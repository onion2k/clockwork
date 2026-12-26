/**
 * A cuckoo and its door: the spring lifts the door, and the last wheel puts the bird out through it.
 *
 * It is a clock house of the Black Forest with its front left open, as a doll's house is, and the wall that the door is in
 * stands aslant, as the sides of a stage do: so the door has a face to it, and the bird that comes up to it is on our side.
 *
 * The red rod goes straight up beside the house to a lever on the end of the door's own hinge, and lifts it. It only
 * pushes: a door that is let go comes down by its weight, until it is shut or is on something's back. The blue rod goes in
 * under the house and up behind, and draws up a plate that has a slot in it aslant; what is in the slot is a pin of the lazy
 * tongs, which is put along by it, and the tongs put the bird out eight times as far. The plate hangs by two springs, which are
 * drawn out where the bird is held in and the rod goes on.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, SURFACE_VERTEX, type Mesh } from 'artshape-render/mesh/types';
import {
  ball,
  blocked,
  carved,
  dabbed,
  darker,
  DYE,
  dyed,
  faded,
  GRAIN,
  lathed,
  limb,
  MATT,
  metalled,
  mixed,
  oval,
  shaded,
  sheet,
  shifted,
  sized,
  tipped,
  VARNISH,
  type Dye,
} from '../carve';
import { each, lamp, PAINT, ring, through } from '../craft';
import { finished } from '../finishes';
import { AXLES } from '../level';
import type { Colour, Pool } from '../pool';
import { STAGE } from '../stage';
import { floorAt, ROD, THROW, type Boards, type Play } from './boards';

const TAU = Math.PI * 2;
const STAR: Colour = [1, 0.85, 0.35],
  FLAME: Colour = [1, 0.62, 0.22];

// ---- where it all is ----

/** The near end of the door's hinge, and how far round from the line of sight its wall stands. */
const HINGE: Vec3 = [9.35, 6.3, 9.6],
  ASLANT = (35 * Math.PI) / 180,
  [COS, SIN] = [Math.cos(ASLANT), Math.sin(ASLANT)],
  /** What is made to face us is turned by this to face into the room from that wall. */
  FACING = ASLANT - Math.PI / 2;
/** How long the door is under its hinge, how far its inner face is from that, and where along the wall it begins and ends. */
const DOOR = { long: 6.9, face: 0.45, from: 0.75, to: 7.7 };
/** How long the lever is that the red rod is under, and how thick the roller on the end of it. */
const HORN = 2.4,
  ROLLER = 0.45;
/** How far up the door is swung with its rod lifted by so much. */
const swung = (lifted: number) => Math.PI / 4 + Math.asin((THROW * (lifted - 0.5)) / HORN);

/** How far out the bird is where its beak meets a shut door. */
const MEETS = 0.33;
/** How deep in the well the bird is, how high as it meets the door, how far down it goes for each unit out, and which way it looks. */
const BIRD = { z: 6.1, y: 2.1, falls: Math.tan((8 * Math.PI) / 180), yaw: -0.2 },
  /** Its beak's end, from its middle; and where it is with the door shut, and all the way out. */
  BEAK: Vec3 = [4.35, 1.2, 0],
  TIP: Vec3 = [BEAK[0] * Math.cos(BIRD.yaw), BEAK[1], -BEAK[0] * Math.sin(BIRD.yaw)],
  AT_DOOR = HINGE[0] + ((HINGE[2] - BIRD.z - TIP[2]) * -SIN - DOOR.face) / COS - TIP[0],
  OUT = 14.2,
  TRAVEL = (OUT - AT_DOOR) / (1 - MEETS);
const birdX = (out: number) => AT_DOOR + TRAVEL * (out - MEETS),
  birdY = (out: number) => BIRD.y - BIRD.falls * TRAVEL * (out - MEETS);

/** The tongs: how many times over they go, how long a bar is, how far apart its crossings are at the least, and how deep they are. */
const TONGS = { times: 8, bar: 3.05, shut: 0.48, z: 3.8, under: 0.15 },
  SLOPE = -Math.atan(BIRD.falls),
  /** How far the crossings go apart from the one end to the other, and the pin with the first of them. */
  STEP = TRAVEL / Math.cos(SLOPE) / TONGS.times,
  ROOT = birdX(0) - TONGS.times * TONGS.shut * Math.cos(SLOPE),
  ROOT_Y = birdY(0) - TONGS.under - TONGS.times * TONGS.shut * Math.sin(SLOPE);
/** The plate with the slot: its middle with the bird in, how far from there its top is, and how far over that the rod's yoke is. */
const PLATE = {
  x: ROOT + (TONGS.shut + STEP / 2) * Math.cos(SLOPE),
  y: ROOT_Y + (TONGS.shut + STEP / 2) * Math.sin(SLOPE) - THROW / 2,
  half: 2.3,
  z: 2.5,
  slack: 0.75,
};
/** How many turns there are to be seen of each of the two springs that it hangs by. */
const TURNS = 5;

/** The floor of the house, its ceiling, and the gable over them. */
const SILL = -1.8,
  CEILING = 8.2,
  LINTEL = 6.8,
  /** Where the two slopes of its roof would meet, how high up they are cut off by a third that faces us, and their eaves. */
  RIDGE: Vec2 = [-0.6, 15.2],
  HIP = 11.9,
  EAVES: readonly [Vec2, Vec2] = [
    [-11.7, 7.9],
    [10.1, 8.4],
  ];

// ---- ways of making that are this one's own ----

/** Something that is made to face us and stood in the wall of the door: x is along it to its near end, and y up from the hinge. */
const inWall = (mesh: Mesh): Mesh => shifted(tipped(mesh, 1, FACING), ...HINGE);
/** How much light of its own a thing gives, near a place. */
function lit(mesh: Mesh, [x, y, z]: Vec3, r: number, much: number): Mesh {
  const { positions: p } = mesh,
    s = mesh.surface!;
  for (let v = 0; v < p.length / 3; v++) {
    const far = Math.hypot(p[v * 3] - x, p[v * 3 + 1] - y, p[v * 3 + 2] - z) / r;
    if (far < 1) s[v * SURFACE_VERTEX + 7] += much * (1 - far * far) ** 2;
  }
  return mesh;
}
/** Painted by where each part of it is. */
function painted(mesh: Mesh, how: (x: number, y: number, z: number) => Dye): Mesh {
  dyed(mesh, DYE.ivory);
  const { positions: p } = mesh,
    s = mesh.surface!;
  for (let v = 0; v < p.length / 3; v++) {
    const dye = how(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]);
    for (let i = 0; i < 3; i++) s[v * SURFACE_VERTEX + i] = dye[i] * 2;
  }
  return mesh;
}
/** A feather, along x from its quill. */
const feather = (long: number, wide: number, dye: Dye): Mesh =>
  faded(
    carved(
      through(
        [
          [0, 0],
          [long * 0.22, -wide * 0.42],
          [long * 0.6, -wide * 0.4],
          [long, 0],
          [long * 0.6, wide * 0.4],
          [long * 0.22, wide * 0.42],
        ],
        2,
      ),
      0,
      0.45,
      { edge: 0.3, swell: 0.3, steps: 2 },
    ),
    0,
    0,
    long,
    darker(dye, 0.55),
    dye,
  );

/** How far out the edge of a carved leaf is at each place along it: in lobes, as an oak's is. */
const LOBES = [0.1, 0.62, 0.5, 1, 0.72, 0.86, 0.52, 0.5, 0];
/** A carved leaf, along x from its stalk: it is high along its rib and falls away to either side. */
function leaf(long: number, wide: number, dye: Dye): Mesh {
  const positions: number[] = [],
    normals: number[] = [],
    indices: number[] = [],
    n = LOBES.length;
  for (const side of [1, -1]) {
    const from = positions.length / 3;
    LOBES.forEach((lobe, i) => {
      const t = i / (n - 1),
        // each lobe is swept toward the tip
        edge = Math.min(1, t + (i & 1 ? 0.07 : 0)),
        rib = 0.12 + 0.5 * Math.sin(Math.PI * (0.15 + 0.85 * t));
      positions.push(long * t, 0, rib, long * edge, (side * wide * lobe) / 2, 0.06);
      normals.push(0, side * 0.35, 0.94, 0, side * 0.75, 0.66);
      if (!i) return;
      const [a, b, c, d] = [from + 2 * i - 2, from + 2 * i - 1, from + 2 * i + 1, from + 2 * i];
      if (side < 0) indices.push(a, b, c, a, c, d);
      else indices.push(a, c, b, a, d, c);
    });
  }
  return painted(
    finished(
      {
        positions: Float32Array.from(positions),
        normals: Float32Array.from(normals),
        uvs: new Float32Array((positions.length / 3) * 2),
        indices: Uint32Array.from(indices),
      },
      1,
      1,
    ),
    // the gilt is left along its rib, and the dirt at its stalk
    (x, _, z) => mixed(darker(dye, 0.4), mixed(dye, DYE.gold, z * 0.45), 0.35 + (0.8 * x) / long),
  );
}

// ---- what the bird is ----

const BLUE = DYE.blue,
  PALE: Dye = [0.3, 0.47, 0.8],
  DEEP: Dye = [0.03, 0.1, 0.4],
  BREAST: Dye = [0.86, 0.76, 0.55],
  ORANGE: Dye = [0.9, 0.42, 0.06];
/** Where its neck, its beak, its wing and its tail are joined to it: each from its middle, but the beak from its neck. */
const NECK: Vec3 = [1.35, 0.75, 0],
  JAW: Vec3 = [1.45, 0.3, 0],
  SHOULDER: Vec3 = [0.9, 0.85, 1.55],
  RUMP: Vec3 = [-1.95, 0.35, 0];

/** Its body: an egg laid on its side, blue over the back and barred under it, as a cuckoo is. */
const body = (): Mesh =>
  painted(
    sized(
      lathed(
        Array.from({ length: 19 }, (_, i): Vec2 => {
          const t = i / 18,
            // fuller at the breast than at the tail
            r = 1.95 * Math.sin(Math.PI * t ** 0.86) ** 0.72 * (0.8 + 0.25 * t);
          return [i % 18 ? r : 0, -2.5 + 4.9 * t];
        }),
        0,
        26,
      ),
      1,
      1,
      0.95,
    ),
    (x, y, z) => {
      const back = (y + 0.25 - 0.12 * Math.abs(z)) / 0.5,
        bar = Math.sin(x * 8.2) > 0.35 ? 0.42 : 1;
      return mixed(
        mixed(BREAST, darker(DYE.dusk, 1.6), bar < 1 && x < 1.7 ? 0.75 : 0),
        mixed(BLUE, DEEP, -x * 0.3),
        back,
      );
    },
  );
/** Its head, about its neck, with the upper half of its beak. */
const head = (): Mesh =>
  mergeMeshes([
    painted(shifted(ball(1.45, 1.4, 1.35, 20), 0.75, 0.55), (x, y) =>
      mixed(mixed(BREAST, PALE, 0.35), mixed(PALE, BLUE, (y + 0.1) / 1.1), (y - x * 0.35 + 0.75) / 0.5),
    ),
    // a tuft of three feathers
    ...[0, 1, 2].map((i) =>
      dyed(
        limb(
          [
            [0.5 - i * 0.35, 1.7 - i * 0.1, 0],
            [0.05 - i * 0.5, 2.35 - i * 0.28, 0],
            [-0.55 - i * 0.5, 2.5 - i * 0.42, 0],
          ],
          [0.26, 0.2, 0.08],
          6,
        ),
        i % 2 ? BLUE : DEEP,
      ),
    ),
    // the eye on our side: it is never seen from the other
    shifted(dyed(ball(0.56, 0.56, 0.3, 12), DYE.gold), 1.15, 0.85, 1.1),
    shifted(dyed(ball(0.46, 0.46, 0.3, 12), DYE.ivory), 1.18, 0.86, 1.2),
    shifted(dyed(ball(0.27, 0.29, 0.22, 12), DYE.ink, { rough: 0.4 }), 1.28, 0.87, 1.36),
    shifted(dyed(ball(0.09, 0.09, 0.08, 6), DYE.ivory, { glow: 0.5 }), 1.37, 1, 1.55),
    faded(
      limb(
        [
          [1.7, 0.5, 0],
          [2.4, 0.52, 0],
          [BEAK[0] - NECK[0], BEAK[1] - NECK[1], 0],
        ],
        [0.52, 0.34, 0.07],
        10,
      ),
      0,
      2,
      3,
      ORANGE,
      [0.5, 0.16, 0.02],
    ),
  ]);
/** The lower half of its beak, about where that is hinged. */
const jaw = (): Mesh =>
  dyed(
    limb(
      [
        [0.1, 0, 0],
        [0.8, -0.08, 0],
        [1.35, 0.02, 0],
      ],
      [0.42, 0.26, 0.07],
      8,
    ),
    darker(ORANGE, 0.8),
  );
/** A wing, hung from its shoulder and swept back: long feathers, short ones laid over them, and the down of its shoulder over those. */
const wing = (): Mesh =>
  mergeMeshes([
    ...Array.from({ length: 5 }, (_, i) =>
      shifted(
        tipped(feather(3 - i * 0.24, 1, i % 2 ? BLUE : DEEP), 2, Math.PI + 0.3 + i * 0.21),
        0.1,
        -0.2 - i * 0.12,
        0.1,
      ),
    ),
    ...Array.from({ length: 4 }, (_, i) =>
      shifted(
        tipped(feather(2 - i * 0.16, 0.95, mixed(BLUE, PALE, 0.45)), 2, Math.PI + 0.34 + i * 0.27),
        0.25,
        -0.1,
        0.32,
      ),
    ),
    shifted(dyed(ball(0.95, 0.75, 0.4, 14), mixed(BLUE, PALE, 0.75)), -0.1, -0.2, 0.45),
  ]);
/** Its tail, from the rump: three long feathers with a white end to each. */
const tail = (): Mesh =>
  each(3, (i) =>
    shifted(
      faded(
        tipped(feather(3.3 - Math.abs(i - 1) * 0.4, 1.1, DEEP), 2, Math.PI + (i - 1) * 0.2),
        0,
        -3.1,
        -2.4,
        DYE.ivory,
        i === 1 ? BLUE : DEEP,
        0.9,
      ),
      0.2,
      (1 - i) * 0.15,
      i * 0.18 - 0.2,
    ),
  );
/** What of the bird a door can come down on: how far from its middle, and how large. */
const ROUNDS: readonly (readonly [number, number, number])[] = [
  [BEAK[0], BEAK[1], 0.05],
  [NECK[0] + 0.75, NECK[1] + 0.6, 1.5],
  [0.9, 0.1, 1.65],
  [-0.2, 0.05, 1.6],
  [-1.3, 0.1, 1.35],
  [-2.6, 0.45, 0.5],
  [-3.6, 0.45, 0.4],
];

/**
 * How far up the door has to be to clear the bird where it is: let down from open until it touches. It is worked out
 * once, for so many places along the way, and read from there.
 */
const PLACES = 64;
function clearance(): Float32Array {
  const c = Math.cos(BIRD.yaw),
    s = Math.sin(BIRD.yaw),
    clear = (out: number, angle: number) => {
      const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
      return ROUNDS.every(([x, y, r]) => {
        // how far out from the wall it is and how far under the hinge, and then how far down the door and how far past its face
        const across = (birdX(out) + x * c - HINGE[0]) * COS - (BIRD.z - x * s - HINGE[2]) * SIN,
          under = HINGE[1] - birdY(out) - y,
          along = across * sin + under * cos,
          past = across * cos - under * sin + DOOR.face;
        return along < DOOR.long ? past <= 1e-6 - r || along < 0 : Math.hypot(along - DOOR.long, past) >= r;
      });
    };
  return Float32Array.from({ length: PLACES + 1 }, (_, i) => {
    let angle = swung(1);
    while (angle > 0 && clear(i / PLACES, angle)) angle -= 0.015;
    return Math.max(0, angle);
  });
}

// ---- the rods ----

/** The spring's rod, straight up to under the lever; and the last wheel's, in under the house and up behind to its yoke. */
export const rods = (): readonly [Mesh, Mesh] => {
  const z = ROD + 0.45,
    foot = floorAt(ROD) - THROW - 1,
    /** Turned, with a ring here and there so that it is seen to go up. */
    turnedRod = (top: number, rings: readonly number[]) =>
      mergeMeshes([
        lathed(
          [
            [0.42, foot],
            [0.42, top - 0.5],
            [0.78, top - 0.3],
            [0.82, top - 0.08],
            [0.7, top],
            [0, top],
          ],
          1,
          12,
        ),
        ...rings.map((y) => shifted(ball(0.66, 0.34, 0.66, 12), 0, y)),
      ]),
    yoke = PLATE.y + PLATE.half + PLATE.slack,
    turn = floorAt(z) + 0.9,
    aside = PLATE.x - AXLES.cuckoo[1][0] * 10,
    behind = PLATE.z + 0.35;
  return [
    shifted(turnedRod(HINGE[1] - THROW / 2 - ROLLER, [-3.4, 0.6, 3.6]), 0, 0, z),
    mergeMeshes([
      shifted(turnedRod(turn + 0.4, []), 0, 0, z),
      shifted(tipped(blocked(0.7, z - behind, 0, 0.7, 0.2), 0, Math.PI / 2), 0, turn, (z + behind) / 2),
      shifted(blocked(0.8, yoke - turn, behind - 0.35, 0.6, 0.2), 0, (yoke + turn) / 2),
      shifted(blocked(Math.abs(aside) + 2.4, 0.85, behind - 0.4, 0.8, 0.3), aside / 2, yoke),
    ]),
  ];
};

// ---- the house, and what is behind it ----

/** A flat of scenery, facing us, in so many pieces for the paint on it to change between. */
const flat = (w: number, h: number, across: number, up: number): Mesh =>
  sheet(across, up, (u, v) => [(u - 0.5) * w, (v - 0.5) * h, 0]);
/** The night behind it: a wood going back in the mist, and a moon that has just come up where the bird will call. */
function night(): Mesh[] {
  const w = STAGE.w + 1,
    h = STAGE.top - STAGE.foot + 6,
    y = (STAGE.top + STAGE.foot) / 2 + 2,
    MIST: Dye = [0.1, 0.17, 0.17],
    HIGH: Dye = [0.008, 0.02, 0.055],
    MOON: Vec3 = [15.2, 5.6, 0];
  const sky = shifted(flat(w, h, 18, 12), 0, y, 0.2);
  faded(dyed(sky, HIGH), 1, 0, 17, MIST, HIGH);
  dabbed(sky, [MOON[0], MOON[1], 0.2], 10, [0.34, 0.25, 0.12], 0.8);
  /** The top of a wood a long way off, or of a hill with one on it: how high it is from the left to the right. */
  const wood = (z: number, high: readonly number[], jag: number, dye: Dye, foot: Dye): Mesh => {
    const across = 66,
      mesh = flat(w, 1, across, 3),
      { positions: p } = mesh;
    for (let v = 0; v < p.length; v += 3) {
      const i = (v / 3) % (across + 1),
        t = (i / across) * (high.length - 1),
        k = Math.min(high.length - 2, Math.floor(t)),
        u = t - k,
        top = high[k] + (high[k + 1] - high[k]) * u * u * (3 - 2 * u) + (i & 1 ? jag * (0.6 + 0.2 * ((i * 5) % 4)) : 0);
      p[v + 1] = -4 + (p[v + 1] + 0.5) * (top + 4);
    }
    return shifted(faded(dyed(mesh, dye), 1, 0, 6, foot, dye), 0, 0, z);
  };
  return [
    sky,
    shifted(
      dabbed(
        dabbed(
          dyed(
            lathed(
              [
                [4.3, 0],
                [4.1, 0.1],
                [3, 0.2],
                [2, 0.26],
                [1, 0.29],
                [0, 0.3],
              ],
              2,
              32,
            ),
            [0.8, 0.6, 0.3],
            { glow: 0.3 },
          ),
          [-1.5, 1, 0.3],
          1.7,
          [0.55, 0.38, 0.18],
          0.6,
        ),
        [1.6, -1.6, 0.3],
        1.3,
        [0.55, 0.38, 0.18],
        0.6,
      ),
      ...MOON,
    ),
    wood(0.45, [7, 8.5, 6.8, 5, 4, 2.4, 2.6, 5.4], 0, [0.045, 0.085, 0.1], MIST),
    wood(0.8, [5.4, 6, 4.6, 3, 2, 0.4, 1, 3.8], 0.9, [0.02, 0.05, 0.05], [0.07, 0.12, 0.1]),
  ];
}
/** A pine: skirts of green, one over another, on a trunk. */
const pine = (high: number, wide: number, dye: Dye): Mesh => {
  const skirts = 5,
    line: Vec2[] = [[0, high * 0.1]];
  for (let i = 0; i < skirts; i++) {
    const r = wide * (1 - i / (skirts + 0.4)),
      y = high * (0.1 + (0.8 * i) / skirts);
    line.push([r, y], [r * 0.93, y + high * 0.03], [r * 0.42, y + high * 0.16]);
  }
  line.push([0, high]);
  const tree = lathed(line, 1, 12);
  const { positions: p } = tree;
  // the hem of each skirt is cut in points
  for (let v = 0; v < p.length; v += 3) {
    const r = Math.hypot(p[v], p[v + 2]),
      way = Math.round((Math.atan2(p[v + 2], p[v]) / TAU) * 12);
    if (r > wide * 0.15 && way & 1) p[v + 1] += high * 0.035;
  }
  return mergeMeshes([
    painted(tree, (x, y, z) =>
      mixed(darker(dye, 0.45), dye, Math.hypot(x, z) / (wide * (1.1 - y / high)) - 0.15 + (0.3 * y) / high),
    ),
    dyed(
      lathed(
        [
          [wide * 0.16, -1],
          [wide * 0.12, high * 0.2],
        ],
        1,
        8,
      ),
      DYE.walnut,
    ),
  ]);
};

/** The two slopes of the roof: where the lower end of each is, how long it is, and how it leans. */
const SLOPES = EAVES.map(([x, y]) => {
  const [dx, dy] = [RIDGE[0] - x, RIDGE[1] - y];
  return { x, y, long: (Math.hypot(dx, dy) * (HIP - y)) / dy, lean: Math.atan2(dy, dx), side: Math.sign(dx) };
});
/** A thing made along x with y up, laid on a slope from its eaves. */
const onSlope = (i: number, mesh: Mesh): Mesh => {
  const { x, y, lean, side } = SLOPES[i];
  // the right one is made from its eaves up as well, and so goes the other way
  if (side < 0) {
    const { positions: p, normals: n, indices: t } = mesh;
    for (let v = 0; v < p.length; v += 3) {
      p[v] *= -1;
      n[v] *= -1;
    }
    for (let k = 0; k < t.length; k += 3) [t[k], t[k + 1]] = [t[k + 1], t[k]];
    return shifted(tipped(mesh, 2, lean - Math.PI), x, y);
  }
  return shifted(tipped(mesh, 2, lean), x, y);
};

/** The woods it is built of: the frame, the carved boards along the roof, and what is cut in scallops. */
const FRAME: Dye = [0.24, 0.115, 0.045],
  BOARD: Dye = [0.42, 0.2, 0.065],
  TRIM: Dye = [0.72, 0.52, 0.27];
const TILES: readonly Dye[] = [
  [0.2, 0.125, 0.07],
  [0.15, 0.105, 0.06],
  [0.15, 0.15, 0.07],
  [0.25, 0.15, 0.075],
];
/** A shingle, its round end down, leaning back up the roof. */
const shingle = (x: number, y: number, z: number, i: number): Mesh =>
  shifted(
    tipped(
      dyed(
        carved(
          [
            [0.62, 1.1],
            [-0.62, 1.1],
            [-0.64, -0.3],
            [-0.36, -0.78],
            [0, -0.95],
            [0.36, -0.78],
            [0.64, -0.3],
          ],
          0,
          0.34,
          { edge: 0.18, swell: 0, steps: 1 },
        ),
        TILES[(i * 5 + (i >> 2)) % 4],
      ),
      0,
      -0.75,
    ),
    x,
    y,
    z,
  );
/** One scallop of a carved edge. */
const scallop = (x: number, y: number, z: number, wide = 1.3): Mesh =>
  shifted(dyed(carved(oval(wide, 1.45, 8), 0, 0.4, { edge: 0.2, swell: 0, steps: 1 }), TRIM), x, y, z);
/**
 * The roof: its boards from front to back, rows of shingles turned up to be seen, and a carved board with a scalloped edge
 * along its front. The end of the ridge is cut off aslant, as it is on every farm in those hills.
 */
const roof = (): Mesh[] => {
  const w = 1.3,
    wide = SLOPES.map(({ x, long, lean }) => x + long * Math.cos(lean)),
    middle = (wide[0] + wide[1]) / 2,
    half = (wide[1] - wide[0]) / 2;
  return [
    ...SLOPES.flatMap(({ long }, i) => {
      const n = Math.ceil(long / w);
      return [
        onSlope(i, shifted(dyed(blocked(long + 4, 0.8, 1, 7.6, 0.2), DYE.walnut), long / 2 + 1.8, 0.5)),
        // the shingles go up and back from the edge, each row lying on the one under it
        ...[0, 1, 2].map((row) =>
          onSlope(
            i,
            each(n + 1, (k) =>
              shingle((k + (row & 1 ? 0.5 : 0)) * w + 0.1, 1.7 + row * 0.85, 9.2 - row * 0.95, k + row * 7),
            ),
          ),
        ),
        onSlope(i, shifted(dyed(blocked(long + 0.9, 1, 8.7, 0.8, 0.22), BOARD), long / 2 + 0.1, 0.6)),
        onSlope(
          i,
          each(Math.floor(long / 1.25), (k) => scallop(0.6 + k * 1.25, 0.1, 8.5)),
        ),
      ];
    }),
    shifted(dyed(blocked(half * 2 + 1.5, 1, 8.9, 0.8, 0.22), BOARD), middle, HIP + 0.75),
    each(6, (k) => scallop(middle + (k - 2.5) * 1.25, HIP + 0.2, 8.7)),
    ...[0, 1, 2, 3].map((row) => {
      const n = Math.round((half * 2 * (1 - row * 0.26)) / w) + 1;
      return each(n, (k) =>
        shingle(middle + (k - (n - 1) / 2) * w, HIP + 1.75 + row * 0.75, 9.3 - row * 0.95, k * 3 + row * 5),
      );
    }),
  ];
};

/** The front of the gable, with a dial and leaves carved round it. */
function gable(): Mesh[] {
  const [cx, cy] = [RIDGE[0], 9.75],
    face = (mesh: Mesh, x: number, y: number, z: number) => shifted(mesh, cx + x, cy + y, z);
  const board: Vec2[] = [
    [-9.4, LINTEL],
    [8.2, LINTEL],
    [8.4, 9.1],
    [3.6, 12.6],
    [-5, 12.6],
    [-9.6, 8.9],
  ];
  return [
    shaded(dyed(carved(board, 7.4, 0.6, { edge: 0.15, swell: 0 }), DYE.walnut), 1, 14, 8, 0.6),
    // a board along the foot of it, cut in scallops
    shifted(dyed(blocked(18.4, 1, 7.6, 1.1, 0.25), FRAME), -0.5, LINTEL + 0.3),
    each(14, (i) => scallop(-9.05 + i * 1.32, LINTEL - 0.1, 7.9, 1.36)),
    // the dial
    face(
      metalled(
        lathed(
          [
            [2.1, 0],
            [2.1, 0.7],
            [1.92, 0.95],
            [1.7, 0.75],
            [1.7, 0.4],
          ],
          2,
          32,
        ),
        DYE.brass,
        1.1,
      ),
      0,
      0,
      8,
    ),
    face(
      dyed(
        lathed(
          [
            [1.8, 0.4],
            [1, 0.6],
            [0, 0.65],
          ],
          2,
          28,
        ),
        DYE.cream,
        { rough: 1.4 },
      ),
      0,
      0,
      8,
    ),
    ...[0, 1, 2, 3].map((i) =>
      face(
        dyed(ball(0.16, 0.16, 0.08, 6), DYE.walnut),
        1.36 * Math.cos((i / 4) * TAU),
        1.36 * Math.sin((i / 4) * TAU),
        8.5,
      ),
    ),
    ...[
      [2.15, 1.05],
      [0.55, 1.3],
    ].map(([a, long]) => face(tipped(dyed(feather(long, 0.5, DYE.soot), DYE.soot), 2, a), 0, 0, 8.5)),
    face(metalled(ball(0.26, 0.26, 0.2, 10), DYE.brass), 0, 0, 9),
    // leaves out to either side of it
    ...[1, -1].flatMap((side) =>
      [
        [1.7, -1.4, -0.06, 3.3, 1.9],
        [2, -0.4, 0.32, 2.9, 1.7],
        [4.4, -1.35, 0.06, 3, 1.6],
        [1.7, 1.1, 0.5, 1.9, 1.1],
      ].map(([x, y, a, long, wide], i) =>
        face(
          tipped(leaf(long, wide, i & 1 ? [0.2, 0.33, 0.08] : [0.12, 0.25, 0.06]), 2, side > 0 ? a : Math.PI - a),
          side * x,
          y,
          8 + (i % 2) * 0.25,
        ),
      ),
    ),
  ];
}

/** A turned post, from its foot, with its beads picked out. */
const post = (high: number, r: number): Mesh => {
  const line: Vec2[] = [
    [r * 1.5, 0],
    [r * 1.5, 0.5],
    [r * 1.1, 0.8],
    [r * 0.85, 1.4],
    [r * 1.1, high * 0.35],
    [r * 0.95, high * 0.5],
    [r * 1.35, high * 0.52],
    [r * 1.35, high * 0.57],
    [r * 0.95, high * 0.59],
    [r * 0.8, high - 1],
    [r * 1.4, high - 0.6],
    [r * 1.4, high],
  ];
  return painted(lathed(line, 1, 14), (x, _, z) => (Math.hypot(x, z) > r * 1.3 ? TRIM : BOARD));
};

/** A toadstool, dark under its cap. */
const toadstool = (size: number): Mesh =>
  painted(
    sized(
      lathed(
        [
          [0.34, 0],
          [0.24, 0.5],
          [0.24, 1.15],
          [0.9, 0.95],
          [1.02, 1.1],
          [0.7, 1.65],
          [0, 1.9],
        ],
        1,
        12,
      ),
      size,
    ),
    (x, y, z) =>
      Math.hypot(x, z) < 0.4 * size && y < 1.3 * size
        ? DYE.ivory
        : mixed([0.2, 0.1, 0.04], [0.55, 0.3, 0.1], y / size - 0.95),
  );
/** A dressed stone, with its corners knocked off. */
const stone = (w: number, h: number, z: number, tall: number): Mesh => {
  const [x, y, c] = [w / 2, h / 2, 0.3];
  return carved(
    [
      [x - c, -y],
      [x, c - y],
      [x, y - c],
      [x - c, y],
      [c - x, y],
      [-x, y - c],
      [-x, c - y],
      [c - x, -y],
    ],
    z,
    tall,
    { edge: 0.35, swell: 0, steps: 2 },
  );
};
/** One of the clock's weights: a cone cast in iron, on the end of its chain. */
const weight = (long: number): Mesh => {
  const scales = 6,
    line: Vec2[] = [[0, -2.7]];
  for (let i = 0; i < scales; i++) {
    const r = 0.85 * Math.sin(Math.PI * (0.18 + (0.72 * i) / scales)) ** 0.8;
    line.push([r * 0.72, -2.6 + i * 0.42], [r * 1.12, -2.45 + i * 0.42]);
  }
  line.push([0.12, 0], [0.12, 0.3]);
  return mergeMeshes([
    painted(lathed(line, 1, 10), (x, y, z) =>
      mixed([0.06, 0.03, 0.012], [0.3, 0.15, 0.055], (Math.hypot(x, z) - 0.3) * 2 + y * 0.1),
    ),
    metalled(
      lathed(
        [
          [0.09, 0.2],
          [0.09, long],
        ],
        1,
        6,
      ),
      DYE.iron,
    ),
  ]);
};
/** Leaves cut along the beam it stands on, from one side to the other, with a flower here and there. */
const vine = (from: number, n: number): Mesh =>
  each(n, (i) =>
    mergeMeshes(
      [
        tipped(leaf(1.5, 0.95, i & 1 ? [0.2, 0.3, 0.08] : [0.13, 0.24, 0.06]), 2, i & 1 ? 0.5 : -0.5),
        ...(i % 3 === 1 ? [dyed(ball(0.3, 0.3, 0.2, 8), DYE.cream)] : []),
      ].map((mesh) => shifted(mesh, from + i * 1.12, SILL - 0.4, 8.15)),
    ),
  );

function house({ set }: Boards) {
  const WALL: Dye = [0.36, 0.145, 0.04],
    LAMP: Vec3 = [-7.8, 5.3, 4.5];
  const long = (HINGE[2] - 1.6) / COS;
  // the room: boards at the back of it and to the left, warm from the lamp
  const back = mergeMeshes(
    Array.from({ length: 9 }, (_, i) =>
      shifted(
        shaded(dyed(flat(1.6, 11.4, 4, 8), darker(WALL, 0.8 + 0.14 * ((i * 5) % 3))), 0, 0.8, 0.62, 0.3),
        -8.2 + i * 1.56,
        2.9,
        1.3 + 0.05 * (i & 1),
      ),
    ),
  );
  faded(back, 1, 2, 9.5, WALL, darker(WALL, 0.25), 0.5);
  lit(back, [LAMP[0] + 1.5, LAMP[1] - 1, 1.3], 11, 0.5);
  const left = shifted(tipped(dyed(blocked(6.6, 10.6, 0, 0.3, 0.1), darker(WALL, 0.8)), 1, 1.38), -9, 3.1, 4.3);
  set(
    GRAIN,
    ...roof(),
    ...gable(),
    // the wall the door is in: beyond the door, over it and under it, and the boards of the ceiling
    inWall(shifted(dyed(blocked(long - DOOR.to, 10.4, 0, 0.8, 0.2), DYE.oak), -(long + DOOR.to) / 2, -2.8)),
    inWall(shifted(dyed(blocked(long, 1.6, -0.1, 1, 0.2), FRAME), -long / 2, 1.2)),
    inWall(shifted(dyed(blocked(long, 2, 0, 0.9, 0.2), FRAME), -long / 2, SILL - HINGE[1])),
    left,
    vine(-3.4, 11),
    shifted(weight(9), -12.6, 1.6, 6),
    shifted(weight(6), -10.9, 3.4, 7.4),
    each(5, (i) =>
      shifted(
        tipped(dyed(blocked(17, 1.3, 0, 0.3, 0.1), darker(DYE.walnut, 0.8 + 0.2 * (i & 1))), 0, Math.PI / 2),
        -0.8,
        CEILING,
        1.8 + i * 1.35,
      ),
    ),
    // the beam its front stands on
    shifted(dyed(blocked(20.4, 1.1, 6.6, 1.55, 0.3), FRAME), -0.2, SILL - 0.4),
    shifted(post(LINTEL - SILL, 0.62), -9.4, SILL, 8),
    shifted(post(LINTEL - SILL + 1, 0.42), HINGE[0] - 0.25, SILL, HINGE[2] - 0.6),
  );
  set(
    MATT,
    ...night(),
    back,
    shifted(pine(14, 3.4, [0.05, 0.13, 0.07]), -17.6, -2.2, 2.4),
    shifted(pine(10, 2.6, [0.075, 0.17, 0.08]), -13.6, -2.6, 3.4),
    shifted(pine(11, 2.8, [0.04, 0.11, 0.065]), 20, -2.2, 2.2),
    // moss at the feet of the trees
    shifted(
      dabbed(dyed(ball(5.4, 1.5, 2.6, 16), [0.035, 0.07, 0.025]), [-1, 1.4, 1], 4, [0.08, 0.13, 0.04]),
      -16.6,
      -2.4,
      3.6,
    ),
    shifted(
      dabbed(dyed(ball(4.4, 1.2, 2.4, 16), [0.035, 0.07, 0.025]), [-1, 1.2, 1], 3, [0.08, 0.13, 0.04]),
      19.4,
      -2.2,
      3.2,
    ),
    // toadstools in front of them
    ...[
      [-17.7, 1.6, 7.4],
      [-15.9, 1.1, 7.9],
      [-19, 0.95, 8],
    ].map(([x, size, z]) => shifted(toadstool(size), x, floorAt(z), z)),
    // the stones it stands on
    each(7, (i) =>
      shifted(
        dyed(
          stone(2.8, 2.5, 6.2, 1.2 + 0.12 * ((i * 3) % 4)),
          darker([0.27, 0.235, 0.19], 0.78 + 0.13 * ((i * 5) % 4)),
        ),
        -8.95 + i * 2.9,
        SILL - 2.1,
      ),
    ),
  );
  return LAMP;
}

export function play(boards: Boards): Play {
  const { set, actor, show, pose, shine } = boards;
  const LAMP = house(boards);
  set(
    VARNISH,
    // the lamp in the room
    shifted(
      metalled(
        lathed(
          [
            [1.05, 0],
            [1.1, 0.2],
            [0.55, 0.9],
            [0.16, 1.2],
            [0.16, 3.4],
          ],
          1,
          14,
        ),
        DYE.copper,
        1.1,
      ),
      ...LAMP,
    ),
    // what the near end of the tongs is pinned to
    shifted(metalled(blocked(0.9, 10, 0, 0.6, 0.2), DYE.iron, 1.2), ROOT, 3.1, TONGS.z - 1),
    shifted(metalled(ball(0.55, 0.55, 0.45, 12), DYE.brass), ROOT, ROOT_Y, TONGS.z + 0.6),
  );

  // ---- the door: its planks, two straps and a heart cut in it, on a shaft with the lever at the near end of that ----

  const wide = DOOR.to - DOOR.from,
    middle = -(DOOR.to + DOOR.from) / 2,
    heart = through(
      [
        [0, -1.35],
        [1.05, -0.1],
        [1.15, 0.8],
        [0.55, 1.15],
        [0, 0.7],
        [-0.55, 1.15],
        [-1.15, 0.8],
        [-1.05, -0.1],
      ],
      2,
    );
  const door = actor(
    mergeMeshes([
      ...Array.from({ length: 4 }, (_, i) =>
        shifted(
          dyed(blocked(wide / 4 - 0.06, DOOR.long, -DOOR.face, DOOR.face * 2, 0.16), darker(DYE.red, i & 1 ? 0.85 : 1)),
          middle + ((i - 1.5) * wide) / 4,
          -DOOR.long / 2,
        ),
      ),
      ...[-0.9, -6.3].map((y) =>
        shifted(dyed(blocked(wide - 0.5, 0.75, DOOR.face - 0.1, 0.4, 0.15), darker(DYE.red, 0.6)), middle, y),
      ),
      shifted(
        dyed(carved(heart, 0, 0.03, { edge: 0.01, swell: 0, steps: 1 }), DYE.soot, { rough: 2 }),
        middle,
        -4.4,
        DOOR.face,
      ),
      // the shaft, and the lever down from it on the far side of the wall
      dyed(
        lathed(
          [
            [0.36, -DOOR.to - 0.2],
            [0.36, 0.5],
            [0, 0.5],
          ],
          0,
          12,
        ),
        darker(DYE.red, 0.7),
      ),
      dyed(
        limb(
          [
            [0.1, 0, 0],
            [0.1, -HORN * Math.SQRT1_2, -HORN * Math.SQRT1_2],
          ],
          [0.62, 0.42],
          10,
        ),
        DYE.red,
      ),
      shifted(
        metalled(
          lathed(
            [
              [0, -0.4],
              [ROLLER, -0.4],
              [ROLLER, 0.4],
              [0, 0.4],
            ],
            0,
            14,
          ),
          DYE.steel,
        ),
        0.1,
        -HORN * Math.SQRT1_2,
        -HORN * Math.SQRT1_2,
      ),
    ]),
    VARNISH,
  );

  // ---- the tongs, and what puts them out ----

  const bar = (length: number) => {
      const [x, y] = [length / 2 + 0.2, 0.2];
      return mergeMeshes([
        metalled(
          carved(
            [
              [x - 0.12, -y],
              [x, -y * 0.5],
              [x, y * 0.5],
              [x - 0.12, y],
              [0.12 - x, y],
              [-x, y * 0.5],
              [-x, -y * 0.5],
              [0.12 - x, -y],
            ],
            0,
            0.3,
            { edge: 0.1, swell: 0, steps: 1 },
          ),
          [0.66, 0.37, 0.12],
          1,
        ),
        // the two that meet at the other end have a pin there already
        ...[0, 1].map((k) =>
          shifted(
            metalled(
              lathed(
                [
                  [0.16, 0],
                  [0.13, 0.1],
                  [0, 0.13],
                ],
                2,
                6,
              ),
              DYE.steel,
            ),
            (k * length) / 2,
            0,
            0.3,
          ),
        ),
      ]);
    },
    bars = actor(bar(TONGS.bar), VARNISH, 2 * (TONGS.times - 1)),
    stubs = actor(bar(TONGS.bar / 2), VARNISH, 4),
    // how the pin goes, to one who goes up with the plate
    slot: Vec2 = [STEP * Math.cos(SLOPE), STEP * Math.sin(SLOPE) - THROW],
    plate = actor(
      mergeMeshes([
        dyed(blocked(4.3, PLATE.half * 2, 0, 0.6, 0.25, 0.9), DYE.blue),
        dyed(blocked(3.6, PLATE.half * 2 - 0.7, 0.5, 0.13, 0.05, 0.7), darker(DYE.blue, 0.6)),
        tipped(
          dyed(blocked(Math.hypot(...slot) + 0.7, 0.7, 0.55, 0.14, 0.04, 0.34), DYE.ink),
          2,
          Math.atan2(slot[1], slot[0]),
        ),
      ]),
      VARNISH,
    ),
    coil = actor(metalled(tipped(ring(0.42, 0.11, 0, 10), 0, Math.PI / 2 - 0.25), DYE.steel, 0.9), VARNISH, 2 * TURNS);

  // ---- the bird ----

  const parts = {
      body: actor(body(), VARNISH),
      head: actor(head(), VARNISH),
      jaw: actor(jaw(), VARNISH),
      wing: actor(wing(), VARNISH),
      tail: actor(tail(), VARNISH),
    },
    lamps = actor(lamp(), PAINT.lamp, 4, true),
    clear = clearance();
  const resting = (out: number) => {
    const t = Math.min(0.9999, Math.max(0, out)) * PLACES,
      i = Math.floor(t);
    return clear[i] + (clear[i + 1] - clear[i]) * (t - i);
  };
  const cy = Math.cos(BIRD.yaw),
    sy = Math.sin(BIRD.yaw);
  /** Where a part of it is joined on: a joint of what is at (x, y, z) and is turned by `nod`. */
  let jx = 0,
    jy = 0,
    jz = 0;
  const join = (x: number, y: number, z: number, joint: Vec3, nod: number) => {
    const flat = joint[0] * cy + joint[2] * sy,
      c = Math.cos(nod),
      s = Math.sin(nod);
    jx = x + flat * c - joint[1] * s;
    jy = y + flat * s + joint[1] * c;
    jz = z - joint[0] * sy + joint[2] * cy;
  };
  /** Puts a bar so far along the tongs and so far off the middle of them, leaning one way or the other. */
  const crossed = (pool: Pool, along: number, half: number, off: number, z: number, angle: number) => {
    show(
      pool,
      ROOT + along * Math.cos(SLOPE) - off * Math.sin(SLOPE),
      ROOT_Y + along * Math.sin(SLOPE) + off * Math.cos(SLOPE),
      z,
      SLOPE + half * angle,
    );
  };

  return ({ pose: at, jolt, b }, light, red, blue) => {
    const out = at.blue,
      shake = jolt * Math.sin(jolt * 22);
    // the door is as far up as its rod has it, or lies on what is under it
    pose(door, HINGE[0], HINGE[1], HINGE[2], Math.max(swung(red), resting(out)) + 0.09 * Math.abs(shake), FACING);

    const step = TONGS.shut + STEP * out,
      lean = Math.acos(step / TONGS.bar),
      high = TONGS.bar * Math.sin(lean),
      end = step * TONGS.times;
    for (let i = 1; i < TONGS.times; i++) {
      crossed(bars, i * step, 1, 0, TONGS.z, lean);
      crossed(bars, i * step, -1, 0, TONGS.z + 0.32, lean);
    }
    for (let side = -1; side < 2; side += 2) {
      crossed(stubs, step / 4, side, (side * high) / 4, TONGS.z + (side < 0 ? 0.32 : 0), lean);
      crossed(stubs, end - step / 4, -side, (side * high) / 4, TONGS.z + (side < 0 ? 0 : 0.32), lean);
    }
    const up = PLATE.y + THROW * out,
      top = up + PLATE.half,
      yoke = PLATE.y + PLATE.half + PLATE.slack + THROW * blue;
    show(plate, PLATE.x, up, PLATE.z);
    for (let k = 0; k < TURNS; k++)
      for (let side = -1; side < 2; side += 2)
        show(coil, PLATE.x + side * 1.2, top + ((yoke - top) * (k + 0.5)) / TURNS, PLATE.z + 0.4);

    // it calls twice while it is out, with its head up and its wing
    const beat = b - Math.floor(b),
      calls = out > 0.9 ? Math.abs(Math.sin(((beat - 0.38) / 0.2) * TAU)) * Math.min(1, (out - 0.9) * 20) : 0,
      x = birdX(out),
      y = birdY(out),
      nod = 0.05 * calls + 0.1 * shake,
      headUp = nod + 0.14 * calls + 0.12 * shake;
    pose(parts.body, x, y, BIRD.z, 0, BIRD.yaw, nod);
    join(x, y, BIRD.z, SHOULDER, nod);
    pose(parts.wing, jx, jy, jz, -0.75 * calls - 0.5 * jolt, BIRD.yaw, nod - 0.25 * calls);
    join(x, y, BIRD.z, RUMP, nod);
    pose(parts.tail, jx, jy, jz, 0, BIRD.yaw, nod - 0.35 * calls + 0.2 * shake);
    join(x, y, BIRD.z, NECK, nod);
    pose(parts.head, jx, jy, jz, 0, BIRD.yaw, headUp);
    join(jx, jy, jz, JAW, headUp);
    pose(parts.jaw, jx, jy, jz, 0, BIRD.yaw, headUp - 0.5 * calls);

    shine(lamps, LAMP[0], LAMP[1] - 0.2, LAMP[2] + 0.5, 0.75, FLAME, 0.9 + 1.3 * light);
    if (jolt > 0.08)
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU + jolt * 5;
        shine(lamps, x + 2.2 + 2.3 * Math.cos(a), y + 3.9 + 0.8 * Math.sin(a), 10.3, 0.62 * jolt, STAR, 2.2);
      }
  };
}
