/**
 * Two smiths at one anvil, who strike it by turns. A rod comes up through the
 * floor in front of each, with a cradle at its head; on his forearm is a brass
 * roller on a peg, which sits in the cradle. The rod lifts it, and so the arm
 * goes up about the pin through his shoulder, and he leans back from the waist
 * with the weight of the hammer. When the rod is let go it is the hammer that
 * brings him down. The red one holds the iron to the anvil in his tongs.
 *
 * Both are made as the one on the left is, who looks to the right, and the
 * other is his mirror with a beard and a hat of his own. Behind them is the
 * forge, which has the only fire in the place: what is near it is painted as
 * the light of it would fall.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, SURFACE_VERTEX, type Mesh } from 'artshape-render/mesh/types';
import type { Smiths } from '../acts/smiths';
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
  metalled,
  POURED,
  shifted,
  tipped,
  VARNISH,
  type Dye,
  type Gloss,
} from '../carve';
import { each, mirrored, PAINT, through } from '../craft';
import type { Finish } from '../finishes';
import type { Colour, Pool } from '../pool';
import { cut } from '../sheet';
import { STAGE } from '../stage';
import { floorAt, FOOT, ROD, THROW, type Boards, type Play } from './boards';

const TAU = Math.PI * 2;

// ---- where everything is, for the one on the left ----

/** The pin through his shoulder, the joint at his waist, and the one at his neck. */
const SHOULDER = { x: -13, y: 5.1 },
  WAIST = { x: -14.3, y: 0.8 },
  NECK = { x: -13.1, y: 6.7, z: 4.3 };
/**
 * On his arm, as it is with the hammer down and from the shoulder: the roller that the rod lifts, which is over the rod's
 * own middle; and the middle of the hammer's head, which is a little to his side of the anvil's, so that the two pass each
 * other going up and down. A head is as tall as one hammer is held off the iron by the other under it (`HEAD` in
 * `stage.ts`), and so the one is seen to lie on the other.
 */
const ROLLER = { x: 4.5, y: -1.6, r: 0.75 },
  HAMMER = { x: 12.6, y: -0.5, w: 2.4, h: 2.8 };
/** How far off the back of the well his arm and the hammer are, and his body, and the middle of a rod. */
const ARM_Z = 6.6,
  BODY_Z = 4,
  ROD_Z = ROD + 0.4;
/** How far the roller is from the shoulder, and how far round. */
const REACH = Math.hypot(ROLLER.x, ROLLER.y),
  ROUND = Math.atan2(ROLLER.y, ROLLER.x);
/** Which way his body faces, and his face, from the player to the anvil; how far he bends to it, and how far he leans back with the hammer up. */
const TURNED = 1.1,
  LOOKS = 0.85,
  BENDS = -0.2,
  LEAN = 0.07;

/** The top of the iron, where a hammer that is down is on it; and how thick it is. */
const IRON = SHOULDER.y + HAMMER.y - HAMMER.h / 2,
  BAR = 0.95;
/** The top of the hearth, and the middle of the fire on it. */
const TABLE = 5.6,
  FIRE: Vec3 = [0, TABLE + 1, 2.4];

/** What gives light: the coals and the flames have colours of their own, and these are the iron's and the sparks'. */
const WHITE: Colour = [1, 1, 1],
  HOT: Colour = [1, 0.56, 0.14],
  SPARK: Colour = [1, 0.42, 0.08];
/** The dyes that are only wanted here. */
const HIDE: Dye = [0.3, 0.135, 0.05],
  LINEN: Dye = [0.5, 0.4, 0.28],
  STRAP: Dye = [0.075, 0.032, 0.015],
  BREECH: Dye = [0.075, 0.06, 0.055],
  BRICK: Dye = [0.15, 0.05, 0.03],
  SMOKED: Dye = [0.02, 0.013, 0.011],
  SOOTY: Dye = [0.055, 0.045, 0.043],
  BEAM: Dye = [0.05, 0.024, 0.012],
  FORGED: Dye = [0.11, 0.115, 0.13],
  /** The head of a hammer, which is lighter than what it is seen against. */
  SLEDGE: Dye = [0.27, 0.285, 0.31],
  /** Iron that has been rubbed bright; and the top of the anvil, which is less so, for the hot iron to be seen on it. */
  WORN: Dye = [0.72, 0.74, 0.78],
  FACE: Dye = [0.3, 0.31, 0.34],
  GREY: Dye = [0.5, 0.5, 0.5];

/** What the two of them and most of what is theirs are finished in: a varnish that has gone dull, so that they are wood and cloth. */
const OILED: Finish = { ...VARNISH, roughness: 0.55, surface: { ...VARNISH.surface, coat: 0.45, coatRoughness: 0.34 } };

// ---- shapes that are only wanted here ----

/**
 * A surface over a net of places: `at` is told how far up it is, from nought to one, and then how far across. What is seen
 * of it is the side from which across is to the right where up is up. One that is `round` closes on itself.
 */
function spread(across: number, up: number, at: (v: number) => (u: number) => Vec3, round = false): Mesh {
  const wide = round ? across : across + 1,
    n = wide * (up + 1),
    positions = new Float32Array(n * 3),
    normals = new Float32Array(n * 3),
    indices: number[] = [];
  for (let j = 0; j <= up; j++) {
    const row = at(j / up);
    for (let i = 0; i < wide; i++) positions.set(row(i / across), (j * wide + i) * 3);
  }
  const column = (i: number) => (round ? (i + wide) % wide : Math.min(wide - 1, Math.max(0, i))),
    line = (j: number) => Math.min(up, Math.max(0, j)),
    between = (o: number, i: number, j: number, k: number, l: number) => {
      const a = (line(j) * wide + column(i)) * 3,
        b = (line(l) * wide + column(k)) * 3;
      return positions[a + o] - positions[b + o];
    };
  for (let j = 0; j <= up; j++)
    for (let i = 0; i < wide; i++) {
      // where the net is drawn together to a point, it is asked of the row beside that
      let h = j;
      const wideAt = (l: number) => {
        let long = 0;
        for (let o = 0; o < 3; o++) long += Math.abs(between(o, i + 1, l, i - 1, l));
        return long;
      };
      if (wideAt(j) < 1e-3) h = j ? j - 1 : j + 1;
      const ax = between(0, i + 1, h, i - 1, h),
        ay = between(1, i + 1, h, i - 1, h),
        az = between(2, i + 1, h, i - 1, h),
        bx = between(0, i, j + 1, i, j - 1),
        by = between(1, i, j + 1, i, j - 1),
        bz = between(2, i, j + 1, i, j - 1),
        x = ay * bz - az * by,
        y = az * bx - ax * bz,
        z = ax * by - ay * bx,
        long = Math.hypot(x, y, z) || 1,
        a = j * wide + i;
      normals[a * 3] = x / long;
      normals[a * 3 + 1] = y / long;
      normals[a * 3 + 2] = z / long;
      if (j === up || (!round && i === across)) continue;
      const b = j * wide + column(i + 1);
      indices.push(a, b, b + wide, a, b + wide, a + wide);
    }
  return { positions, normals, uvs: new Float32Array(n * 2), indices: Uint32Array.from(indices) };
}

