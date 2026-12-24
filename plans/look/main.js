// The picture of the level: what it is made of and how it is lit. Everything that moves is told where to be by level.js.
import { createContext } from 'artshape-render/gpu/context';
import { GameRenderer } from 'artshape-render/game/renderer';
import { LightPool } from 'artshape-render/game/lights';
import { reliefOf } from 'artshape-render/game/surface';
import { bakeEnvironment } from 'artshape-render/render/env';
import { extrude } from 'artshape-render/mesh/extrude';
import { revolve } from 'artshape-render/mesh/revolve';
import { sweep } from 'artshape-render/mesh/sweep';
import { mergeMeshes } from 'artshape-render/mesh/types';
import { circle } from 'artshape-render/geom/profile';
import { circleOutline } from 'artshape-render/geom/outline';
import { wheels, toothOutline, angleAt, HOLES, UNIT, TARGET } from './level.js';

const K = Object.assign({ ambient: 0.62, sun: 0, spot: 14, tray: 3.4, exposure: 1.04, env: 'dusk', tilt: 17, vignette: 0.55, bench: [0.006, 0.005, 0.0045], from: [-70, 95, 150], cone: [6, 28], spotSoft: 0.026 }, JSON.parse(new URLSearchParams(location.search).get('k') ?? '{}'));
const TAU = Math.PI * 2;
const BRASS = [0.86, 0.52, 0.17], STEEL = [0.66, 0.7, 0.76], DARK = [0.055, 0.06, 0.07], GOLD = [0.95, 0.66, 0.28];
const TIER = [5.2, 11.6], THICK = 3.4;

// ---- meshes ----

const flat = (r, z) => ({ positions: 0, r, z });
const lift = (mesh, x = 0, y = 0, z = 0, turn = 0) => {
  const c = Math.cos(turn), s = Math.sin(turn), p = mesh.positions, n = mesh.normals;
  for (let i = 0; i < p.length; i += 3) {
    [p[i], p[i + 1]] = [p[i] * c - p[i + 1] * s + x, p[i] * s + p[i + 1] * c + y]; p[i + 2] += z;
    [n[i], n[i + 1]] = [n[i] * c - n[i + 1] * s, n[i] * s + n[i + 1] * c];
  }
  return mesh;
};
/** Says how rough each vertex is against its group: faces keep the finish, what is not a face is polished. */
const finish = (mesh, face = 1, edge = 0.45, tint = 1) => {
  const n = mesh.positions.length / 3, s = new Float32Array(n * 8);
  for (let v = 0; v < n; v++) s.set([tint, tint, tint, 1, 0, 0, mesh.cap && mesh.cap[v] ? face : edge, 0], v * 8);
  mesh.surface = s; delete mesh.enamel;
  return mesh;
};
const turned = (points, segments = 72) => revolve({ points, sharp: points.map(() => false) }, { segments });
const ringTube = (r, t, z, seg = 96) => sweep(Array.from({ length: seg }, (_, i) => [r * Math.cos((i / seg) * TAU), r * Math.sin((i / seg) * TAU), z]), { profile: circle(t, 10), closed: true });
const roundRect = (w, h, r, seg = 10) => {
  const out = [];
  for (const [cx, cy, a0] of [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 1], [-w / 2 + r, -h / 2 + r, 2], [w / 2 - r, -h / 2 + r, 3]])
    for (let i = 0; i <= seg; i++) { const a = ((a0 + i / seg) * Math.PI) / 2; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return out;
};
const hole = (x, y, r, seg = 40) => circleOutline(r, seg).map(([a, b]) => [a + x, b + y]).reverse();

