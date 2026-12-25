/**
 * The toys, as they are drawn: twelve of them, each let into a round of the
 * plate, with its shafts running to it from the dials. What each does is
 * `toy.ts`'s to say; here it is only shown. Only the open level's is made, as
 * the level is opened, and what moves in it is pools of a fixed size.
 *
 * Each is made to a round of `ROUND`, its floor at nought and nothing in it
 * over `TALL`, and is let down into the plate by `FLOOR`. What runs on past
 * its edge below the plate's face is hidden by the plate, which is how a sea
 * goes by behind a window.
 */
import { circleOutline } from 'artshape-render/geom/outline';
import { circle } from 'artshape-render/geom/profile';
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { extrude } from 'artshape-render/mesh/extrude';
import { sweep } from 'artshape-render/mesh/sweep';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { moved, roundRect, turned, wire } from './cogs';
import { FINISH, finished, type Finish } from './finishes';
import type { Level, ToyKind } from './level';
import { CAP, liquid, lip, paneBolts, paneFrame, ROUND, tube, tubeCap, tubeGlint } from './ornaments';
import { Pool, type Colour } from './pool';
import type { Stand } from './stand';
import { hammer, part, shut, slide, TUNE, type Toy } from './toy';

const TAU = Math.PI * 2;
/** How deep the floor is, and how high over it anything may stand and be clear of a chain on the lower tier, in the largest there is. */
const FLOOR = -3.4;
export const TALL = 4.9;

// ---- what they are painted ----

const paint = (albedo: [number, number, number], roughness: number, surface: Finish['surface'] = {}): Finish => ({
  albedo,
  roughness,
  surface,
});
/** Painted tin: a colour with a varnish over it, which is never as fine as the ruby's. */
const tin = (r: number, g: number, b: number): Finish => paint([r, g, b], 0.35, { coat: 0.8, coatRoughness: 0.22 });
const PAINT = {
  night: paint([0.006, 0.016, 0.07], 0.4, { metal: 0.4, coat: 0.7, coatRoughness: 0.22 }),
  dusk: paint([0.03, 0.06, 0.13], 0.6),
  plum: paint([0.09, 0.03, 0.15], 0.6, { coat: 0.3, coatRoughness: 0.3 }),
  leaf: paint([0.02, 0.09, 0.07], 0.55, { coat: 0.4, coatRoughness: 0.25 }),
  slate: paint([0.03, 0.035, 0.045], 0.5),
  grass: paint([0.035, 0.12, 0.03], 0.95),
  pond: paint([0.01, 0.1, 0.12], 0.25, { coat: 0.8, coatRoughness: 0.22 }),
  sea: paint([0.012, 0.09, 0.16], 0.3, { coat: 0.6, coatRoughness: 0.25 }),
  swell: paint([0.03, 0.2, 0.3], 0.3, { coat: 0.6, coatRoughness: 0.25 }),
  foam: paint([0.1, 0.38, 0.46], 0.35, { coat: 0.5, coatRoughness: 0.3 }),
  wood: paint([0.16, 0.075, 0.03], 0.7),
  plank: paint([0.3, 0.15, 0.06], 0.55, { coat: 0.4, coatRoughness: 0.3 }),
  tree: paint([0.02, 0.09, 0.025], 0.9),
  pad: paint([0.05, 0.2, 0.05], 0.6),
  rock: paint([0.07, 0.065, 0.065], 0.9),
  red: tin(0.5, 0.03, 0.02),
  blue: tin(0.05, 0.16, 0.36),
  green: tin(0.03, 0.2, 0.09),
  cream: tin(0.62, 0.52, 0.36),
  rose: tin(0.6, 0.16, 0.2),
  skin: tin(0.62, 0.36, 0.24),
  orange: tin(0.75, 0.2, 0.02),
  feather: tin(0.17, 0.08, 0.03),
  down: tin(0.42, 0.25, 0.1),
  bell: paint([0.9, 0.5, 0.13], 0.34, { metal: 0.3, coat: 0.7, coatRoughness: 0.25 }),
  blade: paint([0.5, 0.2, 0.08], 0.55, { metal: 0.5 }),
  wing: paint([0.03, 0.2, 0.62], 0.3, { metal: 0.6, coat: 1, coatRoughness: 0.2 }),
  /** What gives light. Its colour is written each frame, and with it how bright it is. */
  lamp: paint([1, 0.6, 0.2], 1, { metal: 0, glow: 1 }),
} satisfies Record<string, Finish>;
const WARM: Colour = [1, 0.6, 0.2],
  PALE: Colour = [1, 0.82, 0.5],
  SUN: Colour = [1, 0.55, 0.12],
  SPRAY: Colour = [0.5, 0.9, 1],
  WATER: Colour = [0.4, 0.8, 1],
  AMBER: Colour = [1, 0.5, 0.06];

// ---- what they are made with ----

const up = (mesh: Mesh, z: number): Mesh => {
  for (let i = 2; i < mesh.positions.length; i += 3) mesh.positions[i] += z;
  return mesh;
};
/** Wound the way the extruder wants, whichever way it was written down. */
const wound = (o: Vec2[]): Vec2[] =>
  o.reduce((sum, [x, y], i) => sum + x * o[(i + 1) % o.length][1] - o[(i + 1) % o.length][0] * y, 0) > 0
    ? o
    : [...o].reverse();
/** Something cut out of a sheet, its underside at `z`. */
const slab = (outline: Vec2[], z: number, tall: number, bevel = 0.08): Mesh =>
  up(finished(extrude({ outline: wound(outline), thickness: tall, bevel }), 1, 0.7), z + tall / 2);
const box = (w: number, h: number, z: number, tall: number, corner = 0.2): Mesh =>
  slab(roundRect(w, h, corner, 2), z, tall, Math.min(0.12, tall / 3));
/**
 * The same with square edges and no underside, for what is small and there are many of: a slab of the renderer's is
 * hundreds of triangles whatever its shape. Its outline has to be seen the whole way round from its middle.
 */
const cut = (outline: Vec2[], z: number, tall: number): Mesh => {
  const o = wound(outline),
    n = o.length;
  const positions = new Float32Array((n * 5 + 1) * 3),
    normals = new Float32Array((n * 5 + 1) * 3),
    indices: number[] = [];
  const mean = (k: 0 | 1) => o.reduce((sum, p) => sum + p[k], 0) / n;
  positions.set([mean(0), mean(1), z + tall], n * 15);
  normals.set([0, 0, 1], n * 15);
  o.forEach(([x, y], i) => {
    const [u, v] = o[(i + 1) % n],
      long = Math.hypot(u - x, v - y) || 1,
      out = [(v - y) / long, (x - u) / long, 0];
    positions.set([x, y, z + tall, x, y, z, u, v, z, u, v, z + tall, x, y, z + tall], i * 15);
    normals.set([0, 0, 1, ...out, ...out, ...out, ...out], i * 15);
    const at = i * 5;
    indices.push(n * 5, at, ((i + 1) % n) * 5, at + 1, at + 2, at + 3, at + 1, at + 3, at + 4);
  });
  return finished({ positions, normals, uvs: new Float32Array((n * 5 + 1) * 2), indices: Uint32Array.from(indices) });
};
const round = (r: number, z: number, tall: number, n = 48): Mesh => slab(circleOutline(r, n), z, tall);
/** A line through every one of these, that closes on itself. */
const through = (p: readonly Vec2[], fine = 4): Vec2[] => {
  const n = p.length,
    out: Vec2[] = [];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < fine; j++) {
      const t = j / fine,
        [a, b, c, d] = [p[(i + n - 1) % n], p[i], p[(i + 1) % n], p[(i + 2) % n]];
      const at = (k: 0 | 1) =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * t +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
          (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      out.push([at(0), at(1)]);
    }
  return out;
};
const rod = (path: Vec3[], r: number, taper?: (t: number) => number, around = 12): Mesh =>
  finished(sweep(path, { profile: circle(r, around), caps: true, taper }));
const bar = (from: Vec3, to: Vec3, r: number): Mesh => rod([from, to], r);
const dome = (r: number, tall: number, z = 0, around = 32): Mesh => {
  const steps = around / 4;
  const profile = Array.from({ length: steps + 1 }, (_, i): Vec2 => {
    const a = (i / steps) * (Math.PI / 2);
    return [r * Math.cos(a), z + tall * Math.sin(a)];
  });
  return finished(turned(profile, around));
};
const spun = (profile: Vec2[], around = 32): Mesh => finished(turned(profile, around));
const ring = (r: number, thick: number, z: number, around = 72): Mesh =>
  finished(wire(circleOutline(r, around), thick, z, 6));
