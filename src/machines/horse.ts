/**
 * A horse in two halves on two reels of picture cards, as in the peep shows at the end of a pier, with its front off: the
 * spring's reel has its hindquarters and the last wheel's its head, its fore feet and the jockey on it.
 *
 * Each of the two shafts goes up at the side as a pillar of the show, and has a wheel of pegs on it. That turns another
 * on the end of a reel's axle, peg for peg, so that a reel goes round once for each turn of its shaft. The spring's is under
 * the one it turns and the last wheel's is over it, since it is the front of both reels that has to go down.
 *
 * Out of the core of a reel there stand sixteen cards. A brass finger holds the one that is before the eye by its top edge,
 * and all that are to come are behind it. As the core goes round the card is drawn out from under the finger, and flicks
 * down on to those that have been, and there is the next.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, SURFACE_VERTEX, type Mesh } from 'artshape-render/mesh/types';
import { CARDS, type Horse } from '../acts/horse';
import {
  ball,
  blocked,
  carved,
  darker,
  DYE,
  dyed,
  GRAIN,
  lathed,
  limb,
  MATT,
  metalled,
  mixed,
  oval,
  POURED,
  rise,
  sheet,
  shifted,
  tipped,
  VARNISH,
  type Dye,
} from '../carve';
import { each, lamp, PAINT, WARM } from '../craft';
import type { Finish } from '../finishes';
import { AXLES } from '../level';
import type { Pool } from '../pool';
import { STAGE } from '../stage';
import { floorAt, shaft, type Boards, type Play } from './boards';

const TAU = Math.PI * 2,
  RIGHT = Math.PI / 180;

// ---- where it all is ----

/** The axles of the two reels: how high, how deep; how thick the core is that the cards stand out from; how far out the leaves come. */
const AXLE = { y: 0, z: 6.6 },
  CORE = 1.05,
  REEL = 4;
/** How large a card is, how far back it leans on the finger that holds it, and how far over it falls. */
const CARD = { w: 14.5, h: 13.3, edge: 0.45, thick: 0.16 },
  LEAN = 13 * RIGHT,
  OVER = 101 * RIGHT,
  /**
   * How much less deep it is than it is tall as it comes down to the front, where there is not the room for all of it: seen
   * from there nobody can tell.
   */
  NEAR = 0.22;
/** The top edge of the card that is before the eye. */
const EDGE = {
  y: AXLE.y + (CORE + CARD.h) * Math.cos(LEAN),
  z: AXLE.z - (CORE + CARD.h) * Math.sin(LEAN),
};
/** How far off the back of the well each shaft stands. */
export const stands = [AXLE.z, AXLE.z] as const;

// ---- what a card is drawn with ----

/** How many places there may be on a card, both halves of it. */
const ROOM = 6000;
/**
 * A picture as it is made: its places, which way each of them faces, its colours with how much light it gives of its own and
 * how open it is to what falls on it, and the corners of its faces. One is drawn on for all sixteen, or there is no end to
 * the lists that are made and thrown away.
 */
class Ink {
  readonly p = new Float32Array(ROOM * 3);
  readonly n = new Float32Array(ROOM * 3);
  readonly c = new Float32Array(ROOM * 5);
  readonly t = new Uint32Array(ROOM * 6);
  dots = 0;
  corners = 0;
  clear() {
    this.dots = this.corners = 0;
  }
  /** One place more, of a colour that is so far from one to another, and how it takes the light. */
  dot(x: number, y: number, z: number, nx: number, ny: number, nz: number, a: Dye, b: Dye, k: number, take: Take) {
    const i = this.dots++,
      { p, n, c } = this;
    p[i * 3] = x;
    p[i * 3 + 1] = y;
    p[i * 3 + 2] = z;
    n[i * 3] = nx;
    n[i * 3 + 1] = ny;
    n[i * 3 + 2] = nz;
    c[i * 5] = a[0] + (b[0] - a[0]) * k;
    c[i * 5 + 1] = a[1] + (b[1] - a[1]) * k;
    c[i * 5 + 2] = a[2] + (b[2] - a[2]) * k;
    c[i * 5 + 3] = take.own;
    c[i * 5 + 4] = take.open;
    return i;
  }
  face(a: number, b: number, c: number) {
    this.t[this.corners++] = a;
    this.t[this.corners++] = b;
    this.t[this.corners++] = c;
  }
}
/**
 * How much of its light a thing gives of its own, and how open it is to the lamps. The paper gives the more of the two, so
 * that a card that is tilted as it falls is as bright as one that is not, and sixteen of them going by do not flicker. What is
 * drawn on it is lit as anything else is.
 */
interface Take {
  readonly own: number;
  readonly open: number;
}
const PAPER: Take = { own: 0.74, open: 0.45 },
  PRINT: Take = { own: 0.16, open: 1 };

