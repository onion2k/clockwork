/**
 * The ways of carving a thing in the round, and of painting it: what the
 * machines in the wells are made of. A sheet cut to a shape is one colour and
 * faces one way, and so it looks like paper however good its outline is. What
 * is here is round where it can be, and is painted a vertex at a time, so that
 * a whole figure in all its colours is one mesh and one thing to draw.
 *
 * A shape stands on nought and up from it unless it says otherwise. Each hands
 * back a mesh that is its caller's to change.
 */
import { circle } from 'artshape-render/geom/profile';
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { sweep } from 'artshape-render/mesh/sweep';
import { SURFACE_VERTEX, type Mesh } from 'artshape-render/mesh/types';
import { turned } from './cogs';
import { wound } from './craft';
import { finished, type Finish } from './finishes';

const TAU = Math.PI * 2;

// ---- the paint ----

export type Dye = readonly [number, number, number];

/** What a dyed thing is made of. Its colour is its vertices', each up to twice what is here, so that any colour can be had. */
const GROUND: [number, number, number] = [0.5, 0.5, 0.5];
/** Paint with a satin varnish over it: the figures, and most of what is round them. `glow` is there for what is dyed to give light. */
export const VARNISH: Finish = {
  albedo: GROUND,
  roughness: 0.42,
  surface: { coat: 0.7, coatRoughness: 0.24, glow: 1.6 },
  solid: true,
};
/** The same with no varnish: painted cloth, earth, a backdrop, and whatever should not shine. */
export const MATT: Finish = { albedo: GROUND, roughness: 0.9, surface: { glow: 1.6 }, solid: true };
/** Wood with its grain, which runs along x of what it is on: the stains are a dye. */
export const GRAIN: Finish = {
  albedo: GROUND,
  roughness: 0.5,
  surface: { coat: 0.45, coatRoughness: 0.3, relief: 1, scale: 1 / 26, slope: 0.9, cavity: 0.75, space: 'local' },
  solid: true,
};
/** Iron, bronze and stone as they come out of a mould: rough to the light, and dark in the hollows. */
export const POURED: Finish = {
  albedo: GROUND,
  roughness: 0.55,
  surface: { relief: 3, scale: 1 / 24, slope: 0.6, cavity: 0.6, space: 'local', glow: 1.6 },
  solid: true,
};

/** The colours the machines share, so that the six of them look to be by one hand. */
export const DYE = {
  /** The spring's part and the last wheel's, whatever they are on. */
  red: [0.66, 0.055, 0.035],
  blue: [0.045, 0.19, 0.68],
  /** And that of another last wheel, where a level has two. */
  yellow: [0.88, 0.5, 0.02],
  brass: [0.86, 0.52, 0.17],
  copper: [0.72, 0.26, 0.12],
  steel: [0.6, 0.64, 0.7],
  iron: [0.075, 0.075, 0.085],
  soot: [0.018, 0.016, 0.016],
  oak: [0.42, 0.22, 0.085],
  walnut: [0.17, 0.075, 0.03],
  pine: [0.62, 0.39, 0.18],
  ivory: [0.86, 0.8, 0.66],
  cream: [0.8, 0.66, 0.42],
  gold: [0.92, 0.62, 0.2],
  leaf: [0.09, 0.27, 0.06],
  moss: [0.14, 0.2, 0.05],
  pine_green: [0.03, 0.15, 0.07],
  skin: [0.76, 0.42, 0.26],
  blush: [0.82, 0.26, 0.17],
  hair: [0.2, 0.08, 0.03],
  ink: [0.012, 0.011, 0.013],
  plum: [0.24, 0.035, 0.15],
  dusk: [0.07, 0.13, 0.26],
  stone: [0.27, 0.25, 0.24],
} as const satisfies Record<string, Dye>;

export interface Gloss {
  /** How rough it is against its finish: nought is a mirror, and two is twice as rough. */
  readonly rough?: number;
  /** How much of it is metal, from nought to one, whatever its finish is. */
  readonly metal?: number;
  /** How much light of its own it gives, of its own colour, from nought to one. */
  readonly glow?: number;
}