/** A round of something that is stood up: how high it is, how far it goes to each side and to the front, and where its middle is. */
type Hoop = readonly [y: number, w: number, d: number, x?: number, z?: number];
/** One between those that are given, in a curve through them. */
function hoopAt(hoops: readonly Hoop[], t: number): number[] {
  const n = hoops.length - 1,
    s = Math.min(n - 1, Math.max(0, Math.floor(t))),
    u = t - s,
    row = (i: number, k: number) => hoops[Math.min(n, Math.max(0, i))][k] ?? 0;
  return [0, 1, 2, 3, 4].map((k) => {
    const [a, b, c, d] = [row(s - 1, k), row(s, k), row(s + 1, k), row(s + 2, k)];
    return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
  });
}
/** Which of those is so high up, for what lies on a thing to be let down on it. */
function hoopOf(hoops: readonly Hoop[], y: number): number[] {
  let [low, high] = [0, hoops.length - 1];
  for (let i = 0; i < 12; i++) {
    const t = (low + high) / 2;
    if (hoopAt(hoops, t)[0] < y) low = t;
    else high = t;
  }
  return hoopAt(hoops, low);
}
/** A place on a hoop, so far round from its front: `square` is two for a round one, and more for one with corners. */
const onHoop = ([y, w, d, x, z]: readonly number[], a: number, square = 2, out = 0): Vec3 => {
  const [s, c] = [Math.sin(a), Math.cos(a)],
    e = 2 / square;
  return [x + (w + out) * Math.sign(s) * Math.abs(s) ** e, y, z + (d + out) * Math.sign(c) * Math.abs(c) ** e];
};
/**
 * Something stood up out of its hoops, from the lowest: a body, a boot, the waist of an anvil, a chimney. It has nothing at
 * its ends, where neither would be seen.
 */
const built = (hoops: readonly Hoop[], { around = 20, fine = 3, square = 2 } = {}): Mesh =>
  spread(
    around,
    (hoops.length - 1) * fine,
    (v) => {
      const row = hoopAt(hoops, v * (hoops.length - 1));
      return (u) => onHoop(row, u * TAU, square);
    },
    true,
  );

/** A plain brick or a stone, or a board: so wide and so high about its middle, its back at `z`. */
const brick = (x: number, y: number, w: number, h: number, z: number, tall: number, dye: Dye, gloss?: Gloss): Mesh =>
  dyed(
    shifted(
      cut(
        [
          [-w / 2, -h / 2],
          [w / 2, -h / 2],
          [w / 2, h / 2],
          [-w / 2, h / 2],
        ],
        z,
        tall,
        0.14,
      ),
      x,
      y,
    ),
    dye,
    gloss,
  );
/** The places something is bent through, each told by three figures. */
const way = (...n: number[]): Vec3[] =>
  Array.from({ length: n.length / 3 }, (_, i): Vec3 => [n[i * 3], n[i * 3 + 1], n[i * 3 + 2]]);
/** A straight bar, round, from one place to another. */
const stick = (from: Vec3, to: Vec3, r: number, dye: Dye, around = 6): Mesh => dyed(limb([from, to], r, around), dye);

/**
 * Lit by the fire, as far as it is painted: what is turned to it is warmer, and gives back a little of its light. There is
 * no lamp in the hearth, and nobody would believe in a fire that lit nothing.
 */
function warmed(mesh: Mesh, [x, y, z]: Vec3, far: number, much: number): Mesh {
  const { positions: p, normals: n } = mesh,
    s = mesh.surface!;
  for (let v = 0; v < p.length / 3; v++) {
    const dx = x - p[v * 3],
      dy = y - p[v * 3 + 1],
      dz = z - p[v * 3 + 2],
      long = Math.hypot(dx, dy, dz) || 1,
      facing = (dx * n[v * 3] + dy * n[v * 3 + 1] + dz * n[v * 3 + 2]) / long,
      k = Math.max(0, 0.2 + 0.8 * facing) * Math.max(0, 1 - long / far) ** 2 * much,
      o = v * SURFACE_VERTEX;
    if (!k) continue;
    s[o] += 0.9 * k;
    s[o + 1] += 0.17 * k;
    s[o + 2] += 0.015 * k;
    s[o + 7] = Math.min(1, s[o + 7] + k);
  }
  return mesh;
}

// ---- a smith ----

interface Smith {
  readonly shirt: Dye;
  readonly hair: Dye;
  /** How long his beard is and how wide at its foot, and how far up it is parted. */
  readonly beard: { readonly long: number; readonly wide: number; readonly fork: number };
  /** How high his brows are over his nose: low is fierce, and high is not. */
  readonly brow: number;
  readonly hat: (dye: Dye) => Mesh[];
}

/** His body, by its own middle: it stands on the joint at his waist, and faces the player until it is turned. */
const BODY: readonly Hoop[] = [
  [-1.7, 1.9, 1.9, 0, 0],
  [-0.8, 2.5, 2.4, 0, 0.1],
  [0.7, 2.8, 2.95, 0, 0.45],
  [2.4, 2.8, 2.7, 0, 0.45],
  [4, 2.7, 2.1, 0, 0.25],
  [5.1, 2, 1.6, 0, 0.3],
  [5.9, 1, 1, 0, 0.4],
];
/** How high his belt is on it. */
const BELT = 0.35;