interface Stroke {
  readonly dye: Dye;
  /** What it is where the light runs along it. */
  readonly sheen?: Dye;
  /** How far off the card it begins, and how far it swells for each unit it is wide. */
  readonly z?: number;
  readonly swell?: number;
  /** How many faces it has across it, and along it from each of its places to the next. */
  readonly around?: number;
  readonly fine?: number;
}
/** A round stroke through these, as thick at each as it is told and swelling off the card: a leg, a neck, a tail. */
function stroke(ink: Ink, path: readonly Vec2[], thick: readonly number[], how: Stroke) {
  const { dye, sheen = dye, z = 0, swell = 0.34, around = 5, fine = 2 } = how,
    n = path.length - 1,
    rings = n * fine,
    first = ink.dots,
    low = darker(dye, 0.5);
  let x = 0,
    y = 0,
    dx = 0,
    dy = 0,
    r = 0,
    made = 0;
  const ringed = (over: number) => {
    const wide = Math.sqrt(Math.max(0, 1 - over * over));
    for (let j = 0; j <= around; j++) {
      const a = (Math.PI * j) / around,
        c = Math.cos(a) * wide,
        s = Math.sin(a) * wide,
        nx = dx * over - dy * c,
        ny = dy * over + dx * c,
        // how much it is turned to the lamp
        lit = -0.45 * nx + 0.72 * ny + 0.53 * s,
        bright = lit > 0.5;
      ink.dot(
        x + nx * r,
        y + ny * r,
        z + s * r * swell,
        nx,
        ny,
        s + 0.15,
        bright ? dye : low,
        bright ? sheen : dye,
        bright ? rise(0.5, 1, lit) : rise(-0.5, 0.45, lit),
        PRINT,
      );
    }
    made++;
  };
  for (let i = 0; i <= rings; i++) {
    const s = Math.min(n - 1, Math.floor(i / fine)),
      t = i / fine - s,
      a = path[Math.max(0, s - 1)],
      b = path[s],
      c = path[s + 1],
      d = path[Math.min(n, s + 2)],
      px = 2 * a[0] - 5 * b[0] + 4 * c[0] - d[0],
      py = 2 * a[1] - 5 * b[1] + 4 * c[1] - d[1],
      qx = 3 * b[0] - a[0] - 3 * c[0] + d[0],
      qy = 3 * b[1] - a[1] - 3 * c[1] + d[1];
    x = b[0] + 0.5 * t * (c[0] - a[0] + t * (px + t * qx));
    y = b[1] + 0.5 * t * (c[1] - a[1] + t * (py + t * qy));
    dx = c[0] - a[0] + t * (2 * px + 3 * t * qx);
    dy = c[1] - a[1] + t * (2 * py + 3 * t * qy);
    const long = Math.hypot(dx, dy) || 1;
    dx /= long;
    dy /= long;
    r = thick[s] + (thick[s + 1] - thick[s]) * t;
    // it is round at both its ends
    if (!i) {
      ringed(-1);
      ringed(-0.7);
    }
    ringed(0);
    if (i === rings) {
      ringed(0.7);
      ringed(1);
    }
  }
  for (let k = 0; k + 1 < made; k++)
    for (let j = 0; j < around; j++) {
      const o = first + k * (around + 1) + j,
        up = o + around + 1;
      ink.face(o, o + 1, up + 1);
      ink.face(o, up + 1, up);
    }
}
/** A round thing that swells off the card, in few faces: a leaf of a hedge, a cloud. */
function blob(ink: Ink, x: number, y: number, rx: number, ry: number, z: number, dye: Dye, sheen: Dye) {
  const sides = 7,
    middle = ink.dot(x, y, z + 0.3 * ry, 0, 0, 1, dye, sheen, 0.35, PRINT),
    low = darker(dye, 0.55);
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * TAU + 0.3,
        far = k ? 1 : 0.62,
        c = Math.cos(a),
        s = Math.sin(a),
        lit = far * (0.75 * s - 0.5 * c);
      ink.dot(
        x + rx * far * c,
        y + ry * far * s,
        z + (k ? 0 : 0.22 * ry),
        far * c,
        far * s,
        1.15 - far,
        lit > 0 ? dye : low,
        lit > 0 ? sheen : dye,
        lit > 0 ? lit : 1 + lit,
        PRINT,
      );
      const next = (i + 1) % sides;
      if (!k) ink.face(middle, middle + 1 + i, middle + 1 + next);
      else {
        ink.face(middle + 1 + i, middle + 1 + sides + i, middle + 1 + sides + next);
        ink.face(middle + 1 + i, middle + 1 + sides + next, middle + 1 + next);
      }
    }
}
/** Something round and flat, that is a part of the paper: the sun, and the dark under the horse. */
function disc(ink: Ink, x: number, y: number, rx: number, ry: number, z: number, dye: Dye) {
  const sides = 24,
    middle = ink.dot(x, y, z, 0, 0, 1, dye, dye, 0, PAPER);
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * TAU;
    ink.dot(x + rx * Math.cos(a), y + ry * Math.sin(a), z, 0, 0, 1, dye, dye, 0, PAPER);
    ink.face(middle, middle + 1 + i, middle + 1 + ((i + 1) % sides));
  }
}
/** A strip from one side of the card to the other, between two lines that are told by how far along it is, from nought to one. */
function strip(
  ink: Ink,
  low: number,
  over: (u: number) => number,
  steps: number,
  z: number,
  foot: Dye,
  head: Dye,
  from = -CARD.w,
  to = CARD.w,
  take = PAPER,
) {
  for (let i = 0; i <= steps; i++) {
    const x = from + ((to - from) * i) / steps,
      o = ink.dot(x, low, z, 0, 0, 1, foot, foot, 0, take);
    ink.dot(x, over(i / steps), z, 0, 0, 1, head, head, 0, take);
    if (!i) continue;
    ink.face(o - 2, o, o + 1);
    ink.face(o - 2, o + 1, o - 1);
  }
}

// ---- the horse ----

/** How high it is at the withers, which all else of it is told in; and where the middle of it is along the two cards. */
const TALL = 6.75,
  MIDDLE = 1;
/** How high the ground is up a card. */
const GROUND = 1.45;
const HIDE: Dye = [0.085, 0.027, 0.012],
  GLOSS: Dye = [0.45, 0.18, 0.062],
  FAR: Dye = [0.075, 0.035, 0.022],
  BLACK: Dye = [0.02, 0.015, 0.015];

type Limb = readonly [number, number, number, number];
/**
 * How it is on one card, in degrees. A limb's parts are told by how far forward each is swung from straight down, from the
 * body to the hoof; the neck and the head by how far up they point.
 */
interface Pose {
  /** How far its forehand is up, and how far its hindquarters are tucked under it. */
  readonly pitch: number;
  readonly tuck: number;
  readonly neck: number;
  readonly head: number;
  /** How high the middle of it is, where no hoof is on the ground. */
  readonly high?: number;
  readonly nearHind: Limb;
  readonly farHind: Limb;
  readonly nearFore: Limb;
  readonly farFore: Limb;
  /** Which way its tail goes: at the dock, on from there, and at the end. */
  readonly tail: readonly [number, number, number];
}
/**
 * The four of a gallop: bunched in the air, down on the hind feet, stretched out, and over its fore feet. It goes well up and
 * down with them, so that two halves of it that are not of one card do not meet along its back.
 */