/** So many of something, each where it is told. */
const each = (n: number, make: (i: number) => Mesh): Mesh => mergeMeshes(Array.from({ length: n }, (_, i) => make(i)));
const lamp = (): Mesh => {
  const mesh = turned(
    [
      [1, 0],
      [0.7, 0.5],
      [0, 0.7],
    ],
    20,
  );
  return finished(mesh, 1, 1, 1);
};
const mirrored = (mesh: Mesh): Mesh => {
  for (let i = 0; i < mesh.positions.length; i += 3) {
    mesh.positions[i] *= -1;
    mesh.normals[i] *= -1;
  }
  for (let i = 0; i < mesh.indices.length; i += 3)
    [mesh.indices[i], mesh.indices[i + 1]] = [mesh.indices[i + 1], mesh.indices[i]];
  return mesh;
};
/** Leant over sideways, by so much for each unit along y, and what it is seen to face with it. */
const leant = (mesh: Mesh, slope: number): Mesh => {
  const { positions: p, normals: n } = mesh;
  for (let i = 0; i < p.length; i += 3) {
    p[i + 2] += slope * p[i + 1];
    const y = n[i + 1] - slope * n[i + 2],
      long = Math.hypot(n[i], y, n[i + 2]);
    n[i] /= long;
    n[i + 1] = y / long;
    n[i + 2] /= long;
  }
  return mesh;
};
const stars = (n: number, seed: number): Mesh =>
  each(n, (i) => {
    const a = (i + seed) * 2.39996,
      r = 7.9 * Math.sqrt((i + 2) / (n + 2)),
      s = 0.05 + 0.07 * (((i + seed) * 0.618) % 1);
    const star = turned(
      [
        [s, 0.05],
        [0, 0.08],
      ],
      8,
    );
    return moved(finished(star, 1, 1, 1), r * Math.cos(a), r * Math.sin(a));
  });

/** Where a toy is on the plate, and how large; everything in it is put by its own measure. */
class Spot {
  constructor(
    readonly x: number,
    readonly y: number,
    readonly k: number,
  ) {}
  put(pool: Pool, x: number, y: number, z = 0, angle = 0, size = 1) {
    this.stretch(pool, x, y, z, angle, size, size, size);
  }
  stretch(pool: Pool, x: number, y: number, z: number, angle: number, sx: number, sy: number, sz: number) {
    const { k } = this;
    pool.stretch(this.x + x * k, this.y + y * k, (FLOOR + z) * k, angle, sx * k, sy * k, sz * k);
  }
  /** Something that gives light, so many times as bright as its colour. */
  shine(pool: Pool, x: number, y: number, z: number, size: number, colour: Colour, bright: number, angle = 0) {
    const { k } = this;
    pool.tint(this.x + x * k, this.y + y * k, (FLOOR + z) * k, angle, size * k, colour, bright);
  }
}

/** One made for a level: what of it stands still, what moves, and where that is each frame. */
interface Made {
  readonly floor: Finish;
  readonly still: readonly (readonly [Mesh, Finish])[];
  readonly pools: readonly Pool[];
  write(toy: Toy): void;
}
/** `last` is the dial that drives the second half of it: the first again, where there is only one. */
type Make = (on: Spot, last: number) => Made;

// ---- the bell ----

const BELL: Vec2 = [0, -1.4],
  MOUTH = 4.9;
/** Where the hammer turns, how long it is, and the angle it is at with its head on the bell. */
const PIVOT: Vec2 = [-7, 1.2],
  REACH = 4.6,
  STRUCK = 0.53,
  LIFT = 0.42;
/** How far a hammer is held off a bell that is not to be heard yet. */
const HELD_OFF = 0.12;
/** How many lamps there are over it. */
const BULBS = 7;

const bell: Make = (on, last) => {
  const dish = new Pool(
    mergeMeshes([
      spun(
        [
          [MOUTH, 0],
          [MOUTH, 0.5],
          [MOUTH - 0.35, 0.75],
          [MOUTH - 0.8, 1.6],
          [MOUTH - 1.5, 2.7],
          [MOUTH - 2.6, 3.4],
          [1.2, 3.8],
          [1.15, 4.1],
          [0.8, 4.4],
          [0, 4.5],
        ],
        64,
      ),
      ring(MOUTH, 0.22, 0.25),
    ]),
    PAINT.bell,
    1,
  );
  // a round head on a bar, set across it
  const heads = new Pool(
      rod(
        [
          [REACH, 1.5, 2.6],
          [REACH, 1.25, 2.6],
          [REACH, -1.25, 2.6],
          [REACH, -1.5, 2.6],
        ],
        1.15,
        (t) => (t === 0 || t === 1 ? 0.8 : 1),
        24,
      ),
      PAINT.red,
      2,
    ),
    arms = new Pool(
      mergeMeshes([
        bar([0, 0, 2.6], [REACH - 0.6, 0, 2.6], 0.3),
        spun([
          [1.15, 0],
          [1.15, 2.2],
          [0.95, 2.5],
          [0.55, 2.5],
          [0.5, 3.3],
          [0, 3.4],
        ]),
      ]),
      FINISH.axle,
      2,
    ),
    bulbs = new Pool(lamp(), PAINT.lamp, BULBS, true);
  const waves = new Pool(finished(wire(circleOutline(1, 64), 0.035, 0, 6), 1, 1, 1), PAINT.lamp, 4, true);
  return {
    floor: PAINT.plum,
    still: [],
    pools: [dish, heads, arms, bulbs, waves],
    write(toy) {
      let shaken = 0;
      for (let i = 0; i <= last; i++) {
        const beat = toy.beat(i),
          since = part(beat);
        const a = STRUCK + LIFT * hammer(beat) + HELD_OFF * (1 - toy.lamps);
        on.put(heads, i ? -PIVOT[0] : PIVOT[0], PIVOT[1], 0, i ? Math.PI - a : a);
        on.put(arms, i ? -PIVOT[0] : PIVOT[0], PIVOT[1], 0, i ? Math.PI - a : a);
        if (toy.lamps < 1) continue;
        shaken = Math.max(shaken, 1 - since * 6);
        for (let w = 0; w < 2; w++) {
          const out = since - w * 0.1;
          if (out > 0 && out < 0.32)
            on.shine(waves, BELL[0], BELL[1], 1.4, MOUTH + out * 6.5, WARM, 1.6 * (1 - out / 0.32));
        }
      }
      for (let i = 0; i < BULBS; i++) {
        const a = Math.PI * (0.28 + (0.44 * i) / (BULBS - 1));
        on.shine(bulbs, 7.6 * Math.cos(a), 7.6 * Math.sin(a), 0.1, 0.5, WARM, 0.08 + 2.4 * toy.lamps);
      }
      on.put(dish, BELL[0] + 0.12 * shaken * Math.sin(toy.beat(0) * 90), BELL[1], 0.2);
    },
  };
};

// ---- the carousel ----

const HORSE: Vec2[] = [
  [-1.3, 1.7],
  [0.3, 1.6],
  [0.8, 2.3],
  [1, 2.9],
  [1.35, 2.75],
  [1.95, 2.2],
  [1.8, 1.95],
  [1.35, 2.05],
  [1.15, 1.45],
  [1.05, 1],
  [1.6, 0.7],
  [1.55, 0.1],
  [1.3, 0.1],
  [1.25, 0.5],
  [0.7, 0.7],
  [0.5, 0],
  [0.25, 0],
  [0.35, 0.85],
  [-0.7, 0.85],
  [-1, 0.45],
  [-0.75, 0],
  [-1, -0.05],
  [-1.4, 0.45],
  [-1.15, 1],
  [-1.5, 1.2],
  [-1.85, 0.5],
  [-2.1, 0.55],
  [-1.8, 1.4],
];
const HORSES = 8,
  STRIPES = 16,
  EAVE = 4.5;
