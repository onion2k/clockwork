/**
 * What things are made of: the metals' colours, how they were worked, and
 * the enamel. A finish is a colour, a roughness and a surface; the working
 * of it is a relief, a height laid on without unwrapping anything, and all
 * there are here are made once at the start.
 */
import { reliefOf, type GroupSurface, type Relief } from 'artshape-render/game/surface';
import type { Mesh } from 'artshape-render/mesh/types';
import { SIZES, type Size } from './level';
import type { Random } from './random';
import { rounds } from './teeth';
import { UNIT } from './view';

export interface Finish {
  readonly albedo: [number, number, number];
  readonly roughness: number;
  readonly surface?: GroupSurface;
  /** Whether it throws a shadow. Left out, it does unless it gives light of its own. */
  readonly solid?: boolean;
}

/** The layers of relief, counted from one as the renderer does. The wheels' come after these, one to a size. */
const BRUSHED = 1,
  FAN = 2,
  CAST = 3,
  /** After those of the wheels, which are one to a size. */
  RAKED = CAST + SIZES.length + 1;
/** The plate's own marks are one tile over the whole of it, so that no scratch is on it twice. */
export const PLATE_TILE = 128;
/** One tile of the dial's engine turning is a whole dial, with its middle at the tile's corner, which is where the dial's own middle is. */
const FAN_TILE = 19;
/** And so with a wheel's turning marks, in a tile that has room for its teeth. */
const wheelTile = (size: Size) => 2 * size * UNIT + 4;
/**
 * The marks of the lathe: how far apart they are, how far the steepest leans, and how much shallower than that one may
 * be. Much finer and they beat against the pixels, and much deeper and the metal looks like sawn wood.
 */
const MARK = 0.45,
  LEAN = 0.045,
  UNEVEN = 0.6;

const GOLD_COLOUR: [number, number, number] = [0.95, 0.66, 0.28];