const BUNCHED: Pose = {
    pitch: 0,
    tuck: 14,
    neck: 32,
    head: -40,
    high: 0.86,
    nearHind: [50, -30, 30, 10],
    farHind: [58, -12, 40, 25],
    nearFore: [-45, 30, -80, -110],
    farFore: [-60, -5, -95, -130],
    tail: [200, 215, 235],
  },
  HINDS: Pose = {
    pitch: 9,
    tuck: 13,
    neck: 38,
    head: -38,
    nearHind: [55, 0, 32, 42],
    farHind: [40, -18, 18, 45],
    nearFore: [-25, 62, 20, 10],
    farFore: [-20, 75, 50, 40],
    tail: [190, 205, 230],
  },
  STRETCHED: Pose = {
    pitch: 1,
    tuck: -6,
    neck: 22,
    head: -34,
    nearHind: [14, -66, -62, -30],
    farHind: [0, -70, -76, -88],
    nearFore: [-12, 80, 72, 62],
    farFore: [-24, 58, 56, 62],
    tail: [178, 185, 205],
  },
  FORES: Pose = {
    pitch: -10,
    tuck: 4,
    neck: 21,
    head: -38,
    nearHind: [10, -60, -85, -120],
    farHind: [25, -45, -40, -60],
    nearFore: [-50, -5, -8, 40],
    farFore: [-65, -35, -85, -120],
    tail: [185, 195, 215],
  };
/** The sixteen of them: two strides of a gallop, and between them the leap. */
const POSES: readonly Pose[] = [
  BUNCHED,
  HINDS,
  STRETCHED,
  FORES,
  // it gathers itself
  {
    pitch: 9,
    tuck: 16,
    neck: 44,
    head: -42,
    high: 0.72,
    nearHind: [56, -20, 32, 30],
    farHind: [60, -10, 38, 30],
    nearFore: [-45, 25, -70, -100],
    farFore: [-55, -12, -20, 0],
    tail: [200, 220, 240],
  },
  {
    pitch: 17,
    tuck: 14,
    neck: 50,
    head: -40,
    nearHind: [52, -32, 14, 48],
    farHind: [46, -36, 8, 45],
    nearFore: [-35, 50, -55, -90],
    farFore: [-40, 35, -75, -110],
    tail: [205, 230, 250],
  },
  // and springs
  {
    pitch: 22,
    tuck: 0,
    neck: 44,
    head: -34,
    nearHind: [8, -38, -22, 15],
    farHind: [2, -42, -28, 5],
    nearFore: [-25, 75, -60, -95],
    farFore: [-30, 62, -75, -110],
    tail: [215, 235, 255],
  },
  {
    pitch: 19,
    tuck: -8,
    neck: 36,
    head: -34,
    high: 0.99,
    nearHind: [-8, -58, -52, -60],
    farHind: [-15, -62, -58, -75],
    nearFore: [-20, 85, -70, -110],
    farFore: [-25, 72, -85, -120],
    tail: [205, 215, 235],
  },
  {
    pitch: 4,
    tuck: 2,
    neck: 22,
    head: -34,
    high: 1.08,
    nearHind: [8, -65, -85, -110],
    farHind: [0, -68, -78, -100],
    nearFore: [-20, 82, -62, -100],
    farFore: [-22, 70, -78, -110],
    tail: [180, 170, 190],
  },
  {
    pitch: -12,
    tuck: 4,
    neck: 14,
    head: -32,
    high: 1.04,
    nearHind: [25, -72, -40, -70],
    farHind: [18, -75, -50, -80],
    nearFore: [-20, 75, 10, -10],
    farFore: [-22, 62, -20, -50],
    tail: [165, 150, 165],
  },
  {
    pitch: -22,
    tuck: 6,
    neck: 8,
    head: -32,
    high: 0.88,
    nearHind: [25, -70, -30, -60],
    farHind: [32, -65, -20, -50],
    nearFore: [-22, 45, 42, 40],
    farFore: [-28, 30, 22, 20],
    tail: [150, 130, 150],
  },
  // down on its fore feet
  {
    pitch: -22,
    tuck: 10,
    neck: 14,
    head: -34,
    nearHind: [40, -58, -5, -35],
    farHind: [48, -50, 5, -20],
    nearFore: [-30, 28, 26, 40],
    farFore: [-45, 2, -2, 45],
    tail: [155, 140, 165],
  },
  {
    pitch: -7,
    tuck: 18,
    neck: 32,
    head: -40,
    nearHind: [58, -15, 25, 20],
    farHind: [62, -5, 35, 30],
    nearFore: [-60, -25, -22, 15],
    farFore: [-65, -30, -90, -130],
    tail: [180, 190, 215],
  },
  HINDS,
  STRETCHED,
  FORES,
];

/** How long each part of a hind leg is and of a fore leg, and how thick at each of its joints. */
const HIND = [0.26, 0.275, 0.225, 0.13],
  FORE = [0.2, 0.25, 0.185, 0.125],
  HIND_THICK = [0.15, 0.108, 0.05, 0.036, 0.032],
  FORE_THICK = [0.12, 0.078, 0.046, 0.035, 0.032];
/** And how long each part of its tail. */
const TAIL = [0.16, 0.2, 0.26];
const thick = (r: readonly number[]) => r.map((v) => v * TALL);