/** Every other stripe of a canopy, from `first`: each a slope of its own, with a scallop at its foot. */
const canopy = (first: number): Mesh => {
  const p: number[] = [],
    n: number[] = [];
  for (let i = first; i < STRIPES; i += 2)
    for (let j = 0; j < 4; j++) {
      const a = ((i + j / 4) / STRIPES) * TAU,
        b = ((i + (j + 1) / 4) / STRIPES) * TAU;
      const foot = (at: number, t: number): Vec3 => {
        const r = EAVE + 0.55 * Math.sin(Math.PI * t);
        return [r * Math.cos(at), r * Math.sin(at), 2.9];
      };
      p.push(...foot(a, j / 4), ...foot(b, (j + 1) / 4), 0, 0, 4.5);
      for (const at of [a, b, (a + b) / 2]) n.push(0.34 * Math.cos(at), 0.34 * Math.sin(at), 0.94);
    }
  const count = p.length / 3;
  return finished(
    {
      positions: new Float32Array(p),
      normals: new Float32Array(n),
      uvs: new Float32Array(count * 2),
      indices: Uint32Array.from({ length: count }, (_, i) => i),
    },
    1,
    1,
  );
};

const carousel: Make = (on, last) => {
  const deck = new Pool(
    mergeMeshes([cut(circleOutline(8.1, 72), 0, 0.5), ring(7.9, 0.16, 0.55), ring(4.9, 0.1, 0.52)]),
    PAINT.plank,
    1,
  );
  const red = new Pool(canopy(0), PAINT.red, 1),
    cream = new Pool(canopy(1), PAINT.cream, 1),
    knob = new Pool(up(dome(0.65, 0.6), 4.2), FINISH.gold, 1),
    poles = new Pool(bar([4, 0, 1.3], [7.9, 0, 1.3], 0.11), FINISH.gold, HORSES),
    white = new Pool(slab(HORSE, 1.4, 0.55), FINISH.ivory, HORSES / 2),
    brown = new Pool(slab(HORSE, 1.4, 0.55), FINISH.copper, HORSES / 2),
    bulbs = new Pool(lamp(), PAINT.lamp, STRIPES / 2, true);
  return {
    floor: PAINT.plum,
    still: [],
    pools: [deck, red, cream, knob, poles, white, brown, bulbs],
    write(toy) {
      const a = toy.turned[0],
        // the horses go up and down by the other dial, where there is another
        bob = toy.turned[last] * 4,
        way = toy.facing[0];
      on.put(deck, 0, 0, 0, a);
      on.put(red, 0, 0, 0, a);
      on.put(cream, 0, 0, 0, a);
      on.put(knob, 0, 0);
      for (let i = 0; i < HORSES; i++) {
        const at = a + (i / HORSES) * TAU,
          out = 4.75 + 0.28 * Math.sin(bob + (i * TAU) / 4);
        on.put(poles, 0, 0, 0, at);
        // each stands out from the middle, and faces the way it should go round
        on.stretch(
          i % 2 ? brown : white,
          out * Math.cos(at),
          out * Math.sin(at),
          0,
          at - Math.PI / 2,
          0.95 * -way,
          0.95,
          0.95,
        );
      }
      for (let i = 0; i < STRIPES / 2; i++) {
        const at = a + ((i * 2 + 0.5) / STRIPES) * TAU;
        on.shine(bulbs, 5 * Math.cos(at), 5 * Math.sin(at), 2.9, 0.26, WARM, 0.1 + 2.6 * toy.lamps);
      }
    },
  };
};

// ---- the fan ----

const BLADES = 5;
const fan: Make = (on, last) => {
  const blade = through([
    [1, 0.7],
    [3, 2],
    [5.6, 2.7],
    [7.1, 1.6],
    [7.2, -0.2],
    [5.4, -1.3],
    [3, -1.1],
    [1, -0.7],
  ]);
  const blades = new Pool(up(leant(slab(blade, -0.1, 0.22, 0.05), 0.42), 1.7), PAINT.blade, BLADES),
    hub = new Pool(
      spun([
        [1.7, 0.6],
        [1.7, 2.4],
        [1.2, 2.9],
        [0, 3],
      ]),
      FINISH.gold,
      1,
    ),
    lamps = new Pool(lamp(), PAINT.lamp, 1 + BLADES, true);
  const cage = mergeMeshes([
    ring(2.6, 0.09, 4.4),
    ring(5.3, 0.09, 4.4),
    ring(7.8, 0.13, 4.2),
    each(8, (i) => moved(bar([2.6, 0, 4.4], [8.6, 0, 4.1], 0.08), 0, 0, ((i + 0.5) / 8) * TAU)),
  ]);
  return {
    floor: PAINT.slate,
    still: [[cage, FINISH.axle]],
    pools: [blades, hub, lamps],
    write(toy) {
      const a = toy.turned[0] * 4;
      on.put(hub, 0, 0, 0, a);
      on.shine(lamps, 0, 0, 3, 0.8, WARM, 0.08 + 2.4 * toy.lamps);
      for (let i = 0; i < BLADES; i++) {
        const at = a + (i / BLADES) * TAU;
        on.put(blades, 0, 0, 0, at);
        // and a lamp behind each gap, which the blades go across
        const behind = (toy.turned[last] - toy.turned[0]) * 4 + ((i + 0.5) / BLADES) * TAU;
        on.shine(lamps, 5 * Math.cos(behind), 5 * Math.sin(behind), 0.1, 0.9, WARM, 0.03 + 1.4 * toy.lamps);
      }
    },
  };
};

// ---- the train ----

/** The radius of its track: the one round, or the two of them where there are two trains. */
const TRACK = 6.1,
  TRACKS = [6.7, 3.6] as const;
/** How far each car's middle is behind the engine's, and how many cars there are. */
const BEHIND = [0, 3.6, 6.9] as const;
const rails = (r: number, wide: number): Mesh =>
  mergeMeshes([ring(r - wide, 0.13, 0.5, 90), ring(r + wide, 0.13, 0.5, 90)]);
const sleepers = (r: number, wide: number): Mesh => {
  const n = Math.round(r * 6);
  return each(n, (i) => {
    const a = (i / n) * TAU;
    return moved(cut(roundRect(wide * 3.1, 0.5, 0.05, 1), 0, 0.35), r * Math.cos(a), r * Math.sin(a), a);
  });
};
// along +y, which is the way it goes
const engine = (): Mesh =>
  mergeMeshes([
    box(1.7, 3.4, 0.6, 0.7),
    rod(
      [
        [0, -0.4, 2],
        [0, 1.75, 2],
      ],
      0.78,
      undefined,
      20,
    ),
    moved(box(1.9, 1.35, 1.2, 2.2), 0, -1.05),
  ]);
const brights = (): Mesh =>
  mergeMeshes([
    moved(
      spun(
        [
          [0.34, 2.4],
          [0.3, 3.4],
          [0.5, 3.7],
          [0.5, 3.95],
          [0.3, 3.95],
        ],
        20,
      ),
      0,
      1.25,
    ),
    moved(dome(0.36, 0.5, 2.7, 16), 0, 0.3),
    moved(box(2.15, 1.6, 3.4, 0.2), 0, -1.05),
  ]);