/** Everything of him that leans: his shirt, and the leather apron over it with its belt and its straps. */
function body(shirt: Dye): Mesh[] {
  const FALLS = -2.9,
    BIB = 4.1,
    // the leather goes out over his belly, and from there it hangs straight, however he bends, in folds
    apron = (v: number) => {
      const high = FALLS + (BIB - FALLS) * v,
        hoop = hoopOf(BODY, Math.max(high, 0.2)),
        // narrow over the chest, and wide from the belt down
        skirt = Math.min(1, Math.max(0, (3.4 - high) / 3)),
        half = 0.65 + 1.05 * skirt * skirt * (3 - 2 * skirt),
        low = Math.max(0, BELT - high),
        // its edge is turned in to what is under it, and so it is as thick as leather is
        end = v === 0 || v === 1;
      return (u: number): Vec3 => {
        const a = (2 * u - 1) * half,
          edge = end || u === 0 || u === 1,
          [x, , z] = onHoop(hoop, a, 2, (edge ? -0.12 : 0.3) + 0.045 * low * Math.cos(7 * a)),
          along = x * Math.cos(TURNED) + z * Math.sin(TURNED);
        return [
          x - BENDS * low * Math.cos(TURNED),
          high - BENDS * along * Math.min(1, low / 1.5),
          z - BENDS * low * Math.sin(TURNED),
        ];
      };
    },
    leather = faded(dyed(spread(20, 12, apron), HIDE, { rough: 1.5 }), 1, FALLS, 1.5, darker(HIDE, 0.45), HIDE),
    girdle = (v: number) => {
      const hoop = hoopOf(BODY, BELT + 0.9 * (v - 0.5)),
        out = v === 0 || v === 1 ? 0.15 : 0.42;
      return (u: number) => onHoop(hoop, u * TAU, 2, out);
    },
    strap = (side: number): Mesh =>
      dyed(
        limb(
          [
            onHoop(hoopOf(BODY, 3.9), side * 0.5, 2, 0.12),
            onHoop(hoopOf(BODY, 4.9), side * 0.95, 2, 0.14),
            onHoop(hoopOf(BODY, 5.1), side * 1.9, 2, 0.14),
          ],
          0.27,
          5,
        ),
        STRAP,
      );
  return [
    faded(
      faded(dyed(built(BODY, { around: 22, fine: 2 }), shirt), 1, 0, 2.6, darker(shirt, 0.45), shirt),
      1,
      BELT - 0.2,
      BELT,
      BREECH,
      darker(shirt, 0.45),
    ),
    dabbed(leather, [-1.4, -1.6, 3], 1.6, darker(HIDE, 0.3), 0.8),
    dyed(spread(20, 3, girdle, true), STRAP, { rough: 1.2 }),
    brick(0, BELT, 1.2, 1.2, 3.6, 0.35, DYE.brass, { metal: 1, rough: 0.9 }),
    strap(1),
    strap(-1),
  ].map((mesh) => shifted(tipped(tipped(mesh, 1, TURNED), 2, BENDS), 0, 0, BODY_Z));
}

/** His head, from his neck up. It faces the player, and is turned to the anvil as it is drawn. */
function head({ shirt, hair, beard, brow, hat }: Smith): Mesh {
  const lit = darker(hair, 1.3),
    skull = dabbed(
      dabbed(dyed(ball(2.2, 2.35, 2.15, 14), DYE.skin), [1.2, -0.6, 1.9], 1.4, DYE.blush, 0.75),
      [-1.2, -0.6, 1.9],
      1.4,
      DYE.blush,
      0.75,
    ),
    // his beard is cut with a gouge, in locks that go in to its foot; it is told from there up
    locks = (up: number) => {
      const v = 1 - up,
        w = v * v * (3 - 2 * v),
        wide = 2.4 * (1 - w) + beard.wide * w,
        foot = v > 0.8 ? Math.sqrt(Math.max(0, 1 - ((v - 0.8) / 0.2) ** 2)) : 1,
        deep = (2.05 - 0.5 * w) * foot,
        out = 0.25 + 0.55 * Math.sin(Math.PI * v);
      return (u: number): Vec3 => {
        const a = (2 * u - 1) * 1.9,
          s = Math.sin(a),
          groove = 1 + 0.07 * Math.cos(9 * a + 2.4 * Math.sin(3.4 * v)) * Math.min(1, 5 * v);
        return [
          wide * s * groove * foot,
          2.1 + 1.1 * s * s * (1 - v) - (beard.long - beard.fork * v * Math.cos(a * 1.5) ** 4) * v,
          out + deep * Math.cos(a) * groove,
        ];
      };
    },
    both = (make: (side: 1 | -1) => Mesh): Mesh[] => [make(1), make(-1)];
  return mergeMeshes([
    stick([0, -0.9, 0], [0, 1, 0.1], 1.15, darker(DYE.skin, 0.7), 8),
    shifted(skull, 0, 2.7, 0),
    // the back of his hair, under his hat
    shifted(dyed(ball(2.34, 2.5, 2.1, 12), hair, { rough: 1.3 }), 0, 2.45, -0.45),
    faded(dyed(spread(28, 7, locks), hair, { rough: 1.3 }), 1, 2, 2 - beard.long, lit, darker(hair, 0.6)),
    // a nose to be known by, and the cheeks each side of it
    shifted(dabbed(dyed(ball(0.85, 0.8, 0.95, 12), DYE.blush), [0, 0.4, 0.9], 0.8, DYE.skin, 0.5), 0, 2.35, 2.6),
    ...both((s) => shifted(dyed(ball(0.75, 0.6, 0.6, 10), DYE.blush), s * 1.35, 2.15, 1.75)),
    ...both((s) => shifted(dyed(ball(0.35, 0.62, 0.5, 8), DYE.skin), s * 2.25, 2.6, 0)),
    ...both((s) => shifted(dyed(ball(0.62, 0.6, 0.36, 10), DYE.ivory), s * 0.88, 3.18, 1.85)),
    ...both((s) => shifted(dyed(ball(0.32, 0.36, 0.2, 8), DYE.ink), s * 0.8 + 0.08, 3.1, 2.16)),
    // his moustache is swept out from under it, and turned up
    ...both((s) => dyed(limb(way(0, 1.75, 2.65, s * 1.2, 1.4, 2.6, s * 2.4, 2, 1.6), [0.5, 0.52, 0.1], 7), lit)),
    ...both((s) =>
      dyed(limb(way(s * 0.35, brow, 2.3, s * 1.05, 4.08, 2.15, s * 1.85, 3.7, 1.6), [0.38, 0.45, 0.22], 6), lit),
    ),
    ...hat(shirt).map((mesh) => shifted(tipped(mesh, 0, -0.16), 0, 3.95, -0.15)),
  ]);
}