/** The horse and who is on it. */
function horse(ink: Ink, pose: Pose) {
  const c = Math.cos(pose.pitch * RIGHT),
    s = Math.sin(pose.pitch * RIGHT),
    ct = Math.cos(pose.tuck * RIGHT),
    st = Math.sin(pose.tuck * RIGHT);
  let up = GROUND + TALL * (pose.high ?? 0);
  /** A place on its body, and one on its hindquarters, which are bent under it. */
  const on = (x: number, y: number): Vec2 => [MIDDLE + TALL * (x * c - y * s), up + TALL * (x * s + y * c)],
    behind = (x: number, y: number): Vec2 => {
      const u = x + 0.12;
      return on(u * ct - y * st - 0.12, u * st + y * ct);
    };
  const leg = (from: Vec2, turns: Limb, long: readonly number[]): Vec2[] => {
    const out = [from];
    let [x, y] = from;
    for (let i = 0; i < 4; i++) {
      x += TALL * long[i] * Math.sin(turns[i] * RIGHT);
      y -= TALL * long[i] * Math.cos(turns[i] * RIGHT);
      out.push([x, y]);
    }
    return out;
  };
  const legs = [
    leg(behind(-0.36, 0.05), pose.farHind, HIND),
    leg(on(0.42, 0.02), pose.farFore, FORE),
    leg(behind(-0.37, 0.04), pose.nearHind, HIND),
    leg(on(0.41, 0), pose.nearFore, FORE),
  ];
  // it stands on whichever of its feet is the lowest, where it is not told that it is in the air
  if (pose.high === undefined) {
    const by = GROUND + 0.22 - Math.min(...legs.map((l) => l[4][1]));
    up += by;
    for (const l of legs) for (const joint of l) joint[1] += by;
  }
  const [farHind, farFore, nearHind, nearFore] = legs;

  // the dark of it on the grass, less of it the higher it is
  disc(ink, MIDDLE, GROUND - 0.42, 6 - 2 * rise(0.75, 1.05, (up - GROUND) / TALL), 0.42, 0.03, SHADE);

  const limbed = (l: readonly Vec2[], r: readonly number[], near: boolean, z: number) => {
    const around = near ? 5 : 4;
    stroke(ink, l.slice(0, 4), thick(r), { dye: near ? HIDE : FAR, sheen: near ? GLOSS : HIDE, z, around });
    // black from the knee down, and a hoof
    stroke(ink, l.slice(2), thick(r.slice(2).map((v) => v + 0.004)), {
      dye: BLACK,
      sheen: FAR,
      z: z + 0.05,
      around: 4,
    });
    const [a, b] = [l[3], l[4]];
    stroke(ink, [[a[0] + (b[0] - a[0]) * 0.72, a[1] + (b[1] - a[1]) * 0.72], b], thick([0.036, 0.05]), {
      dye: BLACK,
      sheen: DYE.stone,
      z: z + 0.1,
      fine: 1,
      around: 4,
    });
  };
  limbed(farHind, HIND_THICK, false, 0.04);
  limbed(farFore, FORE_THICK, false, 0.04);
  // the tail
  let [tx, ty] = behind(-0.52, 0.13);
  const hair: Vec2[] = [[tx, ty]];
  for (let i = 0; i < 3; i++) {
    tx += TAIL[i] * TALL * Math.cos(pose.tail[i] * RIGHT);
    ty += TAIL[i] * TALL * Math.sin(pose.tail[i] * RIGHT);
    hair.push([tx, ty]);
  }
  stroke(ink, hair, thick([0.034, 0.062, 0.07, 0.006]), { dye: BLACK, sheen: HIDE, z: 0.05, fine: 3, around: 4 });
  // and a lock of it that hangs lower
  stroke(
    ink,
    [hair[1], [(hair[1][0] + hair[2][0]) / 2, (hair[1][1] + hair[2][1]) / 2 - 0.25], [tx + 0.35, ty - 0.55]],
    thick([0.03, 0.045, 0.004]),
    {
      dye: BLACK,
      sheen: HIDE,
      z: 0.04,
    },
  );
  // the body, the neck and the head
  const coat = { dye: HIDE, sheen: GLOSS, z: 0.12 },
    withers = on(0.3, 0.05),
    [na, ha] = [pose.neck * RIGHT, pose.head * RIGHT],
    [hc, hs] = [Math.cos(ha), Math.sin(ha)],
    poll: Vec2 = [withers[0] + TALL * 0.47 * Math.cos(na), withers[1] + TALL * 0.47 * Math.sin(na) + 0.3],
    /** A place on its head, so far along from the poll to the nose and so far up out of it. */
    nose = (t: number, side = 0): Vec2 => [
      poll[0] + TALL * (t * hc - side * hs),
      poll[1] + TALL * (t * hs + side * hc),
    ],
    [mx, my] = [(withers[0] + poll[0]) / 2, (withers[1] + poll[1]) / 2];
  stroke(
    ink,
    [behind(-0.41, 0.04), behind(-0.28, 0.045), on(-0.1, 0.01), on(0.1, 0), on(0.28, 0.01), on(0.4, 0.02)],
    thick([0.16, 0.19, 0.188, 0.212, 0.222, 0.16]),
    { ...coat, around: 8 },
  );
  stroke(ink, [on(0.28, 0.06), [mx + 0.1, my], poll], thick([0.2, 0.125, 0.085]), { ...coat, z: 0.16, around: 7 });
  stroke(ink, [nose(-0.02), nose(0.1, -0.01), nose(0.24), nose(0.33)], thick([0.075, 0.084, 0.052, 0.046]), {
    ...coat,
    z: 0.25,
  });
  for (const side of [0.02, -0.03])
    stroke(ink, [nose(-0.02 + side, 0.05), nose(-0.06 + side, 0.15)], thick([0.026, 0.008]), {
      ...coat,
      z: 0.3,
      fine: 1,
      around: 3,
    });
  // its eye, and the crest of its mane
  stroke(ink, [nose(0.07, 0.03), nose(0.09, 0.025)], thick([0.016, 0.016]), {
    dye: BLACK,
    z: 0.85,
    fine: 1,
    around: 3,
  });
  stroke(ink, [nose(-0.03, 0.085), [mx - 0.42, my + 0.74], on(0.27, 0.215)], thick([0.022, 0.046, 0.012]), {
    dye: BLACK,
    sheen: HIDE,
    z: 0.35,
  });
  limbed(nearHind, HIND_THICK, true, 0.3);
  limbed(nearFore, FORE_THICK, true, 0.3);
  jockey(ink, on, nose(0.3));
}

const SILK = { dye: DYE.blue, sheen: [0.3, 0.5, 0.95] as Dye },
  BREECHES: Dye = [0.9, 0.84, 0.72];