/** Painted all over. A thing may be dyed before it is put with others, and each keeps its own. */
export function dyed(mesh: Mesh, [r, g, b]: Dye, { rough = 1, metal = 0, glow = 0 }: Gloss = {}): Mesh {
  const n = mesh.positions.length / 3,
    s = new Float32Array(n * SURFACE_VERTEX);
  for (let v = 0; v < n; v++)
    s.set([r / GROUND[0], g / GROUND[1], b / GROUND[2], 1, 0, metal, rough, glow], v * SURFACE_VERTEX);
  mesh.surface = s;
  return mesh;
}
/** Metal, dyed: brass and steel want no varnish to shine, and are as rough as they are told. */
export const metalled = (mesh: Mesh, dye: Dye, rough = 0.75): Mesh => dyed(mesh, dye, { metal: 1, rough });

/**
 * Painted from one colour to another along `axis`, between two places on it: a sky, a blushing cheek, the dirt at the
 * foot of a thing. What it was dyed is let through by as much as `over` is under one.
 */
export function faded(mesh: Mesh, axis: 0 | 1 | 2, a: number, b: number, from: Dye, to: Dye, over = 1): Mesh {
  if (!mesh.surface) dyed(mesh, from);
  const { positions: p } = mesh,
    s = mesh.surface!;
  for (let v = 0; v < p.length / 3; v++) {
    const t = Math.min(1, Math.max(0, (p[v * 3 + axis] - a) / (b - a))),
      k = t * t * (3 - 2 * t);
    for (let i = 0; i < 3; i++) {
      const o = v * SURFACE_VERTEX + i,
        now = (from[i] + (to[i] - from[i]) * k) / GROUND[i];
      s[o] += (now - s[o]) * over;
    }
  }
  return mesh;
}
/** Painted over near a place, and less so further off it: the red of a cheek, a scorch, the pool of light round a lamp. */
export function dabbed(mesh: Mesh, [x, y, z]: Vec3, r: number, dye: Dye, over = 1): Mesh {
  if (!mesh.surface) dyed(mesh, GROUND);
  const { positions: p } = mesh,
    s = mesh.surface!;
  for (let v = 0; v < p.length / 3; v++) {
    const far = Math.hypot(p[v * 3] - x, p[v * 3 + 1] - y, p[v * 3 + 2] - z) / r;
    if (far >= 1) continue;
    const k = (1 - far * far) ** 2 * over;
    for (let i = 0; i < 3; i++) {
      const o = v * SURFACE_VERTEX + i;
      s[o] += (dye[i] / GROUND[i] - s[o]) * k;
    }
  }
  return mesh;
}
/** Shut off from the light by how near it is to something, along `axis`: from all of it at `open` down to `least` at `shut`. */
export function shaded(mesh: Mesh, axis: 0 | 1 | 2, shut: number, open: number, least = 0.35): Mesh {
  if (!mesh.surface) finished(mesh);
  const { positions: p } = mesh,
    s = mesh.surface!;
  for (let v = 0; v < p.length / 3; v++) {
    const t = Math.min(1, Math.max(0, (p[v * 3 + axis] - shut) / (open - shut)));
    s[v * SURFACE_VERTEX + 3] *= least + (1 - least) * t;
  }
  return mesh;
}

/** One colour with so much of another in it; and one so many times as bright. */
export const mixed = (a: Dye, b: Dye, t: number): Dye => {
  const k = Math.min(1, Math.max(0, t));
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
};
export const darker = ([r, g, b]: Dye, k: number): Dye => [r * k, g * k, b * k];
/** How far `v` has come from `a` to `b`, from nought to one, setting off and drawing up gently. */
export const rise = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// ---- where a thing is, and which way it faces ----