/** Crack the Safe 2's swept spoke: it widens at the hub, flares into the rim and leans as it goes out. */
const spokeAt = (t, u, r0, r1) => [r0 + (r1 - r0) * u, t + 0.42 * u + 0.17 * Math.sin(Math.PI * u)];
function openings(size) {
  if (size === 1) return { holes: [hole(5.15, 0, 1.25, 24)], ridges: [] };
  const R = size * UNIT, r0 = Math.max(5.2, R * 0.27), r1 = R - 5.6, holes = [], ridges = [];
  const half = (u, r) => (1.55 + 0.75 * (1 - u) + 2 * (2 * u - 1) ** 6) / r;
  for (let i = 0; i < size; i++) {
    const t = (i / size) * TAU, next = t + TAU / size, loop = [];
    for (let j = 0; j <= 18; j++) { const u = j / 18, [r, a] = spokeAt(t, u, r0, r1); loop.push([r, a + half(u, r)]); }
    const [, aEnd] = spokeAt(t, 1, r0, r1), [, bEnd] = spokeAt(next, 1, r0, r1), g = half(1, r1), arc = Math.ceil(((bEnd - aEnd) * r1) / 1.4);
    for (let j = 1; j < arc; j++) loop.push([r1, aEnd + g + ((bEnd - aEnd - 2 * g) * j) / arc]);
    for (let j = 18; j >= 0; j--) { const u = j / 18, [r, a] = spokeAt(next, u, r0, r1); loop.push([r, a - half(u, r)]); }
    const h = half(0, r0), back = Math.ceil(((TAU / size) * r0) / 1.2);
    for (let j = back - 1; j > 0; j--) loop.push([r0, t + h + ((TAU / size - 2 * h) * j) / back]);
    holes.push(loop.map(([r, a]) => [r * Math.cos(a), r * Math.sin(a)]).reverse());
    ridges.push(Array.from({ length: 22 }, (_, j) => { const [r, a] = spokeAt(t, 0.02 + (j / 21) * 0.97, r0, r1); return [r * Math.cos(a), r * Math.sin(a), THICK / 2]; }));
  }
  return { holes, ridges };
}
function wheelMesh(size, capped) {
  const R = size * UNIT, { holes, ridges } = openings(size), T = THICK / 2;
  const parts = [finish(extrude({ outline: toothOutline(size), holes, thickness: THICK, bevel: 0.32 }))];
  if (size > 1) {
    parts.push(finish(ringTube(R - 2.7, 0.36, T, 60 * size)), finish(ringTube(R - 4.7, 0.36, T, 60 * size)));
    for (const path of ridges) parts.push(finish(sweep(path, { profile: circle(0.42, 10), caps: true, taper: (t) => 1.25 - 0.45 * t })));
  }
  const h = size > 1 ? 4.4 : 3.2;
  parts.push(finish(turned([[h, T - 0.2], [h, T + 0.45], [h - 0.35, T + 0.8], [h - 1.1, T + 0.8], [h - 1.35, T + 0.5], [1.5, T + 0.5]]), 1, 0.7));
  return mergeMeshes(parts);
}

// ---- finishes ----

/** Turning marks: one tile is a whole wheel, its middle at the tile's corner, which is where a wheel's own middle is. */
const SPUN = 90, FAN = 27;
const wrap = (k, side) => (k < side / 2 ? k : k - side) + 0.5;
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function reliefs() {
  const side = 1024, N = side * side, spun = new Float32Array(N), brushed = new Float32Array(N), fan = new Float32Array(N), cast = new Float32Array(N);
  const groove = Float32Array.from({ length: 1600 }, () => rnd());
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const X = wrap(x, side), Y = wrap(y, side), r = Math.hypot(X, Y), k = r * 0.8, i = Math.floor(k), f = k - i, o = y * side + x;
    spun[o] = groove[i] * (1 - f) + groove[i + 1] * f;
    // engine turning: rays that sway as they go out, the ground under a fired enamel
    const a = Math.atan2(Y, X), R = r / (side / 2);
    fan[o] = 0.5 + 0.5 * Math.cos(48 * (a + 0.09 * Math.sin(R * 24)));
  }
  // brushed: long streaks across, each row its own, broken along its length
  for (let y = 0; y < side; y++) { let v = rnd(); for (let x = 0; x < side * 2; x++) { if (rnd() < 0.012) v = rnd(); const o = y * side + (x % side); brushed[o] = brushed[o] * 0.9 + v * 0.1; } }
  for (let oct = 0; oct < 5; oct++) {
    const g = 32 << oct, cell = side / g, grid = Float32Array.from({ length: g * g }, () => rnd()), w = 0.5 / (oct + 1);
    for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
      const gx = x / cell, gy = y / cell, i = Math.floor(gx), j = Math.floor(gy), s = (t) => t * t * (3 - 2 * t), fx = s(gx - i), fy = s(gy - j), at = (p, q) => grid[(q % g) * g + (p % g)];
      cast[y * side + x] += w * ((at(i, j) * (1 - fx) + at(i + 1, j) * fx) * (1 - fy) + (at(i, j + 1) * (1 - fx) + at(i + 1, j + 1) * fx) * fy);
    }
  }
  return [reliefOf(side, spun, 0.0016), reliefOf(side, brushed, 0.0022), reliefOf(side, fan, 0.012), reliefOf(side, cast, 0.004)];
}
const brass = { metal: 1, relief: 1, scale: 1 / SPUN, slope: 0.42, cavity: 0.35, space: 'local' };
const steel = { metal: 1, relief: 1, scale: 1 / SPUN, slope: 0.28, cavity: 0.25, space: 'local' };
const smooth = { metal: 1 };
const enamel = (over) => ({ metal: 0.85, coat: 1, coatRoughness: 0.05, relief: 3, scale: 1 / FAN, slope: 1, cavity: 0.35, space: 'local', ...over });