/** He is all on the last wheel's half, and in its colours. */
function jockey(ink: Ink, on: (x: number, y: number) => Vec2, mouth: Vec2) {
  const hand = on(0.44, 0.26);
  // the rein, and the saddle
  stroke(ink, [hand, mouth], [0.07, 0.07], { dye: BLACK, z: 0.9, fine: 1, around: 3 });
  stroke(ink, [on(0.02, 0.235), on(0.22, 0.225)], thick([0.03, 0.03]), { dye: BLACK, z: 0.6, fine: 1 });
  // boot, breeches, back, arm, head and cap
  stroke(ink, [on(0.25, 0.14), on(0.17, 0), on(0.13, -0.1), on(0.2, -0.125)], thick([0.045, 0.042, 0.032, 0.026]), {
    dye: BLACK,
    sheen: DYE.stone,
    z: 0.75,
  });
  stroke(ink, [on(0, 0.32), on(0.12, 0.265), on(0.26, 0.16)], thick([0.085, 0.07, 0.046]), { dye: BREECHES, z: 0.7 });
  stroke(ink, [on(0.02, 0.35), on(0.16, 0.425), on(0.3, 0.43)], thick([0.075, 0.09, 0.075]), { ...SILK, z: 0.72 });
  stroke(ink, [on(0.28, 0.42), on(0.32, 0.31), hand], thick([0.05, 0.038, 0.028]), { ...SILK, z: 0.95 });
  stroke(ink, [on(0.41, 0.475), on(0.43, 0.47)], thick([0.05, 0.05]), { dye: DYE.skin, z: 0.8, fine: 1 });
  stroke(ink, [on(0.385, 0.522), on(0.43, 0.515)], thick([0.058, 0.05]), { ...SILK, z: 0.95, fine: 1 });
  stroke(ink, [on(0.45, 0.505), on(0.525, 0.488)], thick([0.02, 0.012]), { ...SILK, z: 1, fine: 1, around: 3 });
}

// ---- where it goes ----

const SKY: Dye = [0.95, 0.8, 0.52],
  DAWN: Dye = [0.96, 0.7, 0.38],
  SUN: Dye = [1, 0.76, 0.4],
  HILLS: Dye = [0.6, 0.55, 0.36],
  TURF: Dye = [0.36, 0.33, 0.12],
  SHADE: Dye = darker(TURF, 0.42),
  HEDGE: Dye = [0.07, 0.17, 0.045],
  LEAVES: Dye = [0.27, 0.42, 0.1];
/** How far everything goes by from one card to the next, on which the hedge is under the horse, and how high it is. */
const GOES = 4.2,
  UNDER = 8,
  HIGH = 2.9;

/** A hedge that was cut square and has grown since: how far along it each clump of leaves is, how high, and how large. */
const CLUMPS: readonly (readonly [number, number, number])[] = [
  [-0.7, 0.5, 1.05],
  [0.8, 0.45, 1.1],
  [0.1, 1.2, 1.25],
  [-1.05, 1.45, 0.75],
  [1.15, 1.5, 0.8],
  [-1.35, 0.7, 0.6],
  [1.5, 0.75, 0.6],
  [0.05, 0.45, 0.6],
  [-0.55, 2.15, 0.78],
  [0.6, 2.25, 0.72],
  [1.35, 2.2, 0.5],
  [-1.3, 2.25, 0.48],
  [-0.1, 1.75, 0.5],
  [0.75, 1.35, 0.45],
  [-0.8, 1.2, 0.42],
  [0.05, 2.6, 0.45],
];
function hedge(ink: Ink, x: number) {
  CLUMPS.forEach(([u, v, r], i) => {
    const high = 0.55 + 0.2 * v + ((i * 5) % 4) * 0.05;
    blob(ink, x + u, GROUND + v, r, r * 0.85, 0.04 + i * 0.02, darker(HEDGE, high), darker(LEAVES, high));
  });
  // and shoots that stand up out of the top of it
  for (let i = 0; i < 7; i++) {
    const u = x + (i - 3) * 0.48,
      foot = GROUND + HIGH - 0.5 - 0.06 * (i - 3) ** 2;
    stroke(
      ink,
      [
        [u, foot],
        [u + ((i * 5) % 7) * 0.09 - 0.27, foot + 0.65 + ((i * 7) % 4) * 0.14],
      ],
      [0.14, 0.03],
      {
        dye: HEDGE,
        sheen: LEAVES,
        z: 0.3,
        fine: 1,
        around: 3,
      },
    );
  }
}

/** The post at the end of the straight: with the hedge there is something on every card that is on no other just there. */
function post(ink: Ink, x: number) {
  stroke(
    ink,
    [
      [x, GROUND + 0.1],
      [x, 9.4],
    ],
    [0.2, 0.17],
    { dye: [0.3, 0.2, 0.1], sheen: [0.6, 0.42, 0.2], z: 0.02, fine: 1, around: 4 },
  );
  disc(ink, x, 9.7, 1.05, 1.05, 0.14, HEDGE);
  disc(ink, x, 9.7, 0.66, 0.66, 0.2, SKY);
  disc(ink, x, 9.7, 0.3, 0.3, 0.26, HEDGE);
}

/** What is on one card, over both the halves of it. */
function picture(ink: Ink, i: number) {
  const { w, h, edge } = CARD;
  // the sky, the hills far off, and the grass, which are the same on them all
  strip(ink, GROUND, () => GROUND + 5, 2, 0, DAWN, SKY);
  strip(ink, GROUND + 5, () => h, 2, 0, SKY, SKY);
  disc(ink, 0, GROUND + 4.6, 4.6, 4.6, 0.005, SUN);
  strip(
    ink,
    GROUND - 0.1,
    (u) => GROUND + 0.9 + 0.5 * Math.sin(u * 9 + 0.6) + 0.35 * Math.sin(u * 21),
    20,
    0.01,
    mixed(HILLS, DAWN, 0.25),
    HILLS,
  );
  strip(ink, 0, () => GROUND, 2, 0.02, darker(TURF, 0.75), TURF);
  // what goes by: grass, and the hedge
  for (let k = -3; k <= 3; k++) {
    const x = (k * 3 - (i % 3)) * GOES + 1.5;
    if (Math.abs(x) > w - 1.2) continue;
    for (let n = 0; n < 3; n++) {
      const lean = (n - 1) * 0.4;
      stroke(
        ink,
        [
          [x + lean * 0.6, 0.75],
          [x + lean * 1.8, 1.5 - Math.abs(lean) * 0.5],
        ],
        [0.13, 0.03],
        {
          dye: SHADE,
          z: 0.03,
          fine: 1,
          around: 3,
        },
      );
    }
  }
  const at = GOES * (UNDER - i) + 0.4;
  if (Math.abs(at) < w - 2.2) hedge(ink, at);
  const by = GOES * ((i < UNDER ? 0 : CARDS) - i) + 0.4;
  if (Math.abs(by) < w - 1.6) post(ink, by);
  horse(ink, POSES[i]);
  // its edge: red on the spring's half and blue on the last wheel's, and none where the two meet
  for (let way = -1; way <= 1; way += 2) {
    const dye = way < 0 ? RED : BLUE,
      x = way * w,
      inner = way * (w - edge);
    strip(ink, 0, () => edge, 1, 0.07, dye, dye, 0, x, PRINT);
    strip(ink, h - edge, () => h, 1, 0.07, dye, dye, 0, x, PRINT);
    strip(ink, 0, () => h, 1, 0.07, dye, dye, inner, x, PRINT);
  }
}
/** The two colours, as they are on what is bright round them. */
const RED: Dye = [0.5, 0.03, 0.02],
  BLUE: Dye = [0.03, 0.13, 0.5];