/** A round cap with its brim turned up, and a button on it. */
const roundCap = (dye: Dye): Mesh[] => [
  faded(
    dyed(
      built(
        [
          [0.1, 2.35, 2.35],
          [0.9, 2.2, 2.2],
          [1.9, 1.6, 1.6],
          [2.5, 0.2, 0.2],
        ],
        { around: 16, fine: 2 },
      ),
      dye,
    ),
    1,
    0,
    2.2,
    darker(dye, 0.6),
    dye,
  ),
  dyed(
    built(
      [
        [-0.15, 2.3, 2.3],
        [0.05, 2.6, 2.6],
        [0.55, 2.68, 2.68],
        [0.85, 2.3, 2.3],
      ],
      { around: 16, fine: 2 },
    ),
    dye,
  ),
  shifted(metalled(ball(0.42, 0.42, 0.42, 8), DYE.brass), 0, 2.6, 0),
];
/** A soft one with a peak to it, pulled down over his eyes. */
const flatCap = (dye: Dye): Mesh[] => [
  faded(
    dyed(
      built(
        [
          [0, 2.25, 2.25],
          [0.35, 2.35, 2.35],
          [0.9, 2.75, 2.7, 0, 0.1],
          [1.5, 2.5, 2.5, 0, 0.1],
          [2.1, 0.3, 0.3, 0, 0.2],
        ],
        { around: 16, fine: 2 },
      ),
      dye,
    ),
    1,
    0,
    1.6,
    darker(dye, 0.6),
    dye,
  ),
  shifted(dyed(ball(1.75, 0.22, 1.5, 14), darker(dye, 0.55)), 0, 0.25, 2),
  shifted(dyed(ball(0.4, 0.25, 0.4, 8), dye), 0, 2.1, 0.2),
];

/** A fist, with its fingers round what is along x in it. */
const fist = (): Mesh =>
  dyed(
    spread(
      9,
      12,
      (v) => {
        // four fingers side by side, each a round, and drawn in at the ends
        const end = Math.min(1, 4 * v, 4 * (1 - v)),
          r = (0.8 + 0.2 * Math.abs(Math.sin(4 * Math.PI * v))) * Math.sqrt(Math.max(0, end * (2 - end)));
        return (u) => [-0.95 + 1.9 * v, r * Math.cos(u * TAU), r * Math.sin(u * TAU)];
      },
      true,
    ),
    DYE.skin,
  );

/** His arm from the shoulder, as it is with the hammer down on the iron: the sleeve, the strap with the roller on it, his fist and the hammer. */
function arm(shirt: Dye): Mesh {
  const { x, y, w, h } = HAMMER,
    side: Vec2[] = [
      [w * 0.36, -h / 2],
      [w * 0.5, -h * 0.4],
      [w * 0.5, -h * 0.27],
      [w * 0.41, -h * 0.17],
      [w * 0.41, h * 0.17],
      [w * 0.5, h * 0.27],
      [w * 0.5, h * 0.4],
      [w * 0.36, h / 2],
    ],
    sledge = [...side, ...side.map(([a, b]): Vec2 => [-a, -b])],
    iron = shifted(metalled(carved(sledge, -1.15, 2.3, { edge: 0.35, swell: 0 }), SLEDGE, 1.05), x, y);
  const parts = [
    dyed(limb(way(0, 0, 0, 1.35, -1.05, 0, 2.35, -1.65, 0), [1.6, 1.5, 1.35], 11), shirt),
    // the sleeve is rolled up over the elbow, and shows its lining
    dyed(limb(way(2.05, -1.52, 0, 2.5, -1.72, 0), 1.46, 11), LINEN),
    dabbed(
      dyed(limb(way(2.6, -1.8, 0, 4, -1.55, 0, 6.3, -0.65, 0), [1.2, 1.3, 0.78], 11), DYE.skin),
      [6, -0.7, 1],
      2,
      DYE.blush,
      0.35,
    ),
    dyed(limb(way(3.75, -1.62, 0, 4.75, -1.28, 0), [1.4, 1.3], 11), STRAP, { rough: 1.2 }),
    shifted(fist(), 7, -0.5, 0),
    faded(stick([5.9, y, 0.1], [x + 0.4, y, 0], 0.42, DYE.pine, 9), 0, 7, 11, darker(DYE.pine, 0.6), DYE.pine),
    // an iron head, bright at the ends where it has struck, and wedged on
    faded(iron, 1, y - h * 0.2, y - h * 0.34, SLEDGE, WORN),
    shifted(metalled(ball(0.5, 0.42, 0.3, 8), DYE.brass, 0.8), x, y, 1.15),
  ].map((mesh) => shifted(mesh, 0, 0, ARM_Z));
  return mergeMeshes([
    ...parts,
    // the pin through his shoulder, in a turned boss
    shifted(
      dyed(
        lathed(
          [
            [1.05, 0],
            [1.05, 0.5],
            [0.85, 0.72],
            [0.55, 0.72],
          ],
          2,
          14,
        ),
        DYE.oak,
      ),
      0,
      0,
      ARM_Z + 1.25,
    ),
    shifted(metalled(ball(0.58, 0.58, 0.4, 11), DYE.brass, 0.8), 0, 0, ARM_Z + 1.95),
    // the roller, a wheel with a dished face, and the steel peg it runs on
    shifted(
      metalled(
        lathed(
          [
            [0.4, -0.7],
            [0.4, 0],
            [ROLLER.r, 0.02],
            [ROLLER.r, 0.8],
            [ROLLER.r - 0.1, 0.9],
            [ROLLER.r - 0.2, 0.88],
            [ROLLER.r - 0.27, 0.62],
            [0.2, 0.62],
          ],
          2,
          14,
        ),
        DYE.brass,
        0.9,
      ),
      ROLLER.x,
      ROLLER.y,
      ROD_Z - 0.47,
    ),
    shifted(metalled(ball(0.3, 0.3, 0.45, 8), WORN, 0.8), ROLLER.x, ROLLER.y, ROD_Z + 0.2),
  ]);
}