const train: Make = (on, last) => {
  const two = last > 0,
    size = two ? 0.78 : 1,
    tracks = two ? TRACKS : [TRACK];
  const engines = [new Pool(engine(), PAINT.red, 1), new Pool(engine(), PAINT.green, 1)] as const,
    bright = new Pool(brights(), FINISH.gold, 2),
    coaches = new Pool(box(1.75, 2.9, 0.6, 2.1, 0.25), PAINT.blue, 4),
    roofs = new Pool(box(1.5, 2.65, 2.7, 0.35, 0.3), FINISH.cream, 4),
    lamps = new Pool(lamp(), PAINT.lamp, 4, true);
  const trees: readonly Vec2[] = two
    ? [
        [-1.2, 0.9],
        [1.1, -1],
        [0.5, 1.3],
      ]
    : [
        [-2.6, -1.4],
        [-1.2, -2.8],
        [2.3, -2.3],
        [-2.9, 1.9],
      ];
  const wood = each(trees.length, (i) =>
    moved(
      mergeMeshes([
        spun(
          [
            [1.15, 0.4],
            [0.25, 2.2],
          ],
          14,
        ),
        spun(
          [
            [0.85, 1.5],
            [0, 3.6],
          ],
          14,
        ),
      ]),
      ...trees[i],
    ),
  );
  const still: [Mesh, Finish][] = [
    [mergeMeshes(tracks.map((r) => rails(r, 0.72 * size))), FINISH.axle],
    [mergeMeshes(tracks.map((r) => sleepers(r, 0.72 * size))), PAINT.wood],
    [wood, PAINT.tree],
  ];
  // one train goes round a station; two go round a wood, for there is no room for both
  if (!two)
    still.push(
      [moved(box(3, 2.2, 0, 2, 0.05), 0.3, 0.6, 0.35), FINISH.cream],
      [moved(mergeMeshes([box(3.4, 1.35, 1.9, 0.5, 0.05), box(3.4, 0.5, 2.3, 0.7, 0.05)]), 0.3, 0.6, 0.35), PAINT.red],
    );
  return {
    floor: PAINT.grass,
    still,
    pools: [...engines, bright, coaches, roofs, lamps],
    write(toy) {
      for (let i = 0; i <= last; i++) {
        const r = tracks[i],
          way = toy.facing[i],
          a = toy.turned[i] * (two ? 1 : 2) + i * 2;
        for (let car = 0; car < BEHIND.length; car++) {
          const at = a - ((BEHIND[car] * size) / r) * way,
            x = r * Math.cos(at),
            y = r * Math.sin(at),
            along = way > 0 ? at : at + Math.PI;
          if (car === 0) {
            on.put(engines[i], x, y, 0, along, size);
            on.put(bright, x, y, 0, along, size);
          } else {
            on.put(coaches, x, y, 0, along, size);
            on.put(roofs, x, y, 0, along, size);
          }
        }
        const nose = a + ((1.95 * size) / r) * way;
        on.shine(lamps, r * Math.cos(nose), r * Math.sin(nose), 2 * size, 0.45 * size, PALE, 0.1 + 3 * toy.lamps);
      }
      if (!two) {
        on.shine(lamps, 1.35, -0.6, 2, 0.42, WARM, 0.1 + 2.4 * toy.lamps);
        on.shine(lamps, -0.1, -1.1, 2, 0.42, WARM, 0.1 + 2.4 * toy.lamps);
      }
    },
  };
};

// ---- the fish ----

/** How far out each swims, and what it is given to begin from. */
const SWIMS = [5.6, 3.1] as const;
const LILIES: readonly (readonly [number, number, number, number])[] = [
  [-5.2, 4.2, 1.7, 0.4],
  [5.9, 2.4, 1.35, 2.2],
  [-6.4, -2.6, 1.2, 4],
  [2.6, -6.4, 1.5, 5.2],
  [0.2, 0.3, 1.5, 1],
];
const pads = (): Mesh =>
  each(LILIES.length, (i) => {
    const [x, y, r, a] = LILIES[i];
    // a round with a notch in it
    const edge = Array.from({ length: 22 }, (_, j): Vec2 => {
      const at = 0.22 + (j / 21) * (TAU - 0.44);
      return [r * Math.cos(at), r * Math.sin(at)];
    });
    return moved(cut([[r * 0.12, 0], ...edge], 3.6, 0.2), x, y, a);
  });
const flower = (petals: number, long: number, z: number): Mesh => {
  const petal: Vec2[] = [
    [0, 0.12],
    [long * 0.3, 0.27],
    [long * 0.6, 0.27],
    [long * 0.88, 0.13],
    [long, 0],
    [long * 0.88, -0.13],
    [long * 0.6, -0.27],
    [long * 0.3, -0.27],
    [0, -0.12],
  ];
  return each(petals, (i) => moved(cut(petal, z, 0.25), 0, 0, (i / petals) * TAU));
};
/** A fish along +y, in three that follow each other round a bend: as far back as its fins, its tail, and the fin of that. */
const foreFish = (): Mesh =>
  mergeMeshes([
    rod(
      [2.3, 2.15, 1.7, 1, 0.2, -0.6, -1.1].map((y): Vec3 => [0, y, 1.5]),
      1,
      (t) => [0.15, 0.4, 0.68, 0.84, 0.86, 0.74, 0.6][Math.round(t * 6)],
      18,
    ),
    ...[1, -1].map((side) =>
      slab(
        [
          [side * 0.6, 0.9],
          [side * 1.75, 0.1],
          [side * 1.45, -0.3],
          [side * 0.6, 0.2],
        ],
        1.3,
        0.14,
        0.04,
      ),
    ),
  ]);
const aftFish = (): Mesh =>
  rod(
    [0.2, -0.5, -1.2, -1.9].map((y): Vec3 => [0, y, 1.5]),
    1,
    (t) => [0.64, 0.5, 0.32, 0.16][Math.round(t * 3)],
    16,
  );
const tailFin = (): Mesh =>
  slab(
    through(
      [
        [0, 0.3],
        [0.35, -0.3],
        [0.95, -1.7],
        [0.3, -1.35],
        [0, -1.05],
        [-0.3, -1.35],
        [-0.95, -1.7],
        [-0.35, -0.3],
      ],
      4,
    ),
    1.4,
    0.16,
    0.04,
  );
const markings = (): Mesh =>
  mergeMeshes([
    moved(up(dome(0.5, 0.18, 0, 20), 2.24), 0.05, 1.05),
    moved(up(dome(0.42, 0.18, 0, 20), 2.2), -0.12, -0.35),
  ]);

const fish: Make = (on, last) => {
  const coats = [
      [PAINT.orange, FINISH.ivory],
      [FINISH.ivory, PAINT.red],
    ] as const,
    kinds = coats
      .slice(0, last + 1)
      .map(([coat, mark]) => [
        new Pool(foreFish(), coat, 1),
        new Pool(aftFish(), coat, 1),
        new Pool(tailFin(), coat, 1),
        new Pool(markings(), mark, 1),
      ]);
  const waves = new Pool(finished(wire(circleOutline(1, 48), 0.03, 0, 6), 1, 1, 1), PAINT.lamp, 4, true),
    hearts = new Pool(lamp(), PAINT.lamp, 2, true);
  const [first, second] = [LILIES[0], LILIES[3]];
  return {
    floor: PAINT.pond,
    still: [
      [pads(), PAINT.pad],
      [
        mergeMeshes(
          [first, second].flatMap(([x, y]) => [
            moved(flower(8, 1.25, 3.8), x, y),
            moved(flower(6, 0.8, 4.1), x, y, 0.3),
          ]),
        ),
        PAINT.rose,
      ],
    ],
    pools: [...kinds.flat(), waves, hearts],
    write(toy) {
      for (let i = 0; i <= last; i++) {
        const r = SWIMS[i],
          way = toy.facing[i],
          a = toy.turned[i] + i * 2.4 + 0.8,
          wag = Math.sin(toy.beat(i) * TAU * 1.5),
          size = i ? 0.8 : 1.05;
        // each part is that much further back round the ring, and swings that much more than the one before
        for (let p = 0; p < 4; p++) {
          const behind = p === 1 ? 1 : p === 2 ? 2.8 : 0,
            swing = p === 1 ? 0.22 : p === 2 ? 0.5 : 0.07,
            at = a - ((behind * size) / r) * way,
            off = p === 2 ? 0.45 * size * wag : p === 1 ? 0.1 * size * wag : 0;
          on.put(
            kinds[i][p],
            (r + off) * Math.cos(at),
            (r + off) * Math.sin(at),
            0,
            (way > 0 ? at : at + Math.PI) + swing * wag,
            size,
          );
        }
        // a ring goes out from where it is, at each beat
        const since = part(toy.beat(i));
        if (toy.lamps === 1 && since < 0.7) {
          const from = a - ((since * TAU) / 4) * way;
          for (let w = 0; w < 2; w++) {
            const out = since - w * 0.12;
            if (out > 0)
              on.shine(
                waves,
                r * Math.cos(from),
                r * Math.sin(from),
                0.3,
                0.5 + out * 2.6,
                SPRAY,
                0.7 * (1 - since / 0.7),
              );
          }
        }
      }
      on.shine(hearts, first[0], first[1], 4.1, 0.42, WARM, 0.12 + 2.4 * toy.lamps);
      on.shine(hearts, second[0], second[1], 4.1, 0.42, WARM, 0.12 + 2.4 * toy.lamps);
    },
  };
};

// ---- the planets ----