/** Half of a card with another of the same half on the back of it, as it is put together. */
class Pasted {
  private readonly p = new Float32Array(ROOM * 3);
  private readonly n = new Float32Array(ROOM * 3);
  private readonly s = new Float32Array(ROOM * SURFACE_VERTEX);
  private readonly t = new Uint32Array(ROOM * 6);
  private readonly kept = new Int32Array(ROOM);
  private dots = 0;
  private corners = 0;

  /**
   * The half of a picture that is to this side of where the cards meet, cut off just there, so that what is on the one goes
   * on on the other. It is told from the middle of its own half; and on the back it is turned about that.
   */
  add({ p, n, c, t, dots, corners }: Ink, way: 1 | -1, back: boolean) {
    const { kept } = this,
      turn = back ? -1 : 1;
    kept.fill(-1, 0, dots);
    /** A place that is there, or where the line from it to another is cut. */
    const put = (a: number, b: number, f: number) => {
      const i = this.dots++,
        s = i * SURFACE_VERTEX;
      this.p[i * 3] = turn * ((a === b ? p[a * 3] : 0) - (way * CARD.w) / 2);
      this.p[i * 3 + 1] = p[a * 3 + 1] + (p[b * 3 + 1] - p[a * 3 + 1]) * f;
      this.p[i * 3 + 2] = turn * (CARD.thick / 2 + p[a * 3 + 2] + (p[b * 3 + 2] - p[a * 3 + 2]) * f);
      this.n[i * 3] = turn * (n[a * 3] + (n[b * 3] - n[a * 3]) * f);
      this.n[i * 3 + 1] = n[a * 3 + 1] + (n[b * 3 + 1] - n[a * 3 + 1]) * f;
      this.n[i * 3 + 2] = turn * (n[a * 3 + 2] + (n[b * 3 + 2] - n[a * 3 + 2]) * f);
      // each colour is up to twice what the finish is
      for (let k = 0; k < 3; k++) this.s[s + k] = 2 * (c[a * 5 + k] + (c[b * 5 + k] - c[a * 5 + k]) * f);
      this.s[s + 3] = c[a * 5 + 4];
      this.s[s + 4] = this.s[s + 5] = 0;
      this.s[s + 6] = 1;
      this.s[s + 7] = c[a * 5 + 3];
      return i;
    };
    for (let i = 0; i < corners; i += 3) {
      let first = -1,
        last = -1;
      for (let k = 0; k < 3; k++) {
        const a = t[i + k],
          b = t[i + ((k + 1) % 3)],
          u = p[a * 3] * way,
          v = p[b * 3] * way;
        // so far as it goes round, a face is made of each corner after the second
        for (let cut = 0; cut < 2; cut++) {
          if (cut ? u * v >= 0 : u < 0) continue;
          const o = cut ? put(a, b, u / (u - v)) : kept[a] < 0 ? (kept[a] = put(a, a, 0)) : kept[a];
          if (first < 0) first = o;
          else {
            if (last >= 0) {
              this.t[this.corners++] = first;
              this.t[this.corners++] = last;
              this.t[this.corners++] = o;
            }
            last = o;
          }
        }
      }
    }
  }
  /** What has been put together, for another to be begun. */
  done(): Mesh {
    const { dots, corners } = this;
    this.dots = this.corners = 0;
    return {
      positions: this.p.slice(0, dots * 3),
      normals: this.n.slice(0, dots * 3),
      uvs: new Float32Array(dots * 2),
      indices: this.t.slice(0, corners),
      surface: this.s.slice(0, dots * SURFACE_VERTEX),
    };
  }
}

/** The cards in pairs, back to back, each half of a pair a thing to draw: it is turned about for the other to be seen. */
function cards(): readonly (readonly [Mesh, Mesh])[] {
  const ink = new Ink(),
    red = new Pasted(),
    blue = new Pasted();
  return Array.from({ length: CARDS / 2 }, (_, i) => {
    for (let back = 0; back < 2; back++) {
      ink.clear();
      picture(ink, i + (back * CARDS) / 2);
      red.add(ink, -1, back > 0);
      blue.add(ink, 1, back > 0);
    }
    return [red.done(), blue.done()] as const;
  });
}

// ---- the reels ----

const LEAF: Dye = [0.7, 0.58, 0.38];
/** One that has been flicked down: it stands out of the core with those that went before it, and hangs over at its end. */
function leaf(): Mesh {
  const at = (u: number, v: number, off: number): Vec3 => {
    const r = CORE * 0.9 + (REEL - CORE * 0.9) * v,
      a = 15 * RIGHT * v * v * v;
    return [(0.5 - u) * (CARD.w - 0.3), r * Math.cos(a) + off * Math.sin(a), r * Math.sin(a) - off * Math.cos(a)];
  };
  return mergeMeshes([
    sheet(
      1,
      7,
      (u, v) => at(u, v, 0),
      (_, v) => darker(LEAF, 0.06 + 0.9 * v ** 4),
      { rough: 1.4 },
    ),
    // how thick it is, which is what is seen of it from before
    sheet(
      1,
      1,
      (u, v) => at(u, 1, 0.26 * v),
      () => [0.94, 0.84, 0.62],
      { rough: 1.4, glow: 0.12 },
    ),
  ]);
}
/** How far round one is as it comes down, how far apart they are, and how many are ever seen. */
const DOWN = 84 * RIGHT,
  STEP = TAU / CARDS,
  SEEN = 5;

/** The pegs of a wheel, how far out they stand on it, and how long they are. */
const PEGS = 9,
  PEGGED = 1.55,
  PEG = 1.25;