export const FINISH = {
  brass: { albedo: [0.86, 0.52, 0.17], roughness: 0.3, surface: { metal: 1 } },
  steel: { albedo: [0.66, 0.7, 0.76], roughness: 0.27, surface: { metal: 1 } },
  /** A chain: copper, so that it is told from the wheels of either tier, and seen in the shadow of one. */
  copper: { albedo: [0.72, 0.24, 0.1], roughness: 0.26, surface: { metal: 1 } },
  /** A belt: leather, which nothing else on the plate is, and the stitches in it. */
  leather: { albedo: [0.17, 0.055, 0.02], roughness: 0.55, surface: { coat: 0.35, coatRoughness: 0.35 } },
  thread: { albedo: [0.78, 0.66, 0.44], roughness: 0.7, surface: {} },
  axle: { albedo: [0.66, 0.7, 0.76], roughness: 0.16, surface: { metal: 1 } },
  gold: { albedo: GOLD_COLOUR, roughness: 0.24, surface: { metal: 1 } },
  plate: {
    albedo: [0.055, 0.06, 0.07],
    roughness: 0.42,
    surface: {
      metal: 1,
      relief: BRUSHED,
      scale: 1 / PLATE_TILE,
      slope: 0.42,
      cavity: 0.5,
      space: 'local',
      // black over brass, gone at the edges where hands and years have been at it
      worn: { colour: [0.42, 0.25, 0.1], metal: 1, roughness: 0.34, amount: 0.75 },
    },
  },
  /** The empty cups: dark, so that a stud in one is seen to be there. */
  iron: { albedo: [0.05, 0.045, 0.04], roughness: 0.5, surface: { metal: 1 } },
  felt: {
    albedo: [0.004, 0.018, 0.016],
    roughness: 0.95,
    surface: { relief: CAST, scale: 1 / 46, slope: 0.35, cavity: 0.25 },
  },
  bench: {
    albedo: [0.006, 0.005, 0.0045],
    roughness: 0.9,
    surface: { relief: CAST, scale: 1 / 60, slope: 0.8, cavity: 0.5 },
  },
  enamel: {
    albedo: [0.012, 0.13, 0.2],
    roughness: 0.3,
    surface: {
      metal: 0.85,
      coat: 1,
      coatRoughness: 0.05,
      relief: FAN,
      scale: 1 / FAN_TILE,
      slope: 1,
      cavity: 0.35,
      space: 'local',
    },
  },
  ruby: { albedo: [0.62, 0.008, 0.03], roughness: 0.25, surface: { metal: 0.55, coat: 1, coatRoughness: 0.03 } },
  /** The same for the last wheel of a level with a rig, whose half of it is blue. */
  sapphire: { albedo: [0.01, 0.06, 0.66], roughness: 0.25, surface: { metal: 0.55, coat: 1, coatRoughness: 0.03 } },
  topaz: { albedo: [0.95, 0.5, 0.01], roughness: 0.25, surface: { metal: 0.4, coat: 1, coatRoughness: 0.03 } },
  ivory: { albedo: [0.8, 0.74, 0.62], roughness: 0.35, surface: { coat: 0.8, coatRoughness: 0.12 } },
  dark: { albedo: [0.006, 0.005, 0.004], roughness: 1, surface: {} },
  /** A wheel that does not come off: eaten into, and with none of the shine of one that may be taken up. */
  rust: {
    albedo: [0.27, 0.085, 0.028],
    roughness: 0.82,
    surface: { metal: 0.45, relief: CAST, scale: 1 / 17, slope: 0.75, cavity: 0.85, space: 'local' },
  },
  // ---- the machine round the puzzle: older, darker and duller than anything that is played with ----
  bronze: {
    albedo: [0.3, 0.165, 0.07],
    roughness: 0.42,
    surface: { metal: 1, relief: CAST, scale: 1 / 22, slope: 0.35, cavity: 0.55 },
  },
  pipe: {
    albedo: [0.4, 0.15, 0.07],
    roughness: 0.4,
    surface: { metal: 1, relief: CAST, scale: 1 / 26, slope: 0.3, cavity: 0.7 },
  },
  /** What a lever moves over: bare metal, so that the lever is seen on it. */
  bare: {
    albedo: [0.2, 0.19, 0.18],
    roughness: 0.45,
    surface: { metal: 1, relief: CAST, scale: 1 / 30, slope: 0.05, cavity: 0.6 },
  },
  works: { albedo: [0.5, 0.3, 0.12], roughness: 0.34, surface: { metal: 1 } },
  /** What shines behind the works. Its colour is written each frame, and with it how bright it is. */
  ember: { albedo: [1, 0.36, 0.08], roughness: 1, surface: { metal: 0, glow: 1 } },
  glint: { albedo: [0.3, 0.36, 0.4], roughness: 1, surface: { metal: 0, glow: 0.6 } },
  cream: {
    albedo: [0.5, 0.42, 0.29],
    roughness: 0.5,
    surface: { coat: 0.6, coatRoughness: 0.1, relief: CAST, scale: 1 / 30, slope: 0.1, cavity: 0.55 },
  },
  /** What a number is on, and the number. */
  plaque: { albedo: [0.018, 0.015, 0.013], roughness: 0.45, surface: { coat: 0.5, coatRoughness: 0.2 } },
  figure: { albedo: [0.62, 0.4, 0.16], roughness: 0.5, surface: { metal: 0.35 } },
  ink: { albedo: [0.014, 0.012, 0.012], roughness: 0.45, surface: {} },
  warning: { albedo: [0.4, 0.03, 0.015], roughness: 0.5, surface: {} },
  // no coat here is as fine as the ruby's: on a thing this small the lamp in it is one pixel, and the bloom smears that
  /** A tube with nothing in it, and what is in it. Neither is seen through: the one is drawn round the other. */
  glass: { albedo: [0.01, 0.016, 0.015], roughness: 0.12, surface: { coat: 1, coatRoughness: 0.22 } },
  liquid: {
    albedo: [0.02, 0.3, 0.11],
    roughness: 0.16,
    surface: { metal: 0.9, coat: 0.5, coatRoughness: 0.22, glow: 0.62 },
  },
  bubble: { albedo: [0.16, 0.55, 0.3], roughness: 0.25, surface: { coat: 1, coatRoughness: 0.3, glow: 0.9 } },
  /** A gem's colour is its own, and written each frame with how brightly it is lit. */
  gem: { albedo: [0.1, 0.1, 0.1], roughness: 0.2, surface: { metal: 0.5, coat: 1, coatRoughness: 0.18, glow: 1 } },
  /** What is drawn to be read and not to be a thing: it gives light of its own. */
  lit: { albedo: [1, 0.46, 0.08], roughness: 1, surface: { metal: 0, glow: 1.1 } },
  /** Told from the gold of a train come right and the blue of a hint, and seen on brass as well as on steel. */
  pale: { albedo: [1, 0.8, 0.45], roughness: 1, surface: { metal: 0, glow: 2.2 } },
  /** The arrows that say how a wheel should go, each of a colour of its own: the stone's that is on its wheel. */
  clue: { albedo: [1, 1, 1], roughness: 1, surface: { metal: 0, glow: 1.6 } },
  faint: { albedo: [0.4, 0.75, 0.9], roughness: 1, surface: { metal: 0, glow: 0.7 } },
} satisfies Record<string, Finish>;