const ORBITS = [3.1, 5.1, 7.1] as const;
const planets: Make = (on, last) => {
  const sun = new Pool(dome(1.35, 1.35, 1), FINISH.gold, 1),
    glow = new Pool(lamp(), PAINT.lamp, 1, true),
    arms = ORBITS.map(
      (r) =>
        new Pool(
          mergeMeshes([
            bar([-1.1, 0, 1.3], [r, 0, 1.3], 0.13),
            moved(
              spun(
                [
                  [0.2, 1.2],
                  [0.2, 2],
                ],
                10,
              ),
              r,
              0,
            ),
          ]),
          FINISH.gold,
          1,
        ),
    ),
    worlds = [
      new Pool(dome(0.62, 0.62, 1.6), FINISH.copper, 1),
      new Pool(dome(0.95, 0.95, 1.6), PAINT.wing, 1),
      new Pool(dome(1.1, 1.1, 1.6), FINISH.ivory, 1),
    ],
    hoop = new Pool(ring(1.75, 0.2, 0, 40), FINISH.gold, 1),
    moon = new Pool(dome(0.34, 0.34, 1.9, 16), FINISH.ivory, 1);
  return {
    floor: PAINT.night,
    still: [
      [mergeMeshes(ORBITS.map((r) => ring(r, 0.07, 0.12, 80))), FINISH.gold],
      [stars(26, 0), FINISH.glint],
    ],
    pools: [sun, glow, ...arms, ...worlds, hoop, moon],
    write(toy) {
      on.put(sun, 0, 0);
      if (toy.lamps) on.shine(glow, 0, 0, 1.7, 1.38, SUN, 2.6 * toy.lamps);
      for (let i = 0; i < ORBITS.length; i++) {
        // the outermost by the other dial, where there is another
        const a = toy.turned[i === 2 ? last : 0] * (3 - i) + i * 2.2 + 0.6,
          x = ORBITS[i] * Math.cos(a),
          y = ORBITS[i] * Math.sin(a);
        on.put(arms[i], 0, 0, i * 0.12, a);
        on.put(worlds[i], x, y, 0.4);
        if (i === 2) on.put(hoop, x, y, 2.4);
        if (i === 1) {
          const about = toy.turned[0] * 7;
          on.put(moon, x + 1.5 * Math.cos(about), y + 1.5 * Math.sin(about), 0.4);
        }
      }
    },
  };
};

// ---- the butterfly ----

const WING: Vec2[] = [
  [0.3, 0.4],
  [1.8, 3.2],
  [4.4, 5.9],
  [6.6, 6.2],
  [7.3, 4.6],
  [6.6, 2.1],
  [4.9, 0.3],
  [5.9, -1.2],
  [5.8, -3.4],
  [4.1, -5],
  [2.4, -4.4],
  [1.1, -2.2],
  [0.3, -0.8],
];
/** The wing, or what is inside its edge: drawn in towards its own middle by `k`. */
const wing = (k: number, z: number, tall: number): Mesh =>
  slab(through(WING.map(([x, y]): Vec2 => [3.6 + (x - 3.6) * k, 0.6 + (y - 0.6) * k])), z, tall, 0.05);
const SPOTS = [
  [5.3, 4.4, 0.75],
  [3.3, 2.7, 0.45],
  [4.5, -2.7, 0.7],
] as const;

const butterfly: Make = (on, last) => {
  const sides = [1, -1].map((side) => {
    const turnedOver = (mesh: Mesh) => (side > 0 ? mesh : mirrored(mesh));
    return [
      new Pool(turnedOver(wing(1, 0, 0.3)), FINISH.gold, 1),
      new Pool(turnedOver(wing(0.82, 0.12, 0.3)), PAINT.wing, 1),
    ];
  });
  const lamps = new Pool(lamp(), PAINT.lamp, SPOTS.length * 2, true);
  const feeler = (side: number): Mesh =>
    rod(
      [
        [side * 0.2, 3.7, 1.1],
        [side * 0.9, 5, 1.2],
        [side * 1.9, 5.8, 1.2],
      ],
      0.09,
      undefined,
      6,
    );
  const body = mergeMeshes([
    rod(
      [
        [0, -4.6, 0.7],
        [0, -3, 0.8],
        [0, 0, 1],
        [0, 1.9, 1.05],
        [0, 3.1, 1],
      ],
      0.62,
      (t) => 0.45 + 0.75 * Math.sin(Math.PI * (0.15 + 0.7 * t)),
      16,
    ),
    moved(dome(0.72, 0.8, 0.8), 0, 3.3),
    feeler(1),
    feeler(-1),
  ]);
  return {
    floor: PAINT.leaf,
    still: [[up(body, 1.6), FINISH.gold]],
    pools: [...sides.flat(), lamps],
    write(toy) {
      for (let i = 0; i < 2; i++) {
        // a wing is seen the narrower the higher it is lifted; each goes by a dial of its own, where there are two
        const open = 0.6 + 0.4 * Math.cos(toy.turned[i ? last : 0] * 4),
          side = i ? -1 : 1;
        for (const pool of sides[i]) on.stretch(pool, 0, 0, 1.4, 0, open * 1.1, 1.1, 1);
        for (const [x, y, r] of SPOTS)
          on.shine(lamps, side * x * open * 1.1, y * 1.1, 1.85, r * (0.4 + 0.6 * open), WARM, 0.12 + 2 * toy.lamps);
      }
    },
  };
};

// ---- the pump ----

/** The crank, its rod, the barrel under it and the tank it fills. */
const CRANK = { x: -3, y: 3.5, r: 1.6, rod: 4.2 } as const,
  STEM = 2.6,
  BARREL = { x: -3, y: -6.3, long: 4.7, r: 1.5 } as const,
  TANK = { x: 3.4, y: -5.9, long: 10.2, r: 2 } as const;
/** How high the middle of a tube is, that its caps are under the lowest chain. */
const tubeZ = (r: number) => TALL - 0.3 - r * CAP;

const pump: Make = (on, last) => {
  const crank = new Pool(
      mergeMeshes([
        spun(
          [
            [2.5, 1.6],
            [2.5, 2.2],
            [2.1, 2.4],
            [1.9, 2.1],
            [0.8, 2.1],
            [0.7, 2.7],
            [0, 2.8],
          ],
          40,
        ),
        moved(dome(0.5, 0.5, 2.8, 16), CRANK.r, 0),
        // what balances it, over against the pin
        moved(box(0.9, 2.4, 2, 0.6), -1.5, 0),
      ]),
      FINISH.gold,
      1,
    ),
    rods = new Pool(bar([0, 0, 3.1], [0, -CRANK.rod, 3.1], 0.26), FINISH.axle, 1),
    plunger = new Pool(
      mergeMeshes([
        bar([0, 0, 3], [0, -STEM, 3], 0.2),
        moved(dome(0.45, 0.45, 2.9, 16), 0, 0),
        rod(
          [
            [0, -STEM - 0.8, tubeZ(BARREL.r)],
            [0, -STEM, tubeZ(BARREL.r)],
          ],
          BARREL.r * 1.04,
          undefined,
          28,
        ),
      ]),
      FINISH.axle,
      1,
    ),
    water = new Pool(liquid(1), PAINT.swell, 2),
    lips = new Pool(lip(1), PAINT.lamp, 2, true),
    drops = new Pool(dome(1, 1, 0, 12), PAINT.foam, 6);
  const glass = (of: { x: number; y: number; long: number; r: number }) => {
    const z = tubeZ(of.r);
    const at = (mesh: Mesh, sy: number, y: number, turn = 0) => {
      for (let i = 0; i < mesh.positions.length; i += 3) mesh.positions[i + 1] *= sy;
      return up(moved(mesh, of.x, y, turn), z);
    };
    return {
      tube: at(tube(of.r), of.long, of.y),
      caps: mergeMeshes([at(tubeCap(of.r), 1, of.y, Math.PI), at(tubeCap(of.r), 1, of.y + of.long)]),
      shine: at(tubeGlint(of.r * 1.03), of.long, of.y),
    };
  };
  const barrel = glass(BARREL),
    tank = glass(TANK);
  return {
    floor: PAINT.slate,
    still: [
      [mergeMeshes([barrel.tube, tank.tube]), FINISH.glass],
      [mergeMeshes([barrel.shine, tank.shine]), FINISH.glint],
      [
        mergeMeshes([
          barrel.caps,
          tank.caps,
          // along the bottom, from the one to the other
          rod(
            [
              [BARREL.x, BARREL.y - 0.6, 1.2],
              [-1.6, BARREL.y - 1.1, 1.2],
              [2, BARREL.y - 1.1, 1.2],
              [TANK.x, TANK.y - 0.6, 1.2],
            ],
            0.55,
          ),
        ]),
        FINISH.bronze,
      ],
    ],
    pools: [crank, rods, plunger, water, lips, drops],
    write(toy) {
      const a = toy.turned[0] * 3,
        px = CRANK.x + CRANK.r * Math.cos(a),
        py = CRANK.y + CRANK.r * Math.sin(a),
        head = CRANK.y - slide(a, CRANK.r, CRANK.rod);
      on.put(crank, CRANK.x, CRANK.y, 0, a);
      on.put(rods, px, py, 0, Math.atan2(CRANK.x - px, py - head));
      on.put(plunger, CRANK.x, head);
      const foot = head - STEM - 0.8 - BARREL.y,
        // the tank fills as its lamps come up, and stirs as the other dial goes
        full = TANK.long * (0.16 + 0.68 * toy.lamps) + 0.12 * Math.sin(toy.turned[last] * 3);
      const wide = BARREL.r * 1.015,
        broad = TANK.r * 1.015;
      on.stretch(water, BARREL.x, BARREL.y, tubeZ(BARREL.r), 0, wide, foot, wide);
      on.stretch(water, TANK.x, TANK.y, tubeZ(TANK.r), 0, broad, full, broad);
      on.shine(lips, BARREL.x, BARREL.y + foot, tubeZ(BARREL.r), wide, WATER, 0.5);
      on.shine(lips, TANK.x, TANK.y + full, tubeZ(TANK.r), broad, WATER, 0.5 + 0.8 * toy.lamps);
      for (let i = 0; i < 6; i++) {
        const along = part(toy.beat(last) * 0.5 + i * 0.618),
          size = 0.16 + 0.12 * part(i * 0.755);
        const off = 1.1 * Math.sin(i * 2.4);
        on.put(drops, TANK.x + off, TANK.y + size + (full - 2 * size) * along, tubeZ(TANK.r) + 1.65, 0, size);
      }
    },
  };
};