/** A wheel with pegs standing up out of its face, which is at nought, about y. */
const pegged = (dye: Dye, phase: number): Mesh =>
  mergeMeshes([
    dyed(
      lathed(
        [
          [0, -0.6],
          [PEGGED + 0.2, -0.6],
          [PEGGED + 0.42, -0.45],
          [PEGGED + 0.42, -0.15],
          [PEGGED + 0.25, 0],
          [0, 0],
        ],
        1,
        20,
      ),
      dye,
    ),
    each(PEGS, (k) => {
      const a = ((k + phase) / PEGS) * TAU;
      return shifted(
        dyed(
          lathed(
            [
              [0.25, 0],
              [0.25, PEG - 0.15],
              [0.12, PEG],
              [0, PEG],
            ],
            1,
            6,
          ),
          DYE.pine,
        ),
        PEGGED * Math.sin(a),
        0,
        PEGGED * Math.cos(a),
      );
    }),
  ]);

/** Where the pegs of a shaft's wheel and an axle's cross. */
const CROSS = AXLES.horse[1][0] * 10 - PEGGED;
/** All that goes round with one reel but its cards: the core, with a slot for the foot of each, and the wheel on the end of its axle. */
function reel(way: 1 | -1, dye: Dye): Mesh {
  const slots = CARDS,
    from = 0.45,
    to = CARD.w - 0.35;
  return mergeMeshes([
    sheet(
      slots * 4,
      1,
      (u, v) => {
        const a = u * TAU,
          r = CORE * (1 - 0.13 * (0.5 + 0.5 * Math.cos(a * slots)) ** 3);
        return [way > 0 ? from + (to - from) * v : (to - from) * v - to, r * Math.cos(a), r * Math.sin(a)];
      },
      (u) => darker(dye, 0.62 - 0.5 * (0.5 + 0.5 * Math.cos(u * TAU * slots)) ** 3),
    ),
    // the axle, where it goes through the leg
    shifted(
      dyed(
        lathed(
          [
            [0.42, 0],
            [0.42, 1.4],
          ],
          0,
          10,
        ),
        DYE.iron,
      ),
      way > 0 ? CARD.w - 0.7 : -CARD.w - 0.7,
      0,
    ),
    // a wheel about y with its pegs up is one about x with them out to the side
    shifted(tipped(pegged(dye, 0), 2, (-way * Math.PI) / 2), way * (CROSS - PEG / 2), 0),
  ]);
}

/** How high the shafts go, as the pillars of the show. */
const TOP = 14.3;
export const rods = (): readonly [Mesh, Mesh] => {
  const gap = PEGGED + PEG / 2,
    /** A collar of brass round it. */
    collar = (y: number, r: number) =>
      shifted(
        metalled(
          lathed(
            [
              [0.7, 0],
              [r, 0.1],
              [r, 0.5],
              [0.7, 0.6],
            ],
            1,
            16,
          ),
          DYE.brass,
          0.8,
        ),
        0,
        y,
      ),
    one = (dye: Dye, wheel: Mesh) => mergeMeshes([shaft(TOP, dye, 0.82), collar(TOP - 1.1, 1.12), collar(5, 1), wheel]);
  // a peg of the one goes between two of the other
  return [
    one(DYE.red, shifted(pegged(DYE.red, PEGS / 4 + 0.5), 0, AXLE.y - gap)),
    // turned over, which leaves each peg as far round the other way
    one(DYE.blue, shifted(tipped(pegged(DYE.blue, -PEGS / 4 - 0.5), 0, Math.PI), 0, AXLE.y + gap)),
  ];
};

// ---- the show ----

const VELVET: Dye = [0.13, 0.022, 0.05],
  IRON: Dye = [0.035, 0.06, 0.05];
/** Velvet at the back, dark, in deep folds. */
const drape = (): Mesh =>
  sheet(
    84,
    2,
    (u, v) => [(u - 0.5) * STAGE.w, -2.5 + 20 * v, 0.8 + 0.6 * Math.sin(u * TAU * 14)],
    (u, v) => darker(VELVET, (0.45 + 0.5 * Math.sin(u * TAU * 14 + 0.7)) * (1 - 0.45 * v)),
  );
/** What an axle runs in: a leg of iron at each end of a reel, seen edge on. The boards are lower to the front, and so is its foot. */
const leg = (x: number, wide: number): Mesh => {
  const [near, far] = [AXLE.z + 1.9, AXLE.z - 1.5].map((z) => floorAt(z) - 0.15);
  return shifted(
    tipped(
      dyed(
        carved(
          [
            [0.85, AXLE.y + 0.5],
            [0.5, AXLE.y + 0.95],
            [-0.5, AXLE.y + 0.95],
            [-0.85, AXLE.y + 0.5],
            [-1.9, near],
            [1.5, far],
          ],
          -wide / 2,
          wide,
          { edge: 0.08, swell: 0, steps: 1 },
        ),
        IRON,
      ),
      1,
      Math.PI / 2,
    ),
    x,
    0,
    AXLE.z,
  );
};
/** The board over it, with a line of gilt at its foot and a horseshoe in the middle for luck. */
const OVERHEAD = 15.2;
const board = (): Mesh => dyed(blocked(STAGE.w - 0.6, 2.7, 3.4, 2.7, 0.3), DYE.walnut);
const horseshoe = (): Mesh => {
  const shoe = Array.from({ length: 11 }, (_, i): Vec3 => {
    const a = (-0.5 + (i / 10 - 0.5) * 1.62) * Math.PI;
    return [0.78 * Math.cos(a), 0.8 * Math.sin(a), 0];
  });
  return mergeMeshes([
    dyed(carved(oval(4.6, 2.1, 28), 0, 0.3, { edge: 0.14, swell: 0.1, steps: 2 }), IRON),
    shifted(metalled(limb(shoe, 0.24, 8), DYE.gold, 0.8), 0, 0.08, 0.45),
  ]);
};
/** A lamp such as there is over a painting: a trough of brass on two arms, with the lights in it turned to the cards. */
const LIGHT = { x: 7.6, y: 13.9, z: 8.9, long: 7.8, r: 0.95 },
  BULBS = 3;