/** A wheel's metal: turned on the lathe where a lathe would reach, and plain on its teeth and its spokes. */
export const turned = (metal: 'brass' | 'steel', size: Size): Finish => ({
  ...FINISH[metal],
  surface: {
    metal: 1,
    relief: CAST + size,
    scale: 1 / wheelTile(size),
    // told steep in the relief and laid on shallow, since a slope this slight is only a few steps of a byte
    slope: LEAN * Math.SQRT2,
    // a hollow is no darker than a rise: it is the light that shows the marks
    cavity: 0,
    space: 'local',
  },
});

/** Says how rough each vertex is against its group's finish, and how much of the group's glow it gives. */
export function finished(mesh: Mesh, face = 1, edge = 0.45, glow = 0): Mesh {
  const n = mesh.positions.length / 3,
    s = new Float32Array(n * 8);
  // the faces keep the finish, and what is not a face, a bevel or a wall, is polished
  for (let v = 0; v < n; v++) s.set([1, 1, 1, 1, 0, 0, mesh.cap?.[v] ? face : edge, glow], v * 8);
  mesh.surface = s;
  delete mesh.enamel;
  return mesh;
}

const SIDE = 1024;

const ease = (t: number) => t * t * (3 - 2 * t);
/** From nought at `a` to one at `b`, and level at both. */
const rise = (a: number, b: number, x: number) => ease(Math.min(1, Math.max(0, (x - a) / (b - a))));

/** The marks of the lathe on a wheel of this size, round and round its ring and the disc about its hub. */
function lathe(size: Size, random: Random): Relief {
  const { hub, disc, ring, root } = rounds(size),
    tile = wheelTile(size),
    texel = tile / SIDE,
    height = new Float32Array(SIDE * SIDE);
  const depth = Float32Array.from({ length: Math.ceil(root / MARK) }, () => 1 - UNEVEN * random());
  // the marks come up from nothing at the edge of a face, so that what is beside it is plain
  const face = (from: number, to: number, r: number) => rise(from, from + 0.3, r) * (1 - rise(to - 0.3, to, r));
  // the four quarters are one, turned over: the middle of the wheel is the corner of the tile
  for (let y = 0; y < SIDE / 2; y++)
    for (let x = 0; x < SIDE / 2; x++) {
      const r = Math.hypot(x + 0.5, y + 0.5) * texel;
      if (r > root) continue;
      const k = r / MARK,
        shown = r < disc ? face(hub, disc, r) : face(ring, root, r);
      const h = depth[Math.floor(k)] * shown * (0.5 - 0.5 * Math.cos(2 * Math.PI * k));
      for (const row of [y, SIDE - 1 - y]) for (const column of [x, SIDE - 1 - x]) height[row * SIDE + column] = h;
    }
  return reliefOf(SIDE, height, MARK / (Math.PI * tile));
}

/** How many scratches there are on a plate, and how many stains. */
const SCRATCHES = 110,
  STAINS = 16;

/**
 * Years of use, put on brushed metal: scratches with bright floors, and stains that take its shine. `height` is changed,
 * and what comes back is how rough each place is.
 */
function use(height: Float32Array, uneven: Float32Array, random: Random): Float32Array {
  const rough = Float32Array.from(height, (h, o) => 1 - h + (uneven[o] - 0.55) * 0.9),
    wrap = SIDE - 1;
  for (let n = 0; n < STAINS; n++) {
    const x = random() * SIDE,
      y = random() * SIDE,
      r = 24 + 80 * random() ** 2,
      deep = 0.1 + 0.16 * random();
    for (let j = -Math.ceil(r * 1.3); j <= r * 1.3; j++)
      for (let i = -Math.ceil(r * 1.3); i <= r * 1.3; i++) {
        const o = ((Math.floor(y) + j) & wrap) * SIDE + ((Math.floor(x) + i) & wrap);
        // its edge wanders, and is soft: it lies on the metal and is not cut in it
        const out = (Math.hypot(i, j) / r) * (0.7 + 0.55 * uneven[o]);
        if (out > 1) continue;
        const left = (0.55 + 0.45 * rise(0.4, 0.8, out)) * (1 - rise(0.62, 1, out));
        height[o] -= deep * left;
        rough[o] += 0.8 * left;
      }
  }
  let lean = 0;
  for (let n = 0; n < SCRATCHES; n++) {
    let x = random() * SIDE,
      y = random() * SIDE;
    // some come together, as from one slip
    if (random() < 0.6) lean = random() * Math.PI * 2;
    let way = lean + (random() - 0.5) * 0.12;
    const long = 14 + 200 * random() ** 3,
      bend = (random() - 0.5) * 0.006,
      deep = 0.18 + 0.5 * random() ** 2;
    for (let k = 0; k < long; k++) {
      way += bend;
      x += Math.cos(way);
      y += Math.sin(way);
      const cut = deep * Math.sin((Math.PI * k) / long);
      const o = (Math.floor(y) & wrap) * SIDE + (Math.floor(x) & wrap);
      height[o] += cut * 0.3;
      rough[o] -= cut * 1.6;
    }
  }
  return rough;
}