/** The arm he has on his other side, which is seen past the first as that goes up. */
const farArm = (shirt: Dye, elbow: Vec3, hand: Vec3): Mesh[] => [
  dyed(limb([[-12.4, 5, 2.4], elbow], [1.45, 1.2], 8), darker(shirt, 0.55)),
  dyed(limb([elbow, hand], [1.05, 0.75], 9), darker(DYE.skin, 0.75)),
  shifted(tipped(fist(), 1, -0.4), ...hand),
];
/** The tongs in the red one's, which have the cold end of the iron. */
function tongs(): Mesh[] {
  const joint: Vec3 = [-5.7, IRON + 0.1, 5.7],
    low = IRON - BAR / 2,
    half = (k: number): Mesh[] => [
      stick([-9.8, IRON + 1.05 + 0.7 * k, 4.3], joint, 0.27, SLEDGE, 5),
      stick(joint, [-3.1, low - 0.55 * k, 6.5], 0.28, SLEDGE, 5),
    ];
  return [...half(1), ...half(-1), shifted(dyed(ball(0.42, 0.42, 0.42, 7), SLEDGE), ...joint)].map((mesh) =>
    metalled(mesh, SLEDGE, 1.2),
  );
}

/** What of him stands still: his legs apart, the near one back, in boots with their tops turned down. */
function legs(): Mesh[] {
  const leg = (x: number, z: number, knee: number): Mesh[] => {
    const y = floorAt(z);
    return [
      dyed(
        limb(
          way(WAIST.x + (x - WAIST.x) * 0.45, WAIST.y - 1.2, 4.2 + (z - 4.2) * 0.5, x + knee, y + 2.5, z),
          [1.6, 1],
          9,
        ),
        BREECH,
        { rough: 1.6 },
      ),
      shifted(
        dyed(
          built(
            [
              [0, 1, 1, 0.05],
              [1.6, 1.1, 1.1, 0],
              [1.9, 1.5, 1.45, 0],
              [2.6, 1.55, 1.5, 0],
              [2.75, 1.2, 1.15, 0],
            ],
            { around: 12, fine: 1 },
          ),
          DYE.walnut,
        ),
        x,
        y,
        z,
      ),
      // the foot of it, and a sole
      shifted(dyed(ball(1.65, 1.1, 1.15, 10), DYE.walnut), x + 0.75, y + 0.45, z + 0.1),
      shifted(dyed(ball(1.75, 0.35, 1.22, 10), DYE.soot), x + 0.75, y + 0.05, z + 0.1),
    ];
  };
  return [...leg(-15.4, 6, 0), ...leg(-11.7, 3.6, 0.2)];
}

/** The two rods, the spring's first, each as it is at its lowest: a turned pole, and a cradle at its head that the roller sits in. */
export const rods = (): readonly [Mesh, Mesh] => {
  const seat = SHOULDER.y + ROLLER.y - ROLLER.r,
    // the floor is low so far to the front, and the foot of one that is up is still to be under it
    foot = FOOT - 2,
    long = seat - foot;
  const one = () =>
    mergeMeshes([
      shifted(
        lathed(
          [
            [0, 0],
            [0.52, 0],
            [0.52, long - 2.1],
            [0.78, long - 1.95],
            [0.78, long - 1.6],
            [0.5, long - 1.4],
            [0.62, long - 0.3],
            [0, long - 0.3],
          ],
          1,
          14,
        ),
        0,
        foot,
        ROD_Z,
      ),
      shifted(blocked(2.9, 0.5, ROD_Z - 0.6, 1.15, 0.18), 0, seat - 0.25),
      ...[-1.27, 1.27].map((x) => shifted(blocked(0.36, 0.9, ROD_Z - 0.6, 1.15, 0.12), x, seat - 0.05)),
    ]);
  return [one(), one()];
};

// ---- the anvil, and the forge behind ----

/** An anvil on a length of tree. */
function anvil(): Mesh[] {
  const top = IRON - BAR,
    foot = top - 3.75,
    metal = (mesh: Mesh) => metalled(mesh, FORGED, 1.1),
    bright = (mesh: Mesh) => faded(mesh, 1, top - 0.6, top - 0.05, FORGED, FACE);
  const horn = spread(
    16,
    7,
    (v) => {
      // its upper side is level, and the lower goes up to the point
      const r = Math.sqrt(1 - v) * (1 - 0.25 * v);
      return (u) => [-3 - 3.4 * v, top - 0.12 - 0.95 * r * (1 - Math.sin(u * TAU)), 1.35 * r * Math.cos(u * TAU)];
    },
    true,
  );
  const bark = built(
    [
      [0, 4.7, 3],
      [1.1, 3.9, 2.6],
      [2.6, 3.5, 2.4],
      [4.4, 3.4, 2.35],
      [4.55, 3.42, 2.37],
      [4.98, 3.38, 2.33],
      [5.1, 3.2, 2.2],
    ],
    { around: 38, fine: 1 },
  );
  dyed(bark, DYE.walnut, { rough: 1.7 });
  // it is furrowed the way bark is, and dark in the furrows; and where it was sawn off is new wood
  for (let i = 0, p = bark.positions, c = bark.surface!; i < p.length / 3; i++) {
    const [x, y, z] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]],
      a = Math.atan2(x, z),
      rib = Math.abs(Math.sin(6 * a + 0.35 * y)),
      sawn = y > 4.5,
      k = sawn ? 1 : 1 + 0.06 * rib + 0.02 * Math.cos(4 * a),
      light = sawn ? 2.2 : 0.3 + 0.75 * rib;
    p[i * 3] = x * k;
    p[i * 3 + 2] = z * k;
    for (let o = 0; o < 3; o++) c[i * SURFACE_VERTEX + o] *= light;
  }
  return [
    bright(metal(shifted(blocked(6.6, 1.55, -1.5, 3, 0.2), 0.3, top - 0.775))),
    bright(metal(horn)),
    metal(
      built(
        [
          [foot, 3, 1.75],
          [foot + 0.7, 2.9, 1.7],
          [foot + 1.1, 2, 1.35],
          [foot + 1.7, 1.45, 1.1],
          [foot + 2.3, 2.2, 1.3],
        ],
        { around: 24, square: 5, fine: 2 },
      ),
    ),
    shifted(bark, 0, foot - 5.1),
    // a hoop of iron, driven on to keep it from splitting
    shifted(
      metalled(
        built(
          [
            [0, 3.66, 2.52],
            [0.12, 3.84, 2.66],
            [0.7, 3.84, 2.66],
            [0.82, 3.66, 2.52],
          ],
          { around: 24, fine: 1 },
        ),
        darker(FORGED, 0.8),
        1.3,
      ),
      0,
      foot - 1.9,
    ),
  ].map((mesh) => shifted(mesh, 0, 0, ARM_Z));
}