export function shifted(mesh: Mesh, x: number, y: number, z = 0): Mesh {
  const { positions: p } = mesh;
  for (let i = 0; i < p.length; i += 3) {
    p[i] += x;
    p[i + 1] += y;
    p[i + 2] += z;
  }
  return mesh;
}
/** Turned about one of the three through nought, the way a screw goes in along it. */
export function tipped(mesh: Mesh, axis: 0 | 1 | 2, angle: number): Mesh {
  const c = Math.cos(angle),
    s = Math.sin(angle),
    [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
  for (const a of [mesh.positions, mesh.normals])
    for (let i = 0; i < a.length; i += 3)
      [a[i + u], a[i + v]] = [a[i + u] * c - a[i + v] * s, a[i + u] * s + a[i + v] * c];
  return mesh;
}
/** Stretched each way, and what it faces with it. */
export function sized(mesh: Mesh, sx: number, sy = sx, sz = sx): Mesh {
  const { positions: p, normals: n } = mesh;
  for (let i = 0; i < p.length; i += 3) {
    p[i] *= sx;
    p[i + 1] *= sy;
    p[i + 2] *= sz;
    const [x, y, z] = [n[i] / sx, n[i + 1] / sy, n[i + 2] / sz],
      long = Math.hypot(x, y, z) || 1;
    n[i] = x / long;
    n[i + 1] = y / long;
    n[i + 2] = z / long;
  }
  return mesh;
}

/** Leant to the front, by so much down for each unit forward, and what it faces with it: what is level is looked down on so. */
export function raked(mesh: Mesh, slope: number): Mesh {
  const { positions: p, normals: n } = mesh;
  for (let i = 0; i < p.length; i += 3) {
    p[i + 1] -= slope * p[i + 2];
    const z = n[i + 2] + slope * n[i + 1],
      long = Math.hypot(n[i], n[i + 1], z) || 1;
    n[i] /= long;
    n[i + 1] /= long;
    n[i + 2] = z / long;
  }
  return mesh;
}

// ---- the shapes ----

/** A ball about nought, or an egg where it is not as large each way. */
export function ball(rx: number, ry = rx, rz = rx, around = 20): Mesh {
  const steps = Math.max(4, Math.round(around / 2));
  const profile = Array.from({ length: steps + 1 }, (_, i): Vec2 => {
    const a = -Math.PI / 2 + (i / steps) * Math.PI;
    return [i % steps ? Math.cos(a) : 0, Math.sin(a)];
  });
  return sized(finished(turned(profile, around)), rx, ry, rz);
}

/**
 * Something round hewn out of stone: every face of it flat, and its corners knocked in and out by where they are, from
 * `least` of how far out they were to `by` more. Another `seed` is another stone.
 */
export function hewn({ positions: p, indices }: Mesh, seed: number, least = 0.8, by = 0.34): Mesh {
  const positions = new Float32Array(indices.length * 3),
    normals = new Float32Array(indices.length * 3);
  const knock = (i: number) => {
    const [a, b, c] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]].map((v) => Math.round(v * 50) / 50),
      n = Math.sin(a * 12.9 + b * 78.2 + c * 37.7 + seed) * 43758.5;
    return least + by * (n - Math.floor(n));
  };
  for (let t = 0; t < indices.length; t += 3) {
    const q = [0, 1, 2].map((k): Vec3 => {
        const i = indices[t + k],
          m = knock(i);
        return [p[i * 3] * m, p[i * 3 + 1] * m, p[i * 3 + 2] * m];
      }),
      [u, v] = [1, 2].map((k) => q[k].map((w, j) => w - q[0][j])),
      n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
      long = Math.hypot(...n) || 1,
      out = n[0] * q[0][0] + n[1] * q[0][1] + n[2] * q[0][2] < 0 ? -1 : 1;
    q.forEach((at, k) => {
      positions.set(at, (t + k) * 3);
      normals.set(
        n.map((w) => (w / long) * out),
        (t + k) * 3,
      );
    });
  }
  return finished({
    positions,
    normals,
    uvs: new Float32Array(indices.length * 2),
    indices: Uint32Array.from(indices, (_, i) => i),
  });
}
/** Turned on a lathe from [how far out, how far along], and stood along `axis` from nought: a barrel, a post, a bottle, a wheel's rim. */
export function lathed(profile: Vec2[], axis: 0 | 1 | 2 = 2, around = 24): Mesh {
  const mesh = finished(turned(profile, around));
  // along z as it is made; about x by a quarter back stands it up along y, and about y by a quarter lays it along x
  return axis === 2 ? mesh : axis === 1 ? tipped(mesh, 0, -Math.PI / 2) : tipped(mesh, 1, Math.PI / 2);
}