const trough = (): Mesh => {
  const { long, r } = LIGHT;
  return mergeMeshes([
    // from its back over the top and down before the lights
    metalled(
      sheet(1, 9, (u, v) => {
        const a = Math.PI * (0.86 - 0.98 * (1 - v));
        return [(u - 0.5) * long, r * Math.sin(a), r * Math.cos(a)];
      }),
      DYE.brass,
      0.85,
    ),
    ...[-1, 1].map((end) =>
      shifted(
        metalled(
          tipped(
            carved(oval(2 * r, 2 * r, 14), 0, 0.15, { edge: 0.06, swell: 0.12, steps: 1 }),
            1,
            (end * Math.PI) / 2,
          ),
          DYE.brass,
          0.9,
        ),
        (end * long) / 2,
        0,
      ),
    ),
    ...[-1, 1].map((end) =>
      metalled(
        limb(
          [
            [end * long * 0.3, 1.2, -3],
            [end * long * 0.3, 1.9, -1.4],
            [end * long * 0.3, 0.85, 0],
          ],
          0.17,
          6,
        ),
        DYE.brass,
      ),
    ),
  ]);
};
/** What holds a card by its top edge: a tongue of brass on a pin in the foot of the board, that gives as the card is drawn from under it. */
const FINGER = { x: 13, y: EDGE.y + 0.55, z: EDGE.z + 0.75 };
const finger = (): Mesh =>
  metalled(
    mergeMeshes([
      shifted(ball(0.72, 0.55, 0.2, 14), 0, -1, 0.12),
      limb(
        [
          [0, 0.2, -0.1],
          [0, 0, 0.42],
          [0, -0.9, 0.2],
        ],
        [0.3, 0.3, 0.34],
        8,
      ),
      shifted(
        lathed(
          [
            [0.2, 0],
            [0.42, 0.1],
            [0.42, 1],
            [0.2, 1.1],
          ],
          0,
          12,
        ),
        -0.55,
        0,
      ),
    ]),
    DYE.brass,
    1.1,
  );

// ---- how it goes ----

const CARDED: Finish = {
  albedo: [0.5, 0.5, 0.5],
  roughness: 0.6,
  surface: { coat: 0.3, coatRoughness: 0.35, glow: 1 },
  solid: false,
};

export function play({ set, actor, pose, shine }: Boards): Play {
  set(MATT, drape());
  set(POURED, leg(0, 0.5), leg(-CARD.w - 0.1, 0.4), leg(CARD.w + 0.1, 0.4));
  set(GRAIN, shifted(board(), 0, OVERHEAD));
  set(
    VARNISH,
    metalled(
      limb(
        [
          [-20.5, OVERHEAD - 1.2, 5.9],
          [20.5, OVERHEAD - 1.2, 5.9],
        ],
        0.2,
        8,
      ),
      DYE.gold,
      0.9,
    ),
    shifted(horseshoe(), 0, OVERHEAD - 0.25, 6),
    ...[-1, 1].map((way) => shifted(trough(), way * LIGHT.x, LIGHT.y, LIGHT.z)),
  );

  const pictures = cards().map((both) => both.map((mesh) => actor(mesh, CARDED, 1, true)) as [Pool, Pool]),
    leaves = actor(leaf(), MATT, SEEN * 2, true),
    reels = [actor(reel(-1, DYE.red), VARNISH), actor(reel(1, DYE.blue), VARNISH)],
    fingers = actor(finger(), VARNISH, 2),
    bulbs = actor(lamp(), PAINT.lamp, BULBS * 2, true);

  /** What was put on last is so bright. */
  const stained = (pool: Pool, bright: number) => {
    const o = (pool.count - 1) * 4,
      t = pool.tints!;
    t[o] = t[o + 1] = t[o + 2] = 0.5 * bright;
    t[o + 3] = pool.finish.roughness;
  };
  /** One card at `turn` over from upright, and so far back from where the finger has it. */
  const stood = (half: number, i: number, turn: number, back: number, bright: number) => {
    const pool = pictures[i % (CARDS / 2)][half],
      about = i >= CARDS / 2;
    pose(
      pool,
      (half - 0.5) * CARD.w,
      AXLE.y + CORE * Math.cos(turn),
      AXLE.z + CORE * Math.sin(turn) - back,
      about ? -turn : turn,
      about ? Math.PI : 0,
    );
    if (turn > 0) pool.matrices[(pool.count - 1) * 16 + 6] *= NEAR;
    // tilted away from the lamps it would be darker than the one behind it, and all of them together would flicker
    stained(pool, bright * (1 + 0.42 * rise(-LEAN, 60 * RIGHT, turn)));
  };
  return ({ a, b, act, jolt }, light, red, blue) => {
    const { cards: now, falls } = act as Horse,
      bright = 0.86 + 0.2 * light;
    for (let half = 0; half < 2; half++) {
      const f = falls[half],
        on = (half ? b : a) * CARDS,
        part = on - Math.floor(on),
        i = now[half],
        way = half ? 1 : -1;
      stood(half, i, -LEAN + (OVER + LEAN) * f * f, 0, bright);
      if (f > 0) stood(half, (i + 1) % CARDS, -LEAN, 0.9 * (1 - f), bright);
      // those that have been, going on round with the core
      for (let k = 0; k < SEEN; k++) {
        pose(leaves, (way * CARD.w) / 2, AXLE.y, AXLE.z, DOWN + STEP * (k + part), 0);
        stained(leaves, 0.84 + 0.05 * (((i + CARDS - k) * 5) % 4));
      }
      pose(reels[half], 0, AXLE.y, AXLE.z, TAU * (half ? blue : red), 0);
      // it is lifted as the card goes from under it, and is down again for the next; and both rattle where the two are at odds
      pose(
        fingers,
        way * FINGER.x,
        FINGER.y,
        FINGER.z,
        -0.9 * rise(0, 0.2, f) * (1 - rise(0.45, 0.95, f)) - 0.16 * jolt * (1 + Math.sin(30 * jolt)),
        0,
      );
      for (let k = 0; k < BULBS; k++)
        shine(bulbs, way * (LIGHT.x + (k - 1) * 2.5), LIGHT.y - 0.75, LIGHT.z, 0.42, WARM, 0.35 + 2.2 * light);
    }
  };
}