// ---- the music box ----

const NOTES = TUNE.length,
  TEETH = 8;
const DRUM = { y: -4.4, r: 2, z: 1.6, long: 10 } as const;
/** How far round the drum its pins meet the comb. */
const MEET = 1.15;
const toothAt = (i: number) => -DRUM.long / 2 + 1.2 + (i * (DRUM.long - 2.4)) / (TEETH - 1);

const musicBox: Make = (on, last) => {
  const drum = mergeMeshes([
    rod(
      [
        [-DRUM.long / 2, DRUM.y, DRUM.z],
        [DRUM.long / 2, DRUM.y, DRUM.z],
      ],
      DRUM.r,
      undefined,
      40,
    ),
    ...[-1, 1].map((side) =>
      rod(
        [
          [side * (DRUM.long / 2 - 0.5), DRUM.y, DRUM.z],
          [side * (DRUM.long / 2 + 0.1), DRUM.y, DRUM.z],
        ],
        DRUM.r * 1.13,
        undefined,
        40,
      ),
    ),
  ]);
  const comb = mergeMeshes([
    slab(roundRect(9.6, 1.3, 0.2, 4), 2, 0.8),
    each(TEETH, (i) => {
      const long = 1.9 - i * 0.06;
      return moved(box(0.62, long, 2.5, 0.3, 0.1), toothAt(i), -0.5 - long / 2);
    }),
  ]);
  const pins = new Pool(dome(0.24, 0.34, 0, 12), FINISH.axle, NOTES),
    notes = new Pool(lamp(), PAINT.lamp, 1, true),
    footlights = new Pool(lamp(), PAINT.lamp, 5, true);
  // she stands on her toes with her arms over her head, and is seen from in front
  const skin = mergeMeshes([
      moved(dome(0.62, 0.6, 2.2, 20), 0, 4.75),
      rod(
        [
          [-0.6, 3.6, 2.2],
          [-1.5, 4.7, 2.2],
          [-1.05, 6.1, 2.2],
          [-0.2, 6.6, 2.2],
        ],
        0.17,
      ),
      rod(
        [
          [0.6, 3.6, 2.2],
          [1.5, 4.7, 2.2],
          [1.05, 6.1, 2.2],
          [0.2, 6.6, 2.2],
        ],
        0.17,
      ),
      rod(
        [
          [0.1, 2, 1.8],
          [0.05, 0.9, 1.8],
          [0, -0.1, 1.8],
        ],
        0.24,
        (t) => 1.1 - 0.5 * t,
      ),
      rod(
        [
          [-0.2, 2, 1.8],
          [-1.35, 1.35, 1.8],
          [-0.15, 0.95, 1.8],
        ],
        0.2,
      ),
    ]),
    dress = mergeMeshes([
      slab(
        through([
          [-0.62, 3.8],
          [0, 3.55],
          [0.62, 3.8],
          [0.42, 2.7],
          [0.6, 2.2],
          [-0.6, 2.2],
          [-0.42, 2.7],
        ]),
        2,
        0.6,
      ),
      slab(
        Array.from({ length: 48 }, (_, i): Vec2 => {
          const a = (i / 48) * TAU,
            r = 1 + 0.06 * Math.cos(a * 12);
          return [2.35 * r * Math.cos(a), 2.15 + 0.72 * r * Math.sin(a)];
        }),
        1.9,
        0.5,
      ),
    ]),
    hair = mergeMeshes([moved(dome(0.66, 0.5, 2.1, 20), 0, 4.95), moved(dome(0.32, 0.4, 2.4, 12), 0, 5.5)]);
  const dancer = [new Pool(skin, PAINT.skin, 1), new Pool(dress, PAINT.rose, 1), new Pool(hair, PAINT.wood, 1)];
  return {
    floor: PAINT.plum,
    still: [
      [drum, FINISH.gold],
      [comb, FINISH.axle],
      [
        moved(
          slab(
            circleOutline(1, 40).map(([x, y]): Vec2 => [x * 3, y * 0.55]),
            0,
            1.2,
          ),
          0,
          0.5,
        ),
        FINISH.gold,
      ],
    ],
    pools: [pins, notes, footlights, ...dancer],
    write(toy) {
      const { turned, facing } = toy;
      for (let i = 0; i < NOTES; i++) {
        // a pin comes to the comb as its beat ends
        const a = MEET + ((i + 1) / NOTES) * TAU - turned[0] * facing[0],
          high = Math.cos(a);
        if (high > -0.1) on.put(pins, toothAt(TUNE[i]), DRUM.y + DRUM.r * Math.sin(a), DRUM.z + DRUM.r * high - 0.08);
      }
      const beat = toy.beat(0),
        tooth = TUNE[(((Math.floor(beat) - 1) % NOTES) + NOTES) % NOTES];
      if (toy.lamps) on.shine(notes, toothAt(tooth), -1.9, 2.9, 0.42, PALE, 3 * toy.lamps * (1 - part(beat)));
      for (let i = 0; i < 5; i++) {
        const a = Math.PI + ((i + 0.5) / 5) * Math.PI;
        on.shine(footlights, 3 * Math.cos(a), 0.75 + 0.55 * Math.sin(a) - 0.25, 1.2, 0.22, WARM, 0.1 + 2.4 * toy.lamps);
      }
      // seen the narrower the further she is turned from us, by the other dial where there is another
      const wide = 0.3 + 0.7 * Math.abs(Math.cos(turned[last] * 3));
      for (const pool of dancer) on.stretch(pool, 0, 0.9, 1.2, 0, wide, 1, 1);
    },
  };
};

// ---- the sea, which two of them have ----

const WAVE = 2.6;
/** A strip of sea with a crest every `WAVE`, long enough to be moved by one and still reach past both edges. */
const sea = (crest: number, tall: number): Mesh => {
  const n = 72,
    from = -4 * WAVE;
  const top = Array.from({ length: n + 1 }, (_, i): Vec2 => {
    const x = from + (i / n) * 8 * WAVE;
    return [x, crest + 0.62 * (1 - Math.abs(Math.sin((x / WAVE) * Math.PI))) ** 1.5];
  });
  return slab([[from, -8.6], [-from, -8.6], ...top.reverse()], 0, tall, 0.05);
};

// ---- the lighthouse ----

