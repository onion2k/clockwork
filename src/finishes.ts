/**
 * What things are made of: the metals' colours, how they were worked, and
 * the enamel. A finish is a colour, a roughness and a surface; the working
 * of it is a relief, a height laid on without unwrapping anything, and the
 * four there are here are made once at the start.
 */
import { reliefOf, type GroupSurface, type Relief } from 'artshape-render/game/surface';
import type { Mesh } from 'artshape-render/mesh/types';
import type { Random } from './random';

export interface Finish {
  readonly albedo: [number, number, number];
  readonly roughness: number;
  readonly surface?: GroupSurface;
}

/** The layers of relief, counted from one as the renderer does. */
const SPUN = 1,
  BRUSHED = 2,
  FAN = 3,
  CAST = 4;
/**
 * One tile of the turning marks is a whole wheel, with its middle at the
 * tile's corner, which is where a wheel's own middle is; and so with the
 * dial's engine turning.
 */
const SPUN_TILE = 90,
  FAN_TILE = 19;

const GOLD_COLOUR: [number, number, number] = [0.95, 0.66, 0.28];

const spun = (slope: number, cavity: number): GroupSurface => ({
  metal: 1,
  relief: SPUN,
  scale: 1 / SPUN_TILE,
  slope,
  cavity,
  space: 'local',
});

export const FINISH = {
  brass: { albedo: [0.86, 0.52, 0.17], roughness: 0.3, surface: spun(0.42, 0.35) },
  steel: { albedo: [0.66, 0.7, 0.76], roughness: 0.27, surface: spun(0.28, 0.25) },
  /** A chain: copper, so that it is told from the wheels of either tier, and seen in the shadow of one. */
  copper: { albedo: [0.72, 0.24, 0.1], roughness: 0.26, surface: { metal: 1 } },
  axle: { albedo: [0.66, 0.7, 0.76], roughness: 0.16, surface: { metal: 1 } },
  gold: { albedo: GOLD_COLOUR, roughness: 0.24, surface: { metal: 1 } },
  plate: {
    albedo: [0.055, 0.06, 0.07],
    roughness: 0.42,
    surface: { metal: 1, relief: BRUSHED, scale: 1 / 70, slope: 0.5, cavity: 0.4 },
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
  ivory: { albedo: [0.8, 0.74, 0.62], roughness: 0.35, surface: { coat: 0.8, coatRoughness: 0.12 } },
  dark: { albedo: [0.006, 0.005, 0.004], roughness: 1, surface: {} },
  /** What is drawn to be read and not to be a thing: it gives light of its own. */
  lit: { albedo: [1, 0.46, 0.08], roughness: 1, surface: { metal: 0, glow: 1.1 } },
  /** Told from the gold of a train come right and the blue of a hint, and seen on brass as well as on steel. */
  pale: { albedo: [1, 0.8, 0.45], roughness: 1, surface: { metal: 0, glow: 2.2 } },
  faint: { albedo: [0.4, 0.75, 0.9], roughness: 1, surface: { metal: 0, glow: 0.7 } },
} satisfies Record<string, Finish>;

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

export function reliefs(random: Random): Relief[] {
  const all = SIDE * SIDE;
  const spunHeight = new Float32Array(all),
    brushed = new Float32Array(all),
    fan = new Float32Array(all),
    cast = new Float32Array(all);
  const groove = Float32Array.from({ length: 1600 }, () => random());
  // a tile's corner is the middle of the wheel, so each half of the tile counts from its own end
  const from = (k: number) => (k < SIDE / 2 ? k : k - SIDE) + 0.5;
  for (let y = 0; y < SIDE; y++)
    for (let x = 0; x < SIDE; x++) {
      const X = from(x),
        Y = from(y),
        r = Math.hypot(X, Y),
        k = r * 0.8,
        i = Math.floor(k),
        f = k - i,
        o = y * SIDE + x;
      spunHeight[o] = groove[i] * (1 - f) + groove[i + 1] * f;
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
  const ease = (t: number) => t * t * (3 - 2 * t);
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
  return [
    reliefOf(SIDE, spunHeight, 0.0016),
    reliefOf(SIDE, brushed, 0.0022),
    reliefOf(SIDE, fan, 0.012),
    reliefOf(SIDE, cast, 0.004),
  ];
}