// ---- the scene ----

const at = (x, y, z, turn = 0, s = 1) => { const c = Math.cos(turn) * s, n = Math.sin(turn) * s; return [c, n, 0, 0, -n, c, 0, 0, 0, 0, s, 0, x, y, z, 1]; };
const group = (mesh, places, albedo, roughness, surface) => ({ mesh, matrices: new Float32Array(places.flat()), albedo, roughness, surface });

const PLATE = { x: 15, y: 24, w: 92, h: 116, z: -3 }, TRAY = { x: 15, y: -62, w: 92, h: 40, z: -3 };
PLATE.x = TRAY.x = 24.5;

function scene() {
  const still = [], moving = [];
  // the bench
  const bench = extrude({ outline: [[-400, -400], [400, -400], [400, 400], [-400, 400]], thickness: 2 });
  still.push(group(finish(bench, 1, 1), [at(0, 0, -11)], K.bench, 0.9, { relief: 4, scale: 1 / 60, slope: 0.8, cavity: 0.5 }));

  // the plate, its holes and its border
  const holes = Object.values(HOLES).map(([x, y]) => hole(x - PLATE.x, y - PLATE.y, 2.5));
  const plate = finish(extrude({ outline: roundRect(PLATE.w, PLATE.h, 9, 14), holes, thickness: 6, bevel: 1.1 }), 1, 0.6);
  still.push(group(plate, [at(PLATE.x, PLATE.y, PLATE.z)], DARK, 0.42, { metal: 1, relief: 2, scale: 1 / 70, slope: 0.5, cavity: 0.4 }));
  const inlay = (w, h, r, t) => sweep(roundRect(w, h, r, 14).map(([x, y]) => [x, y, 0]), { profile: circle(t, 8), closed: true });
  const lines = mergeMeshes([finish(inlay(PLATE.w - 7, PLATE.h - 7, 6, 0.34)), finish(inlay(PLATE.w - 9.4, PLATE.h - 9.4, 5, 0.17))]);
  still.push(group(lines, [at(PLATE.x, PLATE.y, 0)], GOLD, 0.25, smooth));

  // the tray: a shallow well in a plate of its own
  const well = roundRect(TRAY.w - 9, TRAY.h - 9, 5, 12);
  const rim = finish(extrude({ outline: roundRect(TRAY.w, TRAY.h, 9, 14), holes: [[...well].reverse()], thickness: 6, bevel: 1.1 }), 1, 0.6);
  still.push(group(rim, [at(TRAY.x, TRAY.y, TRAY.z)], DARK, 0.42, { metal: 1, relief: 2, scale: 1 / 70, slope: 0.5, cavity: 0.4 }));
  const felt = finish(extrude({ outline: roundRect(TRAY.w - 8, TRAY.h - 8, 5, 12), thickness: 1 }), 1, 1);
  still.push(group(felt, [at(TRAY.x, TRAY.y, -5)], [0.004, 0.018, 0.016], 0.95, { relief: 4, scale: 1 / 46, slope: 0.35, cavity: 0.25 }));
  still.push(group(finish(inlay(TRAY.w - 7, TRAY.h - 7, 6, 0.3)), [at(TRAY.x, TRAY.y, 0)], GOLD, 0.25, smooth));

  // screws at the plate's corners, each stopped at its own angle
    const screw = finish(extrude({ outline: circleOutline(2.4, 48), thickness: 1.6, bevel: 0.4 }), 1, 0.5);
  const corners = [-1, 1].flatMap((i) => [-1, 1].map((j) => [PLATE.x + i * (PLATE.w / 2 - 9), PLATE.y + j * (PLATE.h / 2 - 9)]));
  still.push(group(screw, corners.map(([x, y], k) => at(x, y, 0.8, 0.5 + k * 1.1)), BRASS, 0.3, brass));

  const slot = finish(extrude({ outline: [[-2, -0.3], [2, -0.3], [2, 0.3], [-2, 0.3]], thickness: 0.3 }), 1, 1);
  still.push(group(slot, corners.map(([x, y], k) => at(x, y, 1.5, 0.5 + k * 1.1)), [0.012, 0.009, 0.006], 0.8, {}));

  // a scroll let into the plate at each corner, thin enough to be passed over
  const curl = (n = 60) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, a = 0.2 + u * 7.4, q = 3.6 * Math.pow(1 - u * 0.86, 1.15); return [q * Math.cos(a), q * Math.sin(a), 0]; });
  const scroll = () => { const c = curl(), [x0, y0] = c[0]; const tail = Array.from({ length: 24 }, (_, i) => { const u = 1 - i / 24; return [x0 + 0.9 * Math.sin(u * 2.2), y0 - u * 9.5, 0]; }); return sweep([...tail, ...c], { profile: circle(0.24, 8), caps: true, taper: (t) => 0.45 + 0.75 * Math.sin(Math.PI * Math.min(1, t * 1.05)) }); };
  const flip = (m) => { for (let i = 0; i < m.positions.length; i += 3) { m.positions[i] *= -1; m.normals[i] *= -1; } for (let i = 0; i < m.indices.length; i += 3) [m.indices[i], m.indices[i + 1]] = [m.indices[i + 1], m.indices[i]]; return m; };
  // each corner has two, one along each side, mirrored in the corner's own diagonal
  const pair = mergeMeshes([finish(lift(scroll(), 0, -8.6, 0)), finish(lift(flip(scroll()), 0, 0, 0)) ].map((m, k) => k ? lift(m, -8.6, 0, 0, -Math.PI / 2) : m));
  const inX = PLATE.w / 2 - 9, inY = PLATE.h / 2 - 9;
  still.push(group(pair, [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].map(([i, j, q]) => at(PLATE.x + i * inX, PLATE.y + j * inY, 0, (q * Math.PI) / 2)), GOLD, 0.3, smooth));

  // a bush in every hole, and an arbor in each that is used
  const bush = finish(turned([[2.2, -5], [2.2, 0.7], [2.45, 1], [3.3, 1], [3.9, 0.7], [4.1, 0], [4.1, -0.4]]), 1, 1);
  still.push(group(bush, Object.values(HOLES).map(([x, y]) => at(x, y, 0)), GOLD, 0.24, smooth));
  still.push(group(finish(turned([[2.4, -5.4], [0, -5.4]].reverse(), 32), 1, 1), [at(...HOLES.spare, 0)], [0.004, 0.004, 0.004], 1, {}));

  // the wheels
  const top = Math.max(...TIER) + THICK / 2;
  for (const w of wheels) moving.push({ w, z: TIER[w.tier], g: group(wheelMesh(w.size), [at(w.x, w.y, TIER[w.tier])], w.tier ? STEEL : BRASS, w.tier ? 0.27 : 0.3, w.tier ? steel : brass) });
  const arbor = (z, r = 1.7) => finish(turned([[r, -5], [r, z - 0.5], [r - 0.15, z - 0.15], [r - 0.5, z], [0, z]], 40));
  const [two] = wheels.filter((w) => w.id === 'two'), dial = wheels.find((w) => w.at === 'dial'), spring = wheels[0];
  moving.push({ w: two, z: 0, g: group(arbor(top + 1.6), [at(two.x, two.y, 0)], STEEL, 0.16, smooth) });

  // the spring: a ruby in a gold setting on the wheel that drives everything
  const zs = TIER[0] + THICK / 2;
  moving.push({ w: spring, z: 0, g: group(arbor(zs + 0.6), [at(spring.x, spring.y, 0)], STEEL, 0.16, smooth) });
  moving.push({ w: spring, z: zs, g: group(finish(turned([[3.4, 0.3], [3.5, 1.4], [3.2, 1.8], [2.75, 1.7], [2.6, 1.2]]), 1, 1), [at(spring.x, spring.y, zs)], GOLD, 0.16, smooth) });
  const cab = turned(Array.from({ length: 14 }, (_, i) => { const a = (i / 13) * (Math.PI / 2); return [2.75 * Math.cos(a), 1.1 + 1.9 * Math.sin(a)]; }), 56);
  moving.push({ w: spring, z: zs, g: group(finish(cab, 1, 1), [at(spring.x, spring.y, zs)], [0.62, 0.008, 0.03], 0.25, { metal: 0.55, coat: 1, coatRoughness: 0.03 }) });

  // the dial: enamel over engine turning, held above its wheel, with the hand on the wheel's own arbor
  const zd = TIER[1] + THICK / 2 + 1.3, Rd = 12.2;
  const face = finish(extrude({ outline: circleOutline(Rd, 128), holes: [hole(0, 0, 1.6)], thickness: 1, bevel: 0.2 }), 1, 1);
  still.push(group(face, [at(dial.x, dial.y, zd)], [0.012, 0.13, 0.2], 0.3, enamel()));
  const bezel = finish(turned([[Rd - 0.3, 0.4], [Rd - 0.1, 0.95], [Rd + 0.5, 1.25], [Rd + 1.1, 0.95], [Rd + 1.3, 0.2], [Rd + 1.2, -0.7], [Rd - 0.4, -0.7]], 128), 1, 1);
  still.push(group(bezel, [at(dial.x, dial.y, zd)], GOLD, 0.18, smooth));
  const tick = finish(extrude({ outline: roundRect(1.5, 0.42, 0.2, 4), thickness: 0.4, bevel: 0.1 }), 1, 1);
  still.push(group(tick, Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TAU; return at(dial.x + (Rd - 2.1) * Math.cos(a), dial.y + (Rd - 2.1) * Math.sin(a), zd + 0.55, a, i % 3 ? 0.75 : 1.15); }), GOLD, 0.25, smooth));
  const blade = [[-3.4, -0.35], [-1.4, -0.5], [0, -0.95], [1.4, -0.5], [4.4, -0.42], [5.4, -1.2], [8.1, 0], [5.4, 1.2], [4.4, 0.42], [1.4, 0.5], [0, 0.95], [-1.4, 0.5], [-3.4, 0.35]];
  moving.push({ w: dial, z: zd + 1.9, hand: true, g: group(mergeMeshes([finish(extrude({ outline: blade, thickness: 0.6, bevel: 0.16 }), 0.8, 0.6), finish(turned([[1.7, -0.3], [1.7, 0.5], [1.3, 0.85], [0, 1]], 40))]), [at(dial.x, dial.y, zd)], [0.8, 0.74, 0.62], 0.35, { coat: 0.8, coatRoughness: 0.12 }) });
  // the motion asked for: an open arrow that goes round at the speed the hand should
  const arcs = (r0, r1, w, n = 14) => [...Array.from({ length: n + 1 }, (_, i) => [r1, -w + (2 * w * i) / n]), ...Array.from({ length: n + 1 }, (_, i) => [r0, w - (2 * w * i) / n])].map(([q, a]) => [q * Math.cos(a), q * Math.sin(a)]);
  const ghost = arcs(8.5, 11.6, 0.3), inner = arcs(9.1, 11, 0.235).reverse();
  moving.push({ target: dial, z: zd + 1.1, g: group(finish(extrude({ outline: ghost, holes: [inner], thickness: 0.45, bevel: 0.1 }), 1, 1), [at(dial.x, dial.y, zd)], [1, 0.62, 0.2], 0.3, { metal: 0.6, glow: 0 }) });

  // what is left in the tray, small enough to lie side by side
  const small = 0.345;
  still.push(group(wheelMesh(4), [at(TRAY.x - 22, TRAY.y, -3.6, 0.35, small)], BRASS, 0.3, { ...brass, slope: 0.4 }));
  still.push(group(wheelMesh(2), [at(TRAY.x + 4, TRAY.y, -3.6, 0.9, small)], BRASS, 0.3, { ...brass, slope: 0.4 }));
  return { still, moving };
}