const LANTERN = 4.3;
/** A beam along +x, spreading as it goes and gone by the end. */
const beam = (): Mesh => {
  const n = 12,
    positions = new Float32Array((n + 1) * 6),
    normals = new Float32Array((n + 1) * 6),
    indices: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      half = 0.35 + 1.75 * t;
    positions.set([9 * t, -half, 0, 9 * t, half, 0], i * 6);
    normals.set([0, 0, 1, 0, 0, 1], i * 6);
    if (i < n) indices.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const mesh = finished(
    { positions, normals, uvs: new Float32Array((n + 1) * 4), indices: Uint32Array.from(indices) },
    1,
    1,
  );
  for (let v = 0; v <= n * 2 + 1; v++) mesh.surface![v * 8 + 7] = (1 - Math.floor(v / 2) / n) ** 1.4;
  return mesh;
};

const lighthouse: Make = (on, last) => {
  const wide = (y: number) => 1.85 - ((y + 5) / 8.2) * 0.75;
  const stripe = (from: number, to: number): Mesh =>
    rod(
      [
        [0, from, 1.6],
        [0, to, 1.6],
      ],
      1,
      (t) => (t < 0.5 ? wide(from) : wide(to)),
      28,
    );
  const beams = new Pool(beam(), PAINT.lamp, 2, true),
    light = new Pool(lamp(), PAINT.lamp, 3, true),
    waves = [new Pool(sea(-5.6, 0.5), PAINT.sea, 1), new Pool(sea(-6.6, 2.9), PAINT.swell, 1)];
  return {
    floor: PAINT.night,
    still: [
      [stars(30, 5), FINISH.glint],
      [mergeMeshes([stripe(-5, -3.36), stripe(-1.72, -0.08), stripe(1.56, 3.2)]), PAINT.cream],
      [
        mergeMeshes([
          stripe(-3.36, -1.72),
          stripe(-0.08, 1.56),
          // its cap
          rod(
            [
              [0, 5.3, 1.6],
              [0, 6.9, 1.6],
            ],
            1.25,
            (t) => 1 - 0.92 * t,
            24,
          ),
        ]),
        PAINT.red,
      ],
      [
        mergeMeshes([
          rod(
            [
              [0, 3.2, 1.6],
              [0, 3.55, 1.6],
            ],
            1.75,
            undefined,
            24,
          ),
          ...[-0.85, 0, 0.85].map((x) =>
            bar([x, 3.5, 2.4 - Math.abs(x) * 0.7], [x, 5.3, 2.4 - Math.abs(x) * 0.7], 0.1),
          ),
        ]),
        FINISH.bronze,
      ],
      [
        slab(
          through([
            [-4.6, -7],
            [-3.6, -5.6],
            [-2.2, -5],
            [-0.6, -4.5],
            [1.4, -4.7],
            [2.9, -5.4],
            [4.4, -5.8],
            [4.9, -7],
          ]),
          0.4,
          1.6,
        ),
        PAINT.rock,
      ],
    ],
    pools: [beams, light, ...waves],
    write(toy) {
      const a = toy.turned[0] * 2,
        across = Math.cos(a),
        lit = 0.07 + 1.1 * toy.lamps;
      // it goes round, and is seen from the side: long as it goes by, and short as it comes to us and goes from us
      for (let i = 0; i < 2; i++) {
        const long = Math.abs(across);
        on.shine(beams, 0, LANTERN, 1.9, 0.25 + 0.75 * long, PALE, lit * (0.3 + 0.7 * long), i ? Math.PI : 0);
      }
      on.shine(light, 0, LANTERN, 1.7, 0.95, PALE, 0.15 + (1.6 + 2 * Math.abs(Math.sin(a))) * toy.lamps);
      on.shine(light, 0, -2.5, 3.1, 0.28, WARM, 0.1 + 2.2 * toy.lamps);
      on.shine(light, 0, 0.75, 2.8, 0.25, WARM, 0.1 + 2.2 * toy.lamps);
      for (let i = 0; i < 2; i++)
        on.put(waves[i], WAVE * (part((toy.turned[last] * (i ? 2 : -1)) / TAU + 0.3 * i) - 0.5), 0);
    },
  };
};

// ---- the ship ----

const ship: Make = (on, last) => {
  const hull = mergeMeshes([
      slab(
        through(
          [
            [-4.3, 1.4],
            [-3.5, -1.4],
            [-2.2, -2.3],
            [2.4, -2.3],
            [3.8, -1],
            [5, 1.5],
            [2.6, 0.7],
            [-2.2, 0.6],
          ],
          5,
        ),
        0.9,
        1.3,
      ),
    ]),
    trim = mergeMeshes([
      rod(
        [
          [-3.9, 0.5, 2.2],
          [-1.5, -0.2, 2.25],
          [2, -0.15, 2.25],
          [4.3, 0.7, 2.2],
        ],
        0.14,
      ),
      bar([-1.7, 0.4, 1.3], [-1.7, 6.3, 1.3], 0.16),
      bar([1.6, 0.4, 1.3], [1.6, 5.4, 1.3], 0.16),
      bar([4.2, 1.1, 1.3], [6, 2.3, 1.3], 0.12),
    ]),
    sails = mergeMeshes([
      slab(
        through([
          [-3.7, 1.4],
          [-3.1, 3.4],
          [-3.2, 5.4],
          [-0.3, 5.5],
          [0.1, 3.5],
          [-0.3, 1.3],
        ]),
        1.5,
        0.4,
      ),
      slab(
        through([
          [0.4, 1.4],
          [0.8, 3.1],
          [0.6, 4.7],
          [2.8, 4.7],
          [3.2, 3],
          [2.8, 1.3],
        ]),
        1.5,
        0.4,
      ),
      slab(
        [
          [3.4, 1.5],
          [3.1, 4.6],
          [5.7, 2.3],
        ],
        1.3,
        0.3,
      ),
    ]),
    flag = slab(
      [
        [-1.7, 6.3],
        [-3.4, 5.95],
        [-1.7, 5.6],
      ],
      1.2,
      0.25,
    );
  const parts = [
      new Pool(hull, PAINT.plank, 1),
      new Pool(trim, FINISH.gold, 1),
      new Pool(sails, PAINT.cream, 1),
      new Pool(flag, PAINT.red, 1),
    ],
    lamps = new Pool(lamp(), PAINT.lamp, 5, true),
    waves = [
      new Pool(sea(-2, 0.7), PAINT.sea, 1),
      new Pool(sea(-3.4, 2.7), PAINT.swell, 1),
      new Pool(sea(-5.2, 3), PAINT.foam, 1),
    ];
  return {
    floor: PAINT.dusk,
    still: [[stars(22, 9), FINISH.glint]],
    pools: [...parts, lamps, ...waves],
    write(toy) {
      const swing = toy.turned[0] * 3,
        lean = 0.15 * Math.sin(swing),
        y = -0.9 + 0.35 * Math.cos(swing),
        c = Math.cos(lean),
        s = Math.sin(lean),
        // it sails the way its waves do not go
        way = toy.facing[last];
      for (const pool of parts) on.stretch(pool, 0, y, 0, lean, 0.92, 0.92, 0.92);
      // the moon
      on.shine(lamps, 5.1, 5.2, 0.05, 1.25, PALE, 0.3 + 1.1 * toy.lamps);
      for (let i = 0; i < 4; i++) {
        const lx = i ? -2.2 + i * 1.35 : -3.9,
          ly = i ? -1.05 : 2;
        on.shine(lamps, 0.92 * (lx * c - ly * s), y + 0.92 * (lx * s + ly * c), 2.1, 0.26, WARM, 0.1 + 2.6 * toy.lamps);
      }
      for (let i = 0; i < waves.length; i++)
        on.put(waves[i], WAVE * (part((-Math.abs(way) * toy.turned[last] * (i + 1) * way) / TAU + 0.35 * i) - 0.5), 0);
    },
  };
};

// ---- the owl ----