/** The hearth: a table of brick with the coals on it, the walls each side, and the hood over it that takes the smoke. */
function forge(): Mesh[] {
  const parts: Mesh[] = [],
    fire = (mesh: Mesh, much = 1, far = 9) => warmed(mesh, FIRE, far, much),
    stained = (n: number) => darker(BRICK, 0.55 + 0.2 * (n % 4));
  // what is behind the fire, black with the smoke of it
  parts.push(
    fire(
      dyed(
        spread(10, 6, (v) => (u) => [-6 + 12 * u, TABLE - 0.6 + 7 * v, 0.9]),
        SMOKED,
        { rough: 1.6 },
      ),
      1.6,
      7,
    ),
  );
  for (let row = 0; row < 5; row++)
    for (let i = 0; i < 6; i++)
      // the anvil and what it stands on are in front of the middle of the lowest, and there are none there
      if (row < 3 || i < 2 || i > 3)
        parts.push(
          brick(
            (i - 2.5 + (row % 2 ? 0.25 : -0.25)) * 2.36,
            TABLE - 1.2 - row * 1.08,
            2.24,
            0.96,
            0.6,
            2.75,
            stained(i * 5 + row * 3),
            { rough: 1.5 },
          ),
        );
  parts.push(fire(shifted(dyed(blocked(15.6, 0.85, 0.6, 3.3, 0.2), SOOTY, { rough: 1.5 }), 0, TABLE - 0.1), 0.4));
  // its cheeks
  for (const side of [-1, 1])
    for (let row = 0; row < 6; row++)
      parts.push(
        fire(
          brick(
            side * (6.3 + (row % 2) * 0.18),
            TABLE + 0.9 + row * 1.02,
            1.7,
            0.92,
            0.6,
            2.5,
            stained(row * 3 + (side > 0 ? 1 : 2)),
            { rough: 1.5 },
          ),
          0.6,
        ),
      );
  const hood = built(
    [
      [0, 7.6, 1.75],
      [0.9, 7.4, 1.72],
      [3.2, 4.9, 1.45],
      [5.2, 3.4, 1.2],
      [9, 3.1, 1.1],
    ],
    { around: 20, square: 7, fine: 1 },
  );
  // a shoe for luck, the right way up to hold it
  const shoe = Array.from({ length: 7 }, (_, i): Vec3 => {
    const a = (i / 6 - 0.5) * 4.4;
    return [0.9 * Math.sin(a), TABLE + 8.5 - 1.1 * Math.cos(a), 4.05 - 0.12 * Math.cos(a)];
  });
  parts.push(
    metalled(limb(shoe, 0.27, 5), FORGED, 1.2),
    fire(shifted(dyed(hood, SOOTY, { rough: 1.5 }), 0, TABLE + 6, 2.3), 0.9, 10),
    shifted(metalled(blocked(15.6, 0.8, 0.6, 3.75, 0.2), darker(DYE.copper, 0.45), 1.3), 0, TABLE + 6),
  );
  return parts;
}

/** What the room is, behind all that: plaster and stone, timber, and a window with the evening in it. */
function room(): { stone: Mesh[]; wood: Mesh[]; rest: Mesh[] } {
  const w = STAGE.w + 1,
    PANE = { x: -17, y: 13.2, w: 5, h: 6.4 };
  const wall = warmed(
      dyed(
        spread(14, 6, (v) => (u) => [w * (u - 0.5), -2 + 22 * v, 0.2]),
        [0.05, 0.03, 0.024],
        { rough: 1.7 },
      ),
      [0, 8, 3],
      16,
      0.12,
    ),
    stones = each(16, (i) =>
      brick(
        -20 + ((i * 11) % 26) * 1.6 + (i % 2) * 0.7,
        1.6 + (i % 6) * 2.5,
        2.6 + ((i * 3) % 4) * 0.35,
        1.25,
        0.2,
        0.32,
        darker([0.05, 0.036, 0.032], 1 + 0.25 * ((i * 5) % 4)),
        { rough: 1.7 },
      ),
    );
  const sky = faded(
      dyed(
        spread(1, 8, (v) => (u) => [PANE.x + PANE.w * (u - 0.5), PANE.y + PANE.h * (v - 0.5), 0.6]),
        GREY,
        { rough: 2, glow: 0.35 },
      ),
      1,
      PANE.y - PANE.h * 0.4,
      PANE.y + PANE.h * 0.35,
      [0.42, 0.13, 0.06],
      [0.03, 0.05, 0.16],
    ),
    hills = dyed(
      cut(
        through(
          [
            [-2.4, -3],
            [2.4, -3],
            [2.4, -1.3],
            [1, -1.7],
            [-0.6, -0.9],
            [-2.4, -1.6],
          ],
          3,
        ).map(([x, y]): Vec2 => [x + PANE.x, y + PANE.y]),
        0.62,
        0.05,
        0.02,
      ),
      [0.02, 0.016, 0.03],
    );
  // a rail on the other wall, with a hammer hung on it, and the bellows by its handle. Tongs crossed there were taken for a figure ten
  const rail = 15.6,
    leaf = (k: number, z: number, tall: number, dye: Dye) =>
      shifted(
        dyed(
          carved(
            through(
              [
                [0, 1.5 * k],
                [1.25 * k, 0.9 * k],
                [1.2 * k, -0.4 * k],
                [0.25, -2 * k],
                [-0.25, -2 * k],
                [-1.2 * k, -0.4 * k],
                [-1.25 * k, 0.9 * k],
              ],
              2,
            ),
            z,
            tall,
            { edge: 0.25, swell: 0, steps: 1 },
          ),
          dye,
          { rough: 1.3 },
        ),
        16.9,
        rail - 2.6,
      ),
    tools = [
      leaf(1.12, 0.5, 0.7, darker(HIDE, 0.4)),
      leaf(1, 1.1, 0.4, darker(DYE.oak, 0.42)),
      dyed(limb(way(16.9, rail, 0.9, 16.9, rail - 1.4, 0.9), 0.26, 5), darker(DYE.oak, 0.42)),
      metalled(limb(way(16.9, rail - 4.6, 0.9, 16.9, rail - 5.7, 0.9), [0.32, 0.18], 5), darker(DYE.brass, 0.4), 1.3),
      dyed(limb(way(19.2, rail, 1.1, 19.2, rail - 3.6, 1.1), 0.2, 5), darker(DYE.pine, 0.3)),
      brick(19.2, rail - 3.9, 1.9, 1, 0.7, 0.9, FORGED, { metal: 1, rough: 1.2 }),
    ];
  const bars: Dye = darker(BEAM, 1.7),
    board = (x: number, y: number, a: number, b: number, z = 0.4, tall = 1, dye = BEAM) =>
      brick(x, y, a, b, z, tall, dye);
  return {
    stone: [wall, stones],
    rest: [sky, hills, ...tools],
    wood: [
      board(0, 17.6, w, 1.5, 0.3, 1.5),
      board(-9.4, 8, 1.3, 20),
      board(9.4, 8, 1.3, 20),
      ...[-1, 1].map((k) => board(PANE.x + (k * PANE.w) / 2, PANE.y, 0.7, PANE.h + 0.7, 0.4, 1.1, bars)),
      ...[-1, 1].map((k) => board(PANE.x, PANE.y + (k * PANE.h) / 2, PANE.w + 1.2, 0.7, 0.4, 1.3, bars)),
      board(18, rail + 0.2, 4.8, 0.6, 0.4, 0.6, bars),
      board(PANE.x, PANE.y, 0.35, PANE.h, 0.4, 0.7, bars),
      board(PANE.x, PANE.y + 0.5, PANE.w, 0.35, 0.4, 0.7, bars),
    ],
  };
}