/** Bent through every one of these places, as thick at each as it is told, with round ends: an arm, a neck, a branch, a rope. */
export function limb(path: readonly Vec3[], thick: number | readonly number[], around = 10): Mesh {
  const r = typeof thick === 'number' ? path.map(() => thick) : thick,
    n = path.length - 1,
    // from place to place in a curve, so that a knee is not a corner
    fine = n > 1 ? 5 : 1,
    line: Vec3[] = [],
    wide: number[] = [];
  const at = (i: number) => path[Math.min(n, Math.max(0, i))];
  for (let i = 0; i <= n * fine; i++) {
    const s = Math.min(n - 1, Math.floor(i / fine)),
      t = i / fine - s,
      [a, b, c, d] = [at(s - 1), at(s), at(s + 1), at(s + 2)];
    line.push(
      [0, 1, 2].map(
        (k) =>
          0.5 *
          (2 * b[k] +
            (c[k] - a[k]) * t +
            (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
            (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t),
      ) as Vec3,
    );
    wide.push(r[s] + (r[Math.min(n, s + 1)] - r[s]) * t);
  }
  // its ends are drawn in to a round, by a few places more along the way each goes
  const cap = (from: Vec3, to: Vec3, w: number): { at: Vec3; w: number }[] => {
    const long = Math.hypot(...to.map((v, k) => v - from[k])) || 1;
    return [0.5, 0.86, 0.995].map((t) => ({
      at: to.map((v, k) => v + ((v - from[k]) / long) * w * t) as Vec3,
      w: w * Math.sqrt(1 - t * t),
    }));
  };
  const last = line.length - 1,
    head = cap(line[1], line[0], wide[0]).reverse(),
    tail = cap(line[last - 1], line[last], wide[last]),
    all = [...head, ...line.map((p, i) => ({ at: p, w: wide[i] })), ...tail];
  // the renderer asks how thick by how far along it is, and not by which place it is
  const far = [0];
  for (let i = 1; i < all.length; i++)
    far.push(far[i - 1] + Math.hypot(...all[i].at.map((v, k) => v - all[i - 1].at[k])));
  const total = far.at(-1)! || 1;
  const taper = (t: number) => {
    const d = t * total;
    let i = 1;
    while (i < far.length - 1 && far[i] < d) i++;
    const u = Math.min(1, Math.max(0, (d - far[i - 1]) / (far[i] - far[i - 1] || 1)));
    return Math.max(0.02, all[i - 1].w + (all[i].w - all[i - 1].w) * u);
  };
  return finished(
    sweep(
      all.map((p) => p.at),
      { profile: circle(1, around), caps: true, taper },
    ),
  );
}

/** How much of a carved thing's edge is taken off round, and how far its face swells over that. */
export interface Carving {
  readonly edge?: number;
  readonly swell?: number;
  /** How many steps its edge is round in. */
  readonly steps?: number;
}

/**
 * Something sawn to an outline and then carved: its edge rounded over and its face swelling to the middle, so that it is
 * lit as a thing with a form and not as a sheet of paper. It stands on `z`, `tall` to where the swell begins, and has
 * nothing under it. Its outline has to be seen the whole way round from its middle. One with a `swell` of nought and a
 * small `edge` is a plank or a plate.
 */
export function carved(outline: readonly Vec2[], z: number, tall: number, how: Carving = {}): Mesh {
  const o = wound([...outline]),
    n = o.length,
    mean = (k: 0 | 1) => o.reduce((sum, p) => sum + p[k], 0) / n,
    [mx, my] = [mean(0), mean(1)],
    least = Math.min(...o.map(([x, y]) => Math.hypot(x - mx, y - my))),
    edge = Math.min(how.edge ?? 0.6, tall, least * 0.7),
    swell = how.swell ?? edge * 0.8,
    steps = how.steps ?? 3,
    top = z + tall;
  // which way each corner faces: between the two sides that meet there
  const out = o.map((p, i): Vec2 => {
    const [ax, ay] = o[(i + n - 1) % n],
      [bx, by] = o[(i + 1) % n],
      side = (x: number, y: number): Vec2 => {
        const long = Math.hypot(x, y) || 1;
        return [y / long, -x / long];
      },
      [ux, uy] = side(p[0] - ax, p[1] - ay),
      [vx, vy] = side(bx - p[0], by - p[1]),
      long = Math.hypot(ux + vx, uy + vy) || 1;
    return [(ux + vx) / long, (uy + vy) / long];
  });
  const positions: number[] = [],
    normals: number[] = [],
    indices: number[] = [];
  const ring = (at: (i: number) => { p: Vec3; n: Vec3 }) => {
    for (let i = 0; i < n; i++) {
      const { p, n: m } = at(i),
        long = Math.hypot(...m) || 1;
      positions.push(...p);
      normals.push(m[0] / long, m[1] / long, m[2] / long);
    }
  };
  // up the side, over the edge, and in over the face by shares of the way to the middle
  ring((i) => ({ p: [o[i][0], o[i][1], z], n: [out[i][0], out[i][1], 0] }));
  for (let s = 0; s <= steps; s++) {
    const a = (s / steps) * (Math.PI / 2),
      [c, h] = [Math.cos(a), Math.sin(a)];
    ring((i) => ({
      p: [o[i][0] - out[i][0] * edge * (1 - c), o[i][1] - out[i][1] * edge * (1 - c), top - edge + edge * h],
      n: [
        out[i][0] * (c + (s === steps ? (2 * swell) / least : 0)),
        out[i][1] * (c + (s === steps ? (2 * swell) / least : 0)),
        h,
      ],
    }));
  }
  const inner = o.map(([x, y], i): Vec2 => [x - out[i][0] * edge, y - out[i][1] * edge]);
  for (const s of swell ? [0.72, 0.4] : [])
    ring((i) => {
      const dx = inner[i][0] - mx,
        dy = inner[i][1] - my,
        r2 = dx * dx + dy * dy || 1;
      return {
        p: [mx + dx * s, my + dy * s, top + swell * (1 - s * s)],
        n: [(2 * swell * s * dx) / r2, (2 * swell * s * dy) / r2, 1],
      };
    });
  const rings = positions.length / 3 / n;
  for (let k = 0; k + 1 < rings; k++)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        [a, b, c, d] = [k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i];
      indices.push(a, b, c, a, c, d);
    }
  const middle = positions.length / 3;
  positions.push(mx, my, top + swell);
  normals.push(0, 0, 1);
  for (let i = 0; i < n; i++) indices.push(middle, middle - n + i, middle - n + ((i + 1) % n));
  return finished(
    {
      positions: Float32Array.from(positions),
      normals: Float32Array.from(normals),
      uvs: new Float32Array((positions.length / 3) * 2),
      indices: Uint32Array.from(indices),
    },
    1,
    1,
  );
}

/** A block with every edge that is seen taken off round. */
export function blocked(w: number, h: number, z: number, tall: number, edge = 0.35, corner = edge): Mesh {
  const c = Math.min(corner, w / 2 - 0.01, h / 2 - 0.01),
    turn = 4,
    outline = [
      [w / 2 - c, h / 2 - c],
      [c - w / 2, h / 2 - c],
      [c - w / 2, c - h / 2],
      [w / 2 - c, c - h / 2],
    ].flatMap(([x, y], q) =>
      Array.from({ length: turn }, (_, i): Vec2 => {
        const a = ((q + i / (turn - 1)) * Math.PI) / 2;
        return [x + c * Math.cos(a), y + c * Math.sin(a)];
      }),
    );
  return carved(outline, z, tall, { edge: Math.min(edge, w / 3, h / 3), swell: 0, steps: 2 });
}

/** A line of the sort that goes round, through these: for an outline drawn by a few of its places. */
export const oval = (w: number, h: number, n = 24): Vec2[] =>
  Array.from({ length: n }, (_, i): Vec2 => [(w / 2) * Math.cos((i / n) * TAU), (h / 2) * Math.sin((i / n) * TAU)]);

/**
 * A wall standing on its line and going round it, from [how far out it is, how high] to the last of those: the side of a
 * well, a hoop, the skirt of a tent. It is smooth along its height and round its line, and has no thickness.
 */
export function walled(
  line: readonly Vec2[],
  steps: readonly (readonly [number, number, number?])[],
  closed = true,
): Mesh {
  const n = line.length,
    m = steps.length,
    positions: number[] = [],
    normals: number[] = [],
    indices: number[] = [];
  const out = line.map((_, i): Vec2 => {
    const [ax, ay] = line[closed ? (i + n - 1) % n : Math.max(0, i - 1)],
      [bx, by] = line[closed ? (i + 1) % n : Math.min(n - 1, i + 1)],
      long = Math.hypot(bx - ax, by - ay) || 1;
    return [(by - ay) / long, -(bx - ax) / long];
  });
  for (let k = 0; k < m; k++) {
    const [a, h, up = 0] = steps[k],
      [b, g] = steps[Math.max(0, k - 1)],
      [c, j] = steps[Math.min(m - 1, k + 1)],
      // what is seen of it is its inside
      long = Math.hypot(c - b, j - g) || 1,
      [side, face] = [(j - g) / long, -(c - b) / long],
      way = side > 0 ? -1 : 1;
    line.forEach(([x, y], i) => {
      positions.push(x + out[i][0] * a, y + out[i][1] * a + up, h);
      normals.push(out[i][0] * side * way, out[i][1] * side * way, face * way);
    });
  }
  for (let k = 0; k + 1 < m; k++)
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const j = (i + 1) % n;
      indices.push(k * n + i, k * n + j, (k + 1) * n + j, k * n + i, (k + 1) * n + j, (k + 1) * n + i);
    }
  return finished(
    {
      positions: Float32Array.from(positions),
      normals: Float32Array.from(normals),
      uvs: new Float32Array(n * m * 2),
      indices: Uint32Array.from(indices),
    },
    1,
    1,
  );
}