const EYE = { x: 2.3, y: 2.3, r: 2.1 } as const;
const owl: Make = (on, last) => {
  const egg = through([
    [0, -6.3],
    [3.2, -5.6],
    [5, -2.2],
    [5.1, 1.6],
    [4.6, 4],
    [4.9, 6.2],
    [3, 5.4],
    [0, 4.9],
    [-3, 5.4],
    [-4.9, 6.2],
    [-4.6, 4],
    [-5.1, 1.6],
    [-5, -2.2],
    [-3.2, -5.6],
  ]);
  const breast = through([
    [0, -5.7],
    [2.4, -4.9],
    [3.3, -2.4],
    [2.4, -0.1],
    [0, 0.3],
    [-2.4, -0.1],
    [-3.3, -2.4],
    [-2.4, -4.9],
  ]);
  // rows of feathers down its breast
  const feathers = mergeMeshes(
    [0, 1, 2, 3].flatMap((row) =>
      Array.from({ length: 4 - (row % 2) }, (_, i) =>
        moved(dome(0.5, 0.25, 1.9, 12), (i - (3 - (row % 2)) / 2) * 1.25, -1.1 - row * 1.1),
      ),
    ),
  );
  const side = through([
    [4.2, 0.9],
    [5.7, -0.9],
    [5.9, -3.2],
    [4.6, -5.4],
    [3.7, -3.4],
    [3.5, -1],
  ]);
  const wings = [slab(side, 1.7, 0.6), mirrored(slab(side, 1.7, 0.6))].map((mesh) => new Pool(mesh, PAINT.wood, 1)),
    irises = new Pool(lamp(), PAINT.lamp, 2, true),
    pupils = new Pool(dome(0.78, 0.4, 0, 24), FINISH.ink, 2),
    lids = new Pool(cut(circleOutline(EYE.r * 1.04, 36), 0, 0.3), PAINT.down, 2);
  const at = (make: () => Mesh) => mergeMeshes([moved(make(), -EYE.x, EYE.y), moved(make(), EYE.x, EYE.y)]);
  return {
    floor: PAINT.night,
    still: [
      [stars(24, 3), FINISH.glint],
      [slab(egg, 0.4, 1.2, 0.3), PAINT.feather],
      [mergeMeshes([slab(breast, 1.4, 0.5, 0.2), feathers]), PAINT.down],
      [at(() => round(EYE.r, 1.8, 0.6)), FINISH.ivory],
      [
        mergeMeshes([
          at(() => ring(EYE.r + 0.12, 0.26, 2.5, 48)),
          slab(
            through([
              [0, 1.7],
              [0.75, 0.9],
              [0, -0.7],
              [-0.75, 0.9],
            ]),
            2.2,
            0.9,
            0.3,
          ),
          ...[-1.9, -1.3, -0.7, 0.7, 1.3, 1.9].map((x) => bar([x, -5.4, 2.3], [x, -6.7, 2.5], 0.26)),
        ]),
        FINISH.gold,
      ],
      [bar([-9, -6.7, 1.3], [9, -6.3, 1.3], 0.7), PAINT.plank],
    ],
    pools: [...wings, irises, pupils, lids],
    write(toy) {
      for (let i = 0; i < 2; i++) {
        const dial = i ? last : 0,
          x = i ? EYE.x : -EYE.x,
          a = toy.turned[dial],
          // it looks round as its dial goes, each eye by its own where there are two
          dx = 0.62 * Math.cos(a),
          dy = 0.62 * Math.sin(a),
          closed = Math.max(0.05, shut(toy.beat(dial) - (dial ? 0.5 : 0), toy.lamps));
        on.shine(irises, x + dx * 0.7, EYE.y + dy * 0.7, 2.42, 1.42, AMBER, 0.22 + 1.5 * toy.lamps);
        on.put(pupils, x + dx, EYE.y + dy, 3.2);
        // a lid comes down from the top of its eye
        on.stretch(lids, x, EYE.y + EYE.r * 1.04 * (1 - closed), 3.7, 0, 1, closed, 1);
        on.put(wings[i], 0, 0, 0, (i ? 1 : -1) * -0.05 * toy.lamps * (1 + Math.sin(toy.beat(dial) * TAU)));
      }
    },
  };
};

const MAKE: Readonly<Record<ToyKind, Make>> = {
  bell,
  carousel,
  fan,
  train,
  fish,
  planets,
  butterfly,
  pump,
  'music box': musicBox,
  lighthouse,
  ship,
  owl,
};

// ---- the open level's ----

/** A dial has a shaft of two pieces at the most, and a level two dials with a toy. */
const PIECES = 6;
/** How wide a shaft is, and the light that runs along it. */
const SHAFT = 0.85,
  THREAD = 0.42;

export class Toys {
  private made: Made | null = null;
  private at: Stand | null = null;
  private floor: Pool | null = null;
  /** The light down the shafts, from the dials to it. */
  private readonly threads = new Pool(
    finished(
      sweep(
        [
          [0, 0, 0],
          [0, 1, 0],
        ],
        { profile: circle(1, 8), caps: true },
      ),
      1,
      1,
      1,
    ),
    FINISH.lit,
    PIECES,
  );
  /** What moves, for the level that is open. */
  pools: readonly Pool[] = [this.threads];

  /** The level's toy made, and what of it and its shafts stands still. */
  still(level: Level, at: Stand | null): Pool[] {
    this.at = at;
    this.made = null;
    this.pools = [this.threads];
    if (!level.toy || !at) return [];
    const { x, y, r } = at,
      spot = new Spot(x, y, r / ROUND);
    const made = MAKE[level.toy](spot, Math.min(1, level.dials.length - 1));
    this.made = made;
    // the floor has a little light of its own, for a place that is in the shade of the wheels, and more with the lamps
    const { albedo, roughness, surface } = made.floor;
    this.floor = new Pool(
      cut(circleOutline(ROUND * 0.9, 64), -0.5, 0.5),
      { albedo, roughness, surface: { ...surface, glow: 0.25 } },
      1,
      true,
    );
    this.pools = [this.threads, this.floor, ...made.pools];

    const out: Pool[] = [];
    const put = (mesh: Mesh, finish: Finish) => {
      const pool = new Pool(mesh, finish, 1);
      spot.put(pool, 0, 0);
      out.push(pool);
    };
    // the frame stands on the plate's face and not on the floor, and no higher the larger it is
    for (const mesh of [paneFrame(), paneBolts()]) {
      const pool = new Pool(mesh, FINISH.bronze, 1);
      pool.stretch(x, y, 0, 0, spot.k, spot.k, 1);
      out.push(pool);
    }
    for (const [mesh, finish] of made.still) put(mesh, finish);

    const shafts = new Pool(
        rod(
          [
            [0, 0, 0],
            [0, 1, 0],
          ],
          1,
          undefined,
          10,
        ),
        FINISH.pipe,
        PIECES,
      ),
      corners = new Pool(dome(SHAFT * 1.5, 0.9, 0, 20), FINISH.bronze, PIECES);
    for (const way of at.shafts)
      for (let i = 1; i < way.length; i++) {
        this.piece(shafts, way, i, 1, 0, SHAFT, 0.5);
        if (i > 1) corners.add(...way[i - 1], 0);
      }
    out.push(shafts);
    if (corners.count) out.push(corners);
    return out;
  }

  /** Everything of it that moves, where it is this frame. */
  write(toy: Toy) {
    const { at, made, floor } = this;
    if (!at || !made || !floor) return;
    const { x, y, r } = at,
      k = r / ROUND;
    floor.tint(x, y, FLOOR * k, 0, k, made.floor.albedo, 1 + 0.9 * toy.lamps);
    made.write(toy);
    if (!toy.shafts) return;
    for (const way of at.shafts) {
      let all = 0;
      for (let i = 1; i < way.length; i++) all += this.long(way, i);
      let left = all * toy.shafts;
      for (let i = 1; i < way.length && left > 0; i++) {
        const long = this.long(way, i);
        this.piece(this.threads, way, i, Math.min(1, left / long), 0.32, THREAD, THREAD);
        left -= long;
      }
    }
  }

  /** How long one piece of a shaft is: the last of them stops at the toy's rim. */
  private long(way: Stand['shafts'][number], i: number): number {
    const [ax, ay] = way[i - 1],
      [bx, by] = way[i];
    return Math.hypot(bx - ax, by - ay) - (i === way.length - 1 ? this.at!.r * 0.95 : 0);
  }

  /** So much of one piece of a shaft, from the end that is nearer its dial. */
  private piece(
    pool: Pool,
    way: Stand['shafts'][number],
    i: number,
    share: number,
    z: number,
    wide: number,
    tall: number,
  ) {
    const [ax, ay] = way[i - 1],
      [bx, by] = way[i];
    pool.stretch(ax, ay, z, Math.atan2(by - ay, bx - ax) - Math.PI / 2, wide, this.long(way, i) * share, tall);
  }
}