/** What stands at the front of the boards, to either side of them: a barrel to quench the iron in, and a box of coal. */
function before(): Mesh[] {
  const z = 6.4,
    y = floorAt(z) - 1,
    [cask, box] = [18.9, -18.9],
    staves = built(
      [
        [0, 1.75, 1.75],
        [1.4, 2.05, 2.05],
        [2.8, 2.15, 2.15],
        [4.2, 2.05, 2.05],
        [5.4, 1.8, 1.8],
      ],
      { around: 30, fine: 1 },
    );
  // each stave is a little round, and there is a dark line between it and the next
  for (let i = 0, p = staves.positions; i < p.length; i += 3) {
    const a = Math.atan2(p[i], p[i + 2]),
      k = 0.96 + 0.05 * Math.abs(Math.sin(10 * a));
    p[i] *= k;
    p[i + 2] *= k;
  }
  const hoop = (at: number, r: number) =>
    shifted(
      metalled(
        built(
          [
            [0, r - 0.05, r - 0.05],
            [0.08, r + 0.07, r + 0.07],
            [0.42, r + 0.07, r + 0.07],
            [0.5, r - 0.05, r - 0.05],
          ],
          { around: 20, fine: 1 },
        ),
        FORGED,
        1.2,
      ),
      cask,
      y + at,
      z,
    );
  return [
    shifted(
      faded(dyed(staves, DYE.oak, { rough: 1.3 }), 1, 0, 5, darker(DYE.walnut, 0.4), darker(DYE.oak, 0.5)),
      cask,
      y,
      z,
    ),
    hoop(1.3, 2.05),
    hoop(3.7, 2.1),
    // two bars left to cool in it
    metalled(limb(way(cask - 0.5, y + 4.6, z, cask - 1.1, y + 7.4, z - 0.4), 0.24, 6), SLEDGE, 1.2),
    metalled(limb(way(cask + 0.3, y + 4.6, z + 0.3, cask + 0.8, y + 6.6, z), 0.24, 6), SLEDGE, 1.2),
    ...[0, 1, 2].map((i) =>
      brick(
        box,
        y + 0.75 + i * 1.12,
        3.9 + 0.12 * i,
        1.04,
        z - 1.4,
        2.9,
        darker(DYE.oak, 0.34 + 0.09 * ((i * 2) % 3)),
        {
          rough: 1.3,
        },
      ),
    ),
    ...Array.from({ length: 9 }, (_, i) =>
      shifted(
        dyed(ball(0.62 + 0.1 * (i % 3), 0.55, 0.6, 5), DYE.soot, { rough: 0.8 }),
        box - 1.5 + ((i * 4) % 9) * 0.38,
        y + 3.5 + 0.35 * ((i * 5) % 3) * (1 - Math.abs(((i * 4) % 9) - 4) / 5),
        z - 0.8 + 0.8 * (i % 3),
      ),
    ),
  ];
}

// ---- all of it ----

const RED: Smith = {
    shirt: DYE.red,
    hair: [0.15, 0.05, 0.018],
    beard: { long: 3.6, wide: 1.9, fork: 0 },
    brow: 3.6,
    hat: roundCap,
  },
  BLUE: Smith = {
    shirt: DYE.blue,
    hair: [0.45, 0.42, 0.38],
    beard: { long: 4.6, wide: 1.1, fork: 1.2 },
    brow: 4,
    hat: flatCap,
  };

/** Where the fire is to one of them, as his face is: before him, and to the side of him that is to the anvil. */
const BESIDE: Vec3 = [10, FIRE[1] - NECK.y, 8.4];
/** How many coals there are, how many tongues of flame, and how many sparks fly. */
const COALS = 17,
  FLAMES = 7,
  SPARKS = 13,
  /** How many places each spark is drawn at, one after the other, and how long there is between them. */
  TAIL = 3,
  LATE = 0.009;

/** A tongue of flame. */
const tongue = (): Mesh =>
  carved(
    through(
      [
        [0.1, 0],
        [0.72, 0.5],
        [0.62, 1.3],
        [0.2, 2],
        [0.3, 3.2],
        [-0.42, 2.2],
        [-0.62, 1.1],
        [-0.5, 0.3],
      ],
      2,
    ),
    0,
    0.3,
    { edge: 0.25, swell: 0, steps: 1 },
  );