export function reliefs(random: Random): Relief[] {
  const all = SIDE * SIDE;
  const brushed = new Float32Array(all),
    fan = new Float32Array(all),
    cast = new Float32Array(all);
  // a tile's corner is the middle of the dial, so each half of the tile counts from its own end
  const from = (k: number) => (k < SIDE / 2 ? k : k - SIDE) + 0.5;
  for (let y = 0; y < SIDE; y++)
    for (let x = 0; x < SIDE; x++) {
      const X = from(x),
        Y = from(y),
        r = Math.hypot(X, Y),
        o = y * SIDE + x;
      // rays that sway as they go out, the ground under a fired enamel
      fan[o] = 0.5 + 0.5 * Math.cos(48 * (Math.atan2(Y, X) + 0.09 * Math.sin((r / (SIDE / 2)) * 24)));
    }
  // long streaks across, each row its own, broken along its length; twice round, so that the ends meet
  for (let y = 0; y < SIDE; y++) {
    let v = random();
    for (let x = 0; x < SIDE * 2; x++) {
      if (random() < 0.012) v = random();
      const o = y * SIDE + (x % SIDE);
      brushed[o] = brushed[o] * 0.9 + v * 0.1;
    }
  }
  for (let octave = 0; octave < 5; octave++) {
    const across = 32 << octave,
      cell = SIDE / across,
      grid = Float32Array.from({ length: across * across }, () => random()),
      share = 0.5 / (octave + 1);
    const at = (p: number, q: number) => grid[(q % across) * across + (p % across)];
    for (let y = 0; y < SIDE; y++) {
      const j = Math.floor(y / cell),
        fy = ease(y / cell - j);
      for (let x = 0; x < SIDE; x++) {
        const i = Math.floor(x / cell),
          fx = ease(x / cell - i);
        const near = at(i, j) * (1 - fx) + at(i + 1, j) * fx,
          far = at(i, j + 1) * (1 - fx) + at(i + 1, j + 1) * fx;
        cast[y * SIDE + x] += share * (near * (1 - fy) + far * fy);
      }
    }
  }
  const rough = use(brushed, cast, random);
  return [
    reliefOf(SIDE, brushed, 0.0022, rough),
    reliefOf(SIDE, fan, 0.012),
    reliefOf(SIDE, cast, 0.004),
    ...SIZES.map((size) => lathe(size, random)),
    furrows(cast),
  ];
}

/** How many teeth a rake has, and so how many furrows there are across what it leaves. */
export const TINES = 5;
/** What a rake leaves in sand, straight along x and a rake wide: a furrow to each tooth, with the grains of the sand on it. */
function furrows(cast: Float32Array): Relief {
  const height = new Float32Array(SIDE * SIDE);
  for (let y = 0; y < SIDE; y++) {
    // a tile's corner is the middle of what lies on it
    const v = (y / SIDE + 0.5) % 1,
      // level with the sand at either edge
      edge = Math.min(1, 1.6 * TINES * Math.min(v, 1 - v)),
      // it is heaped up round between the teeth, and is sharp where one went
      heaped = (0.5 + 0.5 * Math.cos(2 * Math.PI * v * TINES)) ** 0.75;
    for (let x = 0; x < SIDE; x++)
      height[y * SIDE + x] =
        0.5 + edge * (0.62 * heaped - 0.36) + 0.1 * (cast[((y * 2) % SIDE) * SIDE + (x >> 1)] - 0.5);
  }
  return reliefOf(SIDE, height, 0.078);
}
/** Sand where it is level, and where it has been raked, the furrows so deep: they fill in, and it is level again. */
export const LEVELLED: Finish = {
  albedo: [0.5, 0.5, 0.5],
  roughness: 0.95,
  surface: { relief: CAST, scale: 1 / 9, slope: 0.35, cavity: 0.35, space: 'local' },
  solid: true,
};
export const raked = (deep: number): Finish => ({
  albedo: [1, 1, 1],
  roughness: 0.95,
  surface: { relief: RAKED, scale: 1, slope: 1.5 * deep, cavity: 0.8 * deep, space: 'local' },
});