// ---- the page ----


const canvas = document.querySelector('canvas');
const ctx = await createContext(canvas);
const r = new GameRenderer(ctx, 8, 4, 16, 1);
r.look = { ...r.look, sunDir: [-0.52, 0.42, 0.74], sunColour: [K.sun, K.sun * 0.93, K.sun * 0.82], exposure: K.exposure, ambient: K.ambient, occlusion: 1.6, occlusionRadius: 6, occlusionDirect: 0.35, shadowSoftness: 2.2, antialias: 'msaa', background: [0.004, 0.004, 0.005], falloffHalf: 200, spotSoftness: K.spotSoft };
r.post = { bloom: 0.16, threshold: 1.25, knee: 0.5, vignette: K.vignette, grain: 0.012, tone: 'filmic', dither: 1 };
r.setRelief(reliefs());
const env = bakeEnvironment(ctx, K.env, { size: 256, mips: 7 });
r.setEnvironment(env.specular, env.brdf, env.mips);
const { still, moving } = scene();
r.setStatic(still);
r.setDynamic(moving.map((m) => m.g));
r.setSunShadow({ min: [-24, -86, -10], max: [72, 84, 18] });
const pool = new LightPool(8);
const aim = [PLATE.x - K.from[0], 8 - K.from[1], -K.from[2]], far = Math.hypot(...aim);
pool.set(0, { position: K.from, radius: 700, colour: [1, 0.8, 0.56], intensity: K.spot, direction: aim.map((v) => v / far), cone: K.cone });
pool.set(1, { position: [-30, -30, 90], radius: 400, colour: [1, 0.82, 0.6], intensity: K.tray, direction: [0.42, -0.3, -0.86], cone: [8, 30] });
r.setLights(pool, K.spot ? [0] : []);