/** How far to each side of a place on a sheet it is felt, for which way it faces there. */
const HAIR = 1e-3;
/**
 * A sheet of anything, bent as it is told: where it is, so far across it and so far up, each from nought to one. It faces
 * the way that a flat one does with across to the right and up at the top. One that goes all the way round, across, has no seam.
 * It may be painted by the same measure.
 */
export function sheet(
  across: number,
  up: number,
  at: (u: number, v: number) => Vec3,
  dye?: (u: number, v: number) => Dye,
  gloss: Gloss = {},
): Mesh {
  const n = (across + 1) * (up + 1),
    positions = new Float32Array(n * 3),
    normals = new Float32Array(n * 3),
    indices: number[] = [],
    dyes: Dye[] = [];
  for (let j = 0; j <= up; j++)
    for (let i = 0; i <= across; i++) {
      const k = j * (across + 1) + i,
        [u, v] = [i / across, j / up],
        [ax, ay, az] = at(u - HAIR, v),
        [bx, by, bz] = at(u + HAIR, v),
        [cx, cy, cz] = at(u, Math.max(0, v - HAIR)),
        [dx, dy, dz] = at(u, Math.min(1, v + HAIR)),
        x = (by - ay) * (dz - cz) - (bz - az) * (dy - cy),
        y = (bz - az) * (dx - cx) - (bx - ax) * (dz - cz),
        z = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx),
        long = Math.hypot(x, y, z) || 1;
      positions.set(at(u, v), k * 3);
      normals.set([x / long, y / long, z / long], k * 3);
      if (dye) dyes.push(dye(u, v));
      if (i === across || j === up) continue;
      const over = k + across + 1;
      indices.push(k, k + 1, over + 1, k, over + 1, over);
    }
  const mesh: Mesh = { positions, normals, uvs: new Float32Array(n * 2), indices: Uint32Array.from(indices) };
  if (!dye) return finished(mesh, 1, 1);
  const s = dyed(mesh, GROUND, gloss).surface!;
  dyes.forEach((d, v) => {
    for (let i = 0; i < 3; i++) s[v * SURFACE_VERTEX + i] = d[i] / GROUND[i];
  });
  return mesh;
}