export function play({ set, actor, show, pose: turnTo, shine }: Boards): Play {
  const { stone, wood, rest } = room(),
    lit = (mesh: Mesh, x: number, y: number) => warmed(mesh, [FIRE[0] - x, FIRE[1] - y, FIRE[2]], 24, 0.5);
  set(POURED, ...stone, ...forge(), ...anvil());
  set(GRAIN, ...wood);
  set(
    OILED,
    ...rest,
    ...before(),
    ...legs(),
    ...legs().map(mirrored),
    ...farArm(DYE.red, [-10.4, 3.6, 2.8], [-8.2, IRON + 0.95, 4.6]),
    ...tongs(),
  );

  const smith = (who: Smith, side: 1 | -1) => {
    const about = (mesh: Mesh) => (side > 0 ? mirrored(mesh) : mesh),
      other = side > 0 ? farArm(who.shirt, [-10.3, 2.9, 3], [-10.6, 2.9, 5.6]) : [];
    return {
      side,
      body: actor(
        about(
          mergeMeshes([
            lit(mergeMeshes(body(who.shirt)), WAIST.x, WAIST.y),
            ...other.map((mesh) => shifted(mesh, -WAIST.x, -WAIST.y)),
          ]),
        ),
        OILED,
      ),
      head: actor(about(warmed(head(who), BESIDE, 24, 0.3)), OILED),
      arm: actor(about(arm(who.shirt)), OILED),
    };
  };
  const both = [smith(RED, -1), smith(BLUE, 1)];

  const glows = (mesh: Mesh) => dyed(mesh, GREY, { glow: 1 }),
    // a coal is alight underneath, and black on the top
    coals = actor(
      faded(glows(ball(0.8, 0.62, 0.7, 6)), 1, -0.5, 0.2, [0.7, 0.12, 0.012], [0.04, 0.006, 0.004]),
      PAINT.lamp,
      COALS,
      true,
    ),
    flames = actor(
      faded(glows(tongue()), 1, 0.2, 2.9, [0.6, 0.36, 0.08], [0.5, 0.035, 0.004]),
      PAINT.lamp,
      FLAMES,
      true,
    ),
    bar = actor(
      shifted(
        faded(glows(blocked(5.6, BAR, -0.55, 1.1, 0.2)), 0, 0.6, -2.7, [0.62, 0.5, 0.4], [0.12, 0.02, 0.01]),
        -1.2,
        0,
      ),
      PAINT.lamp,
      1,
      true,
    ),
    sparks = actor(
      glows(
        lathed(
          [
            [0, -0.5],
            [0.5, 0],
            [0, 0.5],
          ],
          2,
          4,
        ),
      ),
      PAINT.lamp,
      SPARKS * TAIL,
      true,
    );

  // from the joint at his waist to the one at his shoulder, and to the one at his neck
  const [across, high] = [SHOULDER.x - WAIST.x, SHOULDER.y - WAIST.y],
    [neckAcross, neckHigh] = [NECK.x - WAIST.x, NECK.y - WAIST.y];

  return ({ act, jolt, a }, light) => {
    const pose = act as Smiths,
      since = pose.sparks;
    for (let i = 0; i < COALS; i++) {
      const x = (i - (COALS - 1) / 2) * 0.56;
      shine(
        coals,
        x,
        TABLE + 0.55 + 0.45 * ((i * 3) % 2) + 0.6 * (1 - (x / 5) ** 2),
        1.8 + 0.45 * ((i * 5) % 4),
        0.75 + 0.14 * ((i * 5) % 3),
        WHITE,
        0.42 + 0.2 * ((i * 7) % 3) + 0.25 * light + 0.1 * Math.sin(TAU * a + i * 2.1),
      );
    }
    for (let i = 0; i < FLAMES; i++)
      shine(
        flames,
        (i - (FLAMES - 1) / 2) * 1.15,
        TABLE + 0.7,
        1.3 + 0.35 * ((i * 3) % 4),
        0.62 + 0.32 * ((i * 5) % 3) * 0.7 + 0.1 * Math.sin(TAU * a + i * 1.7),
        WHITE,
        0.8 + 0.5 * light,
      );
    shine(bar, 0, IRON - BAR / 2, ARM_Z, 1, HOT, 1.1 + 1.6 * Math.exp(-4 * since) + 0.5 * light);

    for (let i = 0; i < 2; i++) {
      const { side, body, head, arm } = both[i],
        up = i ? pose.blue : pose.red,
        // where the one has come down on the other it is the one on top that is thrown up, and drops back by less and less
        knock = up < (i ? pose.red : pose.blue) ? 0 : jolt * Math.abs(Math.sin((1 - jolt) * 13)),
        lean = LEAN * up + 0.05 * knock,
        c = Math.cos(lean),
        s = Math.sin(lean),
        x = WAIST.x + across * c - high * s,
        y = WAIST.y + across * s + high * c,
        // the roller is as high as the rod has it, wherever his shoulder has gone
        lifted = Math.asin((SHOULDER.y + ROLLER.y + THROW * up - y) / REACH) - ROUND + 0.06 * knock;
      put(show, body, side, WAIST.x, WAIST.y, lean);
      put(show, arm, side, x, y, lifted);
      turnTo(
        head,
        -side * (WAIST.x + neckAcross * c - neckHigh * s),
        WAIST.y + neckAcross * s + neckHigh * c,
        NECK.z,
        0.16 - 0.26 * up - 0.2 * knock,
        -side * (LOOKS + 0.35 * jolt * Math.sin(jolt * 25)),
        -side * lean,
      );
    }

    if (since < 0.5)
      for (let i = 0; i < SPARKS * TAIL; i++) {
        const k = Math.floor(i / TAIL),
          t = Math.max(0, since - LATE * (i % TAIL)),
          side = k % 2 ? 1 : -1,
          along = side * (4 + ((k * 7) % 13)),
          from = jolt > 0.05 ? IRON + HAMMER.h : IRON;
        shine(
          sparks,
          side * 1.1 + along * t,
          from + (5 + ((k * 5) % 7) * 2) * t - 42 * t * t,
          ARM_Z + 1.4 + ((k * 3) % 4) * 0.5,
          (0.56 - 0.13 * (i % TAIL)) * (1 - 1.7 * since),
          SPARK,
          3.4 - (i % TAIL),
        );
      }
  };
}
/** Something of the one on the left, or as his mirror has it. */
const put = (show: Boards['show'], pool: Pool, side: 1 | -1, x: number, y: number, angle: number) => {
  show(pool, -side * x, y, 0, -side * angle);
};