function size() {
  const d = Math.min(devicePixelRatio || 1, 3), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; r.resize(w, h); }
  const c = r.camera, tilt = (K.tilt * Math.PI) / 180;
  c.fov = 22; c.aspect = w / h; c.near = 40; c.far = 1500;
  // stood back until the plate fits, whichever way round the screen is
  const t = Math.tan((c.fov * Math.PI) / 360), dist = Math.max(100 / (2 * t * c.aspect), 186 / (2 * t));
  c.target = [PLATE.x, -1.5, 0];
  c.position = [PLATE.x, c.target[1] - dist * Math.sin(tilt), dist * Math.cos(tilt)];
  c.update();
}
function draw(turned, dt) {
  size();
  moving.forEach((m, i) => {
    const w = m.w ?? m.target, a = m.target ? TARGET * turned + 0.9 : m.hand ? w.speed * turned + 0.9 : angleAt(w, turned);
    r.move(i, new Float32Array(at(w.x, w.y, m.z, a)));
  });
  return r.frame(ctx.context.getCurrentTexture().createView(), 'redraw', dt);
}
await r.ready; size(); draw(0, 0); await r.prepare();
const still_ = new URLSearchParams(location.search).get('t');
if (still_ !== null) { for (let i = 0; i < 3; i++) { draw(Number(still_), 0); await new Promise(requestAnimationFrame); } window.done = true; }
else { let last = performance.now(), turned = 0; const go = (now) => { const dt = Math.min((now - last) / 1000, 0.1); last = now; turned -= dt * 0.9; draw(turned, dt); requestAnimationFrame(go); }; requestAnimationFrame(go); }
window.draw = draw;
